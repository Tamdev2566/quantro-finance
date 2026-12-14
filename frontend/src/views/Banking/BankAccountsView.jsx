import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { bankingService } from '../../services/bankingService';
import { showNotification } from '../../store';
import FormLayout from '../../components/Common/FormLayout';
import PageHeader from '../../components/Common/PageHeader';
import FormField from '../../components/Common/FormField';
import AsyncAutocomplete from '../../components/Common/AsyncAutocomplete';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  TextField,
  MenuItem,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  CircularProgress,
  InputAdornment
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import TransferIcon from '@mui/icons-material/CompareArrows';
import BankIcon from '@mui/icons-material/AccountBalance';

export default function BankAccountsView() {
  const dispatch = useDispatch();
  const refreshKey = useSelector((state) => state.finance.refreshKey);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [openTransferModal, setOpenTransferModal] = useState(false);
  const [fromCode, setFromCode] = useState('');
  const [toCode, setToCode] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [transferDesc, setTransferDesc] = useState('');

  const [openNewAccountModal, setOpenNewAccountModal] = useState(false);
  const [newAccData, setNewAccData] = useState({
    accountName: '',
    accountNumber: '',
    bankName: '',
    ifsc: '',
    branch: '',
    openingBalance: 0
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [accRes, txnRes] = await Promise.all([
        bankingService.getBankAccounts(),
        bankingService.getBankTransactions()
      ]);
      const accounts = accRes.data || [];
      setBankAccounts(accounts);
      setTransactions(txnRes.data || []);
      if (accounts.length > 0) {
        if (!selectedAccountId) setSelectedAccountId(accounts[0].id);
        if (!fromCode) setFromCode(accounts[0].ledgerAccountCode || '1020');
        if (!toCode) setToCode('1010');
      }
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [refreshKey]);

  const handleTransfer = async () => {
    const amt = parseFloat(transferAmount);
    if (!amt || amt <= 0) {
      alert('Enter a valid transfer amount');
      return;
    }
    try {
      await bankingService.transferFunds({
        fromAccountCode: fromCode,
        toAccountCode: toCode,
        amount: amt,
        reference: transferRef,
        description: transferDesc
      });
      dispatch(showNotification({ message: 'Fund transfer posted with balanced journal entry!', severity: 'success' }));
      setOpenTransferModal(false);
      setTransferAmount('');
      setTransferRef('');
      setTransferDesc('');
      fetchData();
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    }
  };

  const handleCreateAccount = async () => {
    try {
      await bankingService.createBankAccount(newAccData);
      dispatch(showNotification({ message: 'Bank account added successfully', severity: 'success' }));
      setOpenNewAccountModal(false);
      setNewAccData({
        accountName: '',
        accountNumber: '',
        bankName: '',
        ifsc: '',
        branch: '',
        openingBalance: 0
      });
      fetchData();
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    }
  };

  const selectedAccount = bankAccounts.find((b) => b.id === selectedAccountId);
  const accountTransactions = transactions.filter((t) => t.bankAccountId === selectedAccountId);

  if (openTransferModal) {
    return (
      <FormLayout
        title="Internal Fund Transfer"
        description="Transfer funds between your bank and cash accounts with an automatic balanced journal entry."
        appendBreadcrumb="Fund Transfer"
        helpText="Select distinct source and destination accounts. Transfers automatically post a double-entry journal and update both bank balances."
        compact
        onCancel={() => setOpenTransferModal(false)}
        onSave={handleTransfer}
        saveLabel="Execute Transfer"
        savingLabel="Processing..."
        saveDisabled={!transferAmount || parseFloat(transferAmount) <= 0 || fromCode === toCode}
        validationHint={
          fromCode === toCode
            ? 'Source and destination accounts must be different.'
            : !transferAmount || parseFloat(transferAmount) <= 0
              ? 'Enter a transfer amount greater than ₹0.00.'
              : ''
        }
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', letterSpacing: '0.06em', display: 'block', mb: 2 }}>
          TRANSFER DETAILS
        </Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <FormField label="Transfer From Account" required>
              <AsyncAutocomplete
                type="accounts"
                placeholder="Type code or account name..."
                value={fromCode}
                onChange={(val) => setFromCode(val)}
                extraOptions={[{ id: '1010', label: '1010 - Petty Cash' }]}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Transfer To Account" required>
              <AsyncAutocomplete
                type="accounts"
                placeholder="Type code or account name..."
                value={toCode}
                onChange={(val) => setToCode(val)}
                extraOptions={[{ id: '1010', label: '1010 - Petty Cash' }]}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Amount" required>
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="0.00"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>
                }}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Reference / Cheque #">
              <TextField
                fullWidth
                size="small"
                placeholder="e.g. FT-2026-001"
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
              />
            </FormField>
          </Grid>
          <Grid item xs={12}>
            <FormField label="Description">
              <TextField
                fullWidth
                size="small"
                placeholder="e.g. Cash replenishment for office"
                value={transferDesc}
                onChange={(e) => setTransferDesc(e.target.value)}
              />
            </FormField>
          </Grid>
        </Grid>
      </FormLayout>
    );
  }

  if (openNewAccountModal) {
    const missingFields = !newAccData.accountName || !newAccData.bankName || !newAccData.accountNumber;
    return (
      <FormLayout
        title="Add Bank Account"
        description="Create a bank account to manage financial transactions."
        appendBreadcrumb="New"
        helpText="Creating a bank account automatically links a canonical Bank ledger in your Chart of Accounts and records any opening balance through a balanced opening journal entry."
        compact
        onCancel={() => setOpenNewAccountModal(false)}
        onSave={handleCreateAccount}
        saveLabel="Save Bank Account"
        savingLabel="Saving..."
        saveDisabled={missingFields}
        validationHint={missingFields ? 'Enter Account Title, Bank Name, and Account Number to save.' : ''}
      >
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569', letterSpacing: '0.06em', display: 'block', mb: 2 }}>
          BANK ACCOUNT DETAILS
        </Typography>
        <Grid container spacing={2.5}>
          <Grid item xs={12}>
            <FormField label="Account Title" required>
              <TextField
                fullWidth
                size="small"
                placeholder="Enter account title (e.g. HDFC Operating Current A/c)"
                value={newAccData.accountName}
                onChange={(e) => setNewAccData({ ...newAccData, accountName: e.target.value })}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Bank Name" required>
              <TextField
                fullWidth
                size="small"
                placeholder="Enter bank name (e.g. HDFC Bank)"
                value={newAccData.bankName}
                onChange={(e) => setNewAccData({ ...newAccData, bankName: e.target.value })}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Account Number" required>
              <TextField
                fullWidth
                size="small"
                placeholder="Enter account number"
                value={newAccData.accountNumber}
                onChange={(e) => setNewAccData({ ...newAccData, accountNumber: e.target.value })}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="IFSC Code">
              <TextField
                fullWidth
                size="small"
                placeholder="Enter IFSC code (e.g. HDFC0001234)"
                value={newAccData.ifsc}
                onChange={(e) => setNewAccData({ ...newAccData, ifsc: e.target.value.toUpperCase() })}
              />
            </FormField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormField label="Opening Balance">
              <TextField
                fullWidth
                size="small"
                type="number"
                placeholder="0.00"
                value={newAccData.openingBalance}
                onChange={(e) => setNewAccData({ ...newAccData, openingBalance: parseFloat(e.target.value || 0) })}
                inputProps={{ min: 0, step: 0.01 }}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>
                }}
              />
            </FormField>
          </Grid>
        </Grid>
      </FormLayout>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <PageHeader
        title="Bank Accounts"
        description="Manage your bank accounts, balances and transactions."
        count={bankAccounts.length}
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<TransferIcon sx={{ fontSize: 18 }} />}
              onClick={() => setOpenTransferModal(true)}
              sx={{
                height: 38,
                bgcolor: '#FFFFFF',
                borderColor: '#CBD5E1',
                color: '#334155',
                borderRadius: '6px'
              }}
            >
              Transfer
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon sx={{ fontSize: 18 }} />}
              onClick={() => setOpenNewAccountModal(true)}
              sx={{
                height: 38,
                bgcolor: '#2563EB',
                color: '#FFFFFF',
                borderRadius: '6px',
                '&:hover': { bgcolor: '#1D4ED8' }
              }}
            >
              Add Bank Account
            </Button>
          </>
        }
      />

      <Grid container spacing={1.5} sx={{ flexShrink: 0, mb: 1.5 }}>
        {bankAccounts.map((b) => (
          <Grid item xs={12} sm={6} md={4} key={b.id}>
            <Card
              onClick={() => setSelectedAccountId(b.id)}
              sx={{
                cursor: 'pointer',
                p: 1.8,
                borderRadius: '4px',
                border: selectedAccountId === b.id ? '2px solid #e5a93c' : '1px solid #e2e8f0',
                boxShadow: selectedAccountId === b.id ? '0 4px 16px rgba(229, 169, 60, 0.2)' : '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'all 0.15s ease'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <BankIcon sx={{ color: '#e5a93c', fontSize: 24 }} />
                <Chip label={b.currency} size="small" sx={{ fontWeight: 700, borderRadius: '4px', height: 20, fontSize: '0.7rem' }} />
              </Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                {b.accountName}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.8 }}>
                {b.bankName} • {b.accountNumber}
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
                ₹{(b.currentBalance || 0).toLocaleString('en-IN')}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', border: '1px solid #e2e8f0', borderRadius: '4px', boxShadow: '0 4px 20px -2px rgba(0,0,0,0.03)', overflow: 'hidden' }}>
        <Box sx={{ flexShrink: 0, p: 1.5, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
            Transaction Feed – {selectedAccount?.accountName || 'All'}
          </Typography>
          <Chip label={`${accountTransactions.length} items`} size="small" sx={{ borderRadius: '4px', height: 20, fontSize: '0.72rem' }} />
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Date</TableCell>
                <TableCell sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Reference</TableCell>
                <TableCell sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Description</TableCell>
                <TableCell align="right" sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Deposit (₹)</TableCell>
                <TableCell align="right" sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Withdrawal (₹)</TableCell>
                <TableCell align="right" sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Balance (₹)</TableCell>
                <TableCell align="center" sx={{ bgcolor: '#151621', color: '#ffffff', fontWeight: 700, py: 1 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={24} sx={{ color: '#e5a93c' }} />
                  </TableCell>
                </TableRow>
              ) : accountTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#94a3b8' }}>
                    No bank transactions recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                accountTransactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell sx={{ fontWeight: 600 }}>{t.date}</TableCell>
                    <TableCell>{t.reference || '—'}</TableCell>
                    <TableCell>{t.description}</TableCell>
                    <TableCell align="right" sx={{ color: '#16a34a', fontWeight: 700 }}>
                      {t.type === 'DEPOSIT' ? `+₹${t.amount.toLocaleString('en-IN')}` : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ color: '#dc2626', fontWeight: 700 }}>
                      {t.type === 'WITHDRAWAL' ? `-₹${t.amount.toLocaleString('en-IN')}` : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      ₹{(t.runningBalance || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={t.reconciled ? 'Matched' : 'Unreconciled'}
                        variant={t.reconciled ? 'filled' : 'outlined'}
                        color={t.reconciled ? 'success' : 'default'}
                        sx={{ fontSize: '0.7rem', borderRadius: '4px' }}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Box>
      </Card>
    </Box>
  );
}
