import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';

export default function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your filters or create a new entry to get started.',
  actionLabel = '',
  onAction = null,
  icon = null
}) {
  return (
    <Box
      sx={{
        py: 5,
        px: 2,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '10px',
          backgroundColor: '#F1F5F9',
          color: '#64748B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 0.5
        }}
      >
        {icon || <InboxOutlinedIcon sx={{ fontSize: 24 }} />}
      </Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: '#0F172A' }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: '#64748B', maxWidth: 400 }}>
        {description}
      </Typography>
      {actionLabel && onAction && (
        <Button variant="contained" size="small" onClick={onAction} sx={{ mt: 1 }}>
          {actionLabel}
        </Button>
      )}
    </Box>
  );
}
