import { Calendar } from 'lucide-react';
import type { Notice } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';

interface NoticesViewProps {
  notices: Notice[];
}

export function NoticesView({ notices }: NoticesViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-10">
      <div className="bg-gradient-to-r from-blue-900 to-slate-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">सूचना फलक</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">शाळेच्या ताज्या सूचना व परिपत्रके</h1>
        <p className="text-blue-100 max-w-2xl text-sm sm:text-base">
          विद्यार्थी, पालक आणि शिक्षकांसाठी अधिकृत घोषणा व परिपत्रके.
        </p>
      </div>

      <div className="grid md:grid-cols-2 2xl:grid-cols-3 gap-4 sm:gap-6">
        {notices.map((n) => (
          <div key={n.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600 bg-orange-50 dark:bg-orange-950/50 px-3 py-1 rounded-full font-mono-num">
                <Calendar className="w-3.5 h-3.5" /> {formatDateDDMMYYYY(n.notice_date)}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 text-xs font-semibold">
                  वर्ग: {n.target_class}
                </span>
                {n.is_important === 1 && (
                  <span className="px-2.5 py-0.5 rounded bg-red-100 text-red-700 text-xs font-bold">महत्त्वाची सूचना</span>
                )}
              </div>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">{n.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">{n.content}</p>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>प्रसारक: {n.created_by || 'प्रशासन'}</span>
              {n.expiry_date && <span className="font-mono-num">वैधता मुदत: {formatDateDDMMYYYY(n.expiry_date)} पर्यंत</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
