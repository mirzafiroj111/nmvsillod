import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BookOpen,
  CalendarDays,
  Download,
  Edit2,
  FileSpreadsheet,
  KeyRound,
  Plus,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  MATERIAL_TYPES,
  ROLE_LABELS,
  SCHOOL_CLASSES,
  SCHOOL_DIVISIONS,
  SCHOOL_SUBJECTS,
  type Homework,
  type LibraryBook,
  type McqQuiz,
  type Student,
  type StudyMaterial,
  type Teacher,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY } from '../../utils/date';
import { downloadMcqTemplate, exportToExcel, parseExcelFile } from '../../utils/excel';
import { PrintReportShell } from '../PrintReportShell';

interface UserAccount {
  id: number;
  username: string;
  role: UserRole;
  full_name: string;
  ref_id: number | null;
  phone: string;
  active: number;
}

interface PrincipalOption {
  id: number;
  username: string;
  full_name: string;
}

const EMPTY_T_FORM = {
  emp_code: '',
  full_name: '',
  photo_url: '',
  qualification: '',
  designation: 'सहशिक्षक',
  assigned_classes: ['इयत्ता ५ वी'] as string[],
  assigned_subjects: ['मराठी'] as string[],
  mobile: '',
  email: '',
  joining_date: '',
  bio: '',
  show_on_home: true,
  principal_id: '',
};

export function AcademicsContentModule({
  initialSection,
  role,
  currentUserId,
  assignedClasses = [],
  onOpenTeacherTimetable,
}: {
  initialSection: 'teachers' | 'users' | 'homework' | 'materials' | 'library' | 'mcq';
  role: UserRole;
  currentUserId?: number;
  assignedClasses?: string[];
  onOpenTeacherTimetable?: (teacherId: number) => void;
}) {
  const [section, setSection] = useState(initialSection);
  useEffect(() => setSection(initialSection), [initialSection]);

  const isAdmin = role === 'super_admin' || role === 'principal';
  const isTeacher = role === 'teacher';
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const availableClasses = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Teachers state
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [principals, setPrincipals] = useState<PrincipalOption[]>([]);
  const [editingTeacherId, setEditingTeacherId] = useState<number | null>(null);
  const [tForm, setTForm] = useState(EMPTY_T_FORM);
  const [printTeachers, setPrintTeachers] = useState(false);

  // User accounts state
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [uForm, setUForm] = useState({
    username: '',
    password: '',
    role: 'teacher' as UserRole,
    full_name: '',
    ref_id: '',
  });
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [uEditForm, setUEditForm] = useState({
    full_name: '',
    password: '',
    ref_id: '',
  });
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);

  // Homework state
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [hwForm, setHwForm] = useState({
    class_name: 'इयत्ता ५ वी',
    division: 'सर्व',
    subject: 'मराठी',
    title: '',
    description: '',
    due_date: new Date().toISOString().slice(0, 10),
  });

  // Study Materials state
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [matForm, setMatForm] = useState({
    title: '',
    class_name: 'इयत्ता ५ वी',
    subject: 'मराठी',
    chapter: '',
    material_type: 'notes',
    url_or_file: '',
    description: '',
  });

  // Library state
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [bookForm, setBookForm] = useState({
    title: '',
    author: '',
    subject: 'मराठी',
    class_name: 'सर्व',
    category: 'पाठ्यपुस्तक',
    file_url: '',
  });

  // MCQ state
  const [quizzes, setQuizzes] = useState<McqQuiz[]>([]);
  const [selectedQuizId, setSelectedQuizId] = useState<number | null>(null);
  const [quizForm, setQuizForm] = useState({
    title: '',
    class_name: 'इयत्ता ५ वी',
    subject: 'मराठी',
    duration_minutes: 15,
  });
  const [qForm, setQForm] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A',
    explanation: '',
  });

  useEffect(() => {
    if (!isTeacher) return;
    const defaultCls = assignedClasses[0] || '';
    setHwForm((p) => ({
      ...p,
      class_name: assignedClasses.includes(p.class_name) ? p.class_name : defaultCls,
    }));
    setMatForm((p) => ({
      ...p,
      class_name: assignedClasses.includes(p.class_name) ? p.class_name : defaultCls,
    }));
    setBookForm((p) => ({
      ...p,
      class_name: assignedClasses.includes(p.class_name) ? p.class_name : defaultCls,
    }));
    setQuizForm((p) => ({
      ...p,
      class_name: assignedClasses.includes(p.class_name) ? p.class_name : defaultCls,
    }));
  }, [isTeacher, assignedClasses]);

  const loadData = useCallback(async () => {
    setError('');
    if (section === 'teachers') {
      setTeachers(await apiFetch<Teacher[]>('/api/teachers'));
      if (role === 'super_admin') {
        apiFetch<PrincipalOption[]>('/api/principals').then(setPrincipals).catch(() => {});
      }
    } else if (section === 'users' && isAdmin) {
      const [uRes, tRes, sRes] = await Promise.all([
        apiFetch<UserAccount[]>('/api/users'),
        apiFetch<Teacher[]>('/api/teachers'),
        apiFetch<{ students: Student[] }>('/api/students?limit=500'),
      ]);
      setUsers(uRes);
      setTeachers(tRes);
      setStudents(sRes.students);
    } else if (section === 'homework') {
      setHomeworkList(await apiFetch<Homework[]>('/api/homework'));
    } else if (section === 'materials') {
      setMaterials(await apiFetch<StudyMaterial[]>('/api/public/materials'));
    } else if (section === 'library') {
      setBooks(await apiFetch<LibraryBook[]>('/api/public/library'));
    } else if (section === 'mcq') {
      const qz = await apiFetch<McqQuiz[]>('/api/mcq/quizzes');
      setQuizzes(qz);
      if (!selectedQuizId && qz.length > 0) setSelectedQuizId(qz[0].id);
    }
  }, [section, isAdmin, role, selectedQuizId]);

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  async function uploadHelper(file: File, onUrl: (url: string) => void) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiFetch<{ url: string }>('/api/upload', { method: 'POST', body: fd });
    onUrl(res.url);
  }

  async function handleSaveTeacher(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const payload = {
        ...tForm,
        principal_id: tForm.principal_id ? Number(tForm.principal_id) : null,
      };
      if (editingTeacherId) {
        await apiFetch(`/api/teachers/${editingTeacherId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMsg('शिक्षकाची माहिती, वर्ग व फोटो यशस्वीरित्या अद्ययावत केले.');
      } else {
        await apiFetch('/api/teachers', { method: 'POST', body: JSON.stringify(payload) });
        setMsg('नवीन शिक्षक नोंद यशस्वी.');
      }
      setEditingTeacherId(null);
      setTForm(EMPTY_T_FORM);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटी आली.');
    }
  }

  function startEditTeacher(t: Teacher) {
    let classes: string[] = [];
    let subjects: string[] = [];
    try {
      classes = JSON.parse(t.assigned_classes);
    } catch {}
    try {
      subjects = JSON.parse(t.assigned_subjects);
    } catch {}
    setEditingTeacherId(t.id);
    setTForm({
      emp_code: t.emp_code,
      full_name: t.full_name,
      photo_url: t.photo_url || '',
      qualification: t.qualification || '',
      designation: t.designation || 'सहशिक्षक',
      assigned_classes: Array.isArray(classes) ? classes : [],
      assigned_subjects: Array.isArray(subjects) ? subjects : [],
      mobile: t.mobile || '',
      email: t.email || '',
      joining_date: t.joining_date || '',
      bio: t.bio || '',
      show_on_home: t.show_on_home !== 0,
      principal_id: t.principal_id != null ? String(t.principal_id) : '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleTeachersExcel(file: File) {
    const raw = await parseExcelFile(file);
    const res = await apiFetch<{ inserted: number; skipped: number }>('/api/teachers/bulk', {
      method: 'POST',
      body: JSON.stringify({ rows: raw }),
    });
    setMsg(`शिक्षक आयात पूर्ण: नवीन ${res.inserted}, वगळलेले ${res.skipped}`);
    loadData();
  }

  async function handleAddUser(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await apiFetch('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          ...uForm,
          ref_id: uForm.ref_id ? Number(uForm.ref_id) : null,
        }),
      });
      setMsg('नवीन वापरकर्ता लॉगिन तयार केले.');
      setUForm({ username: '', password: '', role: 'teacher', full_name: '', ref_id: '' });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'खाते तयार करता आले नाही.');
    }
  }

  async function handleUpdateUser(e: FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    setMsg('');
    try {
      const payload: Record<string, unknown> = {
        full_name: uEditForm.full_name,
        ref_id: uEditForm.ref_id ? Number(uEditForm.ref_id) : null,
      };
      if (uEditForm.password.trim()) {
        if (uEditForm.password.trim().length < 6) {
          setError('नवीन पासवर्ड किमान ६ अक्षरांचा असावा.');
          return;
        }
        payload.password = uEditForm.password.trim();
      }
      await apiFetch(`/api/users/${editingUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setMsg(`"${editingUser.username}" वापरकर्त्याची माहिती अद्ययावत केली.`);
      setEditingUser(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'माहिती अद्ययावत करता आली नाही.');
    }
  }

  async function handleDeleteUserPermanently(id: number) {
    setError('');
    setMsg('');
    try {
      await apiFetch(`/api/users/${id}`, { method: 'DELETE' });
      setConfirmDeleteUserId(null);
      setMsg('वापरकर्ता खाते कायमस्वरूपी हटवले गेले.');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'वापरकर्ता हटवता आला नाही.');
    }
  }

  async function handleAddHomework(e: FormEvent) {
    e.preventDefault();
    await apiFetch('/api/homework', { method: 'POST', body: JSON.stringify(hwForm) });
    setMsg('गृहपाठ यशस्वीरित्या पाठवला.');
    setHwForm({ ...hwForm, title: '', description: '' });
    loadData();
  }

  async function handleAddMaterial(e: FormEvent) {
    e.preventDefault();
    await apiFetch('/api/materials', { method: 'POST', body: JSON.stringify(matForm) });
    setMsg('अभ्यास साहित्य जोडले गेले.');
    setMatForm({ ...matForm, title: '', chapter: '', url_or_file: '', description: '' });
    loadData();
  }

  async function handleAddBook(e: FormEvent) {
    e.preventDefault();
    await apiFetch('/api/library', { method: 'POST', body: JSON.stringify(bookForm) });
    setMsg('पुस्तक डिजिटल ग्रंथालयात जोडले गेले.');
    setBookForm({ ...bookForm, title: '', author: '', file_url: '' });
    loadData();
  }

  async function handleCreateQuiz(e: FormEvent) {
    e.preventDefault();
    const created = await apiFetch<McqQuiz>('/api/mcq/quizzes', { method: 'POST', body: JSON.stringify(quizForm) });
    setQuizForm({ ...quizForm, title: '' });
    setSelectedQuizId(created.id);
    loadData();
  }

  async function handleAddQuestion(e: FormEvent) {
    e.preventDefault();
    if (!selectedQuizId) return;
    await apiFetch(`/api/mcq/quizzes/${selectedQuizId}/questions`, {
      method: 'POST',
      body: JSON.stringify(qForm),
    });
    setMsg('MCQ प्रश्न जोडला गेला.');
    setQForm({ question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A', explanation: '' });
    loadData();
  }

  async function handleMcqExcel(file: File) {
    if (!selectedQuizId) return;
    const raw = await parseExcelFile(file);
    const res = await apiFetch<{ added: number }>(`/api/mcq/quizzes/${selectedQuizId}/questions`, {
      method: 'POST',
      body: JSON.stringify({ questions: raw }),
    });
    setMsg(`Excel मधून ${res.added} MCQ प्रश्न आयात केले.`);
    loadData();
  }

  if (printTeachers) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 प्रिंट करा
          </button>
          <button type="button" onClick={() => setPrintTeachers(false)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell title="शाळेतील शिक्षक यादी अहवाल" subtitle={`एकूण शिक्षक: ${teachers.length}`}>
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">कोड</th>
                <th className="p-2 text-left">शिक्षकाचे पूर्ण नाव</th>
                <th className="p-2 text-left">पदनाम</th>
                <th className="p-2 text-left">पात्रता</th>
                <th className="p-2 text-left">मोबाईल</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td className="p-2 font-mono-num">{t.emp_code}</td>
                  <td className="p-2 font-semibold">{t.full_name}</td>
                  <td className="p-2">{t.designation}</td>
                  <td className="p-2">{t.qualification}</td>
                  <td className="p-2 font-mono-num">{t.mobile}</td>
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
      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">{error}</div>}

      {/* TEACHERS SECTION */}
      {section === 'teachers' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">शिक्षक व्यवस्थापन</h2>
            <div className="flex flex-wrap gap-2">
              {isAdmin && (
                <label className="px-3 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4" /> Excel शिक्षक आयात
                  <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleTeachersExcel(e.target.files[0])} />
                </label>
              )}
              <button
                type="button"
                onClick={() =>
                  exportToExcel(
                    teachers.map((t) => ({
                      emp_code: t.emp_code,
                      full_name: t.full_name,
                      designation: t.designation,
                      qualification: t.qualification,
                      mobile: t.mobile,
                      email: t.email,
                    })),
                    'shikshak_yadi.xlsx'
                  )
                }
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-green-700" /> Excel निर्यात
              </button>
              <button type="button" onClick={() => setPrintTeachers(true)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Printer className="w-4 h-4" /> PDF / प्रिंट
              </button>
            </div>
          </div>

          {isAdmin && (
            <form onSubmit={handleSaveTeacher} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold">
                  {editingTeacherId ? 'शिक्षक माहिती व फोटो संपादन' : 'नवीन शिक्षक नोंदणी'}
                </h3>
                {editingTeacherId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTeacherId(null);
                      setTForm(EMPTY_T_FORM);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> संपादन रद्द करा
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <input required placeholder="शिक्षक कोड (उदा. T-105)" value={tForm.emp_code} onChange={(e) => setTForm({ ...tForm, emp_code: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input required placeholder="शिक्षकाचे पूर्ण नाव" value={tForm.full_name} onChange={(e) => setTForm({ ...tForm, full_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input placeholder="पदनाम (सहशिक्षक / मुख्याध्यापक)" value={tForm.designation} onChange={(e) => setTForm({ ...tForm, designation: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input placeholder="शैक्षणिक पात्रता" value={tForm.qualification} onChange={(e) => setTForm({ ...tForm, qualification: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input placeholder="मोबाईल क्रमांक" value={tForm.mobile} onChange={(e) => setTForm({ ...tForm, mobile: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input placeholder="ईमेल" value={tForm.email} onChange={(e) => setTForm({ ...tForm, email: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>

              <div className="grid sm:grid-cols-3 gap-3 items-center">
                <input type="date" title="रुजू दिनांक" value={tForm.joining_date} onChange={(e) => setTForm({ ...tForm, joining_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input placeholder="थोडक्यात परिचय / विशेष जबाबदारी" value={tForm.bio} onChange={(e) => setTForm({ ...tForm, bio: e.target.value })} className={`w-full min-w-0 ${role === 'super_admin' ? '' : 'sm:col-span-2 '}px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950`} />
                {role === 'super_admin' && (
                  <select
                    value={tForm.principal_id}
                    onChange={(e) => setTForm({ ...tForm, principal_id: e.target.value })}
                    className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">अखत्यारीतील मुख्याध्यापक (सर्व/सामान्य)</option>
                    {principals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.username})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Photo upload & preview */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="w-14 h-14 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                  {tForm.photo_url ? (
                    <img src={tForm.photo_url} alt="शिक्षक फोटो" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-lg font-bold text-slate-400">{tForm.full_name ? tForm.full_name.charAt(0) : 'श'}</span>
                  )}
                </div>
                <div className="w-full sm:flex-1 sm:min-w-[200px] min-w-0 space-y-1.5">
                  <label className="block text-xs font-semibold">शिक्षकाचा फोटो अपलोड करा (JPG/PNG/WEBP)</label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadHelper(f, (url) => setTForm((p) => ({ ...p, photo_url: url }))).catch(() =>
                            setError('फोटो अपलोड होऊ शकला नाही.')
                          );
                        }
                      }}
                      className="w-full sm:w-auto text-xs"
                    />
                    {tForm.photo_url && (
                      <button
                        type="button"
                        onClick={() => setTForm((p) => ({ ...p, photo_url: '' }))}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        फोटो काढा
                      </button>
                    )}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tForm.show_on_home}
                    onChange={(e) => setTForm({ ...tForm, show_on_home: e.target.checked })}
                  />
                  मुख्यपृष्ठावर दाखवा
                </label>
              </div>

              {/* Assigned Classes & Subjects for Class Teacher RBAC */}
              <div className="grid sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <p className="text-xs font-semibold mb-1.5">नियुक्त वर्ग (वर्गशिक्षक अधिकार इयत्ता):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SCHOOL_CLASSES.map((c) => {
                      const active = tForm.assigned_classes.includes(c);
                      return (
                        <label
                          key={c}
                          className={`px-2 py-1 rounded text-xs border cursor-pointer ${
                            active
                              ? 'bg-blue-800 text-white border-blue-800'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={active}
                            onChange={(e) =>
                              setTForm((p) => ({
                                ...p,
                                assigned_classes: e.target.checked
                                  ? [...p.assigned_classes, c]
                                  : p.assigned_classes.filter((x) => x !== c),
                              }))
                            }
                          />
                          {c}
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold mb-1.5">शिकवले जाणारे विषय:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {SCHOOL_SUBJECTS.map((sub) => {
                      const active = tForm.assigned_subjects.includes(sub);
                      return (
                        <label
                          key={sub}
                          className={`px-2 py-1 rounded text-xs border cursor-pointer ${
                            active
                              ? 'bg-orange-600 text-white border-orange-600'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={active}
                            onChange={(e) =>
                              setTForm((p) => ({
                                ...p,
                                assigned_subjects: e.target.checked
                                  ? [...p.assigned_subjects, sub]
                                  : p.assigned_subjects.filter((x) => x !== sub),
                              }))
                            }
                          />
                          {sub}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold cursor-pointer">
                  {editingTeacherId ? 'बदल जतन करा' : 'शिक्षक जोडा'}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="p-3">फोटो</th>
                  <th className="p-3">कोड</th>
                  <th className="p-3">नाव</th>
                  <th className="p-3">पदनाम / पात्रता</th>
                  <th className="p-3">नियुक्त वर्ग</th>
                  <th className="p-3">मोबाईल</th>
                  {isAdmin && <th className="p-3 text-right">कृती</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {teachers.map((t) => {
                  let clsList: string[] = [];
                  let subList: string[] = [];
                  try {
                    clsList = JSON.parse(t.assigned_classes);
                  } catch {}
                  try {
                    subList = JSON.parse(t.assigned_subjects);
                  } catch {}
                  return (
                    <tr key={t.id}>
                      <td className="p-3">
                        <div className="w-9 h-9 rounded-lg overflow-hidden bg-blue-900 text-white font-bold flex items-center justify-center text-xs">
                          {t.photo_url ? (
                            <img src={t.photo_url} alt={t.full_name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            t.full_name.charAt(0)
                          )}
                        </div>
                      </td>
                      <td className="p-3 font-mono-num text-xs">{t.emp_code}</td>
                      <td className="p-3 font-semibold">{t.full_name}</td>
                      <td className="p-3 text-xs">{t.designation} · {t.qualification}</td>
                      <td className="p-3 text-xs">
                        <span className="font-semibold text-blue-800 dark:text-blue-300">{clsList.join(', ') || 'वर्ग नाही'}</span>
                        {subList.length > 0 && <span className="block text-[11px] text-slate-500">{subList.join(', ')}</span>}
                      </td>
                      <td className="p-3 font-mono-num text-xs">{t.mobile}</td>
                      {isAdmin && (
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {onOpenTeacherTimetable && (
                              <button
                                type="button"
                                onClick={() => onOpenTeacherTimetable(t.id)}
                                title="वेळापत्रक अपडेट करा"
                                className="px-2 py-1 text-xs font-semibold text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-slate-800 rounded inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CalendarDays className="w-3.5 h-3.5" /> वेळापत्रक
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditTeacher(t)}
                              title="माहिती व फोटो संपादन"
                              className="p-1.5 text-blue-700 hover:bg-blue-50 dark:hover:bg-slate-800 rounded cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`"${t.full_name}" यांची नोंद कायमस्वरूपी काढायची का?`)) return;
                                await apiFetch(`/api/teachers/${t.id}`, { method: 'DELETE' });
                                loadData();
                              }}
                              title="हटवा"
                              className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 rounded cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USER ACCOUNTS SECTION */}
      {section === 'users' && isAdmin && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">वापरकर्ता लॉगिन व अधिकार व्यवस्थापन (RBAC)</h2>
          <form onSubmit={handleAddUser} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2"><KeyRound className="w-4 h-4 text-orange-600" /> नवीन लॉगिन खाते जोडा (Add User)</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <select value={uForm.role} onChange={(e) => setUForm({ ...uForm, role: e.target.value as UserRole, ref_id: '' })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="principal">मुख्याध्यापक (Principal)</option>
                <option value="teacher">शिक्षक (Teacher)</option>
                <option value="parent">पालक (Parent)</option>
                <option value="student">विद्यार्थी (Student)</option>
                {role === 'super_admin' && <option value="super_admin">मुख्य प्रशासक (Super Admin)</option>}
              </select>
              <input required placeholder="युजरनेम (लॉगिन ID)" value={uForm.username} onChange={(e) => setUForm({ ...uForm, username: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input required type="password" minLength={6} placeholder="पासवर्ड (किमान ६ अक्षरे)" value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input required placeholder="पूर्ण नाव" value={uForm.full_name} onChange={(e) => setUForm({ ...uForm, full_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              {uForm.role === 'teacher' && (
                <select value={uForm.ref_id} onChange={(e) => setUForm({ ...uForm, ref_id: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="">संबंधित शिक्षक जोडा (ऐच्छिक)</option>
                  {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name} ({t.emp_code})</option>)}
                </select>
              )}
              {(uForm.role === 'parent' || uForm.role === 'student') && (
                <select required value={uForm.ref_id} onChange={(e) => setUForm({ ...uForm, ref_id: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="">संबंधित विद्यार्थी निवडा *</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.gr_no} · {s.class_name})</option>)}
                </select>
              )}
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">खाते तयार करा</button>
          </form>

          {editingUser && (
            <form onSubmit={handleUpdateUser} className="bg-blue-50/70 dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">वापरकर्ता संपादन: {editingUser.username} ({ROLE_LABELS[editingUser.role]?.mr})</h3>
                <button type="button" onClick={() => setEditingUser(null)} className="text-xs text-slate-500 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="पूर्ण नाव"
                  value={uEditForm.full_name}
                  onChange={(e) => setUEditForm({ ...uEditForm, full_name: e.target.value })}
                  className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="password"
                  placeholder="नवीन पासवर्ड (रिकामे ठेवल्यास बदलणार नाही)"
                  value={uEditForm.password}
                  onChange={(e) => setUEditForm({ ...uEditForm, password: e.target.value })}
                  className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                {editingUser.role === 'teacher' && (
                  <select
                    value={uEditForm.ref_id}
                    onChange={(e) => setUEditForm({ ...uEditForm, ref_id: e.target.value })}
                    className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">शिक्षक जोडा (ऐच्छिक)</option>
                    {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name} ({t.emp_code})</option>)}
                  </select>
                )}
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                माहिती जतन करा
              </button>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="p-3">युजरनेम</th>
                  <th className="p-3">नाव</th>
                  <th className="p-3">भूमिका</th>
                  <th className="p-3">स्थिती</th>
                  <th className="p-3 text-right">कृती</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => {
                  const linkedTeacher = u.role === 'teacher' && u.ref_id ? teachers.find((t) => t.id === u.ref_id) : null;
                  return (
                    <tr key={u.id}>
                      <td className="p-3 font-mono-num text-xs font-semibold">{u.username}</td>
                      <td className="p-3">
                        <span className="font-medium">{u.full_name}</span>
                        {linkedTeacher && (
                          <span className="block text-[11px] text-slate-500">शिक्षक: {linkedTeacher.full_name}</span>
                        )}
                      </td>
                      <td className="p-3 text-xs font-medium">{ROLE_LABELS[u.role]?.mr || u.role}</td>
                      <td className="p-3 text-xs">{u.active ? 'सक्रिय' : 'बंद'}</td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUser(u);
                              setUEditForm({
                                full_name: u.full_name,
                                password: '',
                                ref_id: u.ref_id ? String(u.ref_id) : '',
                              });
                            }}
                            className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            संपादन / पासवर्ड
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: !u.active }) });
                              loadData();
                            }}
                            className="text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
                          >
                            {u.active ? 'बंद करा' : 'सक्रिय करा'}
                          </button>
                          {role === 'super_admin' && u.id !== currentUserId && (
                            confirmDeleteUserId === u.id ? (
                              <span className="inline-flex items-center gap-1.5 bg-red-50 dark:bg-red-950/40 px-2 py-1 rounded">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUserPermanently(u.id)}
                                  className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                                >
                                  हो, कायमचे हटवा
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="text-xs text-slate-500 cursor-pointer"
                                >
                                  रद्द
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                title="कायमस्वरूपी हटवा"
                                className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 rounded cursor-pointer inline-flex items-center gap-1 text-xs font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> कायमचे हटवा
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* HOMEWORK SECTION */}
      {section === 'homework' && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">{isTeacher ? 'माझ्या वर्गाचा गृहपाठ (Homework)' : 'गृहपाठ (Homework) व्यवस्थापन'}</h2>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <form onSubmit={handleAddHomework} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="grid sm:grid-cols-4 gap-3">
              <select value={hwForm.class_name} onChange={(e) => setHwForm({ ...hwForm, class_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
                {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={hwForm.division} onChange={(e) => setHwForm({ ...hwForm, division: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="सर्व">सर्व तुकडी</option>
                {SCHOOL_DIVISIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={hwForm.subject} onChange={(e) => setHwForm({ ...hwForm, subject: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="date" value={hwForm.due_date} onChange={(e) => setHwForm({ ...hwForm, due_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <input required placeholder="गृहपाठाचे शीर्षक" value={hwForm.title} onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <textarea rows={2} placeholder="सविस्तर सूचना / स्वाध्याय प्रश्न" value={hwForm.description} onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" disabled={teacherHasNoClasses} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50">गृहपाठ द्या</button>
          </form>

          <div className="grid md:grid-cols-2 gap-4">
            {homeworkList.map((h) => (
              <div key={h.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-start gap-3">
                <div>
                  <p className="text-xs text-orange-600 font-semibold">{h.class_name} ({h.division}) · {h.subject} · अंतिम दिनांक: {formatDateDDMMYYYY(h.due_date)}</p>
                  <h4 className="font-bold text-sm mt-1">{h.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{h.description}</p>
                </div>
                <button type="button" onClick={async () => { await apiFetch(`/api/homework/${h.id}`, { method: 'DELETE' }); loadData(); }} className="p-1.5 text-red-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STUDY MATERIALS SECTION */}
      {section === 'materials' && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">डिजिटल अभ्यास साहित्य अपलोड</h2>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <form onSubmit={handleAddMaterial} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="साहित्याचे शीर्षक" value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select value={matForm.class_name} onChange={(e) => setMatForm({ ...matForm, class_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
                {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={matForm.subject} onChange={(e) => setMatForm({ ...matForm, subject: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {SCHOOL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={matForm.material_type} onChange={(e) => setMatForm({ ...matForm, material_type: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {Object.entries(MATERIAL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input placeholder="धडा / घटक" value={matForm.chapter} onChange={(e) => setMatForm({ ...matForm, chapter: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input placeholder="URL लिंक किंवा PDF अपलोड करा" value={matForm.url_or_file} onChange={(e) => setMatForm({ ...matForm, url_or_file: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && uploadHelper(e.target.files[0], (url) => setMatForm((p) => ({ ...p, url_or_file: url })))} className="w-full sm:w-auto text-xs" />
              <button type="submit" disabled={teacherHasNoClasses} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50">साहित्य जोडा</button>
            </div>
          </form>

          <div className="grid sm:grid-cols-2 gap-4">
            {materials.map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-start gap-3">
                <div>
                  <p className="text-xs text-slate-500">{m.class_name} · {m.subject} · {MATERIAL_TYPES[m.material_type]}</p>
                  <h4 className="font-bold text-sm mt-1">{m.title}</h4>
                  {m.url_or_file && <a href={m.url_or_file} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-700 hover:underline">लिंक पहा</a>}
                </div>
                <button type="button" onClick={async () => { await apiFetch(`/api/materials/${m.id}`, { method: 'DELETE' }); loadData(); }} className="p-1.5 text-red-600 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIBRARY SECTION */}
      {section === 'library' && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">डिजिटल ग्रंथालय व्यवस्थापन</h2>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <form onSubmit={handleAddBook} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="पुस्तकाचे नाव" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input placeholder="लेखकाचे नाव" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input placeholder="विषय" value={bookForm.subject} onChange={(e) => setBookForm({ ...bookForm, subject: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select value={bookForm.class_name} onChange={(e) => setBookForm({ ...bookForm, class_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {!isTeacher && <option value="सर्व">सर्व इयत्ता</option>}
                {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
                {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input placeholder="वर्गीकरण (उदा. पाठ्यपुस्तक / कथा)" value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input placeholder="PDF लिंक किंवा अपलोड" value={bookForm.file_url} onChange={(e) => setBookForm({ ...bookForm, file_url: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf" onChange={(e) => e.target.files?.[0] && uploadHelper(e.target.files[0], (url) => setBookForm((p) => ({ ...p, file_url: url })))} className="w-full sm:w-auto text-xs" />
              <button type="submit" disabled={teacherHasNoClasses} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                <BookOpen className="w-4 h-4" /> पुस्तक जोडा
              </button>
            </div>
          </form>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((b) => (
              <div key={b.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex justify-between items-start gap-2">
                <div>
                  <h4 className="font-bold text-sm">{b.title}</h4>
                  <p className="text-xs text-slate-500">{b.author} · {b.class_name} · {b.category}</p>
                </div>
                {isAdmin && (
                  <button type="button" onClick={async () => { await apiFetch(`/api/library/${b.id}`, { method: 'DELETE' }); loadData(); }} className="p-1 text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ONLINE MCQ BUILDER */}
      {section === 'mcq' && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">ऑनलाइन MCQ परीक्षा व्यवस्थापन</h2>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <form onSubmit={handleCreateQuiz} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 grid sm:grid-cols-4 gap-3 items-end">
            <input required placeholder="चाचणीचे नाव" value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <select value={quizForm.class_name} onChange={(e) => setQuizForm({ ...quizForm, class_name: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
              {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" min={5} placeholder="वेळ (मिनिटे)" value={quizForm.duration_minutes} onChange={(e) => setQuizForm({ ...quizForm, duration_minutes: Number(e.target.value) })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <button type="submit" disabled={teacherHasNoClasses} className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50">
              <Plus className="w-4 h-4" /> नवीन चाचणी
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <select value={selectedQuizId || ''} onChange={(e) => setSelectedQuizId(Number(e.target.value))} className="w-full sm:w-auto max-w-full px-3 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>{q.title} ({q.question_count || 0} प्रश्न · {q.attempt_count || 0} प्रतिसाद)</option>
                ))}
              </select>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={downloadMcqTemplate} className="px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> Excel नमुना
                </button>
                <label className="px-3 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Excel प्रश्न आयात
                  <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleMcqExcel(e.target.files[0])} />
                </label>
              </div>
            </div>

            {selectedQuizId && (
              <form onSubmit={handleAddQuestion} className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <input required placeholder="प्रश्न मजकूर" value={qForm.question_text} onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input required placeholder="पर्याय A" value={qForm.option_a} onChange={(e) => setQForm({ ...qForm, option_a: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <input required placeholder="पर्याय B" value={qForm.option_b} onChange={(e) => setQForm({ ...qForm, option_b: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <input required placeholder="पर्याय C" value={qForm.option_c} onChange={(e) => setQForm({ ...qForm, option_c: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <input required placeholder="पर्याय D" value={qForm.option_d} onChange={(e) => setQForm({ ...qForm, option_d: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <select value={qForm.correct_option} onChange={(e) => setQForm({ ...qForm, correct_option: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="A">योग्य उत्तर: A</option>
                    <option value="B">योग्य उत्तर: B</option>
                    <option value="C">योग्य उत्तर: C</option>
                    <option value="D">योग्य उत्तर: D</option>
                  </select>
                  <input placeholder="उत्तराचे स्पष्टीकरण" value={qForm.explanation} onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })} className="w-full min-w-0 sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">प्रश्न जोडा</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
