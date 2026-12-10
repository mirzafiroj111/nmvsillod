import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Download,
  Edit2,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import {
  SCHOOL_CLASSES,
  SCHOOL_DIVISIONS,
  type Student,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY, normalizeToISODate } from '../../utils/date';
import {
  downloadStudentTemplate,
  exportToExcel,
  mapExcelToStudents,
  parseExcelFile,
  type ParsedStudentRow,
} from '../../utils/excel';
import { PrintReportShell } from '../PrintReportShell';

interface StudentsModuleProps {
  role: UserRole;
  assignedClasses?: string[];
  onOpenLeavingCertificate?: (studentId: number) => void;
}

const EMPTY_STUDENT = {
  gr_no: '',
  roll_no: '',
  full_name: '',
  photo_url: '',
  dob: '',
  gender: 'मुलगा',
  blood_group: '',
  class_name: 'इयत्ता १ ली',
  division: 'अ',
  admission_date: new Date().toISOString().slice(0, 10),
  parent_name: '',
  parent_mobile: '',
  address: '',
  academic_info: '',
  religion: '',
  caste: '',
  category: '',
};

export function StudentsModule({ role, assignedClasses = [], onOpenLeavingCertificate }: StudentsModuleProps) {
  const isTeacher = role === 'teacher';
  const canManageAll = role === 'super_admin' || role === 'principal';
  const canEditStudent = role === 'super_admin' || role === 'principal' || isTeacher;
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const availableClasses = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState(isTeacher ? assignedClasses[0] || '' : 'सर्व');
  const [divFilter, setDivFilter] = useState('सर्व');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (isTeacher) {
      setClassFilter((prev) => (assignedClasses.includes(prev) ? prev : assignedClasses[0] || ''));
    }
  }, [isTeacher, assignedClasses]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_STUDENT);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Excel Import Preview Modal
  const [importRows, setImportRows] = useState<ParsedStudentRow[] | null>(null);
  const [allowOverwrite, setAllowOverwrite] = useState(false);
  const [importing, setImporting] = useState(false);

  // Print Profile, List, or A4 Bonafide
  const [printStudent, setPrintStudent] = useState<Student | null>(null);
  const [printListMode, setPrintListMode] = useState(false);
  const [bonafideData, setBonafideData] = useState<{ student: Student; settings: Record<string, string> } | null>(null);
  const [bonafideReason, setBonafideReason] = useState('पुढील शैक्षणिक प्रवेश / शिष्यवृत्ती व शासकीय कामासाठी');
  const [bonafideConduct, setBonafideConduct] = useState('उत्तम');
  const [bonafideCertNo, setBonafideCertNo] = useState('');
  const [bonafideReligion, setBonafideReligion] = useState('');
  const [bonafideCaste, setBonafideCaste] = useState('');
  const [bonafideCategory, setBonafideCategory] = useState('');

  const loadStudents = useCallback(async () => {
    const params = new URLSearchParams({
      search,
      class_name: classFilter,
      division: divFilter,
      page: String(page),
      limit: '100',
    });
    const res = await apiFetch<{ students: Student[]; total: number }>(`/api/students?${params.toString()}`);
    setStudents(res.students);
    setTotal(res.total);
  }, [search, classFilter, divFilter, page]);

  useEffect(() => {
    loadStudents().catch(() => {});
  }, [loadStudents]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      if (editingId) {
        await apiFetch(`/api/students/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        setMsg('विद्यार्थ्याची माहिती यशस्वीरित्या अद्ययावत केली.');
      } else {
        await apiFetch('/api/students', { method: 'POST', body: JSON.stringify(form) });
        setMsg('नवीन विद्यार्थी यशस्वीरित्या नोंदवला गेला.');
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_STUDENT);
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'माहिती जतन करताना त्रुटी आली.');
    }
  }

  async function handleDelete(s: Student) {
    if (!window.confirm(`"${s.full_name}" (GR: ${s.gr_no}) यांची नोंद हटवायची आहे का?`)) return;
    try {
      await apiFetch(`/api/students/${s.id}`, { method: 'DELETE' });
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'नोंद हटवता आली नाही.');
    }
  }

  async function handlePhotoUpload(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiFetch<{ url: string }>('/api/upload', { method: 'POST', body: fd });
      setForm((prev) => ({ ...prev, photo_url: res.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फोटो अपलोड होऊ शकला नाही.');
    }
  }

  async function handleExcelFile(file: File) {
    setError('');
    try {
      const raw = await parseExcelFile(file);
      const mapped = mapExcelToStudents(raw);
      if (mapped.length === 0) {
        setError('Excel फाईलमध्ये कोणतीही माहिती आढळली नाही.');
        return;
      }
      setImportRows(mapped);
    } catch {
      setError('Excel फाईल वाचता आली नाही. कृपया वैध .xlsx किंवा .xls फाईल वापरा.');
    }
  }

  async function confirmBulkImport() {
    if (!importRows) return;
    setImporting(true);
    try {
      const validRows = importRows.filter((r) => r._valid);
      const res = await apiFetch<{ inserted: number; updated: number; skipped: number; errors: string[] }>(
        '/api/students/bulk',
        {
          method: 'POST',
          body: JSON.stringify({ rows: validRows, allowOverwrite }),
        }
      );
      setMsg(`Excel आयात पूर्ण: नवीन ${res.inserted}, अद्ययावत ${res.updated}, वगळलेले ${res.skipped}.`);
      setImportRows(null);
      loadStudents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel आयात अयशस्वी.');
    } finally {
      setImporting(false);
    }
  }

  async function handleExportExcel() {
    const params = new URLSearchParams({ search, class_name: classFilter, division: divFilter, limit: '5000' });
    const res = await apiFetch<{ students: Student[] }>(`/api/students?${params.toString()}`);
    exportToExcel(
      res.students.map((s) => ({
        'GR क्रमांक': s.gr_no,
        'हजेरी क्र.': s.roll_no,
        'पूर्ण नाव': s.full_name,
        'इयत्ता': s.class_name,
        'तुकडी': s.division,
        'जन्मतारीख': formatDateDDMMYYYY(s.dob),
        'लिंग': s.gender,
        'रक्तगट': s.blood_group,
        'पालकांचे नाव': s.parent_name,
        'मोबाईल': s.parent_mobile,
        'धर्म': s.religion || '',
        'जात': s.caste || '',
        'संवर्ग': s.category || '',
        'पत्ता': s.address,
        'शैक्षणिक माहिती': s.academic_info,
      })),
      `vidyarthi_yadi_${classFilter}.xlsx`,
      'विद्यार्थी यादी'
    );
  }

  async function openBonafide(s: Student) {
    setError('');
    try {
      const data = await apiFetch<{ student: Student; settings: Record<string, string> }>(`/api/reports/bonafide/${s.id}`);
      setBonafideData(data);
      setBonafideCertNo(`BONA/${new Date().getFullYear()}/${data.student.gr_no}`);
      setBonafideReligion(data.student.religion || '');
      setBonafideCaste(data.student.caste || '');
      setBonafideCategory(data.student.category || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'बोनाफाईड प्रमाणपत्र तयार करताना त्रुटी आली.');
    }
  }

  // Print A4 Bonafide Certificate View
  if (bonafideData) {
    const { student: bs, settings: bSet } = bonafideData;
    const schoolName = bSet.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
    const academicYear = bSet.academic_year || '२०२६-२७';
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">A4 बोनाफाईड प्रमाणपत्र (Bonafide Certificate)</h3>
              <p className="text-xs text-slate-500">तपशील तपासून थेट A4 आकारावर प्रिंट करा किंवा PDF जतन करा.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> A4 बोनाफाईड प्रिंट / PDF
              </button>
              <button
                type="button"
                onClick={() => setBonafideData(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                यादीकडे परत जा
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold mb-1">प्रमाणपत्र क्रमांक</label>
              <input
                value={bonafideCertNo}
                onChange={(e) => setBonafideCertNo(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">वर्तणूक (Conduct)</label>
              <input
                value={bonafideConduct}
                onChange={(e) => setBonafideConduct(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">प्रमाणपत्र देण्याचे कारण</label>
              <input
                value={bonafideReason}
                onChange={(e) => setBonafideReason(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">धर्म (Religion)</label>
              <input
                value={bonafideReligion}
                onChange={(e) => setBonafideReligion(e.target.value)}
                placeholder="उदा. हिंदू / मुस्लिम / बौद्ध"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">जात (Caste)</label>
              <input
                value={bonafideCaste}
                onChange={(e) => setBonafideCaste(e.target.value)}
                placeholder="उदा. मराठा / कुणबी / ..."
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">संवर्ग (Category)</label>
              <input
                value={bonafideCategory}
                onChange={(e) => setBonafideCategory(e.target.value)}
                placeholder="उदा. OPEN / OBC / SC / ST / VJNT"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        <div className="max-w-[210mm] mx-auto print:max-w-none print:w-full">
          <PrintReportShell
            title="बोनाफाईड प्रमाणपत्र"
            subtitle={`क्र.: ${bonafideCertNo}`}
            settings={bSet}
            signatureLabels={['वर्गशिक्षक स्वाक्षरी', 'शाळा कार्यालय / लिपिक', 'मुख्याध्यापक स्वाक्षरी व शिक्का']}
          >
            <div className="py-4 space-y-6 text-slate-900">
              <div className="text-center space-y-1">
                <h3 className="text-xl font-bold tracking-wide text-blue-950 border-b-2 border-orange-500 inline-block pb-1 px-4">
                  बोनाफाईड प्रमाणपत्र (BONAFIDE CERTIFICATE)
                </h3>
                <p className="text-xs text-slate-600 tabular-nums">
                  शैक्षणिक वर्ष: {academicYear} · जावक / प्रमाणपत्र क्र.: <span className="font-mono-num font-semibold">{bonafideCertNo}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-4 sm:gap-6 items-start pt-2">
                <div className="sm:col-span-9 print:col-span-9 space-y-4 text-sm sm:text-base leading-loose text-justify">
                  <p>
                    प्रमाणित करण्यात येते की, कुमार/कुमारी{' '}
                    <span className="font-bold underline decoration-slate-400 underline-offset-4">{bs.full_name}</span>{' '}
                    (पालक: <span className="font-semibold">{bs.parent_name || '-'}</span>) हे/ही आमच्या{' '}
                    <span className="font-semibold">{schoolName}</span> या शाळेचे शैक्षणिक वर्ष{' '}
                    <span className="font-semibold">{academicYear}</span> मधील{' '}
                    <span className="font-bold">{bs.class_name} (तुकडी {bs.division || 'अ'})</span> चे/ची नियमित व अधिकृत विद्यार्थी/विद्यार्थिनी आहेत.
                  </p>
                  <p>
                    शाळेच्या जनरल रजिस्टर (GR) क्रमांक{' '}
                    <span className="font-mono-num font-bold">{bs.gr_no}</span> नुसार त्यांची नोंदणी खालीलप्रमाणे आहे:
                  </p>
                </div>

                <div className="sm:col-span-3 print:col-span-3 flex flex-col items-center">
                  <div className="w-28 h-36 border-2 border-slate-400 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center">
                    {bs.photo_url ? (
                      <img src={bs.photo_url} alt={bs.full_name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-3xl font-bold text-slate-400">{bs.full_name.charAt(0)}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">प्रमाणित विद्यार्थी फोटो</p>
                </div>
              </div>

              <table className="w-full text-sm border border-slate-300">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50 w-52">विद्यार्थ्याचे पूर्ण नाव</td>
                    <td className="p-2.5 font-bold">{bs.full_name}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">जनरल रजिस्टर क्रमांक (GR No.)</td>
                    <td className="p-2.5 font-mono-num font-bold">{bs.gr_no}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">इयत्ता व तुकडी</td>
                    <td className="p-2.5">{bs.class_name} · तुकडी {bs.division || 'अ'} {bs.roll_no ? `· हजेरी क्र. ${bs.roll_no}` : ''}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">जन्मतारीख (Date of Birth)</td>
                    <td className="p-2.5 tabular-nums font-semibold">{formatDateDDMMYYYY(bs.dob) || '-'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">धर्म (Religion)</td>
                    <td className="p-2.5">{bonafideReligion || '-'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">जात (Caste)</td>
                    <td className="p-2.5">{bonafideCaste || '-'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">संवर्ग (Category)</td>
                    <td className="p-2.5">{bonafideCategory || '-'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">रहिवासी पत्ता</td>
                    <td className="p-2.5">{bs.address || '-'}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="p-2.5 font-semibold bg-slate-50">विद्यार्थ्याची वर्तणूक</td>
                    <td className="p-2.5 font-semibold">{bonafideConduct}</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-semibold bg-slate-50">प्रमाणपत्र देण्याचे कारण</td>
                    <td className="p-2.5">{bonafideReason}</td>
                  </tr>
                </tbody>
              </table>

              <p className="text-xs text-slate-600 pt-2">
                सदर प्रमाणपत्र हे संबंधित विद्यार्थी व पालकांच्या विनंतीवरून व शाळेच्या जनरल रजिस्टरच्या नोंदीवरून सत्यप्रत म्हणून देण्यात येत आहे.
              </p>
            </div>
          </PrintReportShell>
        </div>
      </div>
    );
  }

  // Print Student Profile View
  if (printStudent) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> A4 प्रिंट / PDF जतन करा
          </button>
          <button
            type="button"
            onClick={() => setPrintStudent(null)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs cursor-pointer"
          >
            यादीकडे परत जा
          </button>
        </div>
        <PrintReportShell title="विद्यार्थी वैयक्तिक प्रोफाइल" subtitle={`GR क्र.: ${printStudent.gr_no}`}>
          <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-4 sm:gap-6 items-start">
            <div className="sm:col-span-9 print:col-span-9 overflow-x-auto">
              <table className="w-full text-sm border border-slate-300">
                <tbody>
                  <tr><td className="p-2.5 font-semibold bg-slate-50 w-44">विद्यार्थ्याचे पूर्ण नाव</td><td className="p-2.5 font-bold">{printStudent.full_name}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">जनरल रजिस्टर क्रमांक (GR)</td><td className="p-2.5 font-mono-num">{printStudent.gr_no}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">इयत्ता व तुकडी</td><td className="p-2.5">{printStudent.class_name} · तुकडी {printStudent.division} · हजेरी क्र. {printStudent.roll_no || '-'}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">जन्मतारीख / लिंग / रक्तगट</td><td className="p-2.5 tabular-nums">{formatDateDDMMYYYY(printStudent.dob) || '-'} · {printStudent.gender} · {printStudent.blood_group || '-'}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">प्रवेश दिनांक</td><td className="p-2.5 tabular-nums">{formatDateDDMMYYYY(printStudent.admission_date) || '-'}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">धर्म / जात / संवर्ग</td><td className="p-2.5">{printStudent.religion || '-'} / {printStudent.caste || '-'} / {printStudent.category || '-'}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">पालकांचे नाव</td><td className="p-2.5">{printStudent.parent_name}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">पालकांचा मोबाईल क्रमांक</td><td className="p-2.5 font-mono-num">{printStudent.parent_mobile}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">पत्ता</td><td className="p-2.5">{printStudent.address}</td></tr>
                  <tr><td className="p-2.5 font-semibold bg-slate-50">शैक्षणिक माहिती / शेरा</td><td className="p-2.5">{printStudent.academic_info || '-'}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="sm:col-span-3 print:col-span-3 flex flex-col items-center">
              <div className="w-32 h-40 border border-slate-300 rounded-lg overflow-hidden bg-slate-100 flex items-center justify-center">
                {printStudent.photo_url ? (
                  <img src={printStudent.photo_url} alt={printStudent.full_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-bold text-slate-400">{printStudent.full_name.charAt(0)}</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-2">विद्यार्थी फोटो</p>
            </div>
          </div>
        </PrintReportShell>
      </div>
    );
  }

  // Print Full List View
  if (printListMode) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> A4 प्रिंट / PDF जतन करा
          </button>
          <button
            type="button"
            onClick={() => setPrintListMode(false)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs cursor-pointer"
          >
            मागे जा
          </button>
        </div>
        <PrintReportShell title="विद्यार्थी यादी अहवाल" subtitle={`${classFilter} · तुकडी ${divFilter} · एकूण: ${students.length}`}>
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">अ.क्र.</th>
                <th className="p-2 text-left">GR क्र.</th>
                <th className="p-2 text-left">रोल क्र.</th>
                <th className="p-2 text-left">विद्यार्थ्याचे पूर्ण नाव</th>
                <th className="p-2 text-left">इयत्ता / तुकडी</th>
                <th className="p-2 text-left">जन्मतारीख</th>
                <th className="p-2 text-left">पालक मोबाईल</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, idx) => (
                <tr key={s.id}>
                  <td className="p-2 tabular-nums">{idx + 1}</td>
                  <td className="p-2 font-mono-num">{s.gr_no}</td>
                  <td className="p-2 tabular-nums">{s.roll_no}</td>
                  <td className="p-2 font-semibold">{s.full_name}</td>
                  <td className="p-2">{s.class_name} ({s.division})</td>
                  <td className="p-2 tabular-nums">{formatDateDDMMYYYY(s.dob) || '-'}</td>
                  <td className="p-2 font-mono-num">{s.parent_mobile}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PrintReportShell>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {isTeacher ? 'माझ्या वर्गातील विद्यार्थी' : 'विद्यार्थी व्यवस्थापन प्रणाली'}
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {isTeacher && assignedClasses.length > 0
              ? `नियुक्त वर्ग: ${assignedClasses.join(', ')} · एकूण विद्यार्थी: ${total}`
              : `एकूण नोंदणीकृत विद्यार्थी: ${total}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManageAll && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_STUDENT);
                  setShowForm(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" /> नवीन विद्यार्थी
              </button>
              <button
                type="button"
                onClick={downloadStudentTemplate}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Excel नमुना
              </button>
              <label className="px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" /> Excel आयात
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleExcelFile(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </>
          )}
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-green-700" /> Excel निर्यात
          </button>
          <button
            type="button"
            onClick={() => setPrintListMode(true)}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> PDF / प्रिंट
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">{error}</div>}
      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}

      {teacherHasNoClasses && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
          तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
        </div>
      )}

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap gap-3 items-center">
        <div className="relative w-full sm:min-w-[220px] sm:flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="नाव, GR क्रमांक किंवा पालक मोबाईल ने शोधा..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          {!isTeacher && <option value="सर्व">सर्व इयत्ता</option>}
          {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
          {availableClasses.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={divFilter}
          onChange={(e) => {
            setDivFilter(e.target.value);
            setPage(1);
          }}
          className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          <option value="सर्व">सर्व तुकडी</option>
          {SCHOOL_DIVISIONS.map((d) => (
            <option key={d} value={d}>तुकडी {d}</option>
          ))}
        </select>
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950">
              <th className="py-3 px-3">फोटो</th>
              <th className="py-3 px-3">GR क्र.</th>
              <th className="py-3 px-3">रोल क्र.</th>
              <th className="py-3 px-3">विद्यार्थ्याचे पूर्ण नाव</th>
              <th className="py-3 px-3">इयत्ता / तुकडी</th>
              <th className="py-3 px-3">पालकांचे नाव</th>
              <th className="py-3 px-3">मोबाईल</th>
              <th className="py-3 px-3 text-right">कृती</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                  विद्यार्थी सापडले नाहीत. नवीन विद्यार्थी नोंदवा किंवा Excel द्वारे आयात करा.
                </td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2 px-3">
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-blue-100 dark:bg-slate-800 text-blue-900 dark:text-slate-200 font-bold flex items-center justify-center text-xs">
                      {s.photo_url ? (
                        <img src={s.photo_url} alt={s.full_name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        s.full_name.charAt(0)
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-xs font-semibold">{s.gr_no}</td>
                  <td className="py-2.5 px-3 tabular-nums">{s.roll_no || '-'}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{s.full_name}</td>
                  <td className="py-2.5 px-3 text-xs">{s.class_name} · {s.division}</td>
                  <td className="py-2.5 px-3 text-xs">{s.parent_name}</td>
                  <td className="py-2.5 px-3 font-mono-num text-xs">{s.parent_mobile}</td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPrintStudent(s)}
                        title="प्रोफाइल प्रिंट"
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      {canEditStudent && (
                        <>
                          <button
                            type="button"
                            onClick={() => openBonafide(s)}
                            title="A4 बोनाफाईड प्रमाणपत्र प्रिंट"
                            className="px-2 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 text-orange-700 dark:text-orange-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5" /> बोनाफाईड
                          </button>
                          {canManageAll && onOpenLeavingCertificate && (
                            <button
                              type="button"
                              onClick={() => onOpenLeavingCertificate(s.id)}
                              title="शाळा सोडण्याचे प्रमाणपत्र (LC) तयार करा"
                              className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-800 dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" /> दाखला (LC)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(s.id);
                              setForm({
                                gr_no: s.gr_no,
                                roll_no: s.roll_no,
                                full_name: s.full_name,
                                photo_url: s.photo_url,
                                dob: normalizeToISODate(s.dob) || s.dob,
                                gender: s.gender,
                                blood_group: s.blood_group,
                                class_name: s.class_name,
                                division: s.division,
                                admission_date: normalizeToISODate(s.admission_date) || s.admission_date,
                                parent_name: s.parent_name,
                                parent_mobile: s.parent_mobile,
                                address: s.address,
                                academic_info: s.academic_info,
                                religion: s.religion || '',
                                caste: s.caste || '',
                                category: s.category || '',
                              });
                              setShowForm(true);
                            }}
                            title="माहिती व फोटो संपादन"
                            className="p-1.5 rounded-lg hover:bg-blue-100 text-blue-700 cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {canManageAll && (
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          title="हटवा"
                          className="p-1.5 rounded-lg hover:bg-red-100 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'विद्यार्थी माहिती संपादन' : 'नवीन विद्यार्थी नोंदणी'}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">GR क्रमांक *</label>
                  <input required value={form.gr_no} onChange={(e) => setForm({ ...form, gr_no: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">हजेरी क्रमांक</label>
                  <input value={form.roll_no} onChange={(e) => setForm({ ...form, roll_no: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">प्रवेश दिनांक</label>
                  <input type="date" value={form.admission_date} onChange={(e) => setForm({ ...form, admission_date: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">विद्यार्थ्याचे पूर्ण नाव *</label>
                  <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जन्मतारीख</label>
                  <input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">इयत्ता *</label>
                  <select
                    disabled={isTeacher && assignedClasses.length <= 1}
                    value={form.class_name}
                    onChange={(e) => setForm({ ...form, class_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-70"
                  >
                    {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">तुकडी</label>
                  <select value={form.division} onChange={(e) => setForm({ ...form, division: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    {SCHOOL_DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">लिंग</label>
                  <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="मुलगा">मुलगा</option>
                    <option value="मुलगी">मुलगी</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">रक्तगट</label>
                  <input value={form.blood_group} onChange={(e) => setForm({ ...form, blood_group: e.target.value })} placeholder="O+" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">पालकांचे नाव</label>
                  <input value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">पालकांचा मोबाईल क्रमांक</label>
                  <input value={form.parent_mobile} onChange={(e) => setForm({ ...form, parent_mobile: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">धर्म (Religion)</label>
                  <input value={form.religion} onChange={(e) => setForm({ ...form, religion: e.target.value })} placeholder="उदा. हिंदू" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जात (Caste)</label>
                  <input value={form.caste} onChange={(e) => setForm({ ...form, caste: e.target.value })} placeholder="उदा. मराठा" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">संवर्ग (Category)</label>
                  <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="उदा. OPEN / OBC / SC" className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">पत्ता</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-semibold mb-1">आवश्यक शैक्षणिक माहिती</label>
                  <input value={form.academic_info} onChange={(e) => setForm({ ...form, academic_info: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="w-12 h-14 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900 flex items-center justify-center shrink-0">
                    {form.photo_url ? (
                      <img src={form.photo_url} alt="फोटो" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold text-slate-400">{form.full_name ? form.full_name.charAt(0) : 'फ'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="block text-xs font-semibold mb-1">विद्यार्थ्याचा फोटो अपलोड करा</label>
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])} className="w-full text-xs" />
                    {form.photo_url && (
                      <button type="button" onClick={() => setForm({ ...form, photo_url: '' })} className="text-[11px] text-red-600 hover:underline mt-0.5 cursor-pointer">
                        फोटो काढा
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">रद्द करा</button>
                <button type="submit" className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-4 h-4" /> जतन करा
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Import Preview Modal */}
      {importRows && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-lg font-bold">Excel आयात पूर्वदृश्य व पडताळणी</h3>
                <p className="text-xs text-slate-500">
                  एकूण ओळी: {importRows.length} · वैध: {importRows.filter((r) => r._valid).length} · त्रुटी:{' '}
                  {importRows.filter((r) => !r._valid).length}
                </p>
              </div>
              <button type="button" onClick={() => setImportRows(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium mb-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800">
              <input type="checkbox" checked={allowOverwrite} onChange={(e) => setAllowOverwrite(e.target.checked)} />
              <span>विद्यमान GR क्रमांक असलेल्या विद्यार्थ्यांची माहिती अद्ययावत करण्याची परवानगी द्या (नाहीतर दुबार नोंदी वगळल्या जातील)</span>
            </label>
            <div className="overflow-auto flex-1 border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-950 sticky top-0">
                  <tr>
                    <th className="p-2">स्थिती</th>
                    <th className="p-2">GR क्र.</th>
                    <th className="p-2">नाव</th>
                    <th className="p-2">इयत्ता</th>
                    <th className="p-2">तुकडी</th>
                    <th className="p-2">जन्मतारीख</th>
                    <th className="p-2">धर्म / जात / संवर्ग</th>
                    <th className="p-2">मोबाईल</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {importRows.slice(0, 100).map((r, i) => (
                    <tr key={i} className={r._valid ? '' : 'bg-red-50 dark:bg-red-950/30'}>
                      <td className="p-2 font-semibold">{r._valid ? 'वैध' : r._error}</td>
                      <td className="p-2 font-mono-num">{r.gr_no}</td>
                      <td className="p-2">{r.full_name}</td>
                      <td className="p-2">{r.class_name}</td>
                      <td className="p-2">{r.division}</td>
                      <td className="p-2 font-mono-num">{formatDateDDMMYYYY(r.dob) || '-'}</td>
                      <td className="p-2">{[r.religion, r.caste, r.category].filter(Boolean).join(' / ') || '-'}</td>
                      <td className="p-2 font-mono-num">{r.parent_mobile}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setImportRows(null)} className="px-4 py-2 rounded-lg border text-xs cursor-pointer">रद्द करा</button>
              <button
                type="button"
                disabled={importing}
                onClick={confirmBulkImport}
                className="px-5 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                {importing ? 'जतन होत आहे...' : 'खात्री करून जतन करा'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
