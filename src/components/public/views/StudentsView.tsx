import { Award, BookOpen, Search, Users } from 'lucide-react';
import { SCHOOL_CLASSES, type LibraryBook, type Student, type StudyMaterial } from '../../../types';

interface StudentsViewProps {
  students: Student[];
  materials: StudyMaterial[];
  books: LibraryBook[];
}

export function StudentsView({ students, materials, books }: StudentsViewProps) {
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-emerald-900 to-teal-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">विद्यार्थी विभाग</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">विद्यार्थी यश, सराव साहित्य व ई-ग्रंथालय</h1>
        <p className="text-emerald-100 max-w-2xl text-sm sm:text-base">
          शाळेतील गुणवंत विद्यार्थी, शिष्यवृत्तीधारक, अभ्यास साहित्य आणि वाचनालय पुस्तकांची यादी.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">शिष्यवृत्ती व गुणवत्ता यादी</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            इयत्ता ५ वी व ८ वी शिष्यवृत्ती परीक्षेत दरवर्षी आमचे विद्यार्थी जिल्हा व राज्य गुणवत्ता यादीत स्थान मिळवतात.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-400 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">क्रीडा व सांस्कृतिक प्राविण्य</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            कबड्डी, खो-खो, वक्तृत्व, निबंध व विज्ञान प्रदर्शनात विद्यार्थ्यांनी विभागीय आणि राज्यस्तरावर यश मिळवले आहे.
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 sm:space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">विद्यार्थी संसद व शिस्त</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            विद्यार्थ्यांमध्ये नेतृत्व गुण विकसित करण्यासाठी बाल संसद, स्काउट-गाईड व पर्यावरण क्लब कार्यरत आहेत.
          </p>
        </div>
      </div>
    </div>
  );
}
