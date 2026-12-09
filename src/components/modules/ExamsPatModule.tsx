import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SCHOOL_CLASSES,
  SCHOOL_SUBJECTS,
  type Exam,
  type ExamMarkRow,
  type Student,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { downloadMarksTemplate, exportToExcel, parseExcelFile } from '../../utils/excel';
import { PrintReportShell } from '../PrintReportShell';

export function ExamsPatModule({ role, assignedClasses = [] }: { role: UserRole; assignedClasses?: string[] }) {
  const isTeacher = role === 'teacher';
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const classOptions = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [markRows, setMarkRows] = useState<ExamMarkRow[]>([]);
  const [msg, setMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [newExam, setNewExam] = useState({
    title: '',
    exam_type: 'PAT-1',
    class_name: isTeacher ? assignedClasses[0] || '' : 'इयत्ता ५ वी',
    subject: 'मराठी',
    max_marks: 40,
    oral_max_marks: 10,
    internal_max_marks: 0,
    exam_date: new Date().toISOString().slice(0, 10),
    schedule_note: 'सकाळी १०:३० ते १२:००',
  });

  useEffect(() => {
    if (isTeacher) {
      setNewExam((prev) => ({
        ...prev,
        class_name: assignedClasses.includes(prev.class_name) ? prev.class_name : assignedClasses[0] || '',
      }));
    }
  }, [isTeacher, assignedClasses]);

  // Report Card Print Mode
  const [reportCardData, setReportCardData] = useState<{
    student: Student;
    marks: Array<{
      exam_id: number;
      title: string;
      exam_type: string;
      subject: string;
      written_marks: number;
      oral_marks: number;
      internal_marks: number;
      total_marks: number;
      grand_max: number;
      percentage: number;
      grade: string;
      passed: boolean;
      is_absent: number;
    }>;
    attendance: { total_days: number; present_days: number };
  } | null>(null);

  const [printClassResult, setPrintClassResult] = useState(false);

  const loadExams = useCallback(async () => {
    const data = await apiFetch<Exam[]>('/api/exams');
    setExams(data);
    if (data.length === 0) {
      setSelectedExam(null);
      setMarkRows([]);
    } else if (!selectedExam || !data.some((d) => d.id === selectedExam.id)) {
      setSelectedExam(data[0]);
    }
  }, [selectedExam]);

  useEffect(() => {
    loadExams().catch(() => {});
  }, [loadExams]);

  useEffect(() => {
    if (!selectedExam) {
      setMarkRows([]);
      return;
    }
    apiFetch<{ exam: Exam; rows: ExamMarkRow[] }>(`/api/exams/${selectedExam.id}/marks`)
      .then((res) => setMarkRows(res.rows))
      .catch(() => {});
  }, [selectedExam]);

  async function handleCreateExam(e: FormEvent) {
    e.preventDefault();
    const created = await apiFetch<Exam>('/api/exams', {
      method: 'POST',
      body: JSON.stringify(newExam),
    });
    setShowCreate(false);
    setNewExam({ ...newExam, title: '' });
    setSelectedExam(created);
    loadExams();
  }

  async function handleSaveMarks() {
    if (!selectedExam) return;
    await apiFetch(`/api/exams/${selectedExam.id}/marks`, {
      method: 'POST',
      body: JSON.stringify({ marks: markRows }),
    });
    setMsg('सर्व विद्यार्थ्यांचे गुण यशस्वीरित्या जतन केले.');
  }

  async function handleMarksExcelImport(file: File) {
    if (!selectedExam) return;
    const raw = await parseExcelFile(file);
    const mapped = raw.map((r) => ({
      gr_no: String(r.gr_no || r['GR क्रमांक'] || '').trim(),
      written_marks: Number(r.written_marks ?? r['लेखी गुण'] ?? 0),
      oral_marks: Number(r.oral_marks ?? r['तोंडी गुण'] ?? 0),
      internal_marks: Number(r.internal_marks ?? r['अंतर्गत गुण'] ?? 0),
      is_absent: Number(r.is_absent ?? r['गैरहजर'] ?? 0),
      remarks: String(r.remarks ?? r['शेरा'] ?? ''),
    }));
    await apiFetch(`/api/exams/${selectedExam.id}/marks`, {
      method: 'POST',
      body: JSON.stringify({ marks: mapped }),
    });
    setMsg('Excel मधून गुण यशस्वीरित्या आयात केले.');
    const res = await apiFetch<{ exam: Exam; rows: ExamMarkRow[] }>(`/api/exams/${selectedExam.id}/marks`);
    setMarkRows(res.rows);
  }

  async function openStudentReportCard(studentId: number) {
    const data = await apiFetch<typeof reportCardData>(`/api/reports/student/${studentId}`);
    setReportCardData(data);
  }

  const grandMax = selectedExam
    ? selectedExam.max_marks + selectedExam.oral_max_marks + selectedExam.internal_max_marks
    : 100;

  const computedRows = markRows
    .map((r) => {
      const total = r.is_absent ? 0 : Number(r.written_marks) + Number(r.oral_marks) + Number(r.internal_marks);
      const pct = grandMax > 0 && !r.is_absent ? Math.round((total / grandMax) * 1000) / 10 : 0;
      const grade = r.is_absent
        ? 'AB'
        : pct >= 90
        ? 'A+'
        : pct >= 75
        ? 'A'
        : pct >= 60
        ? 'B+'
        : pct >= 45
        ? 'B'
        : pct >= 35
        ? 'C'
        : 'D';
      return { ...r, total_marks: total, pct, grade, passed: !r.is_absent && pct >= 35 };
    })
    .sort((a, b) => b.total_marks - a.total_marks);

  const presentGraded = computedRows.filter((r) => !r.is_absent);
  const passCount = presentGraded.filter((r) => r.passed).length;
  const avgPct =
    presentGraded.length > 0
      ? Math.round((presentGraded.reduce((s, r) => s + r.pct, 0) / presentGraded.length) * 10) / 10
      : 0;

  if (reportCardData) {
    const totalGot = reportCardData.marks.reduce((s, m) => s + m.total_marks, 0);
    const totalOut = reportCardData.marks.reduce((s, m) => s + m.grand_max, 0);
    const overallPct = totalOut > 0 ? Math.round((totalGot / totalOut) * 1000) / 10 : 0;
    const attPct =
      reportCardData.attendance.total_days > 0
        ? Math.round((reportCardData.attendance.present_days / reportCardData.attendance.total_days) * 100)
        : 0;

    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 गुणपत्रक प्रिंट / PDF करा
          </button>
          <button type="button" onClick={() => setReportCardData(null)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell title="विद्यार्थी प्रगतीपत्रक / गुणपत्रक" subtitle="शैक्षणिक वर्ष २०२६-२७">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-5 p-3 border border-slate-300 bg-slate-50">
            <div><span className="text-slate-500">विद्यार्थ्याचे नाव:</span> <p className="font-bold">{reportCardData.student.full_name}</p></div>
            <div><span className="text-slate-500">GR क्रमांक:</span> <p className="font-mono-num font-bold">{reportCardData.student.gr_no}</p></div>
            <div><span className="text-slate-500">इयत्ता व तुकडी:</span> <p className="font-bold">{reportCardData.student.class_name} ({reportCardData.student.division})</p></div>
            <div><span className="text-slate-500">उपस्थिती:</span> <p className="font-bold tabular-nums">{attPct}% ({reportCardData.attendance.present_days}/{reportCardData.attendance.total_days})</p></div>
          </div>

          <table className="w-full text-xs border border-slate-300 mb-5">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">परीक्षा व विषय</th>
                <th className="p-2 text-left">प्रकार</th>
                <th className="p-2 text-right">लेखी</th>
                <th className="p-2 text-right">तोंडी / अंतर्गत</th>
                <th className="p-2 text-right">एकूण / कमाल</th>
                <th className="p-2 text-right">टक्केवारी</th>
                <th className="p-2 text-center">श्रेणी / निकाल</th>
              </tr>
            </thead>
            <tbody>
              {reportCardData.marks.map((m) => (
                <tr key={m.exam_id}>
                  <td className="p-2 font-semibold">{m.title} ({m.subject})</td>
                  <td className="p-2">{m.exam_type}</td>
                  <td className="p-2 text-right tabular-nums">{m.is_absent ? 'AB' : m.written_marks}</td>
                  <td className="p-2 text-right tabular-nums">{m.is_absent ? 'AB' : m.oral_marks + m.internal_marks}</td>
                  <td className="p-2 text-right font-bold tabular-nums">{m.total_marks} / {m.grand_max}</td>
                  <td className="p-2 text-right tabular-nums">{m.percentage}%</td>
                  <td className="p-2 text-center font-semibold">{m.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="p-3 border border-slate-300 bg-slate-50 flex justify-between text-xs font-bold">
            <span>एकूण प्राप्त गुण: {totalGot} / {totalOut}</span>
            <span>एकूण टक्केवारी: {overallPct}%</span>
            <span>अंतिम शेरा: {overallPct >= 35 ? 'उत्तीर्ण (Promoted)' : 'सुधारणा आवश्यक'}</span>
          </div>
        </PrintReportShell>
      </div>
    );
  }

  if (printClassResult && selectedExam) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 निकालपत्रक प्रिंट करा
          </button>
          <button type="button" onClick={() => setPrintClassResult(false)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell title={`परीक्षा निकालपत्रक — ${selectedExam.title}`} subtitle={`${selectedExam.class_name} · ${selectedExam.subject} · कमाल गुण: ${grandMax}`}>
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">गुणवत्ता क्र.</th>
                <th className="p-2 text-left">GR क्र.</th>
                <th className="p-2 text-left">विद्यार्थ्याचे नाव</th>
                <th className="p-2 text-right">लेखी</th>
                <th className="p-2 text-right">तोंडी/अंतर्गत</th>
                <th className="p-2 text-right">एकूण</th>
                <th className="p-2 text-right">%</th>
                <th className="p-2 text-center">श्रेणी</th>
              </tr>
            </thead>
            <tbody>
              {computedRows.map((r, i) => (
                <tr key={r.student_id}>
                  <td className="p-2 tabular-nums">{i + 1}</td>
                  <td className="p-2 font-mono-num">{r.gr_no}</td>
                  <td className="p-2 font-semibold">{r.full_name}</td>
                  <td className="p-2 text-right tabular-nums">{r.is_absent ? 'AB' : r.written_marks}</td>
                  <td className="p-2 text-right tabular-nums">{r.is_absent ? 'AB' : r.oral_marks + r.internal_marks}</td>
                  <td className="p-2 text-right font-bold tabular-nums">{r.total_marks}</td>
                  <td className="p-2 text-right tabular-nums">{r.pct}%</td>
                  <td className="p-2 text-center font-semibold">{r.grade}</td>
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
            {isTeacher ? 'माझ्या वर्गाच्या PAT व परीक्षा' : 'PAT व परीक्षा व्यवस्थापन प्रणाली'}
          </h2>
          <p className="text-xs text-slate-500">
            {isTeacher && assignedClasses.length > 0
              ? `नियुक्त वर्ग: ${assignedClasses.join(', ')} · PAT, चाचणी व वार्षिक गुणपत्रक`
              : 'PAT प्रथम सत्र, द्वितीय सत्र, चाचणी व वार्षिक परीक्षा गुणपत्रक'}
          </p>
        </div>
        <button
          type="button"
          disabled={teacherHasNoClasses}
          onClick={() => setShowCreate(!showCreate)}
          className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> नवीन परीक्षा तयार करा
        </button>
      </div>

      {teacherHasNoClasses && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
          तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
        </div>
      )}

      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}

      {showCreate && !teacherHasNoClasses && (
        <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <h3 className="text-sm font-bold">नवीन PAT / सत्र परीक्षा तयार करा</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <input required placeholder="परीक्षेचे नाव (उदा. PAT प्रथम सत्र - मराठी)" value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <select value={newExam.exam_type} onChange={(e) => setNewExam({ ...newExam, exam_type: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="PAT-1">PAT प्रथम सत्र</option>
              <option value="PAT-2">PAT द्वितीय सत्र</option>
              <option value="Unit">घटक चाचणी</option>
              <option value="Term-1">प्रथम सत्र परीक्षा</option>
              <option value="Term-2">द्वितीय सत्र / वार्षिक</option>
            </select>
            <select value={newExam.class_name} onChange={(e) => setNewExam({ ...newExam, class_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={newExam.subject} onChange={(e) => setNewExam({ ...newExam, subject: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {SCHOOL_SUBJECTS.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
            </select>
            <input type="number" min={0} placeholder="लेखी कमाल गुण" value={newExam.max_marks} onChange={(e) => setNewExam({ ...newExam, max_marks: Number(e.target.value) })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" min={0} placeholder="तोंडी कमाल गुण" value={newExam.oral_max_marks} onChange={(e) => setNewExam({ ...newExam, oral_max_marks: Number(e.target.value) })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" min={0} placeholder="अंतर्गत मूल्यमापन" value={newExam.internal_max_marks} onChange={(e) => setNewExam({ ...newExam, internal_max_marks: Number(e.target.value) })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="date" value={newExam.exam_date} onChange={(e) => setNewExam({ ...newExam, exam_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input placeholder="वेळापत्रक टीप" value={newExam.schedule_note} onChange={(e) => setNewExam({ ...newExam, schedule_note: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <button type="submit" className="px-5 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold cursor-pointer">परीक्षा जतन करा</button>
        </form>
      )}

      {/* Exam Selector & Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
          <select
            value={selectedExam?.id || ''}
            onChange={(e) => setSelectedExam(exams.find((ex) => ex.id === Number(e.target.value)) || null)}
            className="w-full sm:w-auto max-w-full px-3.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} ({ex.class_name} · {ex.exam_type})
              </option>
            ))}
          </select>
          {selectedExam && (role === 'super_admin' || role === 'principal') && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('ही परीक्षा हटवायची आहे का?')) return;
                await apiFetch(`/api/exams/${selectedExam.id}`, { method: 'DELETE' });
                setSelectedExam(null);
                loadExams();
              }}
              className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
              title="परीक्षा हटवा"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadMarksTemplate} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> नमुना
          </button>
          <label className="px-3 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Excel गुण आयात
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleMarksExcelImport(e.target.files[0])} />
          </label>
          <button
            type="button"
            onClick={() =>
              exportToExcel(
                computedRows.map((r, i) => ({
                  'क्रमांक': i + 1,
                  'GR क्र.': r.gr_no,
                  'विद्यार्थ्याचे नाव': r.full_name,
                  'लेखी': r.written_marks,
                  'तोंडी': r.oral_marks,
                  'अंतर्गत': r.internal_marks,
                  'एकूण': r.total_marks,
                  'टक्केवारी': `${r.pct}%`,
                  'श्रेणी': r.grade,
                })),
                `nikal_${selectedExam?.title || 'exam'}.xlsx`
              )
            }
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-green-700" /> Excel निकाल
          </button>
          <button type="button" onClick={() => setPrintClassResult(true)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
            <Printer className="w-3.5 h-3.5" /> PDF निकालपत्रक
          </button>
          <button type="button" onClick={handleSaveMarks} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
            <Save className="w-3.5 h-3.5" /> गुण जतन करा
          </button>
        </div>
      </div>

      {/* Analysis KPIs + Chart */}
      {selectedExam && (
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 grid grid-cols-2 gap-3 sm:gap-4 min-w-0">
            <div>
              <p className="text-xs text-slate-500">कमाल गुण</p>
              <p className="text-xl sm:text-2xl font-bold tabular-nums">{grandMax}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">सरासरी निकाल</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-800 dark:text-blue-400 tabular-nums">{avgPct}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">उत्तीर्ण विद्यार्थी</p>
              <p className="text-xl sm:text-2xl font-bold text-green-700 tabular-nums">{passCount} / {presentGraded.length}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">गैरहजर</p>
              <p className="text-xl sm:text-2xl font-bold text-red-600 tabular-nums">{computedRows.length - presentGraded.length}</p>
            </div>
          </div>
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 h-48 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computedRows.slice(0, 12).map((r) => ({ name: r.full_name.split(' ')[0], pct: r.pct }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="pct" name="टक्केवारी %" fill="#1e40af" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Marks Entry Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-left">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950">
              <th className="py-3 px-3">विद्यार्थ्याचे नाव</th>
              <th className="py-3 px-3">गैरहजर</th>
              <th className="py-3 px-3">लेखी ({selectedExam?.max_marks || 0})</th>
              <th className="py-3 px-3">तोंडी ({selectedExam?.oral_max_marks || 0})</th>
              <th className="py-3 px-3">अंतर्गत ({selectedExam?.internal_max_marks || 0})</th>
              <th className="py-3 px-3 text-right">एकूण</th>
              <th className="py-3 px-3 text-right">% / श्रेणी</th>
              <th className="py-3 px-3 text-right">प्रगतीपत्रक</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {markRows.map((r, idx) => {
              const tot = r.is_absent ? 0 : Number(r.written_marks) + Number(r.oral_marks) + Number(r.internal_marks);
              const pct = grandMax > 0 && !r.is_absent ? Math.round((tot / grandMax) * 1000) / 10 : 0;
              return (
                <tr key={r.student_id}>
                  <td className="py-2 px-3">
                    <p className="font-semibold">{r.full_name}</p>
                    <p className="text-xs text-slate-500 font-mono-num">{r.gr_no} · {r.division}</p>
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="checkbox"
                      checked={r.is_absent === 1}
                      onChange={(e) => {
                        const next = [...markRows];
                        next[idx] = { ...r, is_absent: e.target.checked ? 1 : 0 };
                        setMarkRows(next);
                      }}
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      max={selectedExam?.max_marks || 100}
                      disabled={r.is_absent === 1}
                      value={r.written_marks}
                      onChange={(e) => {
                        const next = [...markRows];
                        next[idx] = { ...r, written_marks: Number(e.target.value) };
                        setMarkRows(next);
                      }}
                      className="w-14 sm:w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      max={selectedExam?.oral_max_marks || 50}
                      disabled={r.is_absent === 1 || (selectedExam?.oral_max_marks || 0) === 0}
                      value={r.oral_marks}
                      onChange={(e) => {
                        const next = [...markRows];
                        next[idx] = { ...r, oral_marks: Number(e.target.value) };
                        setMarkRows(next);
                      }}
                      className="w-14 sm:w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      max={selectedExam?.internal_max_marks || 50}
                      disabled={r.is_absent === 1 || (selectedExam?.internal_max_marks || 0) === 0}
                      value={r.internal_marks}
                      onChange={(e) => {
                        const next = [...markRows];
                        next[idx] = { ...r, internal_marks: Number(e.target.value) };
                        setMarkRows(next);
                      }}
                      className="w-14 sm:w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                    />
                  </td>
                  <td className="py-2 px-3 text-right font-bold tabular-nums">{tot} / {grandMax}</td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    {r.is_absent ? 'गैरहजर' : `${pct}%`}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => openStudentReportCard(r.student_id)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" /> गुणपत्रक
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
