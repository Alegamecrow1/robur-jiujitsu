import React, { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, ExternalLink, Globe, RefreshCw, Search } from 'lucide-react';

const SITE = 'https://roburjiujitsu.wordpress.com/';
const API = 'https://public-api.wordpress.com/wp/v2/sites/roburjiujitsu.wordpress.com/posts';
interface Article { title: string; date: string; url: string; }
const FALLBACK: Article[] = [
  {
    "date": "2026-08-21",
    "title": "Implantação da Compliance na Robur Jiu Jitsu",
    "url": "https://roburjiujitsu.wordpress.com/2026/08/21/implantacao-da-compliance-na-robur-jiu-jitsu/"
  },
  {
    "date": "2025-09-06",
    "title": "Primeira Etapa do Campeonato Baiano FJJEBA – 2025",
    "url": "https://roburjiujitsu.wordpress.com/2025/09/06/primeira-etapa-do-campeonato-baiano-fejjeba-2025/"
  },
  {
    "date": "2024-01-22",
    "title": "Robur Association",
    "url": "https://roburjiujitsu.wordpress.com/2024/01/22/robur-association/"
  },
  {
    "date": "2023-06-30",
    "title": "OPEN Internacional IBJJF RIO 2023",
    "url": "https://roburjiujitsu.wordpress.com/2023/06/30/open-internacional-ibjjf-rio-2023/"
  },
  {
    "date": "2023-05-23",
    "title": "Brasil Cup BCJ Tour Salvador",
    "url": "https://roburjiujitsu.wordpress.com/2023/05/23/brasil-cup-bcj-tour-salvador/"
  },
  {
    "date": "2023-01-03",
    "title": "Graduação Robur Jiu Jitsu Salvador 2022",
    "url": "https://roburjiujitsu.wordpress.com/2023/01/03/graduacao-robur-jiu-jitsu-salvador-2022/"
  },
  {
    "date": "2022-12-13",
    "title": "Graduação Robur Jiu Jitsu Irará 2022",
    "url": "https://roburjiujitsu.wordpress.com/2022/12/13/graduacao-na-robur-jiu-jitsu-irara-2022/"
  },
  {
    "date": "2022-03-21",
    "title": "Campeonato Interno de 2022",
    "url": "https://roburjiujitsu.wordpress.com/2022/03/21/campeonato-interno-de-2022/"
  },
  {
    "date": "2021-11-18",
    "title": "Programação da Robur Jiu Jitsu – agitado final de ano!",
    "url": "https://roburjiujitsu.wordpress.com/2021/11/18/programacao-da-robur-jiu-jitsu-agitado-final-de-ano/"
  },
  {
    "date": "2021-08-03",
    "title": "Ação Social – Lar Fonte da Fraternidade",
    "url": "https://roburjiujitsu.wordpress.com/2021/08/03/acao-social-lar-fonte-da-fraternidade/"
  },
  {
    "date": "2021-02-19",
    "title": "TREINO ABERTO – Fevereiro de 2021",
    "url": "https://roburjiujitsu.wordpress.com/2021/02/19/treino-aberto-fevereiro-de-2021/"
  }
];
const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const category = (title: string) => {
  const t = normalize(title);
  if (/campeonato|cup|competicao|ibjjf|open internacional/.test(t)) return 'Campeonatos';
  if (/graduacao|faixa/.test(t)) return 'Graduações';
  if (/social|solidari|kimono.?bank/.test(t)) return 'Ações sociais';
  return 'Notícias';
};
const validUrl = (s: unknown): s is string => {
  if (typeof s !== 'string') return false;
  try { const u = new URL(s); return u.protocol === 'https:' && u.hostname === 'roburjiujitsu.wordpress.com' && !u.username && !u.password; } catch { return false; }
};
// Decode markup as text only; never insert remote HTML into the app.
const plainTitle = (s: string) => {
  const doc = new DOMParser().parseFromString(s, 'text/html');
  return (doc.body.textContent || '').trim();
};
const dateLabel = (date: string) => {
  const d = new Date(date.slice(0,10) + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', {day:'2-digit',month:'long',year:'numeric'});
};
async function fetchArchive(signal: AbortSignal): Promise<Article[]> {
  const all: Article[] = [];
  for (let page = 1; page <= 100; page++) {
    const res = await fetch(API + '?per_page=100&page=' + page + '&_fields=id,date,link,title', {signal, credentials:'omit'});
    if (!res.ok) throw new Error('WordPress indisponível');
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) throw new Error('Resposta inválida');
    for (const p of raw) {
      if (typeof p?.title?.rendered !== 'string' || typeof p?.date !== 'string' || !validUrl(p?.link)) continue;
      const title = plainTitle(p.title.rendered);
      if (title) all.push({title, date:p.date.slice(0,10), url:p.link});
    }
    const pages = Number(res.headers.get('X-WP-TotalPages'));
    if (raw.length < 100 || (pages > 0 && page >= pages)) break;
  }
  if (!all.length) throw new Error('Nenhuma publicação disponível');
  return Array.from(new Map(all.map(a => [a.url,a])).values()).sort((a,b)=>b.date.localeCompare(a.date));
}

export function RoburBlogView() {
  const [articles,setArticles] = useState<Article[]>(FALLBACK);
  const [status,setStatus] = useState<'loading'|'live'|'fallback'>('loading');
  const [retry,setRetry] = useState(0);
  const [search,setSearch] = useState('');
  const [filter,setFilter] = useState('Todos');
  const [limit,setLimit] = useState(12);
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;
    setStatus('loading');
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    fetchArchive(controller.signal).then(items => {
      if (mounted) { setArticles(items); setStatus('live'); }
    }).catch(() => { if (mounted) setStatus('fallback'); }).finally(() => window.clearTimeout(timeout));
    return () => { mounted = false; controller.abort(); window.clearTimeout(timeout); };
  }, [retry]);
  const found = articles.filter(a => (filter === 'Todos' || category(a.title) === filter) && normalize(a.title).includes(normalize(search.trim())));
  const feature = filter === 'Todos' && !search.trim() ? found[0] : undefined;
  const remaining = feature ? found.slice(1) : found;
  return <section className="space-y-5 text-white" aria-label="Blog oficial Robur">
    <header className="overflow-hidden relative rounded-3xl border border-emerald-800/60 bg-gradient-to-br from-[#1b452f] via-[#101b15] to-[#0b0e0c] p-5 sm:p-7">
      <div className="absolute -top-20 -right-10 h-56 w-56 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none"/>
      <div className="relative flex items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.22em] uppercase text-emerald-300">Glória e Brio · Robur</p><h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">Blog oficial</h1><p className="mt-2 text-sm text-neutral-300">Histórias, conquistas e notícias da nossa comunidade.</p></div><BookOpen size={32} className="text-emerald-300 shrink-0"/></div>
      <a href={SITE+'blog/'} target="_blank" rel="noopener noreferrer" className="relative mt-5 inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-sm font-bold">Visitar site oficial <ExternalLink size={15}/></a>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400"><span className="flex items-center gap-2"><Globe size={15} className="text-emerald-400"/>{status === 'live' ? articles.length + ' publicações do WordPress' : status === 'loading' ? 'Buscando publicações oficiais…' : 'Seleção de publicações oficiais'}</span><button type="button" disabled={status === 'loading'} onClick={()=>setRetry(x=>x+1)} className="flex items-center gap-1.5 px-2 py-1 text-emerald-300 disabled:opacity-50"><RefreshCw size={14} className={status === 'loading' ? 'animate-spin' : ''}/> Atualizar</button></div>
    {status === 'fallback' && <p role="status" className="text-xs leading-relaxed rounded-xl border border-white/10 bg-white/5 p-3 text-neutral-300">Não foi possível sincronizar todo o arquivo agora. As publicações disponíveis continuam acessíveis; consulte o site oficial para ver as demais.</p>}
    <div className="relative"><Search className="absolute left-3 top-3.5 text-neutral-400" size={19}/><input value={search} onChange={e=>{setSearch(e.target.value);setLimit(12)}} placeholder="Buscar artigos..." aria-label="Buscar publicações" className="w-full rounded-xl border border-white/10 bg-[#111712] pl-10 pr-4 py-3 text-sm outline-none focus:border-emerald-500"/></div>
    <div className="flex flex-wrap gap-2">{['Todos','Notícias','Campeonatos','Graduações','Ações sociais'].map(c=><button type="button" key={c} aria-pressed={filter===c} onClick={()=>{setFilter(c);setLimit(12)}} className={'rounded-full border px-3 py-2 text-xs font-bold '+(filter===c?'bg-emerald-700 border-emerald-500':'bg-[#111712] border-white/10 text-neutral-300')}>{c}</button>)}</div>
    {feature && <a href={feature.url} target="_blank" rel="noopener noreferrer" className="block rounded-2xl overflow-hidden border border-emerald-800/70 bg-gradient-to-br from-[#173323] to-[#101611] p-5 sm:p-6 hover:border-emerald-400 transition-colors"><div className="flex items-center justify-between gap-2"><span className="text-xs uppercase font-bold tracking-widest text-emerald-300">Em destaque</span><BookOpen size={26} className="text-emerald-400"/></div><p className="mt-5 text-xs text-neutral-300">{dateLabel(feature.date)}</p><h2 className="mt-2 text-xl sm:text-2xl font-black">{feature.title}</h2><span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-emerald-300">Ler artigo completo <ArrowUpRight size={17}/></span></a>}
    {remaining.length > 0 && <h2 className="text-lg font-bold">Publicações {filter!=='Todos'?'· '+filter:''}</h2>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{remaining.slice(0,limit).map(a=><a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="group rounded-2xl border border-white/10 bg-[#111612] p-4 flex flex-col gap-3 min-h-[168px] hover:border-emerald-600 transition-colors"><div className="flex items-center gap-2"><span className="rounded-lg bg-emerald-900/50 text-emerald-300 p-2"><BookOpen size={18}/></span><span className="text-[11px] font-semibold text-emerald-300">{category(a.title)}</span></div><h3 className="font-bold leading-snug flex-1">{a.title}</h3><div className="flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-400"><CalendarDays size={13}/>{dateLabel(a.date)}</div><span className="flex items-center justify-between text-xs font-semibold text-emerald-300">Ler artigo completo <ArrowUpRight size={15}/></span></a>)}</div>
    {!found.length && <p className="text-center text-neutral-400 text-sm py-10">Nenhuma publicação encontrada. Tente outro termo.</p>}
    {remaining.length>limit && <button type="button" onClick={()=>setLimit(n=>n+12)} className="w-full rounded-xl border border-emerald-700 py-3 text-sm font-bold text-emerald-300">Carregar mais publicações</button>}
    <footer className="text-center text-xs leading-relaxed text-neutral-400 border-t border-white/10 pt-4">Fonte: <a className="text-emerald-300 underline" href={SITE+'blog/'} target="_blank" rel="noopener noreferrer">Blog oficial Robur Jiu Jitsu</a>. Os artigos completos e suas fotos são abertos na publicação original.</footer>
  </section>;
}
