import React, { useState, useMemo } from 'react';
import {
  Box,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TablePagination,
  TableSortLabel,
  Paper,
  Skeleton,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  rows = [],
  loading = false,
  emptyMessage = 'No records found.',
  defaultPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  searchable = false,
  exportFileName = ''
}) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(defaultPageSize);
  const [orderBy, setOrderBy] = useState('');
  const [order, setOrder] = useState('asc');
  const [quickFilter, setQuickFilter] = useState('');

  const handleSort = (field) => {
    if (!field) return;
    const isAsc = orderBy === field && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(field);
  };

  const filteredRows = useMemo(() => {
    const q = quickFilter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        if (!col.field) return false;
        const val = row[col.field];
        return val !== undefined && val !== null && String(val).toLowerCase().includes(q);
      })
    );
  }, [rows, quickFilter, columns]);

  const sortedRows = useMemo(() => {
    if (!orderBy) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const av = a[orderBy];
      const bv = b[orderBy];
      if (av === bv) return 0;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') {
        return order === 'asc' ? av - bv : bv - av;
      }
      return order === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
  }, [filteredRows, orderBy, order]);

  const handleExportCsv = () => {
    const headers = columns.filter((c) => c.header).map((c) => `"${String(c.header).replace(/"/g, '""')}"`);
    const csvRows = sortedRows.map((row) =>
      columns
        .filter((c) => c.header)
        .map((c) => {
          const val = c.field && row[c.field] !== undefined && row[c.field] !== null ? String(row[c.field]) : '';
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(',')
    );
    const csv = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFileName || 'quantro-export'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const paginatedRows = sortedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Paper
      elevation={0}
      sx={{
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: '10px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
        overflow: 'hidden'
      }}
    >
      {(searchable || exportFileName) && (
        <Box
          sx={{
            px: 1.5,
            py: 1,
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            bgcolor: '#F8FAFC'
          }}
        >
          {searchable ? (
            <TextField
              size="small"
              placeholder="Quick filter table..."
              value={quickFilter}
              onChange={(e) => {
                setQuickFilter(e.target.value);
                setPage(0);
              }}
              sx={{ width: { xs: '100%', sm: 260 } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon sx={{ fontSize: 16, color: '#64748B' }} />
                  </InputAdornment>
                ),
                sx: { height: 32, fontSize: '0.8rem' }
              }}
            />
          ) : (
            <Box />
          )}
          {exportFileName && (
            <Tooltip title="Export CSV">
              <IconButton size="small" onClick={handleExportCsv} aria-label="Export CSV">
                <FileDownloadOutlinedIcon sx={{ fontSize: 18, color: '#475569' }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      )}

      <TableContainer
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          '&::-webkit-scrollbar': { width: '6px', height: '6px' },
          '&::-webkit-scrollbar-track': { background: '#F8FAFC' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: '#CBD5E1', borderRadius: '4px' },
          '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#94A3B8' }
        }}
      >
        <Table stickyHeader sx={{ minWidth: { xs: 550, sm: 650 } }}>
          <TableHead>
            <TableRow>
              {columns.map((col, idx) => (
                <TableCell
                  key={idx}
                  align={col.align || 'left'}
                  sortDirection={orderBy === col.field ? order : false}
                  sx={{
                    backgroundColor: '#0F172A !important',
                    color: '#F8FAFC !important',
                    fontWeight: 700,
                    fontSize: '0.73rem',
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    borderBottom: '2px solid #F59E0B',
                    py: 1.15,
                    px: 1.5,
                    width: col.width || 'auto',
                    minWidth: col.minWidth || 'auto',
                    whiteSpace: 'nowrap',
                    ...col.headerStyle
                  }}
                >
                  {col.field && col.sortable !== false ? (
                    <TableSortLabel
                      active={orderBy === col.field}
                      direction={orderBy === col.field ? order : 'asc'}
                      onClick={() => handleSort(col.field)}
                      sx={{
                        color: '#F8FAFC !important',
                        '&.Mui-active': { color: '#F59E0B !important' },
                        '& .MuiTableSortLabel-icon': { color: '#F59E0B !important' }
                      }}
                    >
                      {col.header}
                    </TableSortLabel>
                  ) : (
                    col.header
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, sIdx) => (
                <TableRow key={`skeleton-${sIdx}`}>
                  {columns.map((__, cIdx) => (
                    <TableCell key={cIdx} sx={{ py: 1.2, px: 1.5 }}>
                      <Skeleton variant="text" height={20} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : paginatedRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ p: 0 }}>
                  <EmptyState title="No matching records" description={emptyMessage} />
                </TableCell>
              </TableRow>
            ) : (
              paginatedRows.map((row, rIdx) => (
                <TableRow
                  key={row.id || rIdx}
                  hover
                  sx={{
                    '&:hover': { backgroundColor: '#F8FAFC' },
                    transition: 'background-color 150ms ease'
                  }}
                >
                  {columns.map((col, cIdx) => (
                    <TableCell
                      key={cIdx}
                      align={col.align || 'left'}
                      sx={{
                        py: 1,
                        px: 1.5,
                        borderBottom: '1px solid #F1F5F9',
                        fontSize: '0.83rem',
                        color: '#0F172A',
                        fontVariantNumeric: 'tabular-nums',
                        ...(typeof col.cellStyle === 'function' ? col.cellStyle(row) : col.cellStyle)
                      }}
                    >
                      {col.render
                        ? col.render(row)
                        : col.field && row[col.field] !== undefined && row[col.field] !== null
                        ? String(row[col.field])
                        : '—'}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {sortedRows.length > 0 && (
        <TablePagination
          rowsPerPageOptions={pageSizeOptions}
          component="div"
          count={sortedRows.length}
          rowsPerPage={rowsPerPage}
          page={Math.min(page, Math.max(0, Math.ceil(sortedRows.length / rowsPerPage) - 1))}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          sx={{
            flexShrink: 0,
            borderTop: '1px solid #E2E8F0',
            backgroundColor: '#FFFFFF',
            color: '#64748B',
            '& .MuiTablePagination-toolbar': {
              flexWrap: 'wrap',
              px: { xs: 1, sm: 2 },
              minHeight: 42,
              gap: { xs: 0.5, sm: 1 }
            },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              fontSize: '0.78rem',
              fontWeight: 600
            },
            '& .MuiTablePagination-actions button': {
              color: '#0F172A',
              p: 0.5,
              '&:hover': {
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                color: '#2563EB'
              }
            }
          }}
        />
      )}
    </Paper>
  );
}
