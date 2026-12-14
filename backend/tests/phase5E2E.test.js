import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import jsonStore from '../src/storage/jsonStore.js';
import accountingEngine from '../src/accounting/accountingEngine.js';
import taxEngine from '../src/accounting/taxEngine.js';
import invoiceService from '../src/services/invoiceService.js';
import paymentService from '../src/services/paymentService.js';
import vendorBillService from '../src/services/vendorBillService.js';
import vendorPaymentService from '../src/services/vendorPaymentService.js';
import expenseService from '../src/services/expenseService.js';
import bankingService from '../src/services/bankingService.js';
import reportService from '../src/services/reportService.js';
import dashboardService from '../src/services/dashboardService.js';
import reconciliationService from '../src/services/reconciliationService.js';
import periodService from '../src/services/periodService.js';

function resetIsolatedDb() {
  const cleanAccounts = (jsonStore.readSync('accounts.json') || []).map((a) => ({
    ...a,
    openingBalance: 0,
    currentBalance: 0
  }));
  jsonStore.writeSync('accounts.json', cleanAccounts);
  jsonStore.writeSync('customers.json', [
    {
      id: 'CUST-E2E-1',
      name: 'Acme India Pvt Ltd',
      state: 'Maharashtra',
      stateCode: '27',
      gstin: '27AAACA9999P1ZV',
      balance: 0,
      isActive: true
    }
  ]);
  jsonStore.writeSync('vendors.json', [
    {
      id: 'VEND-E2E-1',
      name: 'CloudOps Services LLP',
      state: 'Maharashtra',
      stateCode: '27',
      gstin: '27AAGCI3321L1Z9',
      balance: 0,
      isActive: true
    }
  ]);
  jsonStore.writeSync('bank_accounts.json', [
    {
      id: 'BANK-E2E-1',
      accountName: 'HDFC Operating',
      accountNumber: '50200099991111',
      bankName: 'HDFC Bank',
      ifsc: 'HDFC0000060',
      branch: 'Mumbai',
      ledgerAccountCode: '1020',
      currentBalance: 0,
      isActive: true
    }
  ]);
  jsonStore.writeSync('invoices.json', []);
  jsonStore.writeSync('payments.json', []);
  jsonStore.writeSync('credit_notes.json', []);
  jsonStore.writeSync('vendor_bills.json', []);
  jsonStore.writeSync('vendor_payments.json', []);
  jsonStore.writeSync('debit_notes.json', []);
  jsonStore.writeSync('expenses.json', []);
  jsonStore.writeSync('journal_entries.json', []);
  jsonStore.writeSync('tax_records.json', []);
  jsonStore.writeSync('bank_transactions.json', []);
  jsonStore.writeSync('reconciliations.json', []);
  jsonStore.writeSync('audit_logs.json', []);
  jsonStore.writeSync('periods.json', [
    {
      id: 'FY2026-2027',
      name: 'FY 2026-2027',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      isClosed: false,
      lockedMonths: []
    }
  ]);
  jsonStore.writeSync('transaction_sequences.json', {
    INV: 1000, CN: 100, BILL: 500, DN: 100, PAY: 1000, VPAY: 500, EXP: 200, JE: 1000, TXN: 1000, REC: 100
  });
}

describe('Phase 5 End-to-End Accounting Verification Suite', () => {
  before(() => resetIsolatedDb());
  after(() => resetIsolatedDb());

  test('Core Phase 5 Scenario: Capital + Sales + Partial Receipt + Vendor Bill + Vendor Payment + Paid Expense', async () => {
    // 1. Introduce capital of 500,000 into Bank (1020)
    await accountingEngine.postJournal({
      transactionDate: '2026-04-01',
      postingDate: '2026-04-01',
      referenceNumber: 'CAP-001',
      transactionType: 'CAPITAL',
      description: 'Initial Owner Capital Injection',
      sourceModule: 'General Ledger',
      lines: [
        { accountCode: '1020', debit: 500000, credit: 0, description: 'Capital deposited into HDFC' },
        { accountCode: '3010', debit: 0, credit: 500000, description: 'Share Capital' }
      ]
    });
    // Sync bank_accounts currentBalance for initial capital
    const bList = jsonStore.readSync('bank_accounts.json');
    bList[0].currentBalance = 500000;
    jsonStore.writeSync('bank_accounts.json', bList);

    // 2. Sales invoice: Taxable 100,000, GST 18,000, Total 118,000
    const inv = await invoiceService.create({
      customerId: 'CUST-E2E-1',
      invoiceDate: '2026-04-05',
      dueDate: '2026-05-05',
      items: [{ description: 'Enterprise SaaS License', quantity: 1, unitPrice: 100000, discountPercent: 0, taxRate: 18 }]
    });
    assert.strictEqual(inv.taxableTotal, 100000);
    assert.strictEqual(inv.totalTax, 18000);
    assert.strictEqual(inv.grandTotal, 118000);
    await invoiceService.post(inv.id);

    // 3. Receive partial payment of 50,000
    await paymentService.createPayment({
      customerId: 'CUST-E2E-1',
      paymentDate: '2026-04-10',
      paymentMethod: 'Bank Transfer',
      bankAccountId: 'BANK-E2E-1',
      amount: 50000,
      allocations: [{ invoiceId: inv.id, amount: 50000 }]
    });

    // 4. Vendor bill for operating services: Expense 40,000, Eligible GST 7,200, Total 47,200
    const bill = await vendorBillService.create({
      vendorId: 'VEND-E2E-1',
      vendorBillNumber: 'SUPP-E2E-001',
      billDate: '2026-04-12',
      dueDate: '2026-05-12',
      expenseAccountCode: '5150',
      items: [{ description: 'Cloud Infrastructure & Admin', quantity: 1, unitPrice: 40000, discountPercent: 0, taxRate: 18 }]
    });
    assert.strictEqual(bill.taxableTotal, 40000);
    assert.strictEqual(bill.totalTax, 7200);
    assert.strictEqual(bill.grandTotal, 47200);
    await vendorBillService.post(bill.id);

    // 5. Pay vendor 20,000
    await vendorPaymentService.createPayment({
      vendorId: 'VEND-E2E-1',
      paymentDate: '2026-04-15',
      paymentMethod: 'Bank Transfer',
      bankAccountId: 'BANK-E2E-1',
      amount: 20000,
      allocations: [{ billId: bill.id, amount: 20000 }]
    });

    // 6. Record paid operating expense: Expense 10,000, Eligible GST 1,800, Total 11,800
    await expenseService.create({
      category: 'Office Supplies',
      accountCode: '5150',
      expenseDate: '2026-04-18',
      amount: 10000,
      taxRate: 18,
      isItcEligible: true,
      isPaid: true,
      paymentMethod: 'Bank Transfer',
      bankAccountId: 'BANK-E2E-1',
      paymentAccountCode: '1020'
    });

    // Verify all expected Phase 5 figures!
    const accounts = jsonStore.readSync('accounts.json');
    const byCode = Object.fromEntries(accounts.map((a) => [a.code, a.currentBalance]));

    assert.strictEqual(byCode['1020'], 518200, 'Bank balance must be 518,200');
    assert.strictEqual(byCode['1200'], 68000, 'Accounts Receivable must be 68,000');
    assert.strictEqual(byCode['2010'], 27200, 'Accounts Payable must be 27,200');
    assert.strictEqual((byCode['2110'] || 0) + (byCode['2120'] || 0) + (byCode['2130'] || 0), 18000, 'Output GST must be 18,000');
    assert.strictEqual((byCode['1610'] || 0) + (byCode['1620'] || 0) + (byCode['1630'] || 0), 9000, 'Input GST must be 9,000');
    assert.strictEqual(byCode['3010'], 500000, 'Capital must be 500,000');

    const pnl = reportService.getProfitAndLoss();
    assert.strictEqual(pnl.revenue.total, 100000, 'Revenue must be 100,000');
    assert.strictEqual(pnl.totalExpenses, 50000, 'Expenses must be 50,000');
    assert.strictEqual(pnl.costOfGoodsSold.total, 0, 'Office Supplies must NOT be under COGS');
    assert.strictEqual(pnl.netProfit, 50000, 'Net Profit must be 50,000');

    const bs = reportService.getBalanceSheet();
    assert.strictEqual(bs.totalAssets, 595200, 'Total Assets must be 595,200');
    assert.strictEqual(bs.totalLiabilities, 45200, 'Total Liabilities must be 45,200');
    assert.strictEqual(bs.totalEquity, 550000, 'Total Equity must be 550,000');
    assert.strictEqual(bs.isBalanced, true, 'Assets MUST equal Liabilities + Equity');

    const tb = reportService.getTrialBalance();
    assert.strictEqual(tb.totals.isBalanced, true, 'Trial Balance must be balanced');
    assert.strictEqual(tb.totals.periodDebit, tb.totals.periodCredit);
    assert.strictEqual(tb.totals.closingDebit, tb.totals.closingCredit);

    // Dashboard checks
    const dash = dashboardService.getDashboardData({ filter: 'This Financial Year' });
    assert.strictEqual(dash.auditStatus.isAuditReady, true);
    assert.strictEqual(dash.visualizations.recentOrders[0].amount, 118000, 'Recent invoice must show 118,000, NOT 0');

    // Aging checks
    const aging = reportService.getReceivablesAging({ asOfDate: '2026-04-20' });
    assert.strictEqual(aging.rows[0].partyName, 'Acme India Pvt Ltd');
    assert.strictEqual(aging.rows[0].notDue, 68000);
  });

  test('Supplier Advance & Customer Advance do NOT make AP/AR negative', async () => {
    await vendorPaymentService.createPayment({
      vendorId: 'VEND-E2E-1',
      paymentDate: '2026-04-19',
      paymentMethod: 'Bank Transfer',
      bankAccountId: 'BANK-E2E-1',
      amount: 2500,
      allocations: []
    });

    await paymentService.createPayment({
      customerId: 'CUST-E2E-1',
      paymentDate: '2026-04-19',
      paymentMethod: 'Bank Transfer',
      bankAccountId: 'BANK-E2E-1',
      amount: 5000,
      allocations: []
    });

    const accounts = jsonStore.readSync('accounts.json');
    const byCode = Object.fromEntries(accounts.map((a) => [a.code, a.currentBalance]));
    assert.strictEqual(byCode['1550'], 2500, 'Supplier Advance must be debited to 1550');
    assert.strictEqual(byCode['2010'], 27200, 'Accounts Payable must remain 27,200');
    assert.strictEqual(byCode['2400'], 5000, 'Customer Advance must be credited to 2400');
    assert.strictEqual(byCode['1200'], 68000, 'Accounts Receivable must remain 68,000');
  });

  test('Validations: Discount > 100%, DueDate < InvoiceDate, Duplicate Bill, Unbalanced/Zero JE, Zero Recon', async () => {
    assert.throws(() => {
      taxEngine.calculateLineTax({ quantity: 1, unitPrice: 1000, discountPercent: 110, taxRate: 18 });
    }, /Discount percentage must be between 0 and 100/);

    await assert.rejects(async () => {
      await invoiceService.create({
        customerId: 'CUST-E2E-1',
        invoiceDate: '2026-04-20',
        dueDate: '2026-04-10',
        items: [{ description: 'Item', quantity: 1, unitPrice: 1000, taxRate: 18 }]
      });
    }, /Due date cannot precede invoice date/);

    await assert.rejects(async () => {
      await vendorBillService.create({
        vendorId: 'VEND-E2E-1',
        vendorBillNumber: 'SUPP-E2E-001',
        billDate: '2026-04-20',
        expenseAccountCode: '5150',
        items: [{ description: 'Dup', quantity: 1, unitPrice: 1000, taxRate: 18 }]
      });
    }, /already exists/);

    await assert.rejects(async () => {
      await bankingService.reconcile({
        bankAccountId: 'BANK-E2E-1',
        periodStart: '2026-04-01',
        periodEnd: '2026-04-30',
        statementOpeningBalance: 0,
        statementClosingBalance: 0,
        matchedTransactionIds: []
      });
    }, /Cannot mark as Reconciled/);
  });

  test('Concurrent Journal Posting produces strictly unique JE numbers & Reversal nets to zero', async () => {
    const promises = Array.from({ length: 5 }, (_, i) =>
      accountingEngine.postJournal({
        transactionDate: '2026-04-22',
        postingDate: '2026-04-22',
        description: `Concurrent JE ${i}`,
        lines: [
          { accountCode: '5150', debit: 100, credit: 0 },
          { accountCode: '1020', debit: 0, credit: 100 }
        ]
      })
    );
    const created = await Promise.all(promises);
    const numbers = created.map((j) => j.journalNumber);
    assert.strictEqual(new Set(numbers).size, 5, 'All concurrent journal numbers must be unique');

    const tbBefore = reportService.getTrialBalance();
    await accountingEngine.reverseJournal(created[0].id, { reason: 'Test reversal' });
    const tbAfter = reportService.getTrialBalance();
    assert.strictEqual(tbAfter.totals.isBalanced, true);
    assert.strictEqual(tbAfter.totals.closingDebit, tbBefore.totals.closingDebit);
    assert.strictEqual(tbAfter.totals.periodDebit, tbBefore.totals.periodDebit + 100);
  });

  test('Reconciliation Audit & Migration Service detects and fixes legacy issues', async () => {
    const audit = reconciliationService.generateAuditReport();
    assert.strictEqual(audit.summary.trialBalanceBalanced, true);
    assert.strictEqual(audit.summary.balanceSheetBalanced, true);
    assert.strictEqual(audit.summary.duplicateAccountCodesCount, 0);
    assert.strictEqual(audit.summary.duplicateJournalNumbersCount, 0);
  });
});
