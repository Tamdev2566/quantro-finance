import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { purchasesService } from '../../services/purchasesService';
import { showNotification } from '../../store';
import DataTable from '../../components/Common/DataTable';
import PageHeader from '../../components/Common/PageHeader';
import FormLayout from '../../components/Common/FormLayout';
import AsyncAutocomplete from '../../components/Common/AsyncAutocomplete';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import {
  Box,
  Typography,
  Button,
  Grid,
  TextField,
  MenuItem,
  Chip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';

export default function DebitNotesView() {
  const dispatch = useDispatch();
  const refreshKey = useSelector((state) => state.finance.refreshKey);
  const [debitNotes, setDebitNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);

  const [billId, setBillId] = useState('');
  const [noteDate, setNoteDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('Purchase Return');
  const [amount, setAmount] = useState('');
  const [taxRate, setTaxRate] = useState(18);
  const [desc, setDesc] = useState('');

  const fetchDebitNotes = async () => {
    try {
      setLoading(true);
      const res = await purchasesService.getDebitNotes();
      setDebitNotes(res.data || []);
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebitNotes();
  }, [refreshKey]);

  const handleOpenCreate = () => {
    setBillId('');
    setNoteDate(new Date().toISOString().slice(0, 10));
    setReason('Purchase Return');
    setAmount('');
    setTaxRate(18);
    setDesc('');
    setOpenModal(true);
  };

  const handleCreate = async () => {
    if (!billId || !amount || parseFloat(amount) <= 0) {
      alert('Please select a vendor bill and enter a valid debit amount');
      return;
    }

    try {
      await purchasesService.createDebitNote({
        billId,
        noteDate,
        reason,
        amount: parseFloat(amount),
        taxRate: parseFloat(taxRate),
        itemDescription: desc
      });
      dispatch(showNotification({ message: 'Debit Note issued & vendor liability reduced!', severity: 'success' }));
      setOpenModal(false);
      fetchDebitNotes();
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    {
      header: 'Debit Note #',
      field: 'noteNumber',
      width: 150,
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 700, color: '#e5a93c' }}>
          {row.noteNumber}
        </Typography>
      )
    },
    { header: 'Date', field: 'noteDate', width: 120 },
    { header: 'Original Bill #', field: 'vendorBillNumber', width: 160 },
    { header: 'Vendor / Supplier', field: 'vendorName', minWidth: 200 },
    { header: 'Reason', field: 'reason', width: 170 },
    {
      header: 'Taxable (₹)',
      align: 'right',
      render: (row) => `₹${(row.subtotal || 0).toLocaleString('en-IN')}`
    },
    {
      header: 'ITC Reversal (₹)',
      align: 'right',
      render: (row) => `₹${(row.taxAmount || 0).toLocaleString('en-IN')}`
    },
    {
      header: 'Total Debit (₹)',
      align: 'right',
      render: (row) => (
        <Typography variant="body2" sx={{ fontWeight: 800, color: '#10b981' }}>
          -₹{(row.grandTotal || 0).toLocaleString('en-IN')}
        </Typography>
      )
    },
    {
      header: 'Status',
      width: 110,
      render: (row) => (
        <Chip
          size="small"
          label={row.status || 'Posted'}
          color={row.status === 'Draft' ? 'default' : 'success'}
          sx={{ fontWeight: 700, fontSize: '0.72rem', borderRadius: '4px' }}
        />
      )
    }
  ];

  if (openModal) {
    return (
      <FormLayout
        title="Issue Vendor Debit Note"
        backLabel="Back to Debit Notes"
        onBack={() => setOpenModal(false)}
        onCancel={() => setOpenModal(false)}
        onSave={handleCreate}
        saveLabel="Post Debit Note"
        savingLabel="Posting..."
      >
        <Grid container spacing={2.5}>
            <Grid item xs={12} sm={8}>
              <AsyncAutocomplete
                type="bills"
                label="Select Eligible Vendor Bill *"
                placeholder="Type to search bill number or vendor..."
                value={billId}
                onChange={(val) => setBillId(val)}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <DatePicker
                label="Debit Note Date"
                value={noteDate ? dayjs(noteDate) : null}
                onChange={(val) => setNoteDate(val && val.isValid() ? val.format('YYYY-MM-DD') : '')}
                slotProps={{
                  textField: {
                    fullWidth: true,
                    size: 'small'
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="Adjustment Reason"
                size="small"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                <MenuItem value="Purchase Return">Purchase Return / Goods Sent Back</MenuItem>
                <MenuItem value="Rate Difference / Discount">Rate Difference / Supplier Discount</MenuItem>
                <MenuItem value="Defective Materials">Defective / Damaged Materials</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                select
                fullWidth
                label="GST Tax Rate (%)"
                size="small"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
              >
                <MenuItem value={0}>0% (Exempt)</MenuItem>
                <MenuItem value={5}>5%</MenuItem>
                <MenuItem value={12}>12%</MenuItem>
                <MenuItem value={18}>18% (Standard)</MenuItem>
                <MenuItem value={28}>28%</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Item / Material Description"
                size="small"
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Details of materials returned or discount granted..."
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                type="number"
                label="Taxable Amount to Debit (₹)"
                size="small"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                inputProps={{ min: 0.01, step: 0.01 }}
              />
            </Grid>
          </Grid>
      </FormLayout>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <PageHeader
        title="Debit Notes"
        description="Issue purchase returns and supplier payable adjustments with ITC reversal."
        actions={
          <Button
            variant="contained"
            startIcon={<AddIcon sx={{ fontSize: 18 }} />}
            onClick={handleOpenCreate}
            sx={{ height: 38, bgcolor: '#2563EB', color: '#FFFFFF', borderRadius: '6px', '&:hover': { bgcolor: '#1D4ED8' } }}
          >
            Issue Debit Note
          </Button>
        }
      />

      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DataTable
          columns={columns}
          rows={debitNotes}
          loading={loading}
          defaultPageSize={10}
          emptyMessage="No debit notes issued."
        />
      </Box>
    </Box>
  );
}
