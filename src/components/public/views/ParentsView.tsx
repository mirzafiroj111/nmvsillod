import { Calendar, CheckCircle2, Clock, FileText, Users } from 'lucide-react';
import type { Notice } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';

interface ParentsViewProps {
  notices: Notice[];
  settings: Record<string, string>;
}

export function ParentsView({ notices, settings: s }: ParentsViewProps) {
  const parentNotices = notices.filter((n) => ['all', 'parents'].includes(n.target_audience));

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-purple-900 to-slate-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">पालक विभाग</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">पालक-शिक्षक सुसंवाद व सूचना फलक</h1>
        <p className="text-purple-100 max-w-2xl text-sm sm:text-base">
          पालकांसाठी महत्त्वाच्या सूचना, सभांचे आयोजन आणि विद्यार्थ्यांच्या प्रगतीविषयी माहिती.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 items-start">
        <div className="lg:col-span-7 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6 shadow-xs">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600 shrink-0" /> पालकांसाठी मार्गदर्शक सूचना
          </h2>
          <div className="space-y-3 sm:space-y-4">
            {(
              (s.parent_guidelines && s.parent_guidelines.trim()) ||
              'शाळेची वेळ व शिस्त | विद्यार्थ्यांनी शाळेत वेळेवर (सकाळी १०:०० पूर्वी) उपस्थित राहावे. गणवेश स्वच्छ व नीटनेटका असावा.\nपालक-शिक्षक सभा (PTA) | प्रत्येक महिन्याच्या शेवटी पालक-शिक्षक सहविचार सभा आयोजित केली जाते. पालकांनी अवश्य उपस्थित राहावे.\nडिजिटल हजेरी व प्रगती | पालक आपल्या पाल्याच्या हजेरी व गुणांची माहिती पाहण्यासाठी पालक लॉगिन करू शकतात.'
            )
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, idx) => {
                const pipeIdx = line.indexOf('|');
                const title = pipeIdx >= 0 ? line.slice(0, pipeIdx).trim() : '';
                const desc = pipeIdx >= 0 ? line.slice(pipeIdx + 1).trim() : line;
                return (
                  <div
                    key={idx}
                    className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 sm:space-y-2 text-xs"
                  >
                    {title && <h4 className="font-bold text-slate-900 dark:text-white text-sm">{title}</h4>}
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
                  </div>
                );
              })}
          </div>
        </div>

        <div className="lg:col-span-5 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6 shadow-xs">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-orange-600 shrink-0" /> पालकांसाठी ताज्या सूचना
          </h2>
          <div className="space-y-3">
            {parentNotices.slice(0, 5).map((n) => (
              <div key={n.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <span className="font-semibold text-orange-600 font-mono-num">{formatDateDDMMYYYY(n.notice_date)}</span>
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
