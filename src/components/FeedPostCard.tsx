import React, { useEffect, useRef, useState } from 'react';
import { AthleteProfile, FeedPost, PostFilterStyle, PostReactions } from '../types/robur';
import { isAthleteAdmin } from '../utils/socialLogic';
import {getYouTubeVideoId,youtubeEmbedUrl,canonicalYouTubeUrl} from '../utils/youtubeVideo';
import {parseDriveVideoLink,driveVideoUrl} from '../utils/driveVideo';
import { BjjBeltVisual } from './BjjBeltVisual';
import { AthleteAvatar } from './AthleteAvatar';
import {
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Trash2,
  MoreHorizontal,
  Smile,
  ChevronDown,
  ImageOff,
} from 'lucide-react';

interface FeedPostCardProps {
  post: FeedPost;
  currentAthlete: AthleteProfile;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, commentText: string) => void;
  onReactToPost?: (postId: string, reactionKey: keyof PostReactions) => void;
  onDeletePost?: (postId: string) => void;
  onMessageAuthor?: (athleteId: string) => void;
  onInspectAthlete?: (athleteId: string) => void;
}

const QUICK_COMMENT_CHIPS = [
  'Oss! 🥋',
  'Glória e Brio! 🔥',
  'Técnica pura no tatame! 💪',
];

export function getFilterCssClass(filter?: PostFilterStyle): string {
  switch (filter) {
    case 'emerald':
      return 'contrast-115 saturate-125 hue-rotate-[-8deg]';
    case 'bw':
      return 'grayscale contrast-125';
    case 'contrast':
      return 'contrast-135 brightness-95 saturate-110';
    case 'warm':
      return 'sepia-[.25] contrast-110 saturate-125';
    default:
      return '';
  }
}

export const FeedPostCard: React.FC<FeedPostCardProps> = ({
  post, currentAthlete, onToggleLike, onToggleSave, onAddComment,
  onReactToPost, onDeletePost, onMessageAuthor, onInspectAthlete,
}) => {
  const [commentText,setCommentText]=useState('');
  const [showAllComments,setShowAllComments]=useState(false);
  const [showCaption,setShowCaption]=useState(false);
  const [menu,setMenu]=useState(false);
  const [reactionMenu,setReactionMenu]=useState(false);
  const [heartBurst,setHeartBurst]=useState(false);
  const [floatingEmoji,setFloatingEmoji]=useState<string|null>(null);
  const [mediaError,setMediaError]=useState(false);
  const [aspect,setAspect]=useState(1);
  const [confirmDelete,setConfirmDelete]=useState(false);
  const inputRef=useRef<HTMLInputElement>(null);
  const menuRef=useRef<HTMLDivElement>(null);
  const reactionRef=useRef<HTMLDivElement>(null);
  const burstTimer=useRef<number|undefined>(undefined);
  const emojiTimer=useRef<number|undefined>(undefined);
  const lastTap=useRef(0);
  useEffect(()=>{setMediaError(false);setAspect(1)},[post.mediaUrl]);
  useEffect(()=>{
    const close=(e:PointerEvent)=>{
      if(!menuRef.current?.contains(e.target as Node)){setMenu(false);setConfirmDelete(false);}
      if(!reactionRef.current?.contains(e.target as Node))setReactionMenu(false);
    };
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);setConfirmDelete(false);setReactionMenu(false)}};
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)};
  },[]);
  useEffect(()=>()=>{window.clearTimeout(burstTimer.current);window.clearTimeout(emojiTimer.current)},[]);
  const own=post.athleteId===currentAthlete.id;
  const canDelete=(own||isAthleteAdmin(currentAthlete))&&!!onDeletePost;
  const reactions=post.reactions||{oss:0,fire:0,strength:0,trophy:0};
  const reactionOptions=[{key:'oss',emoji:'🥋',label:'Oss'},{key:'fire',emoji:'🔥',label:'Fogo'},{key:'strength',emoji:'💪',label:'Força'},{key:'trophy',emoji:'🏆',label:'Campeão'}] as const;
  const activeReactions=reactionOptions.filter(r=>(reactions[r.key]||0)>0);
  const handleLike=()=>{
    onToggleLike(post.id);
    if(!post.isLiked){setHeartBurst(true);window.clearTimeout(burstTimer.current);burstTimer.current=window.setTimeout(()=>setHeartBurst(false),650)}
  };
  const doubleLike=()=>{
    if(!post.isLiked)onToggleLike(post.id);
    setHeartBurst(true);window.clearTimeout(burstTimer.current);burstTimer.current=window.setTimeout(()=>setHeartBurst(false),650);
  };
  const react=(key:keyof PostReactions,emoji:string)=>{
    onReactToPost?.(post.id,key);setReactionMenu(false);
    setFloatingEmoji(emoji);window.clearTimeout(emojiTimer.current);emojiTimer.current=window.setTimeout(()=>setFloatingEmoji(null),650);
  };
  const submit=(e:React.FormEvent)=>{
    e.preventDefault();if(!commentText.trim())return;
    onAddComment(post.id,commentText.trim());setCommentText('');setShowAllComments(true);
  };
  const inspect=()=>onInspectAthlete?.(post.athleteId);
  const captionLong=post.caption.length>150;
  const caption=captionLong&&!showCaption?post.caption.slice(0,150).trimEnd()+'…':post.caption;
  const mediaRatio=(w:number,h:number)=>{if(w>0&&h>0)setAspect(Math.max(.8,Math.min(1.91,w/h)))};
  const video=post.mediaType==='video';
  const youtubeId=video?getYouTubeVideoId(post.mediaUrl):null;
  const driveFile=video?parseDriveVideoLink(post.mediaUrl):null;
  const action='robur-feed-action flex items-center justify-center rounded-full text-white hover:bg-white/5 min-h-[44px] min-w-[44px]';
  return <article className="robur-post robur-feed-post" data-testid={'post-card-'+post.id}>
    <header className="flex items-center justify-between gap-2 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" onClick={inspect} aria-label={'Ver perfil de '+post.athleteName} className="shrink-0 rounded-full">
          <AthleteAvatar src={post.athleteAvatar} name={post.athleteName} size="sm" isOnline={false}/>
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={inspect} className="max-w-full break-all text-sm font-extrabold text-white hover:text-emerald-300">{post.athleteHandle}</button>
            <BjjBeltVisual belt={post.athleteBelt} stripes={post.athleteStripes} size="xs" showTextLabel={false}/>
          </div>
          <p className="mt-1 text-[11px] text-neutral-400 flex gap-1 items-center"><MapPin className="h-3 w-3 shrink-0 text-emerald-400"/><span className="truncate">{post.location}</span></p>
        </div>
      </div>
      <div ref={menuRef} className="relative shrink-0">
        <button type="button" aria-label="Opções da publicação" aria-expanded={menu} onClick={()=>{setMenu(v=>!v);setConfirmDelete(false)}} className={action}><MoreHorizontal size={23}/></button>
        {menu&&<div className="absolute right-0 top-full z-20 min-w-[190px] rounded-xl border border-white/15 bg-[#19221c] shadow-xl p-1.5 text-sm">
          <button type="button" onClick={()=>{onToggleSave(post.id);setMenu(false)}} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg hover:bg-white/5 text-left"><Bookmark size={16}/>{post.isSaved?'Remover dos salvos':'Salvar publicação'}</button>
          {onInspectAthlete&&<button type="button" onClick={()=>{inspect();setMenu(false)}} className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-white/5">Ver perfil</button>}
          {canDelete&&(!confirmDelete?<button type="button" onClick={()=>setConfirmDelete(true)} className="w-full text-left px-3 py-2.5 rounded-lg text-red-300 hover:bg-red-900/20 flex gap-2 items-center"><Trash2 size={16}/> Excluir publicação</button>:<div className="border-t border-white/10 p-2 space-y-2"><p className="text-xs text-neutral-300">Excluir esta publicação?</p><button type="button" onClick={()=>{onDeletePost?.(post.id);setMenu(false)}} className="w-full rounded-lg bg-red-800 py-2 font-bold">Confirmar exclusão</button><button type="button" onClick={()=>setConfirmDelete(false)} className="w-full py-2 text-xs">Cancelar</button></div>)}
        </div>}
      </div>
    </header>
    <div className="robur-feed-media relative bg-[#070a08] overflow-hidden select-none" style={{aspectRatio:youtubeId||driveFile?16/9:aspect}} onDoubleClick={()=>{if(!video)doubleLike()}} onTouchEnd={()=>{if(video)return;const now=Date.now();if(now-lastTap.current<280){doubleLike();lastTap.current=0}else lastTap.current=now}}>
      {mediaError||!post.mediaUrl?<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-neutral-500"><ImageOff size={30}/><p className="text-xs">Mídia indisponível</p></div>:driveFile?<iframe src={driveVideoUrl(driveFile,true)} title={'Vídeo do Google Drive de '+post.athleteName} loading="lazy" className="w-full h-full border-0" allow="fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:youtubeId?<iframe src={youtubeEmbedUrl(youtubeId)} title={'Vídeo de '+post.athleteName} loading="lazy" className="w-full h-full border-0" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:video?<video src={post.mediaUrl} controls playsInline preload="metadata" onLoadedMetadata={e=>mediaRatio(e.currentTarget.videoWidth,e.currentTarget.videoHeight)} onError={()=>setMediaError(true)} className={'w-full h-full object-contain '+getFilterCssClass(post.filterStyle)}/>:<img src={post.mediaUrl} alt={'Publicação de '+post.athleteName} loading="lazy" decoding="async" onLoad={e=>mediaRatio(e.currentTarget.naturalWidth,e.currentTarget.naturalHeight)} onError={()=>setMediaError(true)} className={'w-full h-full object-contain '+getFilterCssClass(post.filterStyle)}/>}
      {heartBurst&&<div className="absolute inset-0 pointer-events-none grid place-items-center"><Heart className="robur-feed-heart h-20 w-20 fill-white text-white drop-shadow-lg"/></div>}
      {floatingEmoji&&<div className="absolute inset-0 grid place-items-center pointer-events-none text-6xl motion-safe:animate-bounce">{floatingEmoji}</div>}
    </div>
    {driveFile&&<a href={driveVideoUrl(driveFile)} target="_blank" rel="noopener noreferrer" className="block px-4 py-2 text-xs font-semibold text-emerald-300">Abrir no Google Drive ↗ (se não reproduzir aqui)</a>}
    {youtubeId&&<a href={canonicalYouTubeUrl(youtubeId)} target="_blank" rel="noopener noreferrer" className="block px-4 py-2 text-xs font-semibold text-emerald-300">Abrir no YouTube ↗</a>}
    <div className="px-4 pb-3">
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1 -ml-2">
          <button type="button" onClick={handleLike} aria-pressed={post.isLiked} aria-label={post.isLiked?'Descurtir':'Curtir'} data-testid={'like-btn-'+post.id} className={action}><Heart size={25} strokeWidth={1.9} className={post.isLiked?'fill-[#49ba75] text-[#49ba75]':''}/></button>
          <button type="button" onClick={()=>{setShowAllComments(true);inputRef.current?.focus()}} aria-label={'Comentar ('+post.comments.length+')'} className={action}><MessageCircle size={25} strokeWidth={1.9}/></button>
          {onMessageAuthor&&!own&&<button type="button" onClick={()=>onMessageAuthor(post.athleteId)} aria-label="Enviar mensagem ao atleta" className={action}><Send size={23} strokeWidth={1.9}/></button>}
          {onReactToPost&&<div className="relative" ref={reactionRef}><button type="button" onClick={()=>setReactionMenu(v=>!v)} aria-expanded={reactionMenu} aria-label="Reações do tatame" className={action}><Smile size={23} strokeWidth={1.9}/></button>
            {reactionMenu&&<div className="absolute bottom-full left-0 mb-2 z-20 flex gap-1 bg-[#19221c] border border-white/15 rounded-full shadow-xl p-1">{reactionOptions.map(r=><button type="button" key={r.key} onClick={()=>react(r.key,r.emoji)} title={r.label} aria-label={r.label} className="h-10 w-10 rounded-full hover:bg-white/10 text-xl">{r.emoji}</button>)}</div>}
          </div>}
        </div>
        <button type="button" onClick={()=>onToggleSave(post.id)} aria-pressed={post.isSaved} aria-label={post.isSaved?'Remover dos salvos':'Salvar publicação'} className={action}><Bookmark size={25} strokeWidth={1.9} className={post.isSaved?'fill-[#49ba75] text-[#49ba75]':''}/></button>
      </div>
      <div className="flex flex-wrap items-center gap-3 py-1">
        <p className="text-sm font-bold text-white tabular-nums">{post.likesCount} {post.likesCount===1?'curtida':'curtidas'}</p>
        {activeReactions.length>0&&<div className="flex gap-2 text-xs text-neutral-400">{activeReactions.map(r=><button key={r.key} type="button" disabled={!onReactToPost} onClick={()=>react(r.key,r.emoji)} aria-label={'Reagir '+r.label} className="rounded-full px-1">{r.emoji} {reactions[r.key]}</button>)}</div>}
      </div>
      {post.caption&&<p className="mt-1 text-sm leading-[1.65] text-neutral-100 whitespace-pre-wrap break-words"><button type="button" onClick={inspect} className="font-extrabold text-white mr-2">{post.athleteHandle}</button>{caption}{captionLong&&<button type="button" onClick={()=>setShowCaption(v=>!v)} className="ml-1 text-neutral-400 text-xs font-semibold">{showCaption?'ver menos':'mais'}</button>}</p>}
      {post.techniqueTag&&<p className="mt-2 text-xs font-semibold text-emerald-400">#{post.techniqueTag}</p>}
      {post.comments.length>0&&<div className="mt-2 space-y-2">
        <button type="button" onClick={()=>setShowAllComments(v=>!v)} aria-expanded={showAllComments} className="text-sm text-neutral-400 hover:text-white flex items-center gap-1">{showAllComments?'Ocultar comentários':post.comments.length===1?'Ver 1 comentário':'Ver todos os '+post.comments.length+' comentários'}<ChevronDown size={13} className={showAllComments?'rotate-180':''}/></button>
        {showAllComments&&<div className="space-y-2 max-h-72 overflow-y-auto">{post.comments.map(c=><div key={c.id} className="flex items-start justify-between gap-2 text-sm"><div className="min-w-0 break-words"><button type="button" onClick={()=>onInspectAthlete?.(c.athleteId)} className="font-bold text-white mr-1.5">{c.athleteHandle}</button><span className="text-neutral-200">{c.text}</span></div><span className="text-[10px] text-neutral-500 shrink-0">{c.timestamp}</span></div>)}</div>}
      </div>}
      <p className="text-[11px] text-neutral-500 mt-3">{post.timestamp}</p>
      <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
        <AthleteAvatar src={currentAthlete.avatar} name={currentAthlete.name} sizeClass="h-7 w-7" isOnline={false}/>
        <input ref={inputRef} type="text" value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Adicione um comentário…" aria-label="Escrever comentário" className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-neutral-500 py-2 outline-none"/>
        <button type="submit" disabled={!commentText.trim()} className="text-xs font-bold text-emerald-400 disabled:opacity-40 py-2 px-1">Publicar</button>
      </form>
      {showAllComments&&<div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-2">{QUICK_COMMENT_CHIPS.map(chip=><button key={chip} type="button" onClick={()=>{onAddComment(post.id,chip);setShowAllComments(true)}} className="whitespace-nowrap rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-neutral-300 hover:bg-white/5">{chip}</button>)}</div>}
    </div>
  </article>;
};
