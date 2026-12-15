import { useEffect, useState } from 'react';
import { Cake, Calendar, Gift, MessageSquare, Sparkles, User } from 'lucide-react';
import { apiFetch } from '../../../utils/api';
import { formatDateDDMMYYYY, getTodayISTParts } from '../../../utils/date';
import { getGoogleDriveDirectUrl } from '../../../utils/drive';

export type GreetingBannerTheme = 'saffron' | 'royal' | 'emerald' | 'rose';

export interface GreetingBanner {
  id: string;
  person_name: string;
  designation: string;
  occasion: string;
  message: string;
  photo_url: string;
  banner_date: string;
  theme: GreetingBannerTheme;
  show_on_home: boolean;
  is_active: boolean;
}

export const GREETING_BANNER_THEMES: Record<
  GreetingBannerTheme,
  { label: string; gradient: string; badge: string; border: string }
> = {
  saffron: {
    label: 'भगवा / सुवर्ण (Saffron Gold)',
    gradient: 'from-orange-600 via-amber-600 to-rose-600',
    badge: 'bg-white/20 text-amber-100 border-white/30',
    border: 'border-amber-300/60',
  },
  royal: {
    label: 'शाही निळा (Royal Blue)',
    gradient: 'from-blue-900 via-indigo-800 to-purple-800',
    badge: 'bg-white/20 text-blue-100 border-white/30',
    border: 'border-blue-400/50',
  },
  emerald: {
    label: 'हिरवा निसर्ग (Emerald)',
    gradient: 'from-emerald-800 via-teal-700 to-cyan-800',
    badge: 'bg-white/20 text-emerald-100 border-white/30',
    border: 'border-emerald-400/50',
  },
  rose: {
    label: 'गुलाबी / उत्सव (Festive Rose)',
    gradient: 'from-rose-700 via-pink-700 to-fuchsia-800',
    badge: 'bg-white/20 text-pink-100 border-white/30',
    border: 'border-pink-400/50',
  },
};

export function parseGreetingBanners(raw?: string): GreetingBanner[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: String(item.id || ''),
      person_name: String(item.person_name || ''),
      designation: String(item.designation || ''),
      occasion: String(item.occasion || 'हार्दिक शुभेच्छा'),
      message: String(item.message || ''),
      photo_url: String(item.photo_url || ''),
      banner_date: String(item.banner_date || ''),
      theme: (item.theme in GREETING_BANNER_THEMES ? item.theme : 'saffron') as GreetingBannerTheme,
      show_on_home: Boolean(item.show_on_home),
      is_active: item.is_active !== false,
    }));
  } catch {
    return [];
  }
}

interface BirthdayStudent {
  id: number;
  full_name: string;
  class_name: string;
  division: string;
  photo_url: string;
  dob: string;
}

interface BirthdaysApiPayload {
  today: string;
  students: BirthdayStudent[];
}

export function BirthdaysView({ settings: s }: { settings: Record<string, string> }) {
  const [students, setStudents] = useState<BirthdayStudent[]>([]);
  const [todayDisplay, setTodayDisplay] = useState(getTodayISTParts().formatted);
  const [loading, setLoading] = useState(true);
  const [shareMsg, setShareMsg] = useState('');

  const activeBanners = parseGreetingBanners(s.greeting_banners).filter(
    (b) => b.is_active && b.person_name.trim()
  );

  useEffect(() => {
    setLoading(true);
    apiFetch<BirthdaysApiPayload>('/api/public/birthdays')
      .then((res) => {
        if (res.today) setTodayDisplay(formatDateDDMMYYYY(res.today));
        setStudents(Array.isArray(res.students) ? res.students : []);
      })
      .catch(() => setStudents([]))
      .finally(() => setLoading(false));
  }, []);

  function shareStudentWish(st: BirthdayStudent) {
    const schoolUrl = window.location.origin;
    const schoolName = s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
    const txt = `🎂 *वाढदिवसाच्या हार्दिक शुभेच्छा!*\n*${schoolName}*\n\nप्रिय विद्यार्थी *${st.full_name}* (${st.class_name} - तुकडी ${st.division}) यास वाढदिवसाच्या मनःपूर्वक शुभेच्छा! 💐🎉\nदिनांक: ${todayDisplay}\n\n🌐 शाळेच्या वेबसाईटला भेट द्या:\n${schoolUrl}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
    setShareMsg(`${st.full_name} साठी वाढदिवसाच्या शुभेच्छा WhatsApp वर तयार केल्या!`);
    setTimeout(() => setShareMsg(''), 3500);
  }

  function shareBannerWish(b: GreetingBanner) {
    const schoolUrl = window.location.origin;
    const schoolName = s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड';
    const dateLine = b.banner_date ? `\nदिनांक: ${formatDateDDMMYYYY(b.banner_date)}` : '';
    const txt = `🎉 *${b.occasion || 'हार्दिक शुभेच्छा'}*\n*${schoolName}*\n\n*${b.person_name}*${b.designation ? ` (${b.designation})` : ''}${dateLine}\n${b.message}\n\n🌐 शाळेची वेबसाईट पहा:\n${schoolUrl}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
    setShareMsg('शुभेच्छा संदेश WhatsApp वर शेअर करण्यासाठी तयार आहे!');
    setTimeout(() => setShareMsg(''), 3500);
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-orange-600 via-rose-700 to-indigo-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-amber-200 uppercase tracking-widest flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 shrink-0" /> वाढदिवस व विशेष शुभेच्छा
          </p>
          <span className="px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-xs font-bold font-mono-num flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" /> आजचा दिनांक: {todayDisplay}
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight flex items-center gap-2.5 sm:gap-3">
          <Cake className="w-7 h-7 sm:w-11 sm:h-11 text-amber-300 shrink-0" />
          आजचे वाढदिवस व शुभेच्छा
        </h1>
        <p className="text-orange-100 max-w-2xl text-sm sm:text-base">
          शाळेतील आज वाढदिवस असलेल्या लाडक्या विद्यार्थ्यांना तसेच संस्थेच्या वतीने मान्यवरांना मनःपूर्वक शुभेच्छा!
        </p>
      </div>

      {shareMsg && (
        <div className="p-3.5 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700 dark:text-green-300 font-semibold">
          {shareMsg}
        </div>
      )}

      {/* Admin Custom Greeting Banners */}
      {activeBanners.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                विशेष शुभेच्छा बॅनर
              </h2>
              <p className="text-xs text-slate-500">शाळा प्रशासनातर्फे प्रकाशित विशेष शुभेच्छा संदेश</p>
            </div>
          </div>

          <div className="space-y-6">
            {activeBanners.map((b) => {
              const theme = GREETING_BANNER_THEMES[b.theme] || GREETING_BANNER_THEMES.saffron;
              return (
                <div
                  key={b.id}
                  className={`relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r ${theme.gradient} text-white p-4 sm:p-8 shadow-2xl border ${theme.border}`}
                >
                  <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1.5px,transparent_1.5px)] [background-size:18px_18px]" />
                  <div className="relative z-10 flex flex-col md:flex-row items-center gap-4 sm:gap-8">
                    <div className="w-28 h-32 sm:w-44 sm:h-48 rounded-2xl bg-white/15 backdrop-blur-md border-2 border-white/40 overflow-hidden flex items-end justify-center shrink-0 p-1.5 shadow-xl">
                      {b.photo_url ? (
                        <img
                          src={getGoogleDriveDirectUrl(b.photo_url)}
                          alt={b.person_name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain object-bottom drop-shadow-lg"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/70">
                          <User className="w-14 h-14 sm:w-16 sm:h-16" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 text-center md:text-left space-y-3">
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                        <span className={`px-3 sm:px-3.5 py-1 rounded-full text-xs font-bold border ${theme.badge} inline-flex items-center gap-1.5`}>
                          <Sparkles className="w-3.5 h-3.5" /> {b.occasion || 'हार्दिक शुभेच्छा'}
                        </span>
                        {b.banner_date && (
                          <span className="px-3 py-1 rounded-full bg-black/25 text-white text-xs font-mono-num font-semibold">
                            दिनांक: {formatDateDDMMYYYY(b.banner_date)}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-xl sm:text-4xl font-black tracking-wide drop-shadow-xs break-words">
                          {b.person_name}
                        </h3>
                        {b.designation && (
                          <p className="text-sm sm:text-base font-semibold text-white/90 mt-0.5">
                            {b.designation}
                          </p>
                        )}
                      </div>

                      {b.message && (
                        <p className="text-xs sm:text-base text-white/95 leading-relaxed bg-black/15 rounded-2xl p-3.5 sm:p-4 border border-white/15">
                          {b.message}
                        </p>
                      )}

                      <div className="pt-1 flex justify-center md:justify-start">
                        <button
                          type="button"
                          onClick={() => shareBannerWish(b)}
                          className="px-4 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md cursor-pointer transition-colors"
                        >
                          <MessageSquare className="w-4 h-4" /> शुभेच्छा WhatsApp वर शेअर करा
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Today's Student Birthdays */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
              <Cake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                आजचे वाढदिवस - विद्यार्थी ({students.length})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                शाळेतील नोंदणीकृत व अपलोड केलेल्या विद्यार्थ्यांच्या जन्मतारखेवरून (DD/MM/YYYY) स्वयंचलित यादी
              </p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-64 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center space-y-3 shadow-xs">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 flex items-center justify-center">
              <Cake className="w-8 h-8" />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              आज ({todayDisplay}) कोणत्याही विद्यार्थ्याचा वाढदिवस नाही.
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              शाळेच्या विद्यार्थी व्यवस्थापन किंवा Excel मधून अपलोड केलेल्या विद्यार्थ्यांचा वाढदिवस ज्या दिवशी येईल, त्या दिवशी त्यांचा फोटो, नाव आणि वर्ग येथे आपोआप प्रदर्शित होईल.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {students.map((st) => (
              <div
                key={st.id}
                className="relative overflow-hidden bg-white dark:bg-slate-900 border border-orange-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-md hover:shadow-xl transition-all flex flex-col items-center text-center space-y-4"
              >
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-orange-500 via-amber-400 to-rose-500" />
                <div className="relative pt-2">
                  <div className="w-28 h-28 rounded-full bg-gradient-to-b from-orange-50 to-amber-100 dark:from-slate-800 dark:to-slate-950 border-4 border-orange-400/70 overflow-hidden flex items-center justify-center shadow-lg">
                    {st.photo_url ? (
                      <img
                        src={getGoogleDriveDirectUrl(st.photo_url)}
                        alt={st.full_name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-12 h-12 text-orange-600" />
                    )}
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900">
                    <Cake className="w-4 h-4" />
                  </span>
                </div>

                <div className="space-y-1.5">
                  <span className="inline-block px-3 py-0.5 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[11px] font-bold">
                    वाढदिवसाच्या हार्दिक शुभेच्छा! 🎉
                  </span>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                    {st.full_name}
                  </h3>
                  <p className="text-sm font-bold text-blue-800 dark:text-blue-400">
                    {st.class_name} · तुकडी {st.division || 'अ'}
                  </p>
                  {st.dob && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-mono-num">
                      जन्मतारीख: {formatDateDDMMYYYY(st.dob)}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => shareStudentWish(st)}
                  className="w-full py-2.5 px-4 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-4 h-4" /> वाढदिवसाच्या शुभेच्छा शेअर करा
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
