import React from 'react';
import { Box, Typography } from '@mui/material';

export default function FormField({ label, required = false, helperText = '', children }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {label && (
        <Typography
          component="label"
          sx={{
            fontSize: '13px',
            fontWeight: 500,
            color: '#334155',
            mb: '6px',
            lineHeight: 1.3,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.4
          }}
        >
          {label}
          {required && (
            <Box component="span" sx={{ color: '#DC2626', fontWeight: 700 }}>
              *
            </Box>
          )}
        </Typography>
      )}
      {children}
      {helperText && (
        <Typography variant="caption" sx={{ mt: 0.5, color: '#64748B', fontSize: '12px' }}>
          {helperText}
        </Typography>
      )}
    </Box>
  );
}
