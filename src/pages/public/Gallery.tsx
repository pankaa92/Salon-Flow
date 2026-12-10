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
    <div className="bg-[#101010] text-[#C7C1B8]">
      <section className="bg-[#101010] py-12 lg:py-16 border-b border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-3 mb-2.5">
              <span aria-hidden="true" className="w-6 h-[1px] bg-[#C6A56B]" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A89B8A] font-medium">
                Beauty Journal
              </p>
            </div>
            <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-normal leading-tight text-white">
              Gallery &amp; Transformations
            </h1>
          </div>
          <p className="text-sm text-[#C7C1B8] max-w-md leading-relaxed">
            Editorial hair colour, luminous skin rituals, bridal mornings, and studio interiors.
          </p>
        </div>
      </section>

      <section className="bg-[#F5F0E8] text-[#101010] py-10 lg:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 pb-6 border-b border-[#DCD2C3] mb-9">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setLightboxIdx(null);
                }}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-[#101010] text-[#F5F0E8] border border-[#101010]'
                    : 'bg-white border border-[#DCD2C3] text-[#4A4239] hover:border-[#C6A56B] hover:text-[#101010]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {visibleItems.length === 0 ? (
            <div className="bg-white border border-[#DCD2C3] p-10 text-center">
              <h2 className="font-serif text-3xl text-[#101010]">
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
                  className="group relative block w-full overflow-hidden bg-white border border-[#DCD2C3] hover:border-[#C6A56B] transition-colors text-left cursor-pointer"
                >
                  <div className="aspect-[4/5] bg-[#191919]">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.caption || item.category}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-4 bg-white border-t border-[#EAE2D6]">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#856737] font-semibold">
                      {item.category}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm text-[#3E372F] leading-snug line-clamp-2">
                      {item.caption}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      {activeItem && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image lightbox"
          className="fixed inset-0 z-50 bg-[#101010]/96 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxIdx(null)}
            className="absolute top-6 right-6 p-3 bg-[#191919] border border-[#2C2823] text-[#F5F0E8] hover:border-[#C6A56B] hover:text-[#D8BD8B] transition-colors cursor-pointer"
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
                className="absolute left-4 sm:left-8 p-3 bg-[#191919] border border-[#2C2823] text-[#F5F0E8] hover:border-[#C6A56B] hover:text-[#D8BD8B] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % visibleItems.length)}
                className="absolute right-4 sm:right-8 p-3 bg-[#191919] border border-[#2C2823] text-[#F5F0E8] hover:border-[#C6A56B] hover:text-[#D8BD8B] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full bg-[#202020] border border-[#2C2823]">
            <div className="max-h-[75vh] overflow-hidden bg-[#101010] flex items-center justify-center">
              <SafeImage
                src={activeItem.imageUrl}
                alt={activeItem.caption || activeItem.category}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 flex items-center justify-between text-white border-t border-[#2A2622]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A56B] font-semibold">
                  {activeItem.category}
                </p>
                <p className="text-sm mt-1 text-[#C7C1B8]">{activeItem.caption}</p>
              </div>
              <span className="text-xs text-[#D8BD8B] font-mono tabular-nums font-medium">
                {lightboxIdx + 1} / {visibleItems.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
