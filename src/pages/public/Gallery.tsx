import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useSalon } from '../../context/SalonContext';

const GALLERY_CATEGORIES = [
  'All',
  'Salon Interior',
  'Hair Styling',
  'Makeup',
  'Bridal',
  'Skin Care',
  'Transformations',
];

export const Gallery: React.FC = () => {
  const { gallery } = useSalon();
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visibleItems = useMemo(
    () =>
      gallery.filter(
        (item) => item.isActive && (activeCategory === 'All' || item.category === activeCategory)
      ),
    [gallery, activeCategory]
  );

  const activeItem = lightboxIdx !== null ? visibleItems[lightboxIdx] : null;

  return (
    <div className="bg-[#06060B] text-[#F5F6FA]">
      <section className="bg-[#030307] text-white py-10 lg:py-14 border-b border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-2">
            Beauty Journal
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-normal leading-tight text-white">
            Gallery &amp; Transformations
          </h1>
          <p className="mt-2.5 text-sm text-[#A1A6C2] max-w-xl leading-relaxed">
            Editorial hair colour, luminous skin rituals, bridal mornings, and studio interiors.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-12">
        <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#23263E] mb-8">
          {GALLERY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setLightboxIdx(null);
              }}
              className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeCategory === cat
                  ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                  : 'bg-[#0D0E17] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {visibleItems.length === 0 ? (
          <div className="bg-[#0D0E17] border border-[#23263E] p-10 text-center">
            <h2 className="font-serif text-3xl text-white">
              No photographs in this category yet
            </h2>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative block w-full overflow-hidden bg-[#0D0E17] border border-[#23263E] hover:border-[#00E5FF]/60 transition-colors text-left cursor-pointer"
              >
                <div className="aspect-[4/5]">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.caption || item.category}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4 bg-[#0D0E17] border-t border-[#23263E]">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#00E5FF] font-semibold">
                    {item.category}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-[#D7DCEF] leading-snug line-clamp-2">
                    {item.caption}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {activeItem && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image lightbox"
          className="fixed inset-0 z-50 bg-[#030307]/95 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-6 right-6 p-3 bg-[#0D0E17] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {visibleItems.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + visibleItems.length) % visibleItems.length)
                }
                className="absolute left-4 sm:left-8 p-3 bg-[#0D0E17] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % visibleItems.length)}
                className="absolute right-4 sm:right-8 p-3 bg-[#0D0E17] border border-[#23263E] text-[#D7DCEF] hover:border-[#00E5FF] hover:text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full bg-[#0D0E17] border border-[#23263E]">
            <div className="max-h-[75vh] overflow-hidden bg-[#030307] flex items-center justify-center">
              <SafeImage
                src={activeItem.imageUrl}
                alt={activeItem.caption || activeItem.category}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 flex items-center justify-between text-white border-t border-[#23263E]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#00E5FF] font-semibold">
                  {activeItem.category}
                </p>
                <p className="text-sm mt-1 text-[#D7DCEF]">{activeItem.caption}</p>
              </div>
              <span className="text-xs text-[#A78BFA] font-mono tabular-nums">
                {lightboxIdx + 1} / {visibleItems.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
