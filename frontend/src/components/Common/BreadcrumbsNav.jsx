import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumbs, Link, Typography } from '@mui/material';

export const ROUTE_TRAIL_MAP = {
  '/dashboard': [{ label: 'Dashboard', path: '/dashboard' }],
  '/invoices': [{ label: 'Sales', path: '/invoices' }, { label: 'Sales Invoices', path: '/invoices' }],
  '/payments': [{ label: 'Sales', path: '/invoices' }, { label: 'Customer Receipts', path: '/payments' }],
  '/credit-notes': [{ label: 'Sales', path: '/invoices' }, { label: 'Credit Notes', path: '/credit-notes' }],
  '/customers': [{ label: 'Sales', path: '/invoices' }, { label: 'Customer Master', path: '/customers' }],
  '/receivables-aging': [{ label: 'Sales', path: '/invoices' }, { label: 'Receivables Aging', path: '/receivables-aging' }],
  '/vendor-bills': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Bills', path: '/vendor-bills' }],
  '/vendor-payments': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Payments', path: '/vendor-payments' }],
  '/debit-notes': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Debit Notes', path: '/debit-notes' }],
  '/vendors': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Vendor Master', path: '/vendors' }],
  '/payables-aging': [{ label: 'Purchases', path: '/vendor-bills' }, { label: 'Payables Aging', path: '/payables-aging' }],
  '/accounts': [{ label: 'Accounting', path: '/accounts' }, { label: 'Chart of Accounts', path: '/accounts' }],
  '/journals': [{ label: 'Accounting', path: '/journals' }, { label: 'Journal Entries', path: '/journals' }],
  '/general-ledger': [{ label: 'Accounting', path: '/general-ledger' }, { label: 'General Ledger', path: '/general-ledger' }],
  '/trial-balance': [{ label: 'Accounting', path: '/trial-balance' }, { label: 'Trial Balance', path: '/trial-balance' }],
  '/tax': [{ label: 'Taxation', path: '/tax' }, { label: 'GST Summary', path: '/tax' }],
  '/bank-accounts': [{ label: 'Banking & Cash', path: '/bank-accounts' }, { label: 'Bank Accounts', path: '/bank-accounts' }],
  '/reconciliation': [{ label: 'Banking & Cash', path: '/bank-accounts' }, { label: 'Bank Reconciliation', path: '/reconciliation' }],
  '/expenses': [{ label: 'Expenses', path: '/expenses' }, { label: 'Operating Expenses', path: '/expenses' }],
  '/expense-categories': [{ label: 'Expenses', path: '/expenses' }, { label: 'Expense Categories', path: '/expense-categories' }],
  '/profit-loss': [{ label: 'Financial Reports', path: '/profit-loss' }, { label: 'Profit & Loss Statement', path: '/profit-loss' }],
  '/balance-sheet': [{ label: 'Financial Reports', path: '/balance-sheet' }, { label: 'Balance Sheet', path: '/balance-sheet' }],
  '/cash-flow': [{ label: 'Financial Reports', path: '/cash-flow' }, { label: 'Cash Flow Statement', path: '/cash-flow' }],
  '/budgets': [{ label: 'Financial Reports', path: '/budgets' }, { label: 'Department Budgets', path: '/budgets' }],
  '/company-settings': [{ label: 'Settings', path: '/company-settings' }, { label: 'Company & Fiscal Year', path: '/company-settings' }],
  '/backup-restore': [{ label: 'Settings', path: '/company-settings' }, { label: 'Backup & Restore', path: '/backup-restore' }],
  '/audit-logs': [{ label: 'Settings', path: '/company-settings' }, { label: 'Audit Logs', path: '/audit-logs' }]
};

export default function BreadcrumbsNav({ customItems = null, appendLabel = null, onParentClick = null }) {
  const location = useLocation();
  const navigate = useNavigate();

  const baseItems = customItems || ROUTE_TRAIL_MAP[location.pathname] || [];
  const items = appendLabel ? [...baseItems, { label: appendLabel }] : baseItems;
  if (items.length === 0) return null;

  return (
    <Breadcrumbs
      separator={<Typography component="span" sx={{ color: '#94A3B8', fontSize: '12px', px: 0.25 }}>/</Typography>}
      aria-label="breadcrumb"
      sx={{ mb: 1 }}
    >
      <Link
        component="button"
        type="button"
        underline="hover"
        onClick={() => navigate('/dashboard')}
        sx={{
          fontSize: '12.5px',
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
        if (isLast) {
          return (
            <Typography
              key={`${item.label}-${idx}`}
              sx={{
                fontSize: '12.5px',
                fontWeight: 500,
                color: '#334155'
              }}
            >
              {item.label}
            </Typography>
          );
        }
        return (
          <Link
            key={`${item.label}-${idx}`}
            component="button"
            type="button"
            underline="hover"
            onClick={() => {
              if (item.onClick) {
                item.onClick();
              } else if (onParentClick && idx === items.length - 2) {
                onParentClick();
              } else if (item.path) {
                navigate(item.path);
              }
            }}
            sx={{
              fontSize: '12.5px',
              fontWeight: 400,
              color: '#64748B',
              cursor: item.path || item.onClick || (onParentClick && idx === items.length - 2) ? 'pointer' : 'default',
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
