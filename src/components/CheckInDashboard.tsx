import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock, MapPin, Users, ShieldCheck, Settings, Loader2, Lock } from 'lucide-react';
import type { AthleteProfile, CalendarDateTrainingOverride, TrainingClassSession } from '../types/robur';
import { buildCalendarWeekDays, evaluateSessionCheckInAvailability, filterSessionsByAthleteSedeAndTurma, filterSessionsForDate, formatLocalDateIso, getAcademyClock, getAthleteTurmaCategory, getSessionAttendeesForDate, isAthleteConfirmedInSession, parseSessionTimeRange } from '../utils/socialLogic';
import { BjjRoundTimer } from './BjjRoundTimer';

interface Props {
  sessions: TrainingClassSession[];
  currentAthlete: AthleteProfile;
  dateOverrides: Record<string, CalendarDateTrainingOverride>;
  cloudStatus: 'loading' | 'ready' | 'error';
  cloudError?: string;
  onRetry: () => void;
  onOpenHistory?: () => void;
  onConfirm: (sessionId: string, dateIso: string) => Promise<void>;
  onCancel: (sessionId: string, dateIso: string) => Promise<void>;
  onInspectAthlete?: (id: string) => void;
  management?: React.ReactNode;
}

export function CheckInDashboard({ sessions, currentAthlete: athlete, dateOverrides, cloudStatus, cloudError, onRetry, onOpenHistory, onConfirm, onCancel, onInspectAthlete, management }: Props) {
  const [now, setNow] = useState(() => getAcademyClock(athlete.unit));
  const [week, setWeek] = useState(0);
  const [date, setDate] = useState(() => formatLocalDateIso(getAcademyClock(athlete.unit)));
  const [pending, setPending] = useState('');
  const inFlight = useRef(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showManagement, setShowManagement] = useState(false);
  useEffect(() => {
    setNow(getAcademyClock(athlete.unit));
    setDate(formatLocalDateIso(getAcademyClock(athlete.unit)));
    setWeek(0);
    const timer = window.setInterval(() => setNow(getAcademyClock(athlete.unit)), 15000);
    return () => window.clearInterval(timer);
  }, [athlete.id, athlete.unit]);
  const turma = getAthleteTurmaCategory(athlete);
  const sede = athlete.unit === 'Robur Portugal' ? 'Robur Portugal' : 'Robur Salvador · Vila Laura';
  const scoped = useMemo(() => filterSessionsByAthleteSedeAndTurma(sessions, athlete.unit, turma), [sessions, athlete.unit, turma]);
  const today = formatLocalDateIso(now);
  const days = buildCalendarWeekDays(now, week);
  const forDate = (d: string) => filterSessionsForDate(scoped, athlete.unit, d, dateOverrides, turma);
  const daily = [...forDate(date)].sort((a, b) => parseSessionTimeRange(a.timeRange).startMinutes - parseSessionTimeRange(b.timeRange).startMinutes);
  const confirmedToday = daily.filter(s => isAthleteConfirmedInSession(s, athlete, date)).length;
  const unscheduledSessions = scoped.filter(s=>!daily.some(d=>d.id===s.id) && isAthleteConfirmedInSession(s,athlete,date));
  const unscheduledConfirmed=unscheduledSessions.length;
  const confirmedWeek = days.reduce((sum, day) => sum + forDate(day.dateIso).filter(s => isAthleteConfirmedInSession(s, athlete, day.dateIso)).length, 0);
  const selectedLabel = date.split('-').reverse().join('/');
  const goWeek = (n: number) => {
    setWeek(n);
    const next = buildCalendarWeekDays(now, n);
    setDate(n === 0 ? today : next[0].dateIso);
    setFeedback(null);
  };
  const [cancelTarget,setCancelTarget]=useState<{id:string;date:string;title:string}|null>(null);
  const confirm = async (session: TrainingClassSession) => {
    if (inFlight.current || cloudStatus !== 'ready') return;
    inFlight.current = true;
    const targetDate = date;
    setPending(session.id + targetDate);
    setFeedback(null);
    try {
      await onConfirm(session.id, targetDate);
      setFeedback({ ok: true, message: 'Presença confirmada para ' + targetDate.split('-').reverse().join('/') + '. Oss!' });
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : '';
      setFeedback({ ok: false, message: code.includes('permission-denied') ? 'O Firebase recusou a confirmação. A administração precisa publicar as regras atualizadas de check-in.' : 'Não foi possível salvar sua presença. Verifique a conexão e tente novamente.' });
    } finally { inFlight.current = false; setPending(''); }
  };

  const cancel = async () => {
    if(!cancelTarget||inFlight.current||cloudStatus!=='ready')return;
    const target=cancelTarget;
    inFlight.current=true;setPending(target.id+target.date);setFeedback(null);
    try{
      await onCancel(target.id,target.date);
      setCancelTarget(null);
      setFeedback({ok:true,message:'Check-in cancelado. Sua presença foi removida da lista e do histórico.'});
    }catch(err){
      const code=typeof err==='object'&&err!==null&&'code' in err?String(err.code):'';
      setFeedback({ok:false,message:code.includes('permission-denied')?'O Firebase recusou o cancelamento. A administração deve publicar as novas regras.':'Não foi possível cancelar. Confira a conexão e tente novamente.'});
      setCancelTarget(null);
    }finally{inFlight.current=false;setPending('');}
  };
  const requestCancel=(session:TrainingClassSession)=>{if(!inFlight.current&&cloudStatus==='ready')setCancelTarget({id:session.id,date,title:session.title});};

  if (showManagement && management) return (
    <div className="space-y-4">
      <button type="button" onClick={() => setShowManagement(false)} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white flex items-center gap-2"><ChevronLeft size={18}/> Voltar ao meu check-in</button>
      {management}
    </div>
  );

  return <section aria-label="Meu check-in Robur" className="space-y-5 text-white">
    <header className="relative overflow-hidden rounded-3xl border border-emerald-800/70 bg-gradient-to-br from-[#163c2a] via-[#101c17] to-[#0a0d0b] p-5 sm:p-7">
      <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"/>
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-bold tracking-[0.22em] uppercase text-emerald-300">Robur · Meu tatame</p><h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">Check-in de treino</h1><p className="mt-2 text-sm text-neutral-300">Planeje sua semana e confirme sua presença.</p></div>
        <span className="rounded-xl bg-white/5 border border-white/10 p-3 text-emerald-300"><CalendarCheck size={26}/></span>
      </div>
      <div className="relative mt-5 flex flex-wrap items-center gap-2"><span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200 flex items-center gap-1.5"><ShieldCheck size={14}/>{turma}</span><span className="rounded-full bg-black/25 px-3 py-1.5 text-xs text-neutral-200 flex items-center gap-1.5"><MapPin size={14}/>{sede}</span></div>
      <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 mt-5">
        {[['Treinos no dia', daily.length], ['Meus confirmados', confirmedToday], ['Na semana', confirmedWeek]].map(([label, value]) => <div key={label} className="rounded-2xl bg-black/25 border border-white/10 p-3 sm:p-4"><div className="text-2xl font-black tabular-nums">{value}</div><div className="mt-1 text-xs text-neutral-300">{label}</div></div>)}
      </div>
    </header>
    {onOpenHistory && <button type="button" onClick={onOpenHistory} className="w-full flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#111411] p-4 text-left hover:border-emerald-600 transition-colors"><span className="flex items-center gap-3"><CalendarCheck className="h-5 w-5 text-emerald-400"/><span><span className="block font-bold text-sm">Meu histórico e evolução</span><span className="block text-xs text-neutral-400 mt-1">Acompanhe seus check-ins e sua constância</span></span></span><ChevronRight size={19}/></button>}
    <div className="rounded-2xl border border-white/10 bg-[#111411] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div><h2 className="text-base font-bold flex items-center gap-2"><Calendar size={17} className="text-emerald-400"/> Agenda de treino</h2><p className="text-xs text-neutral-400 mt-1">{days[0].fullDateLabel} – {days[6].fullDateLabel}</p></div>
        <div className="flex items-center gap-1"><button type="button" aria-label="Semana anterior" onClick={() => goWeek(week - 1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10"><ChevronLeft size={19}/></button><button type="button" onClick={() => goWeek(0)} className="px-2.5 py-2 text-xs font-bold rounded-lg bg-white/5 hover:bg-white/10">Hoje</button><button type="button" aria-label="Próxima semana" onClick={() => goWeek(week + 1)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10"><ChevronRight size={19}/></button></div>
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">{days.map(day => {
        const slots = forDate(day.dateIso);
        const selected = day.dateIso === date;
        const confirmed = slots.some(s => isAthleteConfirmedInSession(s, athlete, day.dateIso));
        return <button key={day.dateIso} type="button" aria-pressed={selected} aria-label={day.fullDateLabel + ', ' + slots.length + ' treinos'} onClick={() => { setDate(day.dateIso); setFeedback(null); }} className={'min-w-0 rounded-xl border py-3 flex flex-col items-center gap-1.5 transition ' + (selected ? 'bg-emerald-600 border-emerald-300 text-white' : 'bg-[#0b0e0c] border-white/10 hover:border-emerald-600/70 text-neutral-300')}>
          <span className="text-[10px] sm:text-xs uppercase font-medium">{day.weekdayShort}</span><span className="text-lg sm:text-xl font-bold tabular-nums">{day.dayNumber}</span><span className={'h-1.5 w-1.5 rounded-full ' + (confirmed ? 'bg-white ring-2 ring-emerald-400' : slots.length ? selected ? 'bg-white/70' : 'bg-emerald-400' : 'bg-neutral-600')}/>
        </button>;
      })}</div>
      <div className="mt-3 flex items-center justify-between text-xs text-neutral-400"><span>Horário local da sede</span><span>{now.toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'})}</span></div>
    </div>
    <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Treinos do dia</h2><p className="text-sm text-neutral-400">{selectedLabel} · {turma}</p></div><span className="text-xs text-emerald-300 font-semibold flex items-center gap-1.5"><span className={'h-2 w-2 rounded-full ' + (cloudStatus === 'ready' ? 'bg-emerald-400' : 'bg-amber-400')}/>{cloudStatus === 'ready' ? 'Sincronizado' : cloudStatus === 'loading' ? 'Conectando' : 'Sem sincronização'}</span></div>
    {cloudStatus === 'error' && <div role="alert" className="rounded-xl bg-amber-950/40 border border-amber-600/40 p-4 text-sm text-amber-200 space-y-3">
      <p>{cloudError?.includes('permission-denied') ? 'O Firebase não autorizou a leitura dos check-ins. A administração precisa publicar as regras que incluem training_checkins no banco da Robur.' : cloudError?.includes('failed-precondition') ? 'A consulta de check-ins não está configurada no Firebase. A administração deve verificar os índices.' : 'A conexão com o Firebase não foi confirmada. Verifique a internet e tente novamente.'}</p>
      {cloudError && <p className="text-xs opacity-80">Código: {cloudError}</p>}
      <button type="button" onClick={onRetry} className="rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 font-bold">Tentar novamente</button>
    </div>}
    {feedback && <div role={feedback.ok ? 'status' : 'alert'} className={'rounded-xl border p-4 text-sm flex items-center gap-2 ' + (feedback.ok ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200 motion-safe:animate-[pulse_0.6s_ease-out]' : 'bg-rose-950/50 border-rose-500/40 text-rose-200')}>{feedback.ok && <CheckCircle2 size={20}/>}<span>{feedback.message}</span></div>}
    {unscheduledConfirmed>0 && <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-sm text-amber-100 space-y-2"><p>Existem {unscheduledConfirmed} confirmações fora da grade desta data. Você pode cancelar os registros incorretos.</p>{unscheduledSessions.map(s=><div key={s.id} className="flex items-center justify-between gap-2"><span>{s.title}</span><button type="button" disabled={!!pending||cloudStatus!=='ready'} onClick={()=>requestCancel(s)} className="rounded-lg border border-rose-500/50 px-3 py-2 text-xs text-rose-200 disabled:opacity-50">Cancelar check-in</button></div>)}</div>}
        {!daily.length && <div className="rounded-2xl border border-dashed border-white/15 bg-[#101310] py-12 px-5 text-center"><Calendar size={32} className="mx-auto text-neutral-500"/><h3 className="mt-3 font-bold">{dateOverrides[date]?.hasTraining === false ? 'Treino suspenso' : 'Sem treino nesta data'}</h3><p className="text-sm text-neutral-400 mt-2">Escolha outro dia para consultar os treinos da sua turma.</p></div>}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">{daily.map(session => {
      const available = evaluateSessionCheckInAvailability(session, date, now, dateOverrides);
      const confirmed = isAthleteConfirmedInSession(session, athlete, date);
      const roster = getSessionAttendeesForDate(session, date);
      const saving = pending === session.id + date;
      return <article key={session.id + date} className={'rounded-2xl border bg-[#111511] p-5 flex flex-col gap-4 ' + (confirmed ? 'border-emerald-500/70' : 'border-white/10')}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-[11px] uppercase tracking-wider font-bold text-emerald-400">{session.modality}</p><h3 className="text-lg font-extrabold mt-1 leading-tight">{session.title}</h3></div><span className={'shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-bold ' + (confirmed ? 'bg-emerald-500/15 text-emerald-200' : available.canCheckIn ? 'bg-emerald-950 text-emerald-300' : 'bg-white/10 text-neutral-300')}>{confirmed ? 'Confirmado' : available.status === 'em_andamento' ? 'Em andamento' : available.canCheckIn ? 'Aberto' : 'Encerrado'}</span></div>
        <div className="rounded-xl bg-black/30 p-3 flex items-center gap-3"><Clock size={21} className="text-emerald-400 shrink-0"/><div><p className="text-xl font-black tabular-nums">{session.timeRange}</p><p className="text-xs text-neutral-400 mt-1">{session.instructorName}</p></div></div>
        <div className="flex-1"><p className="text-sm text-neutral-300 flex items-center gap-2"><Users size={16} className="text-emerald-400"/><strong className="text-white">{roster.length}</strong> presença(s) confirmada(s)</p>{roster.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{roster.slice(0, 6).map(a => <button type="button" key={a.athleteId} disabled={!onInspectAthlete} onClick={() => onInspectAthlete?.(a.athleteId)} className="max-w-full flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-left text-xs text-neutral-200"><span className="w-7 h-7 rounded-full overflow-hidden bg-emerald-900 flex items-center justify-center font-bold">{a.athleteAvatar ? <img src={a.athleteAvatar} alt="" className="w-full h-full object-cover"/> : a.athleteName.slice(0,1)}</span><span className="truncate max-w-[110px]">{a.athleteName}</span></button>)}{roster.length > 6 && <span className="self-center text-xs text-neutral-400">+{roster.length - 6}</span>}</div>}</div>
        <button type="button" disabled={confirmed || !available.canCheckIn || !!pending || cloudStatus !== 'ready'} onClick={() => confirm(session)} className={'min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ' + (confirmed ? 'bg-emerald-950 border border-emerald-600 text-emerald-200' : available.canCheckIn && cloudStatus === 'ready' ? 'bg-[#238852] hover:bg-emerald-500 text-white disabled:opacity-60 active:scale-[0.98]' : 'bg-white/5 text-neutral-400 border border-white/10')}>
          {saving ? <><Loader2 size={18} className="animate-spin"/> Salvando...</> : confirmed ? <><CheckCircle2 size={18}/> Presença confirmada</> : !available.canCheckIn ? <><Lock size={16}/> Check-in encerrado</> : <><CalendarCheck size={18}/> Confirmar presença · Eu vou</>}
        </button>
        {confirmed&&<button type="button" disabled={!!pending||cloudStatus!=='ready'} onClick={()=>requestCancel(session)} className="min-h-[44px] rounded-xl border border-rose-500/50 text-rose-300 font-bold text-sm hover:bg-rose-950/40 disabled:opacity-50">{saving?'Cancelando...':'Cancelar check-in'}</button>}
        <p className="text-[11px] text-neutral-400 text-center">{confirmed ? 'Registro salvo no Firebase' : available.canCheckIn ? 'Confirme até ' + available.endFormatted : available.reason}</p>
      </article>;
    })}</div>
    {management && <button type="button" onClick={() => setShowManagement(true)} className="w-full rounded-xl border border-white/15 bg-white/5 p-3 font-semibold text-sm flex items-center justify-center gap-2"><Settings size={17}/> Gerenciar grade de treinos</button>}
    {cancelTarget&&<div className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4" role="presentation"><div role="dialog" aria-modal="true" aria-labelledby="cancel-checkin-title" className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111511] p-5 space-y-4"><h3 id="cancel-checkin-title" className="text-xl font-bold">Cancelar check-in?</h3><p className="text-sm text-neutral-300">{cancelTarget.title} · {cancelTarget.date.split('-').reverse().join('/')}. Sua confirmação será retirada da lista de presenças e do histórico. Você poderá confirmar novamente se o treino ainda estiver aberto.</p><div className="grid grid-cols-2 gap-2"><button type="button" disabled={!!pending} onClick={()=>setCancelTarget(null)} className="rounded-xl border border-white/15 py-3 font-bold disabled:opacity-50">Manter</button><button type="button" disabled={!!pending||cloudStatus!=='ready'} onClick={cancel} className="rounded-xl bg-rose-700 py-3 font-bold disabled:opacity-50">{pending?'Cancelando…':'Sim, cancelar'}</button></div></div></div>}
    <BjjRoundTimer/>
  </section>;
}
