import React, { useState } from 'react';

interface SalonLogoMarkProps {
  salonName: string;
  logoUrl?: string;
  tone?: 'obsidian' | 'atelier';
  size?: number;
  className?: string;
}

/**
 * Bespoke architectural atelier crest for SalonFlow.
 * Renders a custom uploaded logoUrl when supplied (with graceful fallback)
 * or the signature chamfered diamond-and-crescent SVG emblem.
 */
export const SalonLogoMark: React.FC<SalonLogoMarkProps> = ({
  salonName,
  logoUrl,
  tone = 'obsidian',
  size = 32,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const strokePrimary = tone === 'atelier' ? '#B7A18D' : '#00E5FF';
  const strokeSecondary = tone === 'atelier' ? '#713B4C' : '#A78BFA';
  const frameBg = tone === 'atelier' ? '#171719' : '#0D0E17';

  if (logoUrl && logoUrl.trim() && !imgFailed) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 overflow-hidden border ${
          tone === 'atelier' ? 'border-[#B7A18D]/30 bg-[#171719]' : 'border-[#00E5FF]/35 bg-[#0D0E17]'
        } ${className}`}
      >
        <img
          src={logoUrl.trim()}
          alt={`${salonName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-0.5"
        />
      </span>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Chamfered architectural obsidian crest */}
      <polygon
        points="11,2 29,2 38,11 38,29 29,38 11,38 2,29 2,11"
        fill={frameBg}
        stroke={strokePrimary}
        strokeWidth="1.35"
      />
      {/* Inner hairline octagon */}
      <polygon
        points="12.5,5.2 27.5,5.2 34.8,12.5 34.8,27.5 27.5,34.8 12.5,34.8 5.2,27.5 5.2,12.5"
        stroke={strokeSecondary}
        strokeOpacity="0.45"
        strokeWidth="0.75"
      />
      {/* Sculptural editorial S-curve ribbon + precision vertical axis */}
      <path
        d="M25.5 13.5C25.5 11.2 23.1 9.7 20 9.7C16.7 9.7 14.5 11.4 14.5 13.9C14.5 16.5 16.9 17.8 20.1 19.2C23.4 20.6 25.8 22 25.8 25C25.8 28.1 23.2 30.3 19.8 30.3C16.4 30.3 14.2 28.5 14 26"
        stroke={strokePrimary}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Atelier vertical mirror-line & crown diamond */}
      <line
        x1="20"
        y1="7"
        x2="20"
        y2="33"
        stroke={strokeSecondary}
        strokeOpacity="0.55"
        strokeWidth="0.85"
      />
      <polygon points="20,6.2 21.6,8 20,9.8 18.4,8" fill={strokePrimary} />
    </svg>
  );
};

interface SalonLogoProps {
  salonName: string;
  logoUrl?: string;
  variant?: 'header' | 'footer' | 'admin' | 'login';
  className?: string;
}

export const SalonLogo: React.FC<SalonLogoProps> = ({
  salonName,
  logoUrl,
  variant = 'header',
  className = '',
}) => {
  if (variant === 'admin') {
    return (
      <span className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
        <SalonLogoMark salonName={salonName} logoUrl={logoUrl} tone="atelier" size={30} />
        <span className="font-serif text-2xl font-normal tracking-tight text-white truncate">
          {salonName}
        </span>
      </span>
    );
  }

  if (variant === 'login') {
    return (
      <span className={`inline-flex items-center gap-3.5 min-w-0 ${className}`}>
        <SalonLogoMark salonName={salonName} logoUrl={logoUrl} tone="atelier" size={38} />
        <span className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-white truncate">
          {salonName}
        </span>
      </span>
    );
  }

  if (variant === 'footer') {
    return (
      <span className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
        <SalonLogoMark salonName={salonName} logoUrl={logoUrl} tone="obsidian" size={34} />
        <span className="font-serif text-2xl font-medium tracking-[0.04em] text-white whitespace-nowrap">
          {salonName}
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 sm:gap-3 shrink-0 ${className}`}>
      <SalonLogoMark salonName={salonName} logoUrl={logoUrl} tone="obsidian" size={30} />
      <span className="font-serif text-xl sm:text-[26px] font-semibold tracking-[0.04em] text-white whitespace-nowrap">
        {salonName}
      </span>
    </span>
  );
};
