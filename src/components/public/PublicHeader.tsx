import { useState } from 'react';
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
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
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
} from '../../types';
import { SchoolCrest } from '../SchoolCrest';
import type { PublicPageId } from '../../utils/seo';

export type { PublicPageId };

interface PublicHeaderProps {
  currentRoute: PublicPageId;
  onRouteChange: (route: PublicPageId) => void;
  lang: Language;
  darkMode: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onOpenLogin: (role?: UserRole) => void;
  schoolName: string;
  schoolLogo: string;
  phone?: string;
}

export function PublicHeader({
  currentRoute,
  onRouteChange,
  lang,
  darkMode,
  onToggleLang,
  onToggleDark,
  onOpenLogin,
  schoolName,
  schoolLogo,
  phone,
}: PublicHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const navItems: Array<{ id: PublicPageId; label: string }> = [
    { id: 'home', label: 'मुख्यपृष्ठ' },
    { id: 'about', label: 'आमची शाळा' },
    { id: 'academics', label: 'शैक्षणिक विभाग' },
    { id: 'students', label: 'विद्यार्थी विभाग' },
    { id: 'teachers', label: 'शिक्षक विभाग' },
    { id: 'parents', label: 'पालक विभाग' },
    { id: 'exams', label: 'परीक्षा विभाग' },
    { id: 'materials', label: 'अभ्यास साहित्य' },
    { id: 'notices', label: 'सूचना फलक' },
    { id: 'gallery', label: 'फोटो गॅलरी' },
    { id: 'admissions', label: 'प्रवेश प्रक्रिया' },
    { id: 'websites', label: 'उपयुक्त वेबसाईट' },
    { id: 'orders', label: 'शासन निर्णय (GR)' },
    { id: 'birthdays', label: 'आजचे वाढदिवस' },
    { id: 'contact', label: 'संपर्क' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs no-print">
      {/* Top utility bar */}
      <div className="bg-blue-900 text-blue-100 text-xs py-1.5 px-3 sm:px-6 lg:px-8 xl:px-10">
        <div className="w-full max-w-[1920px] mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2">
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-orange-400 shrink-0" /> {phone || '+91 2438 222450'}
            </span>
            <span className="hidden sm:inline flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-orange-400" /> सिल्लोड, जि. छत्रपती संभाजीनगर
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleLang}
              className="px-2 py-0.5 rounded bg-blue-800 hover:bg-blue-700 text-xs font-semibold cursor-pointer"
            >
              {lang === 'mr' ? 'English' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              className="p-1 rounded bg-blue-800 hover:bg-blue-700 cursor-pointer"
              title="Dark/Light Mode"
              aria-label={darkMode ? 'लाइट मोड चालू करा' : 'डार्क मोड चालू करा'}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-orange-300" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenLogin('super_admin')}
              className="px-2 sm:px-2.5 py-1 rounded bg-orange-700 hover:bg-orange-800 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3 h-3 shrink-0" /> डिजिटल कार्यालय लॉगिन
            </button>
          </div>
        </div>
      </div>

      {/* Main Brand Header */}
      <div className="w-full max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onRouteChange('home')}
          className="flex items-center gap-2.5 sm:gap-3 text-left cursor-pointer group min-w-0 flex-1"
        >
          <SchoolCrest className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 group-hover:scale-105 transition-transform" logoUrl={schoolLogo} />
          <div className="min-w-0">
            <p className="text-[10px] sm:text-xs font-semibold text-blue-800 dark:text-blue-400 uppercase tracking-wide truncate">
              नॅशनल एज्युकेशन सोसायटी सिल्लोड संचलित
            </p>
            <h1 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-700 transition-colors leading-snug break-words">
              {schoolName || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
            </h1>
          </div>
        </button>

        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'मेनू बंद करा' : 'मेनू उघडा'}
            aria-expanded={mobileMenuOpen}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Desktop Navigation Bar */}
      <nav className="hidden lg:block bg-blue-950 text-white px-3 lg:px-6 xl:px-10">
        <div className="w-full max-w-[1920px] mx-auto py-1.5">
          <div className="flex flex-wrap items-center justify-center xl:justify-between gap-1 text-xs xl:text-[13px] 2xl:text-sm font-medium">
            {navItems.map((item) => {
              const active = currentRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onRouteChange(item.id)}
                  className={`px-2.5 xl:px-3 2xl:px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white font-bold shadow-xs'
                      : 'hover:bg-blue-900/80 text-blue-100 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-slate-900 text-white px-4 py-4 space-y-2 border-t border-slate-800 max-h-[80vh] overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onRouteChange(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                currentRoute === item.id ? 'bg-orange-600 text-white' : 'hover:bg-slate-800 text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
