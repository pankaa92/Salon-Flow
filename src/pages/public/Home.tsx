import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';
import { formatCurrency } from '../../utils/formatting';

const EXPERIENCE_PILLARS = [
  {
    title: 'Expertise',
    description:
      'Master hair architects, colour specialists, and dermal clinicians with international atelier training.',
  },
  {
    title: 'Personalisation',
    description:
      'Unhurried consultations calibrated to your hair texture, skin barrier, and personal rhythm.',
  },
  {
    title: 'Excellence',
    description:
      'Private suites, botanical formulations, and attentive pacing without studio rush.',
  },
];

const SIGNATURE_CATEGORY_ORDER = ['Hair', 'Skin', 'Makeup', 'Bridal'];

export const Home: React.FC = () => {
  const { navigate } = useRouter();
  const { settings, categories, services, staff, gallery, testimonials } = useSalon();
  const [spotlightTab, setSpotlightTab] = useState<'artists' | 'gallery'>('artists');
  const [activeDisciplineIdx, setActiveDisciplineIdx] = useState(0);

  const activeServices = services.filter((s) => s.isActive);
  const featuredStaff = staff.filter((s) => s.isActive).slice(0, 4);
  const journalGallery = gallery.filter((g) => g.isActive).slice(0, 3);
  const leadTestimonial = testimonials.find((t) => t.isActive) || testimonials[0];

  const signatureShowcases = SIGNATURE_CATEGORY_ORDER.map((catName) => {
    const cat = categories.find(
      (c) => c.name.toLowerCase() === catName.toLowerCase() && c.isActive
    );
    const catServices = activeServices.filter(
      (s) => s.categoryName.toLowerCase() === catName.toLowerCase()
    );
    const leadService = catServices.find((s) => s.popular) || catServices[0];
    const minPrice = catServices.reduce(
      (min, s) => Math.min(min, s.discountedPrice ?? s.price),
      leadService ? (leadService.discountedPrice ?? leadService.price) : 0
    );

    return {
      name: catName,
      description:
        cat?.description ||
        leadService?.description ||
        'Bespoke treatments curated by our senior specialists.',
      imageUrl: leadService?.imageUrl || cat?.imageUrl || settings.heroImageUrl,
      startingPrice: minPrice,
      leadService,
      serviceCount: catServices.length,
    };
  });

  const activeShowcase = signatureShowcases[activeDisciplineIdx] || signatureShowcases[0];

  const experienceItems =
    settings.whyChooseUs && settings.whyChooseUs.length >= 3
      ? settings.whyChooseUs.slice(0, 3)
      : EXPERIENCE_PILLARS;

  return (
    <div className="bg-[#101010] text-[#C7C1B8]">
      {/* 1. Primary Dark Editorial Hero (#101010) */}
      <section className="bg-[#101010] pt-24 sm:pt-28 lg:pt-36 pb-14 lg:pb-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="inline-flex items-center gap-3 mb-5">
                <span aria-hidden="true" className="w-8 h-[1px] bg-[#C6A56B]" />
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A89B8A] font-medium">
                  {settings.city} Atelier · {settings.tagline}
                </p>
              </div>

              <h1 className="font-serif text-[clamp(3rem,6vw,5.25rem)] font-normal leading-[0.95] tracking-[-0.02em] text-white max-w-2xl">
                {settings.heroHeadline}
              </h1>

              <p className="mt-6 text-base sm:text-lg text-[#C7C1B8] leading-relaxed max-w-lg">
                {settings.heroDescription}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/book')}
                  className="px-7 py-3.5 bg-[#C6A56B] text-[#101010] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#D8BD8B] transition-colors inline-flex items-center gap-2.5 cursor-pointer"
                >
                  Book Your Experience
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="px-6 py-3.5 border border-[#C6A56B]/45 bg-[#191919] text-[#F5F0E8] text-xs uppercase tracking-[0.18em] font-medium hover:border-[#D8BD8B] hover:text-white transition-colors cursor-pointer"
                >
                  Explore Menu
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-[#191919] border border-[#2C2823] p-3">
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#202020]">
                  <SafeImage
                    src={settings.heroImageUrl}
                    alt={`${settings.salonName} luxury atelier`}
                    loading="eager"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="pt-3 px-1 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-[#A89B8A]">
                  <span className="font-medium text-[#F5F0E8]">{settings.salonName} Studio</span>
                  <span className="text-[#C6A56B]">Tue – Sun · Private Suites</span>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width Studio Strip Below Hero Split */}
          <div className="mt-12 pt-7 border-t border-[#26231F] grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A89B8A] font-medium">
                Sanctuary
              </p>
              <p className="font-serif text-xl sm:text-2xl text-white mt-1">
                Lavelle Road, {settings.city}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A89B8A] font-medium">
                Curated Menu
              </p>
              <p className="font-serif text-xl sm:text-2xl text-white mt-1 tabular-nums">
                {activeServices.length}+ Bespoke Treatments
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A89B8A] font-medium">
                Reservations
              </p>
              <p className="font-serif text-xl sm:text-2xl text-white mt-1">
                Instant Online Confirmation
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Warm Ivory Alternating Section — Brand Philosophy (#F5F0E8) */}
      <section className="bg-[#F5F0E8] text-[#101010] border-y border-[#E2D9CB] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-5">
              <div className="group h-full bg-white border border-[#DCD2C3] p-2.5">
                <div className="h-[320px] sm:h-[400px] lg:h-full overflow-hidden bg-[#EAE2D6]">
                  <SafeImage
                    src="/src/assets/images/editorial_brand_atelier_1796796437676.jpg"
                    alt="SalonFlow architectural interior and consultation counter"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-10 py-2">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#856737] font-semibold mb-3">
                  Brand Philosophy
                </p>
                <h2 className="font-serif text-[clamp(2.1rem,3.8vw,3.25rem)] font-normal leading-[1.08] text-[#101010]">
                  {settings.aboutTitle}
                </h2>
                <p className="mt-5 text-sm sm:text-base text-[#4A4239] leading-relaxed max-w-2xl">
                  {settings.aboutDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-7 pt-7 border-t border-[#DCD2C3]">
                {experienceItems.map((pillar, idx) => (
                  <div key={pillar.title}>
                    <span className="text-[11px] font-mono tracking-[0.18em] text-[#856737] font-semibold tabular-nums">
                      0{idx + 1}
                    </span>
                    <h3 className="font-serif text-2xl text-[#101010] mt-1">{pillar.title}</h3>
                    <p className="mt-2 text-xs text-[#4A4239] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Secondary Dark Section — Interactive Signature Disciplines (#191919) */}
      <section className="bg-[#191919] text-[#C7C1B8] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A56B] font-semibold mb-2">
                Curated Disciplines
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-white">
                Signature Services
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="text-xs uppercase tracking-[0.18em] font-medium text-[#D8BD8B] hover:text-white transition-colors inline-flex items-center gap-2 pb-1 border-b border-[#C6A56B]/60 hover:border-white self-start sm:self-auto cursor-pointer"
            >
              View Full Menu
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Interactive Index List */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {signatureShowcases.map((item, idx) => {
                const isActive = idx === activeDisciplineIdx;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setActiveDisciplineIdx(idx)}
                    onMouseEnter={() => setActiveDisciplineIdx(idx)}
                    className={`w-full text-left py-5 px-5 transition-colors flex items-center justify-between gap-4 cursor-pointer border ${
                      isActive
                        ? 'bg-[#202020] border-[#C6A56B]'
                        : 'bg-[#191919] border-[#2A2622] hover:bg-[#202020] hover:border-[#3A342D]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] font-medium">
                        <span className="font-mono text-[#A89B8A] tabular-nums">0{idx + 1}</span>
                        <span className={isActive ? 'text-[#D8BD8B]' : 'text-[#C6A56B]'}>
                          {item.name}
                        </span>
                      </div>
                      <p className="font-serif text-2xl text-white mt-1 truncate">
                        {item.leadService?.name || item.name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-serif text-lg text-[#F5F0E8] tabular-nums block">
                        From {formatCurrency(item.startingPrice, settings.currency)}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#A89B8A] tabular-nums">
                        {item.serviceCount} rituals
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Spotlight Card (#202020) */}
            {activeShowcase && (
              <div className="lg:col-span-7 bg-[#202020] border border-[#2E2A25] p-5 sm:p-7 flex flex-col justify-between">
                <div className="aspect-[16/9] w-full overflow-hidden bg-[#101010] border border-[#2A2622]">
                  <SafeImage
                    src={activeShowcase.imageUrl}
                    alt={`${activeShowcase.name} studio artistry`}
                    fallbackTitle={activeShowcase.name}
                    className="w-full h-full object-cover transition-transform duration-700"
                  />
                </div>
                <div className="pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="max-w-lg">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#A89B8A] font-medium tabular-nums">
                      <span className="text-[#C6A56B]">{activeShowcase.name}</span>
                      {' · '}
                      {activeShowcase.leadService
                        ? `${activeShowcase.leadService.durationMinutes} min`
                        : 'Bespoke Duration'}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl text-white mt-1">
                      {activeShowcase.leadService?.name || activeShowcase.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#C7C1B8] mt-2 leading-relaxed">
                      {activeShowcase.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/book', {
                        preselectedServiceIds: activeShowcase.leadService
                          ? [activeShowcase.leadService.id]
                          : [],
                      })
                    }
                    className="px-6 py-3 bg-[#C6A56B] text-[#101010] text-[11px] uppercase tracking-[0.18em] font-semibold hover:bg-[#D8BD8B] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-end cursor-pointer"
                  >
                    Book {activeShowcase.name}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Warm Ivory Alternating Section — Creative Collective & Beauty Journal (#F5F0E8) */}
      <section className="bg-[#F5F0E8] text-[#101010] border-y border-[#E2D9CB] py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10 pb-5 border-b border-[#DCD2C3]">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setSpotlightTab('artists')}
                className={`pb-2 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  spotlightTab === 'artists'
                    ? 'text-[#101010] border-[#C6A56B]'
                    : 'text-[#6A5F52] border-transparent hover:text-[#101010]'
                }`}
              >
                Meet the Artists
              </button>
              <button
                type="button"
                onClick={() => setSpotlightTab('gallery')}
                className={`pb-2 text-xs uppercase tracking-[0.18em] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  spotlightTab === 'gallery'
                    ? 'text-[#101010] border-[#C6A56B]'
                    : 'text-[#6A5F52] border-transparent hover:text-[#101010]'
                }`}
              >
                Beauty Journal
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate(spotlightTab === 'artists' ? '/team' : '/gallery')}
              className="text-xs uppercase tracking-[0.18em] font-semibold text-[#856737] hover:text-[#101010] transition-colors inline-flex items-center gap-2 pb-1 border-b border-[#C6A56B] hover:border-[#101010] self-start sm:self-auto cursor-pointer"
            >
              {spotlightTab === 'artists' ? 'All Artists & Hours' : 'Open Full Gallery'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {spotlightTab === 'artists' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredStaff.map((member) => (
                <article
                  key={member.id}
                  className="group bg-white border border-[#DCD2C3] flex flex-col hover:border-[#C6A56B] transition-colors"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#EAE2D6]">
                    <SafeImage
                      src={member.profileImageUrl}
                      alt={member.fullName}
                      fallbackTitle={member.fullName}
                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#856737] font-semibold">
                        {member.designation}
                      </p>
                      <h3 className="font-serif text-2xl text-[#101010] mt-1">{member.fullName}</h3>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#EAE2D6]">
                      <button
                        type="button"
                        onClick={() => navigate('/book', { preselectedStaffId: member.id })}
                        className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#101010] hover:text-[#856737] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        Book with {member.fullName.split(' ')[0]}
                        <ArrowRight className="w-3.5 h-3.5 text-[#C6A56B]" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {journalGallery[0] && (
                <button
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="lg:col-span-6 group relative block w-full aspect-[4/5] lg:aspect-auto lg:min-h-[460px] overflow-hidden bg-[#202020] border border-[#DCD2C3] hover:border-[#C6A56B] text-left cursor-pointer transition-colors"
                >
                  <SafeImage
                    src={journalGallery[0].imageUrl}
                    alt={journalGallery[0].caption || journalGallery[0].category}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/88 via-[#101010]/20 to-transparent flex flex-col justify-end p-6">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#D8BD8B] font-semibold">
                      {journalGallery[0].category}
                    </span>
                    {journalGallery[0].caption && (
                      <p className="font-serif text-2xl text-white mt-1 leading-snug">
                        {journalGallery[0].caption}
                      </p>
                    )}
                  </div>
                </button>
              )}

              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
                {journalGallery.slice(1, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate('/gallery')}
                    className="group relative block w-full aspect-[16/10] lg:aspect-[16/9] overflow-hidden bg-[#202020] border border-[#DCD2C3] hover:border-[#C6A56B] text-left cursor-pointer transition-colors"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.caption || item.category}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/88 via-[#101010]/20 to-transparent flex flex-col justify-end p-5">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-[#D8BD8B] font-semibold">
                        {item.category}
                      </span>
                      {item.caption && (
                        <p className="text-sm text-white mt-1 leading-snug">{item.caption}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Primary Dark Closing Band — Client Note & Private Reservations (#101010) */}
      <section className="bg-[#101010] text-white py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {leadTestimonial && (
            <blockquote className="lg:col-span-6 lg:pr-10 lg:border-r border-[#2A2621]">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A56B] font-semibold mb-4">
                Client Note
              </p>
              <p className="font-serif italic text-2xl sm:text-3xl text-[#F5F0E8] leading-[1.38]">
                “{leadTestimonial.review}”
              </p>
              <footer className="mt-5 text-xs uppercase tracking-[0.16em] text-[#A89B8A]">
                <span className="text-[#D8BD8B] font-semibold">{leadTestimonial.customerName}</span>
                {leadTestimonial.serviceUsed && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{leadTestimonial.serviceUsed}</span>
                  </>
                )}
              </footer>
            </blockquote>
          )}

          <div className={leadTestimonial ? 'lg:col-span-6 lg:pl-4' : 'lg:col-span-12 text-center'}>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#C6A56B] font-semibold mb-3">
              Private Reservations
            </p>
            <h2 className="font-serif text-[clamp(2.15rem,4vw,3.5rem)] font-normal leading-[1.06] text-white">
              Your Next Chapter Starts Here.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#C7C1B8] max-w-md leading-relaxed">
              Reserve your preferred artist, treatment ritual, and private suite online with instant confirmation.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="px-8 py-3.5 bg-[#C6A56B] text-[#101010] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#D8BD8B] transition-colors inline-flex items-center gap-2.5 cursor-pointer"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-6 py-3.5 border border-[#C6A56B]/45 bg-[#191919] text-[#F5F0E8] text-xs uppercase tracking-[0.18em] font-medium hover:border-[#D8BD8B] hover:text-white transition-colors cursor-pointer"
              >
                Hours &amp; Concierge
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
