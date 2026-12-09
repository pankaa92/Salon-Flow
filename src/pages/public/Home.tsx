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
    };
  });

  const experienceItems =
    settings.whyChooseUs && settings.whyChooseUs.length >= 3
      ? settings.whyChooseUs.slice(0, 3)
      : EXPERIENCE_PILLARS;

  return (
    <div className="bg-[#06060B] text-[#F5F6FA]">
      {/* 1. Cinematic Hero */}
      <section className="relative min-h-[76vh] lg:min-h-[82vh] w-full overflow-hidden bg-[#06060B] flex items-end">
        <SafeImage
          src={settings.heroImageUrl}
          alt={`${settings.salonName} luxury atelier`}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06060B] via-[#06060B]/65 to-[#080716]/40" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-28 pb-12 lg:pb-16">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-4">
              {settings.city} Atelier · {settings.tagline}
            </p>
            <h1 className="font-serif text-[clamp(2.85rem,6vw,5.25rem)] font-normal leading-[0.95] tracking-[-0.02em] text-white">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-sm sm:text-lg text-[#D7DCEF] font-light leading-relaxed max-w-lg">
              {settings.heroDescription}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="px-7 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.2em] font-bold hover:bg-[#5CF0FF] shadow-[0_0_26px_rgba(0,229,255,0.28)] transition-all inline-flex items-center gap-2.5 cursor-pointer"
              >
                Book Your Experience
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="px-6 py-3.5 border border-[#A78BFA]/50 bg-[#0D0E17]/75 text-[#F5F6FA] text-xs uppercase tracking-[0.2em] font-medium hover:border-[#00E5FF] hover:text-white transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Atelier Philosophy & Signature Disciplines */}
      <section className="bg-[#06060B] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <div className="group h-[320px] sm:h-[400px] lg:h-full overflow-hidden bg-[#0D0E17] border border-[#23263E] hover:border-[#00E5FF]/45 transition-colors">
                <SafeImage
                  src="/src/assets/images/editorial_brand_atelier_1796796437676.jpg"
                  alt="SalonFlow architectural interior and consultation counter"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#00E5FF] font-semibold mb-3">
                  Brand Philosophy
                </p>
                <h2 className="font-serif text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] text-white">
                  {settings.aboutTitle}
                </h2>
                <p className="mt-4 text-sm sm:text-base text-[#A1A6C2] leading-relaxed max-w-2xl">
                  {settings.aboutDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#23263E]">
                {experienceItems.map((pillar, idx) => (
                  <div key={pillar.title}>
                    <span className="text-[11px] font-mono tracking-[0.18em] text-[#A78BFA] tabular-nums">
                      0{idx + 1}
                    </span>
                    <h3 className="font-serif text-xl text-white mt-1.5">{pillar.title}</h3>
                    <p className="mt-1.5 text-xs text-[#A1A6C2] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Compact 4-Column Signature Services Strip */}
          <div className="pt-10 border-t border-[#23263E]">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#00E5FF] font-semibold mb-1.5">
                  Curated Disciplines
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-white">
                  Signature Services
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="text-xs uppercase tracking-[0.18em] font-medium text-[#00E5FF] hover:text-white transition-colors inline-flex items-center gap-2 pb-1 border-b border-[#00E5FF]/60 hover:border-white self-start sm:self-auto cursor-pointer"
              >
                View Full Menu
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {signatureShowcases.map((item, idx) => (
                <article
                  key={item.name}
                  className="group bg-[#0D0E17] border border-[#23263E] flex flex-col hover:border-[#00E5FF]/55 transition-colors"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#131524]">
                    <SafeImage
                      src={item.imageUrl}
                      alt={`${item.name} studio artistry`}
                      fallbackTitle={item.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#A78BFA] font-medium tabular-nums">
                        0{idx + 1} · {item.name}
                      </p>
                      <h3 className="font-serif text-2xl text-white mt-1">
                        {item.leadService?.name || item.name}
                      </h3>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#23263E] flex items-center justify-between">
                      <span className="font-serif text-lg text-[#F5F6FA] tabular-nums">
                        From {formatCurrency(item.startingPrice, settings.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/book', {
                            preselectedServiceIds: item.leadService ? [item.leadService.id] : [],
                          })
                        }
                        className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        Book
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Tabbed Studio Showcase: Creative Collective & Studio Gallery */}
      <section className="bg-[#0D0E17] border-y border-[#23263E] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-10">
            <div className="flex items-center gap-1 p-1 bg-[#06060B] border border-[#23263E] w-fit">
              <button
                type="button"
                onClick={() => setSpotlightTab('artists')}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  spotlightTab === 'artists'
                    ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                    : 'text-[#A1A6C2] hover:text-white'
                }`}
              >
                Meet the Artists
              </button>
              <button
                type="button"
                onClick={() => setSpotlightTab('gallery')}
                className={`px-4 py-2 text-[11px] uppercase tracking-[0.16em] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  spotlightTab === 'gallery'
                    ? 'bg-[#00E5FF] text-[#06060B] font-bold'
                    : 'text-[#A1A6C2] hover:text-white'
                }`}
              >
                Beauty Journal
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate(spotlightTab === 'artists' ? '/team' : '/gallery')}
              className="text-xs uppercase tracking-[0.18em] font-medium text-[#00E5FF] hover:text-white transition-colors inline-flex items-center gap-2 pb-1 border-b border-[#00E5FF]/60 hover:border-white self-start sm:self-auto cursor-pointer"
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
                  className="group bg-[#06060B] border border-[#23263E] flex flex-col hover:border-[#00E5FF]/55 transition-colors"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#131524]">
                    <SafeImage
                      src={member.profileImageUrl}
                      alt={member.fullName}
                      fallbackTitle={member.fullName}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#A78BFA] font-medium">
                        {member.designation}
                      </p>
                      <h3 className="font-serif text-2xl text-white mt-1">{member.fullName}</h3>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#23263E]">
                      <button
                        type="button"
                        onClick={() => navigate('/book', { preselectedStaffId: member.id })}
                        className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#00E5FF] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Book with {member.fullName.split(' ')[0]}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {journalGallery.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate('/gallery')}
                  className="group relative block w-full aspect-[4/5] overflow-hidden bg-[#131524] border border-[#23263E] hover:border-[#00E5FF]/55 text-left cursor-pointer transition-colors"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.caption || item.category}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06060B]/92 via-[#06060B]/25 to-transparent flex flex-col justify-end p-5">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#00E5FF] font-semibold">
                      {item.category}
                    </span>
                    {item.caption && (
                      <p className="text-sm text-white mt-1 leading-snug">{item.caption}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Client Note & Private Reservations Band */}
      <section className="bg-[#101226] border-t border-[#00E5FF]/30 text-white py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {leadTestimonial && (
            <blockquote className="lg:col-span-6 lg:pr-10 lg:border-r border-[#23263E]">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A78BFA] font-semibold mb-4">
                Client Note
              </p>
              <p className="font-serif italic text-2xl sm:text-3xl text-[#F5F6FA] leading-[1.38]">
                “{leadTestimonial.review}”
              </p>
              <footer className="mt-5 text-xs uppercase tracking-[0.16em] text-[#A1A6C2]">
                <span className="text-[#00E5FF] font-semibold">{leadTestimonial.customerName}</span>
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
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-3">
              Private Reservations
            </p>
            <h2 className="font-serif text-[clamp(2.15rem,4vw,3.5rem)] font-normal leading-[1.06] text-white">
              Your Next Chapter Starts Here.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#D7DCEF]/85 max-w-md leading-relaxed">
              Reserve your preferred artist, treatment ritual, and private suite online with instant confirmation.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="px-8 py-3.5 bg-[#00E5FF] text-[#06060B] text-xs uppercase tracking-[0.18em] font-bold hover:bg-[#5CF0FF] shadow-[0_0_26px_rgba(0,229,255,0.28)] transition-all inline-flex items-center gap-2.5 cursor-pointer"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="px-6 py-3.5 border border-[#A78BFA]/50 text-white text-xs uppercase tracking-[0.18em] font-medium hover:border-[#00E5FF] transition-colors cursor-pointer"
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
