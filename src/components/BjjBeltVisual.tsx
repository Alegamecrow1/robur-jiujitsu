import React from 'react';
import { BeltColor, BeltStripes } from '../types/robur';
import { getBeltVisualConfig } from '../utils/socialLogic';

interface BjjBeltVisualProps {
  belt: BeltColor;
  stripes: BeltStripes;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTextLabel?: boolean;
  className?: string;
}

/**
 * Renders an authentic Brazilian Jiu-Jitsu belt:
 * - Infantil/Juvenil (4–15 anos): Cinza, Amarela, Laranja, Verde
 * - Juvenil (16–17) & Adulto (18+): Branca, Azul, Roxa, Marrom, Preta
 * With stitching lines, black or red ranking tip bar (ponta preta/vermelha),
 * and 0 to 4 white rank stripes (graus).
 */
export const BjjBeltVisual: React.FC<BjjBeltVisualProps> = ({
  belt,
  stripes,
  size = 'md',
  showTextLabel = true,
  className = '',
}) => {
  const config = getBeltVisualConfig(belt, stripes);

  if (size === 'xs') {
    // Compact inline rank strip for post headers and comments
    return (
      <span
        className={`inline-flex items-center gap-1.5 align-middle ${className}`}
        title={config.label}
      >
        <span
          className="inline-flex items-center overflow-hidden rounded-[3px] border border-white/25 shadow-xs"
          style={{
            background: config.centerStripeHex ? `linear-gradient(to bottom, ${config.mainBgHex} 0 34%, ${config.centerStripeHex} 34% 66%, ${config.mainBgHex} 66% 100%)` : config.mainBgHex,
            height: '14px',
            width: '48px',
          }}
        >
          {/* Main belt body */}
          <span className="flex-1 h-full" />
          {/* Ponta preta ou vermelha */}
          <span
            className="flex items-center justify-end gap-[2px] px-[3px] h-full"
            style={{
              backgroundColor: config.tipBarBgHex,
              width: '18px',
              borderLeft: config.hasInstructorRedBar
                ? '1.5px solid #FFFFFF'
                : '1px solid rgba(255,255,255,0.2)',
              borderRight: config.hasInstructorRedBar
                ? '1.5px solid #FFFFFF'
                : 'none',
            }}
          >
            {Array.from({ length: config.stripesCount }).map((_, idx) => (
              <span
                key={idx}
                className="inline-block h-full w-[2px] bg-white"
              />
            ))}
          </span>
        </span>
        {showTextLabel && (
          <span className="text-xs font-medium text-neutral-300 whitespace-nowrap">
            {config.beltName}
            {config.isJuvenileBelt ? ' (Juv)' : ''}
            {config.stripesCount > 0 ? ` · ${config.stripesCount}ºG` : ''}
          </span>
        )}
      </span>
    );
  }

  const heightClasses = {
    sm: 'h-5 w-44',
    md: 'h-7 w-64',
    lg: 'h-9 w-full max-w-md',
  }[size];

  const tipWidthClasses = {
    sm: 'w-14',
    md: 'w-20',
    lg: 'w-28',
  }[size];

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div
        className={`relative flex items-center overflow-hidden rounded-sm border border-white/25 shadow-md ${heightClasses}`}
        style={{
          background: config.centerStripeHex ? `linear-gradient(to bottom, ${config.mainBgHex} 0 34%, ${config.centerStripeHex} 34% 66%, ${config.mainBgHex} 66% 100%)` : `linear-gradient(180deg, ${config.mainBgHex} 0%, ${config.secondaryBgHex} 100%)`,
        }}
        role="img"
        aria-label={config.label}
      >
        {/* Horizontal BJJ belt cotton weave & stitch lines */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-[3px] opacity-30">
          <div className="w-full border-t border-dashed border-black/40" />
          <div className="w-full border-t border-dashed border-white/40" />
          <div className="w-full border-t border-dashed border-black/40" />
        </div>

        {/* Left Robur Patch Tag on Belt End */}
        <div className="z-10 ml-2.5 flex items-center gap-1 rounded-[2px] bg-[#0B0B0B]/90 px-1.5 py-0.5 border border-[#238852]/70">
          <span className="font-robur-script text-[10px] leading-none text-white">
            Robur
          </span>
        </div>

        <div className="flex-1" />

        {/* Ranking Tip Bar (Ponta Preta ou Vermelha com bordas brancas na Faixa Preta) */}
        <div
          className={`z-10 flex h-full items-center justify-evenly px-2 ${tipWidthClasses}`}
          style={{
            backgroundColor: config.tipBarBgHex,
            borderLeft: config.hasInstructorRedBar
              ? '3px solid #FFFFFF'
              : '1px solid rgba(255,255,255,0.2)',
            borderRight: config.hasInstructorRedBar
              ? '3px solid #FFFFFF'
              : 'none',
          }}
        >
          {config.stripesCount === 0 ? (
            <span className="text-[9px] font-semibold uppercase tracking-widest text-white/40">
              0G
            </span>
          ) : (
            Array.from({ length: config.stripesCount }).map((_, idx) => (
              <div
                key={idx}
                className="h-full w-1.5 bg-white shadow-[0_0_4px_rgba(0,0,0,0.6)]"
                title={`${idx + 1}º Grau`}
              />
            ))
          )}
        </div>

        {/* Small belt tail after the tip bar */}
        <div
          className="h-full w-3"
          style={{
            background: config.centerStripeHex ? `linear-gradient(to bottom, ${config.mainBgHex} 0 34%, ${config.centerStripeHex} 34% 66%, ${config.mainBgHex} 66% 100%)` : `linear-gradient(180deg, ${config.mainBgHex} 0%, ${config.secondaryBgHex} 100%)`,
          }}
        />
      </div>

      {showTextLabel && (
        <div className="flex items-center justify-between text-xs text-neutral-300">
          <span className="font-semibold tracking-wide text-white">
            {config.label}
          </span>
          <span className="text-neutral-400">
            {config.hasInstructorRedBar
              ? 'Ponta Vermelha · Professor IBJJF'
              : config.isJuvenileBelt
              ? 'Ponta Preta · Juvenil IBJJF (4-15 anos)'
              : 'Ponta Preta · Regra Oficial IBJJF'}
          </span>
        </div>
      )}
    </div>
  );
};
