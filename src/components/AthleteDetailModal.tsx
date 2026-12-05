import React, { useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  FeedPost,
} from '../types/robur';
import {
  ALL_BELT_COLORS,
  canRemoveAdminStatus,
  getOfficialIbjjfGraduationFacts,
  getVisibleAthleteRole,
  isAthleteAdmin,
  isPrimaryAdminIdentity,
} from '../utils/socialLogic';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { getOfficialUnitDisplayName } from './TatameScheduleView';
import {
  Award,
  Lock,
  MapPin,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

const STRIPE_VALUES: BeltStripes[] = [0, 1, 2, 3, 4];

interface AthleteDetailModalProps {
  athlete: AthleteProfile;
  currentAthlete: AthleteProfile;
  athletePosts: FeedPost[];
  onClose: () => void;
  onStartDirectChat: (athleteId: string) => void;
  onAdminUpdateAthlete?: (
    targetAthleteId: string,
    updates: {
      belt?: BeltColor;
      stripes?: BeltStripes;
      unit?: AcademyUnit;
      isAdmin?: boolean;
      name?: string;
    }
  ) => Promise<void>;
  onAdminDeleteAthlete?: (targetAthleteId: string) => Promise<void>;
}

export const AthleteDetailModal: React.FC<AthleteDetailModalProps> = ({
  athlete,
  currentAthlete,
  athletePosts,
  onClose,
  onStartDirectChat,
  onAdminUpdateAthlete,
  onAdminDeleteAthlete,
}) => {
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [busy,setBusy]=useState(false);
  const runAdmin=async(action:()=>Promise<void>,message:string)=>{setBusy(true);setFeedbackMsg('Salvando no Firebase…');try{await action();setFeedbackMsg(message);}catch(e){setFeedbackMsg(e instanceof Error?e.message:'Não foi possível salvar. Confira as permissões.');}finally{setBusy(false)}};

  const gradFacts = getOfficialIbjjfGraduationFacts(
    athlete.belt,
    athlete.stripes
  );

  const viewerIsAdmin = isAthleteAdmin(currentAthlete);
  const viewerIsPrimaryAdmin = isPrimaryAdminIdentity(currentAthlete);
  const targetIsAdmin = isAthleteAdmin(athlete);
  const targetIsPrimaryAdmin = isPrimaryAdminIdentity(athlete);

  // Rule: "n aparece que sou adm so aparece que e adm se for faixa preta"
  const visibleRole = getVisibleAthleteRole(athlete);
  const showPublicBlackBeltAdminTag =
    targetIsAdmin && athlete.belt === 'Preta';

  // Only Alessandro Martins can modify another admin or remove admin status
  const viewerCanModifyTarget =
    viewerIsAdmin && (!targetIsPrimaryAdmin || viewerIsPrimaryAdmin);
  const viewerCanDemoteTargetAdmin = canRemoveAdminStatus(
    currentAthlete,
    athlete
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de Atleta de ${athlete.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-lg bg-[#141414] border border-white/30 p-1 shadow-2xl my-auto">
        <div className="rounded-md border border-white/10 bg-[#141414] p-5 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`relative p-[2px] rounded-full border-2 border-[#238852] bg-[#0B0B0B] shrink-0 ${
                  athlete.isOnline ? 'robur-avatar-online-glow' : ''
                }`}
              >
                <AthleteAvatar
                  src={athlete.avatar}
                  name={athlete.name}
                  handle={athlete.handle}
                  sizeClass="h-16 w-16"
                />
                {athlete.isOnline && (
                  <span className="robur-dot-online-glow absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-[#141414]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-white truncate">
                    {athlete.name}
                  </h2>
                  {showPublicBlackBeltAdminTag && (
                    <span className="rounded bg-[#238852]/20 border border-[#238852] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      ADM · Faixa Preta
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[#238852] truncate">
                  @{athlete.handle} · {visibleRole}
                </p>
                <div className="flex items-center gap-1 text-xs text-neutral-400 mt-1">
                  <MapPin className="h-3.5 w-3.5 text-[#238852] shrink-0" />
                  <span className="truncate">
                    {getOfficialUnitDisplayName(athlete.unit)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar ficha do atleta"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-neutral-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* SECRET ADMIN CONTROLS INSIDE INSPECTED PROFILE — ONLY VISIBLE WHEN LOGGED-IN VIEWER IS ADMIN */}
          {viewerIsAdmin && onAdminUpdateAthlete && (
            <div
              data-testid="secret-profile-admin-controls"
              className="rounded-lg bg-[#0B0B0B] border border-[#238852]/70 p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                  <Lock className="h-3.5 w-3.5 text-[#238852]" />
                  <span>Opções Secretas do Perfil (Visível só para ti)</span>
                </div>
                {targetIsAdmin && (
                  <span className="text-[11px] font-semibold text-emerald-300">
                    {athlete.belt === 'Preta'
                      ? 'ADM (Visível por ser Faixa Preta)'
                      : 'ADM Secreto (Oculto por não ser Faixa Preta)'}
                  </span>
                )}
              </div>

              {feedbackMsg && (
                <div
                  role="status"
                  className="rounded bg-[#238852]/20 border border-[#238852] px-3 py-2 text-xs font-semibold text-emerald-200"
                >
                  {feedbackMsg}
                </div>
              )}

              {viewerCanModifyTarget ? (
                <>
                  <p className="text-xs text-neutral-300">Mudanças de faixa e graus devem ser aprovadas em Perfil → Aprovações de graduação.</p>
                  {/* Graduation is read-only here. */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor={`modal-belt-${athlete.id}`}
                        className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1"
                      >
                        Faixa atual
                      </label>
                      <select disabled
                        id={`modal-belt-${athlete.id}`}
                        aria-label={`Mudar faixa de ${athlete.name}`}
                        value={athlete.belt}
                        onChange={(e) => {
                          const nextBelt = e.target.value as BeltColor;
                          void runAdmin(()=>onAdminUpdateAthlete(athlete.id,{belt:nextBelt}), 'Faixa atualizada no Firebase.');
                        }}
                        className="w-full rounded bg-[#141414] border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                      >
                        {ALL_BELT_COLORS.map((b) => (
                          <option key={b} value={b}>
                            Faixa {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`modal-stripes-${athlete.id}`}
                        className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1"
                      >
                        Graus atuais (0-4)
                      </label>
                      <select disabled
                        id={`modal-stripes-${athlete.id}`}
                        aria-label={`Mudar graus de ${athlete.name}`}
                        value={athlete.stripes}
                        onChange={(e) => {
                          const nextStripes = Number(
                            e.target.value
                          ) as BeltStripes;
                          void runAdmin(()=>onAdminUpdateAthlete(athlete.id,{stripes:nextStripes}), 'Graus atualizados no Firebase.');
                        }}
                        className="w-full rounded bg-[#141414] border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                      >
                        {STRIPE_VALUES.map((s) => (
                          <option key={s} value={s}>
                            {s === 0 ? 'Sem graus (Lisa)' : `${s}º Grau`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1">
                        Sede Fixa (Definida no Cadastro)
                      </span>
                      <div className="w-full rounded bg-[#141414]/60 border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-neutral-400 flex items-center justify-between">
                        <span className="truncate">
                          {getOfficialUnitDisplayName(athlete.unit)}
                        </span>
                        <span className="text-[9px] text-[#238852] uppercase font-bold ml-1 shrink-0">
                          Fixa
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Promote to Admin / Remove from Admin (Strictly Alessandro Martins can remove Admin) / Delete Person */}
                  <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      {!targetIsAdmin ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            void runAdmin(()=>onAdminUpdateAthlete(athlete.id,{isAdmin:true}), 'Administrador autorizado no Firebase.');
                          }}
                          className="robur-btn-glow min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Promover a ADM</span>
                        </button>
                      ) : viewerCanDemoteTargetAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            void runAdmin(()=>onAdminUpdateAthlete(athlete.id,{isAdmin:false}), 'Permissão administrativa removida no Firebase.');
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-500/50 text-xs font-bold text-amber-200 transition-colors cursor-pointer"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Tirar de ADM</span>
                        </button>
                      ) : !targetIsPrimaryAdmin ? (
                        <span className="text-[11px] text-neutral-400">
                          Apenas Alessandro Martins consegue tirar alguém de ADM.
                        </span>
                      ) : null}
                    </div>

                    {onAdminDeleteAthlete &&
                      !targetIsPrimaryAdmin &&
                      (!targetIsAdmin || viewerIsPrimaryAdmin) && (
                        <button
                          type="button"
                          onClick={() => {
                            if(window.confirm('Remover o perfil deste atleta?')) void runAdmin(async()=>{await onAdminDeleteAthlete(athlete.id);onClose()}, 'Perfil removido.');
                          }}
                          aria-label={`Excluir conta de ${athlete.name}`}
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Excluir Pessoa</span>
                        </button>
                      )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-neutral-400">
                  Perfil principal protegido. Nenhum administrador pode alterar
                  ou remover Alessandro Martins.
                </p>
              )}
            </div>
          )}

          {/* Instagram 3-Column Social Counters */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded bg-[#0B0B0B] border border-white/10 p-2.5">
              <p className="text-base font-bold text-white tabular-nums">
                {athletePosts.length}
              </p>
              <p className="text-[11px] text-neutral-400">Publicações</p>
            </div>
            <div className="rounded bg-[#0B0B0B] border border-white/10 p-2.5">
              <p className="text-base font-bold text-white tabular-nums">
                {athlete.stats.followersCount}
              </p>
              <p className="text-[11px] text-neutral-400">Seguidores</p>
            </div>
            <div className="rounded bg-[#0B0B0B] border border-white/10 p-2.5">
              <p className="text-base font-bold text-white tabular-nums">
                {athlete.stats.followingCount}
              </p>
              <p className="text-[11px] text-neutral-400">A seguir</p>
            </div>
          </div>

          {/* Bio & Status no Tatame */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#238852]">
              Status no Tatame: {athlete.statusNoTatame}
            </p>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              {athlete.bio}
            </p>
          </div>

          {/* Visual BJJ Belt & True IBJJF Graduation Facts */}
          <div className="rounded-md bg-[#0B0B0B] border border-white/15 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-white">
                <Award className="h-4 w-4 text-[#238852]" />
                <span>Graduação Oficial IBJJF</span>
              </span>
              <span className="text-neutral-400">
                Próximo marco:{' '}
                <strong className="text-white">
                  {gradFacts.nextMilestoneLabel}
                </strong>
              </span>
            </div>

            <BjjBeltVisual
              belt={athlete.belt}
              stripes={athlete.stripes}
              size="lg"
              showTextLabel={true}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
              <div className="rounded bg-[#141414] border border-white/10 p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                  Idade Mínima (IBJJF)
                </p>
                <p className="text-white font-semibold mt-0.5">
                  {gradFacts.minimumAgeFact}
                </p>
              </div>
              <div className="rounded bg-[#141414] border border-white/10 p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                  Permanência Mínima Oficial
                </p>
                <p className="text-white font-semibold mt-0.5">
                  {gradFacts.minimumTimeFact}
                </p>
              </div>
            </div>

            <div className="rounded bg-[#141414] border border-white/10 p-2.5 flex items-start gap-2 text-[11px] text-neutral-300 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-[#238852] shrink-0 mt-0.5" />
              <span>{gradFacts.ibjjfRuleDetail}</span>
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-md border border-white/15 bg-[#0B0B0B] text-xs font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              Fechar
            </button>
            {athlete.id !== currentAthlete.id && (
              <button
                type="button"
                onClick={() => {
                  onStartDirectChat(athlete.id);
                  onClose();
                }}
                className="robur-btn-glow min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enviar Mensagem no Direct · Oss!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
