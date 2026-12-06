import React from 'react';

interface TransoraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  inverted?: boolean;
}

export const TransoraLogo: React.FC<TransoraLogoProps> = ({
  size = 'md',
  showTagline = false,
  inverted = false,
}) => {
  const iconDim = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-10 h-10';
  const titleSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3 shrink-0">
      <div
        className={`${iconDim} rounded-xl bg-gradient-to-br from-[#0B1F3A] to-[#123561] flex items-center justify-center shadow-sm border border-[#1E477A]/40 shrink-0`}
        aria-hidden="true"
      >
        {/* Custom Bus + AI Neural Signal Emblem */}
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[74%] h-[74%]"
        >
          {/* AI Signal Arcs emerging from top */}
          <path
            d="M12.5 9.5C14.7 7.6 17.25 6.7 20 6.7C22.75 6.7 25.3 7.6 27.5 9.5"
            stroke="#2DD4BF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M15.8 12.2C17.1 11.2 18.5 10.7 20 10.7C21.5 10.7 22.9 11.2 24.2 12.2"
            stroke="#5EEAD4"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Sleek Bus Body */}
          <rect
            x="9.5"
            y="14.5"
            width="21"
            height="16"
            rx="4.2"
            fill="#FFFFFF"
          />
          {/* Windshield with AI Horizon Line */}
          <rect
            x="12"
            y="17"
            width="16"
            height="7"
            rx="1.8"
            fill="#0B1F3A"
          />
          {/* Teal AI Core Node inside Windshield */}
          <circle cx="20" cy="20.5" r="2.1" fill="#14B8A6" />
          <path
            d="M14.5 20.5H17.2M22.8 20.5H25.5"
            stroke="#5EEAD4"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Headlights */}
          <circle cx="13.5" cy="27.2" r="1.5" fill="#0D9488" />
          <circle cx="26.5" cy="27.2" r="1.5" fill="#0D9488" />
          {/* Transit Grille */}
          <path
            d="M17.5 27.2H22.5"
            stroke="#0B1F3A"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Wheel base tabs */}
          <rect x="11.5" y="30.5" width="3.8" height="2.6" rx="1.1" fill="#14B8A6" />
          <rect x="24.7" y="30.5" width="3.8" height="2.6" rx="1.1" fill="#14B8A6" />
        </svg>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${titleSize} ${
            inverted ? 'text-white' : 'text-[#0B1F3A]'
          }`}
        >
          TRANS<span className={inverted ? 'text-teal-300' : 'text-teal-600'}>ORA</span>
        </span>
        {showTagline && (
          <span
            className={`text-xs font-medium mt-1 whitespace-nowrap ${
              inverted ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Smart Travel. Simple Journey.
          </span>
        )}
      </div>
    </div>
  );
};
