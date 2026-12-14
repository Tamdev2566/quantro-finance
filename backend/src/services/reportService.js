import jsonStore from '../storage/jsonStore.js';
import { roundNumber, add, subtract, toDecimal } from '../accounting/currency.js';

class ReportService {
  resolveDateRange({ startDate = null, endDate = null, financialYear = null } = {}) {
    if (financialYear && !startDate && !endDate) {
      const match = String(financialYear).match(/(\d{4})/);
      if (match) {
        const startYr = parseInt(match[1], 10);
        return { startDate: `${startYr}-04-01`, endDate: `${startYr + 1}-03-31` };
      }
    }
    return { startDate, endDate };
  }

  getGeneralLedger({ accountCode = null, startDate = null, endDate = null, financialYear = null } = {}) {
    const resolved = this.resolveDateRange({ startDate, endDate, financialYear });
    startDate = resolved.startDate;
    endDate = resolved.endDate;

    const accounts = jsonStore.readSync('accounts.json') || [];
    const journals = jsonStore.readSync('journal_entries.json') || [];

    const targetAccounts = accountCode
      ? accounts.filter((a) => a.code === accountCode)
      : accounts;

    const sortedPosted = journals
      .filter((j) => j.status === 'Posted')
      .sort((a, b) => (a.postingDate || '').localeCompare(b.postingDate || '') || (a.journalNumber || '').localeCompare(b.journalNumber || ''));

    const ledgers = targetAccounts.map((acc) => {
      let openingBal = toDecimal(0);
      const isDebitNormal = acc.type === 'Assets' || acc.type === 'Expenses';

      const entries = [];
      sortedPosted.forEach((j) => {
        if (endDate && j.postingDate > endDate) return;

        const isOpeningJournal = j.transactionType === 'OPENING';
        const isBeforeStart = startDate
          ? (j.postingDate < startDate || (isOpeningJournal && j.postingDate === startDate))
          : isOpeningJournal;

        (j.lines || []).forEach((line) => {
          if (line.accountCode === acc.code) {
            const debit = toDecimal(line.debit || 0);
            const credit = toDecimal(line.credit || 0);
            const delta = isDebitNormal ? subtract(debit, credit) : subtract(credit, debit);

            if (isBeforeStart) {
              openingBal = add(openingBal, delta);
            } else {
              entries.push({
                journalId: j.id,
                journalNumber: j.journalNumber,
                postingDate: j.postingDate,
                referenceNumber: j.referenceNumber,
                transactionType: j.transactionType,
                description: line.description || j.description,
                debit: roundNumber(debit),
                credit: roundNumber(credit),
                delta
              });
            }
          }
        });
      });

      let runningBalance = openingBal;
      const formattedEntries = entries.map((e) => {
        runningBalance = add(runningBalance, e.delta);
        return {
          journalId: e.journalId,
          journalNumber: e.journalNumber,
          postingDate: e.postingDate,
          referenceNumber: e.referenceNumber,
          transactionType: e.transactionType,
          description: e.description,
          debit: e.debit,
          credit: e.credit,
          runningBalance: roundNumber(runningBalance)
        };
      });

      return {
        accountCode: acc.code,
        accountName: acc.name,
        accountType: acc.type,
        category: acc.category,
        openingBalance: roundNumber(openingBal),
        closingBalance: roundNumber(runningBalance),
        totalDebit: roundNumber(formattedEntries.reduce((sum, e) => add(sum, e.debit), toDecimal(0))),
        totalCredit: roundNumber(formattedEntries.reduce((sum, e) => add(sum, e.credit), toDecimal(0))),
        entries: formattedEntries
      };
    });

    return accountCode ? ledgers[0] || null : ledgers;
  }

  getTrialBalance({ startDate = null, endDate = null, financialYear = null } = {}) {
    const resolved = this.resolveDateRange({ startDate, endDate, financialYear });
    startDate = resolved.startDate;
    endDate = resolved.endDate;

    const accounts = jsonStore.readSync('accounts.json') || [];
    const journals = jsonStore.readSync('journal_entries.json') || [];

    let totalOpeningDebit = toDecimal(0);
    let totalOpeningCredit = toDecimal(0);
    let totalPeriodDebit = toDecimal(0);
    let totalPeriodCredit = toDecimal(0);
    let totalClosingDebit = toDecimal(0);
    let totalClosingCredit = toDecimal(0);

    const postedJournals = journals.filter((j) => j.status === 'Posted');

    const rows = accounts.map((acc) => {
      const isDebitNormal = acc.type === 'Assets' || acc.type === 'Expenses';
      let preDebit = toDecimal(0);
      let preCredit = toDecimal(0);
      let periodDebit = toDecimal(0);
      let periodCredit = toDecimal(0);

      postedJournals.forEach((j) => {
        if (endDate && j.postingDate > endDate) return;

        const isOpeningJournal = j.transactionType === 'OPENING';
        const isBeforeStart = startDate
          ? (j.postingDate < startDate || (isOpeningJournal && j.postingDate === startDate))
          : isOpeningJournal;

        (j.lines || []).forEach((line) => {
          if (line.accountCode === acc.code) {
            if (isBeforeStart) {
              preDebit = add(preDebit, line.debit || 0);
              preCredit = add(preCredit, line.credit || 0);
            } else {
              periodDebit = add(periodDebit, line.debit || 0);
              periodCredit = add(periodCredit, line.credit || 0);
            }
          }
        });
      });

      const openingNet = subtract(preDebit, preCredit);
      const openingDebit = openingNet.isGreaterThan(0) ? openingNet : toDecimal(0);
      const openingCredit = openingNet.isLessThan(0) ? openingNet.abs() : toDecimal(0);

      const closingNet = subtract(add(preDebit, periodDebit), add(preCredit, periodCredit));
      const closingDebit = closingNet.isGreaterThan(0) ? closingNet : toDecimal(0);
      const closingCredit = closingNet.isLessThan(0) ? closingNet.abs() : toDecimal(0);

      totalOpeningDebit = add(totalOpeningDebit, openingDebit);
      totalOpeningCredit = add(totalOpeningCredit, openingCredit);
      totalPeriodDebit = add(totalPeriodDebit, periodDebit);
      totalPeriodCredit = add(totalPeriodCredit, periodCredit);
      totalClosingDebit = add(totalClosingDebit, closingDebit);
      totalClosingCredit = add(totalClosingCredit, closingCredit);

      return {
        accountCode: acc.code,
        accountName: acc.name,
        accountType: acc.type,
        category: acc.category,
        isDebitNormal,
        openingDebit: roundNumber(openingDebit),
        openingCredit: roundNumber(openingCredit),
        periodDebit: roundNumber(periodDebit),
        periodCredit: roundNumber(periodCredit),
        closingDebit: roundNumber(closingDebit),
        closingCredit: roundNumber(closingCredit)
      };
    });

    const periodDiff = Math.abs(roundNumber(subtract(totalPeriodDebit, totalPeriodCredit)));
    const closingDiff = Math.abs(roundNumber(subtract(totalClosingDebit, totalClosingCredit)));
    const openingDiff = Math.abs(roundNumber(subtract(totalOpeningDebit, totalOpeningCredit)));

    return {
      rows,
      totals: {
        openingDebit: roundNumber(totalOpeningDebit),
        openingCredit: roundNumber(totalOpeningCredit),
        periodDebit: roundNumber(totalPeriodDebit),
        periodCredit: roundNumber(totalPeriodCredit),
        closingDebit: roundNumber(totalClosingDebit),
        closingCredit: roundNumber(totalClosingCredit),
        isBalanced: periodDiff < 0.01 && closingDiff < 0.01 && openingDiff < 0.01
      }
    };
  }

  getProfitAndLoss({ startDate = null, endDate = null } = {}) {
    const accounts = jsonStore.readSync('accounts.json') || [];
    const journals = jsonStore.readSync('journal_entries.json') || [];

    const accountTotals = {};
    accounts.forEach((a) => {
      accountTotals[a.code] = { debit: toDecimal(0), credit: toDecimal(0), account: a };
    });

    journals
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        if (startDate && j.postingDate < startDate) return;
        if (endDate && j.postingDate > endDate) return;

        (j.lines || []).forEach((line) => {
          if (accountTotals[line.accountCode]) {
            accountTotals[line.accountCode].debit = add(accountTotals[line.accountCode].debit, line.debit || 0);
            accountTotals[line.accountCode].credit = add(accountTotals[line.accountCode].credit, line.credit || 0);
          }
        });
      });

    const revenueItems = [];
    const otherIncomeItems = [];
    const cogsItems = [];
    const directExpenseItems = [];
    const operatingExpenseItems = [];
    const adminExpenseItems = [];
    const financeCostItems = [];
    const depreciationItems = [];
    const otherExpenseItems = [];

    let totalRevenue = toDecimal(0);
    let totalOtherIncome = toDecimal(0);
    let totalCogs = toDecimal(0);
    let totalDirectExpenses = toDecimal(0);
    let totalOperatingExpenses = toDecimal(0);
    let totalAdminExpenses = toDecimal(0);
    let totalFinanceCosts = toDecimal(0);
    let totalDepreciation = toDecimal(0);
    let totalOtherExpenses = toDecimal(0);

    Object.values(accountTotals).forEach(({ debit, credit, account }) => {
      if (account.type === 'Revenue') {
        const netRev = subtract(credit, debit);
        if (!netRev.isZero()) {
          const item = {
            code: account.code,
            name: account.name,
            category: account.category,
            amount: roundNumber(netRev)
          };
          revenueItems.push(item);
          if (account.category === 'Other Income') {
            otherIncomeItems.push(item);
            totalOtherIncome = add(totalOtherIncome, netRev);
          }
          totalRevenue = add(totalRevenue, netRev);
        }
      } else if (account.type === 'Expenses') {
        const netExp = subtract(debit, credit);
        if (!netExp.isZero()) {
          const item = {
            code: account.code,
            name: account.name,
            category: account.category,
            amount: roundNumber(netExp)
          };
          const cat = (account.category || '').toLowerCase();
          if (account.category === 'Cost of Goods Sold' || account.code === '5010') {
            cogsItems.push(item);
            totalCogs = add(totalCogs, netExp);
          } else {
            operatingExpenseItems.push(item);
            totalOperatingExpenses = add(totalOperatingExpenses, netExp);
            if (cat.includes('direct')) {
              directExpenseItems.push(item);
              totalDirectExpenses = add(totalDirectExpenses, netExp);
            } else if (cat.includes('admin') || cat.includes('office')) {
              adminExpenseItems.push(item);
              totalAdminExpenses = add(totalAdminExpenses, netExp);
            } else if (cat.includes('finance') || cat.includes('interest') || cat.includes('bank charges')) {
              financeCostItems.push(item);
              totalFinanceCosts = add(totalFinanceCosts, netExp);
            } else if (cat.includes('depreciation')) {
              depreciationItems.push(item);
              totalDepreciation = add(totalDepreciation, netExp);
            } else if (cat.includes('other')) {
              otherExpenseItems.push(item);
              totalOtherExpenses = add(totalOtherExpenses, netExp);
            }
          }
        }
      }
    });

    const grossProfit = subtract(totalRevenue, totalCogs);
    const totalExpenses = add(totalCogs, totalOperatingExpenses);
    const netProfit = subtract(totalRevenue, totalExpenses);

    return {
      revenue: {
        items: revenueItems,
        total: roundNumber(totalRevenue)
      },
      otherIncome: {
        items: otherIncomeItems,
        total: roundNumber(totalOtherIncome)
      },
      costOfGoodsSold: {
        items: cogsItems,
        total: roundNumber(totalCogs)
      },
      grossProfit: roundNumber(grossProfit),
      operatingExpenses: {
        items: operatingExpenseItems,
        total: roundNumber(totalOperatingExpenses)
      },
      classification: {
        directExpenses: { items: directExpenseItems, total: roundNumber(totalDirectExpenses) },
        administrativeExpenses: { items: adminExpenseItems, total: roundNumber(totalAdminExpenses) },
        financeCosts: { items: financeCostItems, total: roundNumber(totalFinanceCosts) },
        depreciation: { items: depreciationItems, total: roundNumber(totalDepreciation) },
        otherExpenses: { items: otherExpenseItems, total: roundNumber(totalOtherExpenses) }
      },
      totalExpenses: roundNumber(totalExpenses),
      netProfit: roundNumber(netProfit),
      isProfitable: netProfit.isGreaterThanOrEqualTo(0)
    };
  }

  getBalanceSheet({ asOfDate = null } = {}) {
    const accounts = jsonStore.readSync('accounts.json') || [];
    const journals = jsonStore.readSync('journal_entries.json') || [];
    const pnl = this.getProfitAndLoss({ endDate: asOfDate });
    const currentPeriodNetIncome = pnl.netProfit;

    const journalBalances = {};
    accounts.forEach((acc) => {
      journalBalances[acc.code] = toDecimal(0);
    });

    journals
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        if (asOfDate && j.postingDate > asOfDate) return;
        (j.lines || []).forEach((line) => {
          const acc = accounts.find((a) => a.code === line.accountCode);
          if (!acc) return;
          const isDebitNormal = acc.type === 'Assets' || acc.type === 'Expenses';
          const delta = isDebitNormal
            ? subtract(line.debit || 0, line.credit || 0)
            : subtract(line.credit || 0, line.debit || 0);
          journalBalances[acc.code] = add(journalBalances[acc.code], delta);
        });
      });

    const assets = {
      cashAndBank: [],
      receivables: [],
      otherCurrentAssets: [],
      fixedAssets: [],
      total: 0
    };

    const liabilities = {
      payables: [],
      taxLiabilities: [],
      otherLiabilities: [],
      total: 0
    };

    const equity = {
      items: [],
      currentPeriodProfit: currentPeriodNetIncome,
      total: 0
    };

    let totalAssets = toDecimal(0);
    let totalLiabilities = toDecimal(0);
    let totalEquity = toDecimal(0);

    accounts.forEach((acc) => {
      const bal = journalBalances[acc.code] || toDecimal(0);

      if (acc.type === 'Assets') {
        const item = { code: acc.code, name: acc.name, category: acc.category, balance: roundNumber(bal) };
        if (acc.category === 'Cash' || acc.category === 'Bank') {
          assets.cashAndBank.push(item);
        } else if (acc.category === 'Accounts Receivable') {
          assets.receivables.push(item);
        } else if (acc.category === 'Fixed Assets') {
          assets.fixedAssets.push(item);
        } else {
          assets.otherCurrentAssets.push(item);
        }
        totalAssets = add(totalAssets, bal);
      } else if (acc.type === 'Liabilities') {
        const item = { code: acc.code, name: acc.name, category: acc.category, balance: roundNumber(bal) };
        if (acc.category === 'Accounts Payable') {
          liabilities.payables.push(item);
        } else if (acc.category === 'Output GST') {
          liabilities.taxLiabilities.push(item);
        } else {
          liabilities.otherLiabilities.push(item);
        }
        totalLiabilities = add(totalLiabilities, bal);
      } else if (acc.type === 'Equity') {
        const item = { code: acc.code, name: acc.name, category: acc.category, balance: roundNumber(bal) };
        equity.items.push(item);
        totalEquity = add(totalEquity, bal);
      }
    });

    totalEquity = add(totalEquity, currentPeriodNetIncome);

    assets.total = roundNumber(totalAssets);
    liabilities.total = roundNumber(totalLiabilities);
    equity.total = roundNumber(totalEquity);

    const totalLiabilitiesAndEquity = roundNumber(add(totalLiabilities, totalEquity));
    const isBalanced = Math.abs(assets.total - totalLiabilitiesAndEquity) < 0.01;

    return {
      asOfDate: asOfDate || new Date().toISOString().slice(0, 10),
      assets,
      liabilities,
      equity,
      totalAssets: assets.total,
      totalLiabilities: liabilities.total,
      totalEquity: equity.total,
      totalLiabilitiesAndEquity,
      isBalanced
    };
  }

  getCashFlow({ startDate = null, endDate = null } = {}) {
    const journals = jsonStore.readSync('journal_entries.json') || [];
    const accounts = jsonStore.readSync('accounts.json') || [];

    const cashAccountCodes = accounts
      .filter((a) => a.category === 'Cash' || a.category === 'Bank')
      .map((a) => a.code);

    let operatingInflow = toDecimal(0);
    let operatingOutflow = toDecimal(0);
    let financingInflow = toDecimal(0);
    let financingOutflow = toDecimal(0);
    let investingInflow = toDecimal(0);
    let investingOutflow = toDecimal(0);

    journals
      .filter((j) => j.status === 'Posted')
      .forEach((j) => {
        if (startDate && j.postingDate < startDate) return;
        if (endDate && j.postingDate > endDate) return;

        (j.lines || []).forEach((line) => {
          if (cashAccountCodes.includes(line.accountCode)) {
            const isDebit = line.debit > 0;
            const amt = toDecimal(isDebit ? line.debit : line.credit);

            if (j.transactionType === 'PAYMENT' || j.sourceModule.includes('Sales')) {
              operatingInflow = add(operatingInflow, amt);
            } else if (j.transactionType === 'VENDOR_PAYMENT' || j.transactionType === 'EXPENSE') {
              operatingOutflow = add(operatingOutflow, amt);
            } else if (j.transactionType === 'CAPITAL') {
              if (isDebit) financingInflow = add(financingInflow, amt);
              else financingOutflow = add(financingOutflow, amt);
            } else {
              if (isDebit) operatingInflow = add(operatingInflow, amt);
              else operatingOutflow = add(operatingOutflow, amt);
            }
          }
        });
      });

    const netOperating = subtract(operatingInflow, operatingOutflow);
    const netInvesting = subtract(investingInflow, investingOutflow);
    const netFinancing = subtract(financingInflow, financingOutflow);
    const netCashFlow = add(netOperating, add(netInvesting, netFinancing));

    const currentCashTotal = accounts
      .filter((a) => cashAccountCodes.includes(a.code))
      .reduce((sum, a) => add(sum, a.currentBalance || 0), toDecimal(0));

    return {
      operatingActivities: {
        inflow: roundNumber(operatingInflow),
        outflow: roundNumber(operatingOutflow),
        net: roundNumber(netOperating)
      },
      investingActivities: {
        inflow: roundNumber(investingInflow),
        outflow: roundNumber(investingOutflow),
        net: roundNumber(netInvesting)
      },
      financingActivities: {
        inflow: roundNumber(financingInflow),
        outflow: roundNumber(financingOutflow),
        net: roundNumber(netFinancing)
      },
      netCashFlow: roundNumber(netCashFlow),
      closingCashBalance: roundNumber(currentCashTotal)
    };
  }

  getReceivablesAging({ asOfDate = null } = {}) {
    const invoices = jsonStore.readSync('invoices.json') || [];
    const customers = jsonStore.readSync('customers.json') || [];
    const reportDate = asOfDate ? new Date(asOfDate) : new Date();

    const customerMap = {};
    customers.forEach((c) => {
      customerMap[c.id] = {
        customerId: c.id,
        customerName: c.name || c.legalName || c.tradeName || 'Unknown Customer',
        notDue: toDecimal(0),
        days1To30: toDecimal(0),
        current: toDecimal(0),
        days31To60: toDecimal(0),
        days61To90: toDecimal(0),
        days91To180: toDecimal(0),
        days180Plus: toDecimal(0),
        days90Plus: toDecimal(0),
        totalOutstanding: toDecimal(0),
        invoices: []
      };
    });

    invoices.forEach((inv) => {
      if (inv.status === 'Posted' || inv.status === 'Partially Paid') {
        const outstanding = toDecimal(inv.outstandingAmount || 0);
        if (outstanding.isGreaterThan(0)) {
          const dueDate = new Date(inv.dueDate || inv.invoiceDate);
          const diffDays = Math.floor((reportDate - dueDate) / (1000 * 60 * 60 * 24));

          const target = customerMap[inv.customerId] || {
            customerId: inv.customerId,
            customerName: inv.customerName || 'Unknown Customer',
            notDue: toDecimal(0),
            days1To30: toDecimal(0),
            current: toDecimal(0),
            days31To60: toDecimal(0),
            days61To90: toDecimal(0),
            days91To180: toDecimal(0),
            days180Plus: toDecimal(0),
            days90Plus: toDecimal(0),
            totalOutstanding: toDecimal(0),
            invoices: []
          };

          if (diffDays <= 0) {
            target.notDue = add(target.notDue, outstanding);
            target.current = add(target.current, outstanding);
          } else if (diffDays <= 30) {
            target.days1To30 = add(target.days1To30, outstanding);
            target.current = add(target.current, outstanding);
          } else if (diffDays <= 60) {
            target.days31To60 = add(target.days31To60, outstanding);
          } else if (diffDays <= 90) {
            target.days61To90 = add(target.days61To90, outstanding);
          } else if (diffDays <= 180) {
            target.days91To180 = add(target.days91To180, outstanding);
            target.days90Plus = add(target.days90Plus, outstanding);
          } else {
            target.days180Plus = add(target.days180Plus, outstanding);
            target.days90Plus = add(target.days90Plus, outstanding);
          }

          target.totalOutstanding = add(target.totalOutstanding, outstanding);
          target.invoices.push({
            invoiceNumber: inv.invoiceNumber,
            invoiceDate: inv.invoiceDate,
            dueDate: inv.dueDate,
            daysOverdue: Math.max(0, diffDays),
            grandTotal: inv.grandTotal,
            outstandingAmount: roundNumber(outstanding)
          });

          customerMap[inv.customerId] = target;
        }
      }
    });

    let totalNotDue = toDecimal(0);
    let total1To30 = toDecimal(0);
    let totalCurrent = toDecimal(0);
    let total31to60 = toDecimal(0);
    let total61to90 = toDecimal(0);
    let total91To180 = toDecimal(0);
    let total180Plus = toDecimal(0);
    let total90Plus = toDecimal(0);
    let grandTotal = toDecimal(0);

    const rows = Object.values(customerMap)
      .filter((c) => c.totalOutstanding.isGreaterThan(0))
      .map((c) => {
        totalNotDue = add(totalNotDue, c.notDue);
        total1To30 = add(total1To30, c.days1To30);
        totalCurrent = add(totalCurrent, c.current);
        total31to60 = add(total31to60, c.days31To60);
        total61to90 = add(total61to90, c.days61To90);
        total91To180 = add(total91To180, c.days91To180);
        total180Plus = add(total180Plus, c.days180Plus);
        total90Plus = add(total90Plus, c.days90Plus);
        grandTotal = add(grandTotal, c.totalOutstanding);

        return {
          partyId: c.customerId,
          partyName: c.customerName,
          customerId: c.customerId,
          customerName: c.customerName,
          notDue: roundNumber(c.notDue),
          days1To30: roundNumber(c.days1To30),
          current: roundNumber(c.current),
          days31To60: roundNumber(c.days31To60),
          days61To90: roundNumber(c.days61To90),
          days91To180: roundNumber(c.days91To180),
          days180Plus: roundNumber(c.days180Plus),
          days90Plus: roundNumber(c.days90Plus),
          totalOutstanding: roundNumber(c.totalOutstanding),
          invoices: c.invoices
        };
      });

    return {
      rows,
      summary: {
        notDue: roundNumber(totalNotDue),
        days1To30: roundNumber(total1To30),
        current: roundNumber(totalCurrent),
        days31To60: roundNumber(total31to60),
        days61To90: roundNumber(total61to90),
        days91To180: roundNumber(total91To180),
        days180Plus: roundNumber(total180Plus),
        days90Plus: roundNumber(total90Plus),
        totalOutstanding: roundNumber(grandTotal)
      }
    };
  }

  getPayablesAging({ asOfDate = null } = {}) {
    const bills = jsonStore.readSync('vendor_bills.json') || [];
    const vendors = jsonStore.readSync('vendors.json') || [];
    const reportDate = asOfDate ? new Date(asOfDate) : new Date();

    const vendorMap = {};
    vendors.forEach((v) => {
      vendorMap[v.id] = {
        vendorId: v.id,
        vendorName: v.name || v.legalName || v.tradeName || 'Unknown Vendor',
        notDue: toDecimal(0),
        days1To30: toDecimal(0),
        current: toDecimal(0),
        days31To60: toDecimal(0),
        days61To90: toDecimal(0),
        days91To180: toDecimal(0),
        days180Plus: toDecimal(0),
        days90Plus: toDecimal(0),
        totalOutstanding: toDecimal(0),
        bills: []
      };
    });

    bills.forEach((b) => {
      if (b.status === 'Posted' || b.status === 'Partially Paid') {
        const outstanding = toDecimal(b.outstandingAmount || 0);
        if (outstanding.isGreaterThan(0)) {
          const bDate = new Date(b.dueDate || b.billDate);
          const diffDays = Math.floor((reportDate - bDate) / (1000 * 60 * 60 * 24));

          const target = vendorMap[b.vendorId] || {
            vendorId: b.vendorId,
            vendorName: b.vendorName || 'Unknown Vendor',
            notDue: toDecimal(0),
            days1To30: toDecimal(0),
            current: toDecimal(0),
            days31To60: toDecimal(0),
            days61To90: toDecimal(0),
            days91To180: toDecimal(0),
            days180Plus: toDecimal(0),
            days90Plus: toDecimal(0),
            totalOutstanding: toDecimal(0),
            bills: []
          };

          if (diffDays <= 0) {
            target.notDue = add(target.notDue, outstanding);
            target.current = add(target.current, outstanding);
          } else if (diffDays <= 30) {
            target.days1To30 = add(target.days1To30, outstanding);
            target.current = add(target.current, outstanding);
          } else if (diffDays <= 60) {
            target.days31To60 = add(target.days31To60, outstanding);
          } else if (diffDays <= 90) {
            target.days61To90 = add(target.days61To90, outstanding);
          } else if (diffDays <= 180) {
            target.days91To180 = add(target.days91To180, outstanding);
            target.days90Plus = add(target.days90Plus, outstanding);
          } else {
            target.days180Plus = add(target.days180Plus, outstanding);
            target.days90Plus = add(target.days90Plus, outstanding);
          }

          target.totalOutstanding = add(target.totalOutstanding, outstanding);
          target.bills.push({
            billNumber: b.billNumber,
            billDate: b.billDate,
            dueDate: b.dueDate,
            daysOverdue: Math.max(0, diffDays),
            grandTotal: b.grandTotal,
            outstandingAmount: roundNumber(outstanding)
          });

          vendorMap[b.vendorId] = target;
        }
      }
    });

    let totalNotDue = toDecimal(0);
    let total1To30 = toDecimal(0);
    let totalCurrent = toDecimal(0);
    let total31to60 = toDecimal(0);
    let total61to90 = toDecimal(0);
    let total91To180 = toDecimal(0);
    let total180Plus = toDecimal(0);
    let total90Plus = toDecimal(0);
    let grandTotal = toDecimal(0);

    const rows = Object.values(vendorMap)
      .filter((v) => v.totalOutstanding.isGreaterThan(0))
      .map((v) => {
        totalNotDue = add(totalNotDue, v.notDue);
        total1To30 = add(total1To30, v.days1To30);
        totalCurrent = add(totalCurrent, v.current);
        total31to60 = add(total31to60, v.days31To60);
        total61to90 = add(total61to90, v.days61To90);
        total91To180 = add(total91To180, v.days91To180);
        total180Plus = add(total180Plus, v.days180Plus);
        total90Plus = add(total90Plus, v.days90Plus);
        grandTotal = add(grandTotal, v.totalOutstanding);

        return {
          partyId: v.vendorId,
          partyName: v.vendorName,
          vendorId: v.vendorId,
          vendorName: v.vendorName,
          notDue: roundNumber(v.notDue),
          days1To30: roundNumber(v.days1To30),
          current: roundNumber(v.current),
          days31To60: roundNumber(v.days31To60),
          days61To90: roundNumber(v.days61To90),
          days91To180: roundNumber(v.days91To180),
          days180Plus: roundNumber(v.days180Plus),
          days90Plus: roundNumber(v.days90Plus),
          totalOutstanding: roundNumber(v.totalOutstanding),
          bills: v.bills
        };
      });

    return {
      rows,
      summary: {
        notDue: roundNumber(totalNotDue),
        days1To30: roundNumber(total1To30),
        current: roundNumber(totalCurrent),
        days31To60: roundNumber(total31to60),
        days61To90: roundNumber(total61to90),
        days91To180: roundNumber(total91To180),
        days180Plus: roundNumber(total180Plus),
        days90Plus: roundNumber(total90Plus),
        totalOutstanding: roundNumber(grandTotal)
      }
    };
  }

  getGstSummary({ startDate = null, endDate = null } = {}) {
    const taxRecords = jsonStore.readSync('tax_records.json') || [];

    let inputCgst = toDecimal(0);
    let inputSgst = toDecimal(0);
    let inputIgst = toDecimal(0);
    let outputCgst = toDecimal(0);
    let outputSgst = toDecimal(0);
    let outputIgst = toDecimal(0);

    taxRecords.forEach((r) => {
      if (startDate && r.date < startDate) return;
      if (endDate && r.date > endDate) return;

      const cgst = toDecimal(r.cgst || 0);
      const sgst = toDecimal(r.sgst || 0);
      const igst = toDecimal(r.igst || 0);

      if (r.direction === 'INPUT' || r.direction === 'OUTPUT_REVERSAL') {
        inputCgst = add(inputCgst, cgst);
        inputSgst = add(inputSgst, sgst);
        inputIgst = add(inputIgst, igst);
      } else if (r.direction === 'OUTPUT' || r.direction === 'INPUT_REVERSAL') {
        outputCgst = add(outputCgst, cgst);
        outputSgst = add(outputSgst, sgst);
        outputIgst = add(outputIgst, igst);
      }
    });

    const totalInputGst = add(inputCgst, add(inputSgst, inputIgst));
    const totalOutputGst = add(outputCgst, add(outputSgst, outputIgst));
    const netTaxLiability = subtract(totalOutputGst, totalInputGst);

    return {
      inputGst: {
        cgst: roundNumber(inputCgst),
        sgst: roundNumber(inputSgst),
        igst: roundNumber(inputIgst),
        total: roundNumber(totalInputGst)
      },
      outputGst: {
        cgst: roundNumber(outputCgst),
        sgst: roundNumber(outputSgst),
        igst: roundNumber(outputIgst),
        total: roundNumber(totalOutputGst)
      },
      netTaxLiability: roundNumber(netTaxLiability),
      isRefundable: netTaxLiability.isLessThan(0),
      records: taxRecords
    };
  }
}

export const reportService = new ReportService();
export default reportService;
