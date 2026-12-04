import React, { useState } from 'react';

export const OFFICIAL_ROBUR_LOGO_URL =
  '/assets/aistudio/erasebg-transformed_4b20b195.png';

interface RoburLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  showMotto?: boolean;
  subtitle?: string;
  className?: string;
  animated?: boolean;
}

/**
 * Displays the official Robur Jiu Jitsu shield logo using the uploaded transparent asset
 * (/assets/aistudio/erasebg-transformed_4b20b195.png) with social-network animated aura rings.
 */
export const RoburLogo: React.FC<RoburLogoProps> = ({
  size = 'md',
  showMotto = false,
  subtitle,
  className = '',
  animated = true,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const dimensions = {
    sm: { width: 92, height: 116 },
    md: { width: 156, height: 196 },
    lg: { width: 236, height: 296 },
    xl: { width: 340, height: 426 },
    hero: { width: 460, height: 574 },
  }[size];

  const uniqueId = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex max-w-full flex-col items-center select-none ${className}`}>
      {!imgFailed ? (
        <div
          className={`relative max-w-full shrink-0 flex items-center justify-center ${
            animated ? 'robur-animate-opening-float' : ''
          }`}
        >
          {animated && size !== 'sm' && (
            <div
              aria-hidden="true"
              className="robur-animate-ring-pulse absolute -inset-3 rounded-full bg-gradient-to-tr from-[#238852]/50 via-emerald-400/20 to-[#165B36]/50 blur-xl pointer-events-none"
            />
          )}
          <div
            style={{ width: `min(${dimensions.width}px, ${size === 'hero' ? '92vw' : size === 'xl' ? '82vw' : '90vw'})`, aspectRatio: `${dimensions.width} / ${dimensions.height}`, maxWidth: '100%' }}
            className="relative z-10 shrink-0 flex items-center justify-center"
          >
            <img
              src={OFFICIAL_ROBUR_LOGO_URL}
              alt="Escudo Oficial Robur Jiu Jitsu"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain object-center drop-shadow-[0_0_26px_rgba(35,136,82,0.65)]"
              style={size === 'hero' || size === 'xl' ? { transform: 'scale(1.2)' } : undefined}
            />
          </div>
        </div>
      ) : (
        <svg
          width={dimensions.width}
          height={dimensions.height}
          viewBox="0 0 220 280"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Escudo Oficial Robur Jiu Jitsu"
          className="max-w-full h-auto shrink-0 drop-shadow-[0_0_22px_rgba(35,136,82,0.38)]"
        >
          <defs>
            <linearGradient
              id={`roburEmerald-${uniqueId}`}
              x1="24"
              y1="120"
              x2="196"
              y2="256"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#149650" />
              <stop offset="50%" stopColor="#238852" />
              <stop offset="100%" stopColor="#13683B" />
            </linearGradient>

            <clipPath id={`roburInnerClip-${uniqueId}`}>
              <rect x="27" y="21" width="166" height="236" />
            </clipPath>
          </defs>

          <rect
            x="12"
            y="6"
            width="196"
            height="266"
            rx="12"
            fill="#1B1B1B"
            stroke="#111111"
            strokeWidth="2"
          />
          <rect
            x="21"
            y="15"
            width="178"
            height="248"
            fill="#191919"
            stroke="#FFFFFF"
            strokeWidth="3.2"
          />
          <rect
            x="26"
            y="20"
            width="168"
            height="238"
            fill="#191919"
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />

          <g clipPath={`url(#roburInnerClip-${uniqueId})`}>
            <rect x="27" y="21" width="166" height="236" fill="#1A1A1A" />
            <rect
              x="27"
              y="120"
              width="166"
              height="137"
              fill={`url(#roburEmerald-${uniqueId})`}
            />
            <polygon
              points="35,120 185,120 110,206"
              fill="#1A1A1A"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <g
              stroke="#FFFFFF"
              strokeWidth="1.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="#1A1A1A"
            >
              <polygon points="110,32 97,94 110,118 123,94" />
              <line x1="110" y1="32" x2="110" y2="120" />
              <polygon points="84,62 97,94 110,104 90,98" />
              <polygon points="136,62 123,94 110,104 130,98" />
              <polygon points="69,79 88,96 110,111 81,105" />
              <polygon points="151,79 132,96 110,111 139,105" />
              <polygon points="56,96 81,102 110,118 72,111" />
              <polygon points="164,96 139,102 110,118 148,111" />
            </g>
            <g
              stroke="#FFFFFF"
              strokeWidth="1.65"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="35" y1="120" x2="185" y2="120" />
              <line x1="110" y1="110" x2="110" y2="206" />
              <line x1="35" y1="120" x2="171" y2="136" />
              <line x1="35" y1="120" x2="159" y2="150" />
              <line x1="35" y1="120" x2="147" y2="164" />
              <line x1="35" y1="120" x2="135" y2="178" />
              <line x1="185" y1="120" x2="49" y2="136" />
              <line x1="185" y1="120" x2="61" y2="150" />
              <line x1="185" y1="120" x2="73" y2="164" />
              <line x1="185" y1="120" x2="85" y2="178" />
            </g>
            <text
              x="113"
              y="247"
              textAnchor="middle"
              style={{
                fontFamily: "'Montserrat', sans-serif",
                fontSize: '15px',
                fontWeight: 900,
                letterSpacing: '0.36em',
              }}
              fill="#FFFFFF"
            >
              JIU JITSU
            </text>
          </g>
        </svg>
      )}

      {showMotto && (
        <div className="mt-2.5 text-center space-y-0.5">
          <p className="font-robur-display text-[11px] font-bold uppercase tracking-[0.35em] text-[#238852] drop-shadow-[0_0_8px_rgba(35,136,82,0.45)]">
            Glória e Brio
          </p>
          {subtitle && (
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
