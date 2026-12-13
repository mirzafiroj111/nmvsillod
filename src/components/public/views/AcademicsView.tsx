import { Award, BookOpen, Calendar, Layers } from 'lucide-react';
import type { Exam, StudyMaterial, McqQuiz } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';

interface AcademicsViewProps {
  settings: Record<string, string>;
  exams: Exam[];
  materials: StudyMaterial[];
  quizzes: McqQuiz[];
  onStartQuiz: (quiz: McqQuiz) => void;
}

export function AcademicsView({ settings: s, exams, materials, quizzes, onStartQuiz }: AcademicsViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-blue-900 to-indigo-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">शैक्षणिक विभाग</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">अभ्यासक्रम, मूल्यांकन व परीक्षा प्रणाली</h1>
        <p className="text-blue-100 max-w-2xl text-sm sm:text-base">
          इयत्ता १ ली ते १० वी पर्यंतचा शासनमान्य अभ्यासक्रम, PAT मूल्यांकन आणि डिजिटल अध्ययन साहित्याची माहिती.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-400 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">प्राथमिक विभाग (इयत्ता १ ली ते ४ थी)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            खेळू-करू शिकू, बालभारती मराठी, गणित आणि परिसर अभ्यास विषयांचे आनंददायी अध्ययन व पायाभूत साक्षरता.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">उच्च प्राथमिक विभाग (इयत्ता ५ वी ते ८ वी)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            गणित, विज्ञान, समाजशास्त्र, इंग्रजी व शिष्यवृत्ती परीक्षा मार्गदर्शन वर्ग तसेच PAT मूल्यांकन सत्र चाचण्या.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">माध्यमिक विभाग (इयत्ता ९ वी व १० वी)</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            SSC बोर्ड परीक्षा १००% निकष, बीजगणित, भूमिती, विज्ञान प्रयोगशाळा व करिअर मार्गदर्शन शिबिरे.
          </p>
        </div>
      </div>

      {/* Active Exams Preview */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 sm:space-y-6">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calendar className="w-5 h-5 text-orange-600 shrink-0" /> आगामी व चालू परीक्षा वेळापत्रक
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {exams.slice(0, 6).map((ex) => (
            <div key={ex.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">{ex.exam_type}</span>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-1">{ex.title}</h4>
              <p className="text-xs text-slate-500">इयत्ता: {ex.class_name} · विषय: {ex.subject}</p>
              <p className="text-xs text-orange-600 font-semibold font-mono-num">दिनांक: {formatDateDDMMYYYY(ex.exam_date) || 'निश्चित केली आहे'}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
