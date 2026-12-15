import { ExternalLink, MapPin, Phone, FileText, Calendar } from 'lucide-react';
import { InstagramBrandIcon, resolveSocialLinks, WhatsAppBrandIcon } from '../../SocialConnect';

interface ContactViewProps {
  settings: Record<string, string>;
  onOpenLogin: (role?: 'super_admin') => void;
}

export function ContactView({ settings: s, onOpenLogin }: ContactViewProps) {
  const { whatsappChannelUrl, instagramUrl } = resolveSocialLinks(s);
  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-blue-950 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">संपर्क माहिती</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">नॅशनल मराठी विद्यालय, सिल्लोड</h1>
        <p className="text-blue-100 max-w-2xl text-sm sm:text-base">
          आमच्याशी संपर्क साधण्यासाठी कार्यालयीन वेळेत भेट द्या किंवा फोन करा.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
        <div className="lg:col-span-5 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xs flex flex-col justify-between">
          <div className="space-y-5 sm:space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">कार्यालय व पत्ता</h2>
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <span>{s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२'}</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-blue-700 shrink-0" />
                <span className="tabular-nums break-words">{s.phone || '+91 2438 222450 / +91 98230 11223'}</span>
              </p>
              <p className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-blue-700 shrink-0" />
                <span className="break-all sm:break-words">{s.email || 'info@rmvsillod.edu.in'}</span>
              </p>
              <p className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <span>{s.office_hours || 'सोमवार ते शनिवार: सकाळी १०:०० ते सायंकाळी ५:००'}</span>
              </p>
            </div>
          </div>
          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLogin('super_admin')}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold cursor-pointer shadow-md"
            >
              डिजिटल कार्यालय लॉगिन
            </button>
            {whatsappChannelUrl && (
              <a
                href={whatsappChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <WhatsAppBrandIcon className="w-4 h-4 shrink-0" />
                WhatsApp चॅनेल
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-rose-600 bg-gradient-to-r from-pink-600 to-amber-500 hover:from-pink-700 hover:to-amber-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
              >
                <InstagramBrandIcon className="w-4 h-4 shrink-0" />
                इंस्टाग्राम पेज
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[260px] sm:min-h-[380px] bg-slate-200 dark:bg-slate-800 shadow-xs">
          <iframe
            title="नॅशनल मराठी विद्यालय, सिल्लोड नकाशा"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(s.map_query || 'Sillod, Chhatrapati Sambhajinagar, Maharashtra')}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
            className="w-full h-full min-h-[260px] sm:min-h-[380px] border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
