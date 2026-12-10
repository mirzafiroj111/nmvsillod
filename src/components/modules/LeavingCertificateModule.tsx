import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  FileText,
  History,
  Printer,
  Search,
  UserMinus,
} from 'lucide-react';
import {
  SCHOOL_CLASSES,
  type LeavingCertificate,
  type Student,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import {
  formatDateDDMMYYYY,
  formatDateMarathiWords,
  getTodayISTParts,
  normalizeToISODate,
} from '../../utils/date';
import { getGoogleDriveDirectUrl } from '../../utils/drive';
import { SchoolCrest } from '../SchoolCrest';

interface LeavingCertificateModuleProps {
  role: UserRole;
  initialStudentId?: number | null;
  onClearInitialStudent?: () => void;
}

interface LcFormState {
  lc_no: string;
  student_id: number;
  gr_no: string;
  student_full_name: string;
  mother_name: string;
  father_or_parent_name: string;
  student_uid: string;
  aadhar_no: string;
  nationality: string;
  mother_tongue: string;
  religion: string;
  caste: string;
  sub_caste: string;
  category: string;
  birth_place: string;
  dob: string;
  dob_words: string;
  previous_school: string;
  admission_date: string;
  admission_class: string;
  progress: string;
  conduct: string;
  leaving_date: string;
  studying_class: string;
  studying_since: string;
  reason_for_leaving: string;
  remarks: string;
  issue_date: string;
  photo_url: string;
}

function LeavingCertificateSheet({
  cert,
  settings,
  copyTitle,
  copySubtitle,
}: {
  cert: LeavingCertificate;
  settings: Record<string, string>;
  copyTitle: string;
  copySubtitle: string;
}) {
  const schoolName = settings.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
  const mandalName = settings.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड संचालित';
  const location = settings.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२';
  const udise = settings.udise_code || '27190800105';
  const estYear = settings.established_year || '१९८६';

  const rows: Array<{ no: string; label: string; value: string }> = [
    { no: '१', label: 'विद्यार्थ्याचे संपूर्ण नाव (Student Full Name)', value: cert.student_full_name },
    { no: '२', label: 'आईचे नाव (Mother Name)', value: cert.mother_name || '-' },
    { no: '३', label: 'वडील / पालकाचे नाव (Father / Parent Name)', value: cert.father_or_parent_name || '-' },
    { no: '४', label: 'जनरल रजिस्टर क्र. (G.R. No.) व विद्यार्थी ID / SARAL ID', value: `GR क्र.: ${cert.gr_no}${cert.student_uid ? `  |  ID: ${cert.student_uid}` : ''}` },
    { no: '५', label: 'आधार क्रमांक (Aadhaar No.)', value: cert.aadhar_no || '-' },
    { no: '६', label: 'राष्ट्रीयत्व (Nationality) व मातृभाषा (Mother Tongue)', value: `${cert.nationality || 'भारतीय'}  |  मातृभाषा: ${cert.mother_tongue || 'मराठी'}` },
    {
      no: '७',
      label: 'धर्म, जात व पोटजात / संवर्ग (Religion, Caste, Sub-Caste, Category)',
      value:
        [cert.religion, cert.caste, cert.sub_caste, cert.category ? `(${cert.category})` : '']
          .filter(Boolean)
          .join(' / ') || '-',
    },
    { no: '८', label: 'जन्मस्थळ (Place of Birth - गाव, ता., जि.)', value: cert.birth_place || '-' },
    {
      no: '९',
      label: 'जन्मतारीख - अंकात व अक्षरात (Date of Birth - Figures & Words)',
      value: `${formatDateDDMMYYYY(cert.dob) || '-'}${cert.dob_words ? `  (${cert.dob_words})` : ''}`,
    },
    { no: '१०', label: 'यापूर्वीची शाळा व इयत्ता (Previous School & Class)', value: cert.previous_school || '-' },
    {
      no: '११',
      label: 'या शाळेत प्रवेश दिनांक व प्रवेशावेळची इयत्ता',
      value: `${formatDateDDMMYYYY(cert.admission_date) || '-'}${cert.admission_class ? `  (इयत्ता: ${cert.admission_class})` : ''}`,
    },
    { no: '१२', label: 'अभ्यासातील प्रगती (Progress) व वर्तणूक (Conduct)', value: `प्रगती: ${cert.progress || 'समाधानकारक'}  |  वर्तणूक: ${cert.conduct || 'उत्तम'}` },
    { no: '१३', label: 'शाळा सोडण्याचा दिनांक (Date of Leaving School)', value: formatDateDDMMYYYY(cert.leaving_date) || '-' },
    {
      no: '१४',
      label: 'कोणत्या इयत्तेत शिकत होता व केव्हापासून',
      value: `${cert.studying_class || '-'}${cert.studying_since ? `  (दिनांक ${formatDateDDMMYYYY(cert.studying_since)} पासून)` : ''}`,
    },
    { no: '१५', label: 'शाळा सोडण्याचे कारण (Reason of Leaving School)', value: cert.reason_for_leaving || '-' },
    { no: '१६', label: 'शेरा (Remarks)', value: cert.remarks || 'काही नाही' },
  ];

  return (
    <div className="overflow-x-auto print:overflow-visible a4-print-sheet">
      <div className="bg-white text-slate-900 border-2 border-slate-900 p-3.5 sm:p-5 rounded-none print:border-2 print:border-slate-900 print:p-3.5 max-w-[210mm] min-w-[300px] print:min-w-0 print:max-w-none print:w-full mx-auto">
        {/* Top Copy Label & Official School Header */}
        <div className="flex flex-col sm:flex-row print:flex-row items-start justify-between gap-3 border-b-2 border-slate-900 pb-3 mb-2.5">
        <div className="flex items-center gap-3">
          <SchoolCrest className="w-12 h-12 shrink-0" logoUrl={settings.school_logo} />
          <div>
            <p className="text-[11px] font-semibold text-orange-800 leading-tight">{mandalName}</p>
            <h2 className="text-lg sm:text-xl font-extrabold text-blue-950 leading-tight mt-0.5">{schoolName}</h2>
            <p className="text-[10.5px] text-slate-700 leading-snug">{location}</p>
            <p className="text-[10.5px] text-slate-800 font-semibold tabular-nums">
              UDISE क्र.: <span className="font-mono-num">{udise}</span> · स्थापना: {estYear} · माध्यम: मराठी
            </p>
          </div>
        </div>

        <div className="text-right shrink-0 space-y-1">
          <div className="inline-block border-2 border-slate-900 px-2.5 py-1 bg-slate-100 text-center">
            <p className="text-xs font-extrabold text-slate-950 leading-none">{copyTitle}</p>
            <p className="text-[9.5px] font-semibold text-slate-700 mt-0.5 leading-none">{copySubtitle}</p>
          </div>
          <p className="text-[10.5px] font-semibold text-slate-800 tabular-nums">
            दाखला क्र.: <span className="font-mono-num font-bold">{cert.lc_no}</span>
          </p>
          <p className="text-[10.5px] text-slate-700 tabular-nums">
            दिनांक: <span className="font-semibold">{formatDateDDMMYYYY(cert.issue_date)}</span>
          </p>
        </div>
      </div>

      {/* Certificate Title Banner */}
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <div className="flex-1 text-center">
          <h3 className="text-base sm:text-lg font-extrabold tracking-wide text-slate-950 uppercase border-b-2 border-slate-900 inline-block pb-0.5 px-4">
            शाळा सोडण्याचे प्रमाणपत्र (SCHOOL LEAVING CERTIFICATE)
          </h3>
          <p className="text-[10px] text-slate-600 mt-0.5">
            (महाराष्ट्र शैक्षणिक नियम व सर्वसाधारण नोंदवही नमुना क्र. ११ नुसार)
          </p>
        </div>
        {cert.photo_url && (
          <div className="w-16 h-20 border border-slate-700 overflow-hidden bg-slate-50 shrink-0">
            <img
              src={getGoogleDriveDirectUrl(cert.photo_url)}
              alt={cert.student_full_name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* 16 Official LC Rows */}
      <table className="w-full text-[11.5px] border-collapse border border-slate-800">
        <tbody>
          {rows.map((r) => (
            <tr key={r.no} className="border-b border-slate-400">
              <td className="px-2 py-1 border-r border-slate-400 text-center font-bold w-7 align-top">{r.no}</td>
              <td className="px-2 py-1 border-r border-slate-400 font-semibold bg-slate-50 w-[44%] align-top">
                {r.label}
              </td>
              <td className="px-2 py-1 font-bold text-slate-950 align-top tabular-nums">{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Certification Declaration & Signatures */}
      <div className="mt-2.5 space-y-4">
        <p className="text-[11px] font-medium text-slate-800 leading-snug">
          प्रमाणित करण्यात येते की, वरील सर्व माहिती शाळेच्या जनरल रजिस्टर (G.R.) वरून तपासून सत्य व बरोबर देण्यात आली आहे.
          दाखल्यामध्ये अनधिकृत खाडाखोड किंवा बदल करणे दंडनीय आहे.
        </p>

        <div className="grid grid-cols-3 gap-4 pt-4 text-center text-[11px] font-semibold text-slate-800 print-break-inside-avoid">
          <div>
            <div className="h-7" />
            <p className="border-t border-slate-700 pt-1">लिपिक / वर्गशिक्षक स्वाक्षरी</p>
          </div>
          <div>
            <div className="h-7" />
            <p className="border-t border-slate-700 pt-1">शाळेचा अधिकृत शिक्का</p>
          </div>
          <div>
            <div className="h-7" />
            <p className="border-t border-slate-700 pt-1">मुख्याध्यापक स्वाक्षरी व शिक्का</p>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function LeavingCertificateModule({
  role,
  initialStudentId = null,
  onClearInitialStudent,
}: LeavingCertificateModuleProps) {
  const isAuthorized = role === 'super_admin' || role === 'principal';

  const [subTab, setSubTab] = useState<'issue' | 'history'>('issue');
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('सर्व');

  const [historyList, setHistoryList] = useState<LeavingCertificate[]>([]);
  const [historySearch, setHistorySearch] = useState('');

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [form, setForm] = useState<LcFormState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [previewData, setPreviewData] = useState<{
    certificate: LeavingCertificate;
    settings: Record<string, string>;
  } | null>(null);
  const [printCopyMode, setPrintCopyMode] = useState<'both' | 'first' | 'third'>('both');

  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadActiveStudents = useCallback(async () => {
    const params = new URLSearchParams({
      search,
      class_name: classFilter,
      limit: '200',
    });
    const res = await apiFetch<{ students: Student[] }>(`/api/students?${params.toString()}`);
    setStudents(res.students);
  }, [search, classFilter]);

  const loadHistory = useCallback(async () => {
    const params = new URLSearchParams();
    if (historySearch.trim()) params.set('search', historySearch.trim());
    const list = await apiFetch<LeavingCertificate[]>(`/api/leaving-certificates?${params.toString()}`);
    setHistoryList(list);
  }, [historySearch]);

  useEffect(() => {
    if (!isAuthorized) return;
    loadActiveStudents().catch(() => {});
  }, [isAuthorized, loadActiveStudents]);

  useEffect(() => {
    if (!isAuthorized) return;
    loadHistory().catch(() => {});
  }, [isAuthorized, loadHistory]);

  const openPrepareForm = useCallback(async (studentId: number) => {
    setError('');
    setMsg('');
    try {
      const data = await apiFetch<{
        student: Student;
        settings: Record<string, string>;
        existingLc: LeavingCertificate | null;
        suggestedLcNo: string;
      }>(`/api/leaving-certificates/student/${studentId}`);

      if (data.existingLc && (data.student.status || 'active') !== 'active') {
        setPreviewData({ certificate: data.existingLc, settings: data.settings });
        setPrintCopyMode('both');
        return;
      }

      const st = data.student;
      const todayIso = getTodayISTParts().iso;
      setSelectedStudent(st);
      setSubTab('issue');
      setForm({
        lc_no: data.suggestedLcNo,
        student_id: st.id,
        gr_no: st.gr_no,
        student_full_name: st.full_name,
        mother_name: '',
        father_or_parent_name: st.parent_name || '',
        student_uid: '',
        aadhar_no: '',
        nationality: 'भारतीय',
        mother_tongue: 'मराठी',
        religion: st.religion || '',
        caste: st.caste || '',
        sub_caste: '',
        category: st.category || '',
        birth_place: 'सिल्लोड, जि. छत्रपती संभाजीनगर',
        dob: normalizeToISODate(st.dob),
        dob_words: formatDateMarathiWords(st.dob),
        previous_school: '',
        admission_date: normalizeToISODate(st.admission_date),
        admission_class: st.class_name,
        progress: 'समाधानकारक',
        conduct: 'उत्तम',
        leaving_date: todayIso,
        studying_class: st.class_name,
        studying_since: normalizeToISODate(st.admission_date),
        reason_for_leaving: 'पुढील शिक्षणासाठी',
        remarks: 'उत्तीर्ण / शिफारसपत्र दिले',
        issue_date: todayIso,
        photo_url: st.photo_url || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'विद्यार्थ्याची माहिती लोड करता आली नाही.');
    }
  }, []);

  useEffect(() => {
    if (isAuthorized && initialStudentId) {
      openPrepareForm(initialStudentId);
      onClearInitialStudent?.();
    }
  }, [isAuthorized, initialStudentId, openPrepareForm, onClearInitialStudent]);

  async function handleIssueSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError('');
    setMsg('');

    const confirmed = window.confirm(
      `"${form.student_full_name}" (GR: ${form.gr_no}) यांना शाळा सोडण्याचा दाखला जारी करायचा आहे का?\n\nदाखला जारी होताच यांचे नाव हजेरीपटावर व विद्यार्थी यादीवरून कमी केले जाईल आणि फक्त दाखला इतिहास जतन राहील.`
    );
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const res = await apiFetch<{ certificate: LeavingCertificate; settings: Record<string, string> }>(
        '/api/leaving-certificates',
        {
          method: 'POST',
          body: JSON.stringify(form),
        }
      );
      setPreviewData(res);
      setPrintCopyMode('both');
      setSelectedStudent(null);
      setForm(null);
      setMsg(
        `"${res.certificate.student_full_name}" यांचा शाळा सोडण्याचा दाखला जारी केला आणि त्यांचे नाव हजेरीपटासह सर्व सक्रिय याद्यांमधून कमी केले.`
      );
      loadActiveStudents().catch(() => {});
      loadHistory().catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'शाळा सोडण्याचा दाखला जारी करताना त्रुटी आली.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOpenFromHistory(id: number) {
    setError('');
    try {
      const res = await apiFetch<{ certificate: LeavingCertificate; settings: Record<string, string> }>(
        `/api/leaving-certificates/${id}`
      );
      setPreviewData(res);
      setPrintCopyMode('both');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'दाखला लोड करताना त्रुटी आली.');
    }
  }

  if (!isAuthorized) {
    return (
      <div className="p-6 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 font-semibold">
        शाळा सोडण्याचे प्रमाणपत्र (LC) तयार करण्याचा अधिकार फक्त मुख्य प्रशासक (Admin) व मुख्याध्यापक (HM) यांनाच आहे.
      </div>
    );
  }

  // Dual-copy A4 Print Preview
  if (previewData) {
    const { certificate, settings } = previewData;
    return (
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              शाळा सोडण्याचे प्रमाणपत्र — A4 प्रिंट प्रिव्ह्यू ({certificate.student_full_name})
            </h3>
            <p className="text-xs text-slate-500">
              A4 आकारात डिफॉल्ट मर्जीनमध्ये प्रथम प्रत व तृतीय प्रत प्रिंट किंवा PDF जतन करा.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPrintCopyMode('both')}
                className={`px-3 py-1.5 cursor-pointer ${
                  printCopyMode === 'both' ? 'bg-orange-600 text-white' : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                प्रथम + तृतीय प्रत
              </button>
              <button
                type="button"
                onClick={() => setPrintCopyMode('first')}
                className={`px-3 py-1.5 border-l border-slate-300 dark:border-slate-700 cursor-pointer ${
                  printCopyMode === 'first' ? 'bg-orange-600 text-white' : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                प्रथम प्रत
              </button>
              <button
                type="button"
                onClick={() => setPrintCopyMode('third')}
                className={`px-3 py-1.5 border-l border-slate-300 dark:border-slate-700 cursor-pointer ${
                  printCopyMode === 'third' ? 'bg-orange-600 text-white' : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                तृतीय प्रत
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> A4 प्रिंट / PDF जतन करा
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewData(null);
                setSubTab('history');
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              इतिहासाकडे जा
            </button>
          </div>
        </div>

        {msg && <div className="p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-800 no-print">{msg}</div>}

        <div className="space-y-8 print:space-y-0">
          {(printCopyMode === 'both' || printCopyMode === 'first') && (
            <div className={printCopyMode === 'both' ? 'print-page-break' : ''}>
              <LeavingCertificateSheet
                cert={certificate}
                settings={settings}
                copyTitle="प्रथम प्रत"
                copySubtitle="विद्यार्थी / पालक प्रत (Original)"
              />
            </div>
          )}

          {(printCopyMode === 'both' || printCopyMode === 'third') && (
            <div>
              <LeavingCertificateSheet
                cert={certificate}
                settings={settings}
                copyTitle="तृतीय प्रत"
                copySubtitle="शाळा कार्यालय नोंद प्रत (Office Record)"
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-700" /> शाळा सोडण्याचे प्रमाणपत्र (School Leaving Certificate)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            प्रथम प्रत व तृतीय प्रत A4 आकारात डिफॉल्ट मर्जीनवर तयार करा · दाखला जारी होताच विद्यार्थ्याचे नाव हजेरीपटासह सर्व ठिकाणांवरून कमी होते.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setSubTab('issue')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'issue' ? 'bg-blue-800 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <UserMinus className="w-4 h-4" /> नवीन दाखला तयार करा
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              subTab === 'history' ? 'bg-blue-800 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <History className="w-4 h-4" /> दाखला इतिहास ({historyList.length})
          </button>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700 font-semibold">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700 font-semibold">{error}</div>}

      {subTab === 'issue' && (
        <>
          {selectedStudent && form ? (
            <form
              onSubmit={handleIssueSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-blue-900 dark:text-blue-300">
                    {selectedStudent.full_name} (GR क्र.: {selectedStudent.gr_no}) — दाखला तपशील
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedStudent.class_name} · तुकडी {selectedStudent.division}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudent(null);
                    setForm(null);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  दुसरा विद्यार्थी निवडा
                </button>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>महत्त्वाचे:</strong> हा दाखला जारी केल्यानंतर या विद्यार्थ्याचे नाव हजेरीपटावर, विद्यार्थी यादीवर, परीक्षेच्या गुणपत्रकावर आणि सर्व सक्रिय ठिकाणांवरून कमी केले जाईल. फक्त &quot;शाळा सोडण्याचा दाखला दिला आहे&quot; म्हणून इतिहास जतन राहील.
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">दाखला क्रमांक (LC No.) *</label>
                  <input
                    required
                    value={form.lc_no}
                    onChange={(e) => setForm({ ...form, lc_no: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जनरल रजिस्टर क्र. (G.R. No.) *</label>
                  <input
                    required
                    value={form.gr_no}
                    onChange={(e) => setForm({ ...form, gr_no: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">विद्यार्थी ID / SARAL / APAAR ID</label>
                  <input
                    placeholder="उदा. 271908..."
                    value={form.student_uid}
                    onChange={(e) => setForm({ ...form, student_uid: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">विद्यार्थ्याचे संपूर्ण नाव *</label>
                  <input
                    required
                    value={form.student_full_name}
                    onChange={(e) => setForm({ ...form, student_full_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">आईचे नाव (Mother Name)</label>
                  <input
                    placeholder="आईचे नाव"
                    value={form.mother_name}
                    onChange={(e) => setForm({ ...form, mother_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">वडील / पालकाचे नाव</label>
                  <input
                    value={form.father_or_parent_name}
                    onChange={(e) => setForm({ ...form, father_or_parent_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">आधार क्रमांक</label>
                  <input
                    placeholder="१२ अंकी आधार क्रमांक"
                    value={form.aadhar_no}
                    onChange={(e) => setForm({ ...form, aadhar_no: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">राष्ट्रीयत्व</label>
                  <input
                    value={form.nationality}
                    onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">मातृभाषा</label>
                  <input
                    value={form.mother_tongue}
                    onChange={(e) => setForm({ ...form, mother_tongue: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">धर्म (Religion)</label>
                  <input
                    value={form.religion}
                    onChange={(e) => setForm({ ...form, religion: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जात व पोटजात</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="जात"
                      value={form.caste}
                      onChange={(e) => setForm({ ...form, caste: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      placeholder="पोटजात"
                      value={form.sub_caste}
                      onChange={(e) => setForm({ ...form, sub_caste: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">संवर्ग (Category)</label>
                  <input
                    placeholder="OPEN / OBC / SC / ST"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">जन्मस्थळ (गाव / ता. / जि.)</label>
                  <input
                    value={form.birth_place}
                    onChange={(e) => setForm({ ...form, birth_place: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    जन्मतारीख ({formatDateDDMMYYYY(form.dob) || 'DD/MM/YYYY'})
                  </label>
                  <input
                    type="date"
                    value={form.dob}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        dob: e.target.value,
                        dob_words: formatDateMarathiWords(e.target.value) || form.dob_words,
                      })
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जन्मतारीख (अक्षरात)</label>
                  <input
                    value={form.dob_words}
                    onChange={(e) => setForm({ ...form, dob_words: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">यापूर्वीची शाळा व इयत्ता</label>
                  <input
                    placeholder="उदा. जि. प. प्रा. शाळा..."
                    value={form.previous_school}
                    onChange={(e) => setForm({ ...form, previous_school: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    शाळेत प्रवेश दिनांक ({formatDateDDMMYYYY(form.admission_date) || 'DD/MM/YYYY'})
                  </label>
                  <input
                    type="date"
                    value={form.admission_date}
                    onChange={(e) => setForm({ ...form, admission_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">प्रवेशावेळची इयत्ता</label>
                  <input
                    value={form.admission_class}
                    onChange={(e) => setForm({ ...form, admission_class: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">प्रगती (Progress)</label>
                  <input
                    value={form.progress}
                    onChange={(e) => setForm({ ...form, progress: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">वर्तणूक (Conduct)</label>
                  <input
                    value={form.conduct}
                    onChange={(e) => setForm({ ...form, conduct: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    शाळा सोडण्याचा दिनांक * ({formatDateDDMMYYYY(form.leaving_date) || 'DD/MM/YYYY'})
                  </label>
                  <input
                    type="date"
                    required
                    value={form.leaving_date}
                    onChange={(e) => setForm({ ...form, leaving_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">कोणत्या इयत्तेत शिकत होता</label>
                  <input
                    value={form.studying_class}
                    onChange={(e) => setForm({ ...form, studying_class: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    केव्हापासून शिकत होता ({formatDateDDMMYYYY(form.studying_since) || 'DD/MM/YYYY'})
                  </label>
                  <input
                    type="date"
                    value={form.studying_since}
                    onChange={(e) => setForm({ ...form, studying_since: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    दाखला दिल्याचा दिनांक * ({formatDateDDMMYYYY(form.issue_date) || 'DD/MM/YYYY'})
                  </label>
                  <input
                    type="date"
                    required
                    value={form.issue_date}
                    onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">शाळा सोडण्याचे कारण *</label>
                  <input
                    required
                    list="lc-reasons"
                    value={form.reason_for_leaving}
                    onChange={(e) => setForm({ ...form, reason_for_leaving: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <datalist id="lc-reasons">
                    <option value="पुढील शिक्षणासाठी" />
                    <option value="इयत्ता १० वी उत्तीर्ण / पुढील महाविद्यालयीन प्रवेशासाठी" />
                    <option value="पालकांच्या बदलीमुळे / गाव सोडल्यामुळे" />
                    <option value="पालकांच्या विनंतीवरून" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शेरा (Remarks)</label>
                  <input
                    value={form.remarks}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudent(null);
                    setForm(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  रद्द करा
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  {submitting ? 'दाखला जारी होत आहे...' : 'दाखला जारी करा (प्रथम व तृतीय प्रत तयार करा)'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Select Active Student */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    placeholder="सक्रिय विद्यार्थ्याचे नाव किंवा GR क्रमांक शोधा..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="सर्व">सर्व इयत्ता</option>
                  {SCHOOL_CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      <th className="p-3">GR क्र.</th>
                      <th className="p-3">विद्यार्थ्याचे नाव</th>
                      <th className="p-3">इयत्ता व तुकडी</th>
                      <th className="p-3">जन्मतारीख</th>
                      <th className="p-3">पालकाचे नाव</th>
                      <th className="p-3 text-right">कारवाई</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {students.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-xs text-slate-500">
                          सक्रिय विद्यार्थी सापडले नाहीत.
                        </td>
                      </tr>
                    ) : (
                      students.map((st) => (
                        <tr key={st.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="p-3 font-mono-num font-semibold text-blue-800 dark:text-blue-400">{st.gr_no}</td>
                          <td className="p-3 font-bold">{st.full_name}</td>
                          <td className="p-3">
                            {st.class_name} - {st.division}
                          </td>
                          <td className="p-3 font-mono-num text-xs">{formatDateDDMMYYYY(st.dob) || '-'}</td>
                          <td className="p-3 text-xs">{st.parent_name || '-'}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => openPrepareForm(st.id)}
                              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" /> दाखला तयार करा
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {subTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:min-w-[220px] sm:flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                placeholder="दाखला क्र., GR क्र. किंवा विद्यार्थ्याचे नाव शोधा..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <p className="text-xs text-slate-500">
              फक्त शाळा सोडण्याचा दाखला जारी झालेल्या विद्यार्थ्यांची ऐतिहासिक नोंद येथे जतन आहे.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="p-3">दाखला क्र.</th>
                  <th className="p-3">GR क्र.</th>
                  <th className="p-3">विद्यार्थ्याचे नाव</th>
                  <th className="p-3">शेवटची इयत्ता</th>
                  <th className="p-3">शाळा सोडल्याचा दिनांक</th>
                  <th className="p-3">दाखला दिनांक</th>
                  <th className="p-3">कारण / जारीकर्ता</th>
                  <th className="p-3 text-right">प्रिंट</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {historyList.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-xs text-slate-500">
                      अद्याप कोणताही शाळा सोडण्याचा दाखला जारी केलेला नाही.
                    </td>
                  </tr>
                ) : (
                  historyList.map((lc) => (
                    <tr key={lc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-mono-num font-bold text-orange-700 dark:text-orange-400">{lc.lc_no}</td>
                      <td className="p-3 font-mono-num">{lc.gr_no}</td>
                      <td className="p-3 font-bold">{lc.student_full_name}</td>
                      <td className="p-3">{lc.studying_class}</td>
                      <td className="p-3 font-mono-num text-xs">{formatDateDDMMYYYY(lc.leaving_date)}</td>
                      <td className="p-3 font-mono-num text-xs">{formatDateDDMMYYYY(lc.issue_date)}</td>
                      <td className="p-3 text-xs">
                        <p className="font-semibold">{lc.reason_for_leaving}</p>
                        {lc.issued_by && <p className="text-[11px] text-slate-500">जारीकर्ता: {lc.issued_by}</p>}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenFromHistory(lc.id)}
                          className="px-3 py-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> प्रथम व तृतीय प्रत
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
