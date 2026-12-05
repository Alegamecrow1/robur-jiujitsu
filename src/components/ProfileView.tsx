import React, { useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  FeedPost,
  PostReactions,
} from '../types/robur';
import {
  ADULT_BELTS,
  beltsForBirthDate,
  getAcademyClock,
  computeVisibleAthleteRole,
  getAthleteTurmaCategory,
  getOfficialIbjjfGraduationFacts,
  getVisibleAthleteRole,
  isAthleteAdmin,
  isJuvenileBeltColor,
  JUVENILE_BELTS,
} from '../utils/socialLogic';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { FeedPostCard, getFilterCssClass } from './FeedPostCard';
import {getYouTubeVideoId} from '../utils/youtubeVideo';
import {parseDriveVideoLink} from '../utils/driveVideo';
import {
  Award,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  Grid,
  Heart,
  List,
  LogOut,
  MapPin,
  MessageCircle,
  PlusSquare,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

interface ProfileViewProps {
  athlete: AthleteProfile;
  allPosts: FeedPost[];
  trainingHistory?: React.ReactNode;
  graduationHistory?: React.ReactNode;
  onUpdateProfile: (updated: AthleteProfile) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onReactToPost?: (postId: string, emoji: keyof PostReactions) => void;
  onDeletePost?: (postId: string) => void;
  onSwitchAccount: () => void;
  onOpenCreatePost?: () => void;
  onInspectAthlete?: (athleteId: string) => void;
}

const STRIPE_DEGREES: BeltStripes[] = [0, 1, 2, 3, 4];

export const ProfileView: React.FC<ProfileViewProps> = ({
  athlete,
  allPosts,
  trainingHistory,
  graduationHistory,
  onUpdateProfile,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onReactToPost,
  onDeletePost,
  onSwitchAccount,
  onOpenCreatePost,
  onInspectAthlete,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'my-posts' | 'saved'>('my-posts');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'feed'>('feed');
  const [isEditing, setIsEditing] = useState(false);

  // Interactive IBJJF Belt Analyzer State
  const [analyzedBelt, setAnalyzedBelt] = useState<BeltColor>(athlete.belt);
  const [analyzedStripes, setAnalyzedStripes] = useState<BeltStripes>(athlete.stripes);

  // Edit Form State (Sede/unit is permanently locked once chosen at registration)
  const [editName, setEditName] = useState(athlete.name);
  const [editBio, setEditBio] = useState(athlete.bio);
  const [editBelt, setEditBelt] = useState<BeltColor>(athlete.belt);
  const [editStripes, setEditStripes] = useState<BeltStripes>(athlete.stripes);

  const athletePosts = allPosts.filter(
    (p) => p.athleteId === athlete.id
  );
  const savedPosts = allPosts.filter((p) => p.isSaved);
  const displayedPosts = activeSubTab === 'my-posts' ? athletePosts : savedPosts;
  const currentTurmaCategory = getAthleteTurmaCategory(athlete);
  const eligibleBelts = beltsForBirthDate(athlete.birthDate || '', getAcademyClock(athlete.unit));

  const currentBeltFacts = getOfficialIbjjfGraduationFacts(
    athlete.belt,
    athlete.stripes
  );
  const analyzedBeltFacts = getOfficialIbjjfGraduationFacts(
    analyzedBelt,
    analyzedStripes
  );

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({
          ...athlete,
          avatar: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    onUpdateProfile({
      ...athlete,
      avatar: '',
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (editBelt !== athlete.belt && !eligibleBelts.includes(editBelt)) return;
    const updatedRole = computeVisibleAthleteRole(
      editBelt,
      isAthleteAdmin(athlete)
    );
    const updatedTurma = getAthleteTurmaCategory(athlete);

    onUpdateProfile({
      ...athlete,
      name: editName.trim() || athlete.name,
      bio: editBio.trim() || athlete.bio,
      // Sede (unit) is permanently locked to the Sede chosen when creating the account
      unit: athlete.unit,
      belt: editBelt,
      stripes: editStripes,
      role: updatedRole,
      turmaCategory: updatedTurma,
      ageCategory: athlete.ageCategory,
    });
    setAnalyzedBelt(editBelt);
    setAnalyzedStripes(editStripes);
    setIsEditing(false);
  };

  const handleApplyAnalyzedBeltToProfile = () => {
    if (!eligibleBelts.includes(analyzedBelt)) return;
    const updatedRole = computeVisibleAthleteRole(
      analyzedBelt,
      isAthleteAdmin(athlete)
    );
    const updatedTurma = getAthleteTurmaCategory(athlete);

    onUpdateProfile({
      ...athlete,
      belt: analyzedBelt,
      stripes: analyzedStripes,
      role: updatedRole,
      turmaCategory: updatedTurma,
      ageCategory: athlete.ageCategory,
    });
  };

  return (
    <div className="space-y-6">
      {/* Main Instagram-Style Athlete Profile Card with Double Frame inspired by the Robur Shield */}
      <div className="rounded-lg bg-[#141414] border border-white/25 p-1 shadow-xl">
        <div className="rounded-md border border-white/10 bg-[#141414] p-5 sm:p-6 space-y-6">
          {/* Top Row: Avatar (Real Photo or Clean Monogram Silhouette), Instagram Metrics, Identity, and Actions */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <div className="robur-avatar-online-glow relative p-1 rounded-full border-2 border-[#238852] bg-[#0B0B0B]">
                  <AthleteAvatar
                    src={athlete.avatar}
                    name={athlete.name}
                    handle={athlete.handle}
                    sizeClass="h-20 w-20 sm:h-24 sm:w-24"
                  />
                  <span
                    title="Online no tatame"
                    className="robur-dot-online-glow absolute bottom-1 right-1 h-4 w-4 rounded-full ring-2 ring-[#141414]"
                  />
                </div>

                {/* Upload or Remove Real Profile Photo Controls */}
                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0B0B0B] hover:bg-white/10 border border-white/15 text-[10px] font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer">
                    <Camera className="h-3 w-3 text-[#238852]" />
                    <span>{athlete.avatar ? 'Trocar Foto' : 'Carregar Foto Real'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                  </label>

                  {athlete.avatar && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      title="Remover foto de perfil"
                      className="p-1 rounded bg-[#0B0B0B] hover:bg-rose-500/20 border border-white/15 text-neutral-400 hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-lg sm:text-xl font-bold text-white">
                      @{athlete.handle}
                    </h1>
                    <span className="rounded bg-[#238852]/20 border border-[#238852]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                      {getVisibleAthleteRole(athlete)}
                    </span>
                    <span
                      data-testid="profile-turma-badge"
                      className="rounded bg-amber-950/80 border border-amber-500/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300"
                    >
                      {currentTurmaCategory}
                    </span>
                    {!athlete.avatar && (
                      <span className="rounded bg-white/5 border border-white/10 px-2 py-0.5 text-[10px] text-neutral-400">
                        Sem foto carregada
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-neutral-200 mt-0.5">
                    {athlete.name}
                  </p>
                </div>

                {/* Authentic Instagram 3-Stat Counter Row */}
                <div className="flex items-center gap-5 text-xs sm:text-sm">
                  <div>
                    <strong className="font-bold text-white tabular-nums">
                      {athletePosts.length}
                    </strong>{' '}
                    <span className="text-neutral-400">publicações</span>
                  </div>
                  <div>
                    <strong className="font-bold text-white tabular-nums">
                      {athlete.stats.followersCount}
                    </strong>{' '}
                    <span className="text-neutral-400">seguidores</span>
                  </div>
                  <div>
                    <strong className="font-bold text-white tabular-nums">
                      {athlete.stats.followingCount}
                    </strong>{' '}
                    <span className="text-neutral-400">a seguir</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-300">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-[#238852]">
                    <MapPin className="h-3.5 w-3.5 text-[#238852] shrink-0" />
                    <span>{athlete.unit} (Sede Fixa)</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-neutral-200">{athlete.statusNoTatame}</span>
                </div>

                <p className="text-xs sm:text-sm text-neutral-300 max-w-xl leading-relaxed">
                  {athlete.bio}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditName(athlete.name);
                  setEditBio(athlete.bio);
                  setEditBelt(athlete.belt);
                  setEditStripes(athlete.stripes);
                  setIsEditing((prev) => !prev);
                }}
                className="robur-btn-glow min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] px-4 py-2 text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{isEditing ? 'Fechar Edição' : 'Editar Perfil & Faixa'}</span>
              </button>

              <button
                type="button"
                onClick={onSwitchAccount}
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#0B0B0B] hover:border-white/30 px-4 py-2 text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 text-[#238852]" />
                <span>+ Cadastrar / Trocar Conta Real</span>
              </button>
            </div>
          </div>

          {/* Edit Profile Collapsible Panel (Supports Juvenile & Colored/Adult Belts — Sede is permanently locked) */}
          {isEditing && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-md bg-[#0B0B0B] border border-[#238852] p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Atualizar Perfil &amp; Faixa (Juvenil ou Adulto)
                </h3>
                <span className="text-[11px] text-[#238852] font-semibold">
                  Sede definida no cadastro (Não pode ser alterada)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-athlete-name"
                    className="block text-xs font-medium text-neutral-300 mb-1"
                  >
                    Nome do Atleta
                  </label>
                  <input
                    id="edit-athlete-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-300 mb-1">
                    Sede Oficial Robur (Fixa — Definida no Cadastro)
                  </span>
                  <div className="w-full rounded bg-[#141414]/60 border border-white/10 px-3 py-2 text-xs font-semibold text-neutral-400 flex items-center justify-between">
                    <span>
                      {athlete.unit === 'Robur Portugal'
                        ? 'Robur Jiu Jitsu Portugal'
                        : 'Robur Jiu Jitsu Brasil Salvador'}
                    </span>
                    <span className="text-[10px] text-[#238852] uppercase font-bold">
                      Sede Fixa
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-athlete-belt"
                    className="block text-xs font-medium text-neutral-300 mb-1"
                  >
                    Faixa Oficial IBJJF (Infanto-Juvenil ou Adulto)
                  </label>
                  <select
                    id="edit-athlete-belt"
                    disabled={!!athlete.masterUnit&&!athlete.isPrimaryAdmin}
                    value={editBelt}
                    onChange={(e) => setEditBelt(e.target.value as BeltColor)}
                    className="w-full rounded bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  >
                    <optgroup label="Faixas Infanto-Juvenis (4 a 15 anos — IBJJF)">
                      {JUVENILE_BELTS.filter(b => eligibleBelts.includes(b) || b === athlete.belt).map((b) => (
                        <option key={b} value={b}>
                          Faixa {b} (Juvenil)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Faixas Juvenil (16-17) & Adulto (16+ anos — IBJJF)">
                      {ADULT_BELTS.filter(b => eligibleBelts.includes(b) || b === athlete.belt).map((b) => (
                        <option key={b} value={b}>
                          Faixa {b}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-athlete-stripes"
                    className="block text-xs font-medium text-neutral-300 mb-1"
                  >
                    Graus na Ponta Preta/Vermelha (0 a 4)
                  </label>
                  <select
                    id="edit-athlete-stripes"
                    disabled={!!athlete.masterUnit&&!athlete.isPrimaryAdmin}
                    value={editStripes}
                    onChange={(e) =>
                      setEditStripes(Number(e.target.value) as BeltStripes)
                    }
                    className="w-full rounded bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  >
                    {STRIPE_DEGREES.map((s) => (
                      <option key={s} value={s}>
                        {s === 0 ? '0 (Lisa)' : `${s}º Grau`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-athlete-bio"
                  className="block text-xs font-medium text-neutral-300 mb-1"
                >
                  Bio do Perfil
                </label>
                <textarea
                  id="edit-athlete-bio"
                  rows={2}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full rounded bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded border border-white/15 text-xs text-neutral-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-1.5 rounded bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Guardar Alterações</span>
                </button>
              </div>
            </form>
          )}

          {trainingHistory}
      {graduationHistory}

          {/* Current Athlete's Official Belt & True IBJJF Regulatory Facts */}
          <div className="rounded-md bg-[#0B0B0B] border border-white/15 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#238852]" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  Faixa Atual do Perfil &amp; Regulamento Oficial IBJJF / CBJJ
                </span>
              </div>
              <span className="text-xs text-neutral-400">
                Próximo Marco Oficial:{' '}
                <strong className="text-white">
                  {currentBeltFacts.nextMilestoneLabel}
                </strong>
              </span>
            </div>

            <BjjBeltVisual
              belt={athlete.belt}
              stripes={athlete.stripes}
              size="lg"
              showTextLabel={true}
            />

            {/* True Official IBJJF / CBJJ Facts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="rounded bg-[#141414] border border-white/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                  Idade Mínima Oficial (IBJJF)
                </p>
                <p className="text-xs font-bold text-white mt-1">
                  {currentBeltFacts.minimumAgeFact}
                </p>
              </div>
              <div className="rounded bg-[#141414] border border-white/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                  Tempo Mínimo de Permanência
                </p>
                <p className="text-xs font-bold text-white mt-1">
                  {currentBeltFacts.minimumTimeFact}
                </p>
              </div>
              <div className="rounded bg-[#141414] border border-white/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                  Estrutura Oficial de Graus
                </p>
                <p className="text-xs font-bold text-white mt-1">
                  {currentBeltFacts.degreesStructureFact}
                </p>
              </div>
            </div>

            <div className="rounded bg-[#141414] border border-[#238852]/30 p-3 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#238852] shrink-0 mt-0.5" />
              <div className="text-xs text-neutral-300 leading-relaxed">
                <span className="font-bold text-white">
                  {currentBeltFacts.systemCategory}:{' '}
                </span>
                {currentBeltFacts.ibjjfRuleDetail}
              </div>
            </div>
          </div>

          {/* INTERACTIVE ANALYZER: FAIXAS JUVENIS & FAIXAS COLORIDAS (FATOS VERDADEIROS IBJJF) */}
          <div
            data-testid="ibjjf-belt-analyzer"
            className="rounded-md bg-[#0B0B0B] border border-[#238852]/60 p-4 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#238852]" />
                <div>
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white">
                    Analisador Oficial de Faixas IBJJF — Juvenis &amp; Faixas Coloridas
                  </h2>
                  <p className="text-[11px] text-neutral-400">
                    Selecione qualquer faixa Juvenil (Cinza, Amarela, Laranja, Verde) ou Adulto (Branca a Preta) para analisar tempos mínimos e regras verdadeiras da IBJJF ou aplicar ao perfil.
                  </p>
                </div>
              </div>

              {eligibleBelts.includes(analyzedBelt) && (analyzedBelt !== athlete.belt ||
                analyzedStripes !== athlete.stripes) && (
                <button
                  type="button"
                  onClick={handleApplyAnalyzedBeltToProfile}
                  className="robur-btn-glow px-3 py-1.5 rounded bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer shrink-0"
                >
                  Usar Faixa {analyzedBelt} ({analyzedStripes}º Grau) no Meu Perfil
                </button>
              )}
            </div>

            {/* Juvenile Belts Row */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 mr-1">
                  Faixas Juvenis (4–15 anos):
                </span>
                {JUVENILE_BELTS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setAnalyzedBelt(b)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                      analyzedBelt === b
                        ? 'bg-[#238852] text-white ring-1 ring-white/40'
                        : 'bg-[#141414] text-neutral-300 hover:text-white border border-white/10'
                    }`}
                  >
                    Faixa {b}
                  </button>
                ))}
              </div>

              {/* Adult & Coloured Belts Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#238852] mr-1">
                    Faixas Juvenil 16+ &amp; Adulto:
                  </span>
                  {ADULT_BELTS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setAnalyzedBelt(b)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                        analyzedBelt === b
                          ? 'bg-[#238852] text-white ring-1 ring-white/40'
                          : 'bg-[#141414] text-neutral-300 hover:text-white border border-white/10'
                      }`}
                    >
                      Faixa {b}
                    </button>
                  ))}
                </div>

                {/* Degrees Selector */}
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-neutral-400 mr-1">Graus:</span>
                  {STRIPE_DEGREES.map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setAnalyzedStripes(deg)}
                      className={`h-7 w-7 rounded text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        analyzedStripes === deg
                          ? 'bg-[#238852] text-white'
                          : 'bg-[#141414] text-neutral-300 hover:text-white border border-white/10'
                      }`}
                    >
                      {deg}º
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Visual Preview & Official IBJJF Analysis Output */}
            <div className="rounded-md bg-[#141414] border border-white/15 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">
                  Análise Técnica: Faixa {analyzedBelt} · {analyzedStripes}º Grau
                </span>
                <span className="text-[11px] font-semibold text-[#238852]">
                  {analyzedBeltFacts.systemCategory}
                </span>
              </div>

              <BjjBeltVisual
                belt={analyzedBelt}
                stripes={analyzedStripes}
                size="lg"
                showTextLabel={true}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded bg-[#0B0B0B] border border-white/10 p-2.5">
                  <span className="text-neutral-400">Idade Oficial IBJJF: </span>
                  <strong className="text-white">
                    {analyzedBeltFacts.minimumAgeFact}
                  </strong>
                </div>
                <div className="rounded bg-[#0B0B0B] border border-white/10 p-2.5">
                  <span className="text-neutral-400">Permanência Mínima: </span>
                  <strong className="text-white">
                    {analyzedBeltFacts.minimumTimeFact}
                  </strong>
                </div>
              </div>

              <p className="text-xs text-neutral-300 leading-relaxed">
                <strong className="text-[#238852]">Fato Oficial IBJJF: </strong>
                {analyzedBeltFacts.ibjjfRuleDetail}
              </p>
            </div>
          </div>

          {/* Official Diploma & Homologation Log */}
          <div className="rounded-md bg-[#0B0B0B] border border-white/10 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#238852]">
                Homologação Oficial Robur Jiu Jitsu
              </span>
              <span className="text-[11px] text-neutral-400">
                {athlete.unit === 'Robur Portugal'
                  ? 'Mestre Marcos Nunes (CT Robur Portugal)'
                  : 'Prof. Diego Lopez Martinez — Fundador da Robur Jiu Jitsu (Salvador - BA)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="flex items-center gap-2 rounded bg-[#141414] border border-white/10 p-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#238852] shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    Faixa {athlete.belt} · {athlete.stripes}º Grau
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Unidade: {athlete.unit}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded bg-[#141414] border border-white/10 p-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#238852] shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">
                    Padrão Oficial IBJJF / CBJJ
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    Lema: Glória e Brio · Defesa &amp; Competição
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs: Publicações vs Guardados + Instagram Grid vs Feed View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('my-posts')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeSubTab === 'my-posts'
                ? 'bg-[#238852] text-white'
                : 'bg-[#141414] text-neutral-300 hover:text-white border border-white/10'
            }`}
          >
            <Grid className="h-4 w-4" />
            <span>Publicações ({athletePosts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('saved')}
            className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              activeSubTab === 'saved'
                ? 'bg-[#238852] text-white'
                : 'bg-[#141414] text-neutral-300 hover:text-white border border-white/10'
            }`}
          >
            <Bookmark className="h-4 w-4" />
            <span>Guardados ({savedPosts.length})</span>
          </button>
        </div>

        {displayedPosts.length > 0 && (
          <div className="flex items-center gap-1 bg-[#141414] p-1 rounded-md border border-white/15">
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-[#238852] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span>Grelha 3x3</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('feed')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                layoutMode === 'feed'
                  ? 'bg-[#238852] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Feed Completo</span>
            </button>
          </div>
        )}
      </div>

      {/* Posts Display: 3-Column Instagram Grid OR Full Feed Cards */}
      {displayedPosts.length > 0 ? (
        layoutMode === 'grid' ? (
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {displayedPosts.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => setLayoutMode('feed')}
                className="group relative aspect-square rounded-md overflow-hidden bg-[#141414] border border-white/15 cursor-pointer"
              >
                {post.mediaType === 'video' && (getYouTubeVideoId(post.mediaUrl)||parseDriveVideoLink(post.mediaUrl)) ? (
                  <div className="w-full h-full grid place-items-center bg-[#0b1e14] text-emerald-300 font-semibold text-xs"><div className="text-center"><span className="block text-3xl">▶</span>Vídeo longo</div></div>
                ) : post.mediaType === 'video' ? (
                  <video
                    src={post.mediaUrl}
                    muted
                    playsInline
                    className={`w-full h-full object-cover ${getFilterCssClass(
                      post.filterStyle
                    )}`}
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${getFilterCssClass(
                      post.filterStyle
                    )}`}
                  />
                )}
                <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-xs font-bold text-white">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-4 w-4 fill-white" />
                    {post.likesCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-4 w-4 fill-white" />
                    {post.comments.length}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {displayedPosts.map((post) => (
              <FeedPostCard
                key={post.id}
                post={post}
                currentAthlete={athlete}
                onToggleLike={onToggleLike}
                onToggleSave={onToggleSave}
                onAddComment={onAddComment}
                onReactToPost={onReactToPost}
                onDeletePost={onDeletePost}
                onInspectAthlete={onInspectAthlete}
              />
            ))}
          </div>
        )
      ) : (
        <div className="rounded-lg bg-[#141414] border border-white/15 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-white">
            {activeSubTab === 'my-posts'
              ? 'Ainda não publicaste fotos, vídeos ou cartões de treino com esta conta.'
              : 'Nenhuma publicação guardada ainda.'}
          </p>
          <p className="text-xs text-neutral-400">
            Partilha uma foto real do teu dispositivo ou cria um Cartão Oficial de Treino Robur!
          </p>
          {onOpenCreatePost && activeSubTab === 'my-posts' && (
            <button
              type="button"
              onClick={onOpenCreatePost}
              className="robur-btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
            >
              <PlusSquare className="h-4 w-4" />
              <span>Criar Minha Primeira Publicação</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
