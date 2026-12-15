import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { SchoolCrest } from './components/SchoolCrest';
import { InstagramBrandIcon, resolveSocialLinks, WhatsAppBrandIcon } from './components/SocialConnect';
import {
  CookieConsentBanner,
  loadSavedConsent,
  type CookieConsentPreferences,
} from './components/public/CookieConsentBanner';
import { PublicHeader } from './components/public/PublicHeader';
import { HomeView } from './components/public/views/HomeView';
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
import {
  disableAnalyticsTracking,
  resolveGaMeasurementId,
  trackPageView,
} from './utils/analytics';
import { apiFetch, setAuthToken } from './utils/api';
import {
  applySeoForRoute,
  getPathForRoute,
  resolveRouteFromPathname,
  type PublicPageId,
} from './utils/seo';

// Code-split secondary public routes, login modal, and heavy authenticated dashboard
const DashboardShell = lazy(() =>
  import('./components/DashboardShell').then((m) => ({ default: m.DashboardShell }))
);
const LoginModal = lazy(() =>
  import('./components/LoginModal').then((m) => ({ default: m.LoginModal }))
);
const AboutView = lazy(() =>
  import('./components/public/views/AboutView').then((m) => ({ default: m.AboutView }))
);
const AcademicsView = lazy(() =>
  import('./components/public/views/AcademicsView').then((m) => ({ default: m.AcademicsView }))
);
const AdmissionsView = lazy(() =>
  import('./components/public/views/AdmissionsView').then((m) => ({ default: m.AdmissionsView }))
);
const ContactView = lazy(() =>
  import('./components/public/views/ContactView').then((m) => ({ default: m.ContactView }))
);
const ExamsView = lazy(() =>
  import('./components/public/views/ExamsView').then((m) => ({ default: m.ExamsView }))
);
const GalleryView = lazy(() =>
  import('./components/public/views/GalleryView').then((m) => ({ default: m.GalleryView }))
);
const MaterialsView = lazy(() =>
  import('./components/public/views/MaterialsView').then((m) => ({ default: m.MaterialsView }))
);
const NoticesView = lazy(() =>
  import('./components/public/views/NoticesView').then((m) => ({ default: m.NoticesView }))
);
const ParentsView = lazy(() =>
  import('./components/public/views/ParentsView').then((m) => ({ default: m.ParentsView }))
);
const StudentsView = lazy(() =>
  import('./components/public/views/StudentsView').then((m) => ({ default: m.StudentsView }))
);
const TeachersView = lazy(() =>
  import('./components/public/views/TeachersView').then((m) => ({ default: m.TeachersView }))
);
const WebsitesView = lazy(() =>
  import('./components/public/views/WebsitesView').then((m) => ({ default: m.WebsitesView }))
);
const GovtOrdersView = lazy(() =>
  import('./components/public/views/GovtOrdersView').then((m) => ({ default: m.GovtOrdersView }))
);
const BirthdaysView = lazy(() =>
  import('./components/public/views/BirthdaysView').then((m) => ({ default: m.BirthdaysView }))
);
const PrivacyPolicyView = lazy(() =>
  import('./components/public/views/PrivacyPolicyView').then((m) => ({ default: m.PrivacyPolicyView }))
);
const TermsView = lazy(() =>
  import('./components/public/views/TermsView').then((m) => ({ default: m.TermsView }))
);
const NotFoundView = lazy(() =>
  import('./components/public/views/NotFoundView').then((m) => ({ default: m.NotFoundView }))
);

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

function ViewLoadingFallback() {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12">
      <div className="h-44 rounded-3xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'dashboard'>('public');
  const [publicRoute, setPublicRoute] = useState<PublicPageId>(() =>
    typeof window !== 'undefined' ? resolveRouteFromPathname(window.location.pathname) : 'home'
  );

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<UserRole>('super_admin');
  const [lang, setLang] = useState<Language>('mr');
  const [darkMode, setDarkMode] = useState(false);

  const [cookieConsent, setCookieConsent] = useState<CookieConsentPreferences | null>(() => loadSavedConsent());
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  // Public portal shared state
  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [quizzes, setQuizzes] = useState<McqQuiz[]>([]);
  const [students] = useState<Student[]>([]);

  const navigatePublic = useCallback((route: PublicPageId, pushHistory = true) => {
    setPublicRoute(route);
    if (pushHistory && typeof window !== 'undefined') {
      const targetPath = getPathForRoute(route);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ route }, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPublicRoute(resolveRouteFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  const s = homeData?.settings || {};
  const teachers = homeData?.teachers || [];
  const notices = homeData?.notices || [];
  const gallery = homeData?.gallery || [];
  const stats = homeData?.stats || { totalStudents: 8, totalTeachers: 4, totalBooks: 120, totalQuizzes: 5 };
  const { whatsappChannelUrl, instagramUrl } = resolveSocialLinks(s);
  const gaMeasurementId = resolveGaMeasurementId(s);

  // Sync SEO Title, Description, Canonical & OG tags on route / mode change
  useEffect(() => {
    applySeoForRoute(publicRoute, viewMode, s.school_name);
  }, [publicRoute, viewMode, s.school_name]);

  // Consent-gated Google Analytics 4 (only tracks public views, never dashboard/admin traffic)
  useEffect(() => {
    const analyticsAllowed = Boolean(cookieConsent?.analytics) && viewMode === 'public' && !user && publicRoute !== '404';
    if (!analyticsAllowed) {
      disableAnalyticsTracking(gaMeasurementId);
      return;
    }
    if (gaMeasurementId) {
      trackPageView(getPathForRoute(publicRoute), document.title, true, gaMeasurementId);
    }
  }, [cookieConsent?.analytics, viewMode, user, publicRoute, gaMeasurementId]);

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

  return (
    <>
      {user && viewMode === 'dashboard' ? (
        <Suspense fallback={<ViewLoadingFallback />}>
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
        </Suspense>
      ) : (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans flex flex-col justify-between overflow-x-hidden selection:bg-orange-500 selection:text-white print:block print:min-h-0 print:h-auto print:overflow-visible print:bg-white print:text-slate-900">
          <div>
            <PublicHeader
              currentRoute={publicRoute}
              onRouteChange={(r) => navigatePublic(r)}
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
              <Suspense fallback={<ViewLoadingFallback />}>
                {publicRoute === 'home' && (
                  <HomeView
                    settings={s}
                    teachers={teachers}
                    notices={notices}
                    gallery={gallery}
                    stats={stats}
                    onRouteChange={(r) => navigatePublic(r)}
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
                    onStartQuiz={() => navigatePublic('materials')}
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
                {publicRoute === 'privacy' && (
                  <PrivacyPolicyView
                    settings={s}
                    onOpenCookieSettings={() => setCookieSettingsOpen(true)}
                  />
                )}
                {publicRoute === 'terms' && <TermsView settings={s} />}
                {publicRoute === '404' && <NotFoundView onRouteChange={(r) => navigatePublic(r)} />}
              </Suspense>
            </main>
          </div>

          <footer className="bg-blue-950 text-blue-100 py-6 sm:py-8 border-t border-blue-900 no-print">
            <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-4 text-xs">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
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
                    className="text-orange-300 hover:text-white font-semibold cursor-pointer"
                  >
                    प्रशासक लॉगिन
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-blue-900/80 flex flex-wrap items-center justify-center sm:justify-between gap-3 text-[11px] text-blue-200">
                <div className="flex flex-wrap items-center justify-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigatePublic('privacy')}
                    className="hover:text-white underline cursor-pointer"
                  >
                    गोपनीयता धोरण (Privacy Policy)
                  </button>
                  <button
                    type="button"
                    onClick={() => navigatePublic('terms')}
                    className="hover:text-white underline cursor-pointer"
                  >
                    अटी व शर्ती (Terms &amp; Conditions)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCookieSettingsOpen(true)}
                    className="hover:text-white underline cursor-pointer"
                  >
                    कुकी सेटिंग्ज (Cookies)
                  </button>
                  <a
                    href="/sitemap.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white underline"
                  >
                    Sitemap
                  </a>
                </div>
                <span className="text-blue-300">सुरक्षित शालेय वेब पोर्टल</span>
              </div>
            </div>
          </footer>

          <CookieConsentBanner
            consent={cookieConsent}
            forceOpen={cookieSettingsOpen}
            onCloseForceOpen={() => setCookieSettingsOpen(false)}
            onChangeConsent={(prefs) => {
              setCookieConsent(prefs);
              if (!prefs.analytics) {
                disableAnalyticsTracking(gaMeasurementId);
              }
            }}
            onNavigate={(r) => navigatePublic(r)}
          />
        </div>
      )}

      {loginOpen && (
        <Suspense fallback={null}>
          <LoginModal
            isOpen={loginOpen}
            initialRole={loginRole}
            lang={lang}
            onClose={() => setLoginOpen(false)}
            onSuccess={handleLoginSuccess}
          />
        </Suspense>
      )}
    </>
  );
}
