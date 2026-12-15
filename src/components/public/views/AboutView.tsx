import { Award, CheckCircle2, History, Target, User, Users } from 'lucide-react';
import type { Teacher } from '../../../types';
import { getGoogleDriveDirectUrl } from '../../../utils/drive';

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

interface AboutViewProps {
  settings: Record<string, string>;
  teachers: Teacher[];
}

export function AboutView({ settings: s }: AboutViewProps) {
  const heroImg = getGoogleDriveDirectUrl(s.hero_image || '/src/assets/images/school_building_hero_1796319757934.webp');
  const committeeMembers = parseCommittee(s.sanstha_committee).filter((m) => m.name || m.photo_url);

  const features = (s.features_text || '').split('\n').filter(Boolean);
  const activities = (s.activities_text || '').split('\n').filter(Boolean);

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-10 sm:space-y-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">आमची शाळा</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">{s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}</h1>
        <p className="text-blue-100 max-w-3xl text-sm sm:text-base leading-relaxed">
          {s.welcome_message || 'सिल्लोड तालुक्यातील अग्रगण्य मराठी माध्यमाची शाळा म्हणून आमची ओळख आहे.'}
        </p>
      </div>

      {/* History & Establishment */}
      <div className="grid lg:grid-cols-12 gap-6 sm:gap-10 items-center">
        <div className="lg:col-span-6 space-y-4 sm:space-y-6 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-xs font-bold">
            <History className="w-4 h-4" /> शाळेचा इतिहास ({s.established_year || '१९८६'})
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            चार दशकांची उज्ज्वल परंपरा व शैक्षणिक वाटचाल
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {s.history_text ||
              '१९८६ साली सिल्लोड परिसरातील ग्रामीण व शहरी विद्यार्थ्यांना दर्जेदार मराठी माध्यमाचे शिक्षण मिळावे या उदात्त हेतूने नॅशनल मराठी विद्यालयाची स्थापना झाली.'}
          </p>
          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-300">UDISE क्रमांक</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">{s.udise_code || '27190800105'}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-300">व्यवस्थापन मंडळ</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{s.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड'}</p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border-2 sm:border-4 border-slate-200 dark:border-slate-800 aspect-[4/3]">
          <img
            src={heroImg}
            alt={`${s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'} इमारत`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Vision & Mission */}
      <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">शाळेची उद्दिष्टे व ध्येय (Vision)</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {s.vision_text || 'प्रत्येक विद्यार्थ्याला आधुनिक, मूल्याधारित व आनंददायी शिक्षण देऊन आत्मनिर्भर नागरिक घडविणे.'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">ध्येयपूर्ती (Mission)</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {s.mission_text || 'नियमित उपस्थिती, PAT आधारित शैक्षणिक प्रगती तपासणी व पालक-शिक्षक सुसंवाद याद्वारे गुणवत्ता वाढवणे.'}
          </p>
        </div>
      </div>

      {/* Features & Activities */}
      <div className="grid lg:grid-cols-2 gap-5 sm:gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-4 shadow-xs">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">शाळेची ठळक वैशिष्ट्ये</h3>
          <div className="space-y-3">
            {features.map((f, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 space-y-4 shadow-xs">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">शैक्षणिक व सांस्कृतिक उपक्रम</h3>
          <div className="space-y-3">
            {activities.map((act, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <span>{act}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sanstha Karyakarini Mandal */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-orange-600 uppercase tracking-widest">
              {s.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड संचालित'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-800 dark:text-blue-400" /> संस्था कार्यकारणी मंडळ
            </h2>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-5 shadow-xs">
            <div className="w-32 h-36 sm:w-36 sm:h-40 rounded-2xl bg-gradient-to-b from-orange-50 to-blue-50 dark:from-slate-800 dark:to-slate-950 border border-orange-200/70 dark:border-slate-700 overflow-hidden flex items-end justify-center shrink-0 p-1">
              {s.president_image ? (
                <img
                  src={getGoogleDriveDirectUrl(s.president_image)}
                  alt={s.president_name || 'संस्थेचे अध्यक्ष'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-orange-500/70">
                  <User className="w-12 h-12 sm:w-14 sm:h-14" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left space-y-1.5 min-w-0">
              <span className="inline-block px-3 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-xs font-bold">
                संस्थेचे अध्यक्ष
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                {s.president_name || 'मा. अध्यक्ष महोदय'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {s.president_designation || 'अध्यक्ष, नॅशनल एज्युकेशन सोसायटी सिल्लोड'}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 flex flex-col sm:flex-row items-center gap-4 sm:gap-5 shadow-xs">
            <div className="w-32 h-36 sm:w-36 sm:h-40 rounded-2xl bg-gradient-to-b from-blue-50 to-emerald-50 dark:from-slate-800 dark:to-slate-950 border border-blue-200/70 dark:border-slate-700 overflow-hidden flex items-end justify-center shrink-0 p-1">
              {s.secretary_image ? (
                <img
                  src={getGoogleDriveDirectUrl(s.secretary_image)}
                  alt={s.secretary_name || 'संस्थेचे सचिव'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain object-bottom"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-blue-500/70">
                  <User className="w-12 h-12 sm:w-14 sm:h-14" />
                </div>
              )}
            </div>
            <div className="text-center sm:text-left space-y-1.5 min-w-0">
              <span className="inline-block px-3 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-bold">
                संस्थेचे सचिव
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                {s.secretary_name || 'मा. सचिव महोदय'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {s.secretary_designation || 'सचिव, नॅशनल एज्युकेशन सोसायटी सिल्लोड'}
              </p>
            </div>
          </div>
        </div>

        {committeeMembers.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-5">
            {committeeMembers.map((member, idx) => (
              <div
                key={member.id || idx}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 text-center space-y-2.5 sm:space-y-3 shadow-xs"
              >
                <div className="w-20 h-24 sm:w-28 sm:h-32 mx-auto rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-950 border border-slate-200 dark:border-slate-700 overflow-hidden flex items-end justify-center p-1">
                  {member.photo_url ? (
                    <img
                      src={getGoogleDriveDirectUrl(member.photo_url)}
                      alt={member.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain object-bottom"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <User className="w-10 h-10 sm:w-12 sm:h-12" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white break-words">{member.name}</h3>
                  <p className="text-[11px] sm:text-xs font-semibold text-orange-700 dark:text-orange-400 mt-0.5 break-words">{member.designation}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
