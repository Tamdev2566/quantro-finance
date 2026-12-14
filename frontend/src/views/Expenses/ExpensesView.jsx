import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { expensesService } from '../../services/expensesService';
import { showNotification } from '../../store';
import DataTable from '../../components/Common/DataTable';
import PageHeader from '../../components/Common/PageHeader';
import ExpenseFormModal from './ExpenseFormModal';
import {
  Box,
  Typography,
  Button,
  Chip,
  TextField,
  MenuItem
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

export default function ExpensesView() {
  const dispatch = useDispatch();
  const refreshKey = useSelector((state) => state.finance.refreshKey);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [openModal, setOpenModal] = useState(false);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const res = await expensesService.getExpenses();
      setExpenses(res.data || []);
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, [refreshKey]);

  const filtered = expenses.filter((e) => {
    const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
    const matchesSearch = !searchText ||
      e.expenseNumber?.toLowerCase().includes(searchText.toLowerCase()) ||
      e.description?.toLowerCase().includes(searchText.toLowerCase()) ||
      e.vendorName?.toLowerCase().includes(searchText.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const columns = [
    {
      header: 'Expense #',
      field: 'expenseNumber',
      width: 140,
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#e5a93c' }}>
          {row.expenseNumber}
        </Typography>
      )
    },
    { header: 'Date', field: 'expenseDate', width: 110 },
    {
      header: 'Category',
      field: 'category',
      width: 160,
      render: (row) => (
        <Chip
          label={row.category}
          size="small"
          sx={{ bgcolor: '#f1f5f9', color: '#475569', fontWeight: 600, fontSize: '0.72rem', borderRadius: '8px' }}
        />
      )
    },
    { header: 'Description', field: 'description', minWidth: 180 },
    { header: 'Payee / Vendor', field: 'vendorName', width: 150 },
    { header: 'Method', field: 'paymentMethod', width: 130 },
    {
      header: 'Taxable (₹)',
      align: 'right',
      render: (row) => `₹${(row.taxableAmount || 0).toLocaleString('en-IN')}`
    },
    {
      header: 'Input GST (₹)',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#16a34a' }}>
          ₹{(row.totalTax || 0).toLocaleString('en-IN')}
        </Typography>
      )
    },
    {
      header: 'Total Paid (₹)',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 800, color: '#ef4444' }}>
          ₹{(row.totalAmount || 0).toLocaleString('en-IN')}
        </Typography>
      )
    },
    {
      header: 'Status',
      align: 'center',
      render: (row) => (
        <Chip
          label={row.status}
          size="small"
          color="primary"
          sx={{ fontWeight: 700, fontSize: '0.72rem', borderRadius: '8px' }}
        />
      )
    }
  ];

  if (openModal) {
    return (
      <ExpenseFormModal
        open={true}
        onClose={() => setOpenModal(false)}
        onSuccess={(msg) => {
          dispatch(showNotification({ message: msg, severity: 'success' }));
          setOpenModal(false);
          fetchExpenses();
        }}
      />
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <PageHeader
        title="Operating Expenses"
        description="Record paid and accrued operating expenses with category-to-ledger mapping and ITC."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 18 }} />}
            onClick={() => setOpenModal(true)}
            sx={{ height: 38, bgcolor: '#2563EB', color: '#FFFFFF', borderRadius: '6px', '&:hover': { bgcolor: '#1D4ED8' } }}
          >
            Record Expense
          </Button>
        }
      />

      <Box sx={{ display: 'flex', gap: 1.5, mb: 1.5, flexWrap: 'wrap', flexShrink: 0 }}>
        <TextField
          size="small"
          placeholder="Search expenses..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          sx={{ width: { xs: '100%', sm: 280 } }}
        />
        <TextField
          select
          size="small"
          label="Category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          sx={{ width: { xs: '100%', sm: 180 } }}
        >
          <MenuItem value="ALL">All Categories</MenuItem>
          <MenuItem value="Rent">Rent</MenuItem>
          <MenuItem value="Salaries & Payroll">Salaries & Payroll</MenuItem>
          <MenuItem value="Utilities & Internet">Utilities & Internet</MenuItem>
          <MenuItem value="Travel & Conveyance">Travel & Conveyance</MenuItem>
          <MenuItem value="Office Supplies">Office Supplies</MenuItem>
          <MenuItem value="Marketing & Ads">Marketing & Ads</MenuItem>
          <MenuItem value="Bank Charges & Fees">Bank Charges & Fees</MenuItem>
        </TextField>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DataTable
          columns={columns}
          rows={filtered}
          loading={loading}
          emptyMessage="No expenses recorded."
        />
      </Box>

    </Box>
  );
}
