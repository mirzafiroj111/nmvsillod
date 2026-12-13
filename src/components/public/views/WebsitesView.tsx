import { useState } from 'react';
import { ExternalLink, Globe, Search } from 'lucide-react';

export interface UsefulWebsite {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string;
}

export function parseUsefulWebsites(raw?: string): UsefulWebsite[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function WebsitesView({ settings: s }: { settings: Record<string, string> }) {
  const websites = parseUsefulWebsites(s.useful_websites).filter((w) => w.title && toSafeHttpUrl(w.url));
  const [selectedCategory, setSelectedCategory] = useState('सर्व');
  const [search, setSearch] = useState('');

  const categories = ['सर्व', ...Array.from(new Set(websites.map((w) => w.category || 'इतर').filter(Boolean)))];

  const filtered = websites.filter((w) => {
    const cat = w.category || 'इतर';
    if (selectedCategory !== 'सर्व' && cat !== selectedCategory) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      w.title.toLowerCase().includes(q) ||
      w.description.toLowerCase().includes(q) ||
      cat.toLowerCase().includes(q) ||
      w.url.toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-10">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-slate-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">
          महत्त्वाचे शैक्षणिक व शासकीय दुवे
        </p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight flex items-center gap-2.5 sm:gap-3">
          <Globe className="w-7 h-7 sm:w-10 sm:h-10 text-orange-400 shrink-0" />
          उपयुक्त वेबसाईट व पोर्टल
        </h1>
        <p className="text-blue-100 max-w-2xl text-sm sm:text-base">
          विद्यार्थी, पालक व शिक्षकांसाठी उपयुक्त अशा शासकीय योजना, शिष्यवृत्ती, ई-पाठ्यपुस्तके व शैक्षणिक पोर्टल्सच्या अधिकृत लिंक्स येथे एकत्र दिल्या आहेत.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="वेबसाईट शोधा..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {/* Websites Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center space-y-2">
          <Globe className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-200">कोणतीही उपयुक्त वेबसाईट आढळली नाही.</p>
          <p className="text-xs text-slate-500">
            प्रशासक डॅशबोर्डमधून उपयुक्त वेबसाईटच्या लिंक्स जोडू शकतात.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {filtered.map((site) => {
            const safeUrl = toSafeHttpUrl(site.url);
            if (!safeUrl) return null;
            let hostname = safeUrl;
            try {
              hostname = new URL(safeUrl).hostname.replace(/^www\./, '');
            } catch {
              // ignore
            }
            return (
              <div
                key={site.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs hover:shadow-lg hover:border-orange-400 dark:hover:border-orange-500 transition-all flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Globe className="w-5 h-5" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[11px] font-bold">
                      {site.category || 'उपयुक्त लिंक'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug break-words">
                      {site.title}
                    </h3>
                    <p className="text-xs text-blue-700 dark:text-blue-400 font-mono-num mt-1 truncate">
                      {hostname}
                    </p>
                  </div>
                  {site.description && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {site.description}
                    </p>
                  )}
                </div>

                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  वेबसाईट उघडा <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
