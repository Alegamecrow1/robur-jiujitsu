import type { TrainingCheckIn } from '../services/firebaseDb';

export function shiftMonth(month: string, offset: number): string {
  const [year,m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year,m-1+offset,1));
  return d.toISOString().slice(0,7);
}

export function validHistoryDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date+'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === date;
}

function weekStart(date: string): string {
  const d = new Date(date+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7);
  return d.toISOString().slice(0,10);
}
function previousWeek(date: string): string {
  const d = new Date(date+'T00:00:00Z');
  d.setUTCDate(d.getUTCDate()-7);
  return d.toISOString().slice(0,10);
}

export function buildTrainingHistory(records: readonly TrainingCheckIn[], uid: string, athleteId: string, today: string, month: string) {
  const unique = new Map<string, TrainingCheckIn>();
  for (const r of records) {
    if (!uid || r.uid !== uid || r.athleteId !== athleteId || !validHistoryDate(r.dateIso) || !r.sessionId) continue;
    unique.set(r.sessionId+'|'+r.dateIso,r);
  }
  const own = [...unique.values()].sort((a,b)=>b.dateIso.localeCompare(a.dateIso)||b.confirmedAt.localeCompare(a.confirmedAt));
  const elapsed = own.filter(r=>r.dateIso<=today);
  const upcoming = own.filter(r=>r.dateIso>today).reverse();
  const monthly = elapsed.filter(r=>r.dateIso.startsWith(month+'-'));
  const days = new Set(monthly.map(r=>r.dateIso));
  const weeks = new Set(elapsed.map(r=>weekStart(r.dateIso)));
  let cursor = weekStart(today);
  if (!weeks.has(cursor)) cursor = previousWeek(cursor);
  let streak = 0;
  while (weeks.has(cursor)) { streak++; cursor=previousWeek(cursor); }
  const chart = Array.from({length:6},(_,i)=>{
    const key=shiftMonth(today.slice(0,7),i-5);
    return {month:key,count:elapsed.filter(r=>r.dateIso.startsWith(key+'-')).length};
  });
  return {elapsed, upcoming, monthly, days, streak, chart, total:elapsed.length, currentMonthCount:elapsed.filter(r=>r.dateIso.startsWith(today.slice(0,7)+'-')).length};
}
