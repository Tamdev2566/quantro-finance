import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumbs, Link, Typography } from '@mui/material';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

const ROUTE_TRAIL_MAP = {
  '/dashboard': [{ label: 'Dashboard', path: '/dashboard' }],
  '/invoices': [{ label: 'Sales', path: '/invoices' }, { label: 'Sales Invoices' }],
  '/payments': [{ label: 'Sales', path: '/invoices' }, { label: 'Customer Receipts' }],
  '/credit-notes': [{ label: 'Sales', path: '/invoices' }, { label: 'Credit Notes' }],
  '/customers': [{ label: 'Sales', path: '/invoices' }, { label: 'Customer Master' }],
  '/receivables-aging': [{ label: 'Sales', path: '/invoices' }, { label: 'Receivables Aging' }],
  '/vendor-bills': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Bills' }],
  '/vendor-payments': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Payments' }],
  '/debit-notes': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Debit Notes' }],
  '/vendors': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Master' }],
  '/payables-aging': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Payables Aging' }],
  '/accounts': [{ label: 'Accounting', path: '/accounts' }, { label: 'Chart of Accounts' }],
  '/journals': [{ label: 'Accounting', path: '/journals' }, { label: 'Journal Entries' }],
  '/general-ledger': [{ label: 'Accounting', path: '/general-ledger' }, { label: 'General Ledger' }],
  '/trial-balance': [{ label: 'Accounting', path: '/trial-balance' }, { label: 'Trial Balance' }],
  '/tax': [{ label: 'Taxation', path: '/tax' }, { label: 'GST Summary' }],
  '/bank-accounts': [{ label: 'Banking & Cash', path: '/bank-accounts' }, { label: 'Bank Accounts' }],
  '/reconciliation': [{ label: 'Banking & Cash', path: '/bank-accounts' }, { label: 'Bank Reconciliation' }],
  '/expenses': [{ label: 'Expenses', path: '/expenses' }, { label: 'Operating Expenses' }],
  '/expense-categories': [{ label: 'Expenses', path: '/expenses' }, { label: 'Expense Categories' }],
  '/profit-loss': [{ label: 'Financial Reports', path: '/profit-loss' }, { label: 'Profit & Loss' }],
  '/balance-sheet': [{ label: 'Financial Reports', path: '/balance-sheet' }, { label: 'Balance Sheet' }],
  '/cash-flow': [{ label: 'Financial Reports', path: '/cash-flow' }, { label: 'Cash Flow Statement' }],
  '/budgets': [{ label: 'Financial Reports', path: '/budgets' }, { label: 'Department Budgets' }],
  '/company-settings': [{ label: 'Settings', path: '/company-settings' }, { label: 'Company & Fiscal Year' }],
  '/backup-restore': [{ label: 'Settings', path: '/company-settings' }, { label: 'Backup & Restore' }],
  '/audit-logs': [{ label: 'Settings', path: '/company-settings' }, { label: 'Audit Logs' }]
};

export default function BreadcrumbsNav({ customItems = null }) {
  const location = useLocation();
  const navigate = useNavigate();

  const items = customItems || ROUTE_TRAIL_MAP[location.pathname] || [];
  if (items.length === 0) return null;

  return (
    <Breadcrumbs
      separator={<NavigateNextIcon sx={{ fontSize: 15, color: '#94A3B8' }} />}
      aria-label="breadcrumb"
      sx={{ mb: 0.5 }}
    >
      <Link
        component="button"
        type="button"
        underline="hover"
        onClick={() => navigate('/dashboard')}
        sx={{
          fontSize: '0.76rem',
          fontWeight: 500,
          color: '#64748B',
          cursor: 'pointer',
          '&:hover': { color: '#2563EB' }
        }}
      >
        Home
      </Link>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        if (isLast || !item.path) {
          return (
            <Typography
              key={item.label}
              sx={{
                fontSize: '0.76rem',
                fontWeight: isLast ? 600 : 500,
                color: isLast ? '#0F172A' : '#64748B'
              }}
            >
              {item.label}
            </Typography>
          );
        }
        return (
          <Link
            key={item.label}
            component="button"
            type="button"
            underline="hover"
            onClick={() => navigate(item.path)}
            sx={{
              fontSize: '0.76rem',
              fontWeight: 500,
              color: '#64748B',
              cursor: 'pointer',
              '&:hover': { color: '#2563EB' }
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </Breadcrumbs>
  );
}
