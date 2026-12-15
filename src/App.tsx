import { useEffect, useState } from 'react';
import { DashboardShell } from './components/DashboardShell';
import { LoginModal } from './components/LoginModal';
import { SchoolCrest } from './components/SchoolCrest';
import { InstagramBrandIcon, resolveSocialLinks, WhatsAppBrandIcon } from './components/SocialConnect';
import { PublicHeader, type PublicPageId } from './components/public/PublicHeader';
import { AboutView } from './components/public/views/AboutView';
import { AcademicsView } from './components/public/views/AcademicsView';
import { AdmissionsView } from './components/public/views/AdmissionsView';
import { ContactView } from './components/public/views/ContactView';
import { ExamsView } from './components/public/views/ExamsView';
import { GalleryView } from './components/public/views/GalleryView';
import { HomeView } from './components/public/views/HomeView';
import { MaterialsView } from './components/public/views/MaterialsView';
import { NoticesView } from './components/public/views/NoticesView';
import { ParentsView } from './components/public/views/ParentsView';
import { StudentsView } from './components/public/views/StudentsView';
import { TeachersView } from './components/public/views/TeachersView';
import { WebsitesView } from './components/public/views/WebsitesView';
import { GovtOrdersView } from './components/public/views/GovtOrdersView';
import { BirthdaysView } from './components/public/views/BirthdaysView';
import {
  type AuthUser,
  type Exam,
  type GalleryItem,
  type Language,
  type LibraryBook,
  type McqQuiz,
  type Notice,
  type Student,
  type StudyMaterial,
  type Teacher,
  type UserRole,
} from './types';
import { apiFetch, setAuthToken } from './utils/api';

interface HomePayload {
  settings: Record<string, string>;
  teachers: Teacher[];
  notices: Notice[];
  gallery: GalleryItem[];
  stats: {
    totalStudents: number;
    totalTeachers: number;
    totalBooks: number;
    totalQuizzes: number;
  };
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'dashboard'>('public');
  const [publicRoute, setPublicRoute] = useState<PublicPageId>('home');

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<UserRole>('super_admin');
  const [lang, setLang] = useState<Language>('mr');
  const [darkMode, setDarkMode] = useState(false);

  // Public portal shared state
  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [quizzes, setQuizzes] = useState<McqQuiz[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [publicRoute]);

  function refreshPublicHome() {
    apiFetch<HomePayload>('/api/public/home').then(setHomeData).catch(() => {});
  }

  useEffect(() => {
    refreshPublicHome();
    apiFetch<StudyMaterial[]>('/api/public/materials').then(setMaterials).catch(() => {});
    apiFetch<LibraryBook[]>('/api/public/library').then(setBooks).catch(() => {});
    apiFetch<Exam[]>('/api/public/exams').then(setExams).catch(() => {});
    apiFetch<McqQuiz[]>('/api/public/quizzes').then(setQuizzes).catch(() => {});
  }, []);

  function handleOpenLogin(role: UserRole = 'super_admin') {
    setLoginRole(role);
    setLoginOpen(true);
  }

  function handleLoginSuccess(loggedInUser: AuthUser) {
    setUser(loggedInUser);
    setLoginOpen(false);
    setViewMode('dashboard');
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setViewMode('public');
  }

  const s = homeData?.settings || {};
  const teachers = homeData?.teachers || [];
  const notices = homeData?.notices || [];
  const gallery = homeData?.gallery || [];
  const stats = homeData?.stats || { totalStudents: 8, totalTeachers: 4, totalBooks: 120, totalQuizzes: 5 };
  const { whatsappChannelUrl, instagramUrl } = resolveSocialLinks(s);

  return (
    <>
      {user && viewMode === 'dashboard' ? (
        <DashboardShell
          user={user}
          lang={lang}
          darkMode={darkMode}
          onToggleLang={() => setLang((l) => (l === 'mr' ? 'en' : 'mr'))}
          onToggleDark={() => setDarkMode((d) => !d)}
          onGoHome={() => {
            refreshPublicHome();
            setViewMode('public');
          }}
          onLogout={handleLogout}
        />
      ) : (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col justify-between overflow-x-hidden selection:bg-orange-500 selection:text-white print:block print:min-h-0 print:h-auto print:overflow-visible print:bg-white print:text-slate-900">
          <div>
            <PublicHeader
              currentRoute={publicRoute}
              onRouteChange={setPublicRoute}
              lang={lang}
              darkMode={darkMode}
              onToggleLang={() => setLang((l) => (l === 'mr' ? 'en' : 'mr'))}
              onToggleDark={() => setDarkMode((d) => !d)}
              onOpenLogin={handleOpenLogin}
              schoolName={s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
              schoolLogo={s.school_logo || ''}
              phone={s.phone || ''}
            />

            <main>
              {publicRoute === 'home' && (
                <HomeView
                  settings={s}
                  teachers={teachers}
                  notices={notices}
                  gallery={gallery}
                  stats={stats}
                  onRouteChange={setPublicRoute}
                  onOpenLogin={handleOpenLogin}
                />
              )}
              {publicRoute === 'about' && <AboutView settings={s} teachers={teachers} />}
              {publicRoute === 'academics' && (
                <AcademicsView
                  settings={s}
                  exams={exams}
                  materials={materials}
                  quizzes={quizzes}
                  onStartQuiz={() => setPublicRoute('materials')}
                />
              )}
              {publicRoute === 'students' && <StudentsView students={students} materials={materials} books={books} />}
              {publicRoute === 'teachers' && <TeachersView teachers={teachers} />}
              {publicRoute === 'parents' && <ParentsView notices={notices} settings={s} />}
              {publicRoute === 'exams' && <ExamsView exams={exams} />}
              {publicRoute === 'materials' && <MaterialsView materials={materials} books={books} />}
              {publicRoute === 'notices' && <NoticesView notices={notices} />}
              {publicRoute === 'gallery' && <GalleryView gallery={gallery} />}
              {publicRoute === 'admissions' && <AdmissionsView />}
              {publicRoute === 'websites' && <WebsitesView settings={s} />}
              {publicRoute === 'orders' && <GovtOrdersView settings={s} />}
              {publicRoute === 'birthdays' && <BirthdaysView settings={s} />}
              {publicRoute === 'contact' && <ContactView settings={s} onOpenLogin={handleOpenLogin} />}
            </main>
          </div>

          <footer className="bg-blue-950 text-blue-200 py-6 sm:py-8 border-t border-blue-900 no-print">
            <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <SchoolCrest className="w-7 h-7 shrink-0" logoUrl={s.school_logo} />
                <span>
                  © {new Date().getFullYear()} {s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'} ·{' '}
                  {s.location || 'जि. छत्रपती संभाजीनगर, महाराष्ट्र'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                {whatsappChannelUrl && (
                  <a
                    href={whatsappChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-white font-semibold"
                  >
                    <WhatsAppBrandIcon className="w-4 h-4 shrink-0" /> WhatsApp चॅनेल
                  </a>
                )}
                {instagramUrl && (
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-pink-300 hover:text-white font-semibold"
                  >
                    <InstagramBrandIcon className="w-4 h-4 shrink-0" /> Instagram
                  </a>
                )}
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>Website developed by Sahil Mirza · 9011133698</span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <button
                  type="button"
                  onClick={() => handleOpenLogin('super_admin')}
                  className="text-orange-300 hover:text-white cursor-pointer"
                >
                  प्रशासक लॉगिन
                </button>
              </div>
            </div>
          </footer>
        </div>
      )}

      <LoginModal
        isOpen={loginOpen}
        initialRole={loginRole}
        lang={lang}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />
    </>
  );
}
