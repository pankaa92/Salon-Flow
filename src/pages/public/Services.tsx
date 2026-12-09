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
    <div className="bg-[#07080D] text-[#F1F4F9]">
      <section className="bg-[#040509] text-white py-10 lg:py-14 border-b border-[#1A202E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#AEBBD0] mb-2">
            Service Menu
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-normal leading-tight text-white">
            Treatments &amp; Pricing
          </h1>
          <p className="mt-2.5 text-sm text-[#9CA7BA] max-w-xl leading-relaxed">
            Transparent treatment timing and studio pricing across hair, skin, makeup, nail sculpture, and bridal couture.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#1E2534] mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'bg-[#D8E0EB] text-[#07080D] font-semibold'
                  : 'bg-[#0E1118] border border-[#1E2534] text-[#DCE3EE] hover:border-[#AEBBD0]'
              }`}
            >
              All
            </button>
            {activeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? 'bg-[#D8E0EB] text-[#07080D] font-semibold'
                    : 'bg-[#0E1118] border border-[#1E2534] text-[#DCE3EE] hover:border-[#AEBBD0]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-[#768296] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search treatments..."
              aria-label="Search salon services"
              className="w-full pl-10 pr-4 py-2 bg-[#0E1118] border border-[#1E2534] text-sm text-[#F1F4F9] placeholder:text-[#768296] focus:border-[#AEBBD0] focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-36 bg-[#0E1118] border border-[#1E2534] animate-pulse" />
            ))}
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="bg-[#0E1118] border border-[#1E2534] p-10 text-center">
            <h2 className="font-serif text-3xl text-white">No matching services</h2>
            <p className="text-sm text-[#9CA7BA] mt-2">
              Try clearing your search or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setSearchQuery('');
              }}
              className="mt-5 px-5 py-2.5 bg-[#D8E0EB] text-[#07080D] text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#EDF2F7] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredServices.map((srv) => (
              <article
                key={srv.id}
                className="group bg-[#0E1118] border border-[#1E2534] p-5 flex gap-4 sm:gap-5 items-start hover:border-[#AEBBD0]/50 transition-colors"
              >
                <div className="w-20 h-24 sm:w-24 sm:h-28 shrink-0 overflow-hidden bg-[#141923] border border-[#1E2534]">
                  <SafeImage
                    src={srv.imageUrl}
                    alt={srv.name}
                    fallbackTitle={srv.categoryName}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#AEBBD0] font-medium">
                      <span>{srv.categoryName}</span>
                      <span aria-hidden="true" className="text-[#768296]">·</span>
                      <span className="tabular-nums text-[#768296]">{srv.durationMinutes} min</span>
                    </div>
                    <h2 className="font-serif text-xl sm:text-2xl text-white mt-1 leading-snug">
                      {srv.name}
                    </h2>
                    <p className="mt-1.5 text-xs text-[#9CA7BA] leading-relaxed line-clamp-2">
                      {srv.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#1E2534] flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      {srv.discountedPrice !== null && srv.discountedPrice < srv.price ? (
                        <div className="flex items-baseline gap-2">
                          <span className="font-serif text-lg font-medium text-white">
                            {formatCurrency(srv.discountedPrice, settings.currency)}
                          </span>
                          <span className="text-xs text-[#768296] line-through">
                            {formatCurrency(srv.price, settings.currency)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-serif text-lg font-medium text-white">
                          {formatCurrency(srv.price, settings.currency)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/book', { preselectedServiceIds: [srv.id] })}
                      className="px-4 py-2 bg-[#D8E0EB] text-[#07080D] text-[10px] uppercase tracking-[0.16em] font-semibold hover:bg-[#EDF2F7] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
    </div>
  );
};
