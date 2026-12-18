import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getTodayISTParts } from '../../utils/date';
import { SchoolCrest } from '../SchoolCrest';
import { FlowerGlyph, PETAL_SEQUENCE, SECRETARY_BIRTHDAY_POSTER } from './SecretaryBirthdayBanner';

interface InaugurationIntroProps {
  schoolName?: string;
  mandalName?: string;
  schoolLogo?: string;
  onComplete: () => void;
}

const TOTAL_MS = 20000;
const CURTAIN_OPEN_MS = 600;
const ACT2_MS = 5400;
const ACT3_MS = 13800;
const EXIT_MS = 18800;
const INAUGURATION_ISO = '2026-12-19';
const INAUGURATION_DDMMYYYY = '19/12/2026';

function BrassSamai({ className = 'w-10 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 128" className={className} aria-hidden="true">
      {/* Warm Glow */}
      <circle cx="32" cy="24" r="18" fill="rgba(250, 204, 21, 0.22)" />
      {/* Flickering Flame */}
      <g className="nmv-intro-flame">
        <path
          d="M32 6C38 15 41 21 38 29C36.5 32.5 27.5 32.5 26 29C23 21 26 15 32 6Z"
          fill="#f97316"
        />
        <path
          d="M32 13C35.5 19 37 23 35.2 28C34.2 30.2 29.8 30.2 28.8 28C27 23 28.5 19 32 13Z"
          fill="#fde047"
        />
      </g>
      {/* Lamp Oil Bowl */}
      <path d="M12 34H52C49 43 42 48 32 48C22 48 15 43 12 34Z" fill="#f59e0b" />
      <rect x="10" y="31" width="44" height="4" rx="2" fill="#fde047" />
      {/* Central Brass Stem */}
      <rect x="28" y="48" width="8" height="58" rx="3" fill="#d97706" />
      <ellipse cx="32" cy="60" rx="10" ry="3.5" fill="#fbbf24" />
      <ellipse cx="32" cy="78" rx="8" ry="3" fill="#fbbf24" />
      <ellipse cx="32" cy="94" rx="11" ry="3.5" fill="#fbbf24" />
      {/* Heavy Pedestal Base */}
      <path d="M18 106H46L52 120H12L18 106Z" fill="#b45309" />
      <rect x="10" y="118" width="44" height="5" rx="2.5" fill="#facc15" />
    </svg>
  );
}

export function InaugurationIntro({
  schoolName,
  mandalName,
  schoolLogo,
  onComplete,
}: InaugurationIntroProps) {
  const [curtainsOpen, setCurtainsOpen] = useState(false);
  const [act, setAct] = useState<1 | 2 | 3>(1);
  const [exiting, setExiting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(20);

  const todayIso = getTodayISTParts().iso;
  const occasionLine =
    todayIso === '2026-12-18'
      ? `उद्या सकाळी शुभ उद्घाटन सोहळा · ${INAUGURATION_DDMMYYYY}`
      : todayIso === INAUGURATION_ISO
      ? `आज शुभ उद्घाटन सोहळा · ${INAUGURATION_DDMMYYYY}`
      : `शुभ उद्घाटन सोहळा · ${INAUGURATION_DDMMYYYY}`;

  const resolvedSchool = schoolName || 'नॅशनल मराठी विद्यालय, सिल्लोड';
  const resolvedMandal = mandalName || 'नॅशनल एज्युकेशन सोसायटी, सिल्लोड';

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const tCurtain = window.setTimeout(() => setCurtainsOpen(true), CURTAIN_OPEN_MS);
    const tAct2 = window.setTimeout(() => setAct(2), ACT2_MS);
    const tAct3 = window.setTimeout(() => setAct(3), ACT3_MS);
    const tExit = window.setTimeout(() => setExiting(true), EXIT_MS);
    const tDone = window.setTimeout(() => onComplete(), TOTAL_MS);

    const startTime = Date.now();
    const tCountdown = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, Math.ceil((TOTAL_MS - elapsed) / 1000));
      setSecondsLeft(remaining);
    }, 200);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(tCurtain);
      window.clearTimeout(tAct2);
      window.clearTimeout(tAct3);
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
      window.clearInterval(tCountdown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="वेबसाईट उद्घाटन सोहळा"
      className={`nmv-intro-stage fixed inset-0 z-[100] h-screen w-screen overflow-hidden flex flex-col items-center justify-center text-white select-none no-print ${
        exiting ? 'nmv-intro-exit pointer-events-none' : ''
      }`}
    >
      {/* Rotating subtle golden ceremonial halos */}
      <div aria-hidden="true" className="nmv-intro-halo" />
      <div aria-hidden="true" className="nmv-intro-halo-inner" />

      {/* Continuous ceremonial flower shower inside intro */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {PETAL_SEQUENCE.slice(0, 22).map((kind, idx) => {
          const dirClass = idx % 2 === 0 ? 'nmv-petal-a' : 'nmv-petal-b';
          const isBlossom = kind === 'marigold' || kind === 'rose' || kind === 'jasmine';
          const sizeClass = isBlossom
            ? 'w-6 h-6 sm:w-8 sm:h-8 drop-shadow-md'
            : 'w-4 h-4 sm:w-5 sm:h-5';
          return (
            <span key={idx} className={`nmv-petal ${dirClass}`}>
              <FlowerGlyph kind={kind} sizeClass={sizeClass} />
            </span>
          );
        })}
      </div>

      {/* Ceremonial Corner Borders */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-3 sm:inset-5 border border-yellow-300/25 rounded-2xl"
      />

      {/* Skip control (top-right, accessible touch target) */}
      <div className="fixed top-5 right-5 sm:top-7 sm:right-8 z-40">
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-yellow-200/35 text-yellow-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-yellow-300"
        >
          वगळा <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Center Stage Content (3 Timed Acts across 10 seconds) */}
      <div className="relative z-20 w-full max-w-5xl mx-auto px-5 sm:px-8 text-center flex flex-col items-center justify-center">
        {/* ACT 1 (0.0s – 2.7s): School Crest & Grand Welcome */}
        {act === 1 && (
          <div className="flex flex-col items-center space-y-5 sm:space-y-6">
            <div className="nmv-intro-rise nmv-intro-crest-glow w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-white p-2.5 sm:p-3 border-2 border-yellow-300 flex items-center justify-center">
              <SchoolCrest className="w-full h-full" logoUrl={schoolLogo} />
            </div>

            <div className="nmv-intro-rise-delay-1 space-y-2.5">
              <p className="text-xs sm:text-base font-semibold text-yellow-200 tracking-wide">
                {resolvedMandal}
              </p>
              <h1 className="text-2xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight [text-wrap:balance] drop-shadow-lg">
                {resolvedSchool}
              </h1>
            </div>

            <div className="nmv-intro-rise-delay-2 flex items-center gap-3 w-full max-w-md justify-center pt-1">
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-yellow-300/70" />
              <span className="text-xs sm:text-sm font-semibold text-amber-200 whitespace-nowrap">
                भव्य डिजिटल वेबसाईट उद्घाटन सोहळा
              </span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-yellow-300/70" />
            </div>
          </div>
        )}

        {/* ACT 2 (2.7s – 6.8s): Inauguration by Hon. Abdul Sameer Bhaiya with Samai & Poster */}
        {act === 2 && (
          <div className="flex flex-col items-center space-y-4 sm:space-y-5 w-full">
            <p className="nmv-intro-rise text-xs sm:text-sm font-semibold text-yellow-200 tracking-wide">
              {occasionLine}
            </p>

            <div className="nmv-intro-rise-delay-1 flex items-center justify-center gap-3 sm:gap-8 w-full">
              <BrassSamai className="hidden sm:block w-12 h-24 md:w-14 md:h-28 shrink-0" />

              <div className="nmv-intro-crest-glow w-44 sm:w-60 md:w-64 lg:w-72 rounded-2xl bg-amber-100 p-1.5 sm:p-2 border-2 border-yellow-300 shrink-0">
                <img
                  src={SECRETARY_BIRTHDAY_POSTER}
                  alt="मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या – संस्था सचिव"
                  className="w-full h-auto max-h-[38vh] sm:max-h-[44vh] object-contain rounded-xl block"
                  loading="eager"
                />
              </div>

              <BrassSamai className="hidden sm:block w-12 h-24 md:w-14 md:h-28 shrink-0" />
            </div>

            <div className="nmv-intro-rise-delay-2 space-y-1.5 max-w-3xl">
              <p className="text-xs sm:text-base font-semibold text-orange-200">
                शुभहस्ते वेबसाईट उद्घाटन
              </p>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-yellow-200 leading-tight [text-wrap:balance] drop-shadow-md">
                मा. श्री. नगराध्यक्ष अब्दुल समीर भैय्या
              </h2>
              <p className="text-xs sm:text-base text-white/90 font-medium">
                संस्था सचिव, {resolvedMandal}
              </p>
            </div>
          </div>
        )}

        {/* ACT 3 (6.8s – 10.0s): Golden Ribbon Launch Reveal */}
        {act === 3 && (
          <div className="flex flex-col items-center space-y-5 sm:space-y-6 max-w-3xl">
            <div className="nmv-intro-rise flex items-center gap-4">
              <BrassSamai className="w-8 h-16 sm:w-11 sm:h-22 shrink-0" />
              <div className="nmv-intro-crest-glow w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white p-2 border-2 border-yellow-300">
                <SchoolCrest className="w-full h-full" logoUrl={schoolLogo} />
              </div>
              <BrassSamai className="w-8 h-16 sm:w-11 sm:h-22 shrink-0" />
            </div>

            <div className="nmv-intro-rise-delay-1 space-y-2.5">
              <div className="nmv-intro-ribbon-shine inline-block px-5 sm:px-8 py-2 rounded-lg bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 border border-yellow-200/80 shadow-xl">
                <p className="text-xs sm:text-base font-bold text-white whitespace-nowrap">
                  अधिकृत डिजिटल पोर्टलचे भव्य लोकार्पण
                </p>
              </div>
              <h2 className="text-2xl sm:text-5xl font-bold text-white leading-tight [text-wrap:balance] pt-1">
                ज्ञान, संस्कार आणि डिजिटल प्रगतीचे नवे पर्व
              </h2>
            </div>

            <p className="nmv-intro-rise-delay-2 text-xs sm:text-lg text-yellow-200 font-medium">
              {resolvedSchool} परिवारातर्फे हार्दिक स्वागत व मनःपूर्वक शुभेच्छा
            </p>
          </div>
        )}
      </div>

      {/* Royal Maroon & Gold Stage Curtains parting at start */}
      <div
        aria-hidden="true"
        className={`nmv-intro-curtain-panel-left fixed inset-y-0 left-0 w-1/2 z-30 border-r-2 border-yellow-400/70 pointer-events-none ${
          curtainsOpen ? 'nmv-intro-curtain-open-left' : ''
        }`}
      />
      <div
        aria-hidden="true"
        className={`nmv-intro-curtain-panel-right fixed inset-y-0 right-0 w-1/2 z-30 border-l-2 border-yellow-400/70 pointer-events-none ${
          curtainsOpen ? 'nmv-intro-curtain-open-right' : ''
        }`}
      />

      {/* Bottom 10-second golden progress rail & quiet countdown */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-5 sm:px-8 pb-4 sm:pb-5 flex flex-col gap-2 pointer-events-none">
        <div className="flex items-center justify-between text-xs text-yellow-100/85 font-medium tabular-nums">
          <span>{resolvedSchool}</span>
          <span>वेबसाईट सुरू होत आहे · {secondsLeft} सेकंद</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className="nmv-intro-progress-bar h-full w-full bg-gradient-to-r from-yellow-300 via-orange-400 to-rose-400" />
        </div>
      </div>
    </div>
  );
}
