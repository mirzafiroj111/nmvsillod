import { useState } from 'react';
import { BookOpen, Download, ExternalLink, MessageSquare, Search } from 'lucide-react';
import { MATERIAL_TYPES, SCHOOL_CLASSES, SCHOOL_SUBJECTS, type LibraryBook, type StudyMaterial } from '../../../types';
import { apiFetch } from '../../../utils/api';
import { toSafeHttpUrl } from './WebsitesView';

interface MaterialsViewProps {
  materials: StudyMaterial[];
  books: LibraryBook[];
}

export function MaterialsView({ materials, books }: MaterialsViewProps) {
  const [activeTab, setActiveTab] = useState<'materials' | 'library'>('materials');
  const [matClass, setMatClass] = useState('सर्व');
  const [matSub, setMatSub] = useState('सर्व');
  const [matType, setMatType] = useState('all');
  const [libSearch, setLibSearch] = useState('');
  const [shareMsg, setShareMsg] = useState('');

  const filteredMaterials = materials.filter((m) => {
    if (matClass !== 'सर्व' && m.class_name !== matClass) return false;
    if (matSub !== 'सर्व' && m.subject !== matSub) return false;
    if (matType !== 'all' && m.material_type !== matType) return false;
    return true;
  });

  const filteredBooks = books.filter((b) => {
    if (!libSearch) return true;
    const q = libSearch.toLowerCase();
    return b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.subject.toLowerCase().includes(q);
  });

  function shareOnWhatsApp(title: string, detail: string, linkUrl?: string) {
    const schoolUrl = window.location.origin;
    let txt = `*नॅशनल मराठी विद्यालय, सिल्लोड*\n📚 *${title}*\n${detail}`;
    if (linkUrl) {
      txt += `\n\n📥 साहित्य किंवा पुस्तक लिंक:\n${linkUrl}`;
    }
    txt += `\n\n🌐 शाळेची अधिकृत वेबसाईट व माहितीसाठी भेट द्या:\n${schoolUrl}`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener,noreferrer');
    setShareMsg('व्हॉट्सअँपवर लिंकसह संदेश तयार केला!');
    setTimeout(() => setShareMsg(''), 3500);
  }

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-10">
      <div className="bg-gradient-to-r from-teal-900 to-blue-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">अभ्यास साहित्य व ई-ग्रंथालय</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">डिजिटल अभ्यास साहित्य आणि वाचनालय</h1>
        <p className="text-teal-100 max-w-2xl text-sm sm:text-base">
          विद्यार्थ्यांच्या सराव परीक्षा, नोट्स, प्रश्नपत्रिका आणि डिजिटल पुस्तके डाउनलोड करा आणि व्हॉट्सअँपवर शाळा व पुस्तक लिंकसह शेअर करा.
        </p>
      </div>

      {shareMsg && (
        <div className="p-3 rounded-xl bg-green-50 dark:bg-green-950/40 border border-green-200 text-xs text-green-700 font-semibold">
          {shareMsg}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 sm:gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'materials' ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          अभ्यास साहित्य व नोट्स ({materials.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'library' ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          ई-ग्रंथालय पुस्तके ({books.length})
        </button>
      </div>

      {activeTab === 'materials' ? (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-2xl">
            <div>
              <label className="block text-xs font-semibold mb-1">इयत्ता</label>
              <select
                value={matClass}
                onChange={(e) => setMatClass(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="सर्व">सर्व इयत्ता</option>
                {SCHOOL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">विषय</label>
              <select
                value={matSub}
                onChange={(e) => setMatSub(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="सर्व">सर्व विषय</option>
                {SCHOOL_SUBJECTS.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">साहित्याचा प्रकार</label>
              <select
                value={matType}
                onChange={(e) => setMatType(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="all">सर्व प्रकार</option>
                {Object.entries(MATERIAL_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            {filteredMaterials.map((m) => (
              <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 shadow-xs flex flex-col justify-between min-w-0">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-900 text-[11px] font-bold">
                      {MATERIAL_TYPES[m.material_type] || m.material_type}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">{m.class_name}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white break-words">{m.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">विषय: {m.subject} {m.chapter ? `· ${m.chapter}` : ''}</p>
                  {m.description && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{m.description}</p>}
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => shareOnWhatsApp(m.title, `${m.class_name} · विषय: ${m.subject}${m.chapter ? ` · घटक: ${m.chapter}` : ''}`, m.url_or_file)}
                    className="px-3 py-1.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> व्हॉट्सअँप शेअर
                  </button>
                  {m.url_or_file && (m.url_or_file.startsWith('/') || toSafeHttpUrl(m.url_or_file)) && (
                    <a
                      href={m.url_or_file.startsWith('/') ? m.url_or_file : (toSafeHttpUrl(m.url_or_file) || '#')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> डाऊनलोड
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="max-w-md">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="पुस्तकाचे नाव किंवा लेखक शोधा..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
            {filteredBooks.map((b) => (
              <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-3 shadow-xs flex flex-col justify-between min-w-0">
                <div className="space-y-2">
                  <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[11px] font-bold">{b.category}</span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">{b.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">लेखक: {b.author || 'अज्ञात'}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">वर्ग: {b.class_name} · विषय: {b.subject}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span className="tabular-nums">डाउनलोड: {b.downloads || 0}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => shareOnWhatsApp(b.title, `लेखक: ${b.author || 'अज्ञात'} · वर्ग: ${b.class_name} · विषय: ${b.subject}`, b.file_url)}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> शेअर
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/public/library/${b.id}/download`, { method: 'POST' });
                        const safeTarget = b.file_url?.startsWith('/') ? b.file_url : toSafeHttpUrl(b.file_url || '');
                        if (safeTarget) {
                          window.open(safeTarget, '_blank', 'noopener,noreferrer');
                        }
                      }}
                      className="flex-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> वाचा
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
