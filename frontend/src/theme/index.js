import { createTheme } from '@mui/material/styles';

export const QUANTRO_TOKENS = {
  sidebarBg: '#0F172A',
  sidebarHover: '#1E293B',
  primaryBlue: '#2563EB',
  primaryHover: '#1D4ED8',
  brandAccent: '#F59E0B',
  pageBg: '#F8FAFC',
  cardBg: '#FFFFFF',
  borderColor: '#E2E8F0',
  primaryText: '#0F172A',
  secondaryText: '#64748B',
  success: '#15803D',
  danger: '#DC2626',
  warning: '#B45309',
  info: '#0369A1'
};

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: QUANTRO_TOKENS.primaryBlue,
        light: '#3B82F6',
        dark: QUANTRO_TOKENS.primaryHover,
        contrastText: '#FFFFFF'
      },
      secondary: {
        main: QUANTRO_TOKENS.brandAccent,
        light: '#FBBF24',
        dark: '#D97706',
        contrastText: '#0F172A'
      },
      background: {
        default: isDark ? '#0B1120' : QUANTRO_TOKENS.sidebarBg,
        paper: isDark ? '#111827' : QUANTRO_TOKENS.cardBg,
        workspace: isDark ? '#0F172A' : QUANTRO_TOKENS.pageBg,
        darkCard: '#1E293B'
      },
      text: {
        primary: isDark ? '#F8FAFC' : QUANTRO_TOKENS.primaryText,
        secondary: isDark ? '#94A3B8' : QUANTRO_TOKENS.secondaryText
      },
      divider: isDark ? '#1E293B' : QUANTRO_TOKENS.borderColor,
      success: {
        main: isDark ? '#22C55E' : QUANTRO_TOKENS.success,
        light: isDark ? 'rgba(34, 197, 94, 0.14)' : '#DCFCE7',
        dark: '#166534'
      },
      warning: {
        main: isDark ? '#F59E0B' : QUANTRO_TOKENS.warning,
        light: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
        dark: '#92400E'
      },
      error: {
        main: isDark ? '#EF4444' : QUANTRO_TOKENS.danger,
        light: isDark ? 'rgba(239, 68, 68, 0.14)' : '#FEE2E2',
        dark: '#991B1B'
      },
      info: {
        main: isDark ? '#38BDF8' : QUANTRO_TOKENS.info,
        light: isDark ? 'rgba(56, 189, 248, 0.14)' : '#E0F2FE',
        dark: '#075985'
      }
    },
    typography: {
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      h4: {
        fontSize: '1.65rem',
        fontWeight: 600,
        letterSpacing: '-0.02em',
        color: isDark ? '#F8FAFC' : QUANTRO_TOKENS.primaryText
      },
      h5: {
        fontSize: '1.45rem',
        fontWeight: 600,
        letterSpacing: '-0.015em',
        color: isDark ? '#F8FAFC' : QUANTRO_TOKENS.primaryText
      },
      h6: {
        fontSize: '1.05rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
        color: isDark ? '#F8FAFC' : QUANTRO_TOKENS.primaryText
      },
      subtitle1: {
        fontSize: '0.95rem',
        fontWeight: 600,
        color: isDark ? '#F8FAFC' : QUANTRO_TOKENS.primaryText
      },
      subtitle2: {
        fontSize: '0.85rem',
        fontWeight: 500,
        color: isDark ? '#94A3B8' : QUANTRO_TOKENS.secondaryText
      },
      body1: {
        fontSize: '0.875rem',
        color: isDark ? '#E2E8F0' : QUANTRO_TOKENS.primaryText
      },
      body2: {
        fontSize: '0.8125rem',
        color: isDark ? '#94A3B8' : QUANTRO_TOKENS.secondaryText
      },
      caption: {
        fontSize: '0.75rem',
        color: isDark ? '#94A3B8' : QUANTRO_TOKENS.secondaryText
      },
      button: {
        textTransform: 'none',
        fontWeight: 600
      }
    },
    shape: {
      borderRadius: 8
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            fontWeight: 600,
            fontSize: '0.84rem',
            minHeight: 36,
            padding: '6px 16px',
            textTransform: 'none',
            transition: 'background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
            '&:hover': {
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.08)'
            }
          },
          containedPrimary: {
            backgroundColor: QUANTRO_TOKENS.primaryBlue,
            color: '#FFFFFF',
            '&:hover': {
              backgroundColor: QUANTRO_TOKENS.primaryHover
            }
          },
          containedSecondary: {
            backgroundColor: QUANTRO_TOKENS.brandAccent,
            color: '#0F172A',
            fontWeight: 700,
            '&:hover': {
              backgroundColor: '#D97706',
              color: '#FFFFFF'
            }
          }
        }
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: isDark ? '#111827' : QUANTRO_TOKENS.cardBg,
            border: `1px solid ${isDark ? '#1E293B' : QUANTRO_TOKENS.borderColor}`,
            boxShadow: isDark ? 'none' : '0 1px 3px rgba(15, 23, 42, 0.04)'
          }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 10
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 600
          }
        }
      },
      MuiTextField: {
        defaultProps: {
          size: 'small',
          variant: 'outlined'
        }
      },
      MuiInputBase: {
        styleOverrides: {
          root: {
            borderRadius: '0px',
            fontSize: '0.875rem'
          }
        }
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: '0px',
            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
            minHeight: 38,
            fontSize: '0.875rem',
            '&.MuiInputBase-sizeSmall': {
              minHeight: 36
            },
            '&.MuiInputBase-multiline': {
              minHeight: 'auto',
              padding: '8px 12px'
            },
            '& .MuiOutlinedInput-input': {
              padding: '7px 12px'
            },
            '& .MuiOutlinedInput-notchedOutline': {
              borderRadius: '0px',
              borderColor: isDark ? '#334155' : '#CBD5E1'
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: isDark ? '#475569' : '#94A3B8'
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: QUANTRO_TOKENS.primaryBlue,
              borderWidth: '1.5px'
            },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': {
              borderColor: QUANTRO_TOKENS.danger
            },
            '&.Mui-disabled': {
              backgroundColor: isDark ? '#1E293B' : '#F1F5F9'
            }
          }
        }
      },
      MuiSelect: {
        styleOverrides: {
          select: {
            borderRadius: '0px'
          }
        }
      },
      MuiAutocomplete: {
        styleOverrides: {
          paper: {
            borderRadius: '0px',
            border: `1px solid ${isDark ? '#334155' : '#CBD5E1'}`,
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)'
          },
          option: {
            fontSize: '0.85rem'
          }
        }
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: '0px',
            border: `1px solid ${isDark ? '#334155' : '#CBD5E1'}`
          }
        }
      },
      MuiInputLabel: {
        styleOverrides: {
          root: {
            fontSize: '0.84rem',
            color: isDark ? '#94A3B8' : '#475569'
          }
        }
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            fontVariantNumeric: 'tabular-nums',
            borderColor: isDark ? '#1E293B' : QUANTRO_TOKENS.borderColor
          }
        }
      }
    }
  });
}

export const theme = createAppTheme('light');
export default theme;
