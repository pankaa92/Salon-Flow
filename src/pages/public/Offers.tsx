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
    <div className="bg-[#101010] text-[#C7C1B8]">
      <section className="bg-[#101010] py-12 lg:py-16 border-b border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-3 mb-2.5">
              <span aria-hidden="true" className="w-6 h-[1px] bg-[#C6A56B]" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A89B8A] font-medium">
                Curated Privileges
              </p>
            </div>
            <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-normal leading-tight text-white">
              Offers &amp; Packages
            </h1>
          </div>
          <p className="text-sm text-[#C7C1B8] max-w-md leading-relaxed">
            Seasonal suites, first-visit privileges, and combined hair-and-skin experiences.
          </p>
        </div>
      </section>

      <section className="bg-[#191919] py-10 lg:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          {activeOffers.length === 0 ? (
            <div className="bg-[#202020] border border-[#2C2823] p-10 text-center">
              <h2 className="font-serif text-3xl text-white">No active offers right now</h2>
              <p className="text-sm text-[#A89B8A] mt-2">
                Explore our service menu to book your next visit.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {activeOffers.map((offer) => (
                <article
                  key={offer.id}
                  className="group bg-[#202020] border border-[#2C2823] overflow-hidden flex flex-col hover:border-[#C6A56B]/65 transition-colors"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#101010]">
                    <SafeImage
                      src={offer.imageUrl}
                      alt={offer.title}
                      fallbackTitle={offer.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#C6A56B] font-semibold tabular-nums">
                        <span>
                          {offer.discountType === 'percentage'
                            ? `${offer.discountValue}% Privilege`
                            : `${formatCurrency(offer.discountValue, settings.currency)} Savings`}
                        </span>
                        {offer.endDate && (
                          <>
                            <span aria-hidden="true" className="text-[#A89B8A]">·</span>
                            <span className="text-[#A89B8A]">Until {offer.endDate}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1.5">
                        {offer.title}
                      </h2>
                      <p className="mt-2.5 text-xs sm:text-sm text-[#C7C1B8] leading-relaxed">
                        {offer.description}
                      </p>
                      {offer.terms && (
                        <p className="mt-4 pt-3 border-t border-[#2A2622] text-xs text-[#A89B8A]">
                          {offer.terms}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/book', { preselectedOfferTitle: offer.title })}
                      className="mt-5 w-full py-3 px-4 bg-[#C6A56B] text-[#101010] text-[11px] uppercase tracking-[0.18em] font-semibold hover:bg-[#D8BD8B] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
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
      </section>

      <section className="bg-[#F5F0E8] text-[#101010] border-t border-[#E2D9CB] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#856737] font-semibold mb-1.5">
              Private Events &amp; Bridal
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#101010]">
              Planning a bridal preview or private studio morning?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-7 py-3.5 bg-[#101010] text-[#F5F0E8] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#202020] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            Contact Concierge
            <ArrowRight className="w-4 h-4 text-[#C6A56B]" />
          </button>
        </div>
      </section>
    </div>
  );
};
