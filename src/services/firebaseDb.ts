import {
  Firestore,
  getFirestore,
  initializeFirestore,
  setLogLevel,
  doc,
  getDoc,
  query,
  where,
  writeBatch,
  serverTimestamp,
  getDocFromServer,
  getDocsFromServer,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import {getYouTubeVideoId,canonicalYouTubeUrl} from '../utils/youtubeVideo';
import {parseDriveVideoLink,driveVideoUrl} from '../utils/driveVideo';
import firebaseConfig from '../../firebase-applet-config.json';
import { app, auth } from './gmailAuth';
import {
  AthleteProfile,
  FeedPost,
  RegisteredAthleteAccount,
  StoryItem,
  TrainingClassSession,
} from '../types/robur';
import type { User } from 'firebase/auth';
import { getSessionTurmaCategory, ageCategoryFromBirthDate, beltsForBirthDate, getAcademyClock, computeVisibleAthleteRole, PRIMARY_ADMIN_NAME } from '../utils/socialLogic';

let cachedDb: Firestore | null = null;

export function getDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  try {
    setLogLevel('silent');
    try {
      cachedDb = initializeFirestore(
        app,
        { experimentalAutoDetectLongPolling: true },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      cachedDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
    return cachedDb;
  } catch {
    return null;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  const message = error instanceof Error ? error.message : String(error);
  if (
    message.includes('the client is offline') ||
    message.includes('Could not reach Cloud Firestore backend') ||
    message.includes('unavailable')
  ) {
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: message,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!auth.currentUser) return false;
  const db = getDb();
  if (!db) return false;
  try {
    await getDoc(doc(db, 'test', 'connection'));
    return true;
  } catch {
    return false;
  }
}

// Only trust Firebase's authenticated UID, never a cached profile/email.
const PRIMARY_ADMIN_EMAIL = 'alemqsantos@gmail.com';
function requireVerifiedGoogle(user: User) {
  if (auth.currentUser?.uid !== user.uid || !user.emailVerified || !user.email || !user.providerData.some(p => p.providerId === 'google.com')) {
    throw new Error('É necessário entrar com a sua conta Google verificada.');
  }
}
async function verifiedPrivileges(user: User) {
  requireVerifiedGoogle(user);
  const db = getDb();
  if (!db) throw new Error('Firebase indisponível.');
  const isPrimaryAdmin = user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL;
  const role = isPrimaryAdmin ? null : await getDocFromServer(doc(db, 'admins', user.uid));
  const master = isPrimaryAdmin ? null : await getDocFromServer(doc(db,'masters',user.uid)).catch(()=>null);
  const grant=master?.data();
  const unit=grant?.unit;
  const profile=typeof grant?.athleteId==='string'?await getDocFromServer(doc(db,'athletes_public',grant.athleteId)).catch(()=>null):null;
  const verified=grant?.uid===user.uid && profile?.data()?.uid===user.uid && profile?.data()?.unit===unit && profile?.data()?.belt==='Preta';
  return { isPrimaryAdmin, isAdmin: isPrimaryAdmin || Boolean(role?.exists()), masterUnit: verified&&(unit==='Robur Portugal'||unit==='Sede Vila Laura - Salvador')?unit as AthleteProfile['unit']:undefined };
}
export async function loadAuthenticatedAthlete(user: User): Promise<AthleteProfile | null> {
  requireVerifiedGoogle(user);
  const db = getDb();
  if (!db) throw new Error('Firebase indisponível.');
  const privateProfile = await getDocFromServer(doc(db, 'users_private', user.uid));
  const oldId = privateProfile.data()?.athleteId;
  let profile = typeof oldId === 'string' && oldId ? await getDocFromServer(doc(db, 'athletes_public', oldId)) : null;
  if (!profile?.exists() || profile.data()?.uid !== user.uid) {
    const owned = await getDocsFromServer(query(collection(db, 'athletes_public'), where('uid', '==', user.uid)));
    if (owned.size > 1) throw new Error('Há mais de um perfil associado à sua conta. Contacte a administração.');
    if (owned.empty) return null;
    profile = owned.docs[0];
  }
  const d = profile.data();
  if (!d || d.uid !== user.uid) throw new Error('Perfil não autorizado.');
  const privileges = await verifiedPrivileges(user);
  const principalBelt = privileges.isPrimaryAdmin && beltsForBirthDate(privateProfile.data()?.birthDate || '', getAcademyClock(d.unit)).includes('Preta');
  if (privileges.isPrimaryAdmin && (d.name !== PRIMARY_ADMIN_NAME || !d.isAdmin || (principalBelt && d.belt !== 'Preta'))) {
    const belt = principalBelt ? 'Preta' : d.belt;
    await setDoc(doc(db, 'athletes_public', profile.id), {name:PRIMARY_ADMIN_NAME, belt, role:computeVisibleAthleteRole(belt,true),isAdmin:true,updatedAt:new Date().toISOString()}, {merge:true});
    d.name=PRIMARY_ADMIN_NAME;d.belt=belt;d.role=computeVisibleAthleteRole(belt,true);d.isAdmin=true;
  }
  return {
    id: profile.id, name: d.name, handle: d.handle, email: user.email || '',
    role: d.role || 'Atleta', avatar: d.avatar || '', belt: d.belt, stripes: d.stripes,
    unit: d.unit, bio: d.bio || '',
    trainingClass: privateProfile.data()?.trainingClass,
    preferredSessionId: privateProfile.data()?.preferredSessionId,
    birthDate: typeof privateProfile.data()?.birthDate === 'string' ? privateProfile.data()?.birthDate : undefined,
    ageCategory: ageCategoryFromBirthDate(privateProfile.data()?.birthDate || '', getAcademyClock(d.unit)) || privateProfile.data()?.ageCategory,
    turmaCategory: privateProfile.data()?.trainingClass === 'Adulta' ? 'Turma Adulta' : privateProfile.data()?.trainingClass ? 'Turma Juvenil' : undefined,
    statusNoTatame: 'Pronto para o treino · Oss!',
    stats: { followersCount: 0, followingCount: 0 }, isOnline: true,
    isGmailVerified: true, ...privileges,
  };
}
export async function registerAuthenticatedAthlete(user: User, athlete: AthleteProfile): Promise<AthleteProfile> {
  requireVerifiedGoogle(user);
  const db = getDb();
  if (!db) throw new Error('Firebase indisponível.');
  const existing = await loadAuthenticatedAthlete(user);
  const birthDate = athlete.birthDate || '';
  const ageCategory = ageCategoryFromBirthDate(birthDate, getAcademyClock(athlete.unit));
  if ((athlete.trainingClass !== 'Adulta' && athlete.trainingClass !== 'Juvenil') || !ageCategory || !beltsForBirthDate(birthDate, getAcademyClock(athlete.unit)).includes(athlete.belt)) throw new Error('Data de nascimento ou graduação incompatível.');
  if (existing) {
    if ((existing.trainingClass === 'Adulta' || existing.trainingClass === 'Juvenil') && existing.birthDate && existing.ageCategory) return existing;
    const trainingClass = existing.trainingClass === 'Adulta' || existing.trainingClass === 'Juvenil' ? existing.trainingClass : athlete.trainingClass;
    const belt = existing.isPrimaryAdmin && beltsForBirthDate(birthDate,getAcademyClock(existing.unit)).includes('Preta') ? 'Preta' : athlete.belt;
    const profile: AthleteProfile = { ...existing, trainingClass, birthDate, ageCategory, belt, role:computeVisibleAthleteRole(belt,Boolean(existing.isAdmin)), stripes: athlete.stripes, turmaCategory: trainingClass === 'Adulta' ? 'Turma Adulta' : 'Turma Juvenil' };
    const updatedAt = new Date().toISOString();
    const batch = writeBatch(db);
    batch.set(doc(db, 'users_private', user.uid), { uid: user.uid, email: user.email, athleteId: existing.id, isGmailVerified: true, trainingClass: profile.trainingClass, birthDate, ageCategory, updatedAt }, { merge: true });
    batch.update(doc(db, 'athletes_public', existing.id), {belt:profile.belt,stripes:profile.stripes,role:profile.role,updatedAt});
    await batch.commit();
    return profile;
  }
  const privileges = await verifiedPrivileges(user);
  const profile: AthleteProfile = { ...athlete, id: user.uid, email: user.email || '',
    isGmailVerified: true, gmailVerificationCode: undefined, ...privileges };
  if(privileges.isPrimaryAdmin){ profile.name=PRIMARY_ADMIN_NAME; if(beltsForBirthDate(birthDate,getAcademyClock(profile.unit)).includes('Preta')) profile.belt='Preta'; profile.role=computeVisibleAthleteRole(profile.belt,true); }
  const batch = writeBatch(db);
  const updatedAt = new Date().toISOString();
  batch.set(doc(db, 'athletes_public', user.uid), {
    id: user.uid, uid: user.uid, name: profile.name, handle: profile.handle,
    avatar: profile.avatar || '', belt: profile.belt, stripes: profile.stripes,
    unit: profile.unit, role: profile.role, bio: profile.bio || '',
    isAdmin: Boolean(profile.isAdmin), updatedAt,
  });
  batch.set(doc(db, 'users_private', user.uid), {
    uid: user.uid, email: user.email, athleteId: user.uid, isGmailVerified: true, updatedAt,
    trainingClass: profile.trainingClass, ageCategory, birthDate,
  });
  await batch.commit();
  return profile;
}

export async function syncAthletePublicToFirestore(
  athlete: AthleteProfile,
  email?: string,
  isGmailVerified?: boolean
): Promise<void> {
  const db = getDb();
  const uid = auth.currentUser?.uid;
  if (!db || !uid) return;

  const publicPath = `athletes_public/${athlete.id}`;
  const existing = await getDocFromServer(doc(db, 'athletes_public', athlete.id));
  if (!existing.exists() || existing.data().uid !== uid) throw new Error('Perfil não autorizado.');
  const nowIso = new Date().toISOString();

  try {
    await setDoc(doc(db, 'athletes_public', athlete.id), {
      id: athlete.id,
      uid,
      name: athlete.name,
      handle: athlete.handle,
      avatar: athlete.avatar || '',
      belt: athlete.belt,
      stripes: athlete.stripes,
      unit: athlete.unit,
      role: athlete.role,
      bio: athlete.bio || '',
      isAdmin: Boolean(existing.data().isAdmin),
      updatedAt: nowIso,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, publicPath);
  }

  if (email) {
    const privatePath = `users_private/${uid}`;
    try {
      await setDoc(doc(db, 'users_private', uid), {
        uid,
        email,
        athleteId: athlete.id,
        isGmailVerified: Boolean(isGmailVerified),
        updatedAt: nowIso,
      }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, privatePath);
    }
  }
}

/** Admin edits are acknowledged by Firestore before the interface reports success. */
export async function saveAdministrativeAthleteUpdate(athleteId:string, updates:Partial<Pick<AthleteProfile,'belt'|'stripes'|'unit'|'isAdmin'|'name'>>):Promise<void>{
  const db=getDb(),user=auth.currentUser;
  if(!db||!user)throw new Error('Entre novamente.');
  const privileges=await verifiedPrivileges(user);
  if(!privileges.isAdmin)throw new Error('Permissão administrativa necessária.');
  const ref=doc(db,'athletes_public',athleteId);
  const target=await getDocFromServer(ref);
  const d=target.data();
  if(!d||typeof d.uid!=='string')throw new Error('Atleta não encontrado.');
  const privateTarget=await getDocFromServer(doc(db,'users_private',d.uid));
  const targetPrimary=privateTarget.data()?.email?.toLowerCase()===PRIMARY_ADMIN_EMAIL;
  if(targetPrimary&&!privileges.isPrimaryAdmin)throw new Error('Administrador principal protegido.');
  if(targetPrimary&&updates.isAdmin===false)throw new Error('O administrador principal não pode perder o cargo.');
  const belt=updates.belt??d.belt;
  if(updates.belt!==undefined&&privateTarget.data()?.birthDate&&!beltsForBirthDate(privateTarget.data()?.birthDate,getAcademyClock(d.unit)).includes(belt))throw new Error('Faixa incompatível com a idade do atleta.');
  const grant=doc(db,'admins',d.uid);
  const grantSnapshot=await getDocFromServer(grant);
  const nextAdmin=targetPrimary|| (updates.isAdmin??grantSnapshot.exists());
  if(updates.isAdmin===false&&!privileges.isPrimaryAdmin)throw new Error('Somente Alessandro Martins pode retirar administradores.');
  const batch=writeBatch(db);
  if(updates.isAdmin===true&&!targetPrimary&&!grantSnapshot.exists())batch.set(grant,{uid:d.uid,handle:d.handle,promotedByUid:user.uid,createdAt:new Date().toISOString()});
  if(updates.isAdmin===false&&grantSnapshot.exists())batch.delete(grant);
  batch.update(ref,{name:updates.name??d.name,belt,stripes:updates.stripes??d.stripes,unit:updates.unit??d.unit,isAdmin:nextAdmin,role:computeVisibleAthleteRole(belt,nextAdmin),updatedAt:new Date().toISOString()});
  await batch.commit();
}

export async function deleteAthletePublicFromFirestore(
  athleteId: string
): Promise<void> {
  const db = getDb();
  if (!db || !auth.currentUser) return;
  const path = `athletes_public/${athleteId}`;
  try {
    await deleteDoc(doc(db, 'athletes_public', athleteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/** Keep images under the Firestore document limit without requiring a billing account. */
async function compressPostImage(dataUrl:string):Promise<string>{
  if(dataUrl.length<=740000)return dataUrl;
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{
    image.onload=()=>resolve();
    image.onerror=()=>reject(new Error('Não foi possível ler a foto. Tente JPG ou PNG.'));
    image.src=dataUrl;
  });
  if(!image.naturalWidth||!image.naturalHeight)throw new Error('Imagem inválida.');
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('O navegador não conseguiu preparar a foto.');
  for(const size of [1600,1280,1024,800,600,400]){
    const scale=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    for(const quality of [.86,.72,.58,.44]){
      const encoded=canvas.toDataURL('image/jpeg',quality);
      if(encoded.length<=740000&&encoded.startsWith('data:image/'))return encoded;
    }
  }
  throw new Error('Não foi possível comprimir esta foto. Escolha uma imagem menor.');
}

/** Permanent posts using Firestore only, compatible with the Spark plan. */
export async function syncFeedPostToFirestore(post: FeedPost): Promise<FeedPost> {
  const db = getDb(), user = auth.currentUser;
  if (!db || !user) throw new Error('Entre novamente para publicar.');
  requireVerifiedGoogle(user);
  if (post.caption.length > 2200) throw new Error('A legenda pode ter até 2.200 caracteres.');
  const youtubeId=post.mediaType==='video'?getYouTubeVideoId(post.mediaUrl):null;
  let mediaUrl:string;
  const driveFile=post.mediaType==='video'?parseDriveVideoLink(post.mediaUrl):null;
  if(driveFile){mediaUrl=driveVideoUrl(driveFile);}else if(youtubeId){mediaUrl=canonicalYouTubeUrl(youtubeId);}else{
  if(!post.mediaUrl.startsWith('data:'))throw new Error('Use um arquivo da galeria ou um link do YouTube ou Google Drive.');
  const media=await (await fetch(post.mediaUrl)).blob();
  const validType=post.mediaType==='video'?/^video\/(mp4|webm|quicktime|ogg|x-m4v)$/i:/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i;
  if(!post.mediaUrl.startsWith('data:')||!validType.test(media.type))throw new Error('Formato não suportado. Use uma foto JPG, PNG, WebP ou um vídeo MP4/WebM.');
  if(media.size>(post.mediaType==='video'?500*1024:10*1024*1024))throw new Error(post.mediaType==='video'?'No plano gratuito, vídeos precisam ter até 500 KB. Envie uma foto ou um vídeo bem curto e comprimido.':'A foto pode ter até 10 MB antes da compressão.');
  mediaUrl=post.mediaType==='photo'?await compressPostImage(post.mediaUrl):post.mediaUrl;
  }
  if(mediaUrl.length>740000)throw new Error('Arquivo acima do limite do plano gratuito.');
  if(auth.currentUser?.uid!==user.uid)throw new Error('A sessão mudou. Entre na conta original.');
  const createdAt=post.createdAt||new Date().toISOString();
  const persisted:FeedPost={...post,authorUid:user.uid,createdAt,mediaUrl,timestamp:new Date(createdAt).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})};
  // Avoid embedding a second large image (avatar) in the same document.
  const avatar=post.athleteAvatar||'';
  await setDoc(doc(db, 'posts', post.id), {
    id: post.id, authorUid:user.uid, athleteId:post.athleteId,
    athleteName:post.athleteName, athleteHandle:post.athleteHandle,
    athleteAvatar:avatar.length<=50000?avatar:'', athleteBelt:post.athleteBelt,
    athleteStripes:post.athleteStripes, athleteRole:post.athleteRole||'Atleta',
    unit:post.location, locationTag:post.techniqueTag||post.location,
    caption:post.caption,imageUrl:mediaUrl,mediaType:post.mediaType,
    filterStyle:post.filterStyle||'normal',likesCount:0,isLiked:false,isSaved:false,
    likedByHandles:[],reactions:{oss:0,fire:0,strength:0,trophy:0},
    timestamp:persisted.timestamp,createdAt,comments:[],updatedAt:new Date().toISOString(),
  });
  // setDoc only resolves after the backend acknowledges the write.
  return persisted;
}

export async function deleteFeedPostFromFirestore(postId: string): Promise<void> {
  const db = getDb();
  if (!db || !auth.currentUser) throw new Error('Autenticação necessária.');
  await deleteDoc(doc(db, 'posts', postId));
}

export async function deleteStoryFromFirestore(storyId: string): Promise<void> {
  const db = getDb();
  if (!db || !auth.currentUser) throw new Error('Autenticação necessária.');
  await deleteDoc(doc(db, 'stories', storyId));
}

export async function syncStoryToFirestore(story:StoryItem):Promise<StoryItem>{
 const db=getDb(),user=auth.currentUser;if(!db||!user)throw Error('Entre novamente.');requireVerifiedGoogle(user);
 const mediaType=story.mediaType||'photo';const mediaUrl=mediaType==='photo'?await compressPostImage(story.mediaUrl):story.mediaUrl;
 if(mediaUrl.length>740000)throw Error('Vídeo de story muito grande. Use uma foto ou vídeo pequeno.');
 const createdAt=new Date().toISOString();
 await setDoc(doc(db,'stories',story.id),{id:story.id,authorUid:user.uid,athleteId:story.athleteId,athleteName:story.athleteName,athleteHandle:story.athleteHandle,athleteAvatar:story.athleteAvatar.length<=50000?story.athleteAvatar:'',athleteBelt:story.athleteBelt,athleteStripes:story.athleteStripes,unit:story.unit,mediaUrl,mediaType,caption:story.caption.slice(0,500),timestamp:story.timestamp,createdAt,publishedAt:serverTimestamp(),matStatusTag:story.matStatusTag||'',pollQuestion:story.pollQuestion||'',pollOptionA:story.pollOptionA||'',pollOptionB:story.pollOptionB||''});
 return {...story,authorUid:user.uid,mediaUrl,createdAt};
}

export async function syncScheduleSessionToFirestore(
  session: TrainingClassSession
): Promise<void> {
  const db = getDb();
  if (!db || !auth.currentUser) return;
  const path = `schedule_sessions/${session.id}`;
  try {
    await setDoc(doc(db, 'schedule_sessions', session.id), {
      id: session.id,
      unit: session.unit,
      dayOfWeek: session.dayOfWeek,
      timeRange: session.timeRange,
      title: session.title,
      instructor: session.instructorName,
      category: session.modality,
      turmaCategory: getSessionTurmaCategory(session),
      confirmedAthletes: session.confirmedAttendees || [],
      maxCapacity: 30,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteScheduleSessionFromFirestore(
  sessionId: string
): Promise<void> {
  const db = getDb();
  if (!db || !auth.currentUser) return;
  const path = `schedule_sessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'schedule_sessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeToFirestoreCollections(callbacks: {
  onPostsUpdate: (remotePosts: FeedPost[]) => void;
  onStoriesUpdate: (remoteStories: StoryItem[]) => void;
  onAthletesUpdate: (remoteAthletes: AthleteProfile[]) => void;
  onScheduleUpdate: (remoteSessions: TrainingClassSession[]) => void;
}): Unsubscribe {
  const db = getDb();
  if (!db || !auth.currentUser) {
    return () => {};
  }

  const unsubPosts = onSnapshot(
    collection(db, 'posts'),
    {includeMetadataChanges:true},
    (snapshot) => {
      if(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      const items: FeedPost[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.id && d.athleteId) {
          items.push({
            id: docSnap.id,
            authorUid: typeof d.authorUid==='string'?d.authorUid:undefined,
            createdAt: typeof d.createdAt==='string'?d.createdAt:undefined,
            athleteId: d.athleteId,
            athleteName: d.athleteName,
            athleteHandle: d.athleteHandle,
            athleteAvatar: d.athleteAvatar || '',
            athleteBelt: d.athleteBelt,
            athleteStripes: d.athleteStripes,
            athleteRole: d.athleteRole || 'Atleta',
            location: d.unit,
            techniqueTag: d.locationTag || undefined,
            caption: d.caption,
            mediaUrl: d.imageUrl,
            mediaType: d.mediaType==='video' || (typeof d.imageUrl==='string' && d.imageUrl.startsWith('data:video/')) ? 'video' : 'photo',
            filterStyle: d.filterStyle || 'normal',
            likesCount: Number(d.likesCount) || 0,
            isLiked: Boolean(d.isLiked),
            isSaved: Boolean(d.isSaved),
            likedByHandles: Array.isArray(d.likedByHandles)
              ? d.likedByHandles
              : [],
            reactions: d.reactions || {
              oss: 0,
              fire: 0,
              strength: 0,
              trophy: 0,
            },
            timestamp: d.timestamp || 'Agora mesmo',
            comments: Array.isArray(d.comments) ? d.comments : [],
          });
        }
      });
      items.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'') || b.id.localeCompare(a.id));
      callbacks.onPostsUpdate(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'posts');
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );

  const unsubStories = onSnapshot(
    collection(db, 'stories'),
    {includeMetadataChanges:true},
    (snapshot) => {
      if(snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return;
      const items: StoryItem[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.id && d.athleteId) {
          items.push({
            id: d.id,
            authorUid:d.authorUid,
            createdAt:d.publishedAt?.toDate?.().toISOString()||d.createdAt,
            mediaType:d.mediaType==='video'||String(d.mediaUrl).startsWith('data:video/')?'video':'photo',
            matStatusTag:d.matStatusTag||undefined,pollQuestion:d.pollQuestion||undefined,pollOptionA:d.pollOptionA||undefined,pollOptionB:d.pollOptionB||undefined,
            athleteId: d.athleteId,
            athleteName: d.athleteName,
            athleteHandle: d.athleteHandle,
            athleteAvatar: d.athleteAvatar || '',
            athleteBelt: d.athleteBelt,
            athleteStripes: d.athleteStripes,
            unit: d.unit,
            mediaUrl: d.mediaUrl,
            caption: d.caption,
            timestamp: d.timestamp || 'Agora',
            likesCount: Number(d.likesCount) || 0,
            isLiked: Boolean(d.isLiked),
            viewed: Boolean(d.viewed),
          });
        }
      });
      callbacks.onStoriesUpdate(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'stories');
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );

  const unsubAthletes = onSnapshot(
    collection(db, 'athletes_public'),
    (snapshot) => {
      const items: AthleteProfile[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.id && d.handle) {
          items.push({
            id: d.id,
            name: d.name,
            handle: d.handle,
            avatar: d.avatar || '',
            belt: d.belt,
            stripes: d.stripes,
            unit: d.unit,
            role: d.role || 'Atleta',
            bio: d.bio || '',
            statusNoTatame: 'Pronto para o treino · Oss!',
            isAdmin: Boolean(d.isAdmin),
            isOnline: true,
            stats: {
              followersCount: 0,
              followingCount: 0,
            },
          });
        }
      });
      if (items.length > 0) {
        callbacks.onAthletesUpdate(items);
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'athletes_public');
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );

  const unsubSchedule = onSnapshot(
    collection(db, 'schedule_sessions'),
    (snapshot) => {
      const items: TrainingClassSession[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (d && d.id && d.unit) {
          items.push({
            id: d.id,
            unit: d.unit,
            dayOfWeek: d.dayOfWeek,
            timeRange: d.timeRange,
            title: d.title,
            instructorName: d.instructor,
            instructorBelt: 'Faixa Preta',
            modality: d.category || 'Jiu-Jitsu Adulto',
            turmaCategory: d.turmaCategory === 'Turma Juvenil' || d.turmaCategory === 'Turma Adulta' ? d.turmaCategory : undefined,
            isCheckedIn: false,
            focusTopic: d.title,
            confirmedAttendees: Array.isArray(d.confirmedAthletes)
              ? d.confirmedAthletes
              : [],
          });
        }
      });
      callbacks.onScheduleUpdate(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'schedule_sessions');
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );

  return () => {
    unsubPosts();
    unsubStories();
    unsubAthletes();
    unsubSchedule();
  };
}

export function mergeRemoteAthletesIntoAccounts(
  localAccounts: RegisteredAthleteAccount[],
  remoteAthletes: AthleteProfile[]
): RegisteredAthleteAccount[] {
  const byId = new Map<string, RegisteredAthleteAccount>();
  for (const acc of localAccounts) {
    byId.set(acc.athlete.id, acc);
  }
  let changed = false;
  for (const remote of remoteAthletes) {
    const existing = byId.get(remote.id);
    if (!existing) {
      byId.set(remote.id, {
        athlete: remote,
        email: '',
        createdAt: new Date().toISOString().slice(0, 10),
      });
      changed = true;
    } else if (
      existing.athlete.belt !== remote.belt ||
      existing.athlete.stripes !== remote.stripes ||
      existing.athlete.isAdmin !== remote.isAdmin ||
      existing.athlete.bio !== remote.bio ||
      existing.athlete.avatar !== remote.avatar
    ) {
      byId.set(remote.id, {
        ...existing,
        athlete: {
          ...existing.athlete,
          belt: remote.belt,
          stripes: remote.stripes,
          isAdmin: remote.isAdmin,
          bio: remote.bio,
          avatar: remote.avatar,
        },
      });
      changed = true;
    }
  }
  return changed ? Array.from(byId.values()) : localAccounts;
}


// A confirmation has its own document, not a shared mutable attendee array.
export interface TrainingCheckIn {
  uid: string;
  athleteId: string;
  sessionId: string;
  dateIso: string;
  unit: AthleteProfile['unit'];
  trainingClass: 'Adulta' | 'Juvenil';
  confirmedAt: string;
}

export function subscribeTrainingCheckIns(
  athlete: AthleteProfile,
  onUpdate: (items: TrainingCheckIn[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const db = getDb();
  if (!db || !auth.currentUser || (athlete.trainingClass !== 'Adulta' && athlete.trainingClass !== 'Juvenil')) {
    onError(new Error('Sessão de check-in indisponível.'));
    return () => {};
  }
  return onSnapshot(query(collection(db, 'training_checkins'),
    where('unit', '==', athlete.unit),
    where('trainingClass', '==', athlete.trainingClass)),
    { includeMetadataChanges: true },
    snapshot => {
      // Do not report an optimistic/offline write as a saved confirmation.
      // A cache-first snapshot is normal while the server connection starts.
      // The caller handles a prolonged connection delay separately.
      if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return;
      const items: TrainingCheckIn[] = [];
      snapshot.forEach(s => {
        if (s.metadata.hasPendingWrites) return;
        const d = s.data();
        items.push({
          uid: d.uid, athleteId: d.athleteId, sessionId: d.sessionId,
          dateIso: d.dateIso, unit: d.unit, trainingClass: d.trainingClass,
          confirmedAt: d.createdAt?.toDate?.().toISOString() || '',
        });
      });
      onUpdate(items);
    }, onError);
}

export async function saveTrainingCheckIn(athlete: AthleteProfile, session: TrainingClassSession, dateIso: string): Promise<TrainingCheckIn> {
  const db = getDb();
  const user = auth.currentUser;
  if (!db || !user) throw new Error('Entre novamente na sua conta.');
  requireVerifiedGoogle(user);
  const trainingClass = athlete.trainingClass;
  if ((trainingClass !== 'Adulta' && trainingClass !== 'Juvenil') ||
      session.unit !== athlete.unit ||
      getSessionTurmaCategory(session) !== ('Turma ' + trainingClass)) {
    throw new Error('Este treino não pertence à sua turma e sede.');
  }
  const record = { uid: user.uid, athleteId: athlete.id, sessionId: session.id, dateIso, unit: athlete.unit, trainingClass } as const;
  const ref = doc(db, 'training_checkins', user.uid + '_' + session.id + '_' + dateIso);
  try {
    await setDoc(ref, { ...record, createdAt: serverTimestamp() });
  } catch (error) {
    // Repeated clicks or a retry after a lost response cannot create another confirmation.
    const existing = await getDocFromServer(ref).catch(() => null);
    const d = existing?.data();
    if (!existing?.exists() || !d || d.uid !== user.uid ||
        d.sessionId !== session.id || d.dateIso !== dateIso ||
        d.athleteId !== athlete.id || d.unit !== athlete.unit || d.trainingClass !== trainingClass) throw error;
    return { ...record, confirmedAt: d.createdAt?.toDate?.().toISOString() || '' };
  }
  return { ...record, confirmedAt: new Date().toISOString() };
}

/** Cancel only the signed-in athlete's own dated confirmation. */
export async function cancelTrainingCheckIn(sessionId:string,dateIso:string):Promise<void>{
  const db=getDb(),user=auth.currentUser;
  if(!db||!user)throw new Error('Entre novamente na sua conta.');
  requireVerifiedGoogle(user);
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(sessionId)||!/^\d{4}-\d{2}-\d{2}$/.test(dateIso))throw new Error('Treino ou data inválida.');
  // Deterministic UID key: never delete a teammate's confirmation.
  await deleteDoc(doc(db,'training_checkins',user.uid+'_'+sessionId+'_'+dateIso));
}
