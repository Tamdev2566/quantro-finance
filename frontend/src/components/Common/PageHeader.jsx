import React from 'react';
import { Box, Typography } from '@mui/material';
import BreadcrumbsNav from './BreadcrumbsNav';

export default function PageHeader({
  title,
  subtitle = '',
  breadcrumbs = null,
  actions = null
}) {
  return (
    <Box
      sx={{
        flexShrink: 0,
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 1.5,
        mb: 2
      }}
    >
      <Box>
        <BreadcrumbsNav customItems={breadcrumbs} />
        <Typography
          variant="h5"
          sx={{
            fontWeight: 600,
            color: '#0F172A',
            fontSize: { xs: '1.25rem', sm: '1.5rem' },
            letterSpacing: '-0.02em',
            lineHeight: 1.25
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ color: '#64748B', mt: 0.35 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          {actions}
        </Box>
      )}
    </Box>
  );
}
