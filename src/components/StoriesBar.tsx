import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AthleteProfile, PostFilterStyle, StoryItem } from '../types/robur';
import { MAT_STATUS_PRESETS } from '../data/mockData';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { getFilterCssClass } from './FeedPostCard';
import { groupStoriesByAthlete } from '../utils/socialLogic';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';

interface StoriesBarProps {
  compactFeed?: boolean;
  stories: StoryItem[];
  currentAthlete: AthleteProfile;
  onUpdateMatStatus: (newStatus: string) => void;
  onPublishStory: (newStory: Omit<StoryItem, 'id' | 'timestamp' | 'viewed'>) => Promise<void>;
  onMarkStoryViewed: (storyId: string) => void;
  onToggleStoryLike: (storyId: string) => void;
  onVoteStoryPoll: (storyId: string, choice: 'A' | 'B') => void;
  onDeleteStory: (storyId: string) => void;
  onReplyToStory: (story: StoryItem, messageText: string) => void;
}

const STORY_DURATION_MS = 5000;

const STORY_THEMES = [
  {
    id: 'emerald',
    label: 'Esmeralda Robur',
    bgStart: '#07140D',
    bgEnd: '#165B36',
    accent: '#238852',
  },
  {
    id: 'gold',
    label: 'Ouro & Brio',
    bgStart: '#0B0B0B',
    bgEnd: '#422006',
    accent: '#EAB308',
  },
  {
    id: 'carbon',
    label: 'No-Gi Carbono',
    bgStart: '#09090B',
    bgEnd: '#1E293B',
    accent: '#38BDF8',
  },
];

const INSTAGRAM_FILTERS: { id: PostFilterStyle; label: string }[] = [
  { id: 'normal', label: 'Original' },
  { id: 'emerald', label: 'Verde Robur' },
  { id: 'bw', label: 'P&B Brio' },
  { id: 'contrast', label: 'Tatame Forte' },
  { id: 'warm', label: 'Ouro Vintage' },
];

const QUICK_STORY_EMOJIS = ['🔥', '🥋', '💪', '🏆', '👏', '❤️'];

export function generateVerticalStoryCardDataUrl(opts: {
  athleteName: string;
  athleteHandle: string;
  belt: string;
  stripes: number;
  unit: string;
  headline: string;
  stickerTag: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 9:16 Vertical Gradient
  const grad = ctx.createLinearGradient(0, 0, 720, 1280);
  grad.addColorStop(0, opts.bgStart);
  grad.addColorStop(1, opts.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 1280);

  // Double border shield frame
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 648, 1208);
  ctx.strokeStyle = opts.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, 620, 1180);

  // Geometric wireframe diamond in center
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(360, 260);
  ctx.lineTo(610, 640);
  ctx.lineTo(360, 1020);
  ctx.lineTo(110, 640);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Top Header
  ctx.fillStyle = opts.accent;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROBUR JIU JITSU · STORY 24H', 360, 175);

  ctx.fillStyle = '#D4D4D4';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(opts.unit.toUpperCase(), 360, 210);

  // Sticker pill
  if (opts.stickerTag) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(160, 255, 400, 48);
    ctx.strokeStyle = opts.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 255, 400, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(opts.stickerTag.toUpperCase(), 360, 286);
  }

  // Main Headline wrapped across lines
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px sans-serif';
  const words = (opts.headline.trim() || 'TREINO CONCLUÍDO · GLÓRIA E BRIO')
    .toUpperCase()
    .split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const w of words) {
    const testLine = currentLine ? `${currentLine} ${w}` : w;
    if (ctx.measureText(testLine).width > 540 && currentLine) {
      lines.push(currentLine);
      currentLine = w;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);

  const displayLines = lines.slice(0, 5);
  const startY = 460 - ((displayLines.length - 1) * 58) / 2;
  displayLines.forEach((line, i) => {
    ctx.fillText(line, 360, startY + i * 58);
  });

  // Bottom Athlete Signature
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`@${opts.athleteHandle}`, 360, 1060);

  ctx.fillStyle = opts.accent;
  ctx.font = 'bold 20px sans-serif';
  const degreeText =
    opts.stripes === 0 ? 'LISA' : `${opts.stripes}º GRAU`;
  ctx.fillText(
    `${opts.athleteName.toUpperCase()} · FAIXA ${opts.belt.toUpperCase()} (${degreeText})`,
    360,
    1100
  );

  return canvas.toDataURL('image/png');
}

export const StoriesBar: React.FC<StoriesBarProps> = ({
  compactFeed = false,
  stories,
  currentAthlete,
  onUpdateMatStatus,
  onPublishStory,
  onMarkStoryViewed,
  onToggleStoryLike,
  onVoteStoryPoll,
  onDeleteStory,
  onReplyToStory,
}) => {
  // Grouped stories by athlete (Instagram style: 1 ring per athlete, multiple slides inside)
  const storyGroups = React.useMemo(
    () => groupStoriesByAthlete(stories, currentAthlete.id),
    [stories, currentAthlete.id]
  );

  const myStoryGroupIndex = storyGroups.findIndex(
    (g) => g.athleteId === currentAthlete.id
  );
  const myStoryGroup =
    myStoryGroupIndex !== -1 ? storyGroups[myStoryGroupIndex] : null;

  // Active Viewer State: which athlete group and which slide index inside that group
  const [activeGroupIdx, setActiveGroupIdx] = useState<number | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);

  // Story Viewer Interactive Feedback
  const [storyReplyText, setStoryReplyText] = useState('');
  const [storyReactionNotice, setStoryReactionNotice] = useState<string | null>(null);
  const [floatingBursts, setFloatingBursts] = useState<
    { id: number; emoji: string; leftPercent: number }[]
  >([]);

  // Dedicated 9:16 Instagram Story Creator Modal State
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [creatorMode, setCreatorMode] = useState<'studio' | 'upload'>('studio');
  const [uploadedMediaUrl, setUploadedMediaUrl] = useState('');
  const [uploadedMediaType, setUploadedMediaType] = useState<'photo' | 'video'>('photo');
  const [selectedFilter, setSelectedFilter] = useState<PostFilterStyle>('normal');
  const [studioHeadline, setStudioHeadline] = useState(
    currentAthlete.statusNoTatame || 'Treino concluído com Glória e Brio!'
  );
  const [studioStickerTag, setStudioStickerTag] = useState('🥋 NO TATAME · 24H');
  const [selectedThemeId, setSelectedThemeId] = useState('emerald');
  const [storyCaption, setStoryCaption] = useState('');
  const [includePollSticker, setIncludePollSticker] = useState(true);
  const [pollQuestion, setPollQuestion] = useState('Vais treinar hoje no tatame?');
  const [pollOptionA, setPollOptionA] = useState('Sim, confirmado 🥋');
  const [pollOptionB, setPollOptionB] = useState('Já no aquecimento 🔥');
  const [creatorError, setCreatorError] = useState<string | null>(null);
  const [publishingStory,setPublishingStory]=useState(false);

  // Quick Status Dropdown State
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [customStatusInput, setCustomStatusInput] = useState('');

  const activeGroup =
    activeGroupIdx !== null ? storyGroups[activeGroupIdx] || null : null;
  const activeStory =
    activeGroup && activeGroup.slides[activeSlideIdx]
      ? activeGroup.slides[activeSlideIdx]
      : null;

  // Mark slide viewed whenever activeStory changes
  useEffect(() => {
    if (activeStory && !activeStory.viewed) {
      onMarkStoryViewed(activeStory.id);
    }
  }, [activeStory, onMarkStoryViewed]);

  const openAthleteStoryGroup = useCallback(
    (groupIndex: number, startSlideIndex?: number) => {
      const targetGroup = storyGroups[groupIndex];
      if (!targetGroup) return;
      const slideIdx =
        typeof startSlideIndex === 'number'
          ? startSlideIndex
          : targetGroup.firstUnviewedIndex;
      setActiveGroupIdx(groupIndex);
      setActiveSlideIdx(slideIdx);
      setProgressPercent(0);
      setIsPaused(false);
      setStoryReplyText('');
      setStoryReactionNotice(null);
    },
    [storyGroups]
  );

  const closeViewer = useCallback(() => {
    setActiveGroupIdx(null);
    setActiveSlideIdx(0);
    setProgressPercent(0);
    setIsPaused(false);
    setIsInputFocused(false);
  }, []);

  const handleNextSlideOrGroup = useCallback(() => {
    if (activeGroupIdx === null || !activeGroup) return;
    if (activeSlideIdx < activeGroup.slides.length - 1) {
      setActiveSlideIdx((prev) => prev + 1);
      setProgressPercent(0);
      setStoryReactionNotice(null);
    } else if (activeGroupIdx < storyGroups.length - 1) {
      const nextGroup = storyGroups[activeGroupIdx + 1];
      setActiveGroupIdx(activeGroupIdx + 1);
      setActiveSlideIdx(nextGroup ? nextGroup.firstUnviewedIndex : 0);
      setProgressPercent(0);
      setStoryReactionNotice(null);
    } else {
      closeViewer();
    }
  }, [activeGroupIdx, activeGroup, activeSlideIdx, storyGroups, closeViewer]);

  const handlePrevSlideOrGroup = useCallback(() => {
    if (activeGroupIdx === null || !activeGroup) return;
    if (activeSlideIdx > 0) {
      setActiveSlideIdx((prev) => prev - 1);
      setProgressPercent(0);
      setStoryReactionNotice(null);
    } else if (activeGroupIdx > 0) {
      const prevGroup = storyGroups[activeGroupIdx - 1];
      setActiveGroupIdx(activeGroupIdx - 1);
      setActiveSlideIdx(prevGroup ? prevGroup.slides.length - 1 : 0);
      setProgressPercent(0);
      setStoryReactionNotice(null);
    } else {
      setProgressPercent(0);
    }
  }, [activeGroupIdx, activeGroup, activeSlideIdx, storyGroups]);

  // 60fps Instagram Auto-Advance Progress Timer
  const effectivelyPaused = isPaused || isInputFocused;
  const nextSlideRef = useRef(handleNextSlideOrGroup);
  useEffect(() => {
    nextSlideRef.current = handleNextSlideOrGroup;
  }, [handleNextSlideOrGroup]);

  useEffect(() => {
    if (!activeStory || effectivelyPaused) return;
    const stepMs = 50;
    const increment = (stepMs / STORY_DURATION_MS) * 100;

    const timer = window.setInterval(() => {
      setProgressPercent((prev) => {
        if (prev + increment >= 100) {
          window.setTimeout(() => nextSlideRef.current(), 0);
          return 100;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [activeStory, effectivelyPaused]);

  // Keyboard Navigation (ArrowLeft, ArrowRight, Space, Escape)
  useEffect(() => {
    if (!activeStory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused) {
        if (e.key === 'Escape') closeViewer();
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextSlideOrGroup();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevSlideOrGroup();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeViewer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeStory,
    isInputFocused,
    handleNextSlideOrGroup,
    handlePrevSlideOrGroup,
    closeViewer,
  ]);

  const triggerEmojiBurst = (emoji: string) => {
    const id = Date.now() + Math.random();
    const leftPercent = 25 + Math.floor(Math.random() * 50);
    setFloatingBursts((prev) => [...prev, { id, emoji, leftPercent }]);
    window.setTimeout(() => {
      setFloatingBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1000);
  };

  // 1-Click Instant Story from Current Status
  const handleInstantStoryFromStatus = async (statusText: string) => {
    if(publishingStory)return;
    onUpdateMatStatus(statusText);
    const cardUrl = generateVerticalStoryCardDataUrl({
      athleteName: currentAthlete.name,
      athleteHandle: currentAthlete.handle,
      belt: currentAthlete.belt,
      stripes: currentAthlete.stripes,
      unit: currentAthlete.unit,
      headline: statusText,
      stickerTag: '🥋 STATUS NO TATAME · 24H',
      bgStart: '#07140D',
      bgEnd: '#165B36',
      accent: '#238852',
    });

    if (cardUrl) {
      setPublishingStory(true);
      try{await onPublishStory({
        athleteId: currentAthlete.id,
        athleteName: currentAthlete.name.split(' ')[0],
        athleteHandle: currentAthlete.handle,
        athleteAvatar: currentAthlete.avatar,
        athleteBelt: currentAthlete.belt,
        athleteStripes: currentAthlete.stripes,
        unit: currentAthlete.unit,
        mediaUrl: cardUrl,
        mediaType: 'photo',
        filterStyle: 'normal',
        caption: `${statusText} — @${currentAthlete.handle}`,
        matStatusTag: statusText,
        pollQuestion: 'Quem cola no treino de hoje?',
        pollOptionA: 'Bora pro tatame 🥋',
        pollOptionB: 'Já confirmado 🔥',
        pollVotesA: 1,
        pollVotesB: 0,
      });}catch(e){window.alert(e instanceof Error?e.message:'Não foi possível publicar o story.');}finally{setPublishingStory(false);}
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCreatorError(null);
    const isVideo = file.type.startsWith('video/');
    if(file.size>(isVideo?500*1024:10*1024*1024)){setCreatorError(isVideo?'Vídeos de story até 500 KB no plano gratuito.':'Fotos até 10 MB.');return;}
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedMediaUrl(reader.result);
        setUploadedMediaType(isVideo ? 'video' : 'photo');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCustomStorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(publishingStory)return;
    setCreatorError(null);

    const activeTheme =
      STORY_THEMES.find((t) => t.id === selectedThemeId) || STORY_THEMES[0];

    let finalMediaUrl = uploadedMediaUrl;
    let finalMediaType: 'photo' | 'video' = uploadedMediaType;

    if (creatorMode === 'studio') {
      finalMediaUrl = generateVerticalStoryCardDataUrl({
        athleteName: currentAthlete.name,
        athleteHandle: currentAthlete.handle,
        belt: currentAthlete.belt,
        stripes: currentAthlete.stripes,
        unit: currentAthlete.unit,
        headline: studioHeadline,
        stickerTag: studioStickerTag,
        bgStart: activeTheme.bgStart,
        bgEnd: activeTheme.bgEnd,
        accent: activeTheme.accent,
      });
      finalMediaType = 'photo';
    } else if (!finalMediaUrl) {
      setCreatorError(
        'Selecione uma foto ou vídeo real da sua galeria ou use o Story Studio 9:16.'
      );
      return;
    }

    setPublishingStory(true);
    try{await onPublishStory({
      athleteId: currentAthlete.id,
      athleteName: currentAthlete.name.split(' ')[0],
      athleteHandle: currentAthlete.handle,
      athleteAvatar: currentAthlete.avatar,
      athleteBelt: currentAthlete.belt,
      athleteStripes: currentAthlete.stripes,
      unit: currentAthlete.unit,
      mediaUrl: finalMediaUrl,
      mediaType: finalMediaType,
      filterStyle: selectedFilter,
      caption:
        storyCaption.trim() ||
        studioHeadline.trim() ||
        `${currentAthlete.statusNoTatame} · @${currentAthlete.handle}`,
      matStatusTag: studioStickerTag || currentAthlete.statusNoTatame,
      ...(includePollSticker && pollQuestion.trim()
        ? {
            pollQuestion: pollQuestion.trim(),
            pollOptionA: pollOptionA.trim() || 'Sim 🥋',
            pollOptionB: pollOptionB.trim() || 'Oss 🔥',
            pollVotesA: 0,
            pollVotesB: 0,
          }
        : {}),
    });

    setIsCreatorOpen(false);
    setUploadedMediaUrl('');
    setStoryCaption('');
    }catch(e){setCreatorError(e instanceof Error?e.message:'Não foi possível publicar o story.');}finally{setPublishingStory(false);}
  };

  return (
    <section
      aria-label="Stories 24h estilo Instagram e Status no Tatame"
      className={compactFeed ? "robur-stories border-b border-white/10 py-3 px-2" : "rounded-lg bg-[#141414] border border-white/15 p-4 space-y-4"}
    >
      {/* Top Row: Quick "Status no Tatame" Selector + 1-Click Publish to 24h Story */}
      {!compactFeed && <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#238852] shrink-0">
            Teu Status:
          </span>
          <span className="text-sm font-medium text-white truncate">
            {currentAthlete.statusNoTatame}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              handleInstantStoryFromStatus(currentAthlete.statusNoTatame)
            }
            className="robur-btn-glow min-h-[34px] inline-flex items-center gap-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] px-3 py-1.5 text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Lançar Status nos Stories 24h</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreatorOpen(true)}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-md bg-[#0B0B0B] hover:bg-white/10 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="h-3.5 w-3.5 text-[#238852]" />
            <span>Criar Story 9:16</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsStatusMenuOpen((prev) => !prev)}
              aria-expanded={isStatusMenuOpen}
              className="min-h-[34px] inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0B0B0B] hover:bg-[#238852]/20 border border-[#238852]/60 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Mudar Status</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#238852]" />
            </button>

            {isStatusMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-lg bg-[#141414] border border-white/25 shadow-2xl p-3 z-30 space-y-2">
                <p className="text-xs font-semibold text-neutral-300">
                  Escolha o seu momento no tatame:
                </p>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {MAT_STATUS_PRESETS.map((preset) => {
                    const isCurrent = currentAthlete.statusNoTatame === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onUpdateMatStatus(preset);
                          setIsStatusMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between text-left px-2.5 py-2 rounded text-xs transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#238852] text-white font-semibold'
                            : 'text-neutral-200 hover:bg-white/5'
                        }`}
                      >
                        <span className="truncate pr-2">{preset}</span>
                        {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customStatusInput.trim()) return;
                    onUpdateMatStatus(customStatusInput.trim());
                    setCustomStatusInput('');
                    setIsStatusMenuOpen(false);
                  }}
                  className="pt-2 border-t border-white/10 flex gap-1.5"
                >
                  <input
                    type="text"
                    value={customStatusInput}
                    onChange={(e) => setCustomStatusInput(e.target.value)}
                    placeholder="Outro status (ex: Rola das 20h)..."
                    aria-label="Personalizar status no tatame"
                    className="flex-1 rounded bg-[#0B0B0B] border border-white/15 px-2.5 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:border-[#238852] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded bg-[#238852] hover:bg-[#165B36] px-2.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Salvar
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>}

      {/* Horizontal Instagram Stories Tray (Grouped by Athlete!) */}
      <div className="robur-story-tray flex items-start gap-4 overflow-x-auto no-scrollbar pb-2 pt-2">
        {/* "Teu Story" Ring: Opens Viewer if user has stories, with '+' badge to add more */}
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (myStoryGroup && myStoryGroupIndex !== -1) {
                  openAthleteStoryGroup(myStoryGroupIndex, 0);
                } else {
                  setIsCreatorOpen(true);
                }
              }}
              aria-label={
                myStoryGroup
                  ? `Ver Teu Story (${myStoryGroup.slides.length})`
                  : 'Criar Teu Story'
              }
              className={`p-[2.5px] rounded-full transition-transform hover:scale-105 cursor-pointer focus:outline-none ${
                myStoryGroup
                  ? myStoryGroup.hasUnviewed
                    ? 'robur-avatar-online-glow bg-gradient-to-tr from-[#165B36] via-[#238852] to-emerald-300'
                    : 'border-2 border-[#238852]/70 bg-[#0B0B0B]'
                  : 'border border-dashed border-white/30 bg-[#0B0B0B]'
              }`}
            >
              <div className="p-[2px] rounded-full bg-[#141414]">
                <AthleteAvatar
                  src={currentAthlete.avatar}
                  name={currentAthlete.name}
                  size="lg"
                  isOnline={false}
                  showEmeraldRing={false}
                />
              </div>
            </button>

            {/*Slide count badge on top-right if user has stories */}
            {myStoryGroup && (
              <span className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-[#0B0B0B] border border-[#238852] text-[10px] font-bold text-emerald-400 tabular-nums pointer-events-none">
                {myStoryGroup.slides.length}
              </span>
            )}

            {/* '+' Add New Story Button Badge on bottom-right */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCreatorOpen(true);
              }}
              title="Adicionar novo Story 24h"
              aria-label="Adicionar novo Story 24h"
              className="robur-btn-glow absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#238852] hover:bg-[#165B36] text-white border-2 border-[#141414] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (myStoryGroup && myStoryGroupIndex !== -1) {
                openAthleteStoryGroup(myStoryGroupIndex, 0);
              } else {
                setIsCreatorOpen(true);
              }
            }}
            className="text-xs font-semibold text-white hover:text-[#238852] max-w-[82px] truncate cursor-pointer"
          >
            Seu story
          </button>
        </div>

        {/* Other Registered Athletes' Grouped Story Rings */}
        {storyGroups.map((group, gIdx) => {
          if (group.athleteId === currentAthlete.id) return null;

          return (
            <button
              key={group.athleteId}
              type="button"
              onClick={() => openAthleteStoryGroup(gIdx)}
              className="group flex flex-col items-center gap-1.5 shrink-0 cursor-pointer focus:outline-none"
            >
              <div className="relative">
                <div
                  className={`p-[2.5px] rounded-full transition-all group-hover:scale-105 ${
                    group.hasUnviewed
                      ? 'robur-avatar-online-glow bg-gradient-to-tr from-[#165B36] via-[#238852] to-emerald-300'
                      : 'border border-white/25 bg-[#0B0B0B]'
                  }`}
                >
                  <div className="p-[2px] rounded-full bg-[#141414]">
                    <AthleteAvatar
                      src={group.athleteAvatar}
                      name={group.athleteName}
                      size="lg"
                      isOnline={true}
                      showEmeraldRing={false}
                    />
                  </div>
                </div>

                {group.slides.length > 1 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-[#0B0B0B] border border-[#238852] text-[10px] font-bold text-white tabular-nums">
                    {group.slides.length}
                  </span>
                )}
              </div>

              <span className="text-xs font-medium text-neutral-200 max-w-[82px] truncate">
                @{group.athleteHandle}
              </span>
            </button>
          );
        })}

        {!compactFeed && storyGroups.length === 0 && (
          <div className="flex items-center gap-3 pl-2 text-xs text-neutral-400">
            <span>
              Toque em <strong className="text-white">&ldquo;Teu Story +&rdquo;</strong>{' '}
              ou{' '}
              <strong className="text-[#238852]">
                &ldquo;Criar Story 9:16&rdquo;
              </strong>{' '}
              para publicar fotos, vídeos ou enquetes de treino com barra de progresso automática!
            </span>
          </div>
        )}
      </div>

      {/* DEDICATED INSTAGRAM 9:16 STORY CREATOR MODAL */}
      {isCreatorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Criar Story 24h estilo Instagram"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-xl bg-[#141414] border border-white/30 p-1 shadow-2xl my-auto">
            <div className="rounded-lg border border-white/10 bg-[#141414] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h2 className="text-base font-bold text-white">
                    Criar Story 24h · @{currentAthlete.handle}
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Formato vertical 9:16 do Instagram com progresso automático e sticker interativo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreatorOpen(false)}
                  aria-label="Fechar criador de Story"
                  className="h-9 w-9 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mode Switcher: Story Studio 9:16 vs Foto/Vídeo Real da Galeria */}
              <div className="grid grid-cols-2 gap-2 bg-[#0B0B0B] p-1 rounded-lg border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setCreatorMode('studio');
                    setCreatorError(null);
                  }}
                  className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    creatorMode === 'studio'
                      ? 'robur-btn-glow bg-[#238852] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  <span>Story Studio 9:16 (Texto)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCreatorMode('upload');
                    setCreatorError(null);
                  }}
                  className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    creatorMode === 'upload'
                      ? 'robur-btn-glow bg-[#238852] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Foto / Vídeo Real da Galeria</span>
                </button>
              </div>

              {creatorError && (
                <div
                  role="alert"
                  className="rounded-md bg-rose-950/60 border border-rose-500/40 px-3 py-2 text-xs text-rose-200"
                >
                  {creatorError}
                </div>
              )}

              <form onSubmit={handleCreateCustomStorySubmit} className="space-y-4">
                {creatorMode === 'studio' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="story-headline-input"
                          className="block text-xs font-semibold text-neutral-300 mb-1"
                        >
                          Frase Principal no Story 9:16 *
                        </label>
                        <input
                          id="story-headline-input"
                          type="text"
                          value={studioHeadline}
                          onChange={(e) => setStudioHeadline(e.target.value)}
                          placeholder="Ex: Rola das 19h concluído com pressão!"
                          className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="story-sticker-tag"
                          className="block text-xs font-semibold text-neutral-300 mb-1"
                        >
                          Sticker de Topo
                        </label>
                        <input
                          id="story-sticker-tag"
                          type="text"
                          value={studioStickerTag}
                          onChange={(e) => setStudioStickerTag(e.target.value)}
                          placeholder="Ex: 🥋 NO TATAME · 24H"
                          className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Theme Selector */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-neutral-400">Cor de Fundo:</span>
                      {STORY_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setSelectedThemeId(theme.id)}
                          className={`px-3 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                            selectedThemeId === theme.id
                              ? 'bg-[#238852] text-white'
                              : 'bg-[#0B0B0B] text-neutral-300 border border-white/15'
                          }`}
                        >
                          {theme.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#238852]/60 bg-[#0B0B0B] p-4 text-center hover:border-[#238852] transition-colors cursor-pointer">
                      <Camera className="h-6 w-6 text-[#238852]" />
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white">
                          Carregar Foto ou Vídeo Real do Dispositivo
                        </p>
                        <p className="text-[11px] text-neutral-400">
                          Apenas mídia real da tua galeria (sem fotos aleatórias).
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileUpload}
                        className="sr-only"
                      />
                    </label>

                    {uploadedMediaUrl && (
                      <div className="space-y-2">
                        <div className="relative mx-auto w-40 aspect-[9/16] rounded-lg overflow-hidden border border-white/20 bg-black">
                          {uploadedMediaType === 'video' ? (
                            <video
                              src={uploadedMediaUrl}
                              muted
                              loop
                              autoPlay
                              playsInline
                              className={`h-full w-full object-cover ${getFilterCssClass(
                                selectedFilter
                              )}`}
                            />
                          ) : (
                            <img
                              src={uploadedMediaUrl}
                              alt="Pré-visualização do Story"
                              className={`h-full w-full object-cover ${getFilterCssClass(
                                selectedFilter
                              )}`}
                            />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {INSTAGRAM_FILTERS.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSelectedFilter(f.id)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                                selectedFilter === f.id
                                  ? 'bg-[#238852] text-white'
                                  : 'bg-[#0B0B0B] text-neutral-300 border border-white/10'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Interactive Instagram Poll Sticker Option */}
                <div className="rounded-lg bg-[#0B0B0B] border border-white/15 p-3.5 space-y-2.5">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#238852]" />
                      <span>Adicionar Sticker de Enquete Interativa (Estilo Instagram)</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={includePollSticker}
                      onChange={(e) => setIncludePollSticker(e.target.checked)}
                      className="h-4 w-4 accent-[#238852]"
                    />
                  </label>

                  {includePollSticker && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="Pergunta da enquete (ex: Vais treinar hoje às 19h?)"
                        className="w-full rounded bg-[#141414] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={pollOptionA}
                          onChange={(e) => setPollOptionA(e.target.value)}
                          placeholder="Opção 1 (ex: Sim 🥋)"
                          className="w-full rounded bg-[#141414] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={pollOptionB}
                          onChange={(e) => setPollOptionB(e.target.value)}
                          placeholder="Opção 2 (ex: Com certeza 🔥)"
                          className="w-full rounded bg-[#141414] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsCreatorOpen(false)}
                    className="min-h-[38px] px-4 py-2 rounded-md border border-white/15 bg-[#0B0B0B] text-xs font-semibold text-neutral-300 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="robur-btn-glow min-h-[38px] inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{publishingStory?'Salvando no Firebase…':'Publicar no Teu Story 24h'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN 9:16 INSTAGRAM STORY VIEWER MODAL */}
      {activeGroup && activeStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Story de @${activeGroup.athleteHandle}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-2 sm:p-4 select-none"
        >
          {/* Desktop Previous Athlete / Slide Floating Arrow */}
          <button
            type="button"
            onClick={handlePrevSlideOrGroup}
            aria-label="Story anterior"
            className="hidden sm:flex mr-4 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          {/* 9:16 Vertical Instagram Story Container */}
          <div className="relative w-full max-w-[400px] h-[88vh] max-h-[760px] rounded-2xl bg-[#0B0B0B] border border-white/25 overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.95)] flex flex-col justify-between">
            {/* Top Gradient Overlay + Multi-Segment Animated Progress Bars + Author Header */}
            <div className="relative z-20 bg-gradient-to-b from-black/85 via-black/45 to-transparent p-3 space-y-2.5">
              {/* Segmented Progress Bars for All Slides of Active Athlete */}
              <div
                className="flex gap-1.5"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progressPercent)}
              >
                {activeGroup.slides.map((slide, sIdx) => {
                  const fillWidth =
                    sIdx < activeSlideIdx
                      ? 100
                      : sIdx === activeSlideIdx
                      ? progressPercent
                      : 0;

                  return (
                    <div
                      key={slide.id}
                      className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden"
                    >
                      <div
                        className="h-full bg-white transition-[width] duration-75 ease-linear"
                        style={{ width: `${fillWidth}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Instagram Story Top Bar: Avatar, @handle, Belt, Timestamp, Pause/Play, Delete, Close */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AthleteAvatar
                    src={activeGroup.athleteAvatar}
                    name={activeGroup.athleteName}
                    size="sm"
                    isOnline={true}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-sm font-bold text-white truncate">
                        @{activeGroup.athleteHandle}
                      </p>
                      <BjjBeltVisual
                        belt={activeGroup.athleteBelt}
                        stripes={activeGroup.athleteStripes}
                        size="xs"
                        showTextLabel={false}
                      />
                      <span className="text-[11px] text-neutral-300 shrink-0">
                        · {activeStory.timestamp}
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-400 font-semibold truncate">
                      {activeStory.unit} · Slide {activeSlideIdx + 1} de{' '}
                      {activeGroup.slides.length}
                      {effectivelyPaused ? ' · PAUSADO' : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {/* Pause / Play Timer Button */}
                  <button
                    type="button"
                    onClick={() => setIsPaused((prev) => !prev)}
                    aria-label={effectivelyPaused ? 'Retomar Story' : 'Pausar Story'}
                    className="h-8 w-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    {effectivelyPaused ? (
                      <Play className="h-4 w-4 fill-white" />
                    ) : (
                      <Pause className="h-4 w-4 fill-white" />
                    )}
                  </button>

                  {/* If author is viewing their own story: Add New Slide + Delete Current Slide */}
                  {activeStory.athleteId === currentAthlete.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          closeViewer();
                          setIsCreatorOpen(true);
                        }}
                        title="Adicionar novo slide ao Teu Story"
                        aria-label="Adicionar novo slide ao Teu Story"
                        className="h-8 w-8 rounded-full flex items-center justify-center text-emerald-400 hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetId = activeStory.id;
                          if (activeGroup.slides.length <= 1) {
                            closeViewer();
                          } else if (activeSlideIdx >= activeGroup.slides.length - 1) {
                            setActiveSlideIdx(Math.max(0, activeSlideIdx - 1));
                          }
                          onDeleteStory(targetId);
                        }}
                        title="Eliminar este Story"
                        aria-label="Eliminar este Story"
                        className="h-8 w-8 rounded-full flex items-center justify-center text-neutral-300 hover:text-rose-400 hover:bg-white/15 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}

                  {/* Close Story Viewer */}
                  <button
                    type="button"
                    onClick={closeViewer}
                    aria-label="Fechar Story"
                    className="h-8 w-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 9:16 Story Media Canvas + Left/Right Tap Navigation Zones + Press-and-Hold to Pause */}
            <div
              onPointerDown={() => setIsPaused(true)}
              onPointerUp={() => setIsPaused(false)}
              onPointerLeave={() => setIsPaused(false)}
              className="absolute inset-0 z-10 bg-[#0B0B0B]"
            >
              {activeStory.mediaType === 'video' ? (
                <video
                  src={activeStory.mediaUrl}
                  autoPlay
                  loop
                  playsInline
                  className={`absolute inset-0 h-full w-full object-cover ${getFilterCssClass(
                    activeStory.filterStyle
                  )}`}
                />
              ) : (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption}
                  className={`absolute inset-0 h-full w-full object-cover ${getFilterCssClass(
                    activeStory.filterStyle
                  )}`}
                />
              )}

              {/* Subtle Vignette for readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40 pointer-events-none" />

              {/* Left 35% Tap Zone -> Previous Slide/Athlete */}
              <button
                type="button"
                aria-label="Voltar slide do Story"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrevSlideOrGroup();
                }}
                className="absolute inset-y-16 left-0 w-[35%] z-10 cursor-pointer focus:outline-none"
              />

              {/* Right 65% Tap Zone -> Next Slide/Athlete */}
              <button
                type="button"
                aria-label="Avançar slide do Story"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNextSlideOrGroup();
                }}
                className="absolute inset-y-16 right-0 w-[65%] z-10 cursor-pointer focus:outline-none"
              />

              {/* Floating Emoji Reaction Bursts */}
              {floatingBursts.map((b) => (
                <span
                  key={b.id}
                  style={{ left: `${b.leftPercent}%` }}
                  className="pointer-events-none absolute bottom-32 z-30 text-4xl animate-bounce drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]"
                >
                  {b.emoji}
                </span>
              ))}

              {/* Interactive Poll Sticker Overlay (Centered inside 9:16 frame above tap zones!) */}
              {activeStory.pollQuestion && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-1/2 -translate-x-1/2 bottom-44 z-20 w-[86%] max-w-[320px] rounded-xl bg-[#141414]/95 border-2 border-[#238852] p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.85)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                      Enquete no Tatame · 24h
                    </span>
                    <span className="text-[10px] text-neutral-400 tabular-nums">
                      {(activeStory.pollVotesA || 0) + (activeStory.pollVotesB || 0)} votos
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white leading-snug">
                    {activeStory.pollQuestion}
                  </p>
                  {(() => {
                    const votesA = activeStory.pollVotesA || 0;
                    const votesB = activeStory.pollVotesB || 0;
                    const total = votesA + votesB;
                    const pctA = total > 0 ? Math.round((votesA / total) * 100) : 50;
                    const pctB = total > 0 ? 100 - pctA : 50;

                    return (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onVoteStoryPoll(activeStory.id, 'A');
                            triggerEmojiBurst('🥋');
                          }}
                          className={`relative overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-all cursor-pointer ${
                            activeStory.userVote === 'A'
                              ? 'border-[#238852] bg-[#238852]/30 text-white'
                              : 'border-white/20 bg-[#0B0B0B] text-neutral-200 hover:border-white/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">
                              {activeStory.pollOptionA || 'Sim 🥋'}
                            </span>
                            {activeStory.userVote && (
                              <span className="text-[10px] text-emerald-300 tabular-nums">
                                {pctA}%
                              </span>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onVoteStoryPoll(activeStory.id, 'B');
                            triggerEmojiBurst('🔥');
                          }}
                          className={`relative overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-all cursor-pointer ${
                            activeStory.userVote === 'B'
                              ? 'border-[#238852] bg-[#238852]/30 text-white'
                              : 'border-white/20 bg-[#0B0B0B] text-neutral-200 hover:border-white/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">
                              {activeStory.pollOptionB || 'Oss 🔥'}
                            </span>
                            {activeStory.userVote && (
                              <span className="text-[10px] text-emerald-300 tabular-nums">
                                {pctB}%
                              </span>
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Bottom Caption, Quick Emoji Reactions, Heart Like & Direct Reply Bar */}
            <div className="relative z-20 bg-gradient-to-t from-black via-black/90 to-transparent p-3.5 pt-8 space-y-2.5">
              {/* Caption & Mat Status Pill */}
              <div className="space-y-1">
                {activeStory.matStatusTag && (
                  <span className="inline-block rounded bg-[#238852]/25 border border-[#238852]/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {activeStory.matStatusTag}
                  </span>
                )}
                <p className="text-xs sm:text-sm text-white font-medium leading-snug line-clamp-2">
                  {activeStory.caption}
                </p>
              </div>

              {storyReactionNotice && (
                <p className="text-xs font-semibold text-emerald-400 text-center">
                  {storyReactionNotice}
                </p>
              )}

              {/* Quick Instagram Emoji Reaction Bar */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1">
                  {QUICK_STORY_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        triggerEmojiBurst(emoji);
                        onReplyToStory(activeStory, `Reagiu ao teu Story com ${emoji}`);
                        setStoryReactionNotice(`Enviaste ${emoji} para @${activeStory.athleteHandle}`);
                      }}
                      className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-sm transition-transform active:scale-125 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Story Viewers & Likes Summary Badge */}
                <div className="flex items-center gap-2 text-[11px] text-neutral-300">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#238852]" />
                    <span className="tabular-nums">
                      {(activeStory.viewedByHandles?.length || 0) + 1}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                    <span className="tabular-nums">
                      {activeStory.likesCount || 0}
                    </span>
                  </span>
                </div>
              </div>

              {/* Instagram Direct Message Input + Heart Like Button */}
              <div className="flex items-center gap-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!storyReplyText.trim()) return;
                    onReplyToStory(activeStory, storyReplyText.trim());
                    triggerEmojiBurst('🥋');
                    setStoryReactionNotice(
                      `Mensagem enviada no Direct de @${activeStory.athleteHandle}!`
                    );
                    setStoryReplyText('');
                  }}
                  className="flex-1 flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={storyReplyText}
                    onFocus={() => setIsInputFocused(true)}
                    onBlur={() => setIsInputFocused(false)}
                    onChange={(e) => setStoryReplyText(e.target.value)}
                    placeholder={`Enviar mensagem para @${activeStory.athleteHandle}...`}
                    className="flex-1 rounded-full bg-white/10 border border-white/25 px-3.5 py-2 text-xs text-white placeholder:text-neutral-400 focus:border-[#238852] focus:bg-black/80 focus:outline-none"
                  />
                  {storyReplyText.trim() && (
                    <button
                      type="submit"
                      aria-label="Enviar resposta ao Story"
                      className="h-8 px-3 rounded-full bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Send className="h-3 w-3" />
                      <span>Enviar</span>
                    </button>
                  )}
                </form>

                {/* Instagram Story Heart Like Button */}
                <button
                  type="button"
                  onClick={() => {
                    onToggleStoryLike(activeStory.id);
                    if (!activeStory.isLiked) {
                      triggerEmojiBurst('❤️');
                    }
                  }}
                  aria-label="Curtir Story"
                  className={`h-9 w-9 rounded-full border flex items-center justify-center transition-transform active:scale-125 cursor-pointer shrink-0 ${
                    activeStory.isLiked
                      ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                      : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                  }`}
                >
                  <Heart
                    className={`h-4.5 w-4.5 ${
                      activeStory.isLiked ? 'fill-rose-500 text-rose-500' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Desktop Next Athlete / Slide Floating Arrow */}
          <button
            type="button"
            onClick={handleNextSlideOrGroup}
            aria-label="Próximo story"
            className="hidden sm:flex ml-4 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 items-center justify-center text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </section>
  );
};
