import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { reportsService } from '../../services/reportsService';
import { showNotification } from '../../store';
import StatCard from '../../components/Common/StatCard';
import DataTable from '../../components/Common/DataTable';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Grid
} from '@mui/material';
import Receipt from '@mui/icons-material/Receipt';
import ShoppingCart from '@mui/icons-material/ShoppingCart';

import ReportActionsToolbar from '../../components/Common/ReportActionsToolbar';
import { exportToExcel, exportToPdf } from '../../utils/reportExport';

export default function AgingReportsView({ defaultType = 'receivables' }) {
  const dispatch = useDispatch();
  const refreshKey = useSelector((state) => state.finance.refreshKey);
  const company = useSelector((state) => state.finance.company);
  const [tab, setTab] = useState(defaultType === 'payables' ? 1 : 0);
  const [recData, setRecData] = useState(null);
  const [payData, setPayData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTab(defaultType === 'payables' ? 1 : 0);
  }, [defaultType]);

  const fetchAging = async () => {
    try {
      setLoading(true);
      const [rRes, pRes] = await Promise.all([
        reportsService.getReceivablesAging(),
        reportsService.getPayablesAging()
      ]);
      setRecData(rRes.data);
      setPayData(pRes.data);
    } catch (err) {
      dispatch(showNotification({ message: err.message, severity: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAging();
  }, [refreshKey]);

  const isReceivables = tab === 0;
  const activeData = isReceivables ? recData : payData;
  const summary = activeData?.summary || {};
  const rows = activeData?.rows || [];

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = () => {
    const tableRows = rows.map((r) => [
      r.partyName,
      `INR ${(r.current || 0).toLocaleString('en-IN')}`,
      `INR ${(r.days31To60 || 0).toLocaleString('en-IN')}`,
      `INR ${(r.days61To90 || 0).toLocaleString('en-IN')}`,
      `INR ${(r.days90Plus || 0).toLocaleString('en-IN')}`,
      `INR ${(r.totalOutstanding || 0).toLocaleString('en-IN')}`
    ]);

    tableRows.push([
      'TOTAL AGING BUCKETS',
      `INR ${(summary.current || 0).toLocaleString('en-IN')}`,
      `INR ${(summary.days31To60 || 0).toLocaleString('en-IN')}`,
      `INR ${(summary.days61To90 || 0).toLocaleString('en-IN')}`,
      `INR ${(summary.days90Plus || 0).toLocaleString('en-IN')}`,
      `INR ${(summary.totalOutstanding || 0).toLocaleString('en-IN')}`
    ]);

    exportToPdf({
      title: isReceivables ? 'Accounts Receivable Aging Analysis' : 'Accounts Payable Aging Analysis',
      subtitle: `Overdue exposure by aging bracket as on ${new Date().toLocaleDateString('en-IN')}`,
      company,
      headers: [isReceivables ? 'Customer Name' : 'Vendor Name', '0–30 Days', '31–60 Days', '61–90 Days', '90+ Days', 'Total Balance'],
      rows: tableRows,
      fileName: isReceivables ? 'Receivables_Aging_Report' : 'Payables_Aging_Report',
      columnStyles: {
        0: { cellWidth: 160 },
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right', fontStyle: 'bold' }
      }
    });
  };

  const handleExportExcel = () => {
    const excelRows = [
      [company?.legalName || company?.name || 'Apex Global Enterprises Private Limited'],
      [isReceivables ? 'Customer Receivables Aging Report' : 'Vendor Payables Aging Report'],
      ['Generated On', new Date().toLocaleString('en-IN')],
      [],
      [isReceivables ? 'Customer Name' : 'Vendor Name', '0–30 Days (INR)', '31–60 Days (INR)', '61–90 Days (INR)', '90+ Days (INR)', 'Total Outstanding (INR)']
    ];

    rows.forEach((r) => {
      excelRows.push([
        r.partyName,
        r.current || 0,
        r.days31To60 || 0,
        r.days61To90 || 0,
        r.days90Plus || 0,
        r.totalOutstanding || 0
      ]);
    });

    excelRows.push([]);
    excelRows.push([
      'TOTAL OVERDUE',
      summary.current || 0,
      summary.days31To60 || 0,
      summary.days61To90 || 0,
      summary.days90Plus || 0,
      summary.totalOutstanding || 0
    ]);

    exportToExcel(isReceivables ? 'Receivables_Aging' : 'Payables_Aging', excelRows, 'Aging Analysis');
  };

  const columns = [
    {
      header: isReceivables ? 'Customer Name' : 'Vendor Name',
      field: 'partyName',
      minWidth: 190,
      cellStyle: { fontWeight: 700, color: '#0f172a' },
      render: (r) => r.partyName || r.customerName || r.vendorName || 'Unknown Party'
    },
    {
      header: 'Not Due',
      field: 'notDue',
      align: 'right',
      width: 120,
      render: (r) => (r.notDue ? `₹${r.notDue.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: '1–30 Days',
      field: 'days1To30',
      align: 'right',
      width: 120,
      cellStyle: (r) => ({
        color: r.days1To30 > 0 ? '#10b981' : '#64748b',
        fontWeight: r.days1To30 > 0 ? 600 : 400
      }),
      render: (r) => (r.days1To30 ? `₹${r.days1To30.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: '31–60 Days',
      field: 'days31To60',
      align: 'right',
      width: 120,
      cellStyle: (r) => ({
        color: r.days31To60 > 0 ? '#e5a93c' : '#64748b',
        fontWeight: r.days31To60 > 0 ? 600 : 400
      }),
      render: (r) => (r.days31To60 ? `₹${r.days31To60.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: '61–90 Days',
      field: 'days61To90',
      align: 'right',
      width: 120,
      cellStyle: (r) => ({
        color: r.days61To90 > 0 ? '#ea580c' : '#64748b',
        fontWeight: r.days61To90 > 0 ? 600 : 400
      }),
      render: (r) => (r.days61To90 ? `₹${r.days61To90.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: '91–180 Days',
      field: 'days91To180',
      align: 'right',
      width: 125,
      cellStyle: (r) => ({
        color: r.days91To180 > 0 ? '#dc2626' : '#64748b',
        fontWeight: r.days91To180 > 0 ? 700 : 400
      }),
      render: (r) => (r.days91To180 ? `₹${r.days91To180.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: '180+ Days',
      field: 'days180Plus',
      align: 'right',
      width: 125,
      cellStyle: (r) => ({
        color: r.days180Plus > 0 ? '#991b1b' : '#64748b',
        fontWeight: r.days180Plus > 0 ? 700 : 400
      }),
      render: (r) => (r.days180Plus ? `₹${r.days180Plus.toLocaleString('en-IN')}` : '₹0')
    },
    {
      header: 'Total Outstanding (₹)',
      field: 'totalOutstanding',
      align: 'right',
      width: 160,
      cellStyle: { fontWeight: 800, color: '#0f172a' },
      render: (r) => (r.totalOutstanding ? `₹${r.totalOutstanding.toLocaleString('en-IN')}` : '₹0')
    }
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: 1400, mx: 'auto', height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Box sx={{ flexShrink: 0, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' }, gap: 1.5, mb: 1.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '1.25rem', sm: '1.45rem' } }}>
            Aging Analysis (Accounts Receivable & Payable)
          </Typography>
        </Box>

        <ReportActionsToolbar
          onPrint={handlePrint}
          onExportPdf={handleExportPdf}
          onExportExcel={handleExportExcel}
        />
      </Box>

      <Tabs
        value={tab}
        onChange={(_, val) => setTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          flexShrink: 0,
          mb: 1.5,
          minHeight: 38,
          '& .MuiTab-root': {
            borderRadius: '4px',
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.85rem',
            minHeight: 38,
            py: 0.5,
            mr: 1
          },
          '& .Mui-selected': {
            color: '#e5a93c !important'
          },
          '& .MuiTabs-indicator': {
            backgroundColor: '#e5a93c',
            height: 3,
            borderRadius: 3
          }
        }}
      >
        <Tab icon={<Receipt sx={{ fontSize: 18 }} />} iconPosition="start" label="Customer Receivables Aging" />
        <Tab icon={<ShoppingCart sx={{ fontSize: 18 }} />} iconPosition="start" label="Vendor Payables Aging" />
      </Tabs>

      <Grid container spacing={1.5} sx={{ flexShrink: 0, mb: 1.5 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="0–30 Days (Current)" value={summary.current || 0} color="#10b981" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="31–60 Days" value={summary.days31To60 || 0} color="#e5a93c" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="61–90 Days" value={summary.days61To90 || 0} color="#ea580c" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="90+ Days Overdue" value={summary.days90Plus || 0} color="#ef4444" />
        </Grid>
      </Grid>

      <Box className="printable-report" sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          defaultPageSize={10}
          emptyMessage="No overdue aging balances found in this ledger."
        />
      </Box>
    </Box>
  );
}
