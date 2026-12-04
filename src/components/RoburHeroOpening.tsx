import React, { useEffect, useState } from 'react';
import { AcademyUnit, AthleteProfile } from '../types/robur';
import { RoburLogo } from './RoburLogo';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import {
  Award,
  ChevronDown,
  ChevronUp,
  Globe2,
  PlusSquare,
  Users,
} from 'lucide-react';

/** One responsive opening shared by guests and authenticated athletes. */
export const RoburOpeningSplashOverlay: React.FC<{
  ready?: boolean;
  onComplete?: () => void;
}> = ({ ready = false, onComplete }) => {
  const [hasArtwork, setHasArtwork] = useState(false);
  return (
  <div className={'robur-launch' + (hasArtwork ? ' robur-launch-reference' : '')} aria-label="Abertura Robur Jiu Jitsu">
    <img src="/assets/robur-opening.png" className="robur-launch-reference-image" alt="Robur Jiu Jitsu — Carregando..." onLoad={() => setHasArtwork(true)} onError={() => setHasArtwork(false)} style={{visibility:hasArtwork?'visible':'hidden'}} fetchPriority="high"/>
    {hasArtwork && <span role="status" className="sr-only">{ready?'Pronto':'Carregando...'}</span>}
    {!hasArtwork && <>
    <div className="robur-launch-grain" aria-hidden="true"/>
    <svg className="robur-launch-waves" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="launch-wave" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#071a11" stopOpacity="0"/>
          <stop offset=".52" stopColor="#16874a" stopOpacity=".52"/>
          <stop offset="1" stopColor="#64d794" stopOpacity=".14"/>
        </linearGradient>
      </defs>
      <path d="M0 752 C320 780 490 935 885 849 S1380 683 1600 730 V900 H0Z" fill="url(#launch-wave)"/>
      <path d="M0 752 C320 780 490 935 885 849 S1380 683 1600 730" stroke="#51c483" strokeOpacity=".5" strokeWidth="2" fill="none"/>
      <path d="M1130 335 C1300 208 1430 120 1600 76 L1600 250 C1410 221 1270 275 1130 335Z" fill="url(#launch-wave)"/>
    </svg>
    <div className="robur-launch-content">
      <div className="robur-launch-logo">
        <RoburLogo size="hero" animated={false}/>
      </div>
      <div className="robur-launch-loading" role="status" aria-live="polite">
        <span className="robur-launch-label">{ready ? 'PRONTO' : 'CARREGANDO...'}</span>
        <div className={'robur-launch-track' + (ready ? ' is-ready' : '')} aria-hidden="true"><span/></div>
        <div className="robur-launch-dots" aria-hidden="true"><i/><i/><i/></div>
        <span className="robur-launch-note">{ready ? 'Bem-vindo ao tatame.' : 'Preparando sua experiência Robur'}</span>
      </div>
    </div>
    </>}
  </div>
  );
};

interface RoburHeroOpeningProps {
  activeTab: string;
  currentAthlete: AthleteProfile;
  selectedUnitFilter?: 'ALL' | AcademyUnit;
  onSelectUnitForFeed?: (unit: 'ALL' | AcademyUnit) => void;
  onOpenCreatePost: () => void;
  onExploreCommunity: () => void;
  onOpenBeltAnalyzer?: () => void;
}

export const RoburHeroOpening: React.FC<RoburHeroOpeningProps> = ({
  activeTab,
  currentAthlete,
  onOpenCreatePost,
  onExploreCommunity,
  onOpenBeltAnalyzer,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  useEffect(() => {
    setIsCollapsed(activeTab !== 'feed');
  }, [activeTab]);

  if (isCollapsed) {
    return (
      <section
        aria-label="Barra Compacta da Rede Social Robur Jiu Jitsu"
        className="robur-hero-compact mx-auto w-full max-w-7xl px-4 pt-4"
      >
        <div className="rounded-lg bg-[#141414] border border-[#238852]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_20px_rgba(35,136,82,0.2)]">
          <div className="flex items-center gap-3">
            <RoburLogo size="sm" animated={true} />
            <div>
              <p className="text-[10px] font-robur-display font-bold uppercase tracking-[0.28em] text-[#238852]">
                REDE SOCIAL OFICIAL · ROBUR JIU JITSU PORTUGAL &amp; ROBUR JIU JITSU BRASIL SALVADOR
              </p>
              <p className="text-xs sm:text-sm font-bold text-white">
                @{currentAthlete.handle} ·{' '}
                {currentAthlete.unit === 'Robur Portugal'
                  ? 'Robur Jiu Jitsu Portugal'
                  : 'Robur Jiu Jitsu Brasil Salvador'}{' '}
                · Glória e Brio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCreatePost}
              className="robur-btn-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer whitespace-nowrap"
            >
              <PlusSquare className="h-3.5 w-3.5" />
              <span>Novo Post</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B0B0B] hover:bg-white/5 border border-white/20 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Expandir Abertura</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#238852]" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Abertura Oficial da Rede Social Robur Jiu Jitsu"
      className="robur-hero mx-auto w-full max-w-7xl px-4 pt-5"
    >

      {/* Outer Double-Border Shield Frame with Official Robur Shield after opening animation */}
      <div className="robur-hero-card robur-animate-opening-entrance rounded-xl bg-[#141414] border border-white/30 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(35,136,82,0.28)]">
        <div className="robur-hero-inner relative rounded-lg border border-white/15 bg-[#0B0B0B] overflow-hidden">
          {/* Animated Emerald Social Aura Background */}
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(35,136,82,0.28),transparent_60%),radial-gradient(circle_at_bottom_left,rgba(22,91,54,0.22),transparent_55%)]" />

          <div className="relative z-10 p-5 sm:p-7 space-y-5">
            {/* Top Monumental Social Network Opening Row */}
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6 max-w-4xl">
                {/* Official Robur Shield displayed after the opening animation (no looping video) */}
                  <div className="relative shrink-0 group">
                    <RoburLogo
                      size="xl"
                      showMotto={true}
                      subtitle="Portugal & Brasil Salvador"
                      animated={true}
                    />
                  </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#238852]/20 border border-[#238852]/60 text-[11px] font-robur-display font-bold uppercase tracking-[0.22em] text-emerald-300">
                      <Globe2 className="h-3.5 w-3.5 text-[#238852] animate-pulse" />
                      <span>Abertura Oficial · Rede Social Robur</span>
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-white uppercase leading-tight">
                    DOMINE A ARTE SUAVE.{' '}
                    <span className="text-[#238852] drop-shadow-[0_0_16px_rgba(35,136,82,0.5)]">
                      FORJANDO CARÁTER. CONSTRUINDO CAMPEÕES.
                    </span>
                  </h1>

                  <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed max-w-3xl">
                    O <strong className="text-white">Feed Global</strong> conecta
                    todos os atletas de todas as sedes —{' '}
                    <strong className="text-white">Robur Jiu Jitsu Portugal</strong>{' '}
                    (Mestre Marcos Nunes) e{' '}
                    <strong className="text-white">
                      Robur Jiu Jitsu Brasil Salvador - Bahia
                    </strong>{' '}
                    (Prof. Diego Lopez Martinez — Fundador da Robur Jiu Jitsu) —
                    enquanto a aba exclusiva de{' '}
                    <strong className="text-white">Check-in</strong> exibe
                    apenas a sede escolhida na sua conta.
                  </p>

                  {/* Social Action Bar */}
                  <div className="pt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <button
                      type="button"
                      onClick={onOpenCreatePost}
                      className="robur-btn-glow min-h-[40px] inline-flex items-center gap-2 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-all cursor-pointer"
                    >
                      <PlusSquare className="h-4 w-4" />
                      <span>Publicar Foto / Cartão no Feed</span>
                    </button>

                    {onOpenBeltAnalyzer && (
                      <button
                        type="button"
                        onClick={onOpenBeltAnalyzer}
                        className="min-h-[40px] inline-flex items-center gap-2 rounded-md bg-[#141414] hover:bg-white/10 border border-white/25 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        <Award className="h-4 w-4 text-[#238852]" />
                        <span>Analisar Faixas Juvenis &amp; Coloridas (IBJJF)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onExploreCommunity}
                      className="min-h-[40px] inline-flex items-center gap-2 rounded-md bg-[#141414] hover:bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <Users className="h-4 w-4 text-[#238852]" />
                      <span>Atletas Cadastrados &amp; Filosofia Robur</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Logged-in Athlete Badge & Collapse Control */}
              <div className="w-full lg:w-auto flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCollapsed(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141414] hover:bg-white/10 border border-white/15 text-[11px] font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                >
                  <span>Recolher Abertura</span>
                  <ChevronUp className="h-3.5 w-3.5 text-[#238852]" />
                </button>

                <div className="rounded-md bg-[#141414]/90 border border-[#238852]/40 p-3 flex items-center gap-3">
                  <div className="robur-avatar-online-glow rounded-full p-[1px] border-2 border-[#238852]">
                    <AthleteAvatar
                      src={currentAthlete.avatar}
                      name={currentAthlete.name}
                      handle={currentAthlete.handle}
                      sizeClass="h-10 w-10"
                    />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-white">
                      @{currentAthlete.handle}
                    </p>
                    <div className="mt-1">
                      <BjjBeltVisual
                        belt={currentAthlete.belt}
                        stripes={currentAthlete.stripes}
                        size="xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
