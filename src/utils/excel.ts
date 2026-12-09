import * as XLSX from 'xlsx';
import { normalizeToISODate } from './date';

export function exportToExcel(rows: Record<string, unknown>[], filename: string, sheetName = 'माहिती') {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
}

export interface ParsedStudentRow {
  gr_no: string;
  roll_no: string;
  full_name: string;
  dob: string;
  gender: string;
  blood_group: string;
  class_name: string;
  division: string;
  admission_date: string;
  parent_name: string;
  parent_mobile: string;
  address: string;
  academic_info: string;
  religion: string;
  caste: string;
  category: string;
  _valid: boolean;
  _error?: string;
}

function pickField(row: Record<string, unknown>, keys: string[]): string {
  for (const k of Object.keys(row)) {
    const norm = k.trim().toLowerCase();
    if (keys.some((candidate) => norm === candidate.toLowerCase() || norm.includes(candidate.toLowerCase()))) {
      return String(row[k] ?? '').trim();
    }
  }
  return '';
}

function pickDateField(row: Record<string, unknown>, keys: string[]): string {
  for (const k of Object.keys(row)) {
    const norm = k.trim().toLowerCase();
    if (keys.some((candidate) => norm === candidate.toLowerCase() || norm.includes(candidate.toLowerCase()))) {
      const val = row[k];
      if (val === null || val === undefined || val === '') return '';
      if (typeof val === 'number') {
        return normalizeToISODate(val) || String(val);
      }
      const str = String(val).trim();
      return normalizeToISODate(str) || str;
    }
  }
  return '';
}

export function mapExcelToStudents(rawRows: Record<string, unknown>[]): ParsedStudentRow[] {
  return rawRows.map((row) => {
    const gr_no = pickField(row, ['gr_no', 'gr no', 'gr', 'जनरल रजिस्टर', 'रजिस्टर क्र']);
    const roll_no = pickField(row, ['roll_no', 'roll', 'हजेरी क्र', 'हजेरी क्रमांक']);
    const full_name = pickField(row, ['full_name', 'student name', 'name', 'विद्यार्थ्याचे नाव', 'पूर्ण नाव', 'नाव']);
    const dob = pickDateField(row, ['dob', 'birth', 'जन्मतारीख', 'जन्मदिनांक']);
    const gender = pickField(row, ['gender', 'लिंग']) || 'मुलगा';
    const blood_group = pickField(row, ['blood_group', 'blood', 'रक्तगट']);
    const class_name = pickField(row, ['class_name', 'class', 'std', 'इयत्ता']);
    const division = pickField(row, ['division', 'div', 'तुकडी']) || 'अ';
    const admission_date = pickDateField(row, ['admission_date', 'प्रवेश दिनांक']);
    const parent_name = pickField(row, ['parent_name', 'father', 'पालकांचे नाव', 'पालक']);
    const parent_mobile = pickField(row, ['parent_mobile', 'mobile', 'phone', 'मोबाईल']);
    const address = pickField(row, ['address', 'पत्ता']);
    const academic_info = pickField(row, ['academic_info', 'शैक्षणिक माहिती', 'शेरा']);
    const religion = pickField(row, ['religion', 'धर्म']);
    const caste = pickField(row, ['caste', 'जात']);
    const category = pickField(row, ['category', 'संवर्ग', 'प्रवर्ग']);

    const valid = Boolean(gr_no && full_name && class_name);
    const error = !valid ? 'GR क्रमांक, नाव किंवा इयत्ता गहाळ आहे' : undefined;

    return {
      gr_no,
      roll_no,
      full_name,
      dob,
      gender,
      blood_group,
      class_name,
      division,
      admission_date,
      parent_name,
      parent_mobile,
      address,
      academic_info,
      religion,
      caste,
      category,
      _valid: valid,
      _error: error,
    };
  });
}

export function downloadStudentTemplate() {
  exportToExcel(
    [
      {
        gr_no: 'GR-2026-101',
        roll_no: '1',
        full_name: 'आदित्य रमेश पाटील',
        dob: '12/06/2015',
        gender: 'मुलगा',
        blood_group: 'O+',
        class_name: 'इयत्ता ५ वी',
        division: 'अ',
        admission_date: '15/06/2026',
        religion: 'हिंदू',
        caste: 'मराठा',
        category: 'OPEN',
        parent_name: 'रमेश पाटील',
        parent_mobile: '9823000001',
        address: 'शिवाजी नगर, सिल्लोड',
        academic_info: 'नियमित विद्यार्थी',
      },
    ],
    'vidyarthi_namuna_template.xlsx',
    'विद्यार्थी नमुना'
  );
}

export function downloadMarksTemplate() {
  exportToExcel(
    [
      {
        gr_no: 'GR-2026-001',
        written_marks: 38,
        oral_marks: 9,
        internal_marks: 0,
        is_absent: 0,
        remarks: 'उत्कृष्ट प्रगती',
      },
    ],
    'pat_gun_namuna_template.xlsx',
    'गुण नमुना'
  );
}

export function downloadMcqTemplate() {
  exportToExcel(
    [
      {
        question_text: 'महाराष्ट्राची राजधानी कोणती आहे?',
        option_a: 'पुणे',
        option_b: 'मुंबई',
        option_c: 'नागपूर',
        option_d: 'छत्रपती संभाजीनगर',
        correct_option: 'B',
        explanation: 'मुंबई ही महाराष्ट्राची राजधानी आहे.',
      },
    ],
    'mcq_prashna_namuna.xlsx',
    'MCQ प्रश्न'
  );
}
