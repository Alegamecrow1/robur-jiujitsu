import {collection,doc,query,where,onSnapshot,setDoc,deleteDoc,getDocFromServer,serverTimestamp,writeBatch} from 'firebase/firestore';
import {getDb} from './firebaseDb';import {auth} from './gmailAuth';
import type {AthleteProfile,FeedPost,PostReactions,PostComment,ChatConversation,ActivityNotification,StoryItem} from '../types/robur';
export type EventDoc={id:string;uid:string;athleteId:string;targetId:string;kind:string;value?:string;createdAt:string};
export type DirectDoc={id:string;senderUid:string;receiverUid:string;senderAthleteId:string;receiverAthleteId:string;text:string;createdAt:string};
export type SocialState={events:EventDoc[];saved:string[];messages:DirectDoc[]};
export const emptySocial:SocialState={events:[],saved:[],messages:[]};
function ctx(){const db=getDb(),user=auth.currentUser;if(!db||!user||!user.emailVerified)throw Error('Entre novamente.');return{db,user};}
function iso(d:any){return d?.toDate?.().toISOString()||''}
function stamp(s:string){return s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'Agora';}
export function subscribeSocial(cb:(data:Partial<SocialState>)=>void,error:(e:unknown)=>void){
 const {db,user}=ctx();const options={includeMetadataChanges:true};
 const clean=(s:any)=>!s.metadata.fromCache&&!s.metadata.hasPendingWrites;
 const stops=[
 onSnapshot(collection(db,'social_events'),options,s=>{if(clean(s))cb({events:s.docs.map(d=>({...d.data(),id:d.id,createdAt:iso(d.data().createdAt)} as EventDoc))})},error),
 onSnapshot(query(collection(db,'saved_posts'),where('uid','==',user.uid)),options,s=>{if(clean(s))cb({saved:s.docs.map(d=>String(d.data().targetId))})},error),
 onSnapshot(query(collection(db,'direct_messages'),where('participantUids','array-contains',user.uid)),options,s=>{if(clean(s))cb({messages:s.docs.map(d=>({...d.data(),id:d.id,createdAt:iso(d.data().createdAt)} as DirectDoc))})},error)
 ];return()=>stops.forEach(x=>x());
}
export async function socialEvent(actor:AthleteProfile,targetId:string,kind:string,value?:string,remove=false){
 const {db,user}=ctx();
 const id=kind==='comment'?crypto.randomUUID():user.uid+'_'+kind+'_'+targetId;
 const ref=doc(db,'social_events',id);
 if(remove){await deleteDoc(ref);return;}
 await setDoc(ref,{uid:user.uid,athleteId:actor.id,targetId,kind,value:value||'',createdAt:serverTimestamp()});
}
export async function saveBookmark(targetId:string,saved:boolean){
 const {db,user}=ctx(),ref=doc(db,'saved_posts',user.uid+'_'+targetId);
 if(saved)await setDoc(ref,{uid:user.uid,targetId});else await deleteDoc(ref);
}
export async function sendDirect(actor:AthleteProfile,target:AthleteProfile,text:string){
 const {db,user}=ctx();const t=(await getDocFromServer(doc(db,'athletes_public',target.id))).data();
 if(!t||!t.uid||t.uid===user.uid||!text.trim()||text.length>2000)throw Error('Mensagem ou destinatário inválido.');
 await setDoc(doc(collection(db,'direct_messages')),{senderUid:user.uid,receiverUid:t.uid,senderAthleteId:actor.id,receiverAthleteId:target.id,participantUids:[user.uid,t.uid],text:text.trim(),createdAt:serverTimestamp()});
}
export function enrichPosts(posts:FeedPost[],state:SocialState,uid:string,athletes:AthleteProfile[]):FeedPost[]{
 const byId=new Map(athletes.map(a=>[a.id,a]));const byTarget=new Map<string,EventDoc[]>();for(const e of state.events){const list=byTarget.get(e.targetId)||[];list.push(e);byTarget.set(e.targetId,list);}
 return posts.map(p=>{const events=byTarget.get(p.id)||[],likes=events.filter(e=>e.kind==='like'),comments=events.filter(e=>e.kind==='comment').sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).map(e=>{const a=byId.get(e.athleteId);return {id:e.id,athleteId:e.athleteId,athleteName:a?.name||'Atleta',athleteHandle:a?.handle||'atleta',athleteBelt:a?.belt||'Branca',athleteStripes:a?.stripes||0,text:e.value||'',timestamp:stamp(e.createdAt)} as PostComment});
 const reactions:PostReactions={oss:0,fire:0,strength:0,trophy:0};events.filter(e=>e.kind==='reaction').forEach(e=>{if(e.value&&Object.prototype.hasOwnProperty.call(reactions,e.value))reactions[e.value as keyof PostReactions]++});
 return {...p,likesCount:likes.length,isLiked:likes.some(e=>e.uid===uid),likedByHandles:likes.map(e=>byId.get(e.athleteId)?.handle||'atleta'),isSaved:state.saved.includes(p.id),comments:[...p.comments.filter(c=>!comments.some(n=>n.id===c.id)),...comments],reactions};});
}
export function enrichStories(stories:StoryItem[],state:SocialState,uid:string,athletes:AthleteProfile[],now:number):StoryItem[]{
 return stories.filter(s=>!s.createdAt||now-Date.parse(s.createdAt)<86400000).map(s=>{const es=state.events.filter(e=>e.targetId===s.id),likes=es.filter(e=>e.kind==='story_like'),views=es.filter(e=>e.kind==='story_view'),votes=es.filter(e=>e.kind==='story_vote');return {...s,isLiked:likes.some(e=>e.uid===uid),likesCount:likes.length,viewed:views.some(e=>e.uid===uid),viewedByHandles:views.map(e=>athletes.find(a=>a.id===e.athleteId)?.handle||'atleta'),pollVotesA:votes.filter(e=>e.value==='A').length,pollVotesB:votes.filter(e=>e.value==='B').length,userVote:votes.find(e=>e.uid===uid)?.value as 'A'|'B'|undefined};});
}
export function directConversations(state:SocialState,uid:string,athletes:AthleteProfile[],drafts:ChatConversation[]):ChatConversation[]{
 const map=new Map(drafts.filter(c=>c.messages.length===0).map(c=>[c.participant.id,c]));for(const m of [...state.messages].sort((a,b)=>a.createdAt.localeCompare(b.createdAt))){const other=m.senderUid===uid?m.receiverAthleteId:m.senderAthleteId;const a=athletes.find(x=>x.id===other);if(!a)continue;const c=map.get(other)||{id:'conv-'+other,participant:a,unreadCount:0,lastActivity:'',messages:[]};map.set(other,{...c,participant:a,lastActivity:stamp(m.createdAt),messages:[...c.messages,{id:m.id,senderId:m.senderAthleteId,text:m.text,timestamp:stamp(m.createdAt)}]});}return [...map.values()].reverse();
}
export function socialNotifications(state:SocialState,uid:string,posts:FeedPost[],stories:StoryItem[],athletes:AthleteProfile[]):ActivityNotification[]{
 const targets=new Set([...posts.filter(p=>p.authorUid===uid).map(p=>p.id),...stories.filter(s=>s.authorUid===uid).map(s=>s.id)]);
 const result:{at:string;n:ActivityNotification}[]=[];
 for(const e of state.events){if(e.uid===uid||!targets.has(e.targetId)||!['like','comment','reaction','story_like','story_vote'].includes(e.kind))continue;const a=athletes.find(x=>x.id===e.athleteId);if(a)result.push({at:e.createdAt,n:{id:e.id,actorHandle:a.handle,actorName:a.name,actorAvatar:a.avatar,actorBelt:a.belt,text:e.kind==='comment'?'comentou sua publicação: '+(e.value||'').slice(0,80):e.kind==='like'?'curtiu sua publicação.':e.kind==='reaction'?'reagiu à sua publicação.':e.kind==='story_vote'?'votou no seu story.':'curtiu seu story.',timestamp:stamp(e.createdAt),read:false}});}
 for(const m of state.messages){if(m.receiverUid!==uid)continue;const a=athletes.find(x=>x.id===m.senderAthleteId);if(a)result.push({at:m.createdAt,n:{id:m.id,actorHandle:a.handle,actorName:a.name,actorAvatar:a.avatar,actorBelt:a.belt,text:'enviou uma mensagem no Direct.',timestamp:stamp(m.createdAt),read:false}});}
 return result.sort((a,b)=>b.at.localeCompare(a.at)).slice(0,30).map(x=>x.n);
}
