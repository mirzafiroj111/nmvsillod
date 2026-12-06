import { MapPin, Phone, FileText, Calendar } from 'lucide-react';
import type { Teacher } from '../../../types';
import { SchoolCrest } from '../../SchoolCrest';

interface ContactViewProps {
  settings: Record<string, string>;
  onOpenLogin: (role?: 'super_admin') => void;
}

export function ContactView({ settings: s, onOpenLogin }: ContactViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">संपर्क माहिती</p>
        <h1 className="text-4xl sm:text-5xl font-bold font-khand">नॅशनल मराठी विद्यालय, सिल्लोड</h1>
        <p className="text-blue-100 max-w-2xl text-sm sm:text-base">
          आमच्याशी संपर्क साधण्यासाठी कार्यालयीन वेळेत भेट द्या किंवा फोन करा.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xs flex flex-col justify-between">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">कार्यालय व पत्ता</h2>
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <span>{s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२'}</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-blue-700 shrink-0" />
                <span className="tabular-nums">{s.phone || '+91 2438 222450 / +91 98230 11223'}</span>
              </p>
              <p className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-700 shrink-0" />
                <span>{s.email || 'info@rmvsillod.edu.in'}</span>
              </p>
              <p className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-blue-700 shrink-0" />
                <span>{s.office_hours || 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ५:००'}</span>
              </p>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onOpenLogin('super_admin')}
              className="px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold cursor-pointer shadow-md"
            >
              डिजिटल कार्यालय लॉगिन
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[380px] bg-slate-200 dark:bg-slate-800 shadow-xs">
          <iframe
            title="नॅशनल मराठी विद्यालय, सिल्लोड नकाशा"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(s.map_query || 'Sillod, Chhatrapati Sambhajinagar, Maharashtra')}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
            className="w-full h-full min-h-[380px] border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
