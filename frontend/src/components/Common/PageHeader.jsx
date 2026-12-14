import React, { useState } from 'react';
import { Box, Typography, Button, Popover, Chip, Divider } from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import BreadcrumbsNav from './BreadcrumbsNav';
import StatusBadge from './StatusBadge';

export default function PageHeader({
  title,
  description = '',
  breadcrumbs = null,
  appendBreadcrumb = null,
  onBreadcrumbParentClick = null,
  status = null,
  count = null,
  helpText = '',
  actions = null,
  showDivider = true,
  mb = { xs: 2, md: 2.5 }
}) {
  const [helpAnchor, setHelpAnchor] = useState(null);

  return (
    <Box sx={{ flexShrink: 0, mb }}>
      {/* ROW 1: Breadcrumbs */}
      <BreadcrumbsNav
        customItems={breadcrumbs}
        appendLabel={appendBreadcrumb}
        onParentClick={onBreadcrumbParentClick}
      />

      {/* ROW 2: Left-aligned Title + Right-aligned Contextual Actions */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 1.5
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap', minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontSize: '24px',
              fontWeight: 700,
              color: '#0F172A',
              lineHeight: '32px',
              letterSpacing: '-0.3px',
              textAlign: 'left'
            }}
          >
            {title}
          </Typography>
          {status && <StatusBadge status={status} size="small" />}
          {count !== null && count !== undefined && (
            <Chip
              label={count}
              size="small"
              sx={{
                height: 22,
                fontSize: '0.74rem',
                fontWeight: 600,
                bgcolor: '#F1F5F9',
                color: '#334155',
                border: '1px solid #E2E8F0'
              }}
            />
          )}
        </Box>

        {(helpText || actions) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', flexShrink: 0 }}>
            {helpText && (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<HelpOutlineIcon sx={{ fontSize: 16 }} />}
                  onClick={(e) => setHelpAnchor(e.currentTarget)}
                  sx={{
                    height: 36,
                    bgcolor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    color: '#334155',
                    fontWeight: 500,
                    fontSize: '0.8rem',
                    borderRadius: '6px',
                    '&:hover': { bgcolor: '#F8FAFC', borderColor: '#94A3B8' }
                  }}
                >
                  Help
                </Button>
                <Popover
                  open={Boolean(helpAnchor)}
                  anchorEl={helpAnchor}
                  onClose={() => setHelpAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                  PaperProps={{ sx: { p: 2, maxWidth: 320, border: '1px solid #E2E8F0', borderRadius: '8px' } }}
                >
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#0F172A', mb: 0.5 }}>
                    About this screen
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.5 }}>
                    {helpText}
                  </Typography>
                </Popover>
              </>
            )}
            {actions}
          </Box>
        )}
      </Box>

      {/* ROW 3: Optional Description */}
      {description && (
        <Typography
          variant="body2"
          sx={{
            mt: 0.5,
            fontSize: '13.5px',
            fontWeight: 400,
            color: '#64748B',
            textAlign: 'left'
          }}
        >
          {description}
        </Typography>
      )}

      {showDivider && <Divider sx={{ mt: 1.75, borderColor: '#E2E8F0' }} />}
    </Box>
  );
}
