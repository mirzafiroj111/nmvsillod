import { useEffect, useState } from 'react';
import { Award, BookOpen, Cake, Calendar, ChevronLeft, ChevronRight, Sparkles, User, Users } from 'lucide-react';
import type { GalleryItem, Notice, Teacher } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';
import { getGoogleDriveDirectUrl } from '../../../utils/drive';
import type { PublicPageId } from '../PublicHeader';
import { GREETING_BANNER_THEMES, parseGreetingBanners } from './BirthdaysView';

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

interface HomeViewProps {
  settings: Record<string, string>;
  teachers: Teacher[];
  notices: Notice[];
  gallery: GalleryItem[];
  stats: { totalStudents: number; totalTeachers: number; totalBooks: number; totalQuizzes: number };
  onRouteChange: (route: PublicPageId) => void;
  onOpenLogin: (role?: 'super_admin' | 'principal' | 'teacher' | 'parent' | 'student') => void;
}

export function HomeView({
  settings: s,
  notices,
  gallery,
  stats,
  onRouteChange,
}: HomeViewProps) {
  const heroImg = s.hero_image || '/src/assets/images/school_building_hero_1796319757934.jpg';
  const committeeMembers = parseCommittee(s.sanstha_committee).filter((m) => m.name || m.photo_url);
  const homeGreetingBanners = parseGreetingBanners(s.greeting_banners).filter(
    (b) => b.is_active && b.show_on_home && b.person_name.trim()
  );

  // Slideshow state for photo gallery / banner
  const [currentSlide, setCurrentSlide] = useState(0);
  const slideItems = gallery.length > 0 ? gallery : [
    { id: 1, title: 'शाळेची मुख्य इमारत', category: 'परिसर', media_type: 'photo', media_url: heroImg, event_date: '२०२६' },
  ];

  useEffect(() => {
    if (slideItems.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideItems.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slideItems.length]);

  return (
    <div className="space-y-16 pb-16 font-poppins">
      {/* Hero Section with Vibrant Emerald/Indigo/Orange Gradient & Larger School Name */}
      <section className="relative bg-gradient-to-tr from-indigo-950 via-blue-900 to-emerald-950 text-white overflow-hidden py-20 lg:py-28 shadow-2xl">
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:20px_20px]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/25 border border-orange-400/40 text-orange-300 text-xs font-bold uppercase tracking-widest shadow-xs">
              {s.tagline || 'ज्ञान, संस्कार आणि प्रगतीचे केंद्र'}
            </div>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-wide leading-tight text-white drop-shadow-md font-khand">
              {s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
            </h1>
            <p className="text-blue-100 text-base sm:text-lg leading-relaxed max-w-2xl font-light">
              {s.welcome_message ||
                'सिल्लोड तालुक्यातील अग्रगण्य मराठी माध्यमाची शाळा म्हणून आम्ही विद्यार्थ्यांच्या सर्वांगीण विकासासाठी कटिबद्ध आहोत.'}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <button
                type="button"
                onClick={() => onRouteChange('admissions')}
                className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold shadow-xl shadow-orange-950/40 flex items-center gap-2.5 cursor-pointer transition-all hover:scale-105"
              >
                <Users className="w-5 h-5" /> प्रवेश प्रक्रिया सुरू · अर्ज करा
              </button>
              <button
                type="button"
                onClick={() => onRouteChange('about')}
                className="px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold flex items-center gap-2 cursor-pointer backdrop-blur-md transition-all hover:bg-white/25"
              >
                आमच्याबद्दल जाणून घ्या <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white/25 aspect-[4/3] bg-slate-900 group">
              <img
                src={getGoogleDriveDirectUrl(slideItems[currentSlide]?.media_url || heroImg)}
                alt="School Slide"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-between p-6">
                <div className="flex justify-end">
                  <span className="px-3 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-[11px] font-bold">
                    {currentSlide + 1} / {slideItems.length}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-semibold text-orange-400">{slideItems[currentSlide]?.category || 'परिसर'}</p>
                  <h3 className="text-base font-bold text-white line-clamp-1">{slideItems[currentSlide]?.title || 'नॅशनल मराठी विद्यालय'}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev - 1 + slideItems.length) % slideItems.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentSlide((prev) => (prev + 1) % slideItems.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/40 hover:bg-black/70 text-white backdrop-blur-md cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-12 relative z-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/15 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">{stats.totalStudents}+</p>
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">नोंदणीकृत विद्यार्थी</p>
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-2xl bg-orange-500/15 text-orange-600 flex items-center justify-center shrink-0">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">{stats.totalTeachers}+</p>
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">अनुभवी शिक्षकवृंद</p>
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-7 h-7" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">{stats.totalBooks}+</p>
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">ई-ग्रंथालय पुस्तके</p>
            </div>
          </div>
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-2xl flex items-center gap-4 transition-transform hover:-translate-y-1">
            <div className="w-14 h-14 rounded-2xl bg-purple-500/15 text-purple-600 flex items-center justify-center shrink-0">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <p className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">100%</p>
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">गुणवत्तापूर्ण निकाल</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pinned Greeting Banners (Admin Controlled) */}
      {homeGreetingBanners.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold text-orange-600 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> विशेष शुभेच्छा संदेश
            </p>
            <button
              type="button"
              onClick={() => onRouteChange('birthdays')}
              className="text-xs font-bold text-orange-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Cake className="w-4 h-4" /> आजचे वाढदिवस व शुभेच्छा पहा <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-4">
            {homeGreetingBanners.map((b) => {
              const theme = GREETING_BANNER_THEMES[b.theme] || GREETING_BANNER_THEMES.saffron;
              return (
                <div
                  key={b.id}
                  className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${theme.gradient} text-white p-6 sm:p-8 shadow-xl border ${theme.border}`}
                >
                  <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
                    <div className="w-28 h-32 sm:w-36 sm:h-40 rounded-2xl bg-white/15 border-2 border-white/40 overflow-hidden flex items-end justify-center shrink-0 p-1">
                      {b.photo_url ? (
                        <img
                          src={getGoogleDriveDirectUrl(b.photo_url)}
                          alt={b.person_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain object-bottom drop-shadow-md"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/75">
                          <User className="w-12 h-12" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 text-center sm:text-left space-y-2">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${theme.badge}`}>
                          {b.occasion || 'हार्दिक शुभेच्छा'}
                        </span>
                        {b.banner_date && (
                          <span className="px-2.5 py-0.5 rounded-full bg-black/25 text-xs font-mono-num">
                            दिनांक: {formatDateDDMMYYYY(b.banner_date)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-black font-khand">{b.person_name}</h3>
                      {b.designation && <p className="text-xs sm:text-sm font-semibold text-white/90">{b.designation}</p>}
                      {b.message && <p className="text-xs sm:text-sm text-white/95 leading-relaxed">{b.message}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sanstha Leadership: President & Secretary (PNG-ready Showcase) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-orange-600 uppercase tracking-widest">
              {s.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड संचालित'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              संस्थेचे नेतृत्व व कार्यकारणी
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onRouteChange('about')}
            className="text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            संपूर्ण कार्यकारणी पहा <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* President Card */}
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="w-40 h-44 sm:w-44 sm:h-48 rounded-2xl bg-gradient-to-b from-orange-50 via-amber-50/40 to-blue-50 dark:from-slate-800 dark:via-slate-850 dark:to-slate-950 border border-orange-200/70 dark:border-slate-700 flex items-end justify-center overflow-hidden shrink-0 px-2 pt-2">
              {s.president_image ? (
                <img
                  src={getGoogleDriveDirectUrl(s.president_image)}
                  alt={s.president_name || 'संस्थेचे अध्यक्ष'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom drop-shadow-md"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-orange-500/70">
                  <User className="w-16 h-16" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left space-y-2 flex-1">
              <span className="inline-block px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-xs font-bold">
                संस्थेचे अध्यक्ष
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {s.president_name || 'मा. अध्यक्ष महोदय'}
              </h3>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {s.president_designation || 'अध्यक्ष, नॅशनल एज्युकेशन सोसायटी सिल्लोड'}
              </p>
            </div>
          </div>

          {/* Secretary Card */}
          <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 flex flex-col sm:flex-row items-center gap-6">
            <div className="w-40 h-44 sm:w-44 sm:h-48 rounded-2xl bg-gradient-to-b from-blue-50 via-indigo-50/40 to-emerald-50 dark:from-slate-800 dark:via-slate-850 dark:to-slate-950 border border-blue-200/70 dark:border-slate-700 flex items-end justify-center overflow-hidden shrink-0 px-2 pt-2">
              {s.secretary_image ? (
                <img
                  src={getGoogleDriveDirectUrl(s.secretary_image)}
                  alt={s.secretary_name || 'संस्थेचे सचिव'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom drop-shadow-md"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-blue-500/70">
                  <User className="w-16 h-16" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left space-y-2 flex-1">
              <span className="inline-block px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-bold">
                संस्थेचे सचिव
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {s.secretary_name || 'मा. सचिव महोदय'}
              </h3>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {s.secretary_designation || 'सचिव, नॅशनल एज्युकेशन सोसायटी सिल्लोड'}
              </p>
            </div>
          </div>
        </div>

        {committeeMembers.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {committeeMembers.slice(0, 8).map((member, idx) => (
              <div
                key={member.id || idx}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-center shadow-sm space-y-2.5"
              >
                <div className="w-24 h-24 mx-auto rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-950 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-end justify-center p-1">
                  {member.photo_url ? (
                    <img
                      src={getGoogleDriveDirectUrl(member.photo_url)}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain object-bottom"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <User className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{member.name}</p>
                  <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 line-clamp-1">{member.designation}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Notices Preview & Quick Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs font-bold text-orange-600 uppercase tracking-widest">ताज्या घडामोडी</p>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">सूचना फलक व परिपत्रके</h2>
            </div>
            <button
              type="button"
              onClick={() => onRouteChange('notices')}
              className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 cursor-pointer"
            >
              सर्व सूचना पहा ({notices.length})
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {notices.slice(0, 3).map((n) => (
              <div
                key={n.id}
                onClick={() => onRouteChange('notices')}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 cursor-pointer hover:border-orange-500 transition-all hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-600 flex items-center gap-1.5 font-mono-num">
                    <Calendar className="w-3.5 h-3.5" /> {formatDateDDMMYYYY(n.notice_date)}
                  </span>
                  {n.is_important === 1 && (
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-black uppercase">
                      महत्त्वाची
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-2">{n.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Photo Slideshow Gallery Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-orange-600 uppercase tracking-widest">शाळेतील आठवणी</p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">छायाचित्र व व्हिडिओ गॅलरी स्लाइडशो</h2>
          </div>
          <button
            type="button"
            onClick={() => onRouteChange('gallery')}
            className="text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            सर्व गॅलरी पहा <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Large Featured Slideshow Container */}
        <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 aspect-[16/7] bg-slate-900 group">
          <img
            src={getGoogleDriveDirectUrl(slideItems[currentSlide]?.media_url || heroImg)}
            alt="Gallery Slide"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-102"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-between p-8 sm:p-12">
            <div className="flex justify-between items-center">
              <span className="px-3.5 py-1.5 rounded-full bg-orange-600 text-white text-xs font-bold shadow-md">
                {slideItems[currentSlide]?.category || 'शाळा'}
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-mono-num">
                {currentSlide + 1} / {slideItems.length}
              </span>
            </div>
            <div className="space-y-2">
              <p className="text-xs text-orange-300 font-semibold font-mono-num">
                {slideItems[currentSlide]?.event_date ? formatDateDDMMYYYY(slideItems[currentSlide].event_date) : '२०२६'}
              </p>
              <h3 className="text-xl sm:text-3xl font-bold text-white drop-shadow-md">
                {slideItems[currentSlide]?.title || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev - 1 + slideItems.length) % slideItems.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md cursor-pointer transition-transform hover:scale-110"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentSlide((prev) => (prev + 1) % slideItems.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-black/50 hover:bg-black/80 text-white backdrop-blur-md cursor-pointer transition-transform hover:scale-110"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </section>
    </div>
  );
}
