import { useState } from 'react';
import { PlayCircle, X } from 'lucide-react';
import { GALLERY_CATEGORIES, type GalleryItem } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/date';

interface GalleryViewProps {
  gallery: GalleryItem[];
}

export function GalleryView({ gallery }: GalleryViewProps) {
  const [selectedCat, setSelectedCat] = useState('सर्व');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const filtered = gallery.filter((g) => {
    if (selectedCat !== 'सर्व' && g.category !== selectedCat) return false;
    return true;
  });

  return (
    <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-12 py-8 sm:py-12 space-y-8 sm:space-y-10">
      <div className="bg-gradient-to-r from-pink-900 to-slate-950 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-12 shadow-xl space-y-3 sm:space-y-4">
        <p className="text-xs font-semibold text-orange-400 uppercase tracking-widest">फोटो व व्हिडिओ गॅलरी</p>
        <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">शाळेतील उपक्रम व आठवणी</h1>
        <p className="text-pink-100 max-w-2xl text-sm sm:text-base">
          क्रीडा स्पर्धा, विज्ञान प्रदर्शन, सांस्कृतिक कार्यक्रम व गणवेशधारी विद्यार्थ्यांचे छायाचित्रे.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('सर्व')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer ${
              selectedCat === 'सर्व' ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            सर्व ({gallery.length})
          </button>
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold cursor-pointer ${
                selectedCat === cat ? 'bg-orange-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {filtered.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setLightbox(g)}
            className="group text-left rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer shadow-xs"
          >
            <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800 relative overflow-hidden">
              {g.media_type === 'video' ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-blue-950 text-white">
                  <PlayCircle className="w-12 h-12 text-orange-400 mb-2" />
                  <span className="text-xs">व्हिडिओ पहा</span>
                </div>
              ) : (
                <img
                  src={g.media_url}
                  alt={g.title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              )}
            </div>
            <div className="p-4 sm:p-5">
              <p className="text-xs text-orange-700 dark:text-orange-400 font-semibold">{g.category} · {formatDateDDMMYYYY(g.event_date)}</p>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1 line-clamp-1">{g.title}</h3>
              {g.description && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{g.description}</p>}
            </div>
          </button>
        ))}
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3 sm:p-4" onClick={() => setLightbox(null)}>
          <div className="max-w-3xl w-full bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">{lightbox.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{lightbox.category} · {formatDateDDMMYYYY(lightbox.event_date)}</p>
              </div>
              <button type="button" onClick={() => setLightbox(null)} aria-label="पॉपअप बंद करा" className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              {lightbox.media_type === 'video' ? (
                <a href={lightbox.media_url} target="_blank" rel="noopener noreferrer" className="p-12 text-white flex flex-col items-center gap-3">
                  <PlayCircle className="w-16 h-16 text-orange-400" />
                  <span className="text-sm underline">व्हिडिओ नवीन टॅबमध्ये पहा</span>
                </a>
              ) : (
                <img src={lightbox.media_url} alt={lightbox.title} referrerPolicy="no-referrer" className="max-h-[70vh] w-auto object-contain" />
              )}
            </div>
            {lightbox.description && <p className="p-5 text-xs text-slate-600 dark:text-slate-300">{lightbox.description}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
