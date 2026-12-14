import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout, showNotification } from '../../store';
import { authService } from '../../services/authService';
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  Chip,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import HomeIcon from '@mui/icons-material/Home';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CategoryIcon from '@mui/icons-material/Category';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import LogoutIcon from '@mui/icons-material/Logout';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import HistoryIcon from '@mui/icons-material/History';

const FAVORITES_KEY = 'quantro_sidebar_favorites';
const RECENT_KEY = 'quantro_sidebar_recent';

const NAV_GROUPS = [
  {
    key: 'sales',
    title: 'Sales (AR)',
    section: 'Operations & Sales',
    icon: <PointOfSaleIcon />,
    items: [
      { label: 'Sales Invoices', path: '/invoices' },
      { label: 'Customer Receipts', path: '/payments' },
      { label: 'Credit Notes', path: '/credit-notes' },
      { label: 'Customer Master', path: '/customers' },
      { label: 'Receivables Aging', path: '/receivables-aging' }
    ]
  },
  {
    key: 'purchases',
    title: 'Purchases (AP)',
    section: 'Operations & Sales',
    icon: <ShoppingCartIcon />,
    items: [
      { label: 'Vendor Bills', path: '/vendor-bills' },
      { label: 'Vendor Payments', path: '/vendor-payments' },
      { label: 'Debit Notes', path: '/debit-notes' },
      { label: 'Vendor Master', path: '/vendors' },
      { label: 'Payables Aging', path: '/payables-aging' }
    ]
  },
  {
    key: 'accounting',
    title: 'Accounting',
    section: 'Finance & Accounting',
    icon: <AccountBalanceIcon />,
    items: [
      { label: 'Chart of Accounts', path: '/accounts' },
      { label: 'Journal Entries', path: '/journals' },
      { label: 'General Ledger', path: '/general-ledger' },
      { label: 'Trial Balance', path: '/trial-balance' },
      { label: 'GST Summary', path: '/tax' }
    ]
  },
  {
    key: 'banking',
    title: 'Banking & Cash',
    section: 'Finance & Accounting',
    icon: <AccountBalanceWalletIcon />,
    items: [
      { label: 'Bank Accounts', path: '/bank-accounts' },
      { label: 'Bank Reconciliation', path: '/reconciliation' }
    ]
  },
  {
    key: 'expenses',
    title: 'Expenses',
    section: 'Finance & Accounting',
    icon: <CategoryIcon />,
    items: [
      { label: 'Operating Expenses', path: '/expenses' },
      { label: 'Expense Categories', path: '/expense-categories' }
    ]
  },
  {
    key: 'reports',
    title: 'Financial Reports',
    section: 'Reports & Analysis',
    icon: <AssessmentIcon />,
    items: [
      { label: 'Profit & Loss (P&L)', path: '/profit-loss' },
      { label: 'Balance Sheet', path: '/balance-sheet' },
      { label: 'Cash Flow Statement', path: '/cash-flow' },
      { label: 'Department Budgets', path: '/budgets' }
    ]
  },
  {
    key: 'settings',
    title: 'Settings',
    section: 'System & Config',
    icon: <SettingsOutlinedIcon />,
    items: [
      { label: 'Company & Fiscal Year', path: '/company-settings' },
      { label: 'Backup & Restore', path: '/backup-restore' },
      { label: 'Audit Logs', path: '/audit-logs' }
    ]
  }
];

export default function Sidebar({ onItemClick, collapsed = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [menuSearch, setMenuSearch] = useState('');
  const [openSections, setOpenSections] = useState({
    sales: true,
    purchases: false,
    accounting: true,
    banking: false,
    expenses: false,
    reports: false,
    settings: false
  });

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [recentPaths, setRecentPaths] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const allItemsFlat = useMemo(() => {
    const list = [{ label: 'Dashboard', path: '/dashboard' }];
    NAV_GROUPS.forEach((g) => g.items.forEach((i) => list.push(i)));
    return list;
  }, []);

  useEffect(() => {
    const activeGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.path === location.pathname));
    if (activeGroup) {
      setOpenSections((prev) => ({ ...prev, [activeGroup.key]: true }));
    }
    const matched = allItemsFlat.find((i) => i.path === location.pathname);
    if (matched && matched.path !== '/dashboard') {
      setRecentPaths((prev) => {
        const next = [matched, ...prev.filter((r) => r.path !== matched.path)].slice(0, 4);
        try {
          localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [location.pathname, allItemsFlat]);

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleFavorite = (e, item) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const exists = prev.some((f) => f.path === item.path);
      const next = exists ? prev.filter((f) => f.path !== item.path) : [...prev, item];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLogout = () => {
    if (onItemClick) onItemClick();
    authService.logout().catch(() => {});
    dispatch(logout());
    dispatch(showNotification({ message: 'Signed out successfully', severity: 'info' }));
    navigate('/login');
  };

  const isCurrent = (path) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/';
    }
    return location.pathname === path;
  };

  const nav = (path) => {
    navigate(path);
    if (onItemClick) onItemClick();
  };

  const renderSubItem = (item) => {
    const active = isCurrent(item.path);
    const isFav = favorites.some((f) => f.path === item.path);
    return (
      <ListItemButton
        key={item.path}
        onClick={() => nav(item.path)}
        sx={{
          py: 0.65,
          px: 1.5,
          pl: 3.2,
          mb: 0.25,
          borderRadius: '6px',
          backgroundColor: active ? 'rgba(37, 99, 235, 0.18) !important' : 'transparent',
          color: active ? '#FFFFFF' : '#94A3B8',
          borderLeft: active ? '3px solid #F59E0B' : '3px solid transparent',
          transition: 'all 0.15s ease',
          '&:hover': {
            backgroundColor: active ? 'rgba(37, 99, 235, 0.24)' : '#1E293B',
            color: '#FFFFFF',
            '& .fav-btn': { opacity: 1 }
          }
        }}
      >
        <ListItemText
          primary={item.label}
          primaryTypographyProps={{
            fontSize: '0.82rem',
            fontWeight: active ? 600 : 500,
            color: 'inherit',
            noWrap: true
          }}
        />
        <IconButton
          size="small"
          className="fav-btn"
          aria-label={isFav ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
          onClick={(e) => toggleFavorite(e, item)}
          sx={{
            p: 0.25,
            opacity: isFav ? 1 : 0,
            color: isFav ? '#F59E0B' : '#64748B',
            transition: 'opacity 0.15s ease',
            '&:hover': { color: '#F59E0B' }
          }}
        >
          {isFav ? <StarIcon sx={{ fontSize: 14 }} /> : <StarBorderIcon sx={{ fontSize: 14 }} />}
        </IconButton>
      </ListItemButton>
    );
  };

  const filteredGroups = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => i.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)
      )
    })).filter((g) => g.items.length > 0);
  }, [menuSearch]);

  return (
    <Box
      sx={{
        width: collapsed ? 72 : 260,
        flexShrink: 0,
        height: '100%',
        maxHeight: '100%',
        backgroundColor: '#0F172A',
        p: collapsed ? 1.2 : 1.75,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        overflow: 'hidden',
        transition: 'width 180ms ease'
      }}
    >
      {/* Brand Header */}
      <Box
        sx={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          mb: 1.75,
          px: collapsed ? 0 : 0.75,
          pt: 0.25
        }}
      >
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 1.25, cursor: 'pointer' }}
          onClick={() => nav('/dashboard')}
        >
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 60%, #D97706 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 10px rgba(245, 158, 11, 0.35)'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M4 6C4 4.89543 4.89543 4 6 4H8C9.10457 4 10 4.89543 10 6V18C10 19.1046 9.10457 20 8 20H6C4.89543 20 4 19.1046 4 18V6Z" fill="#0F172A" />
              <path d="M11 9C11 7.89543 11.8954 7 13 7H15C16.1046 7 17 7.89543 17 9V18C17 19.1046 16.1046 20 15 20H13C11.8954 20 11 19.1046 11 18V9Z" fill="#0F172A" fillOpacity="0.82" />
              <path d="M18 12C18 10.8954 18.8954 10 20 10H22V18C22 19.1046 21.1046 20 20 20H18V12Z" fill="#0F172A" fillOpacity="0.64" />
            </svg>
          </Box>
          {!collapsed && (
            <Box>
              <Typography
                variant="h6"
                sx={{ fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.02em', fontSize: '1.12rem', lineHeight: 1.1 }}
              >
                Quantro
              </Typography>
              <Typography variant="caption" sx={{ color: '#94A3B8', fontSize: '0.68rem', letterSpacing: '0.04em' }}>
                FINANCE ERP
              </Typography>
            </Box>
          )}
        </Box>

        {onItemClick && (
          <IconButton
            onClick={onItemClick}
            size="small"
            sx={{
              color: '#94A3B8',
              display: { xs: 'flex', md: 'none' },
              bgcolor: 'rgba(255,255,255,0.06)',
              borderRadius: '6px',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.12)', color: '#FFFFFF' }
            }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </IconButton>
        )}
      </Box>

      {/* Menu Search (Expanded only) */}
      {!collapsed && (
        <Box sx={{ flexShrink: 0, mb: 1.5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Filter menu..."
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#64748B', fontSize: 16 }} />
                </InputAdornment>
              ),
              sx: {
                backgroundColor: '#1E293B',
                color: '#F8FAFC',
                fontSize: '0.8rem',
                borderRadius: '8px',
                height: 34,
                '& fieldset': { borderColor: '#334155' },
                '&:hover fieldset': { borderColor: '#475569' },
                '& input::placeholder': { color: '#94A3B8', opacity: 1 }
              }
            }}
          />
        </Box>
      )}

      {/* Scrollable Menu Area */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          pr: collapsed ? 0 : 0.4,
          '&::-webkit-scrollbar': { width: '5px' },
          '&::-webkit-scrollbar-track': { backgroundColor: 'transparent' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: '#334155', borderRadius: '4px' }
        }}
      >
        {/* Dashboard */}
        <Tooltip title={collapsed ? 'Dashboard' : ''} placement="right">
          <ListItemButton
            onClick={() => nav('/dashboard')}
            sx={{
              py: 0.9,
              px: collapsed ? 0 : 1.5,
              justifyContent: collapsed ? 'center' : 'flex-start',
              mb: 1,
              borderRadius: '8px',
              backgroundColor: isCurrent('/dashboard') ? 'rgba(37, 99, 235, 0.22) !important' : 'transparent',
              borderLeft: isCurrent('/dashboard') ? '3px solid #F59E0B' : '3px solid transparent',
              color: isCurrent('/dashboard') ? '#FFFFFF' : '#CBD5E1',
              '&:hover': { backgroundColor: '#1E293B', color: '#FFFFFF' }
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: collapsed ? 'auto' : 32,
                color: isCurrent('/dashboard') ? '#F59E0B' : '#94A3B8',
                '& svg': { fontSize: 19 }
              }}
            >
              <HomeIcon />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary="Dashboard"
                primaryTypographyProps={{ fontSize: '0.86rem', fontWeight: 600, color: 'inherit' }}
              />
            )}
          </ListItemButton>
        </Tooltip>

        {/* Favorites (Expanded only) */}
        {!collapsed && !menuSearch && favorites.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Typography
              variant="caption"
              sx={{ color: '#64748B', fontWeight: 700, display: 'block', mb: 0.4, pl: 1, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.66rem' }}
            >
              Favorites
            </Typography>
            <List disablePadding>{favorites.map((item) => renderSubItem(item))}</List>
          </Box>
        )}

        {/* Navigation Groups */}
        {filteredGroups.map((group) => {
          const isOpen = menuSearch ? true : openSections[group.key];
          const hasActiveChild = group.items.some((i) => isCurrent(i.path));

          if (collapsed) {
            return (
              <Tooltip key={group.key} title={group.title} placement="right">
                <ListItemButton
                  onClick={() => nav(group.items[0].path)}
                  sx={{
                    py: 0.9,
                    px: 0,
                    mb: 0.4,
                    justifyContent: 'center',
                    borderRadius: '8px',
                    backgroundColor: hasActiveChild ? 'rgba(37, 99, 235, 0.2)' : 'transparent',
                    color: hasActiveChild ? '#F59E0B' : '#94A3B8',
                    '&:hover': { backgroundColor: '#1E293B', color: '#FFFFFF' }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 'auto', color: 'inherit', '& svg': { fontSize: 19 } }}>
                    {group.icon}
                  </ListItemIcon>
                </ListItemButton>
              </Tooltip>
            );
          }

          return (
            <Box key={group.key} sx={{ mb: 0.4 }}>
              <ListItemButton
                onClick={() => toggleSection(group.key)}
                sx={{
                  py: 0.75,
                  px: 1.5,
                  mb: 0.25,
                  borderRadius: '8px',
                  color: hasActiveChild ? '#FFFFFF' : '#CBD5E1',
                  '&:hover': { backgroundColor: '#1E293B', color: '#FFFFFF' }
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 32,
                    color: hasActiveChild ? '#F59E0B' : '#94A3B8',
                    '& svg': { fontSize: 18 }
                  }}
                >
                  {group.icon}
                </ListItemIcon>
                <ListItemText
                  primary={group.title}
                  primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 600, color: 'inherit' }}
                />
                <Chip
                  size="small"
                  label={group.items.length}
                  sx={{
                    height: 18,
                    mr: 0.75,
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    bgcolor: 'rgba(255,255,255,0.08)',
                    color: '#94A3B8',
                    borderRadius: '4px'
                  }}
                />
                {isOpen ? <ExpandLess sx={{ fontSize: 16, color: '#64748B' }} /> : <ExpandMore sx={{ fontSize: 16, color: '#64748B' }} />}
              </ListItemButton>
              <Collapse in={isOpen} timeout="auto" unmountOnExit>
                <List disablePadding>{group.items.map((item) => renderSubItem(item))}</List>
              </Collapse>
            </Box>
          );
        })}

        {/* Recently Visited (Expanded only) */}
        {!collapsed && !menuSearch && recentPaths.length > 0 && (
          <Box sx={{ mt: 1.5, pt: 1, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <Typography
              variant="caption"
              sx={{ color: '#64748B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.4, pl: 1, textTransform: 'uppercase', letterSpacing: '0.06em', fontSize: '0.66rem' }}
            >
              <HistoryIcon sx={{ fontSize: 12 }} /> Recent
            </Typography>
            <List disablePadding>
              {recentPaths.map((item) => (
                <ListItemButton
                  key={`recent-${item.path}`}
                  onClick={() => nav(item.path)}
                  sx={{
                    py: 0.45,
                    px: 1.5,
                    pl: 2,
                    borderRadius: '6px',
                    color: '#CBD5E1',
                    '&:hover': { backgroundColor: '#1E293B', color: '#FFFFFF' }
                  }}
                >
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.78rem', fontWeight: 500, color: 'inherit', noWrap: true }}
                  />
                </ListItemButton>
              ))}
            </List>
          </Box>
        )}
      </Box>

      {/* Footer Logout */}
      <Box sx={{ flexShrink: 0, pt: 1.25, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <Tooltip title={collapsed ? 'Log out' : ''} placement="right">
          <ListItemButton
            onClick={handleLogout}
            sx={{
              py: 0.8,
              px: collapsed ? 0 : 1.5,
              justifyContent: collapsed ? 'center' : 'flex-start',
              borderRadius: '8px',
              color: '#F87171',
              '&:hover': { backgroundColor: 'rgba(239, 68, 68, 0.14)' }
            }}
          >
            <ListItemIcon sx={{ minWidth: collapsed ? 'auto' : 30, color: '#F87171' }}>
              <LogoutIcon sx={{ fontSize: 18 }} />
            </ListItemIcon>
            {!collapsed && (
              <ListItemText
                primary="Log out"
                primaryTypographyProps={{ fontSize: '0.84rem', fontWeight: 600, color: '#F87171' }}
              />
            )}
          </ListItemButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
