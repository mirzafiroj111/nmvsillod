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

const MARATHI_NUM_WORDS_0_TO_99: string[] = [
  'शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ',
  'दहा', 'अकरा', 'बारा', 'तेरा', 'चौदा', 'पंधरा', 'सोळा', 'सतरा', 'अठरा', 'एकोणीस',
  'वीस', 'एकवीस', 'बावीस', 'तेवीस', 'चोवीस', 'पंचवीस', 'सव्वीस', 'सत्तावीस', 'अठ्ठावीस', 'एकोणतीस',
  'तीस', 'एकतीस', 'बत्तीस', 'तेहतीस', 'चौतीस', 'पस्तीस', 'छत्तीस', 'सदतीस', 'अडतीस', 'एकोणचाळीस',
  'चाळीस', 'एक्केचाळीस', 'बेचाळीस', 'त्रेचाळीस', 'चव्वेचाळीस', 'पंचेचाळीस', 'सेहेचाळीस', 'सत्तेचाळीस', 'अठ्ठेचाळीस', 'एकोणपन्नास',
  'पन्नास', 'एक्कावन्न', 'बावन्न', 'त्रेपन्न', 'चोपन्न', 'पंचावन्न', 'छप्पन्न', 'सत्तावन्न', 'अठ्ठावन्न', 'एकोणसाठ',
  'साठ', 'एकसष्ट', 'बासष्ट', 'त्रेसष्ट', 'चौसष्ट', 'पासष्ट', 'सहासष्ट', 'सदुसष्ट', 'अडुसष्ट', 'एकोणसत्तर',
  'सत्तर', 'एक्काहत्तर', 'बाहत्तर', 'त्र्याहत्तर', 'चौऱ्याहत्तर', 'पंच्याहत्तर', 'शहात्तर', 'सत्याहत्तर', 'अठ्ठ्याहत्तर', 'एकोणऐंशी',
  'ऐंशी', 'एक्क्याऐंशी', 'ब्याऐंशी', 'त्र्याऐंशी', 'चौऱ्याऐंशी', 'पंच्याऐंशी', 'शहाऐंशी', 'सत्याऐंशी', 'अठ्ठ्याऐंशी', 'एकोणनव्वद',
  'नव्वद', 'एक्क्याण्णव', 'ब्याण्णव', 'त्र्याण्णव', 'चौऱ्याण्णव', 'पंच्याण्णव', 'शहाण्णव', 'सत्त्याण्णव', 'अठ्ठ्याण्णव', 'नव्व्याण्णव',
];

const MARATHI_MONTHS = [
  '', 'जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून',
  'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर',
];

function yearToMarathiWords(year: number): string {
  if (year >= 2000 && year <= 2099) {
    const rem = year - 2000;
    return rem === 0 ? 'दोन हजार' : `दोन हजार ${MARATHI_NUM_WORDS_0_TO_99[rem]}`;
  }
  if (year >= 1900 && year <= 1999) {
    const rem = year - 1900;
    return rem === 0 ? 'एकोणीसशे' : `एकोणीसशे ${MARATHI_NUM_WORDS_0_TO_99[rem]}`;
  }
  return String(year);
}

/**
 * Converts a date (YYYY-MM-DD / DD/MM/YYYY) into Marathi words
 * e.g. "2016-05-14" -> "चौदा मे दोन हजार सोळा"
 */
export function formatDateMarathiWords(raw?: string | number | null): string {
  const iso = normalizeToISODate(raw);
  if (!iso) return '';
  const [yStr, mStr, dStr] = iso.split('-');
  const day = Number(dStr);
  const month = Number(mStr);
  const year = Number(yStr);
  const dayWord = MARATHI_NUM_WORDS_0_TO_99[day] || String(day);
  const monthWord = MARATHI_MONTHS[month] || '';
  const yearWord = yearToMarathiWords(year);
  return `${dayWord} ${monthWord} ${yearWord}`.trim();
}
