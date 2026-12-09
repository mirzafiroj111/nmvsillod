import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Printer,
  User,
} from 'lucide-react';
import {
  SCHOOL_DAYS,
  type AuthUser,
  type Exam,
  type Homework,
  type LibraryBook,
  type McqQuiz,
  type Notice,
  type Student,
  type StudyMaterial,
  type TimetableEntry,
} from '../../types';
import { apiFetch } from '../../utils/api';
import { formatDateDDMMYYYY } from '../../utils/date';
import { PrintReportShell } from '../PrintReportShell';

interface ReportPayload {
  student: Student;
  marks: Array<{
    exam_id: number;
    title: string;
    exam_type: string;
    subject: string;
    exam_date: string;
    written_marks: number;
    oral_marks: number;
    internal_marks: number;
    total_marks: number;
    grand_max: number;
    percentage: number;
    grade: string;
    passed: boolean;
    is_absent: number;
  }>;
  attendance: {
    total_days: number;
    present_days: number;
    absent_days: number;
    leave_days: number;
  };
}

interface AttRow {
  id: number;
  date: string;
  status: 'present' | 'absent' | 'leave';
  marked_by: string;
}

export function ParentStudentPortal({ user, activeTab }: { user: AuthUser; activeTab: string }) {
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [attendance, setAttendance] = useState<AttRow[]>([]);
  const [homework, setHomework] = useState<Homework[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [quizzes, setQuizzes] = useState<McqQuiz[]>([]);
  const [printMarksheet, setPrintMarksheet] = useState(false);

  // MCQ runner
  const [activeQuiz, setActiveQuiz] = useState<McqQuiz | null>(null);
  const [questions, setQuestions] = useState<Array<{ id: number; question_text: string; options: Array<{ key: string; text: string }> }>>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; total_questions: number; percentage: number } | null>(null);

  useEffect(() => {
    if (!user.ref_id) return;
    apiFetch<ReportPayload>(`/api/reports/student/${user.ref_id}`).then(setReport).catch(() => {});
    apiFetch<AttRow[]>('/api/attendance').then(setAttendance).catch(() => {});
    apiFetch<Homework[]>('/api/homework').then(setHomework).catch(() => {});
    apiFetch<TimetableEntry[]>('/api/timetables').then(setTimetable).catch(() => {});
    apiFetch<Notice[]>('/api/notices').then(setNotices).catch(() => {});
    apiFetch<Exam[]>('/api/exams').then(setExams).catch(() => {});
    apiFetch<StudyMaterial[]>('/api/public/materials').then(setMaterials).catch(() => {});
    apiFetch<LibraryBook[]>('/api/public/library').then(setBooks).catch(() => {});
    apiFetch<McqQuiz[]>('/api/public/quizzes').then(setQuizzes).catch(() => {});
  }, [user.ref_id]);

  if (!user.ref_id) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
        <p className="text-sm font-semibold">तुमच्या खात्याशी अद्याप कोणताही विद्यार्थी जोडलेला नाही. कृपया शाळा प्रशासनाशी संपर्क साधा.</p>
      </div>
    );
  }

  const stu = report?.student;
  const att = report?.attendance || { total_days: 0, present_days: 0, absent_days: 0, leave_days: 0 };
  const attPct = att.total_days > 0 ? Math.round((att.present_days / att.total_days) * 100) : 0;

  // Strict child-only defense-in-depth filtering on client
  const stuClass = stu?.class_name;
  const scopedHomework = stuClass ? homework.filter((h) => h.class_name === stuClass) : homework;
  const scopedExams = stuClass ? exams.filter((e) => e.class_name === stuClass) : exams;
  const scopedMaterials = stuClass ? materials.filter((m) => m.class_name === stuClass) : materials;
  const scopedBooks = stuClass ? books.filter((b) => b.class_name === stuClass || b.class_name === 'सर्व') : books;
  const scopedQuizzes = stuClass ? quizzes.filter((q) => q.class_name === stuClass) : quizzes;
  const scopedNotices = stuClass
    ? notices.filter(
        (n) =>
          (n.target_class === 'सर्व' || n.target_class === stuClass) &&
          n.target_audience !== 'teachers'
      )
    : notices.filter((n) => n.target_audience !== 'teachers');

  const todayName = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'][new Date().getDay()] || 'सोमवार';
  const todaySlots = timetable.filter((t) => t.day_of_week === todayName);

  if (printMarksheet && report && stu) {
    return (
      <div className="space-y-4">
        <div className="flex gap-3 no-print">
          <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
            <Printer className="w-4 h-4" /> A4 गुणपत्रक प्रिंट / डाउनलोड
          </button>
          <button type="button" onClick={() => setPrintMarksheet(false)} className="px-4 py-2 rounded-xl border text-xs cursor-pointer">मागे जा</button>
        </div>
        <PrintReportShell title="विद्यार्थी प्रगतीपत्रक / गुणपत्रक" subtitle={`GR क्र.: ${stu.gr_no}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-5 p-3 border border-slate-300 bg-slate-50">
            <div><span className="text-slate-500">नाव:</span> <p className="font-bold">{stu.full_name}</p></div>
            <div><span className="text-slate-500">इयत्ता:</span> <p className="font-bold">{stu.class_name} ({stu.division})</p></div>
            <div><span className="text-slate-500">पालक:</span> <p className="font-bold">{stu.parent_name}</p></div>
            <div><span className="text-slate-500">उपस्थिती:</span> <p className="font-bold tabular-nums">{attPct}%</p></div>
          </div>
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 text-left">परीक्षा व विषय</th>
                <th className="p-2 text-left">प्रकार</th>
                <th className="p-2 text-right">प्राप्त गुण / कमाल</th>
                <th className="p-2 text-right">टक्केवारी</th>
                <th className="p-2 text-center">श्रेणी</th>
              </tr>
            </thead>
            <tbody>
              {report.marks.map((m) => (
                <tr key={m.exam_id}>
                  <td className="p-2 font-semibold">{m.title} ({m.subject})</td>
                  <td className="p-2">{m.exam_type}</td>
                  <td className="p-2 text-right tabular-nums">{m.total_marks} / {m.grand_max}</td>
                  <td className="p-2 text-right tabular-nums">{m.percentage}%</td>
                  <td className="p-2 text-center font-semibold">{m.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PrintReportShell>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview / Profile / Attendance */}
      {(activeTab === 'portal-overview' || activeTab === 'portal-attendance') && stu && (
        <>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-blue-900 text-white font-bold text-2xl flex items-center justify-center overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                {stu.photo_url ? (
                  <img src={stu.photo_url} alt={stu.full_name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white break-words">{stu.full_name}</h2>
                <p className="text-xs text-slate-500 font-mono-num break-words">
                  GR क्र.: {stu.gr_no} · {stu.class_name} (तुकडी {stu.division}) · रोल क्र.: {stu.roll_no || '-'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 break-words">पालक: {stu.parent_name} ({stu.parent_mobile})</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPrintMarksheet(true)}
              className="w-full sm:w-auto justify-center px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> गुणपत्रक डाउनलोड / प्रिंट
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-500">उपस्थिती टक्केवारी</p>
              <p className="text-xl sm:text-2xl font-bold text-blue-800 dark:text-blue-400 tabular-nums mt-1">{attPct}%</p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-500">उपस्थित दिवस</p>
              <p className="text-xl sm:text-2xl font-bold text-green-700 tabular-nums mt-1">{att.present_days}</p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-500">गैरहजर दिवस</p>
              <p className="text-xl sm:text-2xl font-bold text-red-600 tabular-nums mt-1">{att.absent_days}</p>
            </div>
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <p className="text-xs text-slate-500">नोंदवलेले निकाल</p>
              <p className="text-xl sm:text-2xl font-bold text-orange-600 tabular-nums mt-1">{report?.marks.length || 0}</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Calendar className="w-4 h-4 text-blue-700" /> दैनंदिन हजेरी नोंद</h3>
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-500">अद्याप हजेरी नोंद उपलब्ध नाही.</p>
            ) : (
              <div className="grid sm:grid-cols-3 md:grid-cols-5 gap-2">
                {attendance.slice(0, 15).map((a) => (
                  <div key={a.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex justify-between items-center">
                    <span className="tabular-nums font-mono-num">{formatDateDDMMYYYY(a.date)}</span>
                    <span className={`font-semibold ${a.status === 'present' ? 'text-green-700' : a.status === 'absent' ? 'text-red-600' : 'text-amber-600'}`}>
                      {a.status === 'present' ? 'उपस्थित' : a.status === 'absent' ? 'अनुपस्थित' : 'रजा'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Weekly Timetable View */}
      {activeTab === 'portal-timetable' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-blue-700" /> माझे साप्ताहिक वर्ग वेळापत्रक
            </h2>
            {stu && (
              <p className="text-xs text-slate-500 mt-1">
                विद्यार्थी: {stu.full_name} · {stu.class_name} (तुकडी {stu.division})
              </p>
            )}
          </div>

          {timetable.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500">
              तुमच्या वर्गाचे साप्ताहिक वेळापत्रक अद्याप अद्ययावत केलेले नाही.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SCHOOL_DAYS.map((day) => {
                const daySlots = timetable
                  .filter((t) => t.day_of_week === day)
                  .sort((a, b) => a.period_no - b.period_no);
                return (
                  <div key={day} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
                    <h3 className="text-sm font-bold text-blue-900 dark:text-blue-300 border-b border-slate-200 dark:border-slate-800 pb-2">
                      {day}
                    </h3>
                    {daySlots.length === 0 ? (
                      <p className="text-xs text-slate-400">तासिका नोंदवलेली नाही</p>
                    ) : (
                      <div className="space-y-2">
                        {daySlots.map((slot) => (
                          <div key={slot.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                            <div className="flex justify-between items-center font-bold">
                              <span>तासिका {slot.period_no} · {slot.subject}</span>
                              <span className="font-mono-num text-[11px] text-orange-600">{slot.time_slot}</span>
                            </div>
                            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                              शिक्षक: {slot.teacher_name || '-'} · तुकडी {slot.division}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Results & PAT */}
      {(activeTab === 'portal-overview' || activeTab === 'portal-results') && report && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold flex items-center gap-2"><Award className="w-4 h-4 text-orange-600" /> परीक्षा व PAT निकाल</h3>
            <button type="button" onClick={() => setPrintMarksheet(true)} className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer">A4 प्रिंट पहा</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="p-2.5">परीक्षा</th>
                  <th className="p-2.5">प्रकार</th>
                  <th className="p-2.5">विषय</th>
                  <th className="p-2.5 text-right">गुण</th>
                  <th className="p-2.5 text-right">टक्केवारी</th>
                  <th className="p-2.5">श्रेणी</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.marks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-xs text-slate-500">अद्याप परीक्षा गुण नोंदवलेले नाहीत.</td>
                  </tr>
                ) : (
                  report.marks.map((m) => (
                    <tr key={m.exam_id}>
                      <td className="p-2.5 font-semibold">{m.title}</td>
                      <td className="p-2.5 text-xs text-orange-600">{m.exam_type}</td>
                      <td className="p-2.5">{m.subject}</td>
                      <td className="p-2.5 text-right font-mono-num">{m.total_marks} / {m.grand_max}</td>
                      <td className="p-2.5 text-right font-bold tabular-nums">{m.percentage}%</td>
                      <td className="p-2.5 text-xs font-semibold">{m.grade}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Homework, Timetable Preview & Class Notices */}
      {(activeTab === 'portal-homework' || activeTab === 'portal-overview') && (
        <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-bold flex items-center gap-2"><ClipboardList className="w-4 h-4 text-blue-700" /> माझ्या वर्गाचा गृहपाठ</h3>
            {scopedHomework.length === 0 ? (
              <p className="text-xs text-slate-500">सध्या नवीन गृहपाठ नाही.</p>
            ) : (
              scopedHomework.map((h) => (
                <div key={h.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <p className="font-bold text-sm">{h.title} ({h.subject})</p>
                  <p className="text-slate-600 dark:text-slate-300">{h.description}</p>
                  <p className="text-slate-500">अंतिम दिनांक: {formatDateDDMMYYYY(h.due_date)} · शिक्षक: {h.teacher_name}</p>
                </div>
              ))
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-bold flex items-center gap-2"><FileText className="w-4 h-4 text-orange-600" /> माझ्या वर्गाच्या सूचना व वेळापत्रक</h3>
            {scopedNotices.length === 0 ? (
              <p className="text-xs text-slate-500">सध्या नवीन सूचना नाहीत.</p>
            ) : (
              scopedNotices.slice(0, 4).map((n) => (
                <div key={n.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs">
                  <p className="text-slate-500 font-mono-num">{formatDateDDMMYYYY(n.notice_date)} · {n.target_class}</p>
                  <p className="font-bold text-sm mt-0.5">{n.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 mt-1">{n.content}</p>
                </div>
              ))
            )}

            {todaySlots.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold mb-1.5">आजचे तासिका वेळापत्रक ({todayName}):</p>
                <div className="space-y-1">
                  {todaySlots.map((slot) => (
                    <p key={slot.id} className="text-xs text-slate-600 dark:text-slate-300">
                      • तासिका {slot.period_no} ({slot.time_slot}): <span className="font-semibold">{slot.subject}</span> — {slot.teacher_name || 'शिक्षक'}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-bold mb-2">आगामी परीक्षा वेळापत्रक:</p>
              {scopedExams.length === 0 ? (
                <p className="text-xs text-slate-500">सध्या आगामी परीक्षा नोंदवलेली नाही.</p>
              ) : (
                scopedExams.slice(0, 4).map((ex) => (
                  <p key={ex.id} className="text-xs text-slate-600 dark:text-slate-400">
                    • {ex.title} ({ex.class_name}) — {formatDateDDMMYYYY(ex.exam_date)}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Study Material, Library & Online MCQ */}
      {activeTab === 'portal-learning' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <h3 className="text-base font-bold flex items-center gap-2"><Clock className="w-4 h-4 text-orange-600" /> माझ्या वर्गाच्या ऑनलाइन MCQ सराव परीक्षा</h3>
            {!activeQuiz ? (
              scopedQuizzes.length === 0 ? (
                <p className="text-xs text-slate-500">तुमच्या वर्गासाठी अद्याप कोणतीही MCQ चाचणी उपलब्ध नाही.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {scopedQuizzes.map((q) => (
                    <div key={q.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-orange-600 font-semibold">{q.class_name} · {q.subject}</p>
                        <h4 className="font-bold text-sm mt-1">{q.title}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiFetch<{ quiz: McqQuiz; questions: typeof questions }>(`/api/public/quizzes/${q.id}`);
                          setActiveQuiz(res.quiz);
                          setQuestions(res.questions);
                          setAnswers({});
                          setQuizResult(null);
                        }}
                        className="mt-3 w-full py-2 rounded-lg bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        चाचणी सोडवा
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : quizResult ? (
              <div className="p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 space-y-2">
                <p className="font-bold flex items-center gap-2 text-green-800 dark:text-green-300">
                  <CheckCircle2 className="w-5 h-5" /> निकाल: {quizResult.score} / {quizResult.total_questions} ({quizResult.percentage}%)
                </p>
                <button type="button" onClick={() => setActiveQuiz(null)} className="text-xs font-semibold text-blue-700 underline cursor-pointer">इतर चाचण्या पहा</button>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((q, i) => (
                  <div key={q.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <p className="text-sm font-semibold mb-2">{i + 1}. {q.question_text}</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {q.options.map((opt) => (
                        <label key={opt.key} className="flex items-center gap-2 text-xs p-2 rounded border border-slate-200 dark:border-slate-700 cursor-pointer">
                          <input type="radio" name={`pq-${q.id}`} checked={answers[String(q.id)] === opt.key} onChange={() => setAnswers((p) => ({ ...p, [String(q.id)]: opt.key }))} />
                          <span>{opt.text}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ score: number; total_questions: number; percentage: number }>(`/api/public/quizzes/${activeQuiz.id}/submit`, {
                      method: 'POST',
                      body: JSON.stringify({ student_id: stu?.id, student_name: stu?.full_name || user.full_name, class_name: stu?.class_name || '', answers }),
                    });
                    setQuizResult(res);
                  }}
                  className="px-5 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                >
                  उत्तरपत्रिका सबमिट करा
                </button>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-2 min-w-0">
              <h3 className="text-base font-bold flex items-center gap-2"><BookOpen className="w-4 h-4 text-blue-700" /> अभ्यास साहित्य</h3>
              {scopedMaterials.length === 0 ? (
                <p className="text-xs text-slate-500">तुमच्या वर्गासाठी अद्याप अभ्यास साहित्य उपलब्ध नाही.</p>
              ) : (
                scopedMaterials.map((m) => (
                  <div key={m.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-bold break-words">{m.title}</p>
                      <p className="text-slate-500">{m.class_name} · {m.subject}</p>
                    </div>
                    {m.url_or_file && <a href={m.url_or_file} target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold hover:underline shrink-0">पहा</a>}
                  </div>
                ))
              )}
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-2 min-w-0">
              <h3 className="text-base font-bold flex items-center gap-2"><BookOpen className="w-4 h-4 text-orange-600" /> डिजिटल ग्रंथालय</h3>
              {scopedBooks.length === 0 ? (
                <p className="text-xs text-slate-500">सध्या ग्रंथालय पुस्तके उपलब्ध नाहीत.</p>
              ) : (
                scopedBooks.map((b) => (
                  <div key={b.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap justify-between items-center gap-2">
                    <div className="min-w-0">
                      <p className="font-bold break-words">{b.title}</p>
                      <p className="text-slate-500">{b.author} · {b.class_name}</p>
                    </div>
                    {b.file_url && <a href={b.file_url} target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold hover:underline shrink-0">वाचा</a>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
