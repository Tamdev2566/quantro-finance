import React, { useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { accountingService } from '../../services/accountingService';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import FormLayout from '../../components/Common/FormLayout';
import AsyncAutocomplete from '../../components/Common/AsyncAutocomplete';
import {
  Box,
  Button,
  Grid,
  TextField,
  MenuItem,
  Typography,
  IconButton,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

export default function JournalFormModal({ onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      transactionDate: new Date().toISOString().slice(0, 10),
      postingDate: new Date().toISOString().slice(0, 10),
      referenceNumber: '',
      description: '',
      lines: [
        { accountCode: '', debit: '', credit: '', description: '' },
        { accountCode: '', debit: '', credit: '', description: '' }
      ]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines'
  });

  const watchedLines = watch('lines') || [];

  let totalDebit = 0;
  let totalCredit = 0;
  watchedLines.forEach((l) => {
    totalDebit += parseFloat(l.debit || 0);
    totalCredit += parseFloat(l.credit || 0);
  });
  const diff = Math.abs(totalDebit - totalCredit);
  const isBalanced = diff < 0.01 && totalDebit > 0;

  const onSubmit = async (formData) => {
    if (!isBalanced) {
      alert(`Journal is unbalanced! Debits (₹${totalDebit}) must equal Credits (₹${totalCredit})`);
      return;
    }

    try {
      setLoading(true);
      const parsedLines = formData.lines.map((l) => ({
        accountCode: l.accountCode,
        debit: parseFloat(l.debit || 0),
        credit: parseFloat(l.credit || 0),
        description: l.description || formData.description
      }));

      await accountingService.createJournal({
        ...formData,
        lines: parsedLines,
        transactionType: 'MANUAL',
        sourceModule: 'General Ledger'
      });

      onSuccess('Journal entry posted successfully to General Ledger!');
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormLayout
      title="Create Double-Entry Journal Entry"
      backLabel="Back to Journal Entries"
      onBack={onClose}
      onCancel={onClose}
      onSubmit={handleSubmit(onSubmit)}
      saveLabel="Post Journal Entry"
      savingLabel="Posting..."
      loading={loading}
      saveDisabled={!isBalanced}
    >
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={3}>
              <Controller
                name="transactionDate"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <DatePicker
                    label="Transaction Date"
                    value={field.value ? dayjs(field.value) : null}
                    onChange={(val) => field.onChange(val && val.isValid() ? val.format('YYYY-MM-DD') : '')}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: 'small',
                        required: true,
                        error: !!errors.transactionDate
                      }
                    }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <Controller
                name="postingDate"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <DatePicker
                    label="Posting Date"
                    value={field.value ? dayjs(field.value) : null}
                    onChange={(val) => field.onChange(val && val.isValid() ? val.format('YYYY-MM-DD') : '')}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: 'small',
                        required: true,
                        error: !!errors.postingDate
                      }
                    }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                size="small"
                label="Reference #"
                placeholder="e.g. JV-ADJ-001"
                {...register('referenceNumber')}
              />
            </Grid>
            <Grid item xs={12} sm={3}>
              <TextField
                fullWidth
                size="small"
                label="Entry Description"
                placeholder="e.g. Monthly rent adjustment"
                {...register('description', { required: true })}
              />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
            Journal Debits & Credits (Double-Entry Engine)
          </Typography>
          <Box sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', mb: 2 }}>
            <Table size="small" sx={{ minWidth: 620, border: '1px solid #e2e8f0' }}>
              <TableHead sx={{ backgroundColor: '#151621' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, width: 280, color: '#ffffff' }}>Ledger Account</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#ffffff' }}>Line Description / Narration</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 140, color: '#ffffff' }}>Debit (₹)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, width: 140, color: '#ffffff' }}>Credit (₹)</TableCell>
                  <TableCell sx={{ width: 50 }}></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {fields.map((field, index) => (
                  <TableRow key={field.id}>
                    <TableCell sx={{ minWidth: 260 }}>
                      <Controller
                        name={`lines.${index}.accountCode`}
                        control={control}
                        rules={{ required: true }}
                        render={({ field }) => (
                          <AsyncAutocomplete
                            type="accounts"
                            label="Account"
                            placeholder="Type code or name..."
                            value={field.value}
                            onChange={(val) => field.onChange(val)}
                          />
                        )}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        size="small"
                        placeholder="Line narration..."
                        {...register(`lines.${index}.description`)}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="number"
                        size="small"
                        inputProps={{ min: 0, step: 0.01 }}
                        {...register(`lines.${index}.debit`, { valueAsNumber: true })}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="number"
                        size="small"
                        inputProps={{ min: 0, step: 0.01 }}
                        {...register(`lines.${index}.credit`, { valueAsNumber: true })}
                      />
                    </TableCell>
                    <TableCell>
                      {fields.length > 2 && (
                        <IconButton size="small" color="error" onClick={() => remove(index)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>

          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => append({ accountCode: '', debit: 0, credit: 0, description: '' })}
            sx={{ mb: 2, borderRadius: '4px' }}
          >
            Add Journal Line
          </Button>

          {(() => {
            const isEmpty = totalDebit === 0 && totalCredit === 0;
            const bgColor = isEmpty ? '#F8FAFC' : isBalanced ? '#ECFDF5' : '#FEF2F2';
            const borderColor = isEmpty ? '#E2E8F0' : isBalanced ? '#BBF7D0' : '#FECACA';
            const textColor = isEmpty ? '#475569' : isBalanced ? '#15803D' : '#DC2626';
            const statusText = isEmpty
              ? 'Empty Entry — Enter debit and credit amounts across at least two lines.'
              : isBalanced
                ? 'Balanced Entry — Total Debits equal Total Credits.'
                : `Unbalanced Entry — Difference of ₹${diff.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

            return (
              <Box sx={{ p: 2, backgroundColor: bgColor, borderRadius: '8px', border: `1px solid ${borderColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: textColor }}>
                    {statusText}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 4 }}>
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>Total Debits</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>₹{totalDebit.toLocaleString('en-IN')}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: '#64748b' }}>Total Credits</Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>₹{totalCredit.toLocaleString('en-IN')}</Typography>
                  </Box>
                </Box>
              </Box>
            );
          })()}
    </FormLayout>
  );
}
