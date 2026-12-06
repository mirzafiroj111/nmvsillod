import { Award, BookOpen, CheckCircle2, History, Target, Users } from 'lucide-react';
import type { Teacher } from '../../../types';

interface AboutViewProps {
  settings: Record<string, string>;
  teachers: Teacher[];
}

export function AboutView({ settings: s, teachers }: AboutViewProps) {
  const heroImg = s.hero_image || '/src/assets/images/school_building_hero_1796319757934.jpg';
  const principalImg = s.principal_image || '/src/assets/images/principal_portrait_1796319759327.jpg';

  const features = (s.features_text || '').split('\n').filter(Boolean);
  const activities = (s.activities_text || '').split('\n').filter(Boolean);
  const achievements = (s.achievements_text || '').split('\n').filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">आमची शाळा</p>
        <h1 className="text-4xl sm:text-5xl font-bold font-khand">{s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}</h1>
        <p className="text-blue-100 max-w-3xl text-sm sm:text-base leading-relaxed">
          {s.welcome_message || 'सिल्लोड तालुक्यातील अग्रगण्य मराठी माध्यमाची शाळा म्हणून आमची ओळख आहे.'}
        </p>
      </div>

      {/* History & Establishment */}
      <div className="grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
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
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">UDISE क्रमांक</p>
              <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">{s.udise_code || '27190800105'}</p>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500">व्यवस्थापन मंडळ</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white">{s.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड'}</p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-6 rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-200 dark:border-slate-800 aspect-[4/3]">
          <img src={heroImg} alt="School" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>
      </div>

      {/* Vision & Mission */}
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">शाळेची उद्दिष्टे व ध्येय (Vision)</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {s.vision_text || 'प्रत्येक विद्यार्थ्याला आधुनिक, मूल्याधारित व आनंददायी शिक्षण देऊन आत्मनिर्भर नागरिक घडविणे.'}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">ध्येयपूर्ती (Mission)</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {s.mission_text || 'नियमित उपस्थिती, PAT आधारित शैक्षणिक प्रगती तपासणी व पालक-शिक्षक सुसंवाद याद्वारे गुणवत्ता वाढवणे.'}
          </p>
        </div>
      </div>

      {/* Features & Activities */}
      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-xs">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">शाळेची ठळक वैशिष्ट्ये</h3>
          <div className="space-y-3">
            {features.map((f, idx) => (
              <div key={idx} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-4 shadow-xs">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">शैक्षणिक व सांस्कृतिक उपक्रम</h3>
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
    </div>
  );
}
