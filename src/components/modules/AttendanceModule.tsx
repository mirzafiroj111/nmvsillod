import { useCallback, useEffect, useState } from 'react';
import {
  CheckSquare,
  FileSpreadsheet,
  History,
  MessageSquare,
  Printer,
  Save,
} from 'lucide-react';
import {
  SCHOOL_CLASSES,
  SCHOOL_DIVISIONS,
  type AttendanceRow,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY, getTodayISTParts } from '../../utils/date';
import { exportToExcel } from '../../utils/excel';
import { PrintReportShell } from '../PrintReportShell';

interface MonthlyRow {
  student_id: number;
  gr_no: string;
  roll_no: string;
  full_name: string;
  class_name: string;
  division: string;
  total_days: number;
  present_days: number;
  absent_days: number;
  leave_days: number;
}

interface AttLog {
  id: number;
  student_name: string;
  date: string;
  old_status: string;
  new_status: string;
  changed_by: string;
  reason: string;
  changed_at: string;
}

export function AttendanceModule({ role, assignedClasses = [] }: { role: UserRole; assignedClasses?: string[] }) {
  const isTeacher = role === 'teacher';
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const availableClasses = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [subTab, setSubTab] = useState<'daily' | 'monthly' | 'absent' | 'logs'>('daily');
  const [date, setDate] = useState(getTodayISTParts().iso);
  const [month, setMonth] = useState(getTodayISTParts().iso.slice(0, 7));
  const [classFilter, setClassFilter] = useState(isTeacher ? assignedClasses[0] || '' : 'इयत्ता ५ वी');
  const [divFilter, setDivFilter] = useState('अ');

  useEffect(() => {
    if (isTeacher) {
      setClassFilter((prev) => (assignedClasses.includes(prev) ? prev : assignedClasses[0] || ''));
    }
  }, [isTeacher, assignedClasses]);

  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [draftStatus, setDraftStatus] = useState<Record<number, 'present' | 'absent' | 'leave'>>({});
  const [changeReason, setChangeReason] = useState('');
  const [monthlyRows, setMonthlyRows] = useState<MonthlyRow[]>([]);
  const [logs, setLogs] = useState<AttLog[]>([]);
  const [msg, setMsg] = useState('');
  const [printMode, setPrintMode] = useState(false);

  const loadDaily = useCallback(async () => {
    const params = new URLSearchParams({ date, class_name: classFilter, division: divFilter });
    const data = await apiFetch<AttendanceRow[]>(`/api/attendance?${params.toString()}`);
    setRows(data);
    const map: Record<number, 'present' | 'absent' | 'leave'> = {};
    for (const r of data) {
      map[r.student_id] = r.status === 'unmarked' ? 'present' : r.status;
    }
    setDraftStatus(map);
  }, [date, classFilter, divFilter]);

  const loadMonthly = useCallback(async () => {
    const params = new URLSearchParams({ month, class_name: classFilter, division: divFilter });
    const data = await apiFetch<MonthlyRow[]>(`/api/attendance/monthly?${params.toString()}`);
    setMonthlyRows(data);
  }, [month, classFilter, divFilter]);

  useEffect(() => {
    if (subTab === 'daily' || subTab === 'absent') loadDaily().catch(() => {});
    if (subTab === 'monthly') loadMonthly().catch(() => {});
    if (subTab === 'logs') apiFetch<AttLog[]>('/api/attendance/logs').then(setLogs).catch(() => {});
  }, [subTab, loadDaily, loadMonthly]);

  function markAllPresent() {
    const next: Record<number, 'present' | 'absent' | 'leave'> = {};
    rows.forEach((r) => {
      next[r.student_id] = 'present';
    });
    setDraftStatus(next);
  }

  async function saveBulkAttendance() {
    setMsg('');
    const records = rows.map((r) => ({
      student_id: r.student_id,
      status: draftStatus[r.student_id] || 'present',
    }));
    await apiFetch('/api/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify({ date, records, reason: changeReason || 'नियमित हजेरी नोंद' }),
    });
    setMsg('संपूर्ण वर्गाची हजेरी यशस्वीरित्या जतन केली आहे.');
    setChangeReason('');
    loadDaily();
  }

  function sendAbsentWhatsApp(r: AttendanceRow) {
    const schoolUrl = window.location.origin;
    const formattedDate = formatDateDDMMYYYY(date);
    const text = `नमस्कार ${r.parent_name},\nनॅशनल मराठी विद्यालय, सिल्लोड येथून सूचना: आपला पाल्य *${r.full_name}* (${r.class_name} - ${r.division}) आज दिनांक ${formattedDate} रोजी शाळेत *गैरहजर* आहे. कृपया कारण कळवावे.\n\n🌐 शाळेची वेबसाईट: ${schoolUrl}`;
    const phone = (r.parent_mobile || '').replace(/\D/g, '');
    const waUrl = phone.length === 10 ? `https://wa.me/91${phone}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  const absentList = rows.filter((r) => (draftStatus[r.student_id] || r.status) === 'absent');

  if (printMode) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 प्रिंट / PDF जतन करा
          </button>
          <button type="button" onClick={() => setPrintMode(false)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell
          title={subTab === 'monthly' ? 'मासिक हजेरी अहवाल' : 'दैनंदिन हजेरी रजिस्टर'}
          subtitle={`${classFilter} (${divFilter}) · ${subTab === 'monthly' ? month : formatDateDDMMYYYY(date)}`}
        >
          {subTab === 'monthly' ? (
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="p-2 text-left">रोल क्र.</th>
                  <th className="p-2 text-left">विद्यार्थ्याचे नाव</th>
                  <th className="p-2 text-right">एकूण दिवस</th>
                  <th className="p-2 text-right">उपस्थित</th>
                  <th className="p-2 text-right">गैरहजर</th>
                  <th className="p-2 text-right">रजा</th>
                  <th className="p-2 text-right">टक्केवारी</th>
                </tr>
              </thead>
              <tbody>
                {monthlyRows.map((m) => {
                  const pct = m.total_days > 0 ? Math.round((m.present_days / m.total_days) * 100) : 0;
                  return (
                    <tr key={m.student_id}>
                      <td className="p-2 tabular-nums">{m.roll_no || '-'}</td>
                      <td className="p-2 font-semibold">{m.full_name}</td>
                      <td className="p-2 text-right tabular-nums">{m.total_days}</td>
                      <td className="p-2 text-right tabular-nums">{m.present_days}</td>
                      <td className="p-2 text-right tabular-nums">{m.absent_days}</td>
                      <td className="p-2 text-right tabular-nums">{m.leave_days}</td>
                      <td className="p-2 text-right font-bold tabular-nums">{pct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="p-2 text-left">रोल क्र.</th>
                  <th className="p-2 text-left">GR क्र.</th>
                  <th className="p-2 text-left">विद्यार्थ्याचे नाव</th>
                  <th className="p-2 text-left">उपस्थिती स्थिती</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = draftStatus[r.student_id] || r.status;
                  return (
                    <tr key={r.student_id}>
                      <td className="p-2 tabular-nums">{r.roll_no || '-'}</td>
                      <td className="p-2 font-mono-num">{r.gr_no}</td>
                      <td className="p-2 font-semibold">{r.full_name}</td>
                      <td className="p-2">{st === 'present' ? 'उपस्थित' : st === 'absent' ? 'अनुपस्थित' : 'रजा'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </PrintReportShell>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {isTeacher ? 'माझ्या वर्गाची डिजिटल हजेरी' : 'डिजिटल हजेरी प्रणाली'}
          </h2>
          <p className="text-xs text-slate-500">
            {isTeacher && assignedClasses.length > 0
              ? `नियुक्त वर्ग: ${assignedClasses.join(', ')} · दैनंदिन व मासिक हजेरी`
              : 'वर्गनिहाय व तुकडीनिहाय दैनंदिन आणि मासिक हजेरी व्यवस्थापन'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl">
          {[
            { id: 'daily', label: 'दैनंदिन हजेरी' },
            { id: 'monthly', label: 'मासिक अहवाल' },
            { id: 'absent', label: `गैरहजर (${absentList.length})` },
            { id: 'logs', label: 'बदलांची नोंद' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                subTab === t.id ? 'bg-blue-800 text-white' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}

      {teacherHasNoClasses && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold">
          तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
        </div>
      )}

      {/* Filter Toolbar */}
      {subTab !== 'logs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="w-full sm:w-auto flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3">
            {subTab === 'monthly' ? (
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            ) : (
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            )}
            <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {!isTeacher && <option value="सर्व">सर्व इयत्ता</option>}
              {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
              {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={divFilter} onChange={(e) => setDivFilter(e.target.value)} className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="सर्व">सर्व तुकडी</option>
              {SCHOOL_DIVISIONS.map((d) => <option key={d} value={d}>तुकडी {d}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {subTab === 'daily' && (
              <>
                <button type="button" disabled={teacherHasNoClasses || rows.length === 0} onClick={markAllPresent} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                  <CheckSquare className="w-4 h-4 text-green-700" /> सर्व उपस्थित
                </button>
                <button type="button" disabled={teacherHasNoClasses || rows.length === 0} onClick={saveBulkAttendance} className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                  <Save className="w-4 h-4" /> हजेरी जतन करा
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                exportToExcel(
                  subTab === 'monthly'
                    ? monthlyRows.map((m) => ({
                        'रोल क्र.': m.roll_no,
                        'नाव': m.full_name,
                        'एकूण दिवस': m.total_days,
                        'उपस्थित': m.present_days,
                        'गैरहजर': m.absent_days,
                        'रजा': m.leave_days,
                      }))
                    : rows.map((r) => ({
                        'रोल क्र.': r.roll_no,
                        'GR क्र.': r.gr_no,
                        'नाव': r.full_name,
                        'स्थिती': draftStatus[r.student_id] || r.status,
                      })),
                  `hajeri_${classFilter}_${subTab === 'monthly' ? month : date}.xlsx`
                )
              }
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-green-700" /> Excel
            </button>
            <button type="button" onClick={() => setPrintMode(true)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Printer className="w-4 h-4" /> PDF / प्रिंट
            </button>
          </div>
        </div>
      )}

      {subTab === 'daily' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
          <input
            type="text"
            value={changeReason}
            onChange={(e) => setChangeReason(e.target.value)}
            placeholder="हजेरीमध्ये बदल असल्यास त्याचे कारण येथे लिहा (पर्यायी)..."
            className="w-full sm:w-96 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 px-3">रोल क्र.</th>
                  <th className="py-2.5 px-3">GR क्र.</th>
                  <th className="py-2.5 px-3">विद्यार्थ्याचे नाव</th>
                  <th className="py-2.5 px-3">स्थिती निवडा</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((r) => {
                  const st = draftStatus[r.student_id] || 'present';
                  return (
                    <tr key={r.student_id}>
                      <td className="py-2.5 px-3 tabular-nums">{r.roll_no || '-'}</td>
                      <td className="py-2.5 px-3 font-mono-num text-xs">{r.gr_no}</td>
                      <td className="py-2.5 px-3 font-semibold">{r.full_name}</td>
                      <td className="py-2.5 px-3">
                        <div className="inline-flex gap-1.5">
                          {(
                            [
                              { val: 'present', label: 'उपस्थित', active: 'bg-green-700 text-white' },
                              { val: 'absent', label: 'अनुपस्थित', active: 'bg-red-700 text-white' },
                              { val: 'leave', label: 'रजा', active: 'bg-amber-600 text-white' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.val}
                              type="button"
                              onClick={() => setDraftStatus((p) => ({ ...p, [r.student_id]: opt.val }))}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                st === opt.val ? opt.active : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'monthly' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                <th className="py-3 px-3">रोल क्र.</th>
                <th className="py-3 px-3">विद्यार्थ्याचे नाव</th>
                <th className="py-3 px-3 text-right">नोंदवलेले दिवस</th>
                <th className="py-3 px-3 text-right">उपस्थित</th>
                <th className="py-3 px-3 text-right">अनुपस्थित</th>
                <th className="py-3 px-3 text-right">रजा</th>
                <th className="py-3 px-3 text-right">उपस्थिती %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthlyRows.map((m) => {
                const pct = m.total_days > 0 ? Math.round((m.present_days / m.total_days) * 100) : 0;
                return (
                  <tr key={m.student_id}>
                    <td className="py-2.5 px-3 tabular-nums">{m.roll_no || '-'}</td>
                    <td className="py-2.5 px-3 font-semibold">{m.full_name}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{m.total_days}</td>
                    <td className="py-2.5 px-3 text-right text-green-700 font-semibold tabular-nums">{m.present_days}</td>
                    <td className="py-2.5 px-3 text-right text-red-600 font-semibold tabular-nums">{m.absent_days}</td>
                    <td className="py-2.5 px-3 text-right text-amber-600 tabular-nums">{m.leave_days}</td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">{pct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'absent' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5">
          {absentList.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">या वर्गात आज कोणीही विद्यार्थी गैरहजर नाही.</p>
          ) : (
            <div className="space-y-3">
              {absentList.map((r) => (
                <div key={r.student_id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-bold">{r.full_name} ({r.class_name} - {r.division})</p>
                    <p className="text-xs text-slate-500">पालक: {r.parent_name} · मोबाईल: {r.parent_mobile}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendAbsentWhatsApp(r)}
                    className="px-3.5 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" /> WhatsApp सूचना पाठवा
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 text-sm font-bold">
            <History className="w-4 h-4 text-blue-700" /> हजेरी बदलांचा इतिहास
          </div>
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="p-3">दिनांक</th>
                <th className="p-3">विद्यार्थी</th>
                <th className="p-3">जुनी स्थिती</th>
                <th className="p-3">नवीन स्थिती</th>
                <th className="p-3">बदल करणारे</th>
                <th className="p-3">कारण</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 tabular-nums font-mono-num">{formatDateDDMMYYYY(l.date)}</td>
                  <td className="p-3 font-semibold">{l.student_name}</td>
                  <td className="p-3">{l.old_status || 'प्रथम नोंद'}</td>
                  <td className="p-3 font-semibold text-blue-700">{l.new_status}</td>
                  <td className="p-3">{l.changed_by}</td>
                  <td className="p-3 text-slate-500">{l.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
