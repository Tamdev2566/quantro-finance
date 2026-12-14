import jsonStore from '../storage/jsonStore.js';
import sequenceService from './sequenceService.js';
import auditService from './auditService.js';
import accountingEngine from '../accounting/accountingEngine.js';
import { roundNumber, add, subtract } from '../accounting/currency.js';
import { v4 as uuidv4 } from 'uuid';

class BankingService {
  getAccounts() {
    return jsonStore.readSync('bank_accounts.json') || [];
  }

  getAccountById(id) {
    const list = this.getAccounts();
    return list.find((b) => b.id === id);
  }

  getTransactions(bankAccountId = null) {
    const txns = jsonStore.readSync('bank_transactions.json') || [];
    if (bankAccountId) {
      return txns.filter((t) => t.bankAccountId === bankAccountId);
    }
    return txns;
  }

  getReconciliations(bankAccountId = null) {
    const recs = jsonStore.readSync('reconciliations.json') || [];
    if (bankAccountId) {
      return recs.filter((r) => r.bankAccountId === bankAccountId);
    }
    return recs;
  }

  async createAccount(data, user = 'System User') {
    if (!data.accountName || !data.accountNumber || !data.bankName) {
      throw new Error('Account name, account number, and bank name are required.');
    }

    const openingBalance = roundNumber(data.openingBalance || 0);
    if (openingBalance < 0) {
      throw new Error('Opening balance cannot be negative.');
    }

    const createdBank = await jsonStore.transaction(['bank_accounts.json', 'accounts.json'], async (tx) => {
      const bankAccounts = tx.get('bank_accounts.json');
      const accounts = tx.get('accounts.json');

      const duplicateNum = bankAccounts.find(
        (b) => (b.accountNumber || '').trim() === data.accountNumber.trim()
      );
      if (duplicateNum) {
        throw new Error(`Bank account number '${data.accountNumber.trim()}' already exists.`);
      }

      const id = `BANK-${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 90 + 10)}`;
      let ledgerCode = data.ledgerAccountCode ? String(data.ledgerAccountCode).trim() : '';

      if (ledgerCode) {
        const linkedElsewhere = bankAccounts.find((b) => b.ledgerAccountCode === ledgerCode);
        if (linkedElsewhere) {
          throw new Error(`Ledger account '${ledgerCode}' is already linked to bank account '${linkedElsewhere.accountName}'.`);
        }
        const existingLedger = accounts.find((a) => a.code === ledgerCode);
        if (!existingLedger) {
          throw new Error(`Ledger account '${ledgerCode}' does not exist in Chart of Accounts.`);
        }
      } else {
        let candidateNum = 1020;
        while (
          accounts.some((a) => a.code === String(candidateNum)) ||
          bankAccounts.some((b) => b.ledgerAccountCode === String(candidateNum))
        ) {
          candidateNum += 10;
        }
        ledgerCode = String(candidateNum);
        accounts.push({
          code: ledgerCode,
          name: `${data.bankName.trim()} - ${data.accountName.trim()}`,
          type: 'Assets',
          category: 'Bank',
          description: `Bank account ${data.accountNumber.trim()}`,
          isActive: true,
          isSystem: false,
          openingBalance: 0,
          currentBalance: 0
        });
        tx.set('accounts.json', accounts);
      }

      const newBankAccount = {
        id,
        accountName: data.accountName.trim(),
        accountNumber: data.accountNumber.trim(),
        bankName: data.bankName.trim(),
        accountType: data.accountType || 'Current',
        ifsc: (data.ifsc || '').trim().toUpperCase(),
        branch: data.branch || '',
        currency: data.currency || 'INR',
        openingBalanceDate: data.openingBalanceDate || new Date().toISOString().slice(0, 10),
        ledgerAccountCode: ledgerCode,
        currentBalance: openingBalance,
        isActive: true
      };

      bankAccounts.push(newBankAccount);
      tx.set('bank_accounts.json', bankAccounts);

      await auditService.log({
        user,
        action: 'Create Bank Account',
        transactionType: 'BANK_ACCOUNT',
        transactionId: newBankAccount.id,
        afterValues: newBankAccount,
        sourceModule: 'Banking'
      });

      return newBankAccount;
    });

    if (openingBalance > 0) {
      const offsetCode = data.openingOffsetAccountCode || '3090';
      await accountingEngine.postJournal({
        transactionDate: createdBank.openingBalanceDate,
        postingDate: createdBank.openingBalanceDate,
        referenceNumber: `OB-${createdBank.id}`,
        transactionType: 'OPENING',
        description: `Opening balance for ${createdBank.bankName} - ${createdBank.accountName}`,
        sourceModule: 'Banking',
        lines: [
          {
            accountCode: createdBank.ledgerAccountCode,
            debit: openingBalance,
            credit: 0,
            description: `Opening bank balance (${createdBank.accountNumber})`
          },
          {
            accountCode: offsetCode,
            debit: 0,
            credit: openingBalance,
            description: `Opening balance offset for ${createdBank.accountName}`
          }
        ],
        createdBy: user,
        status: 'Posted'
      });
    }

    return createdBank;
  }

  async transferFunds({
    fromAccountCode,
    toAccountCode,
    amount,
    date = new Date().toISOString().slice(0, 10),
    reference = '',
    description = '',
    user = 'System User'
  }) {
    const transferAmount = roundNumber(amount);
    if (transferAmount <= 0) throw new Error('Transfer amount must be greater than zero.');
    if (fromAccountCode === toAccountCode) throw new Error('Source and destination accounts must be different.');

    const txnNumber = await sequenceService.getNextNumber('TXN');

    const bankAccounts = this.getAccounts();
    const fromBank = bankAccounts.find((b) => b.id === fromAccountCode || b.ledgerAccountCode === fromAccountCode);
    const toBank = bankAccounts.find((b) => b.id === toAccountCode || b.ledgerAccountCode === toAccountCode);

    const fromLedger = fromBank ? fromBank.ledgerAccountCode : fromAccountCode;
    const toLedger = toBank ? toBank.ledgerAccountCode : toAccountCode;

    const journal = await accountingEngine.postJournal({
      transactionDate: date,
      postingDate: date,
      referenceNumber: txnNumber,
      transactionType: 'BANK_TRANSFER',
      description: description || `Internal fund transfer from ${fromLedger} to ${toLedger} (${reference})`,
      sourceModule: 'Banking',
      lines: [
        {
          accountCode: toLedger,
          debit: transferAmount,
          credit: 0,
          description: `Fund transfer receipt from ${fromLedger}`
        },
        {
          accountCode: fromLedger,
          debit: 0,
          credit: transferAmount,
          description: `Fund transfer payout to ${toLedger}`
        }
      ],
      createdBy: user,
      status: 'Posted'
    });

    try {
      await jsonStore.transaction(['bank_accounts.json', 'bank_transactions.json'], async (tx) => {
        const accountsList = tx.get('bank_accounts.json');
        const bankTransactions = tx.get('bank_transactions.json') || [];

        const fBank = accountsList.find((b) => b.id === fromAccountCode || b.ledgerAccountCode === fromAccountCode);
        const tBank = accountsList.find((b) => b.id === toAccountCode || b.ledgerAccountCode === toAccountCode);

        if (fBank) {
          fBank.currentBalance = roundNumber(subtract(fBank.currentBalance || 0, transferAmount));
          bankTransactions.push({
            id: uuidv4(),
            bankAccountId: fBank.id,
            accountNumber: fBank.accountNumber,
            date,
            type: 'DEBIT',
            amount: transferAmount,
            reference: txnNumber,
            description: `Transfer to ${tBank ? tBank.accountName : toLedger} (${reference})`,
            runningBalance: fBank.currentBalance,
            reconciled: false,
            sourceModule: 'Transfer Out',
            linkedId: txnNumber
          });
        }

        if (tBank) {
          tBank.currentBalance = roundNumber(add(tBank.currentBalance || 0, transferAmount));
          bankTransactions.push({
            id: uuidv4(),
            bankAccountId: tBank.id,
            accountNumber: tBank.accountNumber,
            date,
            type: 'CREDIT',
            amount: transferAmount,
            reference: txnNumber,
            description: `Transfer from ${fBank ? fBank.accountName : fromLedger} (${reference})`,
            runningBalance: tBank.currentBalance,
            reconciled: false,
            sourceModule: 'Transfer In',
            linkedId: txnNumber
          });
        }

        tx.set('bank_accounts.json', accountsList);
        tx.set('bank_transactions.json', bankTransactions);
      });
    } catch (err) {
      await accountingEngine.reverseJournal(journal.id, { reason: 'Rollback transfer failure', user });
      throw err;
    }

    await auditService.log({
      user,
      action: 'Bank Transfer',
      transactionType: 'BANK_TRANSFER',
      transactionId: txnNumber,
      afterValues: { fromLedger, toLedger, amount: transferAmount, journalId: journal.id },
      sourceModule: 'Banking'
    });

    return { txnNumber, journal, amount: transferAmount };
  }

  async reconcile({
    bankAccountId,
    periodStart,
    periodEnd,
    statementOpeningBalance,
    statementClosingBalance,
    matchedTransactionIds = [],
    outstandingCheques = 0,
    depositsInTransit = 0,
    bankCharges = 0,
    interestEarned = 0,
    adjustments = [],
    saveAsDraft = false,
    notes = '',
    user = 'System User'
  }) {
    if (!bankAccountId) throw new Error('Bank account is required.');
    if (!periodStart || !periodEnd) throw new Error('Valid statement start and end dates are required.');
    if (periodEnd < periodStart) throw new Error('Statement end date cannot precede start date.');

    const openBal = Number(statementOpeningBalance);
    const closeBal = Number(statementClosingBalance);
    if (!Number.isFinite(openBal) || !Number.isFinite(closeBal)) {
      throw new Error('Valid numeric statement opening and closing balances are required.');
    }

    const bankTxnsAll = jsonStore.readSync('bank_transactions.json') || [];
    const accountTxns = bankTxnsAll.filter((t) => t.bankAccountId === bankAccountId);
    const hasUnmatchedActivity = accountTxns.length > 0 && matchedTransactionIds.length === 0;
    const isZeroStatement = Math.abs(openBal) < 0.01 && Math.abs(closeBal) < 0.01;

    if (!saveAsDraft && isZeroStatement && hasUnmatchedActivity) {
      throw new Error('Cannot mark as Reconciled with zero statement balances and zero matched transactions.');
    }

    const recNumber = await sequenceService.getNextNumber('REC', { date: periodEnd });

    return jsonStore.transaction(['reconciliations.json', 'bank_transactions.json'], async (tx) => {
      const reconciliations = tx.get('reconciliations.json') || [];
      const bankTransactions = tx.get('bank_transactions.json') || [];

      let matchedCredits = 0;
      let matchedDebits = 0;

      bankTransactions.forEach((t) => {
        if (t.bankAccountId === bankAccountId && matchedTransactionIds.includes(t.id)) {
          if (!saveAsDraft) {
            t.reconciled = true;
            t.reconciledAt = new Date().toISOString();
            t.reconciliationId = recNumber;
          }
          if (t.type === 'CREDIT') matchedCredits = roundNumber(add(matchedCredits, t.amount));
          if (t.type === 'DEBIT') matchedDebits = roundNumber(add(matchedDebits, t.amount));
        }
      });

      const netAdjustments = roundNumber(
        subtract(
          add(depositsInTransit || 0, interestEarned || 0),
          add(outstandingCheques || 0, bankCharges || 0)
        )
      );
      const calculatedBookClosing = roundNumber(add(openBal, subtract(matchedCredits, matchedDebits)));
      const adjustedStatementClosing = roundNumber(add(closeBal, netAdjustments));
      const difference = roundNumber(subtract(adjustedStatementClosing, calculatedBookClosing));
      const isBalanced = Math.abs(difference) < 0.01;

      let status = 'In Progress';
      if (saveAsDraft) {
        status = matchedTransactionIds.length > 0 ? 'In Progress' : 'Not Started';
      } else if (!isBalanced) {
        status = 'Difference Found';
      } else {
        status = 'Reconciled';
      }

      const recRecord = {
        id: uuidv4(),
        reconciliationNumber: recNumber,
        bankAccountId,
        periodStart,
        periodEnd,
        statementOpeningBalance: roundNumber(openBal),
        statementClosingBalance: roundNumber(closeBal),
        outstandingCheques: roundNumber(outstandingCheques || 0),
        depositsInTransit: roundNumber(depositsInTransit || 0),
        bankCharges: roundNumber(bankCharges || 0),
        interestEarned: roundNumber(interestEarned || 0),
        matchedCredits,
        matchedDebits,
        calculatedBookClosing,
        adjustedStatementClosing,
        difference,
        isBalanced,
        status,
        matchedCount: matchedTransactionIds.length,
        totalAccountTransactions: accountTxns.length,
        matchedTransactionIds,
        adjustments,
        notes,
        completedAt: new Date().toISOString(),
        completedBy: user
      };

      reconciliations.push(recRecord);
      tx.set('reconciliations.json', reconciliations);
      tx.set('bank_transactions.json', bankTransactions);

      await auditService.log({
        user,
        action: 'Bank Reconciliation',
        transactionType: 'RECONCILIATION',
        transactionId: recRecord.id,
        afterValues: { recNumber, difference, matchedCount: recRecord.matchedCount },
        sourceModule: 'Banking'
      });

      return recRecord;
    });
  }
}

export const bankingService = new BankingService();
export default bankingService;
