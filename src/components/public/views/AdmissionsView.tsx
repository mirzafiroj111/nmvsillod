import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Printer, RefreshCw, ShieldCheck } from 'lucide-react';
import { SCHOOL_CLASSES } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { formatDateDDMMYYYY } from '../../../utils/date';
import { PrintReportShell } from '../../PrintReportShell';

const STATUS_LABELS: Record<string, string> = {
  pending: 'तपासणी अधीन (Pending)',
  approved: 'मान्यता मिळाली (Approved)',
  enrolled: 'प्रवेश निश्चित (Enrolled)',
  rejected: 'नाकारले (Rejected)',
};

const MARATHI_DIGIT_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

function toWesternDigits(input: string): string {
  return (input || '').replace(/[०-९]/g, (ch) => MARATHI_DIGIT_MAP[ch] ?? ch);
}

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
  const [websiteHp, setWebsiteHp] = useState('');
  const [captchaPrompt, setCaptchaPrompt] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);

  const [admSubmitting, setAdmSubmitting] = useState(false);
  const [admError, setAdmError] = useState('');
  const [uploadError, setUploadError] = useState('');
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

  const loadCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const data = await apiFetch<{ token: string; question: string }>('/api/public/captcha');
      setCaptchaToken(data.token);
      setCaptchaPrompt(data.question);
      setCaptchaAnswer('');
    } catch {
      setCaptchaPrompt('सुरक्षा प्रश्न लोड करता आला नाही. कृपया रिफ्रेश करा.');
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha]);

  async function handleAdmissionSubmit(e: FormEvent) {
    e.preventDefault();
    if (admSubmitting) return;
    setAdmError('');

    const studentName = admForm.student_name.trim();
    const parentName = admForm.parent_name.trim();
    const address = admForm.address.trim();
    const mobileClean = toWesternDigits(admForm.parent_mobile).replace(/[^0-9]/g, '');

    if (studentName.length < 2 || studentName.length > 120) {
      setAdmError('कृपया विद्यार्थ्याचे वैध पूर्ण नाव प्रविष्ट करा (किमान २ अक्षरे).');
      return;
    }
    if (!admForm.dob) {
      setAdmError('कृपया वैध जन्मतारीख निवडा.');
      return;
    }
    const dobTime = Date.parse(admForm.dob);
    if (!Number.isFinite(dobTime) || dobTime > Date.now()) {
      setAdmError('जन्मतारीख भविष्यातील असू शकत नाही. कृपया तपासा.');
      return;
    }
    if (parentName.length < 2 || parentName.length > 120) {
      setAdmError('कृपया पालकांचे वैध पूर्ण नाव प्रविष्ट करा.');
      return;
    }
    if (!/^[6-9][0-9]{9}$/.test(mobileClean)) {
      setAdmError('कृपया वैध १० अंकी भारतीय मोबाईल क्रमांक प्रविष्ट करा (६, ७, ८ किंवा ९ ने सुरू होणारा).');
      return;
    }
    if (address.length < 5 || address.length > 300) {
      setAdmError('कृपया संपूर्ण पत्ता प्रविष्ट करा (किमान ५ अक्षरे).');
      return;
    }
    if (!captchaToken || !toWesternDigits(captchaAnswer).trim()) {
      setAdmError('कृपया सुरक्षा गणिताचे (CAPTCHA) उत्तर प्रविष्ट करा.');
      return;
    }

    setAdmSubmitting(true);
    try {
      const res = await apiFetch<{ application_no: string; student_name: string }>('/api/admissions', {
        method: 'POST',
        body: JSON.stringify({
          ...admForm,
          student_name: studentName,
          parent_name: parentName,
          parent_mobile: mobileClean,
          address,
          captcha_token: captchaToken,
          captcha_answer: toWesternDigits(captchaAnswer).trim(),
          website_hp: websiteHp,
        }),
      });
      setAdmSuccess(res);
      loadCaptcha();
    } catch (err: unknown) {
      if (err instanceof Error) setAdmError(err.message);
      loadCaptcha();
    } finally {
      setAdmSubmitting(false);
    }
  }

  async function handleTrackAdmission(e: FormEvent) {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    const cleaned = trackAppNo.trim().toUpperCase();
    if (!cleaned) {
      setTrackError('कृपया अर्ज क्रमांक प्रविष्ट करा.');
      return;
    }
    if (!/^ADM-\d{4}-\d{3,6}$/.test(cleaned)) {
      setTrackError('अर्ज क्रमांकाचे स्वरूप चुकीचे आहे (उदा. ADM-2026-1234).');
      return;
    }
    try {
      const res = await apiFetch<{
        application_no: string;
        student_name: string;
        applying_class: string;
        status: string;
        remarks: string;
      }>(`/api/admissions/track/${encodeURIComponent(cleaned)}`);
      setTrackResult(res);
    } catch (err: unknown) {
      if (err instanceof Error) setTrackError(err.message);
    }
  }

  async function handleDocUpload(file: File) {
    setUploadError('');
    const allowedExt = /\.(pdf|jpg|jpeg|png|webp)$/i;
    if (!allowedExt.test(file.name)) {
      setUploadError('केवळ PDF, JPG, PNG किंवा WEBP फाईल अपलोड करता येईल.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('फाईलचा आकार १० MB पेक्षा कमी असावा.');
      return;
    }

    const data = new FormData();
    data.append('file', file);
    try {
      const res = await fetch('/api/admissions/upload', { method: 'POST', body: data });
      const json = await res.json();
      if (res.ok && json.url) {
        setAdmForm((prev) => ({ ...prev, document_url: json.url }));
      } else {
        setUploadError(json.error || 'फाईल अपलोड करताना त्रुटी आली.');
      }
    } catch {
      setUploadError('नेटवर्क त्रुटीमुळे फाईल अपलोड होऊ शकली नाही.');
    }
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-12 print:max-w-none print:p-0 print:m-0 print:space-y-0">
      <div className="bg-gradient-to-r from-orange-900 to-amber-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4 no-print">
        <p className="text-xs font-semibold text-orange-200 uppercase tracking-widest">प्रवेश प्रक्रिया</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">शैक्षणिक वर्ष २०२६-२७ नवीन प्रवेश अर्ज</h1>
        <p className="text-orange-100 max-w-2xl text-sm sm:text-base">
          इयत्ता १ ली ते ९ वी साठी ऑनलाइन प्रवेश अर्ज भरा आणि अर्जाची स्थिती तपासा.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start print:block">
        <div className="lg:col-span-8 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs print:border-0 print:p-0 print:rounded-none print:shadow-none print:bg-white">
          {admSuccess ? (
            <div className="space-y-4">
              <div className="text-center py-4 space-y-2 no-print">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto text-2xl font-bold">
                  ✓
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">प्रवेश अर्ज यशस्वीरीत्या नोंदवला गेला!</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">खालील अर्ज पावती A4 आकारावर प्रिंट किंवा PDF जतन करा.</p>
              </div>

              <PrintReportShell
                title="ऑनलाइन प्रवेश अर्ज पावती"
                subtitle={`अर्ज क्र.: ${admSuccess.application_no}`}
                signatureLabels={['पालक स्वाक्षरी', 'प्रवेश लिपिक', 'मुख्याध्यापक स्वाक्षरी व शिक्का']}
              >
                <div className="space-y-4">
                  <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-blue-900">प्रवेश अर्ज क्रमांक (Application No):</span>
                    <span className="text-base font-black text-blue-950 font-mono-num">{admSuccess.application_no}</span>
                  </div>
                  <table className="w-full text-xs sm:text-sm border border-slate-300">
                    <tbody>
                      <tr>
                        <td className="p-2.5 font-semibold bg-slate-50 w-48">विद्यार्थ्याचे पूर्ण नाव</td>
                        <td className="p-2.5 font-bold">{admSuccess.student_name}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold bg-slate-50">प्रवेश इयत्ता व लिंग</td>
                        <td className="p-2.5">{admForm.applying_class} · {admForm.gender}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold bg-slate-50">जन्मतारीख</td>
                        <td className="p-2.5 tabular-nums">{formatDateDDMMYYYY(admForm.dob) || '-'}</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold bg-slate-50">पालकांचे नाव व मोबाईल</td>
                        <td className="p-2.5 font-mono-num">{admForm.parent_name} ({admForm.parent_mobile})</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-semibold bg-slate-50">संपूर्ण पत्ता</td>
                        <td className="p-2.5">{admForm.address}</td>
                      </tr>
                      {(admForm.previous_school || admForm.previous_class) && (
                        <tr>
                          <td className="p-2.5 font-semibold bg-slate-50">मागील शाळा व इयत्ता</td>
                          <td className="p-2.5">{admForm.previous_school || '-'} {admForm.previous_class ? `(${admForm.previous_class})` : ''}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </PrintReportShell>

              <div className="flex flex-wrap justify-center gap-3 sm:gap-4 pt-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> A4 अर्ज प्रिंट / PDF करा
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdmSuccess(null);
                    loadCaptcha();
                  }}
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
                <div role="alert" className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs font-semibold text-red-800 dark:text-red-200">
                  {admError}
                </div>
              )}

              {/* Anti-bot Honeypot field (hidden from visual users) */}
              <div className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden" aria-hidden="true">
                <label htmlFor="adm_website_hp">Website</label>
                <input
                  id="adm_website_hp"
                  name="website_hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHp}
                  onChange={(e) => setWebsiteHp(e.target.value)}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">विद्यार्थ्याचे पूर्ण नाव *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={admForm.student_name}
                    onChange={(e) => setAdmForm({ ...admForm, student_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">जन्मतारीख *</label>
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={admForm.dob}
                    onChange={(e) => setAdmForm({ ...admForm, dob: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">लिंग</label>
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">प्रवेश घ्यायची इयत्ता *</label>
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
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">पालकांचे पूर्ण नाव *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={admForm.parent_name}
                    onChange={(e) => setAdmForm({ ...admForm, parent_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">पालकांचा मोबाईल क्रमांक (१० अंकी) *</label>
                  <input
                    type="tel"
                    required
                    maxLength={14}
                    value={admForm.parent_mobile}
                    onChange={(e) => setAdmForm({ ...admForm, parent_mobile: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">मागील शाळेचे नाव</label>
                  <input
                    type="text"
                    maxLength={150}
                    value={admForm.previous_school}
                    onChange={(e) => setAdmForm({ ...admForm, previous_school: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">मागील इयत्ता</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={admForm.previous_class}
                    onChange={(e) => setAdmForm({ ...admForm, previous_class: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">संपूर्ण पत्ता *</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={300}
                  value={admForm.address}
                  onChange={(e) => setAdmForm({ ...admForm, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">कागदपत्रे अपलोड (PDF/JPG/PNG - कमाल १० MB, पर्यायी)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDocUpload(f);
                  }}
                  className="w-full text-xs text-slate-700 dark:text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-900 file:font-semibold"
                />
                {uploadError && <p className="text-xs font-semibold text-red-700 dark:text-red-300 mt-1">{uploadError}</p>}
                {admForm.document_url && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">कागदपत्र यशस्वीरित्या अपलोड झाले.</p>}
              </div>

              {/* Human Verification CAPTCHA */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-800 dark:text-blue-400" />
                    स्पॅम संरक्षण पडताळणी (CAPTCHA) *
                  </span>
                  <button
                    type="button"
                    onClick={loadCaptcha}
                    disabled={captchaLoading}
                    className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${captchaLoading ? 'animate-spin' : ''}`} /> नवीन प्रश्न
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 items-center">
                  <div className="px-3.5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-sm font-bold text-blue-950 dark:text-blue-100 select-none">
                    {captchaPrompt || 'लोड होत आहे...'}
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    placeholder="येथे अचूक उत्तर लिहा"
                    aria-label="सुरक्षा गणिताचे उत्तर"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono-num"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={admSubmitting}
                className="w-full sm:w-auto justify-center px-6 py-3 rounded-2xl bg-orange-700 hover:bg-orange-800 disabled:opacity-60 text-white text-sm font-bold cursor-pointer shadow-md inline-flex items-center"
              >
                {admSubmitting ? 'सादर होत आहे...' : 'प्रवेश अर्ज सादर करा'}
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-4 space-y-5 sm:space-y-6 min-w-0 no-print">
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
            {trackError && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{trackError}</p>}
            {trackResult && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                <p className="font-bold text-sm">{trackResult.student_name}</p>
                <p>अर्ज क्र.: {trackResult.application_no}</p>
                <p>इयत्ता: {trackResult.applying_class}</p>
                <p className="font-bold text-blue-800 dark:text-blue-400">
                  स्थिती: {STATUS_LABELS[trackResult.status] || trackResult.status}
                </p>
                {trackResult.remarks && <p className="text-slate-600 dark:text-slate-300">शेरा: {trackResult.remarks}</p>}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs space-y-2 text-xs text-slate-700 dark:text-slate-300">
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
