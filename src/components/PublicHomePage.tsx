import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Layers,
  LogIn,
  MapPin,
  Menu,
  Moon,
  Phone,
  PlayCircle,
  Printer,
  Search,
  Share2,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { getGoogleDriveDirectUrl } from '../utils/drive';
import {
  GALLERY_CATEGORIES,
  MATERIAL_TYPES,
  SCHOOL_CLASSES,
  SCHOOL_SUBJECTS,
  type Exam,
  type GalleryItem,
  type Language,
  type LibraryBook,
  type McqQuiz,
  type Notice,
  type StudyMaterial,
  type Teacher,
  type UserRole,
} from '../types';
import { apiFetch } from '../utils/api';
import { formatDateDDMMYYYY } from '../utils/date';
import { PrintReportShell } from './PrintReportShell';
import { SchoolCrest } from './SchoolCrest';

interface PublicHomePageProps {
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onOpenLogin: (role?: UserRole) => void;
}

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

interface QuizQuestionClient {
  id: number;
  question_text: string;
  options: Array<{ key: string; text: string }>;
}

interface QuizResult {
  score: number;
  total_questions: number;
  percentage: number;
  review: Array<{
    id: number;
    question_text: string;
    selected: string;
    correct_option: string;
    is_correct: boolean;
    explanation: string;
    options: Record<string, string>;
  }>;
}

export function PublicHomePage({
  lang,
  darkMode,
  onToggleLang,
  onToggleDark,
  onOpenLogin,
}: PublicHomePageProps) {
  const [homeData, setHomeData] = useState<HomePayload | null>(null);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [quizzes, setQuizzes] = useState<McqQuiz[]>([]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [allMenuOpen, setAllMenuOpen] = useState(false);

  // Interactive Academic Tab: materials | library | exams | mcq
  const [academicTab, setAcademicTab] = useState<'materials' | 'library' | 'exams' | 'mcq'>('materials');
  const [matClassFilter, setMatClassFilter] = useState('सर्व');
  const [matSubjectFilter, setMatSubjectFilter] = useState('सर्व');
  const [bookSearch, setBookSearch] = useState('');

  // Gallery Filter & Lightbox
  const [galleryCategory, setGalleryCategory] = useState('सर्व');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  // MCQ Runner State
  const [activeQuiz, setActiveQuiz] = useState<McqQuiz | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestionClient[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizStudentName, setQuizStudentName] = useState('');
  const [quizStudentClass, setQuizStudentClass] = useState('इयत्ता ५ वी');
  const [quizTimeLeft, setQuizTimeLeft] = useState(0);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [quizStarted, setQuizStarted] = useState(false);

  // Online Admission Form & Tracker
  const [admForm, setAdmForm] = useState({
    student_name: '',
    dob: '',
    gender: 'मुलगा',
    applying_class: 'इयत्ता १ ली',
    parent_name: '',
    parent_mobile: '',
    address: '',
    previous_school: '',
    previous_class: '',
    documents_info: 'जन्म दाखला, आधार कार्ड, शाळा सोडल्याचा दाखला',
    document_url: '',
  });
  const [admSubmitting, setAdmSubmitting] = useState(false);
  const [admError, setAdmError] = useState('');
  const [admSuccess, setAdmSuccess] = useState<{ application_no: string; student_name: string } | null>(null);
  const [trackAppNo, setTrackAppNo] = useState('');
  const [trackResult, setTrackResult] = useState<{
    application_no: string;
    student_name: string;
    applying_class: string;
    status: string;
    remarks: string;
  } | null>(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    apiFetch<HomePayload>('/api/public/home').then(setHomeData).catch(() => {});
    apiFetch<StudyMaterial[]>('/api/public/materials').then(setMaterials).catch(() => {});
    apiFetch<LibraryBook[]>('/api/public/library').then(setBooks).catch(() => {});
    apiFetch<Exam[]>('/api/public/exams').then(setExams).catch(() => {});
    apiFetch<McqQuiz[]>('/api/public/quizzes').then(setQuizzes).catch(() => {});
  }, []);

  // Countdown timer for active MCQ exam
  useEffect(() => {
    if (!quizStarted || quizResult || quizTimeLeft <= 0) return;
    const timer = setInterval(() => {
      setQuizTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizStarted, quizResult, quizTimeLeft]);

  const s = homeData?.settings || {};

  async function startQuiz(quiz: McqQuiz) {
    try {
      const data = await apiFetch<{ quiz: McqQuiz; questions: QuizQuestionClient[] }>(
        `/api/public/quizzes/${quiz.id}`
      );
      setActiveQuiz(data.quiz);
      setQuizQuestions(data.questions);
      setQuizAnswers({});
      setQuizResult(null);
      setQuizStarted(false);
      setQuizTimeLeft((data.quiz.duration_minutes || 15) * 60);
    } catch {
      // handled silently
    }
  }

  async function handleSubmitQuiz() {
    if (!activeQuiz) return;
    try {
      const res = await apiFetch<QuizResult>(`/api/public/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          student_name: quizStudentName || 'विद्यार्थी',
          class_name: quizStudentClass,
          answers: quizAnswers,
        }),
      });
      setQuizResult(res);
      setQuizStarted(false);
    } catch {
      // ignore
    }
  }

  async function handleAdmissionSubmit(e: FormEvent) {
    e.preventDefault();
    setAdmError('');
    setAdmSubmitting(true);
    try {
      const res = await apiFetch<{ application_no: string; message: string }>('/api/admissions', {
        method: 'POST',
        body: JSON.stringify(admForm),
      });
      setAdmSuccess({ application_no: res.application_no, student_name: admForm.student_name });
    } catch (err) {
      setAdmError(err instanceof Error ? err.message : 'अर्ज सादर करताना त्रुटी आली.');
    } finally {
      setAdmSubmitting(false);
    }
  }

  async function handleDocUpload(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiFetch<{ url: string }>('/api/admissions/upload', {
        method: 'POST',
        body: fd,
      });
      setAdmForm((prev) => ({ ...prev, document_url: res.url }));
    } catch (err) {
      setAdmError(err instanceof Error ? err.message : 'कागदपत्र अपलोड होऊ शकले नाही.');
    }
  }

  async function handleTrackAdmission(e: FormEvent) {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackAppNo.trim()) return;
    try {
      const res = await apiFetch<{
        application_no: string;
        student_name: string;
        applying_class: string;
        status: string;
        remarks: string;
      }>(`/api/admissions/track/${encodeURIComponent(trackAppNo.trim())}`);
      setTrackResult(res);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'अर्ज सापडला नाही.');
    }
  }

  function shareNoticeWhatsApp(notice: Notice) {
    const schoolTitle = s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
    const text = `*${schoolTitle}*\n📢 *${notice.title}*\n📅 दिनांक: ${formatDateDDMMYYYY(notice.notice_date)}\n\n${notice.content}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  const filteredMaterials = materials.filter((m) => {
    if (matClassFilter !== 'सर्व' && m.class_name !== matClassFilter) return false;
    if (matSubjectFilter !== 'सर्व' && m.subject !== matSubjectFilter) return false;
    return true;
  });

  const filteredBooks = books.filter((b) => {
    if (!bookSearch.trim()) return true;
    const q = bookSearch.toLowerCase();
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.subject.toLowerCase().includes(q)
    );
  });

  const filteredGallery = (homeData?.gallery || []).filter(
    (g) => galleryCategory === 'सर्व' || g.category === galleryCategory
  );

  const MENU_ITEMS = [
    { label: lang === 'mr' ? 'मुख्यपृष्ठ' : 'Home', href: '#home' },
    { label: lang === 'mr' ? 'आमची शाळा' : 'About School', href: '#about' },
    { label: lang === 'mr' ? 'शैक्षणिक विभाग' : 'Academics', href: '#academics' },
    { label: lang === 'mr' ? 'विद्यार्थी विभाग' : 'Student Portal', action: () => onOpenLogin('student') },
    { label: lang === 'mr' ? 'शिक्षक विभाग' : 'Teachers', href: '#teachers' },
    { label: lang === 'mr' ? 'पालक विभाग' : 'Parent Portal', action: () => onOpenLogin('parent') },
    { label: lang === 'mr' ? 'परीक्षा विभाग' : 'Exams & PAT', href: '#academics', onClick: () => setAcademicTab('exams') },
    { label: lang === 'mr' ? 'अभ्यास साहित्य' : 'Study Material', href: '#academics', onClick: () => setAcademicTab('materials') },
    { label: lang === 'mr' ? 'सूचना फलक' : 'Notice Board', href: '#notices' },
    { label: lang === 'mr' ? 'फोटो गॅलरी' : 'Gallery', href: '#gallery' },
    { label: lang === 'mr' ? 'प्रवेश प्रक्रिया' : 'Admissions', href: '#admissions' },
    { label: lang === 'mr' ? 'संपर्क' : 'Contact', href: '#contact' },
  ];

  const STATUS_LABELS: Record<string, string> = {
    pending: 'पडताळणी प्रलंबित (Pending)',
    approved: 'मंजूर (Approved)',
    enrolled: 'प्रवेश निश्चित (Enrolled)',
    rejected: 'अस्वीकृत (Rejected)',
  };

  return (
    <div id="home" className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Single-Row Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title + Crest */}
          <a href="#home" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 min-w-0">
            <SchoolCrest className="w-9 h-9 shrink-0" logoUrl={s.school_logo} />
            <span className="text-base sm:text-lg font-bold tracking-tight text-blue-950 dark:text-white truncate max-w-[260px] sm:max-w-xs">
              {lang === 'mr'
                ? s.school_name || 'नॅशनल मराठी विद्यालय'
                : s.school_name_en || 'National Marathi Vidyalaya'}
            </span>
          </a>

          {/* Zone 2: 5 concise single-line nav links + All-12 Menu Dropdown */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-300">
            <a href="#about" className="hover:text-blue-800 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0">
              {lang === 'mr' ? 'आमची शाळा' : 'About'}
            </a>
            <a href="#academics" className="hover:text-blue-800 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0">
              {lang === 'mr' ? 'अभ्यास व परीक्षा' : 'Academics'}
            </a>
            <a href="#notices" className="hover:text-blue-800 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0">
              {lang === 'mr' ? 'सूचना फलक' : 'Notices'}
            </a>
            <a href="#admissions" className="hover:text-blue-800 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0">
              {lang === 'mr' ? 'प्रवेश प्रक्रिया' : 'Admissions'}
            </a>
            <div className="relative">
              <button
                type="button"
                onClick={() => setAllMenuOpen(!allMenuOpen)}
                className="flex items-center gap-1 hover:text-blue-800 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{lang === 'mr' ? 'सर्व विभाग' : 'All Menus'}</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {allMenuOpen && (
                <div
                  onMouseLeave={() => setAllMenuOpen(false)}
                  className="absolute right-0 mt-3 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50"
                >
                  {MENU_ITEMS.map((item) =>
                    item.action ? (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setAllMenuOpen(false);
                          item.action!();
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ) : (
                      <a
                        key={item.label}
                        href={item.href}
                        onClick={() => {
                          setAllMenuOpen(false);
                          item.onClick?.();
                        }}
                        className="block px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800"
                      >
                        {item.label}
                      </a>
                    )
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: 1 Primary CTA (+ mobile hamburger) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLogin('super_admin')}
              className="px-4 py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{lang === 'mr' ? 'पोर्टल लॉगिन' : 'Portal Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="मेनू"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 grid grid-cols-2 gap-2">
            {MENU_ITEMS.map((item) =>
              item.action ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.action!();
                  }}
                  className="text-left px-3 py-2.5 rounded-lg text-sm font-medium bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  {item.label}
                </button>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    item.onClick?.();
                  }}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                >
                  {item.label}
                </a>
              )
            )}
          </div>
        )}
      </header>

      {/* Secondary Quick Toolbar (Language + Theme + Role Portals) */}
      <div className="bg-blue-950 text-blue-100 text-xs border-b border-blue-900 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-blue-200">
            <span>{s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र'}</span>
            <span aria-hidden="true">·</span>
            <span>स्थापना: {s.established_year || '१९८६'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">UDISE: {s.udise_code || '27190800105'}</span>
            {s.academic_year && (
              <>
                <span aria-hidden="true">·</span>
                <span>वर्ष: {s.academic_year}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenLogin('teacher')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              शिक्षक पोर्टल
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLogin('parent')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              पालक पोर्टल
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLogin('student')}
              className="hover:text-white underline-offset-4 hover:underline cursor-pointer whitespace-nowrap"
            >
              विद्यार्थी पोर्टल
            </button>
            <button
              type="button"
              onClick={onToggleLang}
              className="ml-2 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
            >
              {lang === 'mr' ? 'English' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="थीम बदला"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* HERO BANNER SECTION (Items 1-4: Logo, Full Name, Banner, School Building Image) */}
      <section className="relative bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 tracking-wide mb-3">
              {s.tagline || 'ज्ञान, संस्कार आणि प्रगतीचे केंद्र'} · {s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर'}
            </p>
            <h1
              className="font-bold text-blue-950 dark:text-white leading-tight mb-4"
              style={{ fontSize: 'clamp(2rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              {s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-7 max-w-xl">
              {s.welcome_message ||
                'सिल्लोड तालुक्यातील अग्रगण्य मराठी माध्यमाची शाळा. डिजिटल हजेरी, PAT परीक्षा मूल्यांकन, ई-ग्रंथालय, ऑनलाइन सराव चाचण्या आणि पालक-शिक्षक थेट संवादासह परिपूर्ण स्मार्ट डिजिटल शालेय कार्यालय.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#admissions"
                className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                ऑनलाइन प्रवेश अर्ज करा
              </a>
              <button
                type="button"
                onClick={() => onOpenLogin('super_admin')}
                className="px-6 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                प्रशासक / शिक्षक लॉगिन
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-900 to-slate-900">
              <img
                src={getGoogleDriveDirectUrl(s.hero_image || '/src/assets/images/school_building_hero_1796319757934.jpg')}
                alt="नॅशनल मराठी विद्यालय, सिल्लोड इमारत"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="text-xs text-orange-300 font-medium">शाळेची मुख्य इमारत व प्रांगण</p>
                  <p className="text-base font-semibold">इयत्ता १ ली ते १० वी · मराठी माध्यम</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Quantitative Proof Bar below Hero Split */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-blue-900 dark:text-blue-400 tabular-nums font-poppins">
                {homeData?.stats.totalStudents ?? 0}+
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">नोंदणीकृत विद्यार्थी (डिजिटल डेटाबेस)</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-blue-900 dark:text-blue-400 tabular-nums font-poppins">
                {homeData?.stats.totalTeachers ?? 0}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">तज्ज्ञ व अनुभवी शिक्षक वृंद</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-orange-600 dark:text-orange-400 tabular-nums font-poppins">
                {homeData?.stats.totalBooks ?? 0}+
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">डिजिटल ग्रंथालय पुस्तके</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-blue-900 dark:text-blue-400 tabular-nums font-poppins">
                १००%
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">PAT आधारित डिजिटल प्रगती विश्लेषण</p>
            </div>
          </div>
        </div>
      </section>

      {/* WELCOME + PRINCIPAL MESSAGE + HISTORY + VISION/MISSION (Items 5-10) */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12 no-print">
        {/* Principal Message & Welcome */}
        <div className="grid lg:grid-cols-12 gap-8 items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10">
          <div className="lg:col-span-4 flex flex-col items-center text-center">
            <div className="w-44 h-44 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 mb-4">
              <img
                src={getGoogleDriveDirectUrl(s.principal_image || '/src/assets/images/principal_portrait_1796319759327.jpg')}
                alt="मुख्याध्यापक"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {s.principal_name || 'श्रीमती डॉ. सरिता देशमुख'}
            </h3>
            <p className="text-xs text-orange-600 dark:text-orange-400 font-medium mt-0.5">
              मुख्याध्यापक · {s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {s.principal_qualification || 'एम.ए., एम.एड., पीएच.डी.'}
            </p>
          </div>
          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs font-semibold text-blue-800 dark:text-blue-400">
              ०१. स्वागत व मुख्याध्यापकांचा संदेश
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {s.welcome_title || 'नॅशनल मराठी विद्यालय, सिल्लोड मध्ये आपले सहर्ष स्वागत आहे'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {s.principal_message}
            </p>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid sm:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-bold text-blue-900 dark:text-blue-300 mb-1">शाळेचे ध्येय (Vision)</h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{s.vision_text}</p>
              </div>
              <div>
                <h4 className="text-sm font-bold text-orange-600 dark:text-orange-400 mb-1">शाळेची उद्दिष्टे (Mission)</h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{s.mission_text}</p>
              </div>
            </div>
          </div>
        </div>

        {/* History, Features, Activities */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <p className="text-xs font-semibold text-orange-600 mb-2">०२. गौरवशाली परंपरा</p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">शाळेचा इतिहास</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.history_text}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">०३. आधुनिक सुविधा</p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">शाळेची वैशिष्ट्ये</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {(s.features_text
                ? s.features_text.split('\n').map((l) => l.trim()).filter(Boolean)
                : [
                    'डिजिटल हजेरी आणि पालकांसाठी तत्काळ सूचना प्रणाली',
                    'PAT प्रथम व द्वितीय सत्र अचूक प्रगती विश्लेषण',
                    'सुसज्ज विज्ञान प्रयोगशाळा, संगणक कक्ष व ई-ग्रंथालय',
                    'विद्यार्थ्यांसाठी ऑनलाइन MCQ सराव परीक्षा सुविधा',
                    'सुरक्षित परिसर आणि अनुभवी शिक्षक मार्गदर्शन',
                  ]
              ).map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <p className="text-xs font-semibold text-orange-600 mb-2">०४. सर्वांगीण विकास</p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-3">शैक्षणिक उपक्रम</h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              {(s.activities_text
                ? s.activities_text.split('\n').map((l) => l.trim()).filter(Boolean)
                : [
                    'पूर्व उच्च प्राथमिक व माध्यमिक शिष्यवृत्ती (Scholarship) वर्ग',
                    'जिल्हास्तरीय विज्ञान प्रदर्शन व गणित ऑलिम्पियाड',
                    'मराठी वाचन प्रेरणा दिन, वक्तृत्व व निबंध स्पर्धा',
                    'वार्षिक क्रीडा महोत्सव, कबड्डी, खो-खो व योगासने',
                    'वृक्षारोपण, स्वच्छता अभियान व शैक्षणिक सहली',
                  ]
              ).map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* TEACHERS & STUDENT ACHIEVEMENTS (Items 11-12) */}
      <section id="teachers" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-14 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold text-orange-600 mb-1">मार्गदर्शक शिक्षक वृंद</p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">शाळेतील शिक्षकांची माहिती</h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenLogin('teacher')}
                className="text-sm font-semibold text-blue-800 dark:text-blue-400 hover:underline cursor-pointer"
              >
                शिक्षक पोर्टल लॉगिन →
              </button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {(homeData?.teachers || []).map((t) => {
                let classes: string[] = [];
                let subjects: string[] = [];
                try {
                  classes = JSON.parse(t.assigned_classes);
                  subjects = JSON.parse(t.assigned_subjects);
                } catch {}
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-16 h-16 rounded-xl bg-blue-900 text-white font-bold flex items-center justify-center text-lg mb-3 overflow-hidden border border-slate-200 dark:border-slate-700">
                        {t.photo_url ? (
                          <img
                            src={t.photo_url}
                            alt={t.full_name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          t.full_name.charAt(0)
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.full_name}</h3>
                      <p className="text-xs font-medium text-orange-600 dark:text-orange-400 mt-0.5">{t.designation}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{t.qualification}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">{t.bio}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <p>विषय: {subjects.join(', ') || 'सर्व विषय'}</p>
                      <p className="mt-0.5">इयत्ता: {classes.join(', ') || 'नियुक्त वर्ग'}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Student Achievements */}
          <div className="pt-8 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-blue-800 dark:text-blue-400 mb-1">गुणवत्तेचा अभिमान</p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">विद्यार्थ्यांचे यश</h2>
            <div className="grid sm:grid-cols-3 gap-5">
              {(s.achievements_text
                ? s.achievements_text
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line) => {
                      const [title, ...rest] = line.split('|');
                      return { title: (title || '').trim(), desc: rest.join('|').trim() };
                    })
                : [
                    {
                      title: 'SSC बोर्ड परीक्षा १००% निकाल',
                      desc: 'इयत्ता १० वीच्या बोर्ड परीक्षेत १५ विद्यार्थ्यांनी ९०% पेक्षा अधिक गुण मिळवून सिल्लोड तालुक्यात प्रथम क्रमांक पटकावला.',
                    },
                    {
                      title: 'शिष्यवृत्ती व NMMS गुणवत्ता यादी',
                      desc: 'इयत्ता ५ वी व ८ वीच्या शासकीय शिष्यवृत्ती परीक्षेत १२ विद्यार्थी जिल्हा गुणवत्ता यादीत पात्र ठरले.',
                    },
                    {
                      title: 'विभागीय विज्ञान व क्रीडा स्पर्धा',
                      desc: 'छत्रपती संभाजीनगर जिल्हास्तरीय विज्ञान प्रदर्शनात सौरऊर्जा प्रकल्पास प्रथम पारितोषिक व कबड्डी संघास सुवर्णपदक.',
                    },
                  ]
              ).map((ach, idx) => {
                const Icon = idx % 3 === 0 ? Award : idx % 3 === 1 ? GraduationCap : Layers;
                const iconColor = idx % 3 === 1 ? 'text-blue-700 dark:text-blue-400' : 'text-orange-600';
                return (
                  <div key={idx} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                    <Icon className={`w-6 h-6 ${iconColor} mb-2`} />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{ach.title}</h3>
                    {ach.desc && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{ach.desc}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ACADEMICS HUB: Study Material, Digital Library, Exam Schedule, Online MCQ Test */}
      <section id="academics" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 no-print">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold text-orange-600 mb-1">विद्यार्थी शिक्षण दालन</p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              अभ्यास साहित्य, ग्रंथालय, परीक्षा व ऑनलाइन MCQ चाचणी
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl">
            {[
              { id: 'materials', label: 'अभ्यास साहित्य' },
              { id: 'library', label: 'डिजिटल ग्रंथालय' },
              { id: 'exams', label: 'परीक्षा वेळापत्रक' },
              { id: 'mcq', label: 'ऑनलाइन MCQ परीक्षा' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAcademicTab(tab.id as typeof academicTab)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  academicTab === tab.id
                    ? 'bg-blue-800 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Study Materials */}
        {academicTab === 'materials' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="flex flex-wrap gap-3 mb-6">
              <select
                value={matClassFilter}
                onChange={(e) => setMatClassFilter(e.target.value)}
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="सर्व">सर्व इयत्ता</option>
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={matSubjectFilter}
                onChange={(e) => setMatSubjectFilter(e.target.value)}
                className="px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="सर्व">सर्व विषय</option>
                {SCHOOL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            {filteredMaterials.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">निवडलेल्या इयत्तेसाठी सध्या अभ्यास साहित्य उपलब्ध नाही.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMaterials.map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {m.class_name} · {m.subject} · {MATERIAL_TYPES[m.material_type] || m.material_type}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">{m.title}</h3>
                      {m.chapter && <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">घटक: {m.chapter}</p>}
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{m.description}</p>
                    </div>
                    {m.url_or_file && (
                      <a
                        href={m.url_or_file}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        साहित्य पहा / डाउनलोड करा
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Digital Library */}
        {academicTab === 'library' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            <div className="relative max-w-md mb-6">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="पुस्तकाचे नाव, लेखक किंवा विषय शोधा..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredBooks.map((b) => (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                >
                  <div>
                    <BookOpen className="w-5 h-5 text-orange-600 mb-2" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{b.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">लेखक: {b.author}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {b.subject} · {b.class_name} · {b.category}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500 tabular-nums">डाउनलोड: {b.downloads}</span>
                    {b.file_url && (
                      <a
                        href={b.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => apiFetch(`/api/public/library/${b.id}/download`, { method: 'POST' }).catch(() => {})}
                        className="font-semibold text-blue-800 dark:text-blue-400 inline-flex items-center gap-1 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" /> वाचा
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Exam Schedule */}
        {academicTab === 'exams' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-3 px-3">परीक्षेचे नाव</th>
                  <th className="py-3 px-3">प्रकार</th>
                  <th className="py-3 px-3">इयत्ता</th>
                  <th className="py-3 px-3">विषय</th>
                  <th className="py-3 px-3">दिनांक</th>
                  <th className="py-3 px-3">वेळ व सूचना</th>
                  <th className="py-3 px-3 text-right">एकूण गुण</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-3 font-semibold">{ex.title}</td>
                    <td className="py-3 px-3 text-xs text-orange-600 font-medium">{ex.exam_type}</td>
                    <td className="py-3 px-3">{ex.class_name}</td>
                    <td className="py-3 px-3">{ex.subject}</td>
                    <td className="py-3 px-3 tabular-nums font-mono-num">{formatDateDDMMYYYY(ex.exam_date)}</td>
                    <td className="py-3 px-3 text-xs text-slate-500">{ex.schedule_note || 'सकाळी १०:३०'}</td>
                    <td className="py-3 px-3 text-right font-mono-num">
                      {ex.max_marks + ex.oral_max_marks + ex.internal_max_marks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Interactive Online MCQ Quiz */}
        {academicTab === 'mcq' && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            {!activeQuiz ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {quizzes.map((q) => (
                  <div
                    key={q.id}
                    className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs text-orange-600 font-semibold">
                        {q.class_name} · {q.subject}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">{q.title}</h3>
                      <p className="text-xs text-slate-500 mt-2 tabular-nums">
                        प्रश्न: {q.question_count || 0} · वेळ: {q.duration_minutes} मिनिटे
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startQuiz(q)}
                      className="mt-4 w-full py-2 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      चाचणी सुरू करा
                    </button>
                  </div>
                ))}
              </div>
            ) : quizResult ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">{activeQuiz.title} — निकाल</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      विद्यार्थी: {quizStudentName || 'विद्यार्थी'} · {quizStudentClass}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-800 dark:text-blue-400 tabular-nums">
                      {quizResult.score} / {quizResult.total_questions} ({quizResult.percentage}%)
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveQuiz(null)}
                      className="mt-1 text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                    >
                      इतर चाचण्या पहा
                    </button>
                  </div>
                </div>
                <div className="space-y-4">
                  {quizResult.review.map((r, i) => (
                    <div
                      key={r.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                    >
                      <p className="text-sm font-semibold mb-2">
                        {i + 1}. {r.question_text}
                      </p>
                      <p className={`text-xs font-semibold ${r.is_correct ? 'text-green-600' : 'text-red-600'}`}>
                        तुमचे उत्तर: {r.selected ? `${r.selected}) ${r.options[r.selected]}` : 'निवडले नाही'} · योग्य उत्तर: {r.correct_option}) {r.options[r.correct_option]}
                      </p>
                      {r.explanation && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5">स्पष्टीकरण: {r.explanation}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : !quizStarted ? (
              <div className="max-w-md mx-auto space-y-4 py-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{activeQuiz.title}</h3>
                <p className="text-xs text-slate-500">
                  एकूण प्रश्न: {quizQuestions.length} · वेळ: {activeQuiz.duration_minutes} मिनिटे. वेळ संपल्यावर परीक्षा आपोआप सबमिट होईल.
                </p>
                <input
                  type="text"
                  value={quizStudentName}
                  onChange={(e) => setQuizStudentName(e.target.value)}
                  placeholder="तुमचे पूर्ण नाव प्रविष्ट करा"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <select
                  value={quizStudentClass}
                  onChange={(e) => setQuizStudentClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {SCHOOL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setQuizStarted(true)}
                    disabled={!quizStudentName.trim()}
                    className="flex-1 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    परीक्षा सुरू करा
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveQuiz(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
                  >
                    मागे जा
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-bold text-base">{activeQuiz.title}</h3>
                  <div className="flex items-center gap-2 text-sm font-bold text-orange-600 tabular-nums">
                    <Clock className="w-4 h-4" />
                    <span>
                      {String(Math.floor(quizTimeLeft / 60)).padStart(2, '0')}:
                      {String(quizTimeLeft % 60).padStart(2, '0')}
                    </span>
                  </div>
                </div>
                {quizQuestions.map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold mb-3">
                      प्रश्न {idx + 1}. {q.question_text}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt) => (
                        <label
                          key={opt.key}
                          className={`flex items-center gap-2.5 p-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                            quizAnswers[String(q.id)] === opt.key
                              ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 font-semibold'
                              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={quizAnswers[String(q.id)] === opt.key}
                            onChange={() => setQuizAnswers((prev) => ({ ...prev, [String(q.id)]: opt.key }))}
                          />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  परीक्षा सबमिट करा व निकाल पहा
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* NOTICE BOARD SECTION (Item 13) */}
      <section id="notices" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-14 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-orange-600 mb-1">ताज्या घडामोडी</p>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">नवीन सूचना फलक</h2>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {(homeData?.notices || []).map((n) => (
              <div
                key={n.id}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateDDMMYYYY(n.notice_date)} · {n.target_class} {n.is_important ? '· महत्त्वाची सूचना' : ''}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">{n.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{n.content}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500">जारीकर्ता: {n.created_by || 'मुख्याध्यापक'}</span>
                  <button
                    type="button"
                    onClick={() => shareNoticeWhatsApp(n)}
                    className="inline-flex items-center gap-1 font-semibold text-green-700 dark:text-green-400 hover:underline cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp शेअर
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ONLINE ADMISSION PROCESS & TRACKER (Item 14) */}
      <section id="admissions" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="no-print mb-6">
          <p className="text-xs font-semibold text-orange-600 mb-1">नवीन शैक्षणिक वर्ष</p>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">ऑनलाइन प्रवेश प्रक्रिया</h2>
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
            {admSuccess ? (
              <div className="space-y-6">
                <PrintReportShell title="ऑनलाइन प्रवेश अर्ज पावती" subtitle={`अर्ज क्र.: ${admSuccess.application_no}`} showSignatures={false}>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-green-700 font-bold text-base no-print">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>प्रवेश अर्ज यशस्वीरित्या सादर झाला!</span>
                    </div>
                    <table className="w-full text-sm border border-slate-300">
                      <tbody>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50 w-44">अर्ज क्रमांक</td>
                          <td className="p-2.5 font-mono-num font-bold">{admSuccess.application_no}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">विद्यार्थ्याचे नाव</td>
                          <td className="p-2.5">{admForm.student_name}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">जन्मतारीख / लिंग</td>
                          <td className="p-2.5 tabular-nums">{formatDateDDMMYYYY(admForm.dob)} · {admForm.gender}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">प्रवेश इयत्ता</td>
                          <td className="p-2.5">{admForm.applying_class}</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">पालकांचे नाव व मोबाईल</td>
                          <td className="p-2.5">{admForm.parent_name} ({admForm.parent_mobile})</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">पत्ता</td>
                          <td className="p-2.5">{admForm.address}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </PrintReportShell>
                <div className="flex gap-3 no-print">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> प्रवेश अर्ज PDF प्रिंट करा
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdmSuccess(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
                  >
                    नवीन अर्ज भरा
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAdmissionSubmit} className="space-y-4 no-print">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">प्रवेश अर्ज नोंदणी</h3>
                {admError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">
                    {admError}
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">विद्यार्थ्याचे पूर्ण नाव *</label>
                    <input
                      type="text"
                      required
                      value={admForm.student_name}
                      onChange={(e) => setAdmForm({ ...admForm, student_name: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">जन्मतारीख *</label>
                    <input
                      type="date"
                      required
                      value={admForm.dob}
                      onChange={(e) => setAdmForm({ ...admForm, dob: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">लिंग</label>
                    <select
                      value={admForm.gender}
                      onChange={(e) => setAdmForm({ ...admForm, gender: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="मुलगा">मुलगा</option>
                      <option value="मुलगी">मुलगी</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">प्रवेश घ्यायची इयत्ता *</label>
                    <select
                      value={admForm.applying_class}
                      onChange={(e) => setAdmForm({ ...admForm, applying_class: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {SCHOOL_CLASSES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">पालकांचे पूर्ण नाव *</label>
                    <input
                      type="text"
                      required
                      value={admForm.parent_name}
                      onChange={(e) => setAdmForm({ ...admForm, parent_name: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">पालकांचा मोबाईल क्रमांक (१० अंकी) *</label>
                    <input
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      value={admForm.parent_mobile}
                      onChange={(e) => setAdmForm({ ...admForm, parent_mobile: e.target.value })}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">मागील शाळेचे नाव</label>
                    <input
                      type="text"
                      value={admForm.previous_school}
                      onChange={(e) => setAdmForm({ ...admForm, previous_school: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">मागील इयत्ता</label>
                    <input
                      type="text"
                      value={admForm.previous_class}
                      onChange={(e) => setAdmForm({ ...admForm, previous_class: e.target.value })}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">संपूर्ण पत्ता *</label>
                  <input
                    type="text"
                    required
                    value={admForm.address}
                    onChange={(e) => setAdmForm({ ...admForm, address: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">कागदपत्रे अपलोड (PDF/JPG/PNG - पर्यायी)</label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleDocUpload(f);
                    }}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-800 file:font-semibold"
                  />
                  {admForm.document_url && (
                    <p className="text-xs text-green-600 mt-1">कागदपत्र यशस्वीरित्या अपलोड झाले.</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={admSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold cursor-pointer"
                >
                  {admSubmitting ? 'सादर होत आहे...' : 'प्रवेश अर्ज सादर करा'}
                </button>
              </form>
            )}
          </div>

          {/* Admission Tracker & Info */}
          <div className="lg:col-span-4 space-y-6 no-print">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">प्रवेश अर्जाची स्थिती तपासा</h3>
              <p className="text-xs text-slate-500 mb-4">तुमचा अर्ज क्रमांक (उदा. ADM-2026-1234) टाकून अर्जाची सद्यस्थिती पहा.</p>
              <form onSubmit={handleTrackAdmission} className="space-y-3">
                <input
                  type="text"
                  value={trackAppNo}
                  onChange={(e) => setTrackAppNo(e.target.value)}
                  placeholder="अर्ज क्रमांक प्रविष्ट करा"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold cursor-pointer"
                >
                  स्थिती पहा
                </button>
              </form>
              {trackError && <p className="mt-3 text-xs text-red-600">{trackError}</p>}
              {trackResult && (
                <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <p className="font-bold">{trackResult.student_name}</p>
                  <p>अर्ज क्र.: {trackResult.application_no}</p>
                  <p>इयत्ता: {trackResult.applying_class}</p>
                  <p className="font-semibold text-blue-700 dark:text-blue-400">
                    स्थिती: {STATUS_LABELS[trackResult.status] || trackResult.status}
                  </p>
                  {trackResult.remarks && <p className="text-slate-500">शेरा: {trackResult.remarks}</p>}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-xs text-slate-600 dark:text-slate-300 space-y-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">आवश्यक कागदपत्रे</h4>
              <p>• विद्यार्थ्याचा जन्म दाखला (Birth Certificate)</p>
              <p>• मागील शाळेचा सोडल्याचा दाखला (LC / TC)</p>
              <p>• विद्यार्थ्याचे व पालकांचे आधार कार्ड</p>
              <p>• पासपोर्ट आकाराचे २ फोटो</p>
            </div>
          </div>
        </div>
      </section>

      {/* PHOTO & VIDEO GALLERY (Items 15-16) */}
      <section id="gallery" className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-14 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-orange-600 mb-1">शाळेतील आठवणी</p>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">फोटो व व्हिडिओ गॅलरी</h2>
            </div>
            <select
              value={galleryCategory}
              onChange={(e) => setGalleryCategory(e.target.value)}
              className="px-3.5 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="सर्व">सर्व विभाग</option>
              {GALLERY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredGallery.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setLightboxItem(g)}
                className="group text-left rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer"
              >
                <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800 relative overflow-hidden">
                  {g.media_type === 'video' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-blue-950 text-white p-4">
                      <PlayCircle className="w-10 h-10 text-orange-400 mb-2" />
                      <span className="text-xs text-center">व्हिडिओ पहा</span>
                    </div>
                  ) : (
                    <img
                      src={g.media_url}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}
                </div>
                <div className="p-3.5">
                  <p className="text-xs text-slate-500">{g.category} · {formatDateDDMMYYYY(g.event_date)}</p>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">{g.title}</h3>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT INFO & SCHOOL MAP (Items 17-18) */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 no-print">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-xs font-semibold text-orange-600">शाळा कार्यालय</p>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">संपर्क माहिती</h2>
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-1" />
                  <span>{s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२'}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="tabular-nums">{s.phone || '+91 2438 222450 / +91 98230 11223'}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{s.email || 'info@rmvsillod.edu.in'}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>{s.office_hours || 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ५:००'}</span>
                </p>
              </div>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">
                शाळा प्रशासक किंवा शिक्षकांसाठी थेट पोर्टल प्रवेश:
              </p>
              <button
                type="button"
                onClick={() => onOpenLogin('super_admin')}
                className="mt-2 px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold cursor-pointer"
              >
                डिजिटल कार्यालय लॉगिन
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[320px] bg-slate-200 dark:bg-slate-800">
            <iframe
              title="नॅशनल मराठी विद्यालय, सिल्लोड नकाशा"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(s.map_query || 'Sillod, Chhatrapati Sambhajinagar, Maharashtra')}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
              className="w-full h-full min-h-[320px] border-0"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-blue-950 text-blue-200 py-8 border-t border-blue-900 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5">
            <SchoolCrest className="w-7 h-7" logoUrl={s.school_logo} />
            <span>
              © {new Date().getFullYear()} {s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'} ·{' '}
              {s.location || 'जि. छत्रपती संभाजीनगर, महाराष्ट्र'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>Website developed by Sahil Mirza · 9011133698</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenLogin('super_admin')}
              className="text-orange-300 hover:text-white cursor-pointer"
            >
              प्रशासक लॉगिन
            </button>
          </div>
        </div>
      </footer>

      {/* Gallery Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="max-w-3xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold">{lightboxItem.title}</h3>
                <p className="text-xs text-slate-500">{lightboxItem.category} · {formatDateDDMMYYYY(lightboxItem.event_date)}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              {lightboxItem.media_type === 'video' ? (
                <a
                  href={lightboxItem.media_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-12 text-white flex flex-col items-center gap-3 hover:text-orange-400"
                >
                  <PlayCircle className="w-16 h-16" />
                  <span className="text-sm underline">व्हिडिओ नवीन टॅबमध्ये पहा</span>
                </a>
              ) : (
                <img
                  src={lightboxItem.media_url}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[70vh] w-auto object-contain"
                />
              )}
            </div>
            {lightboxItem.description && (
              <p className="p-4 text-xs text-slate-600 dark:text-slate-300">{lightboxItem.description}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
