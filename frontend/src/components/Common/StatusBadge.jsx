import React from 'react';
import { Box, Typography } from '@mui/material';

const STATUS_STYLES = {
  draft: { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1', dot: '#64748B' },
  'pending approval': { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A', dot: '#D97706' },
  pending: { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A', dot: '#D97706' },
  approved: { bg: '#DBEAFE', color: '#1D4ED8', border: '#BFDBFE', dot: '#2563EB' },
  posted: { bg: '#E0E7FF', color: '#3730A3', border: '#C7D2FE', dot: '#4F46E5' },
  paid: { bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0', dot: '#16A34A' },
  'partially paid': { bg: '#FFEDD5', color: '#C2410C', border: '#FED7AA', dot: '#EA580C' },
  overdue: { bg: '#FEE2E2', color: '#DC2626', border: '#FECACA', dot: '#EF4444' },
  cancelled: { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0', dot: '#94A3B8' },
  rejected: { bg: '#FEE2E2', color: '#B91C1C', border: '#FECACA', dot: '#DC2626' },
  reversed: { bg: '#F3E8FF', color: '#7E22CE', border: '#E9D5FF', dot: '#9333EA' },
  reconciled: { bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0', dot: '#16A34A' },
  unreconciled: { bg: '#FFEDD5', color: '#C2410C', border: '#FED7AA', dot: '#EA580C' },
  'difference found': { bg: '#FEE2E2', color: '#DC2626', border: '#FECACA', dot: '#EF4444' },
  'in progress': { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD', dot: '#0284C7' },
  'ready for review': { bg: '#DBEAFE', color: '#1D4ED8', border: '#BFDBFE', dot: '#2563EB' },
  'not started': { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1', dot: '#64748B' },
  active: { bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0', dot: '#16A34A' },
  inactive: { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0', dot: '#94A3B8' }
};

export default function StatusBadge({ status = 'Draft', size = 'small' }) {
  const normalized = String(status || 'Draft').trim().toLowerCase();
  const palette = STATUS_STYLES[normalized] || STATUS_STYLES.draft;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: size === 'small' ? 1 : 1.25,
        py: size === 'small' ? 0.3 : 0.45,
        borderRadius: '6px',
        backgroundColor: palette.bg,
        border: `1px solid ${palette.border}`,
        lineHeight: 1.2,
        whiteSpace: 'nowrap'
      }}
    >
      <Box
        component="span"
        sx={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          backgroundColor: palette.dot,
          flexShrink: 0
        }}
      />
      <Typography
        component="span"
        sx={{
          fontSize: size === 'small' ? '0.72rem' : '0.78rem',
          fontWeight: 600,
          color: palette.color,
          letterSpacing: '0.01em'
        }}
      >
        {status}
      </Typography>
    </Box>
  );
}
