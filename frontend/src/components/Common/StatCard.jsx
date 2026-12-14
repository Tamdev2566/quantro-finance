import React from 'react';
import { Card, CardContent, Typography, Box, Tooltip } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = '#2563EB',
  prefix = '₹',
  tooltip = '',
  onClick = null
}) {
  const formattedValue = typeof value === 'number'
    ? `${prefix} ${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : value;

  return (
    <Card
      onClick={onClick || undefined}
      sx={{
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '10px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'border-color 150ms ease, box-shadow 150ms ease',
        '&:hover': onClick ? { borderColor: '#2563EB', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.1)' } : {}
      }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.25 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
            <Typography
              variant="caption"
              sx={{ color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}
            >
              {title}
            </Typography>
            {tooltip && (
              <Tooltip title={tooltip} arrow>
                <InfoOutlinedIcon sx={{ fontSize: 14, color: '#94A3B8', cursor: 'help' }} />
              </Tooltip>
            )}
          </Box>
          {Icon && (
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '8px',
                backgroundColor: `${color}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color
              }}
            >
              <Icon fontSize="small" />
            </Box>
          )}
        </Box>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 700,
            color: '#0F172A',
            mb: 0.4,
            fontVariantNumeric: 'tabular-nums',
            fontSize: { xs: '1.2rem', sm: '1.35rem' }
          }}
        >
          {formattedValue || '₹ 0.00'}
        </Typography>
        {subtitle && (
          <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 500 }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
