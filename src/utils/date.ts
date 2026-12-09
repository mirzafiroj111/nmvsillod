const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export function toWesternDigits(input: string): string {
  return String(input).replace(/[०-९]/g, (ch) => {
    const idx = DEVANAGARI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function excelSerialToISO(serial: number): string {
  if (!Number.isFinite(serial) || serial < 1000 || serial > 100000) return '';
  const utcMs = Math.round((serial - 25569) * 86400 * 1000);
  const dt = new Date(utcMs);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getUTCFullYear();
  const m = dt.getUTCMonth() + 1;
  const d = dt.getUTCDate();
  if (y < 1900 || y > 2150) return '';
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/**
 * Normalizes YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, YYYY/MM/DD,
 * Devanagari dates, or Excel serial numbers into canonical ISO YYYY-MM-DD
 * (for <input type="date"> and database consistency).
 */
export function normalizeToISODate(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'number') {
    return excelSerialToISO(raw);
  }
  const clean = toWesternDigits(String(raw)).trim();
  if (!clean) return '';

  if (/^\d{4,5}(\.\d+)?$/.test(clean)) {
    const num = Number(clean);
    if (num >= 1000 && num <= 100000) {
      return excelSerialToISO(num);
    }
  }

  // ISO or YYYY/MM/DD (with optional timestamp suffix)
  const ymd = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2150) {
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

  // DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  const dmy = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:[T\s].*)?$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2150) {
      return `${year}-${pad2(month)}-${pad2(day)}`;
    }
  }

  return '';
}

/**
 * Formats any supported date string or Excel serial into DD/MM/YYYY.
 * Returns original trimmed string if it's non-date text, or '' if empty.
 */
export function formatDateDDMMYYYY(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return '';
  const iso = normalizeToISODate(raw);
  if (iso) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  return String(raw).trim();
}

/**
 * Formats a date-time string (e.g. "2026-12-08 14:30:10" or ISO timestamp)
 * into "DD/MM/YYYY HH:MM".
 */
export function formatDateTimeDDMMYYYY(raw?: string | null): string {
  if (!raw) return '';
  const clean = toWesternDigits(String(raw)).trim();
  if (!clean) return '';

  const match = clean.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[T\s](\d{2}:\d{2})/);
  if (match) {
    const [, y, m, d, hm] = match;
    return `${pad2(Number(d))}/${pad2(Number(m))}/${y} ${hm}`;
  }

  const dmyTime = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})[T\s](\d{2}:\d{2})/);
  if (dmyTime) {
    const [, d, m, y, hm] = dmyTime;
    return `${pad2(Number(d))}/${pad2(Number(m))}/${y} ${hm}`;
  }

  return formatDateDDMMYYYY(clean);
}

/**
 * Returns today's date parts in Indian Standard Time (Asia/Kolkata).
 */
export function getTodayISTParts(): {
  day: number;
  month: number;
  year: number;
  formatted: string;
  iso: string;
} {
  const iso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [yStr, mStr, dStr] = iso.split('-');
  return {
    day: Number(dStr),
    month: Number(mStr),
    year: Number(yStr),
    formatted: `${dStr}/${mStr}/${yStr}`,
    iso,
  };
}
