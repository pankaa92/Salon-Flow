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
    <div className="bg-[#06060B] text-[#F5F6FA]">
      <section className="bg-[#030307] text-white py-10 lg:py-14 border-b border-[#23263E]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#00E5FF] font-semibold mb-2">
            Creative Collective
          </p>
          <h1 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] font-normal leading-tight text-white">
            Meet the Artists
          </h1>
          <p className="mt-2.5 text-sm text-[#A1A6C2] max-w-xl leading-relaxed">
            Hair directors, colourists, dermal therapists, and bridal specialists available for direct booking.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 lg:py-14">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 bg-[#0D0E17] border border-[#23263E] animate-pulse" />
            ))}
          </div>
        ) : activeStaff.length === 0 ? (
          <div className="bg-[#0D0E17] border border-[#23263E] p-10 text-center">
            <h2 className="font-serif text-3xl text-white">Artist profiles coming soon</h2>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {activeStaff.map((member) => (
              <article
                key={member.id}
                className="group bg-[#0D0E17] border border-[#23263E] flex flex-col overflow-hidden hover:border-[#00E5FF]/55 transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#131524]">
                  <SafeImage
                    src={member.profileImageUrl}
                    alt={member.fullName}
                    fallbackTitle={member.fullName}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#A78BFA] font-medium">
                      <span>{member.designation}</span>
                      {member.experience && (
                        <>
                          <span aria-hidden="true" className="text-[#777D9E]">·</span>
                          <span className="text-[#777D9E]">{member.experience}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1.5">
                      {member.fullName}
                    </h2>
                    <p className="mt-2.5 text-xs sm:text-sm text-[#A1A6C2] leading-relaxed line-clamp-3">
                      {member.biography}
                    </p>
                    {member.specialisations.length > 0 && (
                      <p className="mt-3 text-xs text-[#D7DCEF]">
                        {member.specialisations.slice(0, 3).join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#23263E]">
                    <button
                      type="button"
                      onClick={() => navigate('/book', { preselectedStaffId: member.id })}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#00E5FF] text-[#06060B] text-[11px] uppercase tracking-[0.16em] font-bold hover:bg-[#5CF0FF] transition-colors cursor-pointer"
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
    </div>
  );
};
