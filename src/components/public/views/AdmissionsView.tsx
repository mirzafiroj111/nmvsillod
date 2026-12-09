import { useState, type FormEvent } from 'react';
import { GraduationCap, Printer } from 'lucide-react';
import { SCHOOL_CLASSES } from '../../../types';
import { apiFetch } from '../../../utils/api';

const STATUS_LABELS: Record<string, string> = {
  pending: 'तपासणी अधीन (Pending)',
  approved: 'मान्यता मिळाली (Approved)',
  enrolled: 'प्रवेश निश्चित (Enrolled)',
  rejected: 'नाकारले (Rejected)',
};

export function AdmissionsView() {
  const [admForm, setAdmForm] = useState({
    student_name: '',
    dob: '',
    gender: 'मुलगा',
    applying_class: 'इयत्ता १ ली',
    parent_name: '',
    parent_mobile: '',
    address: '',
    previous_school: '',
    previous_class: '',
    documents_info: 'जन्म दाखला, आधार कार्ड, शाळा सोडल्याचा दाखला',
    document_url: '',
  });
  const [admSubmitting, setAdmSubmitting] = useState(false);
  const [admError, setAdmError] = useState('');
  const [admSuccess, setAdmSuccess] = useState<{ application_no: string; student_name: string } | null>(null);

  const [trackAppNo, setTrackAppNo] = useState('');
  const [trackResult, setTrackResult] = useState<{
    application_no: string;
    student_name: string;
    applying_class: string;
    status: string;
    remarks: string;
  } | null>(null);
  const [trackError, setTrackError] = useState('');

  async function handleAdmissionSubmit(e: FormEvent) {
    e.preventDefault();
    setAdmError('');
    setAdmSubmitting(true);
    try {
      const res = await apiFetch<{ application_no: string; student_name: string }>('/api/admissions', {
        method: 'POST',
        body: JSON.stringify(admForm),
      });
      setAdmSuccess(res);
    } catch (err: unknown) {
      if (err instanceof Error) setAdmError(err.message);
    } finally {
      setAdmSubmitting(false);
    }
  }

  async function handleTrackAdmission(e: FormEvent) {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackAppNo.trim()) return;
    try {
      const res = await apiFetch<{
        application_no: string;
        student_name: string;
        applying_class: string;
        status: string;
        remarks: string;
      }>(`/api/admissions/track/${encodeURIComponent(trackAppNo.trim())}`);
      setTrackResult(res);
    } catch (err: unknown) {
      if (err instanceof Error) setTrackError(err.message);
    }
  }

  async function handleDocUpload(file: File) {
    const data = new FormData();
    data.append('file', file);
    try {
      const res = await fetch('/api/admissions/upload', { method: 'POST', body: data });
      const json = await res.json();
      if (res.ok && json.url) {
        setAdmForm((prev) => ({ ...prev, document_url: json.url }));
      }
    } catch {
      // handle silently
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 sm:space-y-12">
      <div className="bg-gradient-to-r from-orange-900 to-amber-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-300 uppercase tracking-widest">प्रवेश प्रक्रिया</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">शैक्षणिक वर्ष २०२६-२७ नवीन प्रवेश अर्ज</h1>
        <p className="text-orange-100 max-w-2xl text-sm sm:text-base">
          इयत्ता १ ली ते ९ वी साठी ऑनलाइन प्रवेश अर्ज भरा आणि अर्जाची स्थिती तपासा.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-8 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs">
          {admSuccess ? (
            <div className="text-center py-8 sm:py-10 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl font-bold">
                ✓
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">प्रवेश अर्ज यशस्वीरीत्या नोंदवला गेला!</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                विद्यार्थ्याचे नाव: <span className="font-bold">{admSuccess.student_name}</span>
              </p>
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 max-w-sm mx-auto">
                <p className="text-xs text-blue-700 dark:text-blue-300">तुमचा अर्ज क्रमांक (Application No):</p>
                <p className="text-lg sm:text-xl font-black text-blue-900 dark:text-blue-200 font-mono-num break-all">{admSuccess.application_no}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 sm:gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2.5 rounded-xl bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> अर्ज प्रिंट करा
                </button>
                <button
                  type="button"
                  onClick={() => setAdmSuccess(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm cursor-pointer"
                >
                  नवीन अर्ज भरा
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAdmissionSubmit} className="space-y-5">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">नवीन प्रवेश अर्ज माहिती</h2>
              {admError && (
                <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-xs text-red-700">
                  {admError}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">विद्यार्थ्याचे पूर्ण नाव *</label>
                  <input
                    type="text"
                    required
                    value={admForm.student_name}
                    onChange={(e) => setAdmForm({ ...admForm, student_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">जन्मतारीख *</label>
                  <input
                    type="date"
                    required
                    value={admForm.dob}
                    onChange={(e) => setAdmForm({ ...admForm, dob: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">लिंग</label>
                  <select
                    value={admForm.gender}
                    onChange={(e) => setAdmForm({ ...admForm, gender: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="मुलगा">मुलगा</option>
                    <option value="मुलगी">मुलगी</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">प्रवेश घ्यायची इयत्ता *</label>
                  <select
                    value={admForm.applying_class}
                    onChange={(e) => setAdmForm({ ...admForm, applying_class: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {SCHOOL_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">पालकांचे पूर्ण नाव *</label>
                  <input
                    type="text"
                    required
                    value={admForm.parent_name}
                    onChange={(e) => setAdmForm({ ...admForm, parent_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">पालकांचा मोबाईल क्रमांक (१० अंकी) *</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    value={admForm.parent_mobile}
                    onChange={(e) => setAdmForm({ ...admForm, parent_mobile: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">मागील शाळेचे नाव</label>
                  <input
                    type="text"
                    value={admForm.previous_school}
                    onChange={(e) => setAdmForm({ ...admForm, previous_school: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">मागील इयत्ता</label>
                  <input
                    type="text"
                    value={admForm.previous_class}
                    onChange={(e) => setAdmForm({ ...admForm, previous_class: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">संपूर्ण पत्ता *</label>
                <input
                  type="text"
                  required
                  value={admForm.address}
                  onChange={(e) => setAdmForm({ ...admForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">कागदपत्रे अपलोड (PDF/JPG/PNG - पर्यायी)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDocUpload(f);
                  }}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-800 file:font-semibold"
                />
                {admForm.document_url && <p className="text-xs text-emerald-600 mt-1">कागदपत्र यशस्वीरित्या अपलोड झाले.</p>}
              </div>
              <button
                type="submit"
                disabled={admSubmitting}
                className="w-full sm:w-auto justify-center px-6 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold cursor-pointer shadow-md inline-flex items-center"
              >
                {admSubmitting ? 'सादर होत आहे...' : 'प्रवेश अर्ज सादर करा'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5 sm:space-y-6 min-w-0">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">प्रवेश अर्जाची स्थिती तपासा</h3>
            <form onSubmit={handleTrackAdmission} className="space-y-3">
              <input
                type="text"
                value={trackAppNo}
                onChange={(e) => setTrackAppNo(e.target.value)}
                placeholder="अर्ज क्रमांक (उदा. ADM-2026-1234)"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-num"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold cursor-pointer"
              >
                स्थिती पहा
              </button>
            </form>
            {trackError && <p className="text-xs text-red-600">{trackError}</p>}
            {trackResult && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                <p className="font-bold text-sm">{trackResult.student_name}</p>
                <p>अर्ज क्र.: {trackResult.application_no}</p>
                <p>इयत्ता: {trackResult.applying_class}</p>
                <p className="font-bold text-blue-700 dark:text-blue-400">
                  स्थिती: {STATUS_LABELS[trackResult.status] || trackResult.status}
                </p>
                {trackResult.remarks && <p className="text-slate-500">शेरा: {trackResult.remarks}</p>}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">प्रवेशासाठी आवश्यक कागदपत्रे</h4>
            <p>• जन्म दाखला (Birth Certificate)</p>
            <p>• मागील शाळेचा सोडल्याचा दाखला (LC / TC)</p>
            <p>• आधार कार्ड (विद्यार्थी व पालक)</p>
            <p>• पासपोर्ट साईझ फोटो</p>
          </div>
        </div>
      </div>
    </div>
  );
}
