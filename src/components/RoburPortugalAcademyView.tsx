import React, { useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  TurmaGroupCategory,
} from '../types/robur';
import {
  ALL_ROBUR_CTS,
  ROBUR_PORTUGAL_MODALITIES,
  ROBUR_PORTUGAL_VALUES,
  ROBUR_SALVADOR_MODALITIES,
} from '../data/mockData';
import { RoburLogo } from './RoburLogo';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import { isAthleteAdmin } from '../utils/socialLogic';
import {
  Clock,
  Compass,
  Flame,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

interface RoburPortugalAcademyViewProps {
  communityAthletes: AthleteProfile[];
  currentAthleteId: string;
  currentAthleteUnit: AcademyUnit;
  currentAthleteTurma?: TurmaGroupCategory;
  followedAthleteIds: string[];
  onToggleFollowAthlete: (athleteId: string) => void;
  onMessageAthlete: (athleteId: string) => void;
  onInspectAthlete: (athleteId: string) => void;
  onSelectUnitFeed: (unit: AcademyUnit) => void;
  onRegisterNewAccount?: () => void;
}

export const RoburPortugalAcademyView: React.FC<RoburPortugalAcademyViewProps> = ({
  communityAthletes,
  currentAthleteId,
  currentAthleteUnit,
  currentAthleteTurma,
  followedAthleteIds,
  onToggleFollowAthlete,
  onMessageAthlete,
  onInspectAthlete,
  onRegisterNewAccount,
}) => {
  const [unitDirectoryFilter, setUnitDirectoryFilter] = useState<'ALL' | AcademyUnit>('ALL');

  const isSalvadorSede = currentAthleteUnit === 'Sede Vila Laura - Salvador';
  const sedeModalities = isSalvadorSede
    ? ROBUR_SALVADOR_MODALITIES
    : ROBUR_PORTUGAL_MODALITIES;
  const activeModalities = currentAthleteTurma
    ? sedeModalities.filter((m) => m.turmaCategory === currentAthleteTurma)
    : sedeModalities;

  const visibleMembers = communityAthletes.filter((a) =>
    unitDirectoryFilter === 'ALL' ? true : a.unit === unitDirectoryFilter
  );

  return (
    <div className="space-y-6">
      {/* HERO SECTION: COMUNIDADE ROBUR JIU JITSU — DOMINE A ARTE SUAVE */}
      <section
        aria-label="Comunidade Robur Brasil Salvador e Robur Portugal"
        className="rounded-lg bg-[#141414] border border-white/25 p-1 shadow-xl"
      >
        <div className="rounded-md border border-white/10 bg-gradient-to-br from-[#141414] via-[#0B0B0B] to-[#165B36]/25 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6">
          <div className="shrink-0 flex flex-col items-center">
            <RoburLogo
              size="xl"
              showMotto={true}
              subtitle="Robur Brasil Salvador & Portugal"
            />
          </div>

          <div className="space-y-3.5 text-center md:text-left flex-1">
            <div className="inline-flex items-center gap-2 text-xs font-robur-display font-bold uppercase tracking-[0.28em] text-[#238852]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Comunidade Oficial · Salvador - Bahia (Brasil) &amp; Portugal</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white uppercase">
              DOMINE A ARTE SUAVE
            </h1>

            <p className="text-sm text-neutral-200 leading-relaxed">
              Muito mais do que Jiu-Jitsu. Uma filosofia de vida baseada em{' '}
              <strong className="text-white">
                disciplina, respeito, coragem e evolução constante
              </strong>{' '}
              unindo a Matriz de{' '}
              <strong className="text-white">
                Salvador - Bahia (Prof. Diego Lopez — Fundador da Robur Jiu Jitsu)
              </strong>{' '}
              e a{' '}
              <strong className="text-white">
                Robur Jiu Jitsu Portugal (Mestre Marcos Nunes)
              </strong>
              .
            </p>

            <p className="text-xs font-robur-display font-bold uppercase tracking-[0.22em] text-[#238852]">
              Forjando caráter. Construindo campeões.
            </p>
          </div>
        </div>
      </section>

      {/* LIDERANÇA E AUTORIDADE IGUALADA: PROF. DIEGO LOPEZ (FUNDADOR DA ROBUR JIU JITSU) & MESTRE MARCOS NUNES */}
      <section
        aria-label="Liderança e Autoridade — Prof. Diego Lopez Fundador da Robur Jiu Jitsu e Mestre Marcos Nunes"
        className="rounded-lg bg-[#141414] border border-[#238852]/60 p-6 space-y-5 shadow-[0_0_25px_rgba(35,136,82,0.18)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <p className="text-[11px] font-robur-display font-bold uppercase tracking-[0.28em] text-[#238852]">
              Liderança Oficial &amp; Autoridade no Tatame
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
              LIDERANÇA DA ROBUR JIU JITSU — BRASIL &amp; PORTUGAL
            </h2>
          </div>
          <span className="text-xs text-neutral-400">
            Salvador - Bahia (Brasil) &amp; Portugal (Europa)
          </span>
        </div>

        {/* 2 Equal Side-by-Side Leadership Cards ("Gostaria que você igualasse os dois para não ficar muito desigual") */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Card 1: Prof. Diego Lopez Martinez — Fundador da Robur Jiu Jitsu */}
          <div className="rounded-lg bg-[#0B0B0B] border border-[#238852]/60 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#238852]/20 border border-[#238852] text-[10px] font-robur-display font-bold uppercase tracking-wider text-emerald-300">
                    Fundador da Robur Jiu Jitsu
                  </span>
                  <h3 className="text-lg font-extrabold text-white mt-1.5">
                    Prof. Diego Lopez Martinez
                  </h3>
                  <p className="text-xs font-semibold text-emerald-300 mt-0.5">
                    Fundador da Robur Jiu Jitsu · Matriz Salvador - Bahia (Brasil)
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                <strong className="text-white">Fundador da Robur Jiu Jitsu</strong> e líder da{' '}
                <strong className="text-white">
                  Robur Jiu Jitsu Brasil em Salvador - Bahia (Sede Vila Laura)
                </strong>
                . Com excelência técnica e dedicação à arte suave, conduz a formação
                de crianças, jovens e adultos sob o lema Glória e Brio, transmitindo
                a essência, a disciplina e o caráter da família Robur.
              </p>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-neutral-400">
                Sede Vila Laura · Salvador - Bahia
              </span>
              <BjjBeltVisual belt="Preta" stripes={3} size="xs" />
            </div>
          </div>

          {/* Card 2: Mestre Marcos Nunes — Robur Jiu Jitsu Portugal (Identical Visual Weight & Size) */}
          <div className="rounded-lg bg-[#0B0B0B] border border-[#238852]/60 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#238852]/20 border border-[#238852] text-[10px] font-robur-display font-bold uppercase tracking-wider text-emerald-300">
                    Líder da Sede Europeia · Portugal
                  </span>
                  <h3 className="text-lg font-extrabold text-white mt-1.5">
                    Mestre Marcos Nunes
                  </h3>
                  <p className="text-xs font-semibold text-emerald-300 mt-0.5">
                    Head Coach · Robur Jiu Jitsu Portugal (Europa)
                  </p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                Com o faixa preta <strong className="text-white">Marcos Nunes</strong> à
                frente da equipe em Portugal, os alunos da{' '}
                <strong className="text-white">Robur Jiu Jitsu Portugal</strong> têm
                acesso a um Jiu-Jitsu técnico, inteligente e de alto nível. Ensinamos
                cada detalhe através de uma metodologia clara e validada no tatami —
                formando campeões e cidadãos resilientes.
              </p>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-neutral-400">
                CT Robur Jiu Jitsu Portugal · Europa
              </span>
              <BjjBeltVisual belt="Preta" stripes={4} size="xs" />
            </div>
          </div>
        </div>
      </section>

      {/* MODALIDADES & TEMPO DE TREINO — EXCLUSIVO DA SEDE DO ATLETA ("se a pessoa for da sede de salvador aparece apenas a da sede de salvador assim por diante") */}
      <section
        aria-label={`Modalidades e Tempo de Treino Exclusivos da Sede ${
          isSalvadorSede
            ? 'Robur Jiu Jitsu Brasil Salvador'
            : 'Robur Jiu Jitsu Portugal'
        }`}
        className="rounded-lg bg-[#141414] border border-white/20 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#238852]/40 pb-3">
          <div>
            <p className="text-[11px] font-robur-display font-bold uppercase tracking-[0.28em] text-emerald-300">
              {isSalvadorSede
                ? 'Grade Exclusiva da Sua Sede · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)'
                : 'Grade Exclusiva da Sua Sede · Mestre Marcos Nunes (Robur Jiu Jitsu Portugal)'}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
              {isSalvadorSede
                ? 'MODALIDADES & TEMPO DE TREINO — SALVADOR, BAHIA (BRASIL)'
                : 'MODALIDADES & TEMPO DE TREINO — ROBUR JIU JITSU PORTUGAL'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 bg-[#238852]/20 border border-[#238852]/50 px-3 py-1 rounded">
              <Clock className="h-3.5 w-3.5 text-[#238852]" />
              <span>
                {isSalvadorSede
                  ? 'Sede Fixa: Salvador - Bahia'
                  : 'Sede Fixa: Robur Portugal'}
              </span>
            </span>
            {currentAthleteTurma && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-amber-950/80 border border-amber-500/50 px-3 py-1 rounded">
                <span>Sua Turma Exclusiva: {currentAthleteTurma}</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {activeModalities.map((item) => (
            <div
              key={`${currentAthleteUnit}-${item.name}`}
              className="rounded-lg bg-[#0B0B0B] border border-[#238852]/50 p-4 space-y-1.5 shadow-[0_0_15px_rgba(35,136,82,0.1)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    {item.name}
                  </h3>
                  <span className="text-xs text-emerald-300 font-semibold">
                    · {item.tagline}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-white bg-[#238852]/25 border border-[#238852] px-2.5 py-1 rounded">
                  {item.scheduleSummary}
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {item.description}
              </p>
              <p className="text-[11px] text-neutral-400">
                Horário oficial da sua sede:{' '}
                <strong className="text-white">{item.scheduleSummary}</strong> ·{' '}
                {item.leader}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* DIRETÓRIO DE ATLETAS REAIS CADASTRADOS (SEM PESSOAS ALEATÓRIAS) */}
      <section
        aria-label="Membros Reais Cadastrados na Comunidade Robur Jiu Jitsu"
        className="rounded-lg bg-[#141414] border border-white/15 p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-[#238852]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Atletas Reais Cadastrados ({visibleMembers.length})
              </h2>
              <p className="text-xs text-neutral-400">
                Apenas contas reais criadas na plataforma. Se a conta não carregou foto, exibe o monograma oficial.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#0B0B0B] p-1 rounded-md border border-white/10">
              <button
                type="button"
                onClick={() => setUnitDirectoryFilter('ALL')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  unitDirectoryFilter === 'ALL'
                    ? 'bg-[#238852] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setUnitDirectoryFilter('Sede Vila Laura - Salvador')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  unitDirectoryFilter === 'Sede Vila Laura - Salvador'
                    ? 'bg-[#238852] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Salvador - Bahia
              </button>
              <button
                type="button"
                onClick={() => setUnitDirectoryFilter('Robur Portugal')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
                  unitDirectoryFilter === 'Robur Portugal'
                    ? 'bg-[#238852] text-white'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Robur Portugal
              </button>
            </div>

            {onRegisterNewAccount && (
              <button
                type="button"
                onClick={onRegisterNewAccount}
                className="robur-btn-glow inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-bold text-white transition-all cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>+ Cadastrar Novo Atleta</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {visibleMembers.map((member) => {
            const isCurrentUser = member.id === currentAthleteId;
            const isFollowing = followedAthleteIds.includes(member.id);

            return (
              <div
                key={member.id}
                className="rounded-lg bg-[#0B0B0B] border border-white/15 hover:border-[#238852]/60 p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onInspectAthlete(member.id)}
                    className="flex items-center gap-3 min-w-0 text-left group cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      <div
                        className={`rounded-full p-[1px] ${
                          member.isOnline
                            ? 'robur-avatar-online-glow border-2 border-[#238852]'
                            : 'border border-white/20'
                        }`}
                      >
                        <AthleteAvatar
                          src={member.avatar}
                          name={member.name}
                          handle={member.handle}
                          sizeClass="h-12 w-12"
                        />
                      </div>
                      {member.isOnline && (
                        <span className="robur-dot-online-glow absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-[#0B0B0B]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-bold text-white group-hover:text-[#238852] transition-colors truncate">
                          @{member.handle}
                        </p>
                        {isAthleteAdmin(member) && member.belt === 'Preta' && (
                          <span className="rounded bg-[#238852]/20 border border-[#238852] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                            ADM
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-300 truncate">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-neutral-400 truncate">
                        {member.unit}
                      </p>
                    </div>
                  </button>

                  <BjjBeltVisual
                    belt={member.belt}
                    stripes={member.stripes}
                    size="xs"
                  />
                </div>

                <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed">
                  {member.bio}
                </p>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectAthlete(member.id)}
                    className="min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#141414] hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>Ver Perfil</span>
                  </button>

                  {isCurrentUser ? (
                    <span className="text-[11px] font-semibold text-[#238852]">
                      A tua conta (@{member.handle})
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleFollowAthlete(member.id)}
                        className={`min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-all cursor-pointer ${
                          isFollowing
                            ? 'bg-[#141414] text-white border border-white/25 hover:border-white/40'
                            : 'robur-btn-glow bg-[#238852] hover:bg-[#165B36] text-white'
                        }`}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-[#238852]" />
                            <span>A seguir</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>Seguir</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onMessageAthlete(member.id)}
                        className="min-h-[34px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#141414] hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#238852]" />
                        <span>Direct</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* UNIDADES OFICIAIS DA ROBUR JIU JITSU */}
      <section
        aria-label="Unidades Oficiais da Robur Jiu Jitsu"
        className="rounded-lg bg-[#141414] border border-white/15 p-6 space-y-4"
      >
        <div className="border-b border-white/10 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-robur-display font-bold uppercase tracking-[0.28em] text-[#238852]">
              Presença Internacional · Brasil &amp; Portugal
            </p>
            <h2 className="text-lg font-bold text-white mt-0.5">
              UNIDADES OFICIAIS DA ROBUR JIU JITSU
            </h2>
          </div>
          <span className="text-xs text-neutral-400">
            Sede Vila Laura (Salvador - BA) &amp; CT Robur Portugal
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {ALL_ROBUR_CTS.map((ct) => (
            <div
              key={ct.id}
              className="rounded-lg bg-[#0B0B0B] border border-white/15 hover:border-[#238852] p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#238852]">
                    {ct.regionTag}
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    {ct.headCoachBelt}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white">{ct.shortName}</h3>
                <p className="text-xs text-neutral-400 inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#238852]" />
                  <span>
                    {ct.cityCountry} · {ct.headCoachName}
                  </span>
                </p>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  {ct.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GLÓRIA E BRIO — A FILOSOFIA ROBUR */}
      <section
        aria-label="Glória e Brio — A Filosofia Robur"
        className="rounded-lg bg-[#141414] border border-white/15 p-6 space-y-4"
      >
        <div className="border-b border-white/10 pb-3">
          <p className="text-[11px] font-robur-display font-bold uppercase tracking-[0.28em] text-[#238852]">
            Identidade &amp; Caráter no Tatami
          </p>
          <h2 className="text-lg font-bold text-white mt-0.5">
            GLÓRIA E BRIO — A FILOSOFIA ROBUR
          </h2>
        </div>

        <div className="space-y-3 text-sm text-neutral-300 leading-relaxed">
          <p>
            Na <strong className="text-white">Sede Vila Laura (Salvador - Bahia)</strong> e na{' '}
            <strong className="text-white">Robur Portugal</strong>{' '}
            acreditamos que a prática da arte suave se confunde com a vivência do dia a
            dia.
          </p>
          <p>
            As dificuldades, os momentos de pressão, as conquistas, as alegrias e a
            força para recomeçar fazem parte tanto da vida quanto do caminho
            percorrido no tatame.
          </p>
          <p>
            Cada treino representa uma oportunidade de crescimento. Desafio é uma
            oportunidade de evolução. Conquista é resultado de{' '}
            <strong className="text-white">
              disciplina, perseverança e caráter
            </strong>
            .
          </p>
          <p>
            A nossa visão do Jiu-Jitsu Brasileiro é a de uma arte marcial completa e
            uma poderosa ferramenta de transformação humana, capaz de desenvolver não
            apenas atletas mais preparados, mas pessoas mais fortes, confiantes e
            resilientes.
          </p>
        </div>
      </section>

      {/* MISSÃO & VALORES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section
          aria-label="Missão da Robur Jiu Jitsu"
          className="rounded-lg bg-[#141414] border border-white/15 p-5 space-y-3 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#238852]">
              <Compass className="h-4.5 w-4.5" />
              <h3 className="text-sm font-robur-display font-bold uppercase tracking-wider text-white">
                Missão
              </h3>
            </div>

            <p className="text-sm font-bold text-[#238852]">
              Desenvolvimento Humano através do Esporte.
            </p>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Promovemos a formação física, mental e emocional dos nossos alunos
              através de um ambiente profissional, acolhedor e inspirador.
            </p>

            <p className="text-xs text-neutral-300 leading-relaxed">
              Desenvolvemos corpo, mente e emoção em um ambiente acolhedor e
              profissional, cultivando valores que transformam.
            </p>
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] font-semibold text-neutral-400">
            Sede Vila Laura (Salvador - BA) &amp; Robur Portugal · Glória e Brio
          </div>
        </section>

        <section
          aria-label="Valores da Robur Jiu Jitsu"
          className="rounded-lg bg-[#141414] border border-white/15 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-[#238852]">
            <ShieldCheck className="h-4.5 w-4.5" />
            <h3 className="text-sm font-robur-display font-bold uppercase tracking-wider text-white">
              Valores
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            {ROBUR_PORTUGAL_VALUES.map((valor) => (
              <div
                key={valor}
                className="rounded-md bg-[#0B0B0B] border border-white/10 px-3 py-2 flex items-center gap-2"
              >
                <Flame className="h-3.5 w-3.5 text-[#238852] shrink-0" />
                <span className="text-xs font-semibold text-white">{valor}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
