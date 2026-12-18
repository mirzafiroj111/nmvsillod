import { useState } from 'react';
import { Cake, Calendar, MessageSquare, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { getTodayISTParts } from '../../utils/date';

export const SECRETARY_BIRTHDAY_POSTER = '/assets/aistudio/Picsart_26-12-19_00-21-36-745_e8eabef5.png';
const BIRTHDAY_ISO = '2026-12-19';
const BIRTHDAY_DDMMYYYY = '19/12/2026';

export type PetalKind = 'marigold' | 'rose' | 'jasmine' | 'petalOrange' | 'petalRose' | 'petalGold';

export const PETAL_SEQUENCE: PetalKind[] = [
  'marigold',
  'petalRose',
  'jasmine',
  'petalOrange',
  'rose',
  'petalGold',
  'marigold',
  'petalRose',
  'petalGold',
  'rose',
  'petalOrange',
  'jasmine',
  'petalRose',
  'marigold',
  'petalGold',
  'rose',
  'petalOrange',
  'jasmine',
  'petalRose',
  'marigold',
  'petalGold',
  'petalOrange',
  'rose',
  'jasmine',
  'marigold',
  'petalRose',
  'petalGold',
  'rose',
];

export function FlowerGlyph({ kind, sizeClass }: { kind: PetalKind; sizeClass: string }) {
  if (kind === 'marigold') {
    return (
      <svg viewBox="0 0 32 32" className={sizeClass} aria-hidden="true">
        <g fill="#f97316">
          <ellipse cx="16" cy="7" rx="4.5" ry="6.5" />
          <ellipse cx="16" cy="25" rx="4.5" ry="6.5" />
          <ellipse cx="7" cy="16" rx="6.5" ry="4.5" />
          <ellipse cx="25" cy="16" rx="6.5" ry="4.5" />
        </g>
        <g fill="#facc15" transform="rotate(45 16 16)">
          <ellipse cx="16" cy="7.5" rx="4" ry="6" />
          <ellipse cx="16" cy="24.5" rx="4" ry="6" />
          <ellipse cx="7.5" cy="16" rx="6" ry="4" />
          <ellipse cx="24.5" cy="16" rx="6" ry="4" />
        </g>
        <circle cx="16" cy="16" r="4.5" fill="#ea580c" />
        <circle cx="16" cy="16" r="2.2" fill="#fde047" />
      </svg>
    );
  }

  if (kind === 'rose') {
    return (
      <svg viewBox="0 0 32 32" className={sizeClass} aria-hidden="true">
        <g fill="#e11d48">
          <circle cx="16" cy="10" r="6.5" />
          <circle cx="16" cy="22" r="6.5" />
          <circle cx="10" cy="16" r="6.5" />
          <circle cx="22" cy="16" r="6.5" />
        </g>
        <circle cx="16" cy="16" r="6" fill="#fb7185" />
        <circle cx="16" cy="16" r="3" fill="#be123c" />
      </svg>
    );
  }

  if (kind === 'jasmine') {
    return (
      <svg viewBox="0 0 32 32" className={sizeClass} aria-hidden="true">
        <g fill="#ffffff">
          <ellipse cx="16" cy="8" rx="4" ry="6.5" />
          <ellipse cx="16" cy="24" rx="4" ry="6.5" />
          <ellipse cx="8" cy="16" rx="6.5" ry="4" />
          <ellipse cx="24" cy="16" rx="6.5" ry="4" />
        </g>
        <circle cx="16" cy="16" r="3.5" fill="#facc15" />
      </svg>
    );
  }

  if (kind === 'petalOrange') {
    return (
      <svg viewBox="0 0 24 24" className={sizeClass} aria-hidden="true">
        <path
          d="M12 2C17.5 6 20 12.5 14 21C12.8 22.6 11.2 22.6 10 21C4 12.5 6.5 6 12 2Z"
          fill="#fb923c"
        />
        <path d="M12 5C14.5 8 15.5 13 12 18.5" stroke="#fde047" strokeWidth="1" fill="none" opacity="0.65" />
      </svg>
    );
  }

  if (kind === 'petalRose') {
    return (
      <svg viewBox="0 0 24 24" className={sizeClass} aria-hidden="true">
        <path
          d="M12 2C18 4.5 21 12 14.5 20.5C13 22.4 11 22.4 9.5 20.5C3 12 6 4.5 12 2Z"
          fill="#f43f5e"
        />
        <path d="M12 4.5C15 8 15 13.5 12 18" stroke="#fecdd3" strokeWidth="1" fill="none" opacity="0.7" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={sizeClass} aria-hidden="true">
      <path
        d="M12 2C17 6 19 12.5 13.8 20.5C12.7 22 11.3 22 10.2 20.5C5 12.5 7 6 12 2Z"
        fill="#facc15"
      />
      <path d="M12 5C14 8.5 14 13.5 12 18" stroke="#fef9c3" strokeWidth="1" fill="none" opacity="0.8" />
    </svg>
  );
}

export function FlowerShowerOverlay({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden no-print"
    >
      {PETAL_SEQUENCE.map((kind, idx) => {
        const dirClass = idx % 2 === 0 ? 'nmv-petal-a' : 'nmv-petal-b';
        const isBlossom = kind === 'marigold' || kind === 'rose' || kind === 'jasmine';
        const sizeClass = isBlossom
          ? idx % 3 === 0
            ? 'w-7 h-7 sm:w-8 sm:h-8 drop-shadow-sm'
            : 'w-5 h-5 sm:w-6 sm:h-6 drop-shadow-sm'
          : idx % 3 === 0
          ? 'w-5 h-5 sm:w-6 sm:h-6'
          : 'w-4 h-4 sm:w-5 sm:h-5';
        return (
          <span key={idx} className={`nmv-petal ${dirClass}`}>
            <FlowerGlyph kind={kind} sizeClass={sizeClass} />
          </span>
        );
      })}
    </div>
  );
}

export function SecretaryBirthdayBanner({
  schoolName,
  flowerShowerActive,
  onToggleFlowerShower,
  onReplayIntro,
}: {
  schoolName?: string;
  flowerShowerActive: boolean;
  onToggleFlowerShower: () => void;
  onReplayIntro?: () => void;
}) {
  const [shareMsg, setShareMsg] = useState('');
  const todayIso = getTodayISTParts().iso;
  const occasionBadge =
    todayIso === '2026-12-18'
      ? 'उद्या (१९ डिसेंबर २०२६) वाढदिवस सोहळा'
      : todayIso === BIRTHDAY_ISO
      ? 'आज वाढदिवस! १९ डिसेंबर २०२६'
      : `वाढदिवस विशेष · दिनांक: ${BIRTHDAY_DDMMYYYY}`;

  const resolvedSchool = schoolName || 'नॅशनल मराठी विद्यालय, सिल्लोड';

  function handleShareWhatsApp() {
    const schoolUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const txt = `🎂 *वाढदिवसाच्या हार्दिक शुभेच्छा!* 🌸💐\n\n*मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या*\n(संस्था सचिव, नॅशनल एज्युकेशन सोसायटी, सिल्लोड)\nदिनांक: ${BIRTHDAY_DDMMYYYY}\n\nआपणास उत्तम आरोग्य, दीर्घायुष्य, सुख-समृद्धी आणि उत्तरोत्तर प्रगती लाभो हीच सदिच्छा!\n\n— *${resolvedSchool}* परिवार\n${schoolUrl}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
    setShareMsg('शुभेच्छा संदेश WhatsApp वर शेअर करण्यासाठी तयार केला!');
    setTimeout(() => setShareMsg(''), 3500);
  }

  return (
    <section className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
      <div className="nmv-birthday-card relative overflow-hidden rounded-2xl sm:rounded-3xl bg-amber-600 bg-gradient-to-br from-amber-500 via-orange-600 to-rose-700 text-white border-2 border-amber-300/80 p-4 sm:p-7 lg:p-9">
        {/* Ambient card-local drifting petals */}
        {flowerShowerActive && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            {PETAL_SEQUENCE.slice(0, 8).map((kind, idx) => (
              <span key={idx} className="nmv-card-petal opacity-85">
                <FlowerGlyph kind={kind} sizeClass="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-sm" />
              </span>
            ))}
          </div>
        )}

        <div className="relative z-10 grid lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Uncropped Birthday Poster */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-md lg:max-w-lg rounded-2xl sm:rounded-3xl bg-amber-100 p-1.5 sm:p-2 shadow-2xl border-2 border-yellow-200/90">
              <img
                src={SECRETARY_BIRTHDAY_POSTER}
                alt="मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या – संस्था सचिव, यांना वाढदिवसाच्या हार्दिक शुभेच्छा"
                className="w-full h-auto object-contain rounded-xl sm:rounded-2xl block"
                loading="eager"
                decoding="async"
              />
            </div>
          </div>

          {/* Wishes & Details */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-4 sm:space-y-5 min-w-0">
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 border border-yellow-200/70 text-yellow-100 text-xs font-bold shadow-xs">
                <Cake className="w-4 h-4 text-yellow-200 shrink-0" />
                {occasionBadge}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-950/35 border border-white/25 text-white text-xs font-semibold font-mono-num">
                <Calendar className="w-3.5 h-3.5 text-yellow-200 shrink-0" />
                {BIRTHDAY_DDMMYYYY}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-bold text-yellow-200 uppercase tracking-widest flex items-center justify-center lg:justify-start gap-1.5">
                <Sparkles className="w-4 h-4 shrink-0" /> संस्था सचिव · विशेष वाढदिवस अभिष्टचिंतन
              </p>
              <h2 className="text-2xl sm:text-4xl xl:text-5xl font-black leading-tight text-white drop-shadow-md break-words">
                मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या
              </h2>
              <p className="text-sm sm:text-lg font-bold text-amber-100">
                संस्था सचिव, नॅशनल एज्युकेशन सोसायटी, सिल्लोड
              </p>
            </div>

            <p className="text-sm sm:text-base text-white/95 leading-relaxed bg-black/20 border border-white/20 rounded-2xl p-4 sm:p-5">
              मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या यांना वाढदिवसाच्या मनःपूर्वक हार्दिक शुभेच्छा! आपणास उत्तम आरोग्य, दीर्घायुष्य, सुख-समृद्धी व जनसेवेसाठी अखंड ऊर्जा लाभो हीच ईश्वरचरणी प्रार्थना.
              <span className="block mt-2 font-bold text-yellow-200">
                — शुभेच्छुक: {resolvedSchool} परिवार (मुख्याध्यापक, शिक्षकवृंद, कर्मचारी, विद्यार्थी व पालक)
              </span>
            </p>

            {shareMsg && (
              <p className="text-xs font-bold text-emerald-100 bg-emerald-900/50 border border-emerald-300/40 rounded-xl px-3.5 py-2 inline-block">
                {shareMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="w-full sm:w-auto justify-center px-5 py-2.5 sm:py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                शुभेच्छा WhatsApp वर शेअर करा
              </button>
              <button
                type="button"
                onClick={onToggleFlowerShower}
                className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-3 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/35 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                {flowerShowerActive ? (
                  <>
                    <Pause className="w-4 h-4 shrink-0" /> पुष्पवृष्टी थांबवा
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 shrink-0" /> पुष्पवृष्टी सुरू करा
                  </>
                )}
              </button>
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-3 rounded-2xl bg-amber-950/35 hover:bg-amber-950/55 border border-yellow-200/45 text-yellow-100 text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" /> उद्घाटन Intro पहा
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
