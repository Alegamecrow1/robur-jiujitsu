import React, { useEffect, useState } from 'react';
import {
  AcademyUnit,
  AthleteProfile,
  CalendarDateTrainingOverride,
  TrainingClassSession,
  TrainingModality,
  TurmaGroupCategory,
} from '../types/robur';
import {
  analyzeCalendarDayAndCreateCheckIns,
  analyzeCalendarForCheckInCreation,
  analyzeWeekCalendarAndCreateCheckIns,
  buildCalendarWeekDays,
  CalendarDayInfo,
  canChangeDateTrainingStatus,
  canModifyTrainingSchedule,
  doesSessionRunOnDate,
  evaluateSessionCheckInAvailability,
  filterSessionsByAthleteSedeAndTurma,
  filterSessionsForDate,
  formatLocalDateIso,
  getAthleteTurmaCategory,
  getAcademyClock,
  getSessionAttendeesForDate,
  getSessionTurmaCategory,
  getVisibleConfirmedCheckInsForSede,
  isAthleteConfirmedInSession,
  PRIMARY_ADMIN_NAME,
  resolveCheckInDayForSession,
  splitSessionsByTurma,
  TrainingSessionInput,
} from '../utils/socialLogic';
import { AthleteAvatar } from './AthleteAvatar';
import { BjjBeltVisual } from './BjjBeltVisual';
import { BjjRoundTimer } from './BjjRoundTimer';
import { RoburLogo } from './RoburLogo';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Lock,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';

const TRAINING_MODALITIES: TrainingModality[] = [
  'Jiu-Jitsu Adulto',
  'Jiu-Jitsu Juvenil',
  'Jiu-Jitsu Infantil',
  'Gi (Kimono)',
  'No-Gi (Submission)',
  'Combate Livre',
  'Competição',
  'Fundamentos',
  'Open Mat',
  'Aulas Privadas',
];

export function getOfficialUnitDisplayName(unit: AcademyUnit): string {
  return unit === 'Robur Portugal'
    ? 'Robur Jiu Jitsu Portugal'
    : 'Robur Jiu Jitsu Brasil Salvador';
}

interface CheckInCelebrationPayload {
  sessionId: string;
  sessionTitle: string;
  turmaCategory: TurmaGroupCategory;
  timeRange: string;
  dayOfWeek: string;
  dateLabel: string;
  weekdayLabel: string;
  sedeTitle: string;
  instructorName: string;
  confirmedAt: string;
}

interface TatameScheduleViewProps {
  sessions: TrainingClassSession[];
  currentAthlete: AthleteProfile;
  dateOverrides?: Record<string, CalendarDateTrainingOverride>;
  onToggleCheckIn: (sessionId: string, dateIso?: string) => Promise<void>;
  onSetDateTrainingStatus?: (
    dateIso: string,
    hasTraining: boolean,
    note?: string
  ) => { ok: boolean; error?: string };
  onSaveSession: (input: TrainingSessionInput) => {
    ok: boolean;
    error?: string;
  };
  onDeleteSession?: (sessionId: string) => {
    ok: boolean;
    error?: string;
  };
  compactFeedMode?: boolean;
  onOpenFullScheduleTab?: () => void;
  onInspectAthlete?: (athleteId: string) => void;
}

export const TatameScheduleView: React.FC<TatameScheduleViewProps> = ({
  sessions,
  currentAthlete,
  dateOverrides = {},
  onToggleCheckIn,
  onSetDateTrainingStatus,
  onSaveSession,
  onDeleteSession,
  compactFeedMode = false,
  onOpenFullScheduleTab,
  onInspectAthlete,
}) => {
  const [now, setNow] = useState<Date>(() => getAcademyClock(currentAthlete.unit));
  const [weekOffset, setWeekOffset] = useState<number>(0);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    formatLocalDateIso(getAcademyClock(currentAthlete.unit))
  );
  const [viewMode, setViewMode] = useState<'calendar_by_day' | 'turmas_grade'>(
    'calendar_by_day'
  );

  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>(
    undefined
  );

  // Check-in Celebration Animation state ("ao fazer o chekin tem uma animação")
  const [celebrationData, setCelebrationData] =
    useState<CheckInCelebrationPayload | null>(null);
  const [recentlyAnimatedSessionId, setRecentlyAnimatedSessionId] = useState<
    string | null
  >(null);

  // Live clock tick every 15 seconds so time cutoffs update automatically
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(getAcademyClock(currentAthlete.unit));
    }, 15000);
    return () => window.clearInterval(interval);
  }, [currentAthlete.unit]);

  // Auto-close the celebration overlay after 3.4 seconds
  useEffect(() => {
    if (!celebrationData) return;
    const timer = window.setTimeout(() => {
      setCelebrationData(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [celebrationData]);

  const canManageSchedule = canModifyTrainingSchedule(currentAthlete);
  // Strictly ONLY Alessandro Martins can change whether a date will have training or not
  const isAlessandroMartins = canChangeDateTrainingStatus(currentAthlete);

  // Strictly locked to the athlete's registered Sede AND the athlete's own Turma ("se eu for da turma adulta, só vai aparecer da turma adulta. Se eu for juvenil, só vai aparecer")
  const activeSedeUnit: AcademyUnit = currentAthlete.unit;
  const isSedePortugal = activeSedeUnit === 'Robur Portugal';
  const officialSedeName = getOfficialUnitDisplayName(activeSedeUnit);
  const activeTurmaCategory: TurmaGroupCategory =
    getAthleteTurmaCategory(currentAthlete);
  const isJuvenilTurmaAthlete = activeTurmaCategory === 'Turma Juvenil';
  const chosenClassLabel = currentAthlete.trainingClass ? `Turma ${currentAthlete.trainingClass}` : activeTurmaCategory;

  // Form states for Admin adding or editing a training session by analyzing Calendar + Weekday + Horário
  const [formCalendarDateIso, setFormCalendarDateIso] = useState<string>(() =>
    formatLocalDateIso(new Date())
  );
  const [formTurmaCategory, setFormTurmaCategory] =
    useState<TurmaGroupCategory>(activeTurmaCategory);
  const [formTitle, setFormTitle] = useState<string>('');
  const [formUnit, setFormUnit] = useState<AcademyUnit>(activeSedeUnit);
  const [formTimeRange, setFormTimeRange] = useState<string>(
    isJuvenilTurmaAthlete ? '18:00 às 19:00' : '19:00 às 20:30'
  );
  const [formDayOfWeek, setFormDayOfWeek] = useState<string>('Segunda a Sexta');
  const [formModality, setFormModality] = useState<TrainingModality>(
    isJuvenilTurmaAthlete ? 'Jiu-Jitsu Juvenil' : 'Jiu-Jitsu Adulto'
  );
  const [formInstructorName, setFormInstructorName] = useState<string>(
    isSedePortugal
      ? 'Mestre Marcos Nunes'
      : 'Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)'
  );
  const [formInstructorBelt, setFormInstructorBelt] = useState<string>(
    isSedePortugal ? 'Professor Responsável' : 'Fundador da Robur Jiu Jitsu'
  );
  const [formFocusTopic, setFormFocusTopic] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [statusFeedback, setStatusFeedback] = useState<string>('');

  // ONLY display the check-in sessions belonging to the active Sede AND the athlete's own Turma
  const sedeSessions = filterSessionsByAthleteSedeAndTurma(
    sessions,
    activeSedeUnit,
    activeTurmaCategory
  );
  const { turmaJuvenilSessions, turmaAdultaSessions } =
    splitSessionsByTurma(sedeSessions);

  // Build the 7 calendar days for the current week offset
  const weekDays: CalendarDayInfo[] = buildCalendarWeekDays(now, weekOffset);
  const todayIso = formatLocalDateIso(now);
  const currentTimeFormatted = `${String(now.getHours()).padStart(
    2,
    '0'
  )}:${String(now.getMinutes()).padStart(2, '0')}`;

  // Analyze the selected calendar date, its weekday, and its horarios to create the daily check-in slots exclusively for the athlete's Turma
  const selectedDayAnalysis = React.useMemo(
    () =>
      analyzeCalendarDayAndCreateCheckIns(
        sedeSessions,
        activeSedeUnit,
        selectedDateIso,
        now,
        dateOverrides,
        activeTurmaCategory
      ),
    [
      sedeSessions,
      activeSedeUnit,
      selectedDateIso,
      now,
      dateOverrides,
      activeTurmaCategory,
    ]
  );

  // Analyze all 7 days of the week in the calendar to create daily check-in plans separated by weekday and horario for the athlete's Turma
  const weeklyCalendarAnalyses = React.useMemo(
    () =>
      analyzeWeekCalendarAndCreateCheckIns(
        sedeSessions,
        activeSedeUnit,
        now,
        weekOffset,
        dateOverrides,
        activeTurmaCategory
      ),
    [
      sedeSessions,
      activeSedeUnit,
      now,
      weekOffset,
      dateOverrides,
      activeTurmaCategory,
    ]
  );

  // Resolve active CalendarDayInfo for the selected date
  const selectedDayInfo: CalendarDayInfo = selectedDayAnalysis.dayInfo;

  const selectedDateOverride = dateOverrides[selectedDateIso];
  const isSelectedDateSuspended =
    selectedDateOverride && selectedDateOverride.hasTraining === false;

  // Sessions running on the currently selected calendar date for the athlete's Turma
  const selectedDaySessions = filterSessionsForDate(
    sedeSessions,
    activeSedeUnit,
    selectedDateIso,
    dateOverrides,
    activeTurmaCategory
  );
  const selectedDayTurmas = splitSessionsByTurma(selectedDaySessions);

  // Visible check-ins saved for this sede and the athlete's Turma (both on the selected date and across all active dates)
  const visibleCheckInsOnSelectedDate = getVisibleConfirmedCheckInsForSede(
    sedeSessions,
    activeSedeUnit,
    selectedDateIso,
    activeTurmaCategory
  );
  const allVisibleCheckInsForSede = getVisibleConfirmedCheckInsForSede(
    sedeSessions,
    activeSedeUnit,
    undefined,
    activeTurmaCategory
  );

  const applyCalendarAnalysisToForm = (
    targetDateIso: string,
    targetTurma: TurmaGroupCategory
  ) => {
    const blueprint = analyzeCalendarForCheckInCreation(
      targetDateIso,
      activeSedeUnit,
      targetTurma,
      now
    );
    setFormCalendarDateIso(targetDateIso);
    setFormTurmaCategory(targetTurma);
    setFormUnit(activeSedeUnit);
    setFormTitle(blueprint.title);
    setFormTimeRange(blueprint.timeRange);
    setFormDayOfWeek(blueprint.dayOfWeek);
    setFormModality(blueprint.modality);
    setFormInstructorName(blueprint.instructorName);
    setFormInstructorBelt(blueprint.instructorBelt);
    setFormFocusTopic(blueprint.focusTopic);
  };

  const triggerCheckInWithAnimation = async (
    session: TrainingClassSession,
    activeDayInfo: CalendarDayInfo
  ) => {
    const dateIso = activeDayInfo.dateIso;
    const alreadyConfirmed = isAthleteConfirmedInSession(
      session,
      currentAthlete,
      dateIso
    );

    // One-way confirmation to GO ("so tem o cheking da pessoa ir não tem de não ir")
    if (!alreadyConfirmed) {
      try { await onToggleCheckIn(session.id, dateIso); }
      catch { setStatusFeedback('Não foi possível salvar o check-in. Volte à tela principal e tente novamente.'); return; }
    }

    const turmaCat = getSessionTurmaCategory(session);
    const timestampStr = `${activeDayInfo.fullDateLabel} às ${currentTimeFormatted}`;

    setRecentlyAnimatedSessionId(session.id);
    setCelebrationData({
      sessionId: session.id,
      sessionTitle: session.title,
      turmaCategory: turmaCat,
      timeRange: session.timeRange,
      dayOfWeek: session.dayOfWeek,
      dateLabel: activeDayInfo.fullDateLabel,
      weekdayLabel: activeDayInfo.weekdayFull,
      sedeTitle: officialSedeName,
      instructorName: session.instructorName,
      confirmedAt: timestampStr,
    });
    setStatusFeedback(
      `Check-in confirmado e guardado! @${currentAthlete.handle} vai ao treino de ${session.title} (${activeDayInfo.weekdayFull} · ${activeDayInfo.fullDateLabel}) em ${officialSedeName}.`
    );
  };

  const handleAlessandroDateToggle = (hasTraining: boolean) => {
    if (!onSetDateTrainingStatus) return;
    const res = onSetDateTrainingStatus(
      selectedDateIso,
      hasTraining,
      hasTraining
        ? `Treino confirmado para ${selectedDayInfo.fullDateLabel} por Alessandro Martins.`
        : `Treino suspenso em ${selectedDayInfo.fullDateLabel} por Alessandro Martins.`
    );
    if (!res.ok) {
      setStatusFeedback(
        res.error ||
          'Apenas Alessandro Martins pode mudar se a data vai ter treino ou não.'
      );
      return;
    }
    setStatusFeedback(
      hasTraining
        ? `Alessandro Martins definiu: VAI TER TREINO na data ${selectedDayInfo.fullDateLabel} (${selectedDayInfo.weekdayFull})!`
        : `Alessandro Martins definiu: NÃO VAI TER TREINO na data ${selectedDayInfo.fullDateLabel} (${selectedDayInfo.weekdayFull}).`
    );
    setTimeout(() => setStatusFeedback(''), 5000);
  };

  const openAddSessionModal = (
    initialDateIso: string = selectedDateIso,
    initialTurma: TurmaGroupCategory = 'Turma Adulta'
  ) => {
    if (!canManageSchedule) return;
    setEditingSessionId(undefined);
    applyCalendarAnalysisToForm(initialDateIso, initialTurma);
    setFormError('');
    setIsEditorOpen(true);
  };

  const openEditSessionModal = (session: TrainingClassSession) => {
    if (!canManageSchedule) return;
    setEditingSessionId(session.id);
    setFormCalendarDateIso(selectedDateIso);
    setFormTurmaCategory(getSessionTurmaCategory(session));
    setFormUnit(activeSedeUnit);
    setFormTitle(session.title);
    setFormTimeRange(session.timeRange);
    setFormDayOfWeek(session.dayOfWeek);
    setFormModality(session.modality);
    setFormInstructorName(session.instructorName);
    setFormInstructorBelt(session.instructorBelt);
    setFormFocusTopic(session.focusTopic);
    setFormError('');
    setIsEditorOpen(true);
  };

  const handleSubmitSessionForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const result = onSaveSession({
      id: editingSessionId,
      title: formTitle,
      unit: activeSedeUnit,
      timeRange: formTimeRange,
      dayOfWeek: formDayOfWeek,
      modality: formModality,
      turmaCategory: formTurmaCategory,
      instructorName: formInstructorName,
      instructorBelt: formInstructorBelt,
      focusTopic: formFocusTopic,
    });

    if (!result.ok) {
      setFormError(
        result.error ||
          'Apenas o Administrador pode adicionar ou alterar treinos.'
      );
      return;
    }

    const targetUnitName = getOfficialUnitDisplayName(activeSedeUnit);
    setStatusFeedback(
      editingSessionId
        ? `Treino atualizado em ${targetUnitName} por @${currentAthlete.handle}!`
        : `Novo treino adicionado em ${targetUnitName}!`
    );
    setIsEditorOpen(false);
    setTimeout(() => setStatusFeedback(''), 4500);
  };

  const handleDeleteCurrentEditingSession = () => {
    if (!editingSessionId || !onDeleteSession) return;
    setFormError('');
    const result = onDeleteSession(editingSessionId);
    if (!result.ok) {
      setFormError(
        result.error || 'Apenas o Administrador pode remover um treino.'
      );
      return;
    }
    setStatusFeedback(
      `Treino removido da grade oficial de ${getOfficialUnitDisplayName(
        formUnit
      )}.`
    );
    setIsEditorOpen(false);
    setTimeout(() => setStatusFeedback(''), 4500);
  };

  const renderSessionCard = (
    session: TrainingClassSession,
    explicitDayInfo?: CalendarDayInfo
  ) => {
    const resolved = explicitDayInfo
      ? {
          dayInfo: explicitDayInfo,
          runsOnSelectedDay: doesSessionRunOnDate(
            session,
            explicitDayInfo.dateIso,
            dateOverrides
          ),
        }
      : resolveCheckInDayForSession(
          session,
          selectedDayInfo,
          weekDays,
          now,
          dateOverrides
        );

    const activeDayInfo = resolved.dayInfo;
    const dateIso = activeDayInfo.dateIso;
    const isConfirmed = isAthleteConfirmedInSession(
      session,
      currentAthlete,
      dateIso
    );
    const attendeesForDay = getSessionAttendeesForDate(session, dateIso);
    const visibleAttendees = attendeesForDay;

    const availability = evaluateSessionCheckInAvailability(
      session,
      dateIso,
      now,
      dateOverrides
    );
    const turmaCategory = getSessionTurmaCategory(session);
    const isJuvenilTurma = turmaCategory === 'Turma Juvenil';
    const isJustAnimated = recentlyAnimatedSessionId === session.id;

    const defaultScheduleFooter =
      session.officialScheduleNote ||
      (isSedePortugal
        ? `Horário oficial da sua sede: ${session.dayOfWeek} · ${session.timeRange} · Mestre Marcos Nunes · Robur Jiu Jitsu Portugal`
        : `Horário oficial da sua sede: ${session.dayOfWeek} · ${session.timeRange} · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu) · Robur Jiu Jitsu Brasil Salvador - Bahia`);

    return (
      <div
        key={`${session.id}-${dateIso}`}
        data-testid={`checkin-card-${session.id}`}
        className={`rounded-lg bg-[#0B0B0B] border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all duration-300 ${
          isConfirmed
            ? 'border-[#238852] shadow-[0_0_26px_rgba(35,136,82,0.32)] ring-1 ring-emerald-400/50'
            : !availability.canCheckIn
            ? 'border-rose-500/35 opacity-95'
            : isJuvenilTurma
            ? 'border-emerald-500/35 hover:border-[#238852]'
            : 'border-amber-500/35 hover:border-amber-400/60'
        }`}
      >
        <div className="space-y-3">
          {/* Top Row: Sede Exclusiva + Turma Badge + Days & Time + Availability + Admin Edit */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-bold text-[11px] ${
                  isSedePortugal
                    ? 'bg-emerald-950/90 text-emerald-300 border border-[#238852]/60'
                    : 'bg-amber-950/90 text-amber-300 border border-amber-500/50'
                }`}
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{officialSedeName}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-bold text-[11px] uppercase tracking-wider ${
                  isJuvenilTurma
                    ? 'bg-[#238852]/25 text-emerald-300 border border-[#238852]/60'
                    : 'bg-amber-900/40 text-amber-300 border border-amber-500/50'
                }`}
              >
                <span>
                  {isJuvenilTurma
                    ? '1º Turma Juvenil / Infantil'
                    : '2º Turma Adulta'}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#141414] border border-white/15 text-[11px] font-bold text-white">
                <Calendar className="h-3 w-3 text-[#238852]" />
                <span>
                  {session.dayOfWeek} · {session.timeRange}
                </span>
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#141414] border border-[#238852]/40 text-[11px] font-semibold text-emerald-300">
                <span>
                  Data do Check-in: {activeDayInfo.weekdayShort} (
                  {activeDayInfo.fullDateLabel})
                </span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold border ${
                  availability.status === 'encerrado'
                    ? 'bg-rose-950/80 text-rose-200 border-rose-500/50'
                    : availability.status === 'em_andamento'
                    ? 'bg-emerald-950/90 text-emerald-200 border-emerald-400 animate-pulse'
                    : 'bg-[#238852]/20 text-emerald-300 border-[#238852]/60'
                }`}
              >
                {availability.status === 'encerrado' ? (
                  <Lock className="h-3 w-3 text-rose-400 shrink-0" />
                ) : (
                  <Clock className="h-3 w-3 text-emerald-400 shrink-0" />
                )}
                <span>{availability.statusLabel}</span>
              </span>

              {canManageSchedule && (
                <button
                  type="button"
                  onClick={() => openEditSessionModal(session)}
                  aria-label={`Editar treino ${session.title}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#141414] hover:bg-white/10 border border-white/15 text-[11px] font-semibold text-neutral-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Edit3 className="h-3 w-3 text-[#238852]" />
                  <span>Editar</span>
                </button>
              )}
            </div>
          </div>

          {/* Exact Modality Title, Tagline, Schedule Line & Description */}
          <div className="space-y-1">
            <h4 className="text-base sm:text-lg font-extrabold text-white">
              {session.title}
            </h4>
            {session.tagline && (
              <p className="text-xs font-semibold text-emerald-300">
                {session.tagline}
              </p>
            )}
            <p className="text-xs font-mono font-bold text-amber-300">
              {session.dayOfWeek} · {session.timeRange}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
            {session.focusTopic}
          </p>

          {/* Official Footer Line Requested by User */}
          <div className="rounded-md bg-[#141414] border border-white/10 px-3 py-2 text-xs text-neutral-300 font-medium">
            {defaultScheduleFooter}
          </div>

          {/* Inline Animated Confirmation Banner when Checked In */}
          {isConfirmed && (
            <div
              data-testid={`checkin-saved-badge-${session.id}`}
              className={`rounded-md bg-gradient-to-r from-[#0C2617] via-[#165B36]/80 to-[#0C2617] border border-emerald-400/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-[0_0_20px_rgba(35,136,82,0.3)] ${
                isJustAnimated ? 'animate-pulse' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-300 shrink-0" />
                <span className="text-xs font-extrabold text-white">
                  CHECK-IN GUARDADO: Você confirmou que VAI ao treino de{' '}
                  {session.title} ({activeDayInfo.shortDateLabel})! 🥋
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#0B0B0B]/80 border border-emerald-400/60 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Presença Confirmada · Sem Opção de Não Ir
              </span>
            </div>
          )}

          {/* PROMINENT SAVED & VISIBLE CHECK-IN ROSTER: Everyone Can See Who Checked In */}
          <div
            data-testid={`checkin-roster-${session.id}`}
            className={`rounded-md border p-3 space-y-2.5 transition-all ${
              visibleAttendees.length > 0
                ? 'bg-[#102318]/90 border-[#238852]/80'
                : 'bg-[#141414] border-white/15'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                <Users className="h-4 w-4 text-[#238852]" />
                <span>
                  Atletas que Confirmaram que Vão ({visibleAttendees.length}) —
                  Guardado &amp; Visível para Todos
                </span>
              </span>
              {isConfirmed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#238852] text-[11px] font-bold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Teu Check-in Está Guardado 🥋</span>
                </span>
              )}
            </div>

            {visibleAttendees.length === 0 ? (
              <p className="text-xs text-neutral-400">
                Ainda ninguém confirmou presença para {session.title} em{' '}
                {activeDayInfo.fullDateLabel}. Faça o seu check-in abaixo para
                guardar a sua ida ao treino e ficar visível para toda a sua
                sede!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visibleAttendees.map((att, idx) => (
                  <button
                    key={`${session.id}-${dateIso}-${att.athleteId}-${idx}`}
                    type="button"
                    onClick={() => onInspectAthlete?.(att.athleteId)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#0B0B0B] hover:border-[#238852] border border-[#238852]/60 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AthleteAvatar
                        src={att.athleteAvatar}
                        name={att.athleteName}
                        handle={att.athleteHandle}
                        sizeClass="h-8 w-8"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {att.athleteName}{' '}
                          <span className="text-emerald-400 font-semibold">
                            (@{att.athleteHandle})
                          </span>
                        </p>
                        <p className="text-[11px] text-neutral-300 truncate">
                          Faixa {att.athleteBelt} · Guardado em{' '}
                          {att.confirmedAt}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded bg-[#238852] text-[10px] font-bold text-white">
                      Vai ao Treino ✓
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Confirm Check-In Action — ONE-WAY ONLY ("so tem o cheking da pessoa ir não tem de não ir") */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-neutral-300">
            <ShieldCheck className="h-4 w-4 text-[#238852] shrink-0" />
            <span>
              Sede: <strong className="text-white">{officialSedeName}</strong> ·
              Dia:{' '}
              <strong className="text-white">
                {activeDayInfo.weekdayFull} ({activeDayInfo.fullDateLabel})
              </strong>{' '}
              · Limite:{' '}
              <strong className="text-emerald-300">
                {availability.endFormatted}
              </strong>
            </span>
          </div>

          {isConfirmed ? (
            <button
              type="button"
              data-testid={`checkin-btn-${session.id}`}
              onClick={() =>
                triggerCheckInWithAnimation(session, activeDayInfo)
              }
              className="robur-btn-glow min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs sm:text-sm font-extrabold bg-[#165B36] text-white border-2 border-emerald-400 shadow-[0_0_22px_rgba(35,136,82,0.55)] cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>
                Check-in Guardado: Eu Vou ({activeDayInfo.shortDateLabel}) ✓
              </span>
            </button>
          ) : !availability.canCheckIn ? (
            <button
              type="button"
              disabled={true}
              data-testid={`checkin-btn-${session.id}`}
              aria-label={`Check-in bloqueado para ${session.title} em ${activeDayInfo.fullDateLabel}`}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-bold bg-rose-950/70 text-rose-200 border border-rose-500/50 cursor-not-allowed whitespace-nowrap"
            >
              <Lock className="h-4 w-4 text-rose-400 shrink-0" />
              <span>
                {availability.isSuspendedByAlessandro
                  ? 'Sem Treino nesta Data (Suspenso por Alessandro Martins)'
                  : `Horário Passou (${availability.endFormatted}) · Check-in Encerrado`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              data-testid={`checkin-btn-${session.id}`}
              onClick={() =>
                triggerCheckInWithAnimation(session, activeDayInfo)
              }
              className="robur-btn-glow min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-md text-xs sm:text-sm font-extrabold bg-[#238852] hover:bg-[#165B36] text-white border border-emerald-400/60 transition-all cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Fazer Check-in: Eu Vou ({activeDayInfo.weekdayShort} ·{' '}
                {activeDayInfo.shortDateLabel})
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label={`Check-in Exclusivo da Sua Sede: ${officialSedeName}`}
      className="space-y-4"
    >
      {/* CELEBRATION OVERLAY ANIMATION WHEN CHECKING IN ("ao fazer o chekin tem uma animação") */}
      {celebrationData && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="checkin-celebration-animation"
          aria-label="Animação de Check-in Confirmado e Guardado"
          onClick={() => setCelebrationData(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl bg-gradient-to-b from-[#0D2618] via-[#111814] to-[#0B0B0B] border-2 border-emerald-400 p-6 text-center space-y-4 shadow-[0_0_60px_rgba(35,136,82,0.65)]"
          >
            {/* Glowing Emerald Pulse Ring + Official Robur Shield */}
            <div className="relative mx-auto flex items-center justify-center py-1">
              <div className="relative inline-flex items-center justify-center rounded-xl bg-[#0B0B0B] border-2 border-emerald-400 p-2.5 shadow-[0_0_30px_rgba(35,136,82,0.85)]">
                <RoburLogo size="sm" />
              </div>
            </div>

            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#238852] text-xs font-extrabold uppercase tracking-widest text-white shadow">
                <Sparkles className="h-3.5 w-3.5" />
                <span>OSS! CHECK-IN CONFIRMADO &amp; GUARDADO 🥋</span>
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold text-white pt-1">
                Presença Confirmada: Você Vai ao Treino!
              </h3>
              <p className="text-xs text-emerald-300 font-semibold">
                {celebrationData.sedeTitle} · {celebrationData.turmaCategory}
              </p>
            </div>

            {/* Athlete Identity & Belt Badge */}
            <div className="rounded-xl bg-[#0B0B0B]/90 border border-[#238852]/70 p-3.5 space-y-2.5 text-left">
              <div className="flex items-center gap-3">
                <AthleteAvatar
                  src={currentAthlete.avatar}
                  name={currentAthlete.name}
                  handle={currentAthlete.handle}
                  sizeClass="h-11 w-11"
                />
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-white truncate">
                    {currentAthlete.name}
                  </p>
                  <p className="text-xs text-emerald-400 font-semibold truncate">
                    @{currentAthlete.handle} · {officialSedeName}
                  </p>
                </div>
              </div>
              <BjjBeltVisual
                belt={currentAthlete.belt}
                stripes={currentAthlete.stripes}
                size="sm"
              />
            </div>

            {/* Training Session Details Saved */}
            <div className="rounded-xl bg-[#141414] border border-white/15 p-3.5 text-left space-y-1.5 text-xs">
              <p className="text-white font-extrabold text-sm">
                {celebrationData.sessionTitle}
              </p>
              <p className="text-amber-300 font-mono font-bold">
                {celebrationData.weekdayLabel} ({celebrationData.dateLabel}) ·{' '}
                {celebrationData.timeRange}
              </p>
              <p className="text-neutral-300">
                Responsável:{' '}
                <strong className="text-white">
                  {celebrationData.instructorName}
                </strong>
              </p>
              <p className="text-emerald-300 font-semibold pt-1 border-t border-white/10">
                ✓ Check-in guardado na lista oficial — todos da sua sede já
                podem ver que você fez check-in!
              </p>
            </div>

            <button
              type="button"
              data-testid="close-checkin-animation-btn"
              onClick={() => setCelebrationData(null)}
              className="robur-btn-glow w-full py-2.5 px-4 rounded-lg bg-[#238852] hover:bg-[#165B36] text-xs sm:text-sm font-extrabold text-white border border-emerald-300 cursor-pointer"
            >
              Ver Meu Check-in Guardado na Lista · Oss!
            </button>
          </div>
        </div>
      )}

      {/* Main Header Card — Strictly Exclusive to Athlete's Sede */}
      <div className="rounded-lg bg-[#141414] border border-[#238852]/60 p-4 sm:p-5 space-y-4 shadow-lg">
        <div className="flex flex-col gap-3.5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-robur-display font-bold uppercase tracking-[0.16em] text-emerald-400">
              <CalendarCheck className="h-4 w-4 text-[#238852] shrink-0" />
              <span>
                {isSedePortugal
                  ? 'Grade Exclusiva da Sua Sede · Mestre Marcos Nunes'
                  : 'Grade Exclusiva da Sua Sede · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)'}
              </span>
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-white">
              {isSedePortugal
                ? 'MODALIDADES & TEMPO DE TREINO — PORTUGAL (EUROPA)'
                : 'MODALIDADES & TEMPO DE TREINO — SALVADOR, BAHIA (BRASIL)'}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-200">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#238852]/25 border border-[#238852] font-bold text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                <span>
                  {isSedePortugal
                    ? 'Sede Fixa: Robur Portugal'
                    : 'Sede Fixa: Salvador - Bahia'}
                </span>
              </span>
              <span
                data-testid="active-athlete-turma-badge"
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-bold ${
                  isJuvenilTurmaAthlete
                    ? 'bg-emerald-950/90 border border-emerald-400 text-emerald-300'
                    : 'bg-amber-950/90 border border-amber-400 text-amber-300'
                }`}
              >
                <span>
                  Sua Turma Exclusiva: {chosenClassLabel}
                </span>
              </span>
              <span className="text-neutral-300">
                Exibindo exclusivamente os treinos da sua{' '}
                <strong className="text-white">{activeTurmaCategory}</strong> na
                sua sede (<strong className="text-white">{officialSedeName}</strong>
                ). Só existe check-in para confirmar que você{' '}
                <strong className="text-emerald-300">VAI ao treino</strong> (não
                existe opção de não ir) — ao confirmar, exibe animação, guarda o
                registro e mostra a todos quem fez!
              </span>
            </div>
          </div>

          {/* Live Clock & Total Saved Check-ins Counter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-md bg-[#0B0B0B] border border-white/15 px-3.5 py-2.5 text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Relógio Oficial Agora
              </p>
              <p className="text-sm font-mono font-bold text-emerald-400 tabular-nums mt-0.5 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#238852]" />
                <span>
                  {todayIso.split('-').reverse().join('/')} ·{' '}
                  {currentTimeFormatted}
                </span>
              </p>
            </div>

            <div className="rounded-md bg-[#0B0B0B] border border-[#238852]/60 px-3.5 py-2.5 text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 truncate">
                Check-ins Guardados ({officialSedeName} · {activeTurmaCategory})
              </p>
              <p className="text-sm font-bold text-white tabular-nums mt-0.5">
                {visibleCheckInsOnSelectedDate.length > 0
                  ? `${visibleCheckInsOnSelectedDate.length} confirmado(s) no dia`
                  : `${allVisibleCheckInsForSede.length} guardado(s) na turma`}
              </p>
            </div>
          </div>
        </div>

        {/* EXCLUSIVE CONTROL: ONLY ALESSANDRO MARTINS CAN CHANGE IF A DATE HAS TRAINING OR NOT */}
        <div
          data-testid="date-training-status-banner"
          className={`rounded-lg border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isSelectedDateSuspended
              ? 'bg-rose-950/60 border-rose-500/60'
              : 'bg-[#0B0B0B] border-[#238852]/60'
          }`}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#238852]/20 border border-[#238852] text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <ShieldAlert className="h-3.5 w-3.5 text-[#238852]" />
                <span>Permissão Exclusiva: Apenas {PRIMARY_ADMIN_NAME}</span>
              </span>
              <span
                className={`text-xs font-extrabold ${
                  isSelectedDateSuspended ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {isSelectedDateSuspended
                  ? `STATUS DE ${selectedDayInfo.fullDateLabel} (${selectedDayInfo.weekdayFull.toUpperCase()}): NÃO VAI TER TREINO`
                  : `STATUS DE ${selectedDayInfo.fullDateLabel} (${selectedDayInfo.weekdayFull.toUpperCase()}): VAI TER TREINO NORMAL`}
              </span>
            </div>
            <p className="text-xs text-neutral-300">
              {isAlessandroMartins ? (
                <>
                  Olá <strong className="text-white">Alessandro Martins</strong>
                  : apenas você pode mudar se a data{' '}
                  <strong className="text-white">
                    {selectedDayInfo.fullDateLabel} ({selectedDayInfo.weekdayFull}
                    )
                  </strong>{' '}
                  vai ter treino ou não.
                </>
              ) : (
                <>
                  Apenas{' '}
                  <strong className="text-white">Alessandro Martins</strong> pode
                  mudar se a data{' '}
                  <strong className="text-white">
                    {selectedDayInfo.fullDateLabel} ({selectedDayInfo.weekdayFull}
                    )
                  </strong>{' '}
                  vai ter treino ou não.
                  {selectedDateOverride && (
                    <span className="text-emerald-300 font-semibold">
                      {' '}
                      (Atualizado por {selectedDateOverride.updatedBy} em{' '}
                      {selectedDateOverride.updatedAt})
                    </span>
                  )}
                </>
              )}
            </p>
          </div>

          {isAlessandroMartins ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="alessandro-enable-date-training-btn"
                onClick={() => handleAlessandroDateToggle(true)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  !isSelectedDateSuspended
                    ? 'bg-[#238852] text-white border border-emerald-300 shadow-[0_0_14px_rgba(35,136,82,0.4)]'
                    : 'bg-[#141414] hover:bg-[#238852]/30 text-neutral-200 border border-white/20'
                }`}
              >
                ✓ Vai Ter Treino ({selectedDayInfo.shortDateLabel})
              </button>
              <button
                type="button"
                data-testid="alessandro-disable-date-training-btn"
                onClick={() => handleAlessandroDateToggle(false)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  isSelectedDateSuspended
                    ? 'bg-rose-700 text-white border border-rose-300 shadow-[0_0_14px_rgba(225,29,72,0.4)]'
                    : 'bg-[#141414] hover:bg-rose-950/70 text-rose-200 border border-rose-500/40'
                }`}
              >
                ✕ Não Vai Ter Treino ({selectedDayInfo.shortDateLabel})
              </button>
            </div>
          ) : (
            <div className="shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141414] border border-white/15 text-[11px] font-semibold text-neutral-300">
                <Lock className="h-3.5 w-3.5 text-amber-400" />
                <span>Somente Alessandro Martins Altera a Data</span>
              </span>
            </div>
          )}
        </div>

        {/* GLOBAL SAVED & VISIBLE CHECK-INS BOARD FOR THIS SEDE & TURMA */}
        <div
          data-testid="visible-checkins-board"
          className="rounded-lg bg-[#0B0B0B] border border-[#238852]/60 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#238852]" />
              <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white">
                Check-ins Guardados · Quem Confirmou que Vai ({officialSedeName} ·{' '}
                {activeTurmaCategory})
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-emerald-300">
              {allVisibleCheckInsForSede.length} check-in(s) guardado(s) e
              visível(is) na sua {activeTurmaCategory}
            </span>
          </div>

          {allVisibleCheckInsForSede.length === 0 ? (
            <p className="text-xs text-neutral-400">
              Nenhum atleta confirmou ida ao treino ainda na sua{' '}
              <strong className="text-white">{activeTurmaCategory}</strong> em{' '}
              {officialSedeName}. Quando alguém clica em{' '}
              <strong className="text-white">Fazer Check-in: Eu Vou</strong>, a
              animação aparece, o check-in fica guardado e todos veem aqui quem
              fez!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {allVisibleCheckInsForSede.map((rec, idx) => (
                <button
                  key={`global-checkin-${rec.sessionId}-${rec.attendee.athleteId}-${idx}`}
                  type="button"
                  onClick={() => onInspectAthlete?.(rec.attendee.athleteId)}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-[#141414] hover:border-[#238852] border border-[#238852]/60 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AthleteAvatar
                      src={rec.attendee.athleteAvatar}
                      name={rec.attendee.athleteName}
                      handle={rec.attendee.athleteHandle}
                      sizeClass="h-8 w-8"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {rec.attendee.athleteName}{' '}
                        <span className="text-emerald-400">
                          (@{rec.attendee.athleteHandle})
                        </span>
                      </p>
                      <p className="text-[11px] text-amber-300 font-semibold truncate">
                        {rec.turmaCategory}: {rec.sessionTitle}
                      </p>
                      <p className="text-[10px] text-neutral-400 truncate">
                        Faixa {rec.attendee.athleteBelt} · Guardado em{' '}
                        {rec.attendee.confirmedAt}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded bg-[#238852] text-[10px] font-bold text-white">
                    Vai ✓
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Calendar Strip (7 Days of the Week with Dates + Date Picker + View Mode Toggle) */}
        <div className="pt-3 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev - 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0B0B0B] hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-200 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 text-[#238852]" />
                <span>Semana Anterior</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setWeekOffset(0);
                  setSelectedDateIso(todayIso);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#238852]/20 hover:bg-[#238852]/30 border border-[#238852] text-xs font-bold text-emerald-300 cursor-pointer"
              >
                <Calendar className="h-3.5 w-3.5 text-[#238852]" />
                <span>Hoje ({todayIso.split('-').reverse().join('/')})</span>
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((prev) => prev + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0B0B0B] hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-200 cursor-pointer"
              >
                <span>Próxima Semana</span>
                <ChevronRight className="h-3.5 w-3.5 text-[#238852]" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="checkin-calendar-date-input"
                className="inline-flex items-center gap-1.5 text-xs text-neutral-300 bg-[#0B0B0B] border border-white/15 rounded px-2.5 py-1"
              >
                <span className="text-[11px] font-semibold text-neutral-400">
                  Escolher Data:
                </span>
                <input
                  id="checkin-calendar-date-input"
                  type="date"
                  value={selectedDateIso}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDateIso(e.target.value);
                    }
                  }}
                  aria-label="Selecionar data no calendário para check-in"
                  className="bg-transparent text-xs font-mono font-bold text-white focus:outline-none cursor-pointer"
                />
              </label>

              <div className="inline-flex rounded-md bg-[#0B0B0B] p-0.5 border border-white/15">
                <button
                  type="button"
                  onClick={() => setViewMode('calendar_by_day')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    viewMode === 'calendar_by_day'
                      ? 'bg-[#238852] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Por Dia do Calendário &amp; Horário ({selectedDayInfo.shortDateLabel})
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('turmas_grade')}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                    viewMode === 'turmas_grade'
                      ? 'bg-[#238852] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Grade Completa da Sua {activeTurmaCategory}
                </button>
              </div>
            </div>
          </div>

          {/* 7-Day Calendar Selector Grid */}
          <div
            role="tablist"
            aria-label="Dias da Semana no Calendário"
            className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
          >
            {weekDays.map((day) => {
              const dayOverride = dateOverrides[day.dateIso];
              const isDaySuspended =
                dayOverride && dayOverride.hasTraining === false;
              const daySessions = filterSessionsForDate(
                sedeSessions,
                activeSedeUnit,
                day.dateIso,
                dateOverrides,
                activeTurmaCategory
              );
              const isSelected = day.dateIso === selectedDateIso;
              const openCount = daySessions.filter(
                (s) =>
                  evaluateSessionCheckInAvailability(
                    s,
                    day.dateIso,
                    now,
                    dateOverrides
                  ).canCheckIn
              ).length;
              const checkInsOnDay = getVisibleConfirmedCheckInsForSede(
                sedeSessions,
                activeSedeUnit,
                day.dateIso,
                activeTurmaCategory
              ).length;

              return (
                <button
                  key={day.dateIso}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedDateIso(day.dateIso);
                  }}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected
                      ? 'bg-[#238852]/25 border-[#238852] shadow-[0_0_16px_rgba(35,136,82,0.3)]'
                      : isDaySuspended
                      ? 'bg-rose-950/30 border-rose-500/40'
                      : day.isToday
                      ? 'bg-[#0B0B0B] border-emerald-500/50 hover:border-[#238852]'
                      : 'bg-[#0B0B0B] border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-robur-display font-bold uppercase tracking-wider ${
                        isSelected || day.isToday
                          ? 'text-emerald-300'
                          : 'text-neutral-400'
                      }`}
                    >
                      {day.weekdayShort}
                    </span>
                    {day.isToday && (
                      <span className="px-1.5 py-0.2 rounded bg-[#238852] text-[9px] font-bold uppercase text-white">
                        Hoje
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-mono font-extrabold text-white">
                      {day.shortDateLabel}
                    </p>
                    <p className="text-[10px] text-neutral-400 truncate">
                      {day.weekdayFull}
                    </p>
                  </div>

                  <div className="pt-1 border-t border-white/10 flex flex-col gap-0.5 text-[10px]">
                    {isDaySuspended ? (
                      <span className="text-rose-400 font-bold">
                        Sem Treino
                      </span>
                    ) : (
                      <>
                        <span className="text-neutral-300 font-semibold truncate">
                          {daySessions.length} treino(s)
                        </span>
                        {checkInsOnDay > 0 ? (
                          <span className="text-emerald-400 font-bold truncate">
                            {checkInsOnDay} confirmado(s)
                          </span>
                        ) : daySessions.length > 0 && openCount === 0 ? (
                          <span className="text-rose-400 font-semibold truncate">
                            Encerrado
                          </span>
                        ) : daySessions.length > 0 ? (
                          <span className="text-emerald-300 font-semibold truncate">
                            {openCount} aberto(s)
                          </span>
                        ) : (
                          <span className="text-neutral-500 truncate">
                            Descanso
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* AUTOMATIC CALENDAR + WEEKDAY + HORARIO ANALYZER BANNER */}
          <div
            data-testid="calendar-weekday-time-analysis"
            className="rounded-lg bg-[#0B0B0B] border border-emerald-500/45 p-3.5 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#238852]/25 border border-[#238852] text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  <CalendarCheck className="h-3.5 w-3.5 text-[#238852]" />
                  <span>
                    Análise do Calendário, Dia da Semana e Horário ({officialSedeName} ·{' '}
                    {activeTurmaCategory})
                  </span>
                </span>
                <span className="text-xs font-extrabold text-white">
                  {selectedDayAnalysis.analysisHeader}
                </span>
              </div>

              {canManageSchedule && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={
                      isJuvenilTurmaAthlete
                        ? 'create-juvenil-from-calendar-btn'
                        : 'create-adulto-from-calendar-btn'
                    }
                    onClick={() =>
                      openAddSessionModal(selectedDateIso, activeTurmaCategory)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#238852]/25 hover:bg-[#238852] border border-[#238852] text-[11px] font-bold text-emerald-200 hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>
                      + Criar {activeTurmaCategory} ({selectedDayInfo.weekdayShort}{' '}
                      {selectedDayInfo.shortDateLabel})
                    </span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded bg-[#141414] border border-white/10 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  1. Calendário (Data)
                </p>
                <p className="font-mono font-extrabold text-white mt-0.5">
                  {selectedDayInfo.fullDateLabel}{' '}
                  {selectedDayInfo.isToday
                    ? '· Hoje'
                    : selectedDayInfo.isPastDay
                    ? '· Data Passada'
                    : '· Data Futura'}
                </p>
              </div>

              <div className="rounded bg-[#141414] border border-white/10 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  2. Dia da Semana &amp; Sua Turma
                </p>
                <p className="font-extrabold text-emerald-300 mt-0.5">
                  {selectedDayInfo.weekdayFull} · {activeTurmaCategory}
                </p>
              </div>

              <div className="rounded bg-[#141414] border border-white/10 px-3 py-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  3. Horário da Sua Turma vs Relógio ({currentTimeFormatted})
                </p>
                <p className="font-extrabold text-amber-300 mt-0.5">
                  {selectedDayAnalysis.allSlots.length > 0
                    ? `${selectedDayAnalysis.openSlotsCount} aberto(s) · ${selectedDayAnalysis.closedSlotsCount} encerrado(s)`
                    : 'Sem horário regular neste dia'}
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-300">
              {selectedDayAnalysis.analysisDetail}
            </p>
          </div>
        </div>

        {statusFeedback && (
          <div
            role="status"
            className="rounded-md bg-[#238852]/20 border border-[#238852] px-3.5 py-2 text-xs font-semibold text-emerald-200 flex items-center justify-between"
          >
            <span>{statusFeedback}</span>
            <button
              type="button"
              onClick={() => setStatusFeedback('')}
              className="text-xs text-emerald-200 hover:text-white cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}
      </div>

      {/* Show Round Timer only in the full Tatame tab */}
      {!compactFeedMode && <BjjRoundTimer />}

      {/* MAIN CHECK-IN CONTENT: EXCLUSIVELY THE LOGGED-IN ATHLETE'S TURMA (TURMA ADULTA OR TURMA JUVENIL) */}
      <div
        aria-label={`Área de Check-in ${officialSedeName} — ${activeTurmaCategory}`}
        className="rounded-lg bg-[#141414] border border-[#238852]/50 p-4 sm:p-5 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <span className="text-[11px] font-robur-display font-bold uppercase tracking-[0.22em] text-emerald-400">
              {isSedePortugal
                ? 'Grade Exclusiva da Sua Sede · Mestre Marcos Nunes'
                : 'Grade Exclusiva da Sua Sede · Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)'}
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              {isSedePortugal
                ? 'MODALIDADES & TEMPO DE TREINO — PORTUGAL · Sede Fixa: Robur Portugal'
                : 'MODALIDADES & TEMPO DE TREINO — SALVADOR, BAHIA (BRASIL) · Sede Fixa: Salvador - Bahia'}
            </h3>
            <p className="text-xs text-neutral-300">
              Como você faz parte da{' '}
              <strong className="text-white">{activeTurmaCategory}</strong>, o
              seu Check-in exibe exclusivamente os treinos da{' '}
              {isJuvenilTurmaAthlete ? (
                <strong className="text-emerald-300">
                  Turma Juvenil &amp; Infantil (18:00 às 19:00)
                </strong>
              ) : (
                <strong className="text-amber-300">
                  Turma Adulta (19:00 às 20:30)
                </strong>
              )}{' '}
              analisando o <strong className="text-white">Calendário</strong>,
              os <strong className="text-white">Dias da Semana</strong> e o{' '}
              <strong className="text-white">Horário</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {compactFeedMode && onOpenFullScheduleTab && (
              <button
                type="button"
                onClick={onOpenFullScheduleTab}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B0B0B] hover:bg-white/10 border border-white/20 text-xs font-semibold text-neutral-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Abrir Calendário Completo de Check-in</span>
              </button>
            )}
            {canManageSchedule && (
              <button
                type="button"
                onClick={() =>
                  openAddSessionModal(selectedDateIso, activeTurmaCategory)
                }
                className="robur-btn-glow min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>+ Criar Treino pelo Calendário</span>
              </button>
            )}
          </div>
        </div>

        {/* SECTION A: CHECK-INS CREATED FOR THE SELECTED CALENDAR DATE & WEEKDAY (ONLY ATHLETE'S TURMA) */}
        {viewMode === 'calendar_by_day' && (
          <div
            data-testid="selected-calendar-day-checkins"
            className="rounded-lg bg-[#0B0B0B] border border-[#238852]/70 p-4 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#238852]/25 border border-[#238852] text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  Dia Selecionado no Calendário · {selectedDayInfo.weekdayFull} (
                  {selectedDayInfo.fullDateLabel}) · {activeTurmaCategory}
                </span>
                <h4 className="text-base sm:text-lg font-extrabold text-white mt-1">
                  Check-in do Dia ({activeTurmaCategory}):{' '}
                  {selectedDayInfo.weekdayFull} · {selectedDayInfo.fullDateLabel}
                </h4>
                <p className="text-xs text-neutral-300">
                  Treinos exclusivos da sua{' '}
                  <strong className="text-white">{activeTurmaCategory}</strong>{' '}
                  em {selectedDayInfo.weekdayFull} ({officialSedeName}). Se o
                  horário já passou, o check-in fica bloqueado.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-300 bg-[#141414] px-3 py-1.5 rounded border border-[#238852]/40">
                {selectedDaySessions.length} treino(s) da sua{' '}
                {activeTurmaCategory} em {selectedDayInfo.weekdayShort} (
                {selectedDayInfo.shortDateLabel})
              </span>
            </div>

            {isSelectedDateSuspended ? (
              <div className="rounded-lg bg-rose-950/40 border border-rose-500/50 p-5 text-center space-y-2">
                <p className="text-base font-extrabold text-rose-200">
                  Não Haverá Treino em {selectedDayInfo.weekdayFull} (
                  {selectedDayInfo.fullDateLabel})
                </p>
                <p className="text-xs text-rose-200/80">
                  Definido exclusivamente por{' '}
                  <strong className="text-white">Alessandro Martins</strong>. O
                  check-in para esta data específica está desativado.
                </p>
              </div>
            ) : selectedDaySessions.length > 0 ? (
              <div className="space-y-5">
                {isJuvenilTurmaAthlete ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                        Sua Turma Juvenil / Infantil em{' '}
                        {selectedDayInfo.weekdayFull} (
                        {selectedDayInfo.shortDateLabel}) · Horário: 18:00 às
                        19:00
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {selectedDayTurmas.turmaJuvenilSessions.map((session) =>
                        renderSessionCard(session, selectedDayInfo)
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-300">
                        Sua Turma Adulta em {selectedDayInfo.weekdayFull} (
                        {selectedDayInfo.shortDateLabel}) · Horário: 19:00 às
                        20:30
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      {selectedDayTurmas.turmaAdultaSessions.map((session) =>
                        renderSessionCard(session, selectedDayInfo)
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg bg-[#141414] border border-white/10 p-5 text-center space-y-2.5">
                <p className="text-sm font-bold text-white">
                  Sem treino regular da sua {activeTurmaCategory} nesta data (
                  {selectedDayInfo.weekdayFull} ·{' '}
                  {selectedDayInfo.fullDateLabel}).
                </p>
                <p className="text-xs text-neutral-400">
                  Veja abaixo todos os check-ins criados pelo calendário para a
                  sua {activeTurmaCategory} em cada dia da semana (Segunda-feira
                  a Sexta-feira)!
                </p>
              </div>
            )}
          </div>
        )}

        {/* SECTION B: WEEKLY CALENDAR ANALYZED DAY BY DAY (ONLY ATHLETE'S TURMA) */}
        {viewMode === 'calendar_by_day' && (
          <div
            data-testid="weekly-calendar-day-by-day-checkins"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-white">
                  Calendário da Semana Analisado Dia por Dia — Sua{' '}
                  {activeTurmaCategory} ({officialSedeName})
                </h4>
                <p className="text-xs text-neutral-300">
                  Cada dia da semana no calendário mostra exclusivamente o
                  check-in da sua{' '}
                  <strong className="text-white">
                    {chosenClassLabel}
                  </strong>{' '}
                  para {officialSedeName}.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {weeklyCalendarAnalyses
                .filter(
                  (dayAnalysis) =>
                    dayAnalysis.allSlots.length > 0 ||
                    dayAnalysis.isSuspendedByAlessandro
                )
                .map((dayAnalysis) => {
                  const dInfo = dayAnalysis.dayInfo;
                  const isCurrentSelected = dInfo.dateIso === selectedDateIso;

                  return (
                    <div
                      key={`week-day-plan-${dInfo.dateIso}`}
                      data-testid={`calendar-day-plan-${dInfo.dateIso}`}
                      className={`rounded-lg border p-4 space-y-4 ${
                        isCurrentSelected
                          ? 'bg-[#0D1E14]/90 border-[#238852]'
                          : 'bg-[#0B0B0B]/90 border-white/15'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded bg-[#238852] text-xs font-extrabold text-white">
                            {dInfo.weekdayFull} · {dInfo.fullDateLabel}
                          </span>
                          {dInfo.isToday && (
                            <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400 text-[10px] font-bold uppercase text-emerald-300">
                              Hoje no Calendário
                            </span>
                          )}
                          <span className="text-xs text-neutral-300 font-semibold">
                            {isJuvenilTurmaAthlete
                              ? 'Turma Juvenil (18:00 às 19:00)'
                              : 'Turma Adulta (19:00 às 20:30)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                              dayAnalysis.isSuspendedByAlessandro
                                ? 'bg-rose-950/80 text-rose-300 border-rose-500/40'
                                : dayAnalysis.openSlotsCount > 0
                                ? 'bg-emerald-950/80 text-emerald-300 border-[#238852]/60'
                                : 'bg-rose-950/60 text-rose-200 border-rose-500/40'
                            }`}
                          >
                            {dayAnalysis.isSuspendedByAlessandro
                              ? 'Suspenso por Alessandro Martins'
                              : dayAnalysis.openSlotsCount > 0
                              ? `${dayAnalysis.openSlotsCount} horário(s) aberto(s) para check-in`
                              : 'Horário encerrado neste dia'}
                          </span>
                        </div>
                      </div>

                      {dayAnalysis.isSuspendedByAlessandro ? (
                        <p className="text-xs text-rose-300 font-semibold">
                          Alessandro Martins definiu que não haverá treino em{' '}
                          {dInfo.weekdayFull} ({dInfo.fullDateLabel}).
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {isJuvenilTurmaAthlete
                            ? dayAnalysis.turmaJuvenilSlots.length > 0 && (
                                <div className="space-y-2.5">
                                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                                    Sua Turma Juvenil / Infantil —{' '}
                                    {dInfo.weekdayFull} ({dInfo.shortDateLabel})
                                    · 18:00 às 19:00
                                  </p>
                                  <div className="grid grid-cols-1 gap-3">
                                    {dayAnalysis.turmaJuvenilSlots.map((slot) =>
                                      renderSessionCard(slot.session, dInfo)
                                    )}
                                  </div>
                                </div>
                              )
                            : dayAnalysis.turmaAdultaSlots.length > 0 && (
                                <div className="space-y-2.5">
                                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                                    Sua Turma Adulta — {dInfo.weekdayFull} (
                                    {dInfo.shortDateLabel}) · 19:00 às 20:30
                                  </p>
                                  <div className="grid grid-cols-1 gap-3">
                                    {dayAnalysis.turmaAdultaSlots.map((slot) =>
                                      renderSessionCard(slot.session, dInfo)
                                    )}
                                  </div>
                                </div>
                              )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* OFFICIAL GRADE COMPLETA EXCLUSIVELY FOR THE ATHLETE'S OWN TURMA */}
        <div className="space-y-6">
          {isJuvenilTurmaAthlete ? (
            <div
              data-testid="section-turma-juvenil"
              className="rounded-lg bg-[#0B0B0B]/80 border border-emerald-500/40 p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#238852]/25 border border-[#238852] text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Grade Exclusiva da Sua Turma ({officialSedeName})
                  </span>
                  <h4 className="text-base sm:text-lg font-extrabold text-white mt-1">
                    TURMA JUVENIL &amp; INFANTIL (18:00 às 19:00)
                  </h4>
                  <p className="text-xs text-neutral-300">
                    {isSedePortugal
                      ? 'Jiu-Jitsu Infantil (Terça e Quinta) e Jiu-Jitsu Juvenil (Segunda, Quarta e Sexta) · Mestre Marcos Nunes'
                      : 'Jiu-Jitsu Infantil (4 a 7 anos · Terça e Quinta · 18:00 às 19:00) e Jiu-Jitsu Juvenil (7 a 14 anos · Segunda e Quarta · 18:00 às 19:00)'}
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-300 bg-[#141414] px-3 py-1.5 rounded border border-[#238852]/40">
                  {turmaJuvenilSessions.length} modalidade(s) da sua turma
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {turmaJuvenilSessions.map((session) =>
                  renderSessionCard(session)
                )}
              </div>
            </div>
          ) : (
            <div
              data-testid="section-turma-adulta"
              className="rounded-lg bg-[#0B0B0B]/80 border border-amber-500/40 p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-950/90 border border-amber-500/50 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    Grade Exclusiva da Sua Turma ({officialSedeName})
                  </span>
                  <h4 className="text-base sm:text-lg font-extrabold text-white mt-1">
                    TURMA ADULTA (Segunda a Sexta · 19:00 às 20:30)
                  </h4>
                  <p className="text-xs text-neutral-300">
                    {isSedePortugal
                      ? 'Jiu-Jitsu Adulto (Segunda a Sexta · 19:00 às 20:30) e Competição (20:30 às 22:00) · Mestre Marcos Nunes'
                      : 'Jiu-Jitsu Adulto — Gi (Segunda e Quarta · 19:00 às 20:30), No-Gi (Terça e Quinta · 19:00 às 20:30) e Combate Livre (Sexta-feira · 19:00 às 20:30)'}
                  </p>
                </div>
                <span className="text-xs font-bold text-amber-300 bg-[#141414] px-3 py-1.5 rounded border border-amber-500/40">
                  {turmaAdultaSessions.length} modalidade(s) da sua turma
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {turmaAdultaSessions.map((session) =>
                  renderSessionCard(session)
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal for Adding or Changing Training Session by Analyzing Calendar, Weekday and Horario */}
      {isEditorOpen && canManageSchedule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            editingSessionId
              ? 'Editar Treino Oficial'
              : 'Criar Treino Analisando Calendário, Dia da Semana e Horário'
          }
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-[#141414] border border-white/25 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between bg-[#0B0B0B]">
              <div>
                <p className="text-[11px] font-robur-display font-bold uppercase tracking-[0.22em] text-[#238852]">
                  Calendário + Dia da Semana + Horário ·{' '}
                  {getOfficialUnitDisplayName(activeSedeUnit)}
                </p>
                <h3 className="text-base font-bold text-white">
                  {editingSessionId
                    ? 'Alterar Horário ou Dados do Treino'
                    : 'Criar Check-in Analisando Calendário, Dia e Horário'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                aria-label="Fechar janela de gestão de treino"
                className="p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitSessionForm}
              className="p-5 space-y-4 overflow-y-auto"
            >
              {/* Automatic Calendar Date + Weekday + Turma Horario Analyzer in Modal */}
              <div className="rounded-lg bg-[#0B0B0B] border border-[#238852]/60 p-3.5 space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                  1. Analisar Data do Calendário, Dia da Semana e Turma para
                  Criar
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor="modal-calendar-date-input"
                      className="block text-xs font-semibold text-neutral-200"
                    >
                      Data no Calendário
                    </label>
                    <input
                      id="modal-calendar-date-input"
                      type="date"
                      value={formCalendarDateIso}
                      onChange={(e) => {
                        if (e.target.value) {
                          applyCalendarAnalysisToForm(
                            e.target.value,
                            formTurmaCategory
                          );
                        }
                      }}
                      className="w-full rounded-md bg-[#141414] border border-white/15 px-3 py-2 text-xs font-mono font-bold text-white focus:border-[#238852] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-neutral-200">
                      Turma &amp; Horário Oficial
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyCalendarAnalysisToForm(
                            formCalendarDateIso,
                            'Turma Juvenil'
                          )
                        }
                        className={`px-2.5 py-2 rounded text-[11px] font-bold border cursor-pointer ${
                          formTurmaCategory === 'Turma Juvenil'
                            ? 'bg-[#238852] text-white border-emerald-300'
                            : 'bg-[#141414] text-neutral-300 border-white/15'
                        }`}
                      >
                        1º Juvenil (18:00-19:00)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyCalendarAnalysisToForm(
                            formCalendarDateIso,
                            'Turma Adulta'
                          )
                        }
                        className={`px-2.5 py-2 rounded text-[11px] font-bold border cursor-pointer ${
                          formTurmaCategory === 'Turma Adulta'
                            ? 'bg-amber-700 text-white border-amber-300'
                            : 'bg-[#141414] text-neutral-300 border-white/15'
                        }`}
                      >
                        2º Adulta (19:00-20:30)
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-emerald-300 font-semibold">
                  ✓ Dia analisado pelo calendário:{' '}
                  <strong className="text-white">{formDayOfWeek}</strong> ·
                  Horário:{' '}
                  <strong className="text-amber-300">{formTimeRange}</strong> ·
                  Modalidade: <strong className="text-white">{formTitle}</strong>
                </p>
              </div>

              {/* Locked Sede Indicator */}
              <div className="space-y-1">
                <span className="block text-xs font-semibold text-neutral-200">
                  Sede Oficial do Treino (Fixa da Sua Conta)
                </span>
                <div className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs font-semibold text-neutral-300 flex items-center justify-between">
                  <span>{getOfficialUnitDisplayName(activeSedeUnit)}</span>
                  <span className="text-[10px] text-[#238852] uppercase font-bold">
                    Sede Exclusiva
                  </span>
                </div>
              </div>

              {/* Training Title */}
              <div className="space-y-1">
                <label
                  htmlFor="training-title-input"
                  className="block text-xs font-semibold text-neutral-200"
                >
                  Nome / Turma do Treino
                </label>
                <input
                  id="training-title-input"
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Jiu-Jitsu Adulto — Gi (Com Kimono)"
                  className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                />
              </div>

              {/* Time Range & Days of Week */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="training-time-input"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Horário
                  </label>
                  <input
                    id="training-time-input"
                    type="text"
                    value={formTimeRange}
                    onChange={(e) => setFormTimeRange(e.target.value)}
                    placeholder="Ex: 19:00 às 20:30"
                    className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="training-days-input"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Dias da Semana
                  </label>
                  <input
                    id="training-days-input"
                    type="text"
                    value={formDayOfWeek}
                    onChange={(e) => setFormDayOfWeek(e.target.value)}
                    placeholder="Ex: Segunda e Quarta"
                    className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  />
                </div>
              </div>

              {/* Modality & Instructor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="training-modality-select"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Modalidade Oficial
                  </label>
                  <select
                    id="training-modality-select"
                    value={formModality}
                    onChange={(e) =>
                      setFormModality(e.target.value as TrainingModality)
                    }
                    className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  >
                    {TRAINING_MODALITIES.map((mod) => (
                      <option key={mod} value={mod}>
                        {mod}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="training-instructor-input"
                    className="block text-xs font-semibold text-neutral-200"
                  >
                    Mestre / Professor Responsável
                  </label>
                  <input
                    id="training-instructor-input"
                    type="text"
                    value={formInstructorName}
                    onChange={(e) => setFormInstructorName(e.target.value)}
                    placeholder="Ex: Prof. Diego Lopez (Fundador da Robur Jiu Jitsu)"
                    className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                  />
                </div>
              </div>

              {/* Focus Topic */}
              <div className="space-y-1">
                <label
                  htmlFor="training-focus-input"
                  className="block text-xs font-semibold text-neutral-200"
                >
                  Foco Técnico &amp; Metodologia do Treino
                </label>
                <textarea
                  id="training-focus-input"
                  rows={2}
                  value={formFocusTopic}
                  onChange={(e) => setFormFocusTopic(e.target.value)}
                  placeholder="Descreva as posições, drills ou foco técnico do treino..."
                  className="w-full rounded-md bg-[#0B0B0B] border border-white/15 px-3 py-2 text-xs text-white focus:border-[#238852] focus:outline-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-md bg-rose-950/90 border border-rose-500/60 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
                >
                  {formError}
                </div>
              )}

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                {editingSessionId && onDeleteSession ? (
                  <button
                    type="button"
                    onClick={handleDeleteCurrentEditingSession}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-xs font-semibold text-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remover Treino</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditorOpen(false)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#0B0B0B] hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="robur-btn-glow min-h-[38px] px-4 py-1.5 rounded-md bg-[#238852] hover:bg-[#165B36] text-xs font-semibold text-white transition-all cursor-pointer"
                  >
                    {editingSessionId
                      ? 'Salvar Alterações no Treino'
                      : 'Confirmar & Criar Treino pelo Calendário'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
