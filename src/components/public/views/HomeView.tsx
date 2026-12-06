import { useEffect, useState } from 'react';
import { Award, BookOpen, Calendar, ChevronLeft, ChevronRight, PlayCircle, Users } from 'lucide-react';
import type { GalleryItem, Notice, Teacher } from '../../../types';
import type { PublicPageId } from '../PublicHeader';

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
  teachers,
  notices,
  gallery,
  stats,
  onRouteChange,
  onOpenLogin,
}: HomeViewProps) {
  const heroImg = s.hero_image || '/src/assets/images/school_building_hero_1796319757934.jpg';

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
                src={slideItems[currentSlide]?.media_url || heroImg}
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
                  <span className="text-xs font-bold text-orange-600 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {n.notice_date}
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
            src={slideItems[currentSlide]?.media_url || heroImg}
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
              <p className="text-xs text-orange-300 font-semibold">{slideItems[currentSlide]?.event_date || '२०२६'}</p>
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
