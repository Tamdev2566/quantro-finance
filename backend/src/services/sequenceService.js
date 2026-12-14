import jsonStore from '../storage/jsonStore.js';

class SequenceService {
  getFinancialYearCode(dateStr = null, fiscalStartMonth = 4) {
    const d = dateStr ? new Date(dateStr) : new Date();
    const validDate = Number.isNaN(d.getTime()) ? new Date() : d;
    const year = validDate.getFullYear();
    const month = validDate.getMonth() + 1;
    const fyStartYear = month >= fiscalStartMonth ? year : year - 1;
    const fyEndShort = String((fyStartYear + 1) % 100).padStart(2, '0');
    return `${fyStartYear}-${fyEndShort}`;
  }

  async getNextNumber(prefix, options = {}) {
    const opts = typeof options === 'string' || typeof options === 'number'
      ? { year: String(options) }
      : (options || {});

    return jsonStore.runExclusive(async () => {
      const company = jsonStore.readSync('company.json') || {};
      const sequences = jsonStore.readSync('transaction_sequences.json') || {};
      const companyCode = (opts.companyId || company.id || 'COMP-001').replace(/[^A-Z0-9]/gi, '');
      const fiscalStartMonth = company.fiscalYearStartMonth || 4;
      const fyCode = opts.year || this.getFinancialYearCode(opts.date, fiscalStartMonth);
      const sequenceKey = `${companyCode}_${prefix}_${fyCode}`;

      let nextVal = Number(sequences[sequenceKey] || sequences[`${prefix}_${fyCode}`] || sequences[prefix] || 0) + 1;

      const existingSet = opts.existingNumbers instanceof Set
        ? opts.existingNumbers
        : new Set(Array.isArray(opts.existingNumbers) ? opts.existingNumbers : []);

      let candidate = `${prefix}-${fyCode}-${String(nextVal).padStart(6, '0')}`;
      while (existingSet.has(candidate)) {
        nextVal += 1;
        candidate = `${prefix}-${fyCode}-${String(nextVal).padStart(6, '0')}`;
      }

      sequences[sequenceKey] = nextVal;
      sequences[`${prefix}_${fyCode}`] = nextVal;
      sequences[prefix] = Math.max(Number(sequences[prefix] || 0), nextVal);
      jsonStore.writeSync('transaction_sequences.json', sequences);

      return candidate;
    });
  }
}

export const sequenceService = new SequenceService();
export default sequenceService;
