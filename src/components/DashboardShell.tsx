import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Gift,
  Globe,
  ScrollText,
  GraduationCap,
  HelpCircle,
  Home,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS, type AuthUser, type Language } from '../types';
import { apiFetch } from '../utils/api';
import { SchoolCrest } from './SchoolCrest';

const AcademicsContentModule = lazy(() =>
  import('./modules/AcademicsContentModule').then((m) => ({ default: m.AcademicsContentModule }))
);
const AdminOverview = lazy(() =>
  import('./modules/AdminOverview').then((m) => ({ default: m.AdminOverview }))
);
const AttendanceModule = lazy(() =>
  import('./modules/AttendanceModule').then((m) => ({ default: m.AttendanceModule }))
);
const CommunicationAdminModule = lazy(() =>
  import('./modules/CommunicationAdminModule').then((m) => ({ default: m.CommunicationAdminModule }))
);
const ExamsPatModule = lazy(() =>
  import('./modules/ExamsPatModule').then((m) => ({ default: m.ExamsPatModule }))
);
const IdCardModule = lazy(() =>
  import('./modules/IdCardModule').then((m) => ({ default: m.IdCardModule }))
);
const LeavingCertificateModule = lazy(() =>
  import('./modules/LeavingCertificateModule').then((m) => ({ default: m.LeavingCertificateModule }))
);
const ParentStudentPortal = lazy(() =>
  import('./modules/ParentStudentPortal').then((m) => ({ default: m.ParentStudentPortal }))
);
const StudentsModule = lazy(() =>
  import('./modules/StudentsModule').then((m) => ({ default: m.StudentsModule }))
);
const TimetableModule = lazy(() =>
  import('./modules/TimetableModule').then((m) => ({ default: m.TimetableModule }))
);

interface DashboardShellProps {
  user: AuthUser;
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onGoHome: () => void;
  onLogout: () => void;
}

export function DashboardShell({
  user,
  lang,
  darkMode,
  onToggleLang,
  onToggleDark,
  onGoHome,
  onLogout,
}: DashboardShellProps) {
  const isParentOrStudent = user.role === 'parent' || user.role === 'student';
  const isSuperAdmin = user.role === 'super_admin';
  const isPrincipalOrAdmin = user.role === 'super_admin' || user.role === 'principal';

  const [activeTab, setActiveTab] = useState(isParentOrStudent ? 'portal-overview' : 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [schoolSettings, setSchoolSettings] = useState<Record<string, string>>({});
  const [assignedClasses, setAssignedClasses] = useState<string[]>([]);
  const [assignedSubjects, setAssignedSubjects] = useState<string[]>([]);
  const [timetableTeacherId, setTimetableTeacherId] = useState<number | null>(null);
  const [lcStudentId, setLcStudentId] = useState<number | null>(null);
  const [ephemeralDbWarning, setEphemeralDbWarning] = useState(false);

  const refreshSettings = useCallback(() => {
    apiFetch<Record<string, string>>('/api/public/settings')
      .then(setSchoolSettings)
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshSettings();
    apiFetch<{ assignedClasses?: string[]; assignedSubjects?: string[] }>('/api/auth/me')
      .then((res) => {
        setAssignedClasses(Array.isArray(res.assignedClasses) ? res.assignedClasses : []);
        setAssignedSubjects(Array.isArray(res.assignedSubjects) ? res.assignedSubjects : []);
      })
      .catch(() => {});
    if (isSuperAdmin && typeof window !== 'undefined') {
      const host = window.location.hostname;
      if (host !== 'localhost' && host !== '127.0.0.1') {
        apiFetch<{ isPostgres: boolean }>('/api/db/status')
          .then((st) => {
            if (!st.isPostgres) setEphemeralDbWarning(true);
          })
          .catch(() => {});
      }
    }
  }, [refreshSettings, isSuperAdmin]);

  // Change password modal
  const [showPassModal, setShowPassModal] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');

  const navItems = isParentOrStudent
    ? [
        { id: 'portal-overview', label: 'विद्यार्थी डॅशबोर्ड', icon: LayoutDashboard },
        { id: 'portal-timetable', label: 'माझे वर्ग वेळापत्रक', icon: CalendarDays },
        { id: 'portal-attendance', label: 'माझी हजेरी', icon: CalendarCheck },
        { id: 'portal-results', label: 'PAT व परीक्षा निकाल', icon: Award },
        { id: 'portal-homework', label: 'गृहपाठ व सूचना', icon: ClipboardList },
        { id: 'portal-learning', label: 'अभ्यास व MCQ चाचणी', icon: BookOpen },
      ]
    : user.role === 'teacher'
    ? [
        { id: 'overview', label: 'माझा वर्ग डॅशबोर्ड', icon: LayoutDashboard },
        { id: 'timetable', label: 'माझे वेळापत्रक', icon: CalendarDays },
        { id: 'students', label: 'माझ्या वर्गातील विद्यार्थी', icon: Users },
        { id: 'attendance', label: 'माझ्या वर्गाची हजेरी', icon: CalendarCheck },
        { id: 'exams', label: 'माझ्या वर्गाच्या परीक्षा', icon: FileSpreadsheet },
        { id: 'idcards', label: 'वर्ग ओळखपत्रे', icon: CreditCard },
        { id: 'homework', label: 'गृहपाठ', icon: ClipboardList },
        { id: 'notices', label: 'पालक / विद्यार्थी सूचना', icon: Bell },
        { id: 'whatsapp', label: 'पालक WhatsApp संदेश', icon: MessageSquare },
        { id: 'materials', label: 'अभ्यास साहित्य', icon: BookOpen },
        { id: 'library', label: 'डिजिटल ग्रंथालय', icon: Library },
        { id: 'mcq', label: 'ऑनलाइन MCQ चाचणी', icon: HelpCircle },
      ]
    : [
        { id: 'overview', label: user.role === 'principal' ? 'मुख्याध्यापक डॅशबोर्ड' : 'मुख्य प्रशासक डॅशबोर्ड', icon: LayoutDashboard },
        { id: 'teachers', label: 'अखत्यारीतील शिक्षक व वर्ग', icon: GraduationCap },
        { id: 'timetable', label: 'शिक्षक वेळापत्रक', icon: CalendarDays },
        { id: 'students', label: 'विद्यार्थी व्यवस्थापन', icon: Users },
        { id: 'attendance', label: 'डिजिटल हजेरी', icon: CalendarCheck },
        { id: 'exams', label: 'PAT व परीक्षा निकाल', icon: FileSpreadsheet },
        { id: 'idcards', label: 'डिजिटल ओळखपत्र', icon: CreditCard },
        ...(isPrincipalOrAdmin
          ? [
              { id: 'leaving-certificates', label: 'शाळा सोडण्याचे प्रमाणपत्र (LC)', icon: FileText },
            ]
          : []),
        { id: 'homework', label: 'गृहपाठ', icon: ClipboardList },
        { id: 'materials', label: 'अभ्यास साहित्य', icon: BookOpen },
        { id: 'library', label: 'डिजिटल ग्रंथालय', icon: Library },
        { id: 'mcq', label: 'ऑनलाइन MCQ परीक्षा', icon: HelpCircle },
        { id: 'notices', label: 'सूचना फलक', icon: Bell },
        { id: 'whatsapp', label: 'WhatsApp संदेश', icon: MessageSquare },
        ...(isPrincipalOrAdmin
          ? [
              { id: 'users', label: 'वापरकर्ता लॉगिन', icon: UserCheck },
              { id: 'admissions', label: 'ऑनलाइन प्रवेश', icon: KeyRound },
              { id: 'gallery', label: 'फोटो गॅलरी', icon: ImageIcon },
            ]
          : []),
        ...(isSuperAdmin
          ? [
              { id: 'websites', label: 'उपयुक्त वेबसाईट लिंक', icon: ExternalLink },
              { id: 'orders', label: 'शासन निर्णय (GR)', icon: ScrollText },
              { id: 'greetings', label: 'वाढदिवस व शुभेच्छा बॅनर', icon: Gift },
              { id: 'settings', label: 'वेबसाईट नियंत्रण (CMS)', icon: Settings },
              { id: 'backup', label: 'बॅकअप व इतिहास', icon: Database },
            ]
          : []),
      ];

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPassMsg('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ old_password: oldPass, new_password: newPass }),
      });
      setPassMsg(res.message);
      setOldPass('');
      setNewPass('');
    } catch (err) {
      setPassMsg(err instanceof Error ? err.message : 'पासवर्ड बदलता आला नाही.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex overflow-x-hidden print:block print:min-h-0 print:h-auto print:overflow-visible print:bg-white print:text-slate-900">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-60 xl:w-64 2xl:w-72 bg-blue-950 text-white border-r border-blue-900 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <SchoolCrest className="w-9 h-9 shrink-0" logoUrl={schoolSettings.school_logo} />
            <div>
              <p className="text-sm font-bold leading-tight truncate max-w-[165px]">
                {schoolSettings.school_name || 'नॅशनल मराठी विद्यालय'}
              </p>
              <p className="text-[11px] text-orange-300">
                {ROLE_LABELS[user.role]?.mr} · {schoolSettings.academic_year || '२०२६-२७'}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-blue-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active ? 'bg-orange-600 text-white' : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-blue-900 space-y-1.5">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-blue-200 hover:bg-white/10 cursor-pointer"
          >
            <Home className="w-4 h-4" /> मुख्य वेबसाईट पहा
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-red-300 hover:bg-red-950/60 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> लॉगआउट करा
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 print:block">
        {/* Top Bar */}
        <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-2 sm:gap-4 no-print">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
              aria-label="मेनू उघडा"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
              <span>{ROLE_LABELS[user.role].mr}</span>
              <span className="mx-2 text-slate-400">/</span>
              <span className="text-blue-800 dark:text-blue-400">{user.full_name}</span>
              {user.role === 'teacher' && assignedClasses.length > 0 && (
                <span className="ml-2 text-xs text-orange-600 font-semibold hidden md:inline">
                  ({assignedClasses.join(', ')})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" /> {lang === 'mr' ? 'EN' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
              aria-label="थीम बदला"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user.id !== 0 && (
              <button
                type="button"
                onClick={() => setShowPassModal(true)}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                title="पासवर्ड बदला"
              >
                <KeyRound className="w-3.5 h-3.5 sm:hidden" />
                <span className="hidden sm:inline">पासवर्ड बदला</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:px-8 xl:px-10 max-w-[1920px] w-full min-w-0 mx-auto print:p-0 print:m-0 print:max-w-none print:w-full">
          {ephemeralDbWarning && isSuperAdmin && (
            <div className="mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3 no-print">
              <div className="space-y-1">
                <p className="font-bold">
                  महत्त्वाची सूचना: क्लाउड डेटाबेस (DATABASE_URL) जोडलेले नाही!
                </p>
                <p>
                  सध्या सर्व्हर टेम्पररी SQLite स्टोरेजवर चालू आहे. Render सारख्या मोफत सर्व्हरवर स्लीप/रिस्टार्ट झाल्यानंतर नवीन बदल व फोटो कायम राहण्यासाठी Render Environment मध्ये Supabase PostgreSQL ची <span className="font-mono font-semibold">DATABASE_URL</span> जोडा.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEphemeralDbWarning(false)}
                className="p-1 text-amber-800 dark:text-amber-300 hover:bg-amber-200/50 rounded cursor-pointer shrink-0"
                aria-label="सूचना बंद करा"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          <Suspense
            fallback={
              <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 animate-pulse">
                विभाग लोड होत आहे...
              </div>
            }
          >
            {isParentOrStudent ? (
              <ParentStudentPortal user={user} activeTab={activeTab} />
            ) : (
              <>
                {activeTab === 'overview' && (
                  <AdminOverview
                    user={user}
                    assignedClasses={assignedClasses}
                    assignedSubjects={assignedSubjects}
                    onNavigate={setActiveTab}
                    onOpenTeacherTimetable={(tid) => {
                      setTimetableTeacherId(tid);
                      setActiveTab('timetable');
                    }}
                  />
                )}
                {activeTab === 'timetable' && (
                  <TimetableModule role={user.role} initialTeacherId={timetableTeacherId} />
                )}
                {activeTab === 'students' && (
                  <StudentsModule
                    role={user.role}
                    assignedClasses={assignedClasses}
                    onOpenLeavingCertificate={(sid) => {
                      setLcStudentId(sid);
                      setActiveTab('leaving-certificates');
                    }}
                  />
                )}
                {activeTab === 'attendance' && (
                  <AttendanceModule role={user.role} assignedClasses={assignedClasses} />
                )}
                {activeTab === 'exams' && (
                  <ExamsPatModule role={user.role} assignedClasses={assignedClasses} />
                )}
                {activeTab === 'idcards' && (
                  <IdCardModule role={user.role} assignedClasses={assignedClasses} />
                )}
                {activeTab === 'leaving-certificates' && isPrincipalOrAdmin && (
                  <LeavingCertificateModule
                    role={user.role}
                    initialStudentId={lcStudentId}
                    onClearInitialStudent={() => setLcStudentId(null)}
                  />
                )}
                {(activeTab === 'teachers' ||
                  activeTab === 'users' ||
                  activeTab === 'homework' ||
                  activeTab === 'materials' ||
                  activeTab === 'library' ||
                  activeTab === 'mcq') && (
                  <AcademicsContentModule
                    initialSection={activeTab}
                    role={user.role}
                    currentUserId={user.id}
                    assignedClasses={assignedClasses}
                    onOpenTeacherTimetable={(tid) => {
                      setTimetableTeacherId(tid);
                      setActiveTab('timetable');
                    }}
                  />
                )}
                {(activeTab === 'notices' ||
                  activeTab === 'whatsapp' ||
                  activeTab === 'gallery' ||
                  activeTab === 'admissions' ||
                  activeTab === 'websites' ||
                  activeTab === 'orders' ||
                  activeTab === 'greetings' ||
                  activeTab === 'settings' ||
                  activeTab === 'backup') && (
                  <CommunicationAdminModule
                    initialSection={activeTab}
                    role={user.role}
                    assignedClasses={assignedClasses}
                    onSettingsSaved={refreshSettings}
                  />
                )}
              </>
            )}
          </Suspense>
        </main>
      </div>

      {/* Change Password Modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">पासवर्ड बदला</h3>
              <button type="button" onClick={() => setShowPassModal(false)}><X className="w-5 h-5" /></button>
            </div>
            {passMsg && <p className="text-xs font-semibold text-blue-700">{passMsg}</p>}
            <form onSubmit={handleChangePassword} className="space-y-3">
              <input type="password" required placeholder="सध्याचा पासवर्ड" value={oldPass} onChange={(e) => setOldPass(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="password" required minLength={6} placeholder="नवीन पासवर्ड (किमान ६ अक्षरे)" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="w-full py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer">पासवर्ड जतन करा</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
