import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { formatCurrency } from '../../utils/formatting';

export const Services: React.FC = () => {
  const { navigate } = useRouter();
  const { categories, services, settings, loading } = useSalon();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((srv) => {
      if (!srv.isActive) return false;
      if (selectedCategoryId !== 'all' && srv.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        srv.name.toLowerCase().includes(q) ||
        srv.description.toLowerCase().includes(q) ||
        srv.categoryName.toLowerCase().includes(q)
      );
    });
  }, [services, selectedCategoryId, searchQuery]);

  return (
    <div className="bg-[#101010] text-[#C7C1B8]">
      {/* Dark Primary Masthead */}
      <section className="bg-[#101010] py-12 lg:py-16 border-b border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-3 mb-2.5">
              <span aria-hidden="true" className="w-6 h-[1px] bg-[#C6A56B]" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A89B8A] font-medium">
                Service Menu
              </p>
            </div>
            <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-normal leading-tight text-white">
              Treatments &amp; Pricing
            </h1>
          </div>
          <p className="text-sm text-[#C7C1B8] max-w-md leading-relaxed">
            Transparent treatment timing and studio pricing across hair, skin, makeup, nail sculpture, and bridal couture.
          </p>
        </div>
      </section>

      {/* Secondary Dark Catalogue Surface (#191919) */}
      <section className="bg-[#191919] py-10 lg:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#2A2622] mb-9">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('all')}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategoryId === 'all'
                    ? 'bg-[#C6A56B] text-[#101010]'
                    : 'bg-[#202020] border border-[#2C2823] text-[#C7C1B8] hover:border-[#C6A56B] hover:text-white'
                }`}
              >
                All
              </button>
              {activeCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategoryId === cat.id
                      ? 'bg-[#C6A56B] text-[#101010]'
                      : 'bg-[#202020] border border-[#2C2823] text-[#C7C1B8] hover:border-[#C6A56B] hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#A89B8A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search treatments..."
                aria-label="Search salon services"
                className="w-full pl-10 pr-4 py-2.5 bg-[#101010] border border-[#2C2823] text-sm text-white placeholder:text-[#A89B8A] focus:border-[#C6A56B] focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-36 bg-[#202020] border border-[#2C2823] animate-pulse" />
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="bg-[#202020] border border-[#2C2823] p-10 text-center">
              <h2 className="font-serif text-3xl text-white">No matching services</h2>
              <p className="text-sm text-[#A89B8A] mt-2">
                Try clearing your search or selecting another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setSearchQuery('');
                }}
                className="mt-5 px-5 py-2.5 bg-[#C6A56B] text-[#101010] text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#D8BD8B] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredServices.map((srv) => (
                <article
                  key={srv.id}
                  className="group bg-[#202020] border border-[#2C2823] p-5 flex gap-4 sm:gap-5 items-start hover:border-[#C6A56B]/65 transition-colors"
                >
                  <div className="w-20 h-24 sm:w-24 sm:h-28 shrink-0 overflow-hidden bg-[#101010] border border-[#2A2622]">
                    <SafeImage
                      src={srv.imageUrl}
                      alt={srv.name}
                      fallbackTitle={srv.categoryName}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#C6A56B] font-semibold">
                        <span>{srv.categoryName}</span>
                        <span aria-hidden="true" className="text-[#A89B8A]">·</span>
                        <span className="tabular-nums text-[#A89B8A]">{srv.durationMinutes} min</span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl text-white mt-1 leading-snug">
                        {srv.name}
                      </h2>
                      <p className="mt-1.5 text-xs text-[#C7C1B8] leading-relaxed line-clamp-2">
                        {srv.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#2A2622] flex items-center justify-between gap-3">
                      <div className="tabular-nums">
                        {srv.discountedPrice !== null && srv.discountedPrice < srv.price ? (
                          <div className="flex items-baseline gap-2">
                            <span className="font-serif text-lg font-medium text-[#F5F0E8]">
                              {formatCurrency(srv.discountedPrice, settings.currency)}
                            </span>
                            <span className="text-xs text-[#A89B8A] line-through">
                              {formatCurrency(srv.price, settings.currency)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-serif text-lg font-medium text-[#F5F0E8]">
                            {formatCurrency(srv.price, settings.currency)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/book', { preselectedServiceIds: [srv.id] })}
                        className="px-4 py-2 bg-[#C6A56B] text-[#101010] text-[10px] uppercase tracking-[0.16em] font-semibold hover:bg-[#D8BD8B] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        Book
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Alternating Warm Ivory Consultation Strip (#F5F0E8) */}
      <section className="bg-[#F5F0E8] text-[#101010] border-t border-[#E2D9CB] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#856737] font-semibold mb-1.5">
              Bespoke Combinations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#101010]">
              Pair hair, skin, or bridal rituals in a single private session.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="px-7 py-3.5 bg-[#101010] text-[#F5F0E8] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#202020] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            Reserve Online
            <ArrowRight className="w-4 h-4 text-[#C6A56B]" />
          </button>
        </div>
      </section>
    </div>
  );
};
