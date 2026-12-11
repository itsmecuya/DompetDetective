import { AppState, ExpenseCategory, IncomeCategory, Transaction, TransactionType } from '../types/dompet';
import { applyTransactionSaveToState, isValidCalendarDateISO } from './streakEngine';

export interface ParsedCsvRow {
  rowIndex: number;
  date: string;
  type: TransactionType;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  note: string;
  isNeed?: boolean;
  isDuplicate: boolean;
  valid: boolean;
  error?: string;
}

export interface CsvParseSummary {
  delimiter: ',' | ';' | '\t';
  headers: string[];
  rows: ParsedCsvRow[];
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
}

function stripBom(raw: string): string {
  return raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
}

function detectDelimiter(headerLine: string): ',' | ';' | '\t' {
  const counts: Record<',' | ';' | '\t', number> = {
    ';': (headerLine.match(/;/g) ?? []).length,
    ',': (headerLine.match(/,/g) ?? []).length,
    '\t': (headerLine.match(/\t/g) ?? []).length,
  };
  if (counts[';'] >= counts[','] && counts[';'] >= counts['\t']) return ';';
  if (counts['\t'] > counts[',']) return '\t';
  return ',';
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function normalizeCsvDate(raw: string): string | null {
  const cleaned = raw.trim().slice(0, 20);
  if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
    const iso = cleaned.slice(0, 10);
    return isValidCalendarDateISO(iso) ? iso : null;
  }
  const slashOrDash = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(cleaned);
  if (slashOrDash) {
    const p1 = Number(slashOrDash[1]);
    const p2 = Number(slashOrDash[2]);
    const year = slashOrDash[3];
    // Prefer DD/MM/YYYY (Indonesian & global standard); swap if p2 > 12 (MM/DD/YYYY)
    const day = p2 > 12 ? p2 : p1;
    const month = p2 > 12 ? p1 : p2;
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return isValidCalendarDateISO(iso) ? iso : null;
  }
  return null;
}

export function parseLocalizedAmount(raw: string): number | null {
  const trimmed = raw.trim().replace(/rp|idr|\s/gi, '');
  if (!trimmed) return null;

  const isNegative = trimmed.startsWith('-') || (trimmed.startsWith('(') && trimmed.endsWith(')'));
  const unsigned = trimmed.replace(/[()+-]/g, '');
  if (!unsigned) return null;

  // Handle Indonesian `15.000,50` vs US `15,000.50` vs integer `15.000`
  let normalized = unsigned;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(unsigned)) {
    normalized = unsigned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(unsigned)) {
    normalized = unsigned.replace(/,/g, '');
  } else if (unsigned.includes(',') && !unsigned.includes('.')) {
    const parts = unsigned.split(',');
    normalized = parts[1] && parts[1].length <= 2 ? unsigned.replace(',', '.') : unsigned.replace(/,/g, '');
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed === 0) return null;
  const rounded = Math.round(parsed);
  return isNegative ? -rounded : rounded;
}

export function inferCategoryFromNote(note: string, type: TransactionType): ExpenseCategory | IncomeCategory {
  const lower = note.toLowerCase();
  if (type === 'income') {
    if (lower.includes('salary') || lower.includes('gaji')) return 'Salary';
    if (lower.includes('freelance') || lower.includes('project')) return 'Part-Time & Freelance';
    if (lower.includes('gift') || lower.includes('bonus') || lower.includes('hadiah')) return 'Gift & Bonus';
    if (lower.includes('uang saku') || lower.includes('allowance')) return 'Allowance';
    return 'Other Income';
  }
  if (lower.includes('gojek') || lower.includes('grab') || lower.includes('bensin') || lower.includes('bus') || lower.includes('mrt') || lower.includes('train')) {
    return 'Transport';
  }
  if (lower.includes('kopi') || lower.includes('coffee') || lower.includes('boba') || lower.includes('snack') || lower.includes('teh')) {
    return 'Snacks & Drinks';
  }
  if (lower.includes('makan') || lower.includes('lunch') || lower.includes('dinner') || lower.includes('warteg') || lower.includes('food')) {
    return 'Food & Meals';
  }
  if (lower.includes('listrik') || lower.includes('pln') || lower.includes('wifi') || lower.includes('pulsa') || lower.includes('internet') || lower.includes('kuota')) {
    return 'Bills & Data';
  }
  if (lower.includes('buku') || lower.includes('school') || lower.includes('kampus') || lower.includes('tuition')) {
    return 'School & Books';
  }
  if (lower.includes('shopee') || lower.includes('tokopedia') || lower.includes('mall') || lower.includes('baju')) {
    return 'Shopping';
  }
  return 'Other Expense';
}

export function parseBankCsvText(rawCsv: string, existingTransactions: Transaction[] = []): CsvParseSummary {
  const cleanText = stripBom(rawCsv).trim();
  if (!cleanText) {
    return { delimiter: ',', headers: [], rows: [], validCount: 0, duplicateCount: 0, invalidCount: 0 };
  }

  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { delimiter: ',', headers: [], rows: [], validCount: 0, duplicateCount: 0, invalidCount: 0 };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = parseCsvLine(lines[0], delimiter);
  const lowerHeaders = headers.map((h) => h.toLowerCase());

  const findCol = (keywords: string[]) =>
    lowerHeaders.findIndex((h) => keywords.some((k) => h.includes(k)));

  const dateCol = Math.max(0, findCol(['date', 'tanggal', 'tgl', 'time']));
  const typeCol = findCol(['type', 'tipe', 'jenis', 'dc', 'cr/db']);
  const amountCol = findCol(['amount', 'nominal', 'jumlah', 'nilai', 'idr']);
  const debitCol = findCol(['debit', 'keluar', 'out']);
  const creditCol = findCol(['credit', 'kredit', 'masuk', 'in']);
  const noteCol = findCol(['note', 'ket', 'desc', 'uraian', 'memo', 'merchant']);
  const catCol = findCol(['category', 'kategori']);

  const existingFingerprints = new Set(
    existingTransactions.map((t) => `${t.date}|${t.type}|${Math.round(t.amount)}|${(t.note || '').trim().toLowerCase()}`)
  );

  const rows: ParsedCsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], delimiter);
    const isoDate = normalizeCsvDate(cells[dateCol] ?? '');

    let type: TransactionType = 'expense';
    let amount = 0;

    if (debitCol >= 0 || creditCol >= 0) {
      const deb = debitCol >= 0 ? Math.abs(parseLocalizedAmount(cells[debitCol] ?? '') ?? 0) : 0;
      const cre = creditCol >= 0 ? Math.abs(parseLocalizedAmount(cells[creditCol] ?? '') ?? 0) : 0;
      if (cre > 0 && deb === 0) {
        type = 'income';
        amount = cre;
      } else {
        type = 'expense';
        amount = deb;
      }
    } else if (amountCol >= 0) {
      const signed = parseLocalizedAmount(cells[amountCol] ?? '');
      if (signed !== null) {
        if (signed < 0) {
          type = 'expense';
          amount = Math.abs(signed);
        } else {
          const typeText = (cells[typeCol] ?? '').toLowerCase();
          if (typeText.includes('in') || typeText.includes('credit') || typeText.includes('kredit') || typeText.includes('masuk')) {
            type = 'income';
          } else if (typeText.includes('out') || typeText.includes('debit') || typeText.includes('exp') || typeText.includes('keluar')) {
            type = 'expense';
          }
          amount = signed;
        }
      }
    }

    const note = (noteCol >= 0 ? cells[noteCol] : cells[cells.length - 1] ?? '').slice(0, 240);
    const rawCat = catCol >= 0 ? (cells[catCol] ?? '').trim() : '';
    const category = (rawCat || inferCategoryFromNote(note, type)) as ExpenseCategory | IncomeCategory;

    if (!isoDate || amount <= 0) {
      rows.push({
        rowIndex: i,
        date: isoDate ?? '',
        type,
        amount: 0,
        category,
        note,
        isDuplicate: false,
        valid: false,
        error: !isoDate ? 'Invalid date' : 'Invalid amount',
      });
      continue;
    }

    const fp = `${isoDate}|${type}|${Math.round(amount)}|${note.trim().toLowerCase()}`;
    const isDuplicate = existingFingerprints.has(fp);

    rows.push({
      rowIndex: i,
      date: isoDate,
      type,
      amount: Math.round(amount),
      category,
      note,
      isNeed: type === 'expense' ? category === 'Bills & Data' || category === 'Food & Meals' || category === 'Transport' || category === 'School & Books' : undefined,
      isDuplicate,
      valid: true,
    });
  }

  return {
    delimiter,
    headers,
    rows,
    validCount: rows.filter((r) => r.valid && !r.isDuplicate).length,
    duplicateCount: rows.filter((r) => r.valid && r.isDuplicate).length,
    invalidCount: rows.filter((r) => !r.valid).length,
  };
}

export function commitImportedCsvRows(
  state: AppState,
  rows: ParsedCsvRow[],
  options: { walletId?: string; skipDuplicates?: boolean } = {},
  now = new Date()
): { nextState: AppState; importedCount: number } {
  const skipDuplicates = options.skipDuplicates ?? true;
  let nextState = state;
  let importedCount = 0;

  for (const row of rows) {
    if (!row.valid) continue;
    if (skipDuplicates && row.isDuplicate) continue;
    nextState = applyTransactionSaveToState(
      nextState,
      {
        type: row.type,
        amount: row.amount,
        category: row.category,
        note: row.note,
        date: row.date,
        isNeed: row.isNeed,
        walletId: options.walletId,
      },
      now
    );
    importedCount += 1;
  }

  return { nextState, importedCount };
}
