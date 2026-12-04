import React, {useEffect,useMemo,useState} from 'react';
import {Activity, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Clock, Flame, RefreshCw, TrendingUp, Target} from 'lucide-react';
import type {AthleteProfile, TrainingClassSession} from '../types/robur';
import type {TrainingCheckIn} from '../services/firebaseDb';
import {formatLocalDateIso,getAcademyClock,doesSessionRunOnDate} from '../utils/socialLogic';
import {buildTrainingHistory,shiftMonth} from '../utils/trainingHistory';
import {BjjBeltVisual} from './BjjBeltVisual';

interface Props {
  athlete: AthleteProfile;
  uid: string;
  records: TrainingCheckIn[];
  sessions: TrainingClassSession[];
  status: 'loading'|'ready'|'error';
  onRetry:()=>void;
  onOpenCheckIn:()=>void;
}
const monthLabel=(m:string)=>new Date(m+'-01T12:00:00').toLocaleDateString('pt-BR',{month:'long',year:'numeric'});
const shortMonth=(m:string)=>new Date(m+'-01T12:00:00').toLocaleDateString('pt-BR',{month:'short'}).replace('.','');
const dateLabel=(d:string)=>d.split('-').reverse().join('/');

export function TrainingHistory({athlete,uid,records,sessions,status,onRetry,onOpenCheckIn}:Props){
  const [today,setToday]=useState(()=>formatLocalDateIso(getAcademyClock(athlete.unit)));
  const [month,setMonth]=useState(today.slice(0,7));
  const [goal,setGoal]=useState(12);
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const timer=window.setInterval(()=>setToday(formatLocalDateIso(getAcademyClock(athlete.unit))),60000);
    return()=>window.clearInterval(timer);
  },[athlete.unit]);
  const byId=useMemo(()=>new Map(sessions.map(s=>[s.id,s])),[sessions]);
  const validRecords=useMemo(()=>records.filter(r=>r.dateIso<today || (byId.has(r.sessionId) && doesSessionRunOnDate(byId.get(r.sessionId)!,r.dateIso))),[records,byId,today]);
  const history=useMemo(()=>buildTrainingHistory(validRecords,uid,athlete.id,today,month),[validRecords,uid,athlete.id,today,month]);
  const currentMonth=today.slice(0,7);
  const max=Math.max(1,...history.chart.map(x=>x.count));
  const [year,m]=month.split('-').map(Number);
  const first=new Date(Date.UTC(year,m-1,1));
  const offset=(first.getUTCDay()+6)%7;
  const dayCount=new Date(Date.UTC(year,m,0)).getUTCDate();
  const pct=Math.min(100,Math.round(history.currentMonthCount/goal*100));
  const rows=expanded?history.monthly:history.monthly.slice(0,5);
  return <section id="training-history" aria-label="Meu histórico de check-ins" className="space-y-4 rounded-3xl border border-emerald-900/70 bg-[#0e1510] p-4 sm:p-5 scroll-mt-24">
    <header className="flex items-start justify-between gap-3">
      <div><p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">Meu tatame</p><h2 className="mt-1 text-xl sm:text-2xl font-black text-white">Histórico e evolução</h2><p className="mt-1 text-xs text-neutral-400">Sua jornada de treinamento, um dia de cada vez.</p></div>
      <span className="rounded-xl bg-emerald-900/40 p-3 text-emerald-300"><Activity size={24}/></span>
    </header>
    <div className="flex flex-wrap items-center gap-2 text-xs"><BjjBeltVisual belt={athlete.belt} stripes={athlete.stripes} size="xs"/><span className="text-neutral-400">Graduação atual do perfil</span></div>
    {status!=='ready'?<div role="status" className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-neutral-300">{status==='loading'?<span className="flex items-center gap-2"><RefreshCw size={16} className="animate-spin"/> Carregando histórico do Firebase…</span>:<><p>Não foi possível sincronizar seu histórico. Nenhum total será estimado.</p><button type="button" onClick={onRetry} className="mt-3 rounded-lg bg-[#238852] px-4 py-2 text-xs font-bold text-white">Tentar novamente</button></>}</div>:<>
      <div className="grid grid-cols-2 gap-2">
        {[{label:'Check-ins no total',value:history.total,Icon:CalendarCheck},{label:'Neste mês',value:history.currentMonthCount,Icon:CalendarDays},{label:'Semanas consecutivas',value:history.streak,Icon:Flame},{label:'Treinos futuros confirmados',value:history.upcoming.length,Icon:Clock}].map(({label,value,Icon})=><div key={label} className="rounded-2xl border border-white/10 bg-[#151e17] p-3"><Icon size={19} className="text-emerald-400"/><p className="mt-2 text-2xl font-black text-white tabular-nums">{value}</p><p className="mt-1 text-[11px] leading-snug text-neutral-400">{label}</p></div>)}
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#151e17] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="font-bold text-sm flex items-center gap-2"><Target size={17} className="text-emerald-400"/> Meta mensal</h3><label className="text-xs text-neutral-300 flex items-center gap-2">Meta <select aria-label="Meta de check-ins no mês" value={goal} onChange={e=>setGoal(Number(e.target.value))} className="bg-[#0d140f] border border-white/15 rounded-lg p-2 text-white">{[4,8,12,16,20,24].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
        <div className="flex justify-between text-xs text-neutral-300"><span>{history.currentMonthCount} de {goal} check-ins</span><span className="font-bold text-emerald-300">{pct}%</span></div>
        <div className="h-2 rounded-full bg-black/40 overflow-hidden" role="progressbar" aria-label="Progresso da meta mensal" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-emerald-500" style={{width:pct+'%'}}/></div>
        <p className="text-[11px] text-neutral-400">{pct===100?'Meta alcançada! Oss!':'Meta pessoal de referência, sem efeito na graduação.'} A escolha vale nesta sessão.</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#151e17] p-4">
        <h3 className="flex items-center gap-2 font-bold text-sm"><TrendingUp size={17} className="text-emerald-400"/> Evolução dos últimos 6 meses</h3>
        <div className="mt-5 grid grid-cols-6 gap-2" aria-label="Check-ins por mês">{history.chart.map(x=><div key={x.month} className="flex flex-col items-center min-w-0" aria-label={monthLabel(x.month)+': '+x.count+' check-ins'}><span className="text-xs font-bold text-neutral-200 tabular-nums">{x.count}</span><div className="mt-1 h-24 w-full flex items-end justify-center"><div className={'w-full max-w-[30px] rounded-t-md '+(x.month===currentMonth?'bg-emerald-400':'bg-emerald-800')} style={{height:x.count?Math.max(5,x.count/max*100)+'%':'2px'}}/></div><span className="mt-2 text-[11px] text-neutral-400">{shortMonth(x.month)}</span></div>)}</div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#151e17] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="capitalize font-bold text-sm">{monthLabel(month)}</h3><div className="flex gap-1"><button type="button" aria-label="Mês anterior" onClick={()=>{setMonth(v=>shiftMonth(v,-1));setExpanded(false)}} className="rounded-lg bg-white/5 p-2"><ChevronLeft size={17}/></button><button type="button" aria-label="Próximo mês" disabled={month>=currentMonth} onClick={()=>{setMonth(v=>shiftMonth(v,1));setExpanded(false)}} className="rounded-lg bg-white/5 p-2 disabled:opacity-30"><ChevronRight size={17}/></button></div></div>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-neutral-400">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(d=><span key={d}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">{Array.from({length:offset},(_,i)=><span key={'empty'+i}/>)}{Array.from({length:dayCount},(_,i)=>{const day=i+1;const date=month+'-'+String(day).padStart(2,'0');const checked=history.days.has(date);return <span key={date} aria-label={dateLabel(date)+(checked?', com check-in':', sem check-in registrado')} className={'aspect-square rounded-md flex items-center justify-center text-xs font-semibold tabular-nums '+(checked?'bg-emerald-600 text-white':date>today?'text-neutral-600':'bg-black/20 text-neutral-400')+(date===today?' ring-1 ring-emerald-300':'')}>{day}</span>})}</div>
        <p className="text-xs text-neutral-400"><span className="inline-block h-2 w-2 rounded-sm bg-emerald-500 mr-2"/> {history.monthly.length} check-ins em {history.days.size} dias neste mês.</p>
      </div>
      <div className="space-y-2">
        <h3 className="font-bold text-sm">Registros do mês</h3>
        {!rows.length&&<p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-neutral-400">Nenhum check-in registrado neste mês.</p>}
        {rows.map(r=><div key={r.sessionId+'|'+r.dateIso} className="flex gap-3 items-center rounded-xl bg-[#151e17] border border-white/10 p-3"><CalendarCheck size={18} className="shrink-0 text-emerald-400"/><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-white break-words">{byId.get(r.sessionId)?.title||'Treino registrado'}</p><p className="text-xs text-neutral-400">{dateLabel(r.dateIso)}</p></div><span className="text-[10px] font-bold text-emerald-300">Confirmado</span></div>)}
        {history.monthly.length>5&&<button type="button" onClick={()=>setExpanded(v=>!v)} className="w-full text-xs font-bold text-emerald-300 py-2">{expanded?'Ver menos':'Ver todos os registros'}</button>}
      </div>
      <button type="button" onClick={onOpenCheckIn} className="w-full rounded-xl bg-[#238852] py-3 text-sm font-bold text-white hover:bg-emerald-600">Abrir check-in</button>
      <p className="text-[11px] leading-relaxed text-neutral-400">Indicadores calculados apenas com seus check-ins salvos na turma e sede atuais. Confirmações futuras ficam fora dos totais. Check-in indica intenção de participar, não presença física verificada. Semanas consecutivas: pelo menos um check-in por semana; a semana atual ainda pode ser completada.</p>
    </>}
  </section>
}
