import { useEffect, useState } from 'react';
import { Printer, Upload } from 'lucide-react';
import { SCHOOL_CLASSES, type Student, type UserRole } from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY } from '../../utils/date';
import { mapExcelToStudents, parseExcelFile } from '../../utils/excel';
import { SchoolCrest } from '../SchoolCrest';

export function IdCardModule({ role, assignedClasses = [] }: { role: UserRole; assignedClasses?: string[] }) {
  const isTeacher = role === 'teacher';
  const teacherHasNoClasses = isTeacher && assignedClasses.length === 0;
  const availableClasses = isTeacher ? assignedClasses : SCHOOL_CLASSES;

  const [students, setStudents] = useState<Student[]>([]);
  const [classFilter, setClassFilter] = useState(isTeacher ? assignedClasses[0] || '' : 'सर्व');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [excelCards, setExcelCards] = useState<Student[] | null>(null);
  const [side, setSide] = useState<'both' | 'front' | 'back'>('both');
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isTeacher) {
      setClassFilter((prev) => (assignedClasses.includes(prev) ? prev : assignedClasses[0] || ''));
    }
  }, [isTeacher, assignedClasses]);

  useEffect(() => {
    apiFetch<Record<string, string>>('/api/public/settings').then(setSettings).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ class_name: classFilter, limit: '200' });
    apiFetch<{ students: Student[] }>(`/api/students?${params.toString()}`)
      .then((res) => {
        setStudents(res.students);
        setSelectedIds(res.students.map((s) => s.id));
      })
      .catch(() => {});
  }, [classFilter]);

  async function handleExcelCards(file: File) {
    const raw = await parseExcelFile(file);
    const mapped = mapExcelToStudents(raw)
      .filter((r) => r._valid)
      .map((r, i) => ({
        id: 10000 + i,
        gr_no: r.gr_no,
        roll_no: r.roll_no,
        full_name: r.full_name,
        photo_url: '',
        dob: r.dob,
        gender: r.gender,
        blood_group: r.blood_group,
        class_name: r.class_name,
        division: r.division,
        admission_date: r.admission_date,
        parent_name: r.parent_name,
        parent_mobile: r.parent_mobile,
        address: r.address,
        academic_info: r.academic_info,
      }));
    setExcelCards(mapped);
  }

  const displayList = excelCards || students.filter((s) => selectedIds.includes(s.id));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">डिजिटल विद्यार्थी ओळखपत्र प्रणाली (ID Card)</h2>
          <p className="text-xs text-slate-500">समोरील व मागील बाजूचे डिझाइन · Excel मधून थेट ओळखपत्रे तयार करा व A4 प्रिंट घ्या</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={classFilter}
            onChange={(e) => {
              setExcelCards(null);
              setClassFilter(e.target.value);
            }}
            className="w-full sm:w-auto px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {!isTeacher && <option value="सर्व">सर्व इयत्ता</option>}
            {teacherHasNoClasses && <option value="">नेमलेला वर्ग नाही</option>}
            {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={side}
            onChange={(e) => setSide(e.target.value as typeof side)}
            className="w-full sm:w-auto px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="both">समोरील + मागील बाजू</option>
            <option value="front">फक्त समोरील बाजू</option>
            <option value="back">फक्त मागील बाजू</option>
          </select>
          {!isTeacher && (
            <label className="px-3 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4" /> Excel मधून ओळखपत्रे
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && handleExcelCards(e.target.files[0])} />
            </label>
          )}
          <button
            type="button"
            disabled={teacherHasNoClasses}
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" /> सर्व ओळखपत्रे प्रिंट / PDF
          </button>
        </div>
      </div>

      {teacherHasNoClasses && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-semibold no-print">
          तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही. कृपया मुख्याध्यापकांशी संपर्क साधून वर्ग नेमून घ्या.
        </div>
      )}

      {/* Quick Select Checkboxes */}
      {!excelCards && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap gap-2 items-center no-print text-xs">
          <button
            type="button"
            onClick={() => setSelectedIds(students.map((s) => s.id))}
            className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
          >
            सर्व निवडा
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
          >
            निवड काढा
          </button>
          <span className="text-slate-500">निवडलेले: {selectedIds.length}</span>
          <div className="w-full flex flex-wrap gap-2 pt-1 max-h-24 overflow-y-auto">
            {students.map((s) => (
              <label key={s.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(s.id)}
                  onChange={(e) =>
                    setSelectedIds((prev) =>
                      e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                    )
                  }
                />
                <span>{s.full_name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* ID Cards Grid */}
      <div
        className={`a4-print-sheet grid gap-6 print:gap-4 ${
          side === 'both' ? 'md:grid-cols-2 print:grid-cols-1' : 'md:grid-cols-2 print:grid-cols-2'
        }`}
      >
        {displayList.map((s) => (
          <div
            key={s.id}
            className={`flex flex-wrap gap-3 justify-center print-break-inside-avoid ${
              side === 'both' ? 'print:flex-nowrap print:justify-between' : ''
            }`}
          >
            {/* Front Side */}
            {(side === 'both' || side === 'front') && (
              <div className="w-full max-w-[320px] print:w-[88mm] print:max-w-[88mm] rounded-xl overflow-hidden border-2 border-blue-900 bg-white text-slate-900 shadow-sm print:shadow-none flex flex-col">
                <div className="bg-blue-900 text-white px-3 py-2.5 flex items-center gap-2.5">
                  <SchoolCrest className="w-8 h-8 shrink-0" logoUrl={settings.school_logo} />
                  <div>
                    <p className="text-xs font-bold leading-tight">{settings.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}</p>
                    <p className="text-[10px] text-orange-300 truncate max-w-[230px]">{settings.location || 'ता. सिल्लोड, जि. छत्रपती संभाजीनगर'}</p>
                  </div>
                </div>
                <div className="bg-orange-600 text-white text-center text-[10px] font-bold py-0.5">
                  विद्यार्थी ओळखपत्र (STUDENT ID CARD)
                </div>
                <div className="p-3 flex gap-3 items-center">
                  <div className="w-20 h-24 rounded-lg border border-slate-300 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {s.photo_url ? (
                      <img src={s.photo_url} alt={s.full_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-blue-900">{s.full_name.charAt(0)}</span>
                    )}
                  </div>
                  <div className="text-[11px] space-y-1 flex-1">
                    <p className="font-bold text-xs text-blue-950">{s.full_name}</p>
                    <p><span className="text-slate-500">GR क्र.:</span> <span className="font-mono-num font-semibold">{s.gr_no}</span></p>
                    <p><span className="text-slate-500">इयत्ता:</span> {s.class_name} ({s.division})</p>
                    <p><span className="text-slate-500">जन्मतारीख:</span> <span className="tabular-nums font-mono-num">{formatDateDDMMYYYY(s.dob) || '-'}</span></p>
                    {s.blood_group && <p><span className="text-slate-500">रक्तगट:</span> <span className="font-bold text-red-700">{s.blood_group}</span></p>}
                  </div>
                </div>
                <div className="mt-auto px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[10px]">
                  <span className="font-mono-num">संपर्क: {s.parent_mobile || '-'}</span>
                  <span className="font-semibold text-blue-900">मुख्याध्यापक स्वाक्षरी</span>
                </div>
              </div>
            )}

            {/* Back Side */}
            {(side === 'both' || side === 'back') && (
              <div className="w-full max-w-[320px] print:w-[88mm] print:max-w-[88mm] rounded-xl overflow-hidden border-2 border-slate-400 bg-white text-slate-900 shadow-sm print:shadow-none flex flex-col justify-between p-4 text-[11px]">
                <div className="space-y-1.5">
                  <p className="font-bold text-blue-950 text-xs border-b border-slate-200 pb-1">
                    महत्त्वाची माहिती व पत्ता
                  </p>
                  <p><span className="font-semibold">पालकांचे नाव:</span> {s.parent_name || '-'}</p>
                  <p><span className="font-semibold">पालक मोबाईल:</span> <span className="font-mono-num">{s.parent_mobile || '-'}</span></p>
                  <p><span className="font-semibold">रहिवासी पत्ता:</span> {s.address || '-'}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200 text-[10px] text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800">सूचना:</p>
                  <p>१. शाळेत येताना हे ओळखपत्र सोबत ठेवणे अनिवार्य आहे.</p>
                  <p>२. हे ओळखपत्र हरवल्यास कृपया शाळा कार्यालयात संपर्क साधावा.</p>
                  <p className="font-bold text-blue-900 pt-1">
                    शाळेचा पत्ता: {settings.school_name || 'नॅशनल मराठी विद्यालय, सिल्लोड'}, {settings.location || 'जि. छत्रपती संभाजीनगर'} · फोन: {settings.phone || '02438-222450'}
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
