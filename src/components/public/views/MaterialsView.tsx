import { useState } from 'react';
import { BookOpen, Download, ExternalLink, FileText, Search } from 'lucide-react';
import { MATERIAL_TYPES, SCHOOL_CLASSES, SCHOOL_SUBJECTS, type LibraryBook, type StudyMaterial } from '../../../types';
import { apiFetch } from '../../../utils/api';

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="bg-gradient-to-r from-teal-900 to-blue-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">अभ्यास साहित्य व ई-ग्रंथालय</p>
        <h1 className="text-4xl sm:text-5xl font-bold font-khand">डिजिटल अभ्यास साहित्य आणि वाचनालय</h1>
        <p className="text-teal-100 max-w-2xl text-sm sm:text-base">
          विद्यार्थ्यांच्या सराव परीक्षा, नोट्स, प्रश्नपत्रिका आणि डिजिटल पुस्तके डाउनलोड करा.
        </p>
      </div>

      <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('materials')}
          className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'materials' ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          अभ्यास साहित्य व नोट्स ({materials.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`px-5 py-2.5 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
            activeTab === 'library' ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
        >
          ई-ग्रंथालय पुस्तके ({books.length})
        </button>
      </div>

      {activeTab === 'materials' ? (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl">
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

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMaterials.map((m) => (
              <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3 shadow-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold">
                      {MATERIAL_TYPES[m.material_type] || m.material_type}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">{m.class_name}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{m.title}</h3>
                  <p className="text-xs text-slate-500">विषय: {m.subject} {m.chapter ? `· ${m.chapter}` : ''}</p>
                  {m.description && <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{m.description}</p>}
                </div>
                {m.url_or_file && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500">अपलोड: {m.uploaded_by || 'प्रशासन'}</span>
                    <a
                      href={m.url_or_file}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> डाऊनलोड / पहा
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="max-w-md">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={libSearch}
                onChange={(e) => setLibSearch(e.target.value)}
                placeholder="पुस्तकाचे नाव किंवा लेखक शोधा..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredBooks.map((b) => (
              <div key={b.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-3 shadow-xs flex flex-col justify-between">
                <div className="space-y-2">
                  <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">{b.category}</span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">{b.title}</h3>
                  <p className="text-xs text-slate-500">लेखक: {b.author || 'अज्ञात'}</p>
                  <p className="text-xs text-slate-500">वर्ग: {b.class_name} · विषय: {b.subject}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-500 tabular-nums">डाउनलोड: {b.downloads || 0}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/public/library/${b.id}/download`, { method: 'POST' });
                      if (b.file_url) {
                        window.open(b.file_url, '_blank');
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> वाच / डाऊनलोड
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
