import React from 'react';

interface SolarSparkLogoProps {
  variant?: 'icon' | 'horizontal' | 'compact';
  className?: string;
}

export const SolarSparkLogo: React.FC<SolarSparkLogoProps> = ({
  variant = 'horizontal',
  className = '',
}) => {
  const icon = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={variant === 'icon' ? className : 'h-9 w-9 shrink-0'}
      aria-label="Solar Spark Logo"
    >
      <rect width="64" height="64" rx="14" fill="#0B1120" stroke="#1E293B" strokeWidth="1.5" />
      <path
        d="M32 7V13M14.3 14.3L18.5 18.5M49.7 14.3L45.5 18.5M8 32H14M50 32H56"
        stroke="#FACC15"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M18 36C18 28.268 24.268 22 32 22C39.732 22 46 28.268 46 36"
        fill="#FACC15"
        fillOpacity="0.18"
        stroke="#FACC15"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M10 38H23M41 38H54"
        stroke="#10B981"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M16 45H48"
        stroke="#38BDF8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <path
        d="M34 19L24.5 34.5H31.5L29 49L39.5 32.5H32.5L34 19Z"
        fill="#38BDF8"
        stroke="#F8FAFC"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (variant === 'icon') {
    return icon;
  }

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {icon}
      <div className="flex flex-col leading-tight">
        <span className="font-display text-lg font-bold tracking-tight text-[#F8FAFC]">
          SUN <span className="text-[#FACC15]">CHARGE</span>
        </span>
        {variant === 'horizontal' && (
          <span className="text-[10px] font-medium tracking-wider text-[#94A3B8] uppercase">
            Powering Sustainable Mobility
          </span>
        )}
      </div>
    </div>
  );
};
