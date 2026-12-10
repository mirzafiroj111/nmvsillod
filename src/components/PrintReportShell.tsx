import { useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '../utils/api';
import { getTodayISTParts } from '../utils/date';
import { SchoolCrest } from './SchoolCrest';

interface PrintReportShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  showSignatures?: boolean;
  settings?: Record<string, string>;
  signatureLabels?: [string, string, string];
}

export function PrintReportShell({
  title,
  subtitle,
  children,
  showSignatures = true,
  settings: propSettings,
  signatureLabels = ['वर्गशिक्षक स्वाक्षरी', 'परीक्षा विभाग प्रमुख', 'मुख्याध्यापक स्वाक्षरी व शिक्का'],
}: PrintReportShellProps) {
  const [loadedSettings, setLoadedSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    if (propSettings) return;
    apiFetch<Record<string, string>>('/api/public/settings')
      .then(setLoadedSettings)
      .catch(() => {});
  }, [propSettings]);

  const s = propSettings || loadedSettings;

  const todayStr = getTodayISTParts().formatted;

  return (
    <div className="a4-print-sheet bg-white text-slate-900 p-4 sm:p-8 rounded-xl border border-slate-200">
      {/* Official A4 School Header */}
      <div className="flex flex-col sm:flex-row print:flex-row items-start sm:items-center print:items-center justify-between border-b-2 border-blue-900 pb-4 mb-5 gap-4">
        <div className="flex items-center gap-4">
          <SchoolCrest className="w-14 h-14 shrink-0" logoUrl={s.school_logo} />
          <div>
            <p className="text-xs font-medium text-orange-700">{s.mandal_name || 'नॅशनल एज्युकेशन सोसायटी सिल्लोड संचालित'}</p>
            <h2 className="text-xl sm:text-2xl font-bold text-blue-950">{s.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}</h2>
            <p className="text-xs text-slate-600 tabular-nums">
              {s.location || 'सिल्लोड, जि. छत्रपती संभाजीनगर, महाराष्ट्र - ४३१११२'} · UDISE: {s.udise_code || '27190800105'}
              {s.established_year ? ` · स्थापना: ${s.established_year}` : ''}
            </p>
          </div>
        </div>
        <div className="text-right text-xs text-slate-600 tabular-nums shrink-0">
          <p className="font-semibold text-slate-800">{title}</p>
          {subtitle && <p>{subtitle}</p>}
          <p className="mt-1">दिनांक: {todayStr}</p>
        </div>
      </div>

      {children}

      {showSignatures && (
        <div className="mt-12 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 text-center text-xs text-slate-700 print-break-inside-avoid">
          <div>
            <div className="h-10" />
            <p className="border-t border-slate-400 pt-1.5 font-semibold">{signatureLabels[0]}</p>
          </div>
          <div>
            <div className="h-10" />
            <p className="border-t border-slate-400 pt-1.5 font-semibold">{signatureLabels[1]}</p>
          </div>
          <div>
            <div className="h-10" />
            <p className="border-t border-slate-400 pt-1.5 font-semibold">{signatureLabels[2]}</p>
          </div>
        </div>
      )}
    </div>
  );
}
