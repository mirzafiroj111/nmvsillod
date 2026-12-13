import { useState } from 'react';
import { ExternalLink, FileText, MessageSquare, Search } from 'lucide-react';
import { formatDateDDMMYYYY } from '../../../utils/date';
import { toSafeHttpUrl } from './WebsitesView';

export interface GovernmentOrder {
  id: string;
  title: string;
  department: string;
  order_date: string;
  url: string;
  description: string;
}

export function parseGovOrders(raw?: string): GovernmentOrder[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function GovtOrdersView({ settings: s }: { settings: Record<string, string> }) {
  const orders = parseGovOrders(s.government_orders).filter((o) => o.title && toSafeHttpUrl(o.url));
  const [selectedDept, setSelectedDept] = useState('सर्व');
  const [search, setSearch] = useState('');
  const [shareMsg, setShareMsg] = useState('');

  const departments = ['सर्व', ...Array.from(new Set(orders.map((o) => o.department || 'शालेय शिक्षण विभाग').filter(Boolean)))];

  const filtered = orders.filter((o) => {
    const dept = o.department || 'शालेय शिक्षण विभाग';
    if (selectedDept !== 'सर्व' && dept !== selectedDept) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      o.title.toLowerCase().includes(q) ||
      o.description.toLowerCase().includes(q) ||
      dept.toLowerCase().includes(q) ||
      formatDateDDMMYYYY(o.order_date).toLowerCase().includes(q)
    );
  });

  function shareOnWhatsApp(title: string, detail: string, linkUrl?: string) {
    const schoolUrl = window.location.origin;
    let txt = `*नॅशनल मराठी विद्यालय, सिल्लोड*\n📜 *शासन निर्णय व आदेश (GR)*\n*${title}*\n${detail}`;
    if (linkUrl) {
      txt += `\n\n🔗 शासन निर्णय (GR) अधिकृत लिंक:\n${linkUrl}`;
    }
    txt += `\n\n🌐 शाळेची अधिकृत वेबसाईट व माहितीसाठी भेट द्या:\n${schoolUrl}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
    setShareMsg('व्हॉट्सअँपवर शासन निर्णयाची लिंक तयार केली!');
    setTimeout(() => setShareMsg(''), 3500);
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-10">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-red-950 to-blue-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">
          शासकीय परिपत्रके व शासन निर्णय
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight flex items-center gap-2.5 sm:gap-3">
          <FileText className="w-7 h-7 sm:w-10 sm:h-10 text-orange-400 shrink-0" />
          महत्त्वाचे शासन निर्णय व आदेश (GR)
        </h1>
        <p className="text-red-100 max-w-2xl text-sm sm:text-base">
          शालेय शिक्षण व क्रीडा विभाग, महाराष्ट्र शासन यांचे अधिकृत शासन निर्णय (GR), परिपत्रके आणि महत्त्वाचे आदेश येथे उपलब्ध आहेत.
        </p>
      </div>

      {shareMsg && (
        <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700 font-semibold">
          {shareMsg}
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedDept === dept
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="शासन निर्णय किंवा विषय शोधा..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center space-y-2">
          <FileText className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-200">कोणताही शासन निर्णय आढळला नाही.</p>
          <p className="text-xs text-slate-500">
            प्रशासक डॅशबोर्डमधून नवीन शासन निर्णय (GR) जोडू शकतात.
          </p>
        </div>
      ) : (
        <div className="grid xl:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const safeUrl = toSafeHttpUrl(order.url);
            if (!safeUrl) return null;
            return (
              <div
                key={order.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[11px] font-bold">
                      {order.department || 'शालेय शिक्षण विभाग'}
                    </span>
                    {order.order_date && (
                      <span className="text-xs text-slate-500 font-mono-num font-semibold">
                        दिनांक: {formatDateDDMMYYYY(order.order_date)}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug break-words">
                    {order.title}
                  </h3>
                  {order.description && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {order.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => shareOnWhatsApp(order.title, `विभाग: ${order.department || 'शालेय शिक्षण विभाग'} · दिनांक: ${formatDateDDMMYYYY(order.order_date) || 'N/A'}`, safeUrl)}
                    className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" /> व्हॉट्सअँप शेअर
                  </button>
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    GR पहा <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
