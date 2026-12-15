declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_ID_PATTERN = /^(G|GT|AW)-[A-Z0-9]{4,18}$/i;
let loadedMeasurementId: string | null = null;

export function resolveGaMeasurementId(settings?: Record<string, string>): string {
  const fromSettings = (settings?.ga_measurement_id || '').trim();
  if (GA_ID_PATTERN.test(fromSettings)) return fromSettings.toUpperCase();
  const fromEnv = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (GA_ID_PATTERN.test(fromEnv)) return fromEnv.toUpperCase();
  return '';
}

export function disableAnalyticsTracking(measurementId?: string) {
  if (typeof window === 'undefined') return;
  if (measurementId && GA_ID_PATTERN.test(measurementId)) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] = true;
  }
  if (loadedMeasurementId) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${loadedMeasurementId}`] = true;
  }
}

export function initGoogleAnalytics(measurementId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!GA_ID_PATTERN.test(measurementId)) return;

  (window as unknown as Record<string, unknown>)[`ga-disable-${measurementId}`] = false;
  if (loadedMeasurementId === measurementId && typeof window.gtag === 'function') {
    return;
  }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  if (!document.getElementById(`ga4-script-${measurementId}`)) {
    const script = document.createElement('script');
    script.id = `ga4-script-${measurementId}`;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });
  loadedMeasurementId = measurementId;
}

export function trackPageView(
  pagePath: string,
  pageTitle: string,
  enabled: boolean,
  measurementId: string
) {
  if (!enabled || !GA_ID_PATTERN.test(measurementId) || typeof window === 'undefined') return;
  initGoogleAnalytics(measurementId);
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: pageTitle,
      send_to: measurementId,
    });
  }
}

export function trackAnalyticsEvent(
  eventName: string,
  params: Record<string, string | number | boolean>,
  enabled: boolean,
  measurementId: string
) {
  if (!enabled || !GA_ID_PATTERN.test(measurementId) || typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, {
      ...params,
      send_to: measurementId,
    });
  }
}
