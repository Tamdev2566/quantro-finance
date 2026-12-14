import jsonStore from '../storage/jsonStore.js';
import accountingEngine from '../accounting/accountingEngine.js';
import reportService from './reportService.js';
import sequenceService from './sequenceService.js';
import { roundNumber, add, subtract, toDecimal } from '../accounting/currency.js';
import { v4 as uuidv4 } from 'uuid';

class ReconciliationService {
  generateAuditReport() {
    const accounts = jsonStore.readSync('accounts.json') || [];
    const bankAccounts = jsonStore.readSync('bank_accounts.json') || [];
    const journals = jsonStore.readSync('journal_entries.json') || [];
    const vendorPayments = jsonStore.readSync('vendor_payments.json') || [];
    const payments = jsonStore.readSync('payments.json') || [];

    // 1. Duplicate account codes
    const codeCounts = {};
    accounts.forEach((a) => {
      codeCounts[a.code] = (codeCounts[a.code] || 0) + 1;
    });
    const duplicateAccountCodes = Object.entries(codeCounts)
      .filter(([, count]) => count > 1)
      .map(([code, count]) => ({ code, count }));

    // 2. Duplicate journal numbers
    const jeCounts = {};
    journals.forEach((j) => {
      if (j.journalNumber) {
        jeCounts[j.journalNumber] = (jeCounts[j.journalNumber] || 0) + 1;
      }
    });
    const duplicateJournalNumbers = Object.entries(jeCounts)
      .filter(([, count]) => count > 1)
      .map(([journalNumber, count]) => ({ journalNumber, count }));

    // 3. Unbalanced posted journals
    const unbalancedJournals = journals
      .filter((j) => j.status === 'Posted')
      .map((j) => {
        const d = (j.lines || []).reduce((s, l) => add(s, l.debit || 0), toDecimal(0));
        const c = (j.lines || []).reduce((s, l) => add(s, l.credit || 0), toDecimal(0));
        const diff = roundNumber(subtract(d, c));
        return { id: j.id, journalNumber: j.journalNumber, debit: roundNumber(d), credit: roundNumber(c), diff };
      })
      .filter((x) => Math.abs(x.diff) >= 0.01);

    // 4. Unjournaled opening balances
    const openingJournalNetByCode = {};
    journals
      .filter((j) => j.status === 'Posted' && j.transactionType === 'OPENING')
      .forEach((j) => {
        (j.lines || []).forEach((l) => {
          openingJournalNetByCode[l.accountCode] = add(
            openingJournalNetByCode[l.accountCode] || 0,
            subtract(l.debit || 0, l.credit || 0)
          );
        });
      });

    const unjournaledOpeningBalances = accounts
      .filter((a) => Math.abs(Number(a.openingBalance || 0)) >= 0.01 && !openingJournalNetByCode[a.code])
      .map((a) => ({
        code: a.code,
        name: a.name,
        type: a.type,
        openingBalance: roundNumber(a.openingBalance || 0)
      }));

    // 5. Bank vs Ledger mismatch
    const bankModuleTotal = roundNumber(bankAccounts.reduce((s, b) => add(s, b.currentBalance || 0), toDecimal(0)));
    const bankLedgerTotal = roundNumber(
      accounts.filter((a) => a.category === 'Bank').reduce((s, a) => add(s, a.currentBalance || 0), toDecimal(0))
    );

    // 6. Supplier & Customer advances booked to AP/AR instead of Advance accounts
    const legacySupplierAdvances = vendorPayments.filter((vp) => Number(vp.unallocatedAmount || 0) > 0.01);
    const legacyCustomerAdvances = payments.filter((p) => Number(p.unallocatedAmount || 0) > 0.01);

    const trialBalance = reportService.getTrialBalance();
    const balanceSheet = reportService.getBalanceSheet();

    return {
      generatedAt: new Date().toISOString(),
      summary: {
        trialBalanceBalanced: trialBalance.totals.isBalanced,
        balanceSheetBalanced: balanceSheet.isBalanced,
        balanceSheetDifference: roundNumber(subtract(balanceSheet.totalAssets, balanceSheet.totalLiabilitiesAndEquity)),
        bankModuleTotal,
        bankLedgerTotal,
        bankMismatch: roundNumber(subtract(bankLedgerTotal, bankModuleTotal)),
        duplicateAccountCodesCount: duplicateAccountCodes.length,
        duplicateJournalNumbersCount: duplicateJournalNumbers.length,
        unbalancedJournalsCount: unbalancedJournals.length,
        unjournaledOpeningBalancesCount: unjournaledOpeningBalances.length
      },
      findings: {
        duplicateAccountCodes,
        duplicateJournalNumbers,
        unbalancedJournals,
        unjournaledOpeningBalances,
        legacySupplierAdvancesCount: legacySupplierAdvances.length,
        legacyCustomerAdvancesCount: legacyCustomerAdvances.length
      },
      trialBalanceTotals: trialBalance.totals,
      balanceSheetTotals: {
        totalAssets: balanceSheet.totalAssets,
        totalLiabilities: balanceSheet.totalLiabilities,
        totalEquity: balanceSheet.totalEquity,
        totalLiabilitiesAndEquity: balanceSheet.totalLiabilitiesAndEquity
      }
    };
  }

  async migrateExistingData({ dryRun = true, user = 'System Migration' } = {}) {
    const beforeReport = this.generateAuditReport();
    if (dryRun) {
      return { dryRun: true, beforeReport, actionsPlanned: beforeReport.findings };
    }

    const backupSnapshot = {
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      createdBy: user,
      accounts: jsonStore.readSync('accounts.json') || [],
      bank_accounts: jsonStore.readSync('bank_accounts.json') || [],
      journal_entries: jsonStore.readSync('journal_entries.json') || []
    };

    const actionsTaken = [];

    await jsonStore.transaction(['accounts.json', 'bank_accounts.json', 'journal_entries.json'], async (tx) => {
      let accounts = tx.get('accounts.json') || [];
      const bankAccounts = tx.get('bank_accounts.json') || [];
      const journals = tx.get('journal_entries.json') || [];

      // 1. Deduplicate accounts by code (preserve first / system entry)
      const seenCodes = new Map();
      const dedupedAccounts = [];
      for (const acc of accounts) {
        if (!seenCodes.has(acc.code)) {
          seenCodes.set(acc.code, acc);
          dedupedAccounts.push(acc);
        } else {
          actionsTaken.push(`Removed duplicate ledger account ${acc.code} (${acc.name})`);
        }
      }
      accounts = dedupedAccounts;

      // 2. Convert unjournaled opening balances into a balanced OPENING journal
      const openingLines = [];
      let netOpeningOffset = toDecimal(0);
      for (const acc of accounts) {
        const ob = Number(acc.openingBalance || 0);
        if (Math.abs(ob) >= 0.01) {
          const hasOpeningJe = journals.some(
            (j) => j.status === 'Posted' && j.transactionType === 'OPENING' && (j.lines || []).some((l) => l.accountCode === acc.code)
          );
          if (!hasOpeningJe) {
            const isDebitNormal = acc.type === 'Assets' || acc.type === 'Expenses';
            const debit = (isDebitNormal && ob > 0) || (!isDebitNormal && ob < 0) ? Math.abs(ob) : 0;
            const credit = (!isDebitNormal && ob > 0) || (isDebitNormal && ob < 0) ? Math.abs(ob) : 0;
            openingLines.push({
              accountCode: acc.code,
              accountName: acc.name,
              debit: roundNumber(debit),
              credit: roundNumber(credit),
              description: `Migrated opening balance for ${acc.name}`
            });
            netOpeningOffset = add(netOpeningOffset, subtract(debit, credit));
          }
        }
      }

      if (openingLines.length > 0) {
        const offsetAmt = roundNumber(netOpeningOffset);
        if (Math.abs(offsetAmt) >= 0.01) {
          openingLines.push({
            accountCode: '3090',
            accountName: 'Opening Balance Equity',
            debit: offsetAmt < 0 ? Math.abs(offsetAmt) : 0,
            credit: offsetAmt > 0 ? offsetAmt : 0,
            description: 'Opening Balance Equity offset for migrated opening balances'
          });
        }
        const totalD = roundNumber(openingLines.reduce((s, l) => add(s, l.debit), toDecimal(0)));
        const totalC = roundNumber(openingLines.reduce((s, l) => add(s, l.credit), toDecimal(0)));
        const jeNumber = await sequenceService.getNextNumber('JE', {
          existingNumbers: journals.map((j) => j.journalNumber)
        });
        journals.push({
          id: uuidv4(),
          journalNumber: jeNumber,
          transactionDate: new Date().toISOString().slice(0, 10),
          postingDate: new Date().toISOString().slice(0, 10),
          referenceNumber: 'MIGRATION-OB',
          transactionType: 'OPENING',
          description: 'Migrated Opening Balance Journal Entry',
          sourceModule: 'Migration',
          lines: openingLines,
          totalDebit: totalD,
          totalCredit: totalC,
          currency: 'INR',
          createdBy: user,
          createdDate: new Date().toISOString(),
          status: 'Posted'
        });
        actionsTaken.push(`Created balanced Opening Balance Journal ${jeNumber} with ${openingLines.length} lines`);
      }

      // 3. Recompute all account balances from Posted journals
      const recomputedAccounts = accountingEngine.recomputeAccountBalances(accounts, journals);
      tx.set('accounts.json', recomputedAccounts);
      tx.set('journal_entries.json', journals);

      // 4. Sync bank_accounts currentBalance to canonical ledger account
      const accMap = Object.fromEntries(recomputedAccounts.map((a) => [a.code, a]));
      for (const b of bankAccounts) {
        if (b.ledgerAccountCode && accMap[b.ledgerAccountCode]) {
          b.currentBalance = accMap[b.ledgerAccountCode].currentBalance;
        }
      }
      tx.set('bank_accounts.json', bankAccounts);
    });

    const afterReport = this.generateAuditReport();
    return {
      dryRun: false,
      backupId: backupSnapshot.id,
      backupSnapshot,
      actionsTaken,
      beforeReport,
      afterReport
    };
  }
}

export const reconciliationService = new ReconciliationService();
export default reconciliationService;
