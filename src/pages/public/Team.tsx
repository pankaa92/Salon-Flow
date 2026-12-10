import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../../components/common/SafeImage';
import { useRouter } from '../../context/RouterContext';
import { useSalon } from '../../context/SalonContext';

export const Team: React.FC = () => {
  const { navigate } = useRouter();
  const { staff, loading } = useSalon();

  const activeStaff = staff.filter((s) => s.isActive);

  return (
    <div className="bg-[#101010] text-[#C7C1B8]">
      <section className="bg-[#101010] py-12 lg:py-16 border-b border-[#2A2621]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-3 mb-2.5">
              <span aria-hidden="true" className="w-6 h-[1px] bg-[#C6A56B]" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#A89B8A] font-medium">
                Creative Collective
              </p>
            </div>
            <h1 className="font-serif text-[clamp(2.35rem,4.2vw,3.75rem)] font-normal leading-tight text-white">
              Meet the Artists
            </h1>
          </div>
          <p className="text-sm text-[#C7C1B8] max-w-md leading-relaxed">
            Hair directors, colourists, dermal therapists, and bridal specialists available for direct booking.
          </p>
        </div>
      </section>

      <section className="bg-[#191919] py-10 lg:py-14">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-96 bg-[#202020] border border-[#2C2823] animate-pulse" />
              ))}
            </div>
          ) : activeStaff.length === 0 ? (
            <div className="bg-[#202020] border border-[#2C2823] p-10 text-center">
              <h2 className="font-serif text-3xl text-white">Artist profiles coming soon</h2>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {activeStaff.map((member) => (
                <article
                  key={member.id}
                  className="group bg-[#202020] border border-[#2C2823] flex flex-col overflow-hidden hover:border-[#C6A56B]/65 transition-colors"
                >
                  <div className="aspect-[4/4] w-full overflow-hidden bg-[#101010]">
                    <SafeImage
                      src={member.profileImageUrl}
                      alt={member.fullName}
                      fallbackTitle={member.fullName}
                      className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#C6A56B] font-semibold">
                        <span>{member.designation}</span>
                        {member.experience && (
                          <>
                            <span aria-hidden="true" className="text-[#A89B8A]">·</span>
                            <span className="text-[#A89B8A]">{member.experience}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1.5">
                        {member.fullName}
                      </h2>
                      <p className="mt-2.5 text-xs sm:text-sm text-[#C7C1B8] leading-relaxed line-clamp-3">
                        {member.biography}
                      </p>
                      {member.specialisations.length > 0 && (
                        <p className="mt-3 text-xs text-[#D8BD8B] font-medium">
                          {member.specialisations.slice(0, 3).join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#2A2622]">
                      <button
                        type="button"
                        onClick={() => navigate('/book', { preselectedStaffId: member.id })}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C6A56B] text-[#101010] text-[11px] uppercase tracking-[0.16em] font-semibold hover:bg-[#D8BD8B] transition-colors cursor-pointer"
                      >
                        Book with {member.fullName.split(' ')[0]}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
              Personal Guidance
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#101010]">
              Unsure which artist matches your hair or skin goals?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="px-7 py-3.5 bg-[#101010] text-[#F5F0E8] text-xs uppercase tracking-[0.18em] font-semibold hover:bg-[#202020] transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start md:self-auto cursor-pointer"
          >
            Match Earliest Specialist
            <ArrowRight className="w-4 h-4 text-[#C6A56B]" />
          </button>
        </div>
      </section>
    </div>
  );
};
