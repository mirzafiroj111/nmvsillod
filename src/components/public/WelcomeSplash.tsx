import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SchoolCrest } from '../SchoolCrest';

interface WelcomeSplashProps {
  schoolName: string;
  schoolLogo: string;
  onFinish: () => void;
}

export function WelcomeSplash({ schoolName, schoolLogo, onFinish }: WelcomeSplashProps) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFading(true);
      const hideTimer = setTimeout(() => {
        onFinish();
      }, 700);
      return () => clearTimeout(hideTimer);
    }, 3800);
    return () => clearTimeout(timer);
  }, [onFinish]);

  // Generate falling flower petals data
  const petals = Array.from({ length: 28 }).map((_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: Math.floor(Math.random() * 14) + 12,
    duration: Math.random() * 2.5 + 2.5,
    delay: Math.random() * 1.5,
    rotation: Math.random() * 360,
    color: ['#f43f5e', '#fb7185', '#fda4af', '#facc15', '#f97316'][Math.floor(Math.random() * 5)],
  }));

  return (
    <div
      className={`fixed inset-0 z-50 bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-950 text-white flex flex-col items-center justify-center p-4 overflow-hidden transition-opacity duration-700 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Falling Petals Effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {petals.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full opacity-80 animate-fall"
            style={{
              left: `${p.left}%`,
              top: '-20px',
              width: `${p.size}px`,
              height: `${p.size * 0.7}px`,
              backgroundColor: p.color,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`,
              animationIterationCount: 'infinite',
              animationTimingFunction: 'linear',
              transform: `rotate(${p.rotation}deg)`,
              boxShadow: '0 0 8px rgba(255, 255, 255, 0.4)',
            }}
          />
        ))}
      </div>

      {/* Inline Keyframes for falling petals */}
      <style>{`
        @keyframes fall {
          0% {
            transform: translateY(-20px) rotate(0deg) translateX(0px);
            opacity: 1;
          }
          50% {
            transform: translateY(50vh) rotate(180deg) translateX(30px);
            opacity: 0.9;
          }
          100% {
            transform: translateY(105vh) rotate(360deg) translateX(-30px);
            opacity: 0;
          }
        }
        .animate-fall {
          animation-name: fall;
        }
      `}</style>

      {/* Content Splash */}
      <div className="relative z-10 text-center space-y-6 max-w-2xl px-4 animate-bounce-once">
        <div className="w-24 h-24 sm:w-32 sm:h-32 mx-auto rounded-3xl bg-white/10 border-2 border-white/20 backdrop-blur-xl flex items-center justify-center shadow-2xl p-4">
          <SchoolCrest className="w-full h-full" logoUrl={schoolLogo} />
        </div>

        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/30 border border-orange-400/50 text-orange-300 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="w-4 h-4 text-orange-400 animate-spin" /> सुस्वागतम
          </div>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-wide font-khand text-white drop-shadow-lg">
            {schoolName || 'नॅशनल मराठी विद्यालय, सिल्लोड'}
          </h1>
          <p className="text-blue-100 text-base sm:text-xl font-poppins font-light tracking-wide max-w-xl mx-auto">
            या शाळेच्या संकेतस्थळावर आपले सहर्ष स्वागत आहे!
          </p>
        </div>

        <div className="pt-6">
          <button
            type="button"
            onClick={onFinish}
            className="px-8 py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold shadow-xl shadow-orange-950/50 text-sm tracking-wider cursor-pointer transition-transform hover:scale-105"
          >
            वेबसाईट प्रविष्ट करा →
          </button>
        </div>
      </div>
    </div>
  );
}
