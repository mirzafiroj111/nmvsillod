import { Calendar, CheckCircle2 } from 'lucide-react';
import type { Exam } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';

interface ExamsViewProps {
  exams: Exam[];
}

export function ExamsView({ exams }: ExamsViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-red-900 to-slate-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">परीक्षा विभाग</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">PAT मूल्यमापन व सत्र परीक्षा वेळापत्रक</h1>
        <p className="text-red-100 max-w-2xl text-sm sm:text-base">
          शासनमान्य PAT प्रथम व द्वितीय सत्र चाचण्या, सराव परीक्षा आणि निकाल विश्लेषणाची माहिती.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {exams.map((ex) => (
          <div key={ex.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-600 text-xs font-bold">{ex.exam_type}</span>
              <span className="text-xs text-slate-500 font-semibold">{ex.academic_year}</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{ex.title}</h3>
            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <p>इयत्ता: {ex.class_name}</p>
              <p>विषय: {ex.subject}</p>
              <p>गुण: लेखी ({ex.max_marks}) + तोंडी/अंतर्गत ({ex.oral_max_marks + ex.internal_max_marks}) = एकूण {ex.max_marks + ex.oral_max_marks + ex.internal_max_marks}</p>
              <p className="font-semibold text-orange-600 pt-1 font-mono-num">परीक्षा दिनांक: {formatDateDDMMYYYY(ex.exam_date) || 'निश्चित केली आहे'}</p>
              {ex.schedule_note && <p className="text-slate-500">वेळ: {ex.schedule_note}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
