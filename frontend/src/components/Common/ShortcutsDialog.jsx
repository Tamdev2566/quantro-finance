import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Chip,
  Divider
} from '@mui/material';

const SHORTCUTS = [
  { keys: 'Ctrl / Cmd + K', desc: 'Open Global Search & Command Palette' },
  { keys: 'Alt + I', desc: 'Go to Sales Invoices' },
  { keys: 'Alt + B', desc: 'Go to Vendor Bills' },
  { keys: 'Alt + R', desc: 'Go to Customer Receipts' },
  { keys: 'Alt + P', desc: 'Go to Vendor Payments' },
  { keys: 'Alt + E', desc: 'Go to Operating Expenses' },
  { keys: 'Alt + J', desc: 'Go to Journal Entries' },
  { keys: 'Esc', desc: 'Close active dialog or menu' }
];

export default function ShortcutsDialog({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 600, fontSize: '1.05rem', borderBottom: '1px solid #E2E8F0' }}>
        Accountant Keyboard Shortcuts
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {SHORTCUTS.map((s, idx) => (
            <React.Fragment key={s.keys}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                <Typography variant="body2" sx={{ color: '#0F172A', fontWeight: 500 }}>
                  {s.desc}
                </Typography>
                <Chip
                  label={s.keys}
                  size="small"
                  sx={{
                    bgcolor: '#F1F5F9',
                    color: '#0F172A',
                    fontWeight: 600,
                    fontSize: '0.72rem',
                    border: '1px solid #CBD5E1'
                  }}
                />
              </Box>
              {idx < SHORTCUTS.length - 1 && <Divider />}
            </React.Fragment>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5, borderTop: '1px solid #E2E8F0' }}>
        <Button onClick={onClose} variant="contained" size="small">
          Got it
        </Button>
      </DialogActions>
    </Dialog>
  );
}
