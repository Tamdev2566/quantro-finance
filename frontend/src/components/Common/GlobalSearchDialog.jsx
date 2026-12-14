import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { commonService } from '../../services/commonService';
import {
  Dialog,
  DialogContent,
  Box,
  TextField,
  InputAdornment,
  Typography,
  List,
  ListItemButton,
  ListItemText,
  Chip,
  Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import KeyboardReturnIcon from '@mui/icons-material/KeyboardReturn';
import HistoryIcon from '@mui/icons-material/History';

const MENU_CATALOG = [
  { label: 'Executive Dashboard', path: '/dashboard', module: 'Navigation', keywords: 'home kpi overview' },
  { label: 'Sales Invoices', path: '/invoices', module: 'Sales', keywords: 'invoice billing ar' },
  { label: 'Customer Receipts', path: '/payments', module: 'Sales', keywords: 'receipt payment collection' },
  { label: 'Credit Notes', path: '/credit-notes', module: 'Sales', keywords: 'sales return credit note' },
  { label: 'Customer Master', path: '/customers', module: 'Sales', keywords: 'customers client gstin' },
  { label: 'Receivables Aging', path: '/receivables-aging', module: 'Reports', keywords: 'ar aging overdue' },
  { label: 'Vendor Bills', path: '/vendor-bills', module: 'Purchases', keywords: 'purchase bill supplier' },
  { label: 'Vendor Payments', path: '/vendor-payments', module: 'Purchases', keywords: 'payout vendor payment' },
  { label: 'Debit Notes', path: '/debit-notes', module: 'Purchases', keywords: 'purchase return debit note' },
  { label: 'Vendor Master', path: '/vendors', module: 'Purchases', keywords: 'vendors supplier gstin' },
  { label: 'Payables Aging', path: '/payables-aging', module: 'Reports', keywords: 'ap aging overdue' },
  { label: 'Chart of Accounts', path: '/accounts', module: 'Accounting', keywords: 'coa ledger accounts' },
  { label: 'Journal Entries', path: '/journals', module: 'Accounting', keywords: 'je manual voucher' },
  { label: 'General Ledger', path: '/general-ledger', module: 'Accounting', keywords: 'gl account statement' },
  { label: 'Trial Balance', path: '/trial-balance', module: 'Accounting', keywords: 'tb debit credit' },
  { label: 'GST Tax Summary', path: '/tax', module: 'Taxation', keywords: 'gst cgst sgst igst itc' },
  { label: 'Bank Accounts & Transfers', path: '/bank-accounts', module: 'Banking', keywords: 'bank transfer cash' },
  { label: 'Bank Reconciliation', path: '/reconciliation', module: 'Banking', keywords: 'reconcile statement' },
  { label: 'Operating Expenses', path: '/expenses', module: 'Expenses', keywords: 'expense voucher' },
  { label: 'Expense Categories', path: '/expense-categories', module: 'Expenses', keywords: 'expense category' },
  { label: 'Profit & Loss (P&L)', path: '/profit-loss', module: 'Reports', keywords: 'pnl income statement' },
  { label: 'Balance Sheet', path: '/balance-sheet', module: 'Reports', keywords: 'assets liabilities equity' },
  { label: 'Cash Flow Statement', path: '/cash-flow', module: 'Reports', keywords: 'cash flow' },
  { label: 'Department Budgets', path: '/budgets', module: 'Reports', keywords: 'budget variance' },
  { label: 'Company & Fiscal Year', path: '/company-settings', module: 'Settings', keywords: 'company gstin fiscal period' },
  { label: 'Backup & Restore', path: '/backup-restore', module: 'Settings', keywords: 'backup export import' },
  { label: 'Audit Logs', path: '/audit-logs', module: 'Settings', keywords: 'audit trail history' }
];

const RECENT_KEY = 'quantro_recent_searches';

export default function GlobalSearchDialog({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [liveResults, setLiveResults] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!open) {
      setQuery('');
      setLiveResults([]);
      setSelectedIndex(0);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setLiveResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const [custRes, vendRes, accRes] = await Promise.all([
          commonService.autocomplete({ type: 'customers', q: trimmed, limit: 4 }).catch(() => ({ data: [] })),
          commonService.autocomplete({ type: 'vendors', q: trimmed, limit: 4 }).catch(() => ({ data: [] })),
          commonService.autocomplete({ type: 'accounts', q: trimmed, limit: 4 }).catch(() => ({ data: [] }))
        ]);

        const merged = [
          ...(custRes.data || []).map((c) => ({
            label: c.label || c.name,
            sublabel: c.sublabel || 'Customer',
            path: '/customers',
            module: 'Customers'
          })),
          ...(vendRes.data || []).map((v) => ({
            label: v.label || v.name,
            sublabel: v.sublabel || 'Vendor',
            path: '/vendors',
            module: 'Vendors'
          })),
          ...(accRes.data || []).map((a) => ({
            label: a.label || a.name,
            sublabel: a.sublabel || 'Ledger Account',
            path: '/general-ledger',
            module: 'Ledger Accounts'
          }))
        ];
        setLiveResults(merged);
      } catch {
        setLiveResults([]);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query, open]);

  const menuMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MENU_CATALOG.slice(0, 8);
    return MENU_CATALOG.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.module.toLowerCase().includes(q) ||
        m.keywords.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query]);

  const allItems = useMemo(() => [...menuMatches, ...liveResults], [menuMatches, liveResults]);

  const handleSelect = (item) => {
    if (!item) return;
    const updatedRecent = [
      { label: item.label, path: item.path, module: item.module },
      ...recentSearches.filter((r) => r.path !== item.path || r.label !== item.label)
    ].slice(0, 5);
    setRecentSearches(updatedRecent);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(updatedRecent));
    } catch {
      // ignore storage quota errors
    }
    navigate(item.path);
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (allItems.length > 0 ? (prev + 1) % allItems.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (allItems.length > 0 ? (prev - 1 + allItems.length) % allItems.length : 0));
    } else if (e.key === 'Enter' && allItems[selectedIndex]) {
      e.preventDefault();
      handleSelect(allItems[selectedIndex]);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '12px',
          overflow: 'hidden',
          border: '1px solid #E2E8F0',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)'
        }
      }}
    >
      <Box sx={{ p: 2, borderBottom: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Search screens, reports, customers, vendors, or ledger accounts..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#64748B', fontSize: 20 }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <Chip label="ESC" size="small" sx={{ height: 22, fontSize: '0.7rem', bgcolor: '#F1F5F9', color: '#475569' }} />
              </InputAdornment>
            )
          }}
        />
      </Box>

      <DialogContent sx={{ p: 0, maxHeight: 420, overflowY: 'auto', bgcolor: '#F8FAFC' }}>
        {!query && recentSearches.length > 0 && (
          <Box sx={{ p: 1.5, pb: 0.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B', px: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <HistoryIcon sx={{ fontSize: 14 }} /> RECENT
            </Typography>
            <List dense sx={{ py: 0.5 }}>
              {recentSearches.map((item, idx) => (
                <ListItemButton
                  key={`recent-${idx}`}
                  onClick={() => handleSelect(item)}
                  sx={{ borderRadius: '8px', py: 0.7 }}
                >
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600, color: '#0F172A' }}
                  />
                  <Chip label={item.module} size="small" sx={{ height: 20, fontSize: '0.68rem', bgcolor: '#E2E8F0', color: '#334155' }} />
                </ListItemButton>
              ))}
            </List>
            <Divider sx={{ my: 0.5 }} />
          </Box>
        )}

        <Box sx={{ p: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B', px: 1 }}>
            {query ? 'MATCHING RESULTS' : 'QUICK NAVIGATION'}
          </Typography>
          {allItems.length === 0 ? (
            <Typography variant="body2" sx={{ color: '#64748B', textAlign: 'center', py: 4 }}>
              No matching screens or records found for "{query}".
            </Typography>
          ) : (
            <List dense sx={{ py: 0.5 }}>
              {allItems.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <ListItemButton
                    key={`${item.path}-${item.label}-${idx}`}
                    selected={isSelected}
                    onClick={() => handleSelect(item)}
                    sx={{
                      borderRadius: '8px',
                      py: 0.85,
                      mb: 0.3,
                      bgcolor: isSelected ? '#EFF6FF !important' : 'transparent',
                      border: isSelected ? '1px solid #BFDBFE' : '1px solid transparent'
                    }}
                  >
                    <ListItemText
                      primary={item.label}
                      secondary={item.sublabel || null}
                      primaryTypographyProps={{ fontSize: '0.86rem', fontWeight: 600, color: '#0F172A' }}
                      secondaryTypographyProps={{ fontSize: '0.75rem', color: '#64748B' }}
                    />
                    <Chip
                      label={item.module}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.68rem',
                        bgcolor: isSelected ? '#DBEAFE' : '#E2E8F0',
                        color: isSelected ? '#1D4ED8' : '#334155',
                        mr: 1
                      }}
                    />
                    {isSelected && <KeyboardReturnIcon sx={{ fontSize: 16, color: '#2563EB' }} />}
                  </ListItemButton>
                );
              })}
            </List>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
