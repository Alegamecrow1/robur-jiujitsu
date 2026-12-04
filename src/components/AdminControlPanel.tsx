import React, { useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  BeltColor,
  BeltStripes,
  RegisteredAthleteAccount,
} from '../types/robur';
import {
  ALL_BELT_COLORS,
  isAthleteAdmin,
  isPrimaryAdminIdentity,
} from '../utils/socialLogic';
import { AthleteAvatar } from './AthleteAvatar';
import { BjjBeltVisual } from './BjjBeltVisual';
import { getOfficialUnitDisplayName } from './TatameScheduleView';
import {
  Crown,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

const STRIPE_VALUES: BeltStripes[] = [0, 1, 2, 3, 4];

interface AdminControlPanelProps {
  currentAthlete: AthleteProfile;
  registeredAccounts: RegisteredAthleteAccount[];
  onAdminUpdateAthlete: (
    targetAthleteId: string,
    updates: {
      belt?: BeltColor;
      stripes?: BeltStripes;
      unit?: AcademyUnit;
      isAdmin?: boolean;
      name?: string;
    }
  ) => void;
  onAdminDeleteAthlete: (targetAthleteId: string) => void;
  onAdminCreateAccount: (input: {
    name: string;
    handle: string;
    email: string;
    unit: AcademyUnit;
    belt: BeltColor;
    stripes: BeltStripes;
    isAdmin: boolean;
  }) => { ok: boolean; error?: string };
  onResetAllAccounts: () => void;
}

export const AdminControlPanel: React.FC<AdminControlPanelProps> = ({
  currentAthlete,
  registeredAccounts,
  onAdminUpdateAthlete,
  onAdminDeleteAthlete,
  onAdminCreateAccount,
  onResetAllAccounts,
}) => {
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminHandle, setNewAdminHandle] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminUnit, setNewAdminUnit] =
    useState<AcademyUnit>('Robur Portugal');
  const [newAdminBelt, setNewAdminBelt] = useState<BeltColor>('Preta');
  const [newAdminStripes, setNewAdminStripes] = useState<BeltStripes>(0);
  const [newAccountIsAdmin, setNewAccountIsAdmin] = useState<boolean>(true);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);

  if (!isAthleteAdmin(currentAthlete)) {
    return null;
  }

  const handleAddAdminOrAthlete = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');

    const result = onAdminCreateAccount({
      name: newAdminName,
      handle: newAdminHandle,
      email: newAdminEmail,
      unit: newAdminUnit,
      belt: newAdminBelt,
      stripes: newAdminStripes,
      isAdmin: newAccountIsAdmin,
    });

    if (!result.ok) {
      setErrorMsg(result.error || 'Não foi possível adicionar a conta.');
      return;
    }

    setFeedbackMsg(
      newAccountIsAdmin
        ? `Novo Administrador "${newAdminName.trim()}" adicionado com sucesso!`
        : `Atleta "${newAdminName.trim()}" adicionado com sucesso!`
    );
    setNewAdminName('');
    setNewAdminHandle('');
    setNewAdminEmail('');
  };

  return (
    <section
      aria-label="Painel de Administração Oficial — Alessandro Martins"
      className="rounded-lg bg-[#141414] border-2 border-[#238852] p-5 space-y-5 shadow-[0_0_30px_rgba(35,136,82,0.22)]"
    >
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-robur-display font-bold uppercase tracking-[0.24em] text-emerald-400">
            <Crown className="h-4 w-4 text-amber-400" />
            <span>Comando Geral · Administração Oficial Robur</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white">
            Painel do Administrador ({currentAthlete.name})
          </h2>
          <p className="text-xs text-neutral-300 leading-relaxed">
            Controlo total da plataforma: exclua contas, mude a faixa, os graus
            ou a sede de qualquer pessoa, adicione novos administradores e faça a
            gestão dos horários de Portugal e Salvador - Bahia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!confirmResetOpen ? (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-rose-950/90 hover:bg-rose-900 border border-rose-500/50 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Resetar Todas as Contas</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-md bg-rose-950 border border-rose-500 p-1.5">
              <span className="text-[11px] font-bold text-rose-200 px-1.5">
                Apagar todas as contas?
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetOpen(false);
                  onResetAllAccounts();
                }}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-[11px] font-bold text-white cursor-pointer"
              >
                Confirmar Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-2 py-1 rounded bg-[#0B0B0B] text-[11px] text-neutral-300 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {feedbackMsg && (
        <div
          role="status"
          className="rounded-md bg-[#238852]/20 border border-[#238852] px-3.5 py-2.5 text-xs font-semibold text-emerald-200 flex items-center justify-between"
        >
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg('')}
            className="text-xs underline cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md bg-rose-950/80 border border-rose-500/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {/* 1. ADD NEW ADMINISTRATOR OR ATHLETE DIRECTLY */}
      <form
        onSubmit={handleAddAdminOrAthlete}
        className="rounded-lg bg-[#0B0B0B] border border-white/15 p-4 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#238852]" />
            <span>Adicionar Novo Administrador ou Atleta</span>
          </h3>
          <span className="text-[11px] text-neutral-400">
            Autorizado por {currentAthlete.name}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="admin-add-name"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Nome Completo *
            </label>
            <input
              id="admin-add-name"
              type="text"
              required
              value={newAdminName}
              onChange={(e) => setNewAdminName(e.target.value)}
              placeholder="Ex: Marcos Nunes"
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-add-handle"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              @Utilizador
            </label>
            <input
              id="admin-add-handle"
              type="text"
              value={newAdminHandle}
              onChange={(e) => setNewAdminHandle(e.target.value)}
              placeholder="Ex: marcos.robur"
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-add-email"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Gmail (@gmail.com) *
            </label>
            <input
              id="admin-add-email"
              type="email"
              required
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="nome@gmail.com"
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label
              htmlFor="admin-add-unit"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Sede Oficial
            </label>
            <select
              id="admin-add-unit"
              value={newAdminUnit}
              onChange={(e) => setNewAdminUnit(e.target.value as AcademyUnit)}
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            >
              <option value="Robur Portugal">Robur Jiu Jitsu Portugal</option>
              <option value="Sede Vila Laura - Salvador">
                Robur Jiu Jitsu Brasil Salvador
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-add-belt"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Faixa
            </label>
            <select
              id="admin-add-belt"
              value={newAdminBelt}
              onChange={(e) => setNewAdminBelt(e.target.value as BeltColor)}
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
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
              htmlFor="admin-add-stripes"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Graus (0 a 4)
            </label>
            <select
              id="admin-add-stripes"
              value={newAdminStripes}
              onChange={(e) =>
                setNewAdminStripes(Number(e.target.value) as BeltStripes)
              }
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            >
              {STRIPE_VALUES.map((s) => (
                <option key={s} value={s}>
                  {s === 0 ? 'Lisa (0º)' : `${s}º Grau`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-add-role-toggle"
              className="block text-[11px] font-semibold text-neutral-300 mb-1"
            >
              Permissão
            </label>
            <select
              id="admin-add-role-toggle"
              value={newAccountIsAdmin ? 'admin' : 'athlete'}
              onChange={(e) =>
                setNewAccountIsAdmin(e.target.value === 'admin')
              }
              className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
            >
              <option value="admin">👑 Administrador (ADM)</option>
              <option value="athlete">🥋 Atleta Regular</option>
            </select>
          </div>
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="submit"
            className="robur-btn-glow min-h-[38px] inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>
              {newAccountIsAdmin
                ? '+ Adicionar Novo Administrador'
                : '+ Adicionar Conta de Atleta'}
            </span>
          </button>
        </div>
      </form>

      {/* 2. LIST OF ALL REGISTERED ACCOUNTS: CHANGE BELT, CHANGE SEDE, PROMOTE/DEMOTE ADMIN, OR DELETE PERSON */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Users className="h-4 w-4 text-[#238852]" />
            <span>
              Gerir Pessoas Cadastradas, Mudar Faixas, Sedes e Administradores (
              {registeredAccounts.length})
            </span>
          </h3>
        </div>

        <div className="space-y-3">
          {registeredAccounts.map((acc) => {
            const member = acc.athlete;
            const memberIsPrimaryAdmin = isPrimaryAdminIdentity(member);
            const memberIsAdmin = isAthleteAdmin(member);

            return (
              <div
                key={member.id}
                className={`rounded-lg bg-[#0B0B0B] border p-4 space-y-3 transition-colors ${
                  memberIsAdmin
                    ? 'border-[#238852]/70'
                    : 'border-white/15'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AthleteAvatar
                      src={member.avatar}
                      name={member.name}
                      handle={member.handle}
                      sizeClass="h-11 w-11"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-white truncate">
                          {member.name}
                        </p>
                        <span className="text-xs text-neutral-400">
                          @{member.handle}
                        </span>
                        {memberIsPrimaryAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                            <Crown className="h-3 w-3" />
                            <span>ADM Principal (Alessandro Martins)</span>
                          </span>
                        ) : memberIsAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#238852]/25 border border-[#238852] text-[10px] font-bold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Administrador</span>
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-neutral-400">
                        {acc.email} · {getOfficialUnitDisplayName(member.unit)}
                      </p>
                    </div>
                  </div>

                  <BjjBeltVisual
                    belt={member.belt}
                    stripes={member.stripes}
                    size="sm"
                  />
                </div>

                {/* Admin Controls for this Person: Mudar Faixa, Graus, Sede, Tornar ADM, Excluir Pessoa */}
                <div className="pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
                  {/* Change Belt */}
                  <div>
                    <label
                      htmlFor={`belt-select-${member.id}`}
                      className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1"
                    >
                      Mudar Faixa
                    </label>
                    <select
                      id={`belt-select-${member.id}`}
                      aria-label={`Mudar faixa de ${member.name}`}
                      value={member.belt}
                      onChange={(e) => {
                        const nextBelt = e.target.value as BeltColor;
                        onAdminUpdateAthlete(member.id, { belt: nextBelt });
                        setFeedbackMsg(
                          `Faixa de @${member.handle} alterada para Faixa ${nextBelt}!`
                        );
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

                  {/* Change Stripes */}
                  <div>
                    <label
                      htmlFor={`stripes-select-${member.id}`}
                      className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1"
                    >
                      Mudar Graus (0-4)
                    </label>
                    <select
                      id={`stripes-select-${member.id}`}
                      aria-label={`Mudar graus de ${member.name}`}
                      value={member.stripes}
                      onChange={(e) => {
                        const nextStripes = Number(
                          e.target.value
                        ) as BeltStripes;
                        onAdminUpdateAthlete(member.id, {
                          stripes: nextStripes,
                        });
                        setFeedbackMsg(
                          `Graus de @${member.handle} alterados para ${nextStripes}º Grau!`
                        );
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

                  {/* Change Sede */}
                  <div>
                    <label
                      htmlFor={`unit-select-${member.id}`}
                      className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mb-1"
                    >
                      Mudar Sede do Check-in
                    </label>
                    <select
                      id={`unit-select-${member.id}`}
                      aria-label={`Mudar sede de ${member.name}`}
                      value={member.unit}
                      onChange={(e) => {
                        const nextUnit = e.target.value as AcademyUnit;
                        onAdminUpdateAthlete(member.id, { unit: nextUnit });
                        setFeedbackMsg(
                          `Sede de @${member.handle} alterada para ${getOfficialUnitDisplayName(
                            nextUnit
                          )}!`
                        );
                      }}
                      className="w-full rounded bg-[#141414] border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-[#238852] focus:outline-none"
                    >
                      <option value="Robur Portugal">
                        Robur Jiu Jitsu Portugal
                      </option>
                      <option value="Sede Vila Laura - Salvador">
                        Robur Jiu Jitsu Brasil Salvador
                      </option>
                    </select>
                  </div>

                  {/* Promote/Demote Admin & Delete Person */}
                  <div className="flex items-center justify-end gap-2 pt-3 sm:pt-4">
                    {!memberIsPrimaryAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextState = !memberIsAdmin;
                          onAdminUpdateAthlete(member.id, {
                            isAdmin: nextState,
                          });
                          setFeedbackMsg(
                            nextState
                              ? `@${member.handle} foi promovido a Administrador!`
                              : `Permissão de Administrador removida de @${member.handle}.`
                          );
                        }}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                          memberIsAdmin
                            ? 'bg-amber-950/70 hover:bg-amber-900 border border-amber-500/40 text-amber-200'
                            : 'bg-[#238852] hover:bg-[#165B36] text-white'
                        }`}
                      >
                        {memberIsAdmin ? (
                          <>
                            <ShieldAlert className="h-3.5 w-3.5" />
                            <span>Remover ADM</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>+ Tornar ADM</span>
                          </>
                        )}
                      </button>
                    )}

                    {!memberIsPrimaryAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          onAdminDeleteAthlete(member.id);
                          setFeedbackMsg(
                            `A conta de ${member.name} (@${member.handle}) foi excluída da plataforma.`
                          );
                        }}
                        aria-label={`Excluir conta de ${member.name}`}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-xs font-bold text-rose-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Excluir</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
