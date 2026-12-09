import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Edit2, Plus, Printer, Trash2, X } from 'lucide-react';
import {
  PERIOD_SLOTS,
  SCHOOL_CLASSES,
  SCHOOL_DAYS,
  SCHOOL_DIVISIONS,
  SCHOOL_SUBJECTS,
  type Teacher,
  type TimetableEntry,
  type UserRole,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { PrintReportShell } from '../PrintReportShell';

interface TimetableModuleProps {
  role: UserRole;
  initialTeacherId?: number | null;
}

export function TimetableModule({ role, initialTeacherId }: TimetableModuleProps) {
  const canEdit = role === 'super_admin' || role === 'principal';
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [filterTeacherId, setFilterTeacherId] = useState<string>(initialTeacherId ? String(initialTeacherId) : '');
  const [filterClass, setFilterClass] = useState('सर्व');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [printMode, setPrintMode] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    teacher_id: initialTeacherId ? String(initialTeacherId) : '',
    class_name: 'इयत्ता ५ वी',
    division: 'अ',
    day_of_week: SCHOOL_DAYS[0],
    period_no: 1,
    time_slot: PERIOD_SLOTS[0].time_slot,
    subject: SCHOOL_SUBJECTS[0],
  });

  useEffect(() => {
    if (initialTeacherId) {
      setFilterTeacherId(String(initialTeacherId));
      setForm((p) => ({ ...p, teacher_id: String(initialTeacherId) }));
    }
  }, [initialTeacherId]);

  const loadData = useCallback(async () => {
    setError('');
    const params = new URLSearchParams();
    if (filterTeacherId) params.set('teacher_id', filterTeacherId);
    if (filterClass && filterClass !== 'सर्व') params.set('class_name', filterClass);

    const ttPromise = apiFetch<TimetableEntry[]>(`/api/timetables?${params.toString()}`);
    if (canEdit) {
      const [ttRes, tRes] = await Promise.all([ttPromise, apiFetch<Teacher[]>('/api/teachers')]);
      setEntries(ttRes);
      setTeachers(tRes);
      if (!form.teacher_id && tRes.length > 0) {
        setForm((p) => ({ ...p, teacher_id: String(tRes[0].id) }));
      }
    } else {
      setEntries(await ttPromise);
    }
  }, [canEdit, filterTeacherId, filterClass, form.teacher_id]);

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const payload = { ...form, teacher_id: Number(form.teacher_id) };
      if (editingId) {
        await apiFetch(`/api/timetables/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        setMsg('वेळापत्रक तासिका यशस्वीरित्या अद्ययावत केली.');
      } else {
        await apiFetch('/api/timetables', { method: 'POST', body: JSON.stringify(payload) });
        setMsg('नवीन तासिका वेळापत्रकात जोडली.');
      }
      setEditingId(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'वेळापत्रक जतन करताना त्रुटी आली.');
    }
  }

  async function handleDelete(id: number) {
    setError('');
    try {
      await apiFetch(`/api/timetables/${id}`, { method: 'DELETE' });
      setMsg('तासिका नोंद हटवली.');
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'नोंद हटवता आली नाही.');
    }
  }

  function startEdit(item: TimetableEntry) {
    setEditingId(item.id);
    setForm({
      teacher_id: String(item.teacher_id),
      class_name: item.class_name,
      division: item.division,
      day_of_week: item.day_of_week,
      period_no: item.period_no,
      time_slot: item.time_slot,
      subject: item.subject,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (printMode) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> A4 वेळापत्रक प्रिंट / PDF
          </button>
          <button type="button" onClick={() => setPrintMode(false)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">
            मागे जा
          </button>
        </div>
        <PrintReportShell
          title={canEdit ? 'शिक्षक व वर्ग साप्ताहिक वेळापत्रक' : 'माझे साप्ताहिक अध्यापन वेळापत्रक'}
          subtitle={`${filterClass !== 'सर्व' ? filterClass : 'सर्व नियुक्त वर्ग'}`}
        >
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">वार</th>
                <th className="p-2 text-center">तासिका</th>
                <th className="p-2 text-left">वेळ</th>
                <th className="p-2 text-left">इयत्ता / तुकडी</th>
                <th className="p-2 text-left">विषय</th>
                <th className="p-2 text-left">शिक्षक</th>
              </tr>
            </thead>
            <tbody>
              {SCHOOL_DAYS.flatMap((day) =>
                entries
                  .filter((e) => e.day_of_week === day)
                  .sort((a, b) => a.period_no - b.period_no)
                  .map((e) => (
                    <tr key={e.id}>
                      <td className="p-2 font-semibold">{e.day_of_week}</td>
                      <td className="p-2 text-center tabular-nums">{e.period_no}</td>
                      <td className="p-2 tabular-nums">{e.time_slot}</td>
                      <td className="p-2">{e.class_name} ({e.division})</td>
                      <td className="p-2 font-semibold">{e.subject}</td>
                      <td className="p-2">{e.teacher_name}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </PrintReportShell>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-blue-700" />
            {canEdit ? 'शिक्षक व वर्ग वेळापत्रक व्यवस्थापन' : 'माझे अध्यापन व वर्ग वेळापत्रक'}
          </h2>
          <p className="text-xs text-slate-500">
            {canEdit
              ? 'तुमच्या अखत्यारीतील शिक्षकांच्या तासिका, विषय व इयत्तानिहाय वेळापत्रक तयार व अद्ययावत करा'
              : 'तुमच्या नियुक्त वर्गांचे व विषयांचे साप्ताहिक तासिका वेळापत्रक'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPrintMode(true)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Printer className="w-4 h-4" /> A4 प्रिंट / PDF
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700">{msg}</div>}
      {error && <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">{error}</div>}

      {/* Principal / Super Admin Add or Update Form */}
      {canEdit && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">{editingId ? 'तासिका वेळापत्रक संपादन' : 'नवीन तासिका जोडा'}</h3>
            {editingId && (
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-xs text-slate-500 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> रद्द करा
              </button>
            )}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">शिक्षक निवडा *</label>
              <select
                required
                value={form.teacher_id}
                onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">-- शिक्षक निवडा --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name} ({t.emp_code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">इयत्ता *</label>
              <select
                value={form.class_name}
                onChange={(e) => setForm({ ...form, class_name: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">तुकडी</label>
              <select
                value={form.division}
                onChange={(e) => setForm({ ...form, division: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="सर्व">सर्व तुकडी</option>
                {SCHOOL_DIVISIONS.map((d) => (
                  <option key={d} value={d}>तुकडी {d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">वार *</label>
              <select
                value={form.day_of_week}
                onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {SCHOOL_DAYS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">तासिका क्रमांक</label>
              <select
                value={form.period_no}
                onChange={(e) => {
                  const pNo = Number(e.target.value);
                  const found = PERIOD_SLOTS.find((s) => s.period_no === pNo);
                  setForm({
                    ...form,
                    period_no: pNo,
                    time_slot: found ? found.time_slot : form.time_slot,
                  });
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {PERIOD_SLOTS.map((p) => (
                  <option key={p.period_no} value={p.period_no}>
                    तासिका {p.period_no} ({p.time_slot})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">वेळ</label>
              <input
                required
                value={form.time_slot}
                onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">विषय *</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {SCHOOL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> {editingId ? 'बदल जतन करा' : 'वेळापत्रकात जोडा'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      {canEdit && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 items-stretch sm:items-center">
          <select
            value={filterTeacherId}
            onChange={(e) => setFilterTeacherId(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="">सर्व अखत्यारीतील शिक्षक</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name} ({t.emp_code})
              </option>
            ))}
          </select>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="सर्व">सर्व इयत्ता</option>
            {SCHOOL_CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      )}

      {/* Day-wise Timetable Cards */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SCHOOL_DAYS.map((day) => {
          const dayRows = entries.filter((e) => e.day_of_week === day).sort((a, b) => a.period_no - b.period_no);
          return (
            <div key={day} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h4 className="text-sm font-bold text-blue-900 dark:text-blue-300">{day}</h4>
                <span className="text-xs text-slate-500 tabular-nums">{dayRows.length} तासिका</span>
              </div>
              <div className="p-3 space-y-2">
                {dayRows.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">तासिका नोंदवलेली नाही.</p>
                ) : (
                  dayRows.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          तासिका {item.period_no} · {item.subject}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                          {item.class_name} (तुकडी {item.division}) · <span className="tabular-nums">{item.time_slot}</span>
                        </p>
                        <p className="text-slate-500 mt-0.5">शिक्षक: {item.teacher_name}</p>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1 rounded text-blue-700 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                            title="संपादन"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1 rounded text-red-600 hover:bg-red-50 dark:hover:bg-slate-800 cursor-pointer"
                            title="हटवा"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
