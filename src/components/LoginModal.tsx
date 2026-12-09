import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, User, X } from 'lucide-react';
import { apiFetch, setAuthToken } from '../utils/api';
import { ROLE_LABELS, type AuthUser, type Language, type UserRole } from '../types';
import { SchoolCrest } from './SchoolCrest';

interface LoginModalProps {
  isOpen: boolean;
  initialRole?: UserRole;
  lang: Language;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

const ROLES: UserRole[] = ['super_admin', 'principal', 'teacher', 'parent', 'student'];

export function LoginModal({ isOpen, initialRole = 'super_admin', lang, onClose, onSuccess }: LoginModalProps) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('मुख्य प्रशासक');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [adminStatus, setAdminStatus] = useState<{ adminConfigured: boolean; envPasscodeActive: boolean }>({
    adminConfigured: true,
    envPasscodeActive: false,
  });

  useEffect(() => {
    setRole(initialRole);
    setError('');
  }, [initialRole, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    apiFetch<{ adminConfigured: boolean; envPasscodeActive: boolean }>('/api/auth/status')
      .then((res) => {
        setAdminStatus(res);
        if (!res.adminConfigured && role === 'super_admin') {
          setUsername('admin');
        }
      })
      .catch(() => {});
  }, [isOpen, role]);

  if (!isOpen) return null;

  const needsFirstRunAdminSetup = role === 'super_admin' && !adminStatus.adminConfigured;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (needsFirstRunAdminSetup) {
        if (password !== confirmPassword) {
          setError('दोन्ही पासवर्ड जुळत नाहीत. कृपया तपासा.');
          setLoading(false);
          return;
        }
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/setup-admin', {
          method: 'POST',
          body: JSON.stringify({
            username: username || 'admin',
            password,
            full_name: fullName || 'मुख्य प्रशासक',
          }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password, role }),
        });
        setAuthToken(res.token);
        onSuccess(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'लॉगिन करताना अडचण आली.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 dark:border-slate-800 bg-blue-950 text-white shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <SchoolCrest className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                {lang === 'mr' ? 'डिजिटल शालेय पोर्टल लॉगिन' : 'Digital School Portal Login'}
              </h2>
              <p className="text-xs text-blue-200 truncate">नॅशनल मराठी विद्यालय, सिल्लोड</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="बंद करा"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
          {/* Role Switcher */}
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            {lang === 'mr' ? 'तुमची भूमिका निवडा:' : 'Select Role:'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-5">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setError('');
                }}
                className={`px-2 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate ${
                  role === r
                    ? 'bg-blue-800 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                }`}
              >
                {lang === 'mr' ? ROLE_LABELS[r].mr : ROLE_LABELS[r].en}
              </button>
            ))}
          </div>

          {needsFirstRunAdminSetup && (
            <div className="mb-4 p-3.5 rounded-xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800 text-xs text-orange-900 dark:text-orange-200">
              <p className="font-bold flex items-center gap-1.5 mb-1">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                प्रथम वेळ मुख्य प्रशासक खाते सेटअप
              </p>
              <p>
                प्रणाली प्रथमच सुरू होत आहे. कृपया मुख्य प्रशासकासाठी सुरक्षित युजरनेम आणि पासवर्ड निश्चित करा. एकदा खाते तयार झाल्यावर हा सेटअप आपोआप लॉक होईल.
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {needsFirstRunAdminSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  प्रशासकाचे पूर्ण नाव
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="उदा. फिरोज मिर्झा / मुख्य प्रशासक"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {role === 'super_admin'
                  ? 'प्रशासक युजरनेम'
                  : role === 'principal'
                  ? 'मुख्याध्यापक युजरनेम'
                  : role === 'teacher'
                  ? 'शिक्षक युजरनेम / कोड'
                  : role === 'parent'
                  ? 'पालक युजरनेम / मोबाईल'
                  : 'विद्यार्थी युजरनेम / GR क्रमांक'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={role === 'super_admin' ? 'admin' : 'युजरनेम प्रविष्ट करा'}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                पासवर्ड
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="पासवर्ड प्रविष्ट करा"
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="पासवर्ड पहा"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsFirstRunAdminSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  पासवर्डची खात्री करा
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="पासवर्ड पुन्हा प्रविष्ट करा"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {loading
                ? 'प्रक्रिया सुरू आहे...'
                : needsFirstRunAdminSetup
                ? 'प्रशासक खाते तयार करून लॉगिन करा'
                : `${ROLE_LABELS[role].mr} लॉगिन करा`}
            </button>
          </form>

          {!needsFirstRunAdminSetup && role !== 'super_admin' && (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 text-center">
              लॉगिन तपशील मिळवण्यासाठी कृपया शाळेच्या प्रशासक कार्यालयाशी संपर्क साधा. प्रशासक डॅशबोर्डमधील "वापरकर्ता खाते" विभागातून शिक्षक, पालक व विद्यार्थ्यांचे पासवर्ड तयार केले जातात.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
