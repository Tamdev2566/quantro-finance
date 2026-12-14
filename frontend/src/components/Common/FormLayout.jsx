import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import PageHeader from './PageHeader';

/**
 * Reusable FormLayout component for all Create / Edit screens.
 * Uses unified PageHeader (Breadcrumbs -> Left-aligned Title -> Optional Description)
 * and a content-sized form card with a clean bottom-right action footer.
 */
export default function FormLayout({
  title,
  description = '',
  appendBreadcrumb = 'New',
  breadcrumbs = null,
  onBack,
  headerRight,
  helpText = '',
  children,
  onSubmit,
  onCancel,
  cancelLabel = 'Cancel',
  onSave,
  saveLabel = 'Save',
  savingLabel = 'Saving...',
  loading = false,
  saveDisabled = false,
  validationHint = '',
  footerLeft,
  footerRight,
  maxWidth = 1400,
  compact = false,
  noCardPadding = false,
  containerSx = {}
}) {
  const handleCancel = onCancel || onBack;

  const content = (
    <Box
      sx={{
        width: '100%',
        maxWidth: compact ? 860 : maxWidth,
        mx: compact ? 0 : 'auto',
        height: compact ? 'auto' : '100%',
        maxHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        overflow: 'hidden'
      }}
    >
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={breadcrumbs}
        appendBreadcrumb={appendBreadcrumb}
        onBreadcrumbParentClick={handleCancel}
        helpText={helpText}
        actions={headerRight}
        mb={{ xs: 2, md: 2.25 }}
      />

      {/* Form Content Card */}
      <Box
        sx={{
          flex: compact ? '0 1 auto' : 1,
          minHeight: 0,
          overflowY: 'auto',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderRadius: '8px',
          p: noCardPadding ? 0 : { xs: 2, sm: 3 },
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.03)',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          '&::-webkit-scrollbar': { display: 'none', width: 0, height: 0 },
          ...containerSx
        }}
      >
        {children}
      </Box>

      {/* Sticky Action Footer */}
      <Box
        sx={{
          flexShrink: 0,
          mt: { xs: 1.25, sm: 2 },
          pt: { xs: 1.25, sm: 1.5 },
          pb: { xs: 0.5, sm: 0 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          borderTop: '1px solid #E2E8F0',
          gap: { xs: 1, sm: 2 }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {footerLeft}
          {saveDisabled && validationHint && (
            <Typography variant="caption" sx={{ color: '#B45309', fontWeight: 500 }}>
              {validationHint}
            </Typography>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5 }, ml: 'auto' }}>
          {footerRight ? (
            footerRight
          ) : (
            <>
              {handleCancel && (
                <Button
                  onClick={handleCancel}
                  disabled={loading}
                  variant="outlined"
                  sx={{
                    height: 38,
                    borderRadius: '6px',
                    px: { xs: 2, sm: 3 },
                    fontWeight: 600,
                    color: '#334155',
                    borderColor: '#CBD5E1',
                    bgcolor: '#FFFFFF',
                    textTransform: 'none',
                    fontSize: '0.875rem',
                    '&:hover': { bgcolor: '#F8FAFC', borderColor: '#94A3B8' }
                  }}
                >
                  {cancelLabel}
                </Button>
              )}
              <Button
                type={onSubmit ? 'submit' : 'button'}
                onClick={onSave}
                variant="contained"
                disabled={loading || saveDisabled}
                sx={{
                  height: 38,
                  bgcolor: '#2563EB',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  borderRadius: '6px',
                  px: { xs: 2.5, sm: 3.5 },
                  textTransform: 'none',
                  fontSize: '0.875rem',
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' }
                }}
              >
                {loading ? savingLabel : saveLabel}
              </Button>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );

  if (onSubmit) {
    return (
      <Box
        component="form"
        onSubmit={onSubmit}
        noValidate
        sx={{
          height: compact ? 'auto' : '100%',
          maxHeight: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        {content}
      </Box>
    );
  }

  return content;
}
