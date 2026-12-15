import { useState } from 'react';
import { Cookie, Settings2, ShieldCheck, X } from 'lucide-react';
import type { PublicPageId } from '../../utils/seo';

export interface CookieConsentPreferences {
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'nmv_cookie_consent_v1';

export function loadSavedConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      necessary: true,
      analytics: parsed.analytics,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function persistConsent(analytics: boolean): CookieConsentPreferences {
  const prefs: CookieConsentPreferences = {
    necessary: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage restrictions
  }
  return prefs;
}

interface CookieConsentBannerProps {
  consent: CookieConsentPreferences | null;
  forceOpen: boolean;
  onCloseForceOpen: () => void;
  onChangeConsent: (prefs: CookieConsentPreferences) => void;
  onNavigate: (route: PublicPageId) => void;
}

export function CookieConsentBanner({
  consent,
  forceOpen,
  onCloseForceOpen,
  onChangeConsent,
  onNavigate,
}: CookieConsentBannerProps) {
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsDraft, setAnalyticsDraft] = useState<boolean>(consent?.analytics ?? false);

  const isVisible = !consent || forceOpen;
  if (!isVisible) return null;

  function applyChoice(allowAnalytics: boolean) {
    const saved = persistConsent(allowAnalytics);
    onChangeConsent(saved);
    setShowCustomize(false);
    onCloseForceOpen();
  }

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="कुकी आणि गोपनीयता संमती"
      className="fixed bottom-3 inset-x-3 sm:bottom-5 sm:right-5 sm:left-auto sm:max-w-lg z-50 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-4 sm:p-5 space-y-4 no-print"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center shrink-0">
            <Cookie className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              कुकी व गोपनीयता प्राधान्ये
            </h2>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              तुमच्या संमतीशिवाय कोणतीही Analytics कुकी सुरू केली जात नाही.
            </p>
          </div>
        </div>
        {consent && (
          <button
            type="button"
            onClick={() => {
              setShowCustomize(false);
              onCloseForceOpen();
            }}
            aria-label="बंद करा"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
        आम्ही वेबसाइट सुरळीत चालवण्यासाठी अत्यावश्यक तांत्रिक साठवणूक वापरतो आणि सार्वजनिक पृष्ठांच्या अभ्यासासाठी (केवळ तुमच्या परवानगीने) Google Analytics 4 वापरतो. अधिक माहितीसाठी{' '}
        <button
          type="button"
          onClick={() => {
            onNavigate('privacy');
            onCloseForceOpen();
          }}
          className="text-blue-800 dark:text-blue-300 font-bold underline cursor-pointer"
        >
          गोपनीयता धोरण
        </button>{' '}
        वाचा.
      </p>

      {showCustomize && (
        <div className="space-y-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                अत्यावश्यक तांत्रिक कुकीज / प्राधान्ये
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                लॉगिन सत्र सुरक्षा, थीम व तुमचे कुकी प्राधान्य जतन करण्यासाठी आवश्यक (कायम सुरू).
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0">
              आवश्यक
            </span>
          </div>

          <label className="flex items-start justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">विश्लेषण कुकीज (Google Analytics 4)</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                सार्वजनिक पानांना किती भेट दिली गेली हे समजण्यासाठी (प्रशासक लॉगिन सत्र वगळून).
              </p>
            </div>
            <input
              type="checkbox"
              checked={analyticsDraft}
              onChange={(e) => setAnalyticsDraft(e.target.checked)}
              className="mt-1 w-4 h-4 accent-blue-800 cursor-pointer shrink-0"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {!showCustomize ? (
          <button
            type="button"
            onClick={() => {
              setAnalyticsDraft(consent?.analytics ?? false);
              setShowCustomize(true);
            }}
            className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" /> सानुकूलित करा (Customize)
          </button>
        ) : (
          <button
            type="button"
            onClick={() => applyChoice(analyticsDraft)}
            className="px-3.5 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold cursor-pointer"
          >
            निवड जतन करा
          </button>
        )}
        <button
          type="button"
          onClick={() => applyChoice(false)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          नाकारा (Reject)
        </button>
        <button
          type="button"
          onClick={() => applyChoice(true)}
          className="px-4 py-2 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          सर्व स्वीकारा (Accept)
        </button>
      </div>
    </div>
  );
}
