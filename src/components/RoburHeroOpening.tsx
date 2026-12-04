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

export const OFFICIAL_ROBUR_OPENING_VIDEO_URL =
  '/assets/aistudio/gemini_generated_video_f1605aec_56152318.mp4';

export const RoburOpeningSplashOverlay: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, 9500);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Vídeo Oficial de Abertura Robur Jiu Jitsu"
      onClick={onComplete}
      className="fixed inset-0 z-50 bg-black flex items-center justify-center overflow-hidden select-none cursor-pointer"
    >
      <video
        src={OFFICIAL_ROBUR_OPENING_VIDEO_URL}
        autoPlay
        muted
        playsInline
        onEnded={onComplete}
        onError={onComplete}
        className="w-full h-full object-contain sm:object-cover"
      />
      <button type="button" onClick={onComplete} className="robur-skip-intro" aria-label="Pular abertura">Pular abertura <span aria-hidden="true">→</span></button>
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
  // Automatically show the video opening when the user enters the Feed
  const [showSplashModal, setShowSplashModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try { if (window.location.search.includes('autostart=1') || window.sessionStorage.getItem('robur_feed_intro_seen')) return false; window.sessionStorage.setItem('robur_feed_intro_seen','1'); } catch { /* Storage unavailable */ }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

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
      {/* Automatic Official Video Opening Splash when user enters */}
      {showSplashModal && (
        <RoburOpeningSplashOverlay
          onComplete={() => setShowSplashModal(false)}
        />
      )}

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
                {!showSplashModal && (
                  <div className="relative shrink-0 group">
                    <RoburLogo
                      size="xl"
                      showMotto={true}
                      subtitle="Portugal & Brasil Salvador"
                      animated={true}
                    />
                  </div>
                )}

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
