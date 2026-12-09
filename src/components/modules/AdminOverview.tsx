import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type { AuthUser, Teacher, TimetableEntry } from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateTimeDDMMYYYY } from '../../utils/date';

interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  presentToday: number;
  absentToday: number;
  leaveToday: number;
  totalClasses: number;
  activeExams: number;
  newNotices: number;
  pendingAdmissions: number;
  attendancePercent: number;
  recentLogs: Array<{
    id: number;
    username: string;
    role: string;
    action: string;
    entity: string;
    details: string;
    created_at: string;
  }>;
  classCounts: Array<{ class_name: string; count: number }>;
  examPerf: Array<{ title: string; class_name: string; exam_type: string; avg_pct: number | null; graded_count: number }>;
  assignedClasses?: string[];
  assignedSubjects?: string[];
  todayTimetable?: TimetableEntry[];
  principalsTeachers?: Teacher[];
  totalTimetableSlots?: number;
}

interface AdminOverviewProps {
  user: AuthUser;
  assignedClasses?: string[];
  assignedSubjects?: string[];
  onNavigate: (tab: string) => void;
  onOpenTeacherTimetable?: (teacherId: number) => void;
}

function parseJsonList(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AdminOverview({
  user,
  assignedClasses = [],
  assignedSubjects = [],
  onNavigate,
  onOpenTeacherTimetable,
}: AdminOverviewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    apiFetch<DashboardStats>('/api/dashboard/stats').then(setStats).catch(() => {});
  }, []);

  if (!stats) {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  const isTeacher = user.role === 'teacher';
  const isPrincipal = user.role === 'principal';
  const isSuperAdmin = user.role === 'super_admin';

  const effectiveClasses = stats.assignedClasses?.length ? stats.assignedClasses : assignedClasses;
  const effectiveSubjects = stats.assignedSubjects?.length ? stats.assignedSubjects : assignedSubjects;

  const kpis = isTeacher
    ? [
        { label: 'माझ्या वर्गातील विद्यार्थी', value: stats.totalStudents, icon: Users, action: 'students' },
        { label: 'आज उपस्थित', value: stats.presentToday, icon: UserCheck, action: 'attendance' },
        { label: 'आज गैरहजर', value: stats.absentToday, icon: UserX, action: 'attendance' },
        { label: 'उपस्थिती टक्केवारी', value: `${stats.attendancePercent}%`, icon: CalendarCheck, action: 'attendance' },
        { label: 'वर्ग परीक्षा / PAT', value: stats.activeExams, icon: FileSpreadsheet, action: 'exams' },
        { label: 'वर्ग व पालक सूचना', value: stats.newNotices, icon: Bell, action: 'notices' },
      ]
    : isPrincipal
    ? [
        { label: 'अखत्यारीतील शिक्षक', value: stats.totalTeachers, icon: GraduationCap, action: 'teachers' },
        { label: 'वेळापत्रक तासिका', value: stats.totalTimetableSlots ?? 0, icon: CalendarDays, action: 'timetable' },
        { label: 'एकूण विद्यार्थी', value: stats.totalStudents, icon: Users, action: 'students' },
        { label: 'आज उपस्थित विद्यार्थी', value: stats.presentToday, icon: UserCheck, action: 'attendance' },
        { label: 'आज गैरहजर विद्यार्थी', value: stats.absentToday, icon: UserX, action: 'attendance' },
        { label: 'उपस्थिती टक्केवारी', value: `${stats.attendancePercent}%`, icon: CalendarCheck, action: 'attendance' },
        { label: 'चालू परीक्षा / PAT', value: stats.activeExams, icon: FileSpreadsheet, action: 'exams' },
        { label: 'प्रलंबित प्रवेश अर्ज', value: stats.pendingAdmissions, icon: ClipboardList, action: 'admissions' },
        { label: 'सूचना फलक', value: stats.newNotices, icon: Bell, action: 'notices' },
        {
          label: 'सरासरी परीक्षा निकाल',
          value: stats.examPerf[0]?.avg_pct != null ? `${stats.examPerf[0].avg_pct}%` : '—',
          icon: BookOpen,
          action: 'exams',
        },
      ]
    : [
        { label: 'एकूण विद्यार्थी', value: stats.totalStudents, icon: Users, action: 'students' },
        { label: 'एकूण शिक्षक', value: stats.totalTeachers, icon: GraduationCap, action: 'teachers' },
        { label: 'आज उपस्थित विद्यार्थी', value: stats.presentToday, icon: UserCheck, action: 'attendance' },
        { label: 'आज गैरहजर विद्यार्थी', value: stats.absentToday, icon: UserX, action: 'attendance' },
        { label: 'एकूण वर्ग', value: stats.totalClasses, icon: BookOpen, action: 'students' },
        { label: 'चालू परीक्षा / PAT', value: stats.activeExams, icon: FileSpreadsheet, action: 'exams' },
        { label: 'नवीन सूचना', value: stats.newNotices, icon: Bell, action: 'notices' },
        { label: 'प्रलंबित प्रवेश अर्ज', value: stats.pendingAdmissions, icon: CalendarCheck, action: 'admissions' },
        { label: 'उपस्थिती टक्केवारी', value: `${stats.attendancePercent}%`, icon: UserCheck, action: 'attendance' },
        {
          label: 'सरासरी परीक्षा निकाल',
          value: stats.examPerf[0]?.avg_pct != null ? `${stats.examPerf[0].avg_pct}%` : '—',
          icon: FileSpreadsheet,
          action: 'exams',
        },
      ];

  const headerTitle = isTeacher
    ? 'माझा वर्ग डॅशबोर्ड'
    : isPrincipal
    ? 'मुख्याध्यापक नियंत्रण डॅशबोर्ड'
    : 'मुख्य प्रशासक डॅशबोर्ड';

  const headerSubtitle = isTeacher
    ? effectiveClasses.length > 0
      ? `नियुक्त वर्ग: ${effectiveClasses.join(', ')}${effectiveSubjects.length > 0 ? ` · विषय: ${effectiveSubjects.join(', ')}` : ''}`
      : 'तुमच्या वर्गानुसार दैनंदिन कामकाज व विद्यार्थी व्यवस्थापन'
    : isPrincipal
    ? 'अखत्यारीतील शिक्षक, वर्ग वाटप, वेळापत्रक व शालेय कामकाज नियंत्रण'
    : 'नॅशनल मराठी विद्यालय, सिल्लोड — संपूर्ण डिजिटल शालेय कार्यालय आढावा';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{headerTitle}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{headerSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowGuide(!showGuide)}
          className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-orange-600" />
          {showGuide ? 'मार्गदर्शक बंद करा' : 'वापरकर्ता मराठी मार्गदर्शक'}
        </button>
      </div>

      {/* Teacher unassigned warning */}
      {isTeacher && effectiveClasses.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">तुम्हाला अद्याप कोणताही वर्ग नेमलेला नाही.</p>
            <p className="mt-0.5">कृपया मुख्याध्यापकांशी संपर्क साधून तुमच्या खात्यासाठी वर्ग नेमून घ्या. वर्ग नेमल्यानंतरच संबंधित वर्गाचे विद्यार्थी व कृती उपलब्ध होतील.</p>
          </div>
        </div>
      )}

      {showGuide && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 text-sm space-y-3">
          <h3 className="text-base font-bold text-blue-900 dark:text-blue-300">
            स्मार्ट डिजिटल स्कूल प्रणाली — मराठी वापर मार्गदर्शक
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isTeacher ? (
              <>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">१. वर्गातील विद्यार्थी, फोटो व बोनाफाईड:</p>
                  <p>"माझ्या वर्गातील विद्यार्थी" मधून तुमच्या वर्गातील विद्यार्थ्यांचा फोटो व माहिती अपडेट करा आणि थेट A4 बोनाफाईड प्रमाणपत्र प्रिंट करा.</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-2">२. दैनंदिन हजेरी व पालक संपर्क:</p>
                  <p>"माझ्या वर्गाची हजेरी" मध्ये उपस्थिती नोंदवून गैरहजर विद्यार्थ्यांच्या पालकांना मराठी WhatsApp संदेश पाठवा.</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">३. वर्ग सूचना व गृहपाठ:</p>
                  <p>"पालक / विद्यार्थी सूचना" व "गृहपाठ" मधून फक्त तुमच्या वर्गातील पालक व विद्यार्थ्यांसाठी सूचना प्रसिद्ध करा.</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-2">४. माझे वेळापत्रक व PAT गुण:</p>
                  <p>"माझे वेळापत्रक" मध्ये तुमचे साप्ताहिक तासिका वेळापत्रक पहा आणि "माझ्या वर्गाच्या परीक्षा" मध्ये गुण भरा.</p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">१. शिक्षक वर्ग वाटप व वेळापत्रक:</p>
                  <p>"अखत्यारीतील शिक्षक व वर्ग" मधून शिक्षकांना वर्ग व विषय नेमून द्या आणि "शिक्षक वेळापत्रक" मधून तासिका अद्ययावत करा.</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-2">२. डिजिटल हजेरी व WhatsApp:</p>
                  <p>"डिजिटल हजेरी" मध्ये इयत्ता व तुकडी निवडून एका क्लिकवर संपूर्ण वर्गाची हजेरी नोंदवा.</p>
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">३. PAT परीक्षा व A4 गुणपत्रक:</p>
                  <p>"PAT व परीक्षा निकाल" विभागात नवीन परीक्षा तयार करा, लेखी व तोंडी गुण भरा आणि A4 प्रगतीपत्रक प्रिंट करा.</p>
                  <p className="font-bold text-slate-900 dark:text-white mt-2">४. विद्यार्थी व Excel आयात:</p>
                  <p>"विद्यार्थी व्यवस्थापन" मध्ये जाऊन Excel नमुना फाईल डाउनलोड करून मोठ्या प्रमाणात विद्यार्थी जोडा.</p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className={`grid grid-cols-2 sm:grid-cols-3 ${isTeacher ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-3 sm:gap-4`}>
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onNavigate(k.action)}
              className="text-left p-3 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 transition-colors cursor-pointer min-w-0"
            >
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2 gap-1">
                <span className="text-xs font-medium line-clamp-1">{k.label}</span>
                <Icon className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              </div>
              <p className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-mono-num tabular-nums">{k.value}</p>
            </button>
          );
        })}
      </div>

      {/* Teacher Quick Actions & Today's Timetable */}
      {isTeacher && (
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">वर्गशिक्षक तत्पर कृती</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-left space-y-1 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <p className="text-xs font-bold">हजेरी नोंदवा</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">दैनंदिन उपस्थिती</p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('students')}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-left space-y-1 cursor-pointer"
              >
                <Users className="w-4 h-4 text-orange-600" />
                <p className="text-xs font-bold">फोटो व बोनाफाईड</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">A4 प्रमाणपत्र प्रिंट</p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('whatsapp')}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-left space-y-1 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-green-700 dark:text-green-400" />
                <p className="text-xs font-bold">पालकांना WhatsApp</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">वर्ग निरोप व गैरहजर</p>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('homework')}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-left space-y-1 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <p className="text-xs font-bold">गृहपाठ द्या</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">वर्गासाठी स्वाध्याय</p>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-orange-600" /> आजचे माझे वेळापत्रक
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                संपूर्ण वेळापत्रक पहा →
              </button>
            </div>
            {!stats.todayTimetable || stats.todayTimetable.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                आजच्या दिवसासाठी कोणतीही तासिका नोंदवलेली नाही.
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {stats.todayTimetable.map((slot) => (
                  <div
                    key={slot.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        तासिका {slot.period_no} · {slot.subject}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {slot.class_name} (तुकडी {slot.division})
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-num text-blue-800 dark:text-blue-300 font-semibold">
                      {slot.time_slot}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Principal's Under-Authority Teachers & Class Assignment Overview */}
      {isPrincipal && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">माझ्या अखत्यारीतील शिक्षक व वर्ग वाटप</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                शिक्षकांना वर्ग नेमून द्या, माहिती संपादित करा किंवा साप्ताहिक वेळापत्रक अपडेट करा.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('teachers')}
                className="px-3 py-1.5 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                शिक्षक व वर्ग व्यवस्थापन
              </button>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                वेळापत्रक अपडेट करा
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-2">कोड</th>
                  <th className="py-2.5 px-2">शिक्षकाचे नाव</th>
                  <th className="py-2.5 px-2">पदनाम</th>
                  <th className="py-2.5 px-2">नेमलेले वर्ग</th>
                  <th className="py-2.5 px-2">शिकवलेले विषय</th>
                  <th className="py-2.5 px-2">मोबाईल</th>
                  <th className="py-2.5 px-2 text-right">कृती</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(!stats.principalsTeachers || stats.principalsTeachers.length === 0) ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      अखत्यारीतील शिक्षक आढळले नाहीत.
                    </td>
                  </tr>
                ) : (
                  stats.principalsTeachers.map((t) => {
                    const cls = parseJsonList(t.assigned_classes);
                    const subs = parseJsonList(t.assigned_subjects);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-2 font-mono-num">{t.emp_code}</td>
                        <td className="py-2.5 px-2 font-semibold text-slate-900 dark:text-white">{t.full_name}</td>
                        <td className="py-2.5 px-2">{t.designation}</td>
                        <td className="py-2.5 px-2 font-medium text-blue-800 dark:text-blue-300">
                          {cls.length > 0 ? cls.join(', ') : 'वर्ग नेमलेला नाही'}
                        </td>
                        <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">
                          {subs.length > 0 ? subs.join(', ') : '-'}
                        </td>
                        <td className="py-2.5 px-2 font-mono-num">{t.mobile || '-'}</td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => onNavigate('teachers')}
                            className="text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                          >
                            वर्ग / माहिती बदला
                          </button>
                          <button
                            type="button"
                            onClick={() => (onOpenTeacherTimetable ? onOpenTeacherTimetable(t.id) : onNavigate('timetable'))}
                            className="text-orange-600 dark:text-orange-400 font-semibold hover:underline cursor-pointer"
                          >
                            वेळापत्रक
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-4 sm:gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 min-w-0">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            {isTeacher ? 'माझ्या वर्गातील विद्यार्थी संख्या' : 'इयत्तानिहाय विद्यार्थी संख्या'}
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.classCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="class_name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="विद्यार्थी" fill="#1e40af" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 min-w-0">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">परीक्षा निकाल सरासरी (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.examPerf.map((e) => ({ name: e.title.slice(0, 18), avg: e.avg_pct || 0 }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avg" name="सरासरी %" fill="#ea580c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Super Admin Only: Recent Audit Logs */}
      {isSuperAdmin && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">अलीकडील नोंदी (Audit History)</h3>
            <button
              type="button"
              onClick={() => onNavigate('backup')}
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              संपूर्ण इतिहास पहा →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 px-2">वेळ</th>
                  <th className="py-2 px-2">वापरकर्ता</th>
                  <th className="py-2 px-2">कृती</th>
                  <th className="py-2 px-2">तपशील</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recentLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 px-2 tabular-nums font-mono-num text-slate-500">{formatDateTimeDDMMYYYY(l.created_at)}</td>
                    <td className="py-2 px-2 font-medium">{l.username}</td>
                    <td className="py-2 px-2 font-semibold text-blue-800 dark:text-blue-400">{l.action}</td>
                    <td className="py-2 px-2">{l.details || l.entity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
