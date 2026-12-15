import { Award, BookOpen, GraduationCap, Phone } from 'lucide-react';
import type { Teacher } from '../../../types';

interface TeachersViewProps {
  teachers: Teacher[];
}

export function TeachersView({ teachers }: TeachersViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-orange-900 to-amber-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-300 uppercase tracking-widest">शिक्षक विभाग</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">अनुभवी व मार्गदर्शक शिक्षकवृंद</h1>
        <p className="text-orange-100 max-w-2xl text-sm sm:text-base">
          विद्यार्थ्यांच्या सर्वांगीण विकासासाठी कटिबद्ध असलेले आमचे आदर्श शिक्षक.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
        {teachers.map((t) => {
          let classes: string[] = [];
          let subjects: string[] = [];
          try {
            classes = JSON.parse(t.assigned_classes || '[]');
          } catch {
            // ignore
          }
          try {
            subjects = JSON.parse(t.assigned_subjects || '[]');
          } catch {
            // ignore
          }

          return (
            <div
              key={t.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800 relative overflow-hidden">
                  {t.photo_url ? (
                    <img src={t.photo_url} alt={t.full_name} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-blue-900 text-white font-black text-3xl">
                      {t.full_name.slice(0, 2)}
                    </div>
                  )}
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-blue-900/90 text-white text-xs font-bold">
                    {t.emp_code}
                  </span>
                </div>
                <div className="p-4 sm:p-5 space-y-2">
                  <span className="text-xs font-semibold text-orange-700 dark:text-orange-400">{t.designation || 'सहशिक्षक'}</span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{t.full_name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{t.qualification || 'पदवीधर'}</p>
                  {t.bio && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 pt-1">{t.bio}</p>}
                </div>
              </div>
              <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-800/80 mt-3 sm:mt-4 text-xs space-y-1 text-slate-600 dark:text-slate-300">
                <p>वर्ग: {classes.join(', ') || 'सर्व'}</p>
                <p>विषय: {subjects.join(', ') || 'सर्व'}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
