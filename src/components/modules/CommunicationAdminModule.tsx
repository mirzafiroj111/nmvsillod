import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Cake,
  CheckCircle,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Globe,
  Home,
  MessageSquare,
  Plus,
  Printer,
  ScrollText,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  GALLERY_CATEGORIES,
  SCHOOL_CLASSES,
  type Admission,
  type GalleryItem,
  type Notice,
  type Student,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY, getTodayISTParts } from '../../utils/date';
import { getGoogleDriveDirectUrl } from '../../utils/drive';
import { buildWhatsAppUrl, formatWhatsAppDisplay, normalizeWhatsAppNumber } from '../../utils/whatsapp';
import {
  GREETING_BANNER_THEMES,
  parseGreetingBanners,
  type GreetingBanner,
  type GreetingBannerTheme,
} from '../public/views/BirthdaysView';
import { parseGovOrders, type GovernmentOrder } from '../public/views/GovtOrdersView';
import { parseUsefulWebsites, toSafeHttpUrl, type UsefulWebsite } from '../public/views/WebsitesView';
import { PrintReportShell } from '../PrintReportShell';

interface SansthaMember {
  id: string;
  name: string;
  designation: string;
  photo_url: string;
}

function parseCommittee(raw?: string): SansthaMember[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface AuditRow {
  id: number;
  username: string;
  role: string;
  action: string;
  entity: string;
  details: string;
  created_at: string;
}

export function CommunicationAdminModule({
  initialSection,
  role,
  assignedClasses = [],
  onSettingsSaved,
}: {
  initialSection: 'notices' | 'whatsapp' | 'gallery' | 'admissions' | 'websites' | 'orders' | 'greetings' | 'settings' | 'backup';
  role: UserRole;
  assignedClasses?: string[];
  onSettingsSaved?: () => void;
}) {
  const [section, setSection] = useState(initialSection);
  useEffect(() => setSection(initialSection), [initialSection]);

  const isAdmin = role === 'super_admin' || role === 'principal';
  const isSuperAdmin = role === 'super_admin';
  const isTeacher = role === 'teacher';
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const availableClasses = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [dbStatus, setDbStatus] = useState<{ isPostgres: boolean; databaseUrlConfigured: boolean; supabaseStorageConfigured: boolean } | null>(null);

  useEffect(() => {
    if (section === 'backup' && isSuperAdmin) {
      apiFetch<{ isPostgres: boolean; databaseUrlConfigured: boolean; supabaseStorageConfigured: boolean }>('/api/db/status')
        .then(setDbStatus)
        .catch(() => {});
    }
  }, [section, isSuperAdmin]);

  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Notices
  const [notices, setNotices] = useState<Notice[]>([]);
  const [nForm, setNForm] = useState({
    title: '',
    notice_date: new Date().toISOString().slice(0, 10),
    expiry_date: '',
    content: '',
    target_class: isTeacher ? assignedClasses[0] || '' : 'सर्व',
    target_audience: isTeacher ? 'parents' : 'all',
    is_important: false,
    attachment_url: '',
  });
  const [printNotice, setPrintNotice] = useState<Notice | null>(null);

  // WhatsApp Generator
  const [waStudents, setWaStudents] = useState<Student[]>([]);
  const [waTemplate, setWaTemplate] = useState('absent');
  const [waStudent, setWaStudent] = useState('');
  const [waClass, setWaClass] = useState(isTeacher ? assignedClasses[0] || '' : 'इयत्ता ५ वी');
  const [waDate, setWaDate] = useState(new Date().toISOString().slice(0, 10));
  const [waCustomNote, setWaCustomNote] = useState('');
  const [waPhone, setWaPhone] = useState('');

  useEffect(() => {
    if (!isTeacher) return;
    const defCls = assignedClasses[0] || '';
    setNForm((p) => ({
      ...p,
      target_class: assignedClasses.includes(p.target_class) ? p.target_class : defCls,
      target_audience: p.target_audience === 'students' ? 'students' : 'parents',
    }));
    setWaClass((prev) => (assignedClasses.includes(prev) ? prev : defCls));
  }, [isTeacher, assignedClasses]);

  // Gallery
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [gForm, setGForm] = useState({
    title: '',
    category: GALLERY_CATEGORIES[0],
    media_type: 'photo',
    media_url: '',
    event_date: new Date().toISOString().slice(0, 10),
    description: '',
  });

  // Admissions
  const [admissions, setAdmissions] = useState<Admission[]>([]);

  // Settings
  const [settings, setSettings] = useState<Record<string, string>>({});

  // Useful Websites quick form
  const [wForm, setWForm] = useState({
    title: '',
    url: '',
    category: 'शासन व शिक्षण',
    description: '',
  });
  const [savingWebsites, setSavingWebsites] = useState(false);

  // Government Orders quick form
  const [grForm, setGrForm] = useState({
    title: '',
    department: 'शालेय शिक्षण व क्रीडा विभाग',
    order_date: getTodayISTParts().iso,
    url: '',
    description: '',
  });
  const [savingOrders, setSavingOrders] = useState(false);

  // Greeting Banners & Today's Birthdays
  const [bForm, setBForm] = useState<{
    person_name: string;
    designation: string;
    occasion: string;
    message: string;
    photo_url: string;
    banner_date: string;
    theme: GreetingBannerTheme;
    show_on_home: boolean;
    is_active: boolean;
  }>({
    person_name: '',
    designation: '',
    occasion: 'वाढदिवसाच्या हार्दिक शुभेच्छा',
    message: '',
    photo_url: '',
    banner_date: getTodayISTParts().iso,
    theme: 'saffron',
    show_on_home: true,
    is_active: true,
  });
  const [savingBanners, setSavingBanners] = useState(false);
  const [todayBirthdays, setTodayBirthdays] = useState<{
    today: string;
    students: Array<{ id: number; full_name: string; class_name: string; division: string; photo_url: string; dob: string }>;
  }>({ today: getTodayISTParts().formatted, students: [] });

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);

  const loadData = useCallback(async () => {
    setError('');
    if (section === 'notices') {
      setNotices(await apiFetch<Notice[]>('/api/notices'));
    } else if (section === 'whatsapp') {
      apiFetch<{ students: Student[] }>('/api/students?limit=300')
        .then((res) => setWaStudents(res.students))
        .catch(() => {});
    } else if (section === 'gallery') {
      setGallery(await apiFetch<GalleryItem[]>('/api/gallery'));
    } else if (section === 'admissions' && isAdmin) {
      setAdmissions(await apiFetch<Admission[]>('/api/admissions'));
    } else if ((section === 'settings' || section === 'websites' || section === 'orders' || section === 'greetings') && isSuperAdmin) {
      const home = await apiFetch<{ settings: Record<string, string> }>('/api/public/home');
      setSettings(home.settings);
      if (section === 'greetings') {
        apiFetch<{
          today: string;
          students: Array<{ id: number; full_name: string; class_name: string; division: string; photo_url: string; dob: string }>;
        }>('/api/public/birthdays')
          .then(setTodayBirthdays)
          .catch(() => {});
      }
    } else if (section === 'backup' && isSuperAdmin) {
      setAuditLogs(await apiFetch<AuditRow[]>('/api/audit-logs'));
    }
  }, [section, isAdmin, isSuperAdmin]);

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  async function uploadFile(file: File, onDone: (url: string) => void) {
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch<{ url: string }>('/api/upload', { method: 'POST', body: fd });
      onDone(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'फाईल अपलोड करताना त्रुटी आली.');
    }
  }

  async function persistSettingPatch(patch: Record<string, string>, successMessage: string) {
    setError('');
    setMsg('');
    setSettings((p) => ({ ...p, ...patch }));
    try {
      const updated = await apiFetch<Record<string, string>>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setSettings((p) => ({ ...updated, ...p, ...patch }));
      onSettingsSaved?.();
      setMsg(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'बदल जतन करताना त्रुटी आली.');
    }
  }

  function buildWhatsAppMessage(): string {
    const schoolHeader = '*नॅशनल मराठी विद्यालय, सिल्लोड*\n';
    const schoolUrl = window.location.origin;
    const waDateDisplay = formatDateDDMMYYYY(waDate);
    let baseMsg = '';
    switch (waTemplate) {
      case 'absent':
        baseMsg = `${schoolHeader}प्रिय पालक,\nआपला पाल्य *${waStudent || '[विद्यार्थ्याचे नाव]'}* (${waClass}) आज दिनांक ${waDateDisplay} रोजी शाळेत *गैरहजर* आहे. कृपया कारण कळवावे.`;
        break;
      case 'exam':
        baseMsg = `${schoolHeader}📢 *परीक्षा सूचना*\n${waClass} मधील सर्व विद्यार्थ्यांना कळविण्यात येते की, आगामी परीक्षा दिनांक ${waDateDisplay} पासून सुरू होत आहे. ${waCustomNote}`;
        break;
      case 'result':
        baseMsg = `${schoolHeader}📊 *निकाल सूचना*\n${waClass} चा परीक्षा निकाल दिनांक ${waDateDisplay} रोजी जाहीर करण्यात आला आहे. पालक पोर्टलवर जाऊन गुणपत्रक पहावे. ${waCustomNote}`;
        break;
      case 'meeting':
        baseMsg = `${schoolHeader}🤝 *पालक-शिक्षक सभा*\nदिनांक ${waDateDisplay} रोजी सकाळी ११:०० वाजता ${waClass} ची पालक सभा आयोजित केली आहे. सर्व पालकांनी उपस्थित राहावे.`;
        break;
      case 'holiday':
        baseMsg = `${schoolHeader}📅 *सुट्टीची सूचना*\nदिनांक ${waDateDisplay} रोजी शाळेस सुट्टी राहील. ${waCustomNote}`;
        break;
      case 'homework':
        baseMsg = `${schoolHeader}📚 *गृहपाठ सूचना*\n${waClass} साठी आजचा गृहपाठ: ${waCustomNote || '[गृहपाठ तपशील]'}. दिनांक: ${waDateDisplay}.`;
        break;
      case 'event':
        baseMsg = `${schoolHeader}🎉 *शाळेतील कार्यक्रम*\nदिनांक ${waDateDisplay} रोजी शाळेत विशेष कार्यक्रम आयोजित केला आहे. ${waCustomNote}`;
        break;
      default:
        baseMsg = `${schoolHeader}📌 *महत्त्वाची घोषणा*\n${waCustomNote}`;
        break;
    }
    return `${baseMsg}\n\n🌐 शाळेची अधिकृत वेबसाईट व माहितीसाठी भेट द्या:\n${schoolUrl}`;
  }

  async function handleExportBackup() {
    const data = await apiFetch<Record<string, unknown>>('/api/backup/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rmv_sillod_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('संपूर्ण डेटाबेस बॅकअप फाईल डाउनलोड झाली.');
  }

  async function handleRestoreBackup(file: File) {
    setError('');
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await apiFetch<{ message: string }>('/api/backup/restore', {
        method: 'POST',
        body: JSON.stringify(json),
      });
      setMsg(res.message);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'बॅकअप पुनर्संचयित करताना त्रुटी आली.');
    }
  }

  if (printNotice) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 सूचना पत्र प्रिंट करा
          </button>
          <button type="button" onClick={() => setPrintNotice(null)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell title="अधिकृत शाळा सूचना पत्र" subtitle={`दिनांक: ${formatDateDDMMYYYY(printNotice.notice_date)}`}>
          <div className="py-4 space-y-4">
            <h3 className="text-lg font-bold text-center underline">{printNotice.title}</h3>
            <p className="text-xs text-slate-500 text-center">संबंधित वर्ग: {printNotice.target_class}</p>
            <p className="text-sm leading-relaxed whitespace-pre-line">{printNotice.content}</p>
          </div>
        </PrintReportShell>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">{error}</div>}

      {/* NOTICES */}
      {section === 'notices' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold">
              {isTeacher ? 'माझ्या वर्गातील पालक व विद्यार्थी सूचना' : 'सूचना फलक व्यवस्थापन'}
            </h2>
            {isTeacher && assignedClasses.length > 0 && (
              <p className="text-xs text-slate-500">
                फक्त तुमच्या वर्गातील ({assignedClasses.join(', ')}) पालक व विद्यार्थ्यांना सूचना पाठवता येतील.
              </p>
            )}
          </div>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError('');
              setMsg('');
              try {
                await apiFetch('/api/notices', { method: 'POST', body: JSON.stringify(nForm) });
                setMsg('नवीन सूचना प्रसिद्ध केली.');
                setNForm({ ...nForm, title: '', content: '', attachment_url: '' });
                loadData();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'सूचना प्रसिद्ध करताना त्रुटी आली.');
              }
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="सूचनेचे शीर्षक" value={nForm.title} onChange={(e) => setNForm({ ...nForm, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="date" value={nForm.notice_date} onChange={(e) => setNForm({ ...nForm, notice_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="date" placeholder="मुदत दिनांक" value={nForm.expiry_date} onChange={(e) => setNForm({ ...nForm, expiry_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select value={nForm.target_class} onChange={(e) => setNForm({ ...nForm, target_class: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {!isTeacher && <option value="सर्व">सर्व इयत्ता</option>}
                {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
                {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={nForm.target_audience} onChange={(e) => setNForm({ ...nForm, target_audience: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {!isTeacher && <option value="all">सर्वांसाठी</option>}
                <option value="parents">{isTeacher ? 'माझ्या वर्गातील पालक' : 'फक्त पालक'}</option>
                <option value="students">{isTeacher ? 'माझ्या वर्गातील विद्यार्थी' : 'फक्त विद्यार्थी'}</option>
                {!isTeacher && <option value="teachers">फक्त शिक्षक</option>}
              </select>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={nForm.is_important} onChange={(e) => setNForm({ ...nForm, is_important: e.target.checked })} />
                महत्त्वाची सूचना हायलाइट करा
              </label>
            </div>
            <textarea required rows={3} placeholder="सूचनेचा सविस्तर मजकूर" value={nForm.content} onChange={(e) => setNForm({ ...nForm, content: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <div className="flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], (url) => setNForm((p) => ({ ...p, attachment_url: url })))} className="w-full sm:w-auto text-xs" />
              <button type="submit" disabled={teacherHasNoClasses} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50">सूचना प्रसिद्ध करा</button>
            </div>
          </form>

          <div className="space-y-3">
            {notices.map((n) => (
              <div key={n.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap justify-between items-start gap-3">
                <div>
                  <p className="text-xs text-slate-500 font-mono-num">{formatDateDDMMYYYY(n.notice_date)} · {n.target_class} {n.is_important ? '· महत्त्वाची' : ''}</p>
                  <h4 className="font-bold text-sm mt-1">{n.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.content}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const schoolUrl = window.location.origin;
                      const txt = `*नॅशनल मराठी विद्यालय, सिल्लोड*\n📢 *${n.title}*\n${n.content}\n\n🌐 शाळेची अधिकृत वेबसाईट व माहितीसाठी भेट द्या:\n${schoolUrl}`;
                      window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
                    }}
                    className="p-1.5 text-green-700 hover:bg-green-50 rounded cursor-pointer"
                    title="WhatsApp शेअर"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => setPrintNotice(n)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded cursor-pointer" title="प्रिंट">
                    <Printer className="w-4 h-4" />
                  </button>
                  {isAdmin && (
                    <button type="button" onClick={async () => { await apiFetch(`/api/notices/${n.id}`, { method: 'DELETE' }); loadData(); }} className="p-1.5 text-red-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WHATSAPP MESSAGE BUILDER */}
      {section === 'whatsapp' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold">
              {isTeacher ? 'माझ्या वर्गातील पालक WhatsApp संदेश प्रणाली' : 'मराठी WhatsApp संदेश प्रणाली'}
            </h2>
            {isTeacher && assignedClasses.length > 0 && (
              <p className="text-xs text-slate-500">
                फक्त तुमच्या वर्गातील ({assignedClasses.join(', ')}) विद्यार्थी निवडा व पालकांना थेट मराठी संदेश पाठवा.
              </p>
            )}
          </div>
          {teacherHasNoClasses && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
              तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
            </div>
          )}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 grid lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-3 min-w-0">
              {waStudents.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isTeacher ? 'माझ्या वर्गातील विद्यार्थी निवडा (पालक मोबाईल आपोआप भरेल)' : 'विद्यार्थी निवडा (ऐच्छिक)'}
                  </label>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const s = waStudents.find((st) => st.id === Number(e.target.value));
                      if (s) {
                        setWaStudent(s.full_name);
                        setWaClass(s.class_name);
                        setWaPhone(s.parent_mobile || '');
                      }
                    }}
                    className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">-- विद्यार्थी निवडा --</option>
                    {waStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name} ({s.class_name} {s.division} · {s.parent_mobile || 'मोबाईल नाही'})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <label className="block text-xs font-semibold">संदेश प्रकार निवडा</label>
              <select value={waTemplate} onChange={(e) => setWaTemplate(e.target.value)} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="absent">विद्यार्थी अनुपस्थिती सूचना</option>
                <option value="exam">परीक्षा वेळापत्रक सूचना</option>
                <option value="result">निकाल जाहीर सूचना</option>
                <option value="meeting">पालक-शिक्षक सभा</option>
                <option value="holiday">सुट्टीची सूचना</option>
                <option value="homework">गृहपाठ सूचना</option>
                <option value="event">शाळेतील कार्यक्रम</option>
                <option value="announcement">महत्त्वाची घोषणा</option>
              </select>
              <div className="grid sm:grid-cols-2 gap-3">
                <input placeholder="विद्यार्थ्याचे नाव (पर्यायी)" value={waStudent} onChange={(e) => setWaStudent(e.target.value)} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <select value={waClass} onChange={(e) => setWaClass(e.target.value)} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
                  {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <input type="date" value={waDate} onChange={(e) => setWaDate(e.target.value)} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input
                  type="tel"
                  placeholder="WhatsApp मोबाईल क्र. (उदा. 9823011223 किंवा +91...)"
                  value={waPhone}
                  onChange={(e) => {
                    setError('');
                    setWaPhone(e.target.value);
                  }}
                  className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                />
              </div>
              {waPhone.trim() && (
                <p
                  className={`text-[11px] font-semibold ${
                    normalizeWhatsAppNumber(waPhone)
                      ? 'text-green-700 dark:text-green-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {normalizeWhatsAppNumber(waPhone)
                    ? `✓ थेट ${formatWhatsAppDisplay(normalizeWhatsAppNumber(waPhone))} या नंबरच्या WhatsApp चॅट वॉलवर उघडेल`
                    : 'कृपया वैध १० अंकी मोबाईल / WhatsApp क्रमांक टाका.'}
                </p>
              )}
              <textarea rows={3} placeholder="अतिरिक्त तपशील / विशेष सूचना" value={waCustomNote} onChange={(e) => setWaCustomNote(e.target.value)} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>

            <div className="flex flex-col justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-w-0">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-500 mb-2">तयार झालेला मराठी संदेश:</p>
                <pre className="whitespace-pre-wrap break-all sm:break-words overflow-x-auto font-sans text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {buildWhatsAppMessage()}
                </pre>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(buildWhatsAppMessage());
                    setMsg('संदेश कॉपी केला गेला!');
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-4 h-4" /> संदेश कॉपी करा
                </button>
                {(() => {
                  const hasInput = waPhone.trim().length > 0;
                  const normalized = normalizeWhatsAppNumber(waPhone);
                  const text = buildWhatsAppMessage();
                  if (hasInput && !normalized) {
                    return (
                      <button
                        type="button"
                        onClick={() => setError('कृपया वैध १० अंकी WhatsApp क्रमांक प्रविष्ट करा (उदा. 9823011223 किंवा +91 9823011223).')}
                        className="px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" /> WhatsApp वर पाठवा
                      </button>
                    );
                  }
                  return (
                    <a
                      href={buildWhatsAppUrl(waPhone, text)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />{' '}
                      {normalized ? `${formatWhatsAppDisplay(normalized)} वर पाठवा` : 'WhatsApp वर पाठवा'}
                    </a>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GALLERY */}
      {section === 'gallery' && isAdmin && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">फोटो व व्हिडिओ गॅलरी व्यवस्थापन</h2>
          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              await apiFetch('/api/gallery', { method: 'POST', body: JSON.stringify(gForm) });
              setMsg('गॅलरीमध्ये नवीन माध्यम जोडले.');
              setGForm({ ...gForm, title: '', media_url: '', description: '' });
              loadData();
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input required placeholder="शीर्षक" value={gForm.title} onChange={(e) => setGForm({ ...gForm, title: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <select value={gForm.category} onChange={(e) => setGForm({ ...gForm, category: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={gForm.media_type} onChange={(e) => setGForm({ ...gForm, media_type: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="photo">फोटो</option>
                <option value="video">व्हिडिओ लिंक</option>
              </select>
              <input required placeholder="फोटो/व्हिडिओ URL किंवा अपलोड" value={gForm.media_url} onChange={(e) => setGForm({ ...gForm, media_url: e.target.value })} className="w-full min-w-0 sm:col-span-2 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="date" value={gForm.event_date} onChange={(e) => setGForm({ ...gForm, event_date: e.target.value })} className="w-full min-w-0 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], (url) => setGForm((p) => ({ ...p, media_url: url })))} className="w-full sm:w-auto text-xs" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">गॅलरीमध्ये जोडा</button>
            </div>
          </form>

          <div className="grid sm:grid-cols-3 gap-4">
            {gallery.map((g) => (
              <div key={g.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                {g.media_type === 'photo' && (
                  <img src={g.media_url} alt={g.title} referrerPolicy="no-referrer" className="w-full h-36 object-cover" />
                )}
                <div className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{g.category}</p>
                    <p className="text-sm font-bold line-clamp-1">{g.title}</p>
                  </div>
                  <button type="button" onClick={async () => { await apiFetch(`/api/gallery/${g.id}`, { method: 'DELETE' }); loadData(); }} className="p-1.5 text-red-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADMISSIONS ADMIN */}
      {section === 'admissions' && isAdmin && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold">ऑनलाइन प्रवेश अर्ज व्यवस्थापन</h2>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="p-3">अर्ज क्र.</th>
                  <th className="p-3">विद्यार्थ्याचे नाव</th>
                  <th className="p-3">इयत्ता</th>
                  <th className="p-3">पालक / मोबाईल</th>
                  <th className="p-3">स्थिती</th>
                  <th className="p-3 text-right">कारवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {admissions.map((a) => (
                  <tr key={a.id}>
                    <td className="p-3 font-mono-num font-bold">{a.application_no}</td>
                    <td className="p-3 font-semibold">{a.student_name}</td>
                    <td className="p-3">{a.applying_class}</td>
                    <td className="p-3 text-xs">{a.parent_name} ({a.parent_mobile})</td>
                    <td className="p-3 font-semibold text-blue-700">{a.status}</td>
                    <td className="p-3 text-right space-x-2">
                      {a.status !== 'enrolled' && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admissions/${a.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'approved', remarks: 'कागदपत्रे तपासून मंजूर' }),
                              });
                              loadData();
                            }}
                            className="px-2.5 py-1 rounded bg-blue-50 text-blue-800 text-xs font-semibold cursor-pointer"
                          >
                            मंजूर
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiFetch(`/api/admissions/${a.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ status: 'enrolled', remarks: 'प्रवेश निश्चित व विद्यार्थी यादीत समाविष्ट' }),
                              });
                              setMsg('प्रवेश निश्चित केला व विद्यार्थी डेटाबेसमध्ये नोंदवला!');
                              loadData();
                            }}
                            className="px-2.5 py-1 rounded bg-green-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> प्रवेश निश्चित करा
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USEFUL WEBSITES MANAGEMENT */}
      {section === 'websites' && isSuperAdmin && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-700" /> उपयुक्त वेबसाईट लिंक व्यवस्थापन
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              सार्वजनिक वेबसाईटवरील &quot;उपयुक्त वेबसाईट&quot; टॅबमध्ये दिसणाऱ्या शैक्षणिक व शासकीय वेबसाईटच्या लिंक्स येथून जोडा किंवा काढून टाका.
            </p>
          </div>

          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError('');
              setMsg('');
              const safeUrl = toSafeHttpUrl(wForm.url);
              if (!safeUrl) {
                setError('कृपया वैध वेबसाईट लिंक (उदा. https://example.com) प्रविष्ट करा.');
                return;
              }
              setSavingWebsites(true);
              try {
                const current = parseUsefulWebsites(settings.useful_websites);
                const next: UsefulWebsite[] = [
                  ...current,
                  {
                    id: `web_${Date.now()}`,
                    title: wForm.title.trim(),
                    url: safeUrl,
                    category: wForm.category.trim() || 'उपयुक्त लिंक',
                    description: wForm.description.trim(),
                  },
                ];
                const updated = await apiFetch<Record<string, string>>('/api/settings', {
                  method: 'PUT',
                  body: JSON.stringify({ useful_websites: JSON.stringify(next) }),
                });
                setSettings(updated);
                onSettingsSaved?.();
                setWForm({ title: '', url: '', category: wForm.category, description: '' });
                setMsg('नवीन उपयुक्त वेबसाईट लिंक यशस्वीरित्या जोडली.');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'वेबसाईट लिंक जोडताना त्रुटी आली.');
              } finally {
                setSavingWebsites(false);
              }
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">वेबसाईटचे नाव *</label>
                <input
                  required
                  placeholder="उदा. बालभारती ई-पुस्तके"
                  value={wForm.title}
                  onChange={(e) => setWForm({ ...wForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">वेबसाईट लिंक (URL) *</label>
                <input
                  required
                  placeholder="https://cart.ebalbharati.in"
                  value={wForm.url}
                  onChange={(e) => setWForm({ ...wForm, url: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">विभाग / वर्गवारी</label>
                <input
                  list="useful-web-categories"
                  placeholder="उदा. शासन व शिक्षण"
                  value={wForm.category}
                  onChange={(e) => setWForm({ ...wForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <datalist id="useful-web-categories">
                  <option value="शासन व शिक्षण" />
                  <option value="अभ्यास व पुस्तके" />
                  <option value="परीक्षा व शिष्यवृत्ती" />
                  <option value="विद्यार्थी व पालक" />
                  <option value="इतर उपयुक्त लिंक" />
                </datalist>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">थोडक्यात माहिती (ऐच्छिक)</label>
              <input
                placeholder="वेबसाईटचा उपयोग थोडक्यात लिहा..."
                value={wForm.description}
                onChange={(e) => setWForm({ ...wForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingWebsites}
                className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> वेबसाईट लिंक जोडा
              </button>
            </div>
          </form>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {parseUsefulWebsites(settings.useful_websites).length === 0 ? (
              <div className="sm:col-span-2 lg:col-span-3 p-6 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                सध्या कोणतीही उपयुक्त वेबसाईट लिंक जोडलेली नाही. वरील फॉर्ममधून नवीन लिंक जोडा.
              </div>
            ) : (
              parseUsefulWebsites(settings.useful_websites).map((site, idx) => {
                const safeUrl = toSafeHttpUrl(site.url);
                return (
                  <div
                    key={site.id || idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-[10px] font-bold">
                          {site.category || 'उपयुक्त लिंक'}
                        </span>
                        <button
                          type="button"
                          disabled={savingWebsites}
                          onClick={async () => {
                            setError('');
                            setMsg('');
                            setSavingWebsites(true);
                            try {
                              const current = parseUsefulWebsites(settings.useful_websites);
                              const next = current.filter((_, i) => i !== idx);
                              const updated = await apiFetch<Record<string, string>>('/api/settings', {
                                method: 'PUT',
                                body: JSON.stringify({ useful_websites: JSON.stringify(next) }),
                              });
                              setSettings(updated);
                              onSettingsSaved?.();
                              setMsg('वेबसाईट लिंक काढून टाकली.');
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'लिंक काढताना त्रुटी आली.');
                            } finally {
                              setSavingWebsites(false);
                            }
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer disabled:opacity-50"
                          title="लिंक काढून टाका"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{site.title}</h4>
                      {site.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{site.description}</p>
                      )}
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 break-all"
                        >
                          {safeUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* GOVERNMENT ORDERS (GR) MANAGEMENT */}
      {section === 'orders' && isSuperAdmin && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <ScrollText className="w-5 h-5 text-blue-700" /> महत्त्वाचे शासन निर्णय व आदेश (GR) व्यवस्थापन
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              सार्वजनिक वेबसाईटवरील &quot;शासन निर्णय (GR)&quot; टॅबमध्ये दिसणारे शैक्षणिक विभाग व शासनाचे आदेश, परिपत्रके आणि लिंक्स येथून जोडा किंवा काढून टाका.
            </p>
          </div>

          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError('');
              setMsg('');
              const safeUrl = toSafeHttpUrl(grForm.url);
              if (!safeUrl) {
                setError('कृपया वैध शासन निर्णय लिंक (URL) प्रविष्ट करा.');
                return;
              }
              setSavingOrders(true);
              try {
                const current = parseGovOrders(settings.government_orders);
                const next: GovernmentOrder[] = [
                  ...current,
                  {
                    id: `gr_${Date.now()}`,
                    title: grForm.title.trim(),
                    department: grForm.department.trim() || 'शालेय शिक्षण व क्रीडा विभाग',
                    order_date: grForm.order_date,
                    url: safeUrl,
                    description: grForm.description.trim(),
                  },
                ];
                const updated = await apiFetch<Record<string, string>>('/api/settings', {
                  method: 'PUT',
                  body: JSON.stringify({ government_orders: JSON.stringify(next) }),
                });
                setSettings(updated);
                onSettingsSaved?.();
                setGrForm({ title: '', department: grForm.department, order_date: new Date().toISOString().slice(0, 10), url: '', description: '' });
                setMsg('नवीन शासन निर्णय यशस्वीरित्या जोडला.');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'शासन निर्णय जोडताना त्रुटी आली.');
              } finally {
                setSavingOrders(false);
              }
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">शासन निर्णयाचा विषय / शीर्षक *</label>
                <input
                  required
                  placeholder="उदा. शाळांमधील डिजिटल हजेरी व गणवेश धोरण"
                  value={grForm.title}
                  onChange={(e) => setGrForm({ ...grForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">विभाग / कार्यालय *</label>
                <input
                  required
                  list="gr-departments"
                  placeholder="शालेय शिक्षण व क्रीडा विभाग"
                  value={grForm.department}
                  onChange={(e) => setGrForm({ ...grForm, department: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <datalist id="gr-departments">
                  <option value="शालेय शिक्षण व क्रीडा विभाग" />
                  <option value="महाराष्ट्र राज्य परीक्षा परिषद" />
                  <option value="प्राथमिक शिक्षण संचालक, महाराष्ट्र राज्य" />
                  <option value="माध्यमिक व उच्च माध्यमिक शिक्षण मंडळ" />
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">दिनांक *</label>
                <input
                  type="date"
                  required
                  value={grForm.order_date}
                  onChange={(e) => setGrForm({ ...grForm, order_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">शासन निर्णय GR लिंक (URL) *</label>
                <input
                  required
                  placeholder="https://gr.maharashtra.gov.in/..."
                  value={grForm.url}
                  onChange={(e) => setGrForm({ ...grForm, url: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">थोडक्यात तपशील (ऐच्छिक)</label>
                <input
                  placeholder="शासन निर्णयाचा मुख्य आशय..."
                  value={grForm.description}
                  onChange={(e) => setGrForm({ ...grForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingOrders}
                className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> शासन निर्णय (GR) जोडा
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {parseGovOrders(settings.government_orders).length === 0 ? (
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                सध्या कोणताही शासन निर्णय जोडलेला नाही. वरील फॉर्ममधून नवीन GR जोडा.
              </div>
            ) : (
              parseGovOrders(settings.government_orders).map((order, idx) => {
                const safeUrl = toSafeHttpUrl(order.url);
                return (
                  <div
                    key={order.id || idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-[10px] font-bold">
                          {order.department || 'शालेय शिक्षण विभाग'}
                        </span>
                        {order.order_date && <span className="text-xs text-slate-500 font-mono-num">{formatDateDDMMYYYY(order.order_date)}</span>}
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{order.title}</h4>
                      {order.description && <p className="text-xs text-slate-600 dark:text-slate-300">{order.description}</p>}
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 break-all"
                        >
                          {safeUrl} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={savingOrders}
                      onClick={async () => {
                        setError('');
                        setMsg('');
                        setSavingOrders(true);
                        try {
                          const current = parseGovOrders(settings.government_orders);
                          const next = current.filter((_, i) => i !== idx);
                          const updated = await apiFetch<Record<string, string>>('/api/settings', {
                            method: 'PUT',
                            body: JSON.stringify({ government_orders: JSON.stringify(next) }),
                          });
                          setSettings(updated);
                          onSettingsSaved?.();
                          setMsg('शासन निर्णय काढून टाकला.');
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'GR काढताना त्रुटी आली.');
                        } finally {
                          setSavingOrders(false);
                        }
                      }}
                      className="p-2 text-red-600 hover:bg-red-50 rounded cursor-pointer disabled:opacity-50"
                      title="शासन निर्णय काढून टाका"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* GREETING BANNERS & TODAY BIRTHDAYS MANAGEMENT */}
      {section === 'greetings' && isSuperAdmin && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Gift className="w-5 h-5 text-orange-600" /> वाढदिवस व विशेष शुभेच्छा बॅनर व्यवस्थापन
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              एखाद्या व्यक्तीला वाढदिवस, सत्कार, निरोप किंवा विशेष प्रसंगानिमित्त शुभेच्छा द्यायच्या असल्यास येथून शुभेच्छा बॅनर तयार करा आणि प्रदर्शित करा.
            </p>
          </div>

          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError('');
              setMsg('');
              setSavingBanners(true);
              try {
                const current = parseGreetingBanners(settings.greeting_banners);
                const newBanner: GreetingBanner = {
                  id: `banner_${Date.now()}`,
                  person_name: bForm.person_name.trim(),
                  designation: bForm.designation.trim(),
                  occasion: bForm.occasion.trim() || 'वाढदिवसाच्या हार्दिक शुभेच्छा',
                  message: bForm.message.trim(),
                  photo_url: bForm.photo_url.trim(),
                  banner_date: bForm.banner_date,
                  theme: bForm.theme,
                  show_on_home: bForm.show_on_home,
                  is_active: bForm.is_active,
                };
                const next = [newBanner, ...current];
                const updated = await apiFetch<Record<string, string>>('/api/settings', {
                  method: 'PUT',
                  body: JSON.stringify({ greeting_banners: JSON.stringify(next) }),
                });
                setSettings(updated);
                onSettingsSaved?.();
                setBForm({
                  person_name: '',
                  designation: '',
                  occasion: 'वाढदिवसाच्या हार्दिक शुभेच्छा',
                  message: '',
                  photo_url: '',
                  banner_date: getTodayISTParts().iso,
                  theme: 'saffron',
                  show_on_home: true,
                  is_active: true,
                });
                setMsg('नवीन शुभेच्छा बॅनर यशस्वीरित्या प्रसिद्ध केला!');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'शुभेच्छा बॅनर जतन करताना त्रुटी आली.');
              } finally {
                setSavingBanners(false);
              }
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">शुभेच्छा द्यावयाच्या व्यक्तीचे नाव *</label>
                <input
                  required
                  placeholder="उदा. मा. श्री. ..."
                  value={bForm.person_name}
                  onChange={(e) => setBForm({ ...bForm, person_name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">पद / ओळख (ऐच्छिक)</label>
                <input
                  placeholder="उदा. अध्यक्ष / मुख्याध्यापक / माजी विद्यार्थी / पालक"
                  value={bForm.designation}
                  onChange={(e) => setBForm({ ...bForm, designation: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">प्रसंग / विषय *</label>
                <input
                  required
                  list="greeting-occasions"
                  placeholder="उदा. वाढदिवसाच्या हार्दिक शुभेच्छा"
                  value={bForm.occasion}
                  onChange={(e) => setBForm({ ...bForm, occasion: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <datalist id="greeting-occasions">
                  <option value="वाढदिवसाच्या हार्दिक शुभेच्छा" />
                  <option value="हार्दिक अभिनंदन व सत्कार" />
                  <option value="विशेष गौरवान्वित सन्मान" />
                  <option value="सेवानिवृत्ती व निरोप शुभेच्छा" />
                  <option value="सण व उत्सव शुभेच्छा" />
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">दिनांक</label>
                <input
                  type="date"
                  value={bForm.banner_date}
                  onChange={(e) => setBForm({ ...bForm, banner_date: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">बॅनर रंग थीम</label>
                <select
                  value={bForm.theme}
                  onChange={(e) => setBForm({ ...bForm, theme: e.target.value as GreetingBannerTheme })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {Object.entries(GREETING_BANNER_THEMES).map(([key, val]) => (
                    <option key={key} value={key}>
                      {val.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col justify-end gap-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bForm.show_on_home}
                    onChange={(e) => setBForm({ ...bForm, show_on_home: e.target.checked })}
                  />
                  मुखपृष्ठावर (Home Page) सुद्धा दाखवा
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bForm.is_active}
                    onChange={(e) => setBForm({ ...bForm, is_active: e.target.checked })}
                  />
                  तत्काळ प्रकाशित करा (सक्रिय ठेवा)
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">शुभेच्छा संदेश</label>
              <textarea
                rows={2}
                placeholder="मनःपूर्वक शुभेच्छा संदेश लिहा..."
                value={bForm.message}
                onChange={(e) => setBForm({ ...bForm, message: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
              <div className="w-16 h-20 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0 p-0.5">
                {bForm.photo_url ? (
                  <img
                    src={getGoogleDriveDirectUrl(bForm.photo_url)}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <User className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="w-full sm:flex-1 sm:min-w-[200px] min-w-0 space-y-1.5">
                <label className="block text-xs font-semibold">व्यक्तीचा फोटो अपलोड करा (PNG / JPG) किंवा लिंक पेस्ट करा</label>
                <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:items-center">
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadFile(f, (url) => setBForm((p) => ({ ...p, photo_url: url })));
                    }}
                    className="w-full sm:w-auto text-xs"
                  />
                  <input
                    placeholder="किंवा फोटो / Google Drive URL पेस्ट करा"
                    value={bForm.photo_url}
                    onChange={(e) => setBForm({ ...bForm, photo_url: e.target.value })}
                    className="w-full sm:flex-1 sm:min-w-[180px] min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingBanners}
                className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" /> शुभेच्छा बॅनर जोडा व प्रदर्शित करा
              </button>
            </div>
          </form>

          {/* Existing Greeting Banners List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              प्रकाशित व जतन केलेले शुभेच्छा बॅनर्स ({parseGreetingBanners(settings.greeting_banners).length})
            </h3>
            {parseGreetingBanners(settings.greeting_banners).length === 0 ? (
              <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                सध्या कोणताही शुभेच्छा बॅनर तयार केलेला नाही. वरील फॉर्ममधून नवीन शुभेच्छा बॅनर तयार करा.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {parseGreetingBanners(settings.greeting_banners).map((b, idx) => {
                  const saveUpdatedBanners = async (next: GreetingBanner[], successText: string) => {
                    setError('');
                    setMsg('');
                    setSavingBanners(true);
                    try {
                      const updated = await apiFetch<Record<string, string>>('/api/settings', {
                        method: 'PUT',
                        body: JSON.stringify({ greeting_banners: JSON.stringify(next) }),
                      });
                      setSettings(updated);
                      onSettingsSaved?.();
                      setMsg(successText);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'बदल जतन करताना त्रुटी आली.');
                    } finally {
                      setSavingBanners(false);
                    }
                  };

                  return (
                    <div
                      key={b.id || idx}
                      className={`p-4 rounded-2xl border bg-white dark:bg-slate-900 flex flex-col justify-between gap-3 ${
                        b.is_active ? 'border-orange-300 dark:border-orange-800' : 'border-slate-200 dark:border-slate-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-16 h-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 overflow-hidden flex items-end justify-center shrink-0 p-0.5">
                          {b.photo_url ? (
                            <img
                              src={getGoogleDriveDirectUrl(b.photo_url)}
                              alt={b.person_name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-contain object-bottom"
                            />
                          ) : (
                            <User className="w-7 h-7 text-slate-400 self-center" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[10px] font-bold">
                              {b.occasion}
                            </span>
                            {b.banner_date && (
                              <span className="text-[11px] text-slate-500 font-mono-num">
                                {formatDateDDMMYYYY(b.banner_date)}
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">{b.person_name}</h4>
                          {b.designation && <p className="text-xs text-slate-500">{b.designation}</p>}
                          {b.message && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{b.message}</p>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={savingBanners}
                            onClick={() => {
                              const current = parseGreetingBanners(settings.greeting_banners);
                              const next = current.map((item, i) => (i === idx ? { ...item, is_active: !item.is_active } : item));
                              saveUpdatedBanners(next, b.is_active ? 'बॅनर लपविला.' : 'बॅनर प्रदर्शित केला.');
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              b.is_active ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {b.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            {b.is_active ? 'सक्रिय' : 'बंद'}
                          </button>
                          <button
                            type="button"
                            disabled={savingBanners}
                            onClick={() => {
                              const current = parseGreetingBanners(settings.greeting_banners);
                              const next = current.map((item, i) =>
                                i === idx ? { ...item, show_on_home: !item.show_on_home } : item
                              );
                              saveUpdatedBanners(
                                next,
                                b.show_on_home ? 'मुखपृष्ठावरून काढले.' : 'मुखपृष्ठावर पिन केले.'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              b.show_on_home ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Home className="w-3.5 h-3.5" /> {b.show_on_home ? 'मुखपृष्ठावर चालू' : 'फक्त वाढदिवस पेजवर'}
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={savingBanners}
                          onClick={() => {
                            const current = parseGreetingBanners(settings.greeting_banners);
                            const next = current.filter((_, i) => i !== idx);
                            saveUpdatedBanners(next, 'शुभेच्छा बॅनर काढून टाकला.');
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          title="बॅनर काढा"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Preview of Today's Birthday Students */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Cake className="w-4 h-4 text-orange-600" />
                आजचे वाढदिवस - विद्यार्थी ({formatDateDDMMYYYY(todayBirthdays.today)})
              </h3>
              <span className="text-xs font-semibold text-orange-600">
                एकूण: {todayBirthdays.students.length} विद्यार्थी
              </span>
            </div>
            {todayBirthdays.students.length === 0 ? (
              <p className="text-xs text-slate-500">
                आजच्या तारखेला ({formatDateDDMMYYYY(todayBirthdays.today)}) कोणत्याही नोंदणीकृत/अपलोड केलेल्या विद्यार्थ्याचा वाढदिवस नाही.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {todayBirthdays.students.map((st) => (
                  <div key={st.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-orange-50 overflow-hidden flex items-center justify-center shrink-0">
                      {st.photo_url ? (
                        <img
                          src={getGoogleDriveDirectUrl(st.photo_url)}
                          alt={st.full_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-orange-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{st.full_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {st.class_name} - {st.division || 'अ'}
                      </p>
                      <p className="text-[11px] text-orange-600 font-mono-num">
                        जन्मतारीख: {formatDateDDMMYYYY(st.dob)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* WEBSITE SETTINGS CONTROL */}
      {section === 'settings' && isSuperAdmin && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-700" /> संपूर्ण वेबसाईट नियंत्रण व फोटो व्यवस्थापन (CMS)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              येथून शाळेचे नाव, UDISE क्रमांक, स्थापना व शैक्षणिक वर्ष, लोगो, इमारत फोटो, मुख्याध्यापकांची माहिती व फोटो तसेच मुख्यपृष्ठावरील सर्व मजकूर बदलता येतो.
            </p>
          </div>
          <form
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError('');
              setMsg('');
              try {
                const updated = await apiFetch<Record<string, string>>('/api/settings', {
                  method: 'PUT',
                  body: JSON.stringify(settings),
                });
                setSettings(updated);
                onSettingsSaved?.();
                setMsg('वेबसाईटची सर्व माहिती व फोटो यशस्वीरित्या अद्ययावत केले गेले.');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'माहिती जतन करताना त्रुटी आली.');
              }
            }}
            className="space-y-5"
          >
            {/* 1. School Identity, Year, UDISE, Logo & Banner Photo */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                १. शाळेची ओळख, वर्ष, UDISE क्रमांक, लोगो व इमारतीचा फोटो
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">संस्थेचे / मंडळाचे नाव</label>
                  <input value={settings.mandal_name || ''} onChange={(e) => setSettings({ ...settings, mandal_name: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शाळेचे नाव (मराठी)</label>
                  <input value={settings.school_name || ''} onChange={(e) => setSettings({ ...settings, school_name: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शाळेचे नाव (English)</label>
                  <input value={settings.school_name_en || ''} onChange={(e) => setSettings({ ...settings, school_name_en: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">UDISE क्रमांक</label>
                  <input value={settings.udise_code || ''} onChange={(e) => setSettings({ ...settings, udise_code: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">स्थापना वर्ष</label>
                  <input value={settings.established_year || ''} onChange={(e) => setSettings({ ...settings, established_year: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">चालू शैक्षणिक वर्ष</label>
                  <input value={settings.academic_year || ''} onChange={(e) => setSettings({ ...settings, academic_year: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">ब्रीदवाक्य (Tagline)</label>
                  <input value={settings.tagline || ''} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  <div className="w-16 h-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white overflow-hidden flex items-center justify-center shrink-0">
                    {settings.school_logo ? (
                      <img src={getGoogleDriveDirectUrl(settings.school_logo)} alt="शाळा लोगो" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                    ) : (
                      <span className="text-[11px] text-slate-400 text-center px-1">डीफॉल्ट लोगो</span>
                    )}
                  </div>
                  <div className="w-full sm:flex-1 min-w-0 space-y-1">
                    <label className="block text-xs font-semibold">शाळेचा लोगो अपलोड करा (PNG/JPG)</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadFile(f, (url) =>
                            persistSettingPatch({ school_logo: url }, 'शाळेचा लोगो अपलोड करून कायमचा जतन केला!')
                          );
                        }
                      }}
                      className="w-full text-xs"
                    />
                    {settings.school_logo && (
                      <button
                        type="button"
                        onClick={() => persistSettingPatch({ school_logo: '' }, 'डीफॉल्ट लोगो कायमचा सेट केला.')}
                        className="text-[11px] text-red-600 hover:underline cursor-pointer"
                      >
                        डीफॉल्ट लोगो वापरा
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  <div className="w-24 h-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white overflow-hidden flex items-center justify-center shrink-0">
                    {settings.hero_image ? (
                      <img src={getGoogleDriveDirectUrl(settings.hero_image)} alt="शाळा इमारत" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-[11px] text-slate-400">फोटो नाही</span>
                    )}
                  </div>
                  <div className="w-full sm:flex-1 min-w-0 space-y-1">
                    <label className="block text-xs font-semibold">शाळेच्या इमारतीचा / बॅनर फोटो बदला</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadFile(f, (url) =>
                            persistSettingPatch({ hero_image: url }, 'शाळेच्या इमारतीचा फोटो अपलोड करून कायमचा जतन केला!')
                          );
                        }
                      }}
                      className="w-full text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Principal Info & Photo */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                २. मुख्याध्यापकांची माहिती व फोटो
              </h3>
              <div className="grid sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">मुख्याध्यापकांचे नाव</label>
                    <input value={settings.principal_name || ''} onChange={(e) => setSettings({ ...settings, principal_name: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">मुख्याध्यापकांची शैक्षणिक पात्रता</label>
                    <input value={settings.principal_qualification || ''} onChange={(e) => setSettings({ ...settings, principal_qualification: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  <div className="w-20 h-20 rounded-xl border border-slate-300 dark:border-slate-700 bg-white overflow-hidden flex items-center justify-center shrink-0">
                    {settings.principal_image ? (
                      <img src={getGoogleDriveDirectUrl(settings.principal_image)} alt="मुख्याध्यापक" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-slate-400">फोटो</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <label className="block text-xs font-semibold">मुख्याध्यापकांचा फोटो अपलोड करा</label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadFile(f, (url) =>
                            persistSettingPatch({ principal_image: url }, 'मुख्याध्यापकांचा फोटो अपलोड करून कायमचा जतन केला!')
                          );
                        }
                      }}
                      className="w-full text-xs"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">मुख्याध्यापकांचा संदेश</label>
                <textarea rows={3} value={settings.principal_message || ''} onChange={(e) => setSettings({ ...settings, principal_message: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>

            {/* 3. President & Secretary PNG Photos for Home Page */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
              <div>
                <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                  ३. संस्थेचे अध्यक्ष व सचिव (मुखपृष्ठासाठी PNG फोटो व माहिती)
                </h3>
                <p className="text-xs text-slate-500 mt-1.5">
                  मुखपृष्ठावर (Home Page) दर्शविण्यासाठी संस्थेचे अध्यक्ष व सचिव यांचे पारदर्शक PNG किंवा नेहमीचे फोटो अपलोड करा किंवा Google Drive लिंक पेस्ट करा.
                </p>
              </div>
              <div className="grid lg:grid-cols-2 gap-5">
                {/* President */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-bold text-orange-700 dark:text-orange-400">संस्थेचे अध्यक्ष</p>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                    <div className="w-24 h-28 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0 p-1">
                      {settings.president_image ? (
                        <img
                          src={getGoogleDriveDirectUrl(settings.president_image)}
                          alt="अध्यक्ष"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400 text-center px-1">PNG फोटो</span>
                      )}
                    </div>
                    <div className="w-full sm:flex-1 min-w-0 space-y-2">
                      <div>
                        <label className="block text-[11px] font-semibold mb-0.5">अध्यक्षांचे नाव</label>
                        <input
                          value={settings.president_name || ''}
                          onChange={(e) => setSettings({ ...settings, president_name: e.target.value })}
                          placeholder="मा. अध्यक्ष महोदय"
                          className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-0.5">पद / हुद्दा</label>
                        <input
                          value={settings.president_designation || ''}
                          onChange={(e) => setSettings({ ...settings, president_designation: e.target.value })}
                          placeholder="अध्यक्ष, नॅशनल एज्युकेशन सोसायटी सिल्लोड"
                          className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold">PNG / फोटो अपलोड करा किंवा Google Drive लिंक</label>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadFile(f, (url) =>
                            persistSettingPatch({ president_image: url }, 'अध्यक्षांचा फोटो अपलोड करून कायमचा जतन केला!')
                          );
                        }
                      }}
                      className="w-full text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <input
                        placeholder="किंवा फोटो / Google Drive URL पेस्ट करा"
                        value={settings.president_image || ''}
                        onChange={(e) => setSettings({ ...settings, president_image: e.target.value })}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      {settings.president_image && (
                        <button
                          type="button"
                          onClick={() => persistSettingPatch({ president_image: '' }, 'अध्यक्षांचा फोटो काढला व जतन केले.')}
                          className="px-2.5 py-1 text-[11px] text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          काढा
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Secretary */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-xs font-bold text-blue-800 dark:text-blue-400">संस्थेचे सचिव</p>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                    <div className="w-24 h-28 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0 p-1">
                      {settings.secretary_image ? (
                        <img
                          src={getGoogleDriveDirectUrl(settings.secretary_image)}
                          alt="सचिव"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400 text-center px-1">PNG फोटो</span>
                      )}
                    </div>
                    <div className="w-full sm:flex-1 min-w-0 space-y-2">
                      <div>
                        <label className="block text-[11px] font-semibold mb-0.5">सचिवांचे नाव</label>
                        <input
                          value={settings.secretary_name || ''}
                          onChange={(e) => setSettings({ ...settings, secretary_name: e.target.value })}
                          placeholder="मा. सचिव महोदय"
                          className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold mb-0.5">पद / हुद्दा</label>
                        <input
                          value={settings.secretary_designation || ''}
                          onChange={(e) => setSettings({ ...settings, secretary_designation: e.target.value })}
                          placeholder="सचिव, नॅशनल एज्युकेशन सोसायटी सिल्लोड"
                          className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold">PNG / फोटो अपलोड करा किंवा Google Drive लिंक</label>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          uploadFile(f, (url) =>
                            persistSettingPatch({ secretary_image: url }, 'सचिवांचा फोटो अपलोड करून कायमचा जतन केला!')
                          );
                        }
                      }}
                      className="w-full text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <input
                        placeholder="किंवा फोटो / Google Drive URL पेस्ट करा"
                        value={settings.secretary_image || ''}
                        onChange={(e) => setSettings({ ...settings, secretary_image: e.target.value })}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      {settings.secretary_image && (
                        <button
                          type="button"
                          onClick={() => persistSettingPatch({ secretary_image: '' }, 'सचिवांचा फोटो काढला व जतन केले.')}
                          className="px-2.5 py-1 text-[11px] text-red-600 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                        >
                          काढा
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Sanstha Karyakarini (Executive Committee) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400">
                    ४. संस्था कार्यकारणी मंडळ (फोटो व पद व्यवस्थापन)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    येथून संस्थेच्या कार्यकारणी सदस्यांचे नाव, पद (उदा. उपाध्यक्ष, कोषाध्यक्ष, सदस्य) व PNG/JPG फोटो जोडा किंवा बदला.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const list = parseCommittee(settings.sanstha_committee);
                      const next: SansthaMember[] = [
                        ...list,
                        { id: `member_${Date.now()}`, name: '', designation: 'सदस्य', photo_url: '' },
                      ];
                      setSettings({ ...settings, sanstha_committee: JSON.stringify(next) });
                    }}
                    className="px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> नवीन कार्यकारणी सदस्य जोडा
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persistSettingPatch(
                        { sanstha_committee: settings.sanstha_committee || '[]' },
                        'कार्यकारणी मंडळाची माहिती कायमची जतन केली!'
                      )
                    }
                    className="px-3.5 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" /> कार्यकारणी जतन करा
                  </button>
                </div>
              </div>

              {parseCommittee(settings.sanstha_committee).length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                  अद्याप कोणताही कार्यकारणी सदस्य जोडलेला नाही. वरील &quot;नवीन कार्यकारणी सदस्य जोडा&quot; बटणावर क्लिक करून सदस्य जोडा.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {parseCommittee(settings.sanstha_committee).map((member, idx) => {
                    const updateMember = (patch: Partial<SansthaMember>, autoSave = false) => {
                      const list = parseCommittee(settings.sanstha_committee);
                      const updated = list.map((m, i) => (i === idx ? { ...m, ...patch } : m));
                      const nextJson = JSON.stringify(updated);
                      if (autoSave) {
                        persistSettingPatch({ sanstha_committee: nextJson }, 'कार्यकारणी सदस्याचा फोटो अपलोड करून कायमचा जतन केला!');
                      } else {
                        setSettings((p) => ({ ...p, sanstha_committee: nextJson }));
                      }
                    };
                    const removeMember = () => {
                      const list = parseCommittee(settings.sanstha_committee);
                      const filtered = list.filter((_, i) => i !== idx);
                      persistSettingPatch({ sanstha_committee: JSON.stringify(filtered) }, 'कार्यकारणी सदस्य काढला व जतन केले.');
                    };
                    return (
                      <div key={member.id || idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-500">सदस्य क्र. {idx + 1}</span>
                          <button
                            type="button"
                            onClick={removeMember}
                            className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            title="सदस्य काढून टाका"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                          <div className="w-20 h-24 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0 p-1">
                            {member.photo_url ? (
                              <img
                                src={getGoogleDriveDirectUrl(member.photo_url)}
                                alt={member.name || 'सदस्य'}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400 text-center px-1">फोटो</span>
                            )}
                          </div>
                          <div className="w-full sm:flex-1 min-w-0 space-y-2">
                            <div>
                              <label className="block text-[11px] font-semibold mb-0.5">सदस्याचे पूर्ण नाव</label>
                              <input
                                value={member.name}
                                onChange={(e) => updateMember({ name: e.target.value })}
                                placeholder="उदा. श्री. ..."
                                className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold mb-0.5">पद (Designation)</label>
                              <input
                                value={member.designation}
                                onChange={(e) => updateMember({ designation: e.target.value })}
                                placeholder="उदा. उपाध्यक्ष / कोषाध्यक्ष / विश्वस्त / सदस्य"
                                className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <input
                            type="file"
                            accept=".png,.jpg,.jpeg,.webp"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadFile(f, (url) => updateMember({ photo_url: url }, true));
                            }}
                            className="w-full text-xs"
                          />
                          <input
                            placeholder="किंवा फोटो / Google Drive URL पेस्ट करा"
                            value={member.photo_url}
                            onChange={(e) => updateMember({ photo_url: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <p className="text-[11px] text-slate-500">
                टीप: फोटो अपलोड करताच आपोआप जतन होतो. नावे किंवा मजकूर बदलल्यास &quot;कार्यकारणी जतन करा&quot; किंवा खालील &quot;वेबसाईटचे सर्व बदल जतन करा&quot; बटणावर क्लिक करा.
              </p>
            </div>

            {/* 5. School Welcome, History, Vision, Mission, Features, Activities, Achievements */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                ५. शाळेची माहिती, इतिहास, वैशिष्ट्ये, उपक्रम, यश व पालक सूचना
              </h3>
              <div>
                <label className="block text-xs font-semibold mb-1">स्वागत शीर्षक</label>
                <input value={settings.welcome_title || ''} onChange={(e) => setSettings({ ...settings, welcome_title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">स्वागत संदेश (मुख्यपृष्ठ बॅनर)</label>
                <textarea rows={2} value={settings.welcome_message || ''} onChange={(e) => setSettings({ ...settings, welcome_message: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">शाळेचा इतिहास</label>
                <textarea rows={3} value={settings.history_text || ''} onChange={(e) => setSettings({ ...settings, history_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">शाळेचे ध्येय (Vision)</label>
                  <textarea rows={2} value={settings.vision_text || ''} onChange={(e) => setSettings({ ...settings, vision_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शाळेची उद्दिष्टे (Mission)</label>
                  <textarea rows={2} value={settings.mission_text || ''} onChange={(e) => setSettings({ ...settings, mission_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शाळेची वैशिष्ट्ये (प्रत्येक ओळीवर एक)</label>
                  <textarea rows={4} value={settings.features_text || ''} onChange={(e) => setSettings({ ...settings, features_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">शैक्षणिक उपक्रम (प्रत्येक ओळीवर एक)</label>
                  <textarea rows={4} value={settings.activities_text || ''} onChange={(e) => setSettings({ ...settings, activities_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">विद्यार्थ्यांचे यश (प्रत्येक ओळीवर: शीर्षक | सविस्तर माहिती)</label>
                <textarea rows={3} value={settings.achievements_text || ''} onChange={(e) => setSettings({ ...settings, achievements_text: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">पालकांसाठी मार्गदर्शक सूचना (प्रत्येक ओळीवर: शीर्षक | सविस्तर सूचना)</label>
                <textarea
                  rows={4}
                  value={settings.parent_guidelines || ''}
                  onChange={(e) => setSettings({ ...settings, parent_guidelines: e.target.value })}
                  placeholder="शाळेची वेळ व शिस्त | विद्यार्थ्यांनी शाळेत वेळेवर उपस्थित राहावे."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            {/* 6. Contact & Map */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
              <h3 className="text-sm font-bold text-blue-900 dark:text-blue-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                ६. संपर्क माहिती व नकाशा
              </h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">संपूर्ण पत्ता (Location)</label>
                  <input value={settings.location || ''} onChange={(e) => setSettings({ ...settings, location: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">संपर्क फोन</label>
                  <input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">ईमेल</label>
                  <input value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">कार्यालयीन वेळ</label>
                  <input value={settings.office_hours || ''} onChange={(e) => setSettings({ ...settings, office_hours: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Google नकाशा ठिकाण (Map Search Query)</label>
                  <input value={settings.map_query || ''} onChange={(e) => setSettings({ ...settings, map_query: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">WhatsApp चॅनेल लिंक (WhatsApp Channel URL)</label>
                  <input
                    type="url"
                    placeholder="https://whatsapp.com/channel/..."
                    value={settings.whatsapp_channel_url || ''}
                    onChange={(e) => setSettings({ ...settings, whatsapp_channel_url: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Instagram पेज लिंक (Instagram URL)</label>
                  <input
                    type="url"
                    placeholder="https://www.instagram.com/..."
                    value={settings.instagram_url || ''}
                    onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Google Analytics 4 ID (ऐच्छिक — कुकी संमतीनुसार)</label>
                  <input
                    type="text"
                    placeholder="G-XXXXXXXXXX"
                    value={settings.ga_measurement_id || ''}
                    onChange={(e) => setSettings({ ...settings, ga_measurement_id: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold cursor-pointer">
                वेबसाईटचे सर्व बदल जतन करा
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BACKUP & RESTORE + AUDIT HISTORY */}
      {section === 'backup' && isSuperAdmin && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-700" /> डेटा बॅकअप, पुनर्संचयित व बदलांचा इतिहास
          </h2>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-2">
            <h3 className="text-sm font-bold flex items-center gap-2 text-blue-900 dark:text-blue-300">
              <Cloud className="w-4 h-4 text-orange-600" /> Supabase क्लाउड डेटाबेस व स्टोरेज कनेक्टिव्हिटी स्थिती
            </h3>
            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <p>
                <strong>सध्याचा डेटाबेस मोड:</strong>{' '}
                {dbStatus?.isPostgres ? (
                  <span className="text-green-700 font-bold">PostgreSQL (Supabase क्लाउड कनेक्टेड ✅ — सर्व डिव्हाइसवर डेटा सिंक होत आहे)</span>
                ) : (
                  <span className="text-amber-700 font-bold">SQLite (लोकल फाईल मोड — Supabase DATABASE_URL जोडलेले नाही)</span>
                )}
              </p>
              <p className="text-slate-500">
                इतर सर्व डिव्हाइसवर केलेले बदल दिसण्यासाठी आणि क्लाउड स्टोरेज वापरण्यासाठी Supabase प्रोजेक्टची DATABASE_URL व SUPABASE_SERVICE_ROLE_KEY एन्व्हायर्नमेंटमध्ये कॉन्फिगर करा.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 sm:gap-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-bold">संपूर्ण डेटाबेस बॅकअप घ्या</h3>
              <p className="text-xs text-slate-500">विद्यार्थी, शिक्षक, हजेरी, PAT निकाल, सूचना व सर्व नोंदी JSON स्वरूपात सुरक्षित डाउनलोड करा.</p>
              <button type="button" onClick={handleExportBackup} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Download className="w-4 h-4" /> बॅकअप डाउनलोड करा
              </button>
            </div>
            {role === 'super_admin' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
                <h3 className="text-sm font-bold">जुना डेटा पुनर्संचयित करा (Restore)</h3>
                <p className="text-xs text-slate-500">यापूर्वी डाउनलोड केलेली .json बॅकअप फाईल निवडून डेटा पुनर्संचयित करा.</p>
                <label className="px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-4 h-4" /> बॅकअप फाईल अपलोड करा
                  <input type="file" accept=".json" className="hidden" onChange={(e) => e.target.files?.[0] && handleRestoreBackup(e.target.files[0])} />
                </label>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">सिस्टम बदलांचा संपूर्ण इतिहास</div>
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="p-3">दिनांक / वेळ</th>
                  <th className="p-3">वापरकर्ता</th>
                  <th className="p-3">भूमिका</th>
                  <th className="p-3">कृती</th>
                  <th className="p-3">तपशील</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 tabular-nums font-mono-num">{formatDateTimeDDMMYYYY(l.created_at)}</td>
                    <td className="p-3 font-semibold">{l.username}</td>
                    <td className="p-3">{l.role}</td>
                    <td className="p-3 font-semibold text-blue-700">{l.action}</td>
                    <td className="p-3">{l.details || l.entity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
