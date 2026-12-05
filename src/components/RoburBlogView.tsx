import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, CalendarDays, ChevronRight, ExternalLink, Globe, Image as ImageIcon, RefreshCw, Search, X } from 'lucide-react';

const SITE = 'https://roburjiujitsu.wordpress.com/';
const API = 'https://public-api.wordpress.com/wp/v2/sites/roburjiujitsu.wordpress.com/posts';
const API_V1 = 'https://public-api.wordpress.com/rest/v1.1/sites/roburjiujitsu.wordpress.com/posts/';
const BLOG_REFRESH_MS = 60_000;
const BLOG_ARCHIVE_REFRESH_MS = 15 * 60_000;
let lastArchive: Article[] | null = null;
let lastArchiveSync = 0;
let lastBlogSync = 0;
interface Article { title: string; date: string; url: string; slug?: string; author?: string; cover?: string; excerpt?: string; content?: string; }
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

const plain = (html: unknown) => typeof html === 'string' ? (new DOMParser().parseFromString(html, 'text/html').body.textContent || '').trim() : '';
const dateLabel = (date: string) => {
  const d = new Date(date.slice(0,10) + 'T12:00:00');
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', {day:'2-digit',month:'long',year:'numeric'});
};
function safeLink(value: unknown, base = SITE): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return;
  try { const u = new URL(value, base); if (u.protocol === 'https:' && !u.username && !u.password) return u.href; } catch {}
}
function safeImage(value: unknown): string | undefined {
  const url = safeLink(value);
  if (!url) return;
  const host = new URL(url).hostname;
  if (host === 'roburjiujitsu.wordpress.com' || host === 'roburjiujitsu.files.wordpress.com' || host === 'i0.wp.com' || host === 'i1.wp.com' || host === 'i2.wp.com' || host === 'i3.wp.com' || host === 'secure.gravatar.com') return url;
}
function firstPhoto(html: string): string | undefined {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  for (const img of Array.from(doc.querySelectorAll('img'))) {
    const src = safeImage(img.getAttribute('data-src')) || safeImage(img.getAttribute('src'));
    if (src) return src;
  }
}
function parseV1(p: any): Article | null {
  if (!validUrl(p?.URL) || typeof p?.date !== 'string') return null;
  const title = plain(p.title);
  if (!title) return null;
  const content = typeof p.content === 'string' && p.content.trim() ? p.content : undefined;
  return { title, date:p.date.slice(0,10),url:p.URL,slug:p.slug,author:plain(p.author?.name),excerpt:plain(p.excerpt),
    content,cover:safeImage(p.featured_image)||safeImage(p.post_thumbnail?.URL)||(content?firstPhoto(content):undefined) };
}
function parseV2(p: any): Article | null {
  if (!validUrl(p?.link) || typeof p?.date !== 'string') return null;
  const title = plain(p.title?.rendered);
  if (!title) return null;
  const content = typeof p.content?.rendered === 'string' && !p.content?.protected && p.content.rendered.trim() ? p.content.rendered : undefined;
  return {title,date:p.date.slice(0,10),url:p.link,slug:p.slug,author:plain(p._embedded?.author?.[0]?.name),excerpt:plain(p.excerpt?.rendered),
    content,cover:safeImage(p._embedded?.['wp:featuredmedia']?.[0]?.source_url)||(content?firstPhoto(content):undefined)};
}
async function json(url: string, signal: AbortSignal) {
  const res = await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache'});
  if (!res.ok) throw new Error('WordPress indisponível');
  return {data:await res.json(),headers:res.headers};
}
async function fetchArchive(signal: AbortSignal): Promise<Article[]> {
  const all: Article[] = [];
  try {
    for(let offset=0;offset<10000;offset+=30){
      const {data} = await json(API_V1+'?number=30&offset='+offset+'&fields=ID,URL,slug,date,title,author,excerpt,featured_image,post_thumbnail,content',signal);
      if(!Array.isArray(data?.posts))throw new Error('Resposta inválida');
      for(const p of data.posts){const a=parseV1(p);if(a)all.push(a);}
      if(data.posts.length<30 || (Number(data.found)>0 && offset+data.posts.length>=Number(data.found)))break;
    }
    if(!all.length)throw new Error('Sem publicações');
  } catch(e){
    if(signal.aborted)throw e;
    all.length=0;
    for(let page=1;page<=100;page++){
      const {data,headers}=await json(API+'?per_page=30&page='+page+'&_embed=author,wp:featuredmedia',signal);
      if(!Array.isArray(data))throw new Error('Resposta inválida');
      for(const p of data){const a=parseV2(p);if(a)all.push(a);}
      const pages=Number(headers.get('X-WP-TotalPages'));
      if(data.length<30||(pages>0&&page>=pages))break;
    }
    if(!all.length)throw new Error('Sem publicações');
  }
  return Array.from(new Map(all.map(a=>[a.url,a])).values()).sort((a,b)=>b.date.localeCompare(a.date));
}
// Refresh only the recent posts between complete archive refreshes.
async function fetchRecent(signal:AbortSignal):Promise<Article[]>{
  try{
    const {data}=await json(API_V1+'?number=30&order=DESC&order_by=date&fields=ID,URL,slug,date,title,author,excerpt,featured_image,post_thumbnail,content',signal);
    if(!Array.isArray(data?.posts))throw Error('Resposta inválida');
    const items=data.posts.map(parseV1).filter((a:Article|null):a is Article=>a!==null);
    if(!items.length)throw Error('Sem publicações');
    return items;
  }catch(e){
    if(signal.aborted)throw e;
    const {data}=await json(API+'?per_page=30&orderby=date&order=desc&_embed=author,wp:featuredmedia',signal);
    if(!Array.isArray(data))throw Error('Resposta inválida');
    const items=data.map(parseV2).filter((a:Article|null):a is Article=>a!==null);
    if(!items.length)throw Error('Sem publicações');
    return items;
  }
}
async function fetchArticle(article: Article,signal:AbortSignal):Promise<Article>{
  const slug=article.slug || new URL(article.url).pathname.split('/').filter(Boolean).pop();
  if(!slug)throw new Error('Publicação indisponível');
  try{
    const {data}=await json(API_V1+'slug:'+encodeURIComponent(slug),signal);
    const a=parseV1(data);if(a?.content)return a;
  }catch(e){if(signal.aborted)throw e;}
  const {data}=await json(API+'?slug='+encodeURIComponent(slug)+'&_embed=author,wp:featuredmedia',signal);
  const a=Array.isArray(data)?parseV2(data[0]):null;
  if(!a?.content)throw new Error('Publicação indisponível');
  return a;
}
// Render only a restricted set of HTML elements as React nodes.
// No WordPress scripts, forms, inline styles, event handlers, iframes or arbitrary HTML execution.
const SAFE_TAGS=new Set(['p','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','del','blockquote','ul','ol','li','figure','figcaption','div','span','br','hr','table','thead','tbody','tr','th','td','pre','code','small','sup','sub']);
const DROP_TAGS=new Set(['script','style','iframe','object','embed','form','input','button','textarea','select','svg','math','link','meta','noscript','template','video','audio','source']);
function articleNodes(html:string, base:string, zoom:(src:string,alt:string)=>void):React.ReactNode[] {
  const doc=new DOMParser().parseFromString(html,'text/html');
  function render(node:Node,key:string):React.ReactNode{
    if(node.nodeType===Node.TEXT_NODE)return node.textContent;
    if(node.nodeType!==Node.ELEMENT_NODE)return null;
    const el=node as HTMLElement;const tag=el.tagName.toLowerCase();
    if(DROP_TAGS.has(tag))return null;
    if(tag==='img'){
      const src=safeImage(el.getAttribute('data-src'))||safeImage(el.getAttribute('src'));
      if(!src)return null;
      const alt=el.getAttribute('alt')||'Foto da publicação Robur';
      return <img key={key} src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" tabIndex={0} role="button" aria-label={'Ampliar: '+alt} onClick={()=>zoom(src,alt)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();zoom(src,alt)}}} className="w-auto max-w-full h-auto rounded-xl my-3 mx-auto cursor-zoom-in"/>;
    }
    const children=Array.from(el.childNodes).map((child,i)=>render(child,key+'-'+i));
    if(tag==='a'){
      // Photo links remain zoomable without navigating out of Robur.
      if(el.querySelector('img'))return <React.Fragment key={key}>{children}</React.Fragment>;
      const href=safeLink(el.getAttribute('href'),base);
      return href?<a key={key} href={href} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline break-words">{children}</a>:<React.Fragment key={key}>{children}</React.Fragment>;
    }
    if(!SAFE_TAGS.has(tag))return <React.Fragment key={key}>{children}</React.Fragment>;
    const classes:Record<string,string>={p:'my-4 leading-relaxed',h1:'text-2xl font-bold mt-7 mb-3',h2:'text-xl font-bold mt-7 mb-3',h3:'text-lg font-bold mt-5 mb-2',h4:'font-bold mt-4',ul:'list-disc pl-6 my-4 space-y-2',ol:'list-decimal pl-6 my-4 space-y-2',blockquote:'border-l-4 border-emerald-500 pl-4 italic my-5',figure:'my-5',figcaption:'text-xs text-neutral-400 text-center mt-2',table:'w-full border-collapse text-sm my-4',td:'border border-white/15 p-2',th:'border border-white/15 p-2 font-bold',hr:'border-white/15 my-6',pre:'whitespace-pre-wrap break-words bg-black/30 p-3 rounded-xl'};
    return React.createElement(tag,{key,className:classes[tag]},tag==='br'||tag==='hr'?undefined:children);
  }
  return Array.from(doc.body.childNodes).map((n,i)=>render(n,String(i)));
}

function Cover({article,large=false}:{article:Article;large?:boolean}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[article.cover]);
  return <div className={'relative overflow-hidden bg-gradient-to-br from-[#183e2b] to-[#0b1510] '+(large?'aspect-[16/9]':'aspect-[16/10]')}>
    {article.cover&&!failed?<img src={article.cover} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} className="w-full h-full object-cover"/>:<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-emerald-300/70"><ImageIcon size={36}/><span className="text-xs">Robur Jiu Jitsu</span></div>}
  </div>;
}

export function RoburBlogView() {
  const [articles,setArticles]=useState<Article[]>(()=>lastArchive||FALLBACK);
  const [status,setStatus]=useState<'loading'|'live'|'fallback'>(()=>lastArchive?'live':'loading');
  const [lastSync,setLastSync]=useState(lastBlogSync);
  const [syncing,setSyncing]=useState(false);
  const [retry,setRetry]=useState(0);
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('Todos');
  const [limit,setLimit]=useState(12);
  const [selected,setSelected]=useState<Article|null>(null);
  const [detail,setDetail]=useState<Article|null>(null);
  const [detailStatus,setDetailStatus]=useState<'loading'|'ready'|'error'>('loading');
  const [detailRetry,setDetailRetry]=useState(0);
  const [photo,setPhoto]=useState<{src:string;alt:string}|null>(null);
  const top=useRef<HTMLElement|null>(null);
  const previousScroll=useRef(0);
  useEffect(()=>{
    let active=true,controller:AbortController|null=null;
    let timer:number|undefined;
    const sync=async(forceArchive=false)=>{
      if(!active||controller||!navigator.onLine)return;
      const c=new AbortController();controller=c;setSyncing(true);
      const full=forceArchive||!lastArchive||Date.now()-lastArchiveSync>=BLOG_ARCHIVE_REFRESH_MS;
      timer=window.setTimeout(()=>c.abort(),25000);
      try{
        const result=full?await fetchArchive(c.signal):await fetchRecent(c.signal);
        if(!active||c.signal.aborted)return;
        // A full sync also removes articles that have been unpublished.
        // A recent sync updates new/edited posts while preserving older articles.
        const merged=full?result:Array.from(new Map([...(lastArchive||[]),...result].map(a=>[a.url,a])).values()).sort((a,b)=>b.date.localeCompare(a.date));
        lastArchive=merged;if(full)lastArchiveSync=Date.now();
        lastBlogSync=Date.now();
        setArticles(merged);setLastSync(lastBlogSync);setStatus('live');
      }catch{
        if(active)setStatus('fallback');
      }finally{
        window.clearTimeout(timer);controller=null;if(active)setSyncing(false);
      }
    };
    const refresh=()=>{if(document.visibilityState==='visible')void sync()};
    void sync(retry>0);
    const interval=window.setInterval(refresh,BLOG_REFRESH_MS);
    window.addEventListener('online',refresh);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return()=>{active=false;controller?.abort();window.clearTimeout(timer);window.clearInterval(interval);window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)};
  },[retry]);
  useEffect(()=>{
    if(!selected)return;
    const c=new AbortController();let active=true;
    if(selected.content){setDetail(selected);setDetailStatus('ready');return;}
    setDetail(null);setDetailStatus('loading');
    const timer=window.setTimeout(()=>c.abort(),20000);
    fetchArticle(selected,c.signal).then(a=>{if(active){setDetail(a);setDetailStatus('ready');setArticles(list=>list.map(x=>x.url===selected.url?a:x))}}).catch(()=>{if(active)setDetailStatus('error')}).finally(()=>window.clearTimeout(timer));
    return()=>{active=false;c.abort();window.clearTimeout(timer)};
  },[selected,detailRetry]);
  useEffect(()=>{
    if(!photo)return;
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setPhoto(null)};
    window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);
  },[photo]);
  const open=(a:Article)=>{previousScroll.current=window.scrollY;setDetail(a.content?a:null);setDetailStatus(a.content?'ready':'loading');setSelected(a);top.current?.scrollIntoView({block:'start'});};
  const back=()=>{setPhoto(null);setSelected(null);setDetail(null);requestAnimationFrame(()=>window.scrollTo(0,previousScroll.current));};
  const found=articles.filter(a=>(filter==='Todos'||category(a.title)===filter)&&normalize(a.title+' '+(a.excerpt||'')).includes(normalize(search.trim())));
  const feature=filter==='Todos'&&!search.trim()?found[0]:undefined;
  const remaining=feature?found.slice(1):found;
  if(selected){
    const a=detail||selected;
    return <section ref={top} className="space-y-4 text-white scroll-mt-24" aria-label="Leitor do blog Robur">
      <button type="button" onClick={back} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-bold"><ArrowLeft size={18}/> Voltar ao blog</button>
      <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#101611]">
        <Cover article={a} large/>
        <div className="px-5 sm:px-8 py-6">
          <p className="text-xs uppercase tracking-widest font-bold text-emerald-300">{category(a.title)} · Blog oficial</p>
          <h1 className="mt-3 text-2xl sm:text-4xl font-black leading-tight">{a.title}</h1>
          <p className="mt-3 text-xs text-neutral-400">{dateLabel(a.date)}{a.author?' · '+a.author:''}</p>
          <div className="border-t border-white/10 mt-5 pt-2">
            {detailStatus==='loading'&&<div role="status" className="flex items-center gap-2 py-8 text-sm text-neutral-300"><RefreshCw className="animate-spin" size={18}/> Carregando artigo e fotografias…</div>}
            {detailStatus==='error'&&<div role="alert" className="py-6 space-y-3"><p className="text-sm text-amber-200">Não foi possível carregar o artigo do WordPress.</p><button onClick={()=>setDetailRetry(n=>n+1)} className="px-4 py-2 rounded-lg bg-emerald-700 text-sm font-bold">Tentar novamente</button></div>}
            {detailStatus==='ready'&&a.content&&<div className="text-base leading-relaxed text-neutral-200 break-words">{articleNodes(a.content,a.url,(src,alt)=>setPhoto({src,alt}))}</div>}
          </div>
          <footer className="mt-6 border-t border-white/10 pt-4 text-xs text-neutral-400">Publicação original: Robur Jiu Jitsu · <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-emerald-300 inline-flex gap-1 items-center">Ver fonte <ExternalLink size={12}/></a></footer>
        </div>
      </article>
      {photo&&<div role="dialog" aria-modal="true" aria-label="Fotografia ampliada" className="fixed z-[100] inset-0 bg-black/95 flex flex-col items-center justify-center p-4" onClick={()=>setPhoto(null)}><button type="button" autoFocus aria-label="Fechar fotografia" className="absolute top-4 right-4 p-3 bg-white/10 rounded-full text-white"><X size={24}/></button><img src={photo.src} alt={photo.alt} referrerPolicy="no-referrer" className="max-w-full max-h-[85vh] object-contain" onClick={e=>e.stopPropagation()}/><p className="text-sm text-neutral-300 mt-3">{photo.alt}</p></div>}
    </section>;
  }
  return <section ref={top} className="space-y-5 text-white scroll-mt-24" aria-label="Blog oficial Robur">
    <header className="rounded-3xl border border-emerald-800/60 bg-gradient-to-br from-[#1b452f] via-[#101b15] to-[#0b0e0c] p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.22em] uppercase text-emerald-300">Glória e Brio · Robur</p><h1 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">Blog oficial</h1><p className="mt-2 text-sm text-neutral-300">Histórias, conquistas e notícias da nossa comunidade.</p></div><BookOpen size={32} className="text-emerald-300 shrink-0"/></div>
    </header>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400"><span className="flex items-center gap-2"><Globe size={15} className="text-emerald-400"/>{status==='live'?articles.length+' publicações oficiais':status==='loading'?'Buscando publicações oficiais…':'Arquivo de publicações'}</span><button type="button" disabled={syncing} onClick={()=>setRetry(x=>x+1)} className="flex items-center gap-1.5 px-2 py-1 text-emerald-300 disabled:opacity-50"><RefreshCw size={14} className={syncing?'animate-spin':''}/> {syncing?'Sincronizando…':'Atualizar agora'}</button></div>
    <p className="text-xs text-neutral-400">Sincronização automática com o WordPress a cada minuto enquanto o blog estiver aberto.{lastSync?' Última atualização: '+new Date(lastSync).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}</p>
    {status==='fallback'&&<p role="status" className="text-xs rounded-xl border border-white/10 bg-white/5 p-3 text-neutral-300">WordPress temporariamente indisponível. Mostrando as publicações disponíveis; a sincronização será tentada novamente automaticamente.</p>}
    <div className="relative"><Search className="absolute left-3 top-3.5 text-neutral-400" size={19}/><input value={search} onChange={e=>{setSearch(e.target.value);setLimit(12)}} placeholder="Buscar artigos..." aria-label="Buscar publicações" className="w-full rounded-xl border border-white/10 bg-[#111712] pl-10 pr-4 py-3 text-sm outline-none focus:border-emerald-500"/></div>
    <div className="flex flex-wrap gap-2">{['Todos','Notícias','Campeonatos','Graduações','Ações sociais'].map(c=><button type="button" key={c} aria-pressed={filter===c} onClick={()=>{setFilter(c);setLimit(12)}} className={'rounded-full border px-3 py-2 text-xs font-bold '+(filter===c?'bg-emerald-700 border-emerald-500':'bg-[#111712] border-white/10 text-neutral-300')}>{c}</button>)}</div>
    {feature&&<button type="button" onClick={()=>open(feature)} className="text-left w-full overflow-hidden rounded-2xl border border-emerald-800/70 bg-[#111b14] hover:border-emerald-400 transition-colors"><Cover article={feature} large/><div className="p-5"><p className="text-xs uppercase tracking-widest font-bold text-emerald-300">Em destaque</p><p className="mt-2 text-xs text-neutral-400">{dateLabel(feature.date)}</p><h2 className="mt-2 text-xl sm:text-2xl font-black">{feature.title}</h2>{feature.excerpt&&<p className="mt-2 text-sm text-neutral-300 line-clamp-3">{feature.excerpt}</p>}<span className="mt-4 flex items-center gap-2 text-sm font-bold text-emerald-300">Ler artigo <ChevronRight size={18}/></span></div></button>}
    {remaining.length>0&&<h2 className="text-lg font-bold">Publicações</h2>}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{remaining.slice(0,limit).map(a=><button type="button" key={a.url} onClick={()=>open(a)} className="text-left overflow-hidden rounded-2xl border border-white/10 bg-[#111612] flex flex-col hover:border-emerald-600 transition-colors"><Cover article={a}/><div className="p-4 flex flex-col flex-1 gap-2"><span className="text-[11px] font-semibold text-emerald-300">{category(a.title)}</span><h3 className="font-bold leading-snug">{a.title}</h3>{a.excerpt&&<p className="text-xs text-neutral-400 line-clamp-2">{a.excerpt}</p>}<div className="flex items-center gap-1.5 text-[11px] text-neutral-400 mt-auto pt-2"><CalendarDays size={13}/>{dateLabel(a.date)}</div><span className="flex items-center justify-between text-xs font-semibold text-emerald-300">Ler artigo <ChevronRight size={15}/></span></div></button>)}</div>
    {!found.length&&<p className="text-center text-neutral-400 text-sm py-10">Nenhuma publicação encontrada.</p>}
    {remaining.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+12)} className="w-full rounded-xl border border-emerald-700 py-3 text-sm font-bold text-emerald-300">Carregar mais publicações</button>}
    <footer className="text-center text-xs text-neutral-400 border-t border-white/10 pt-4">Fonte: Blog oficial Robur Jiu Jitsu · conteúdo original do WordPress.</footer>
  </section>;
}
