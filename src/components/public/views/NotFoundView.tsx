import { ArrowLeft, Compass, Home, SearchX } from 'lucide-react';
import type { PublicPageId } from '../../../utils/seo';

interface NotFoundViewProps {
  onRouteChange: (route: PublicPageId) => void;
}

export function NotFoundView({ onRouteChange }: NotFoundViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-12 sm:py-20">
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-12 text-center shadow-xl space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 flex items-center justify-center mx-auto">
          <SearchX className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-orange-700 dark:text-orange-400">
            Error 404 · पृष्ठ उपलब्ध नाही
          </p>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white">
            हे पृष्ठ सापडले नाही
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            तुम्ही उघडण्याचा प्रयत्न करत असलेली लिंक चुकीची असू शकते किंवा हे पृष्ठ हलवले गेले आहे. कृपया मुख्यपृष्ठावर जा किंवा खालील महत्त्वाच्या विभागांची निवड करा.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onRouteChange('home')}
            className="px-6 py-3 rounded-2xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-bold inline-flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Home className="w-4 h-4" /> मुख्यपृष्ठावर जा
          </button>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-5 py-3 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> मागे जा
          </button>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-3 flex items-center justify-center gap-1.5">
            <Compass className="w-4 h-4 text-blue-700 dark:text-blue-400" /> लोकप्रिय विभाग
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onRouteChange('admissions')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
            >
              प्रवेश प्रक्रिया
            </button>
            <button
              type="button"
              onClick={() => onRouteChange('notices')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
            >
              सूचना फलक
            </button>
            <button
              type="button"
              onClick={() => onRouteChange('materials')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
            >
              अभ्यास साहित्य
            </button>
            <button
              type="button"
              onClick={() => onRouteChange('contact')}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
            >
              संपर्क
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
