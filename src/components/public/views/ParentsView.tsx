import { Calendar, CheckCircle2, Clock, FileText, Users } from 'lucide-react';
import type { Notice } from '../../../types';

interface ParentsViewProps {
  notices: Notice[];
  settings: Record<string, string>;
}

export function ParentsView({ notices, settings: s }: ParentsViewProps) {
  const parentNotices = notices.filter((n) => ['all', 'parents'].includes(n.target_audience));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="bg-gradient-to-r from-purple-900 to-slate-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">पालक विभाग</p>
        <h1 className="text-4xl sm:text-5xl font-bold font-khand">पालक-शिक्षक सुसंवाद व सूचना फलक</h1>
        <p className="text-purple-100 max-w-2xl text-sm sm:text-base">
          पालकांसाठी महत्त्वाच्या सूचना, सभांचे आयोजन आणि विद्यार्थ्यांच्या प्रगतीविषयी माहिती.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600" /> पालकांसाठी मार्गदर्शक सूचना
          </h2>
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">शाळेची वेळ व शिस्त</h4>
              <p className="text-slate-600 dark:text-slate-300">
                विद्यार्थ्यांनी शाळेत वेळेवर (सकाळी १०:०० पूर्वी) उपस्थित राहावे. गणवेश स्वच्छ व नीटनेटका असावा.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">पालक-शिक्षक सभा (PTA)</h4>
              <p className="text-slate-600 dark:text-slate-300">
                प्रत्येक महिन्याच्या शेवटी पालक-शिक्षक सहविचार सभा आयोजित केली जाते. पालकांनी अवश्य उपस्थित राहावे.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">डिजिटल हजेरी व प्रगती</h4>
              <p className="text-slate-600 dark:text-slate-300">
                पालक आपल्या पाल्याच्या हजेरी व गुणांची माहिती पाहण्यासाठी पालक लॉगिन करू शकतात.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-6 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-600" /> पालकांसाठी ताज्या सूचना
          </h2>
          <div className="space-y-3">
            {parentNotices.slice(0, 5).map((n) => (
              <div key={n.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <span className="font-semibold text-orange-600">{n.notice_date}</span>
                <h4 className="font-bold text-slate-900 dark:text-white">{n.title}</h4>
                <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
