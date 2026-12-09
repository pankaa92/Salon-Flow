import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { formatCurrency } from '../../utils/formatting';

export const Offers: React.FC = () => {
  const { navigate } = useRouter();
  const { offers, settings } = useSalon();
  const activeOffers = offers.filter((o) => o.isActive);

  return (
    <div className="bg-[#06060B] text-[#F5F6FA]">
      <section className="bg-[#030307] text-white py-10 lg:py-14 border-b border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-2">
            Curated Privileges
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-normal leading-tight text-white">
            Offers &amp; Packages
          </h1>
          <p className="mt-2.5 text-sm text-[#A1A6C2] max-w-xl leading-relaxed">
            Seasonal suites, first-visit privileges, and combined hair-and-skin experiences.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
        {activeOffers.length === 0 ? (
          <div className="bg-[#0D0E17] border border-[#23263E] p-10 text-center">
            <h2 className="font-serif text-3xl text-white">No active offers right now</h2>
            <p className="text-sm text-[#A1A6C2] mt-2">
              Explore our service menu to book your next visit.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeOffers.map((offer) => (
              <article
                key={offer.id}
                className="group bg-[#0D0E17] border border-[#23263E] overflow-hidden flex flex-col hover:border-[#00E5FF]/55 transition-colors"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#131524]">
                  <SafeImage
                    src={offer.imageUrl}
                    alt={offer.title}
                    fallbackTitle={offer.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#A78BFA] font-medium tabular-nums">
                      <span>
                        {offer.discountType === 'percentage'
                          ? `${offer.discountValue}% Privilege`
                          : `${formatCurrency(offer.discountValue, settings.currency)} Savings`}
                      </span>
                      {offer.endDate && (
                        <>
                          <span aria-hidden="true" className="text-[#777D9E]">·</span>
                          <span className="text-[#777D9E]">Until {offer.endDate}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1.5">{offer.title}</h2>
                    <p className="mt-2.5 text-xs sm:text-sm text-[#A1A6C2] leading-relaxed">
                      {offer.description}
                    </p>
                    {offer.terms && (
                      <p className="mt-4 pt-3 border-t border-[#23263E] text-xs text-[#777D9E]">
                        {offer.terms}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/book', { preselectedOfferTitle: offer.title })}
                    className="mt-5 w-full py-3 px-4 bg-[#12152E] border border-[#00E5FF]/55 text-white text-[11px] uppercase tracking-[0.18em] font-semibold hover:bg-[#00E5FF] hover:text-[#06060B] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    Reserve with Offer
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
