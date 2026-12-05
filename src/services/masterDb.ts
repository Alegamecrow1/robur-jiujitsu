import {collection,doc,getDocFromServer,getDocsFromServer,query,where,setDoc,deleteDoc,writeBatch,serverTimestamp} from 'firebase/firestore';
import {getDb} from './firebaseDb';
import {auth} from './gmailAuth';
import type {AcademyUnit,AthleteProfile,BeltColor,BeltStripes} from '../types/robur';
import type {TrainingCheckIn} from './firebaseDb';
import {beltsForBirthDate,getAcademyClock,formatLocalDateIso} from '../utils/socialLogic';
export type VerifiedAttendance=Omit<TrainingCheckIn,'confirmedAt'> & {id:string};
export type Graduation={id:string;uid:string;athleteId:string;unit:AcademyUnit;belt:BeltColor;stripes:BeltStripes;dateIso:string};
function context(){const db=getDb(),user=auth.currentUser;if(!db||!user||!user.emailVerified)throw Error('Entre novamente.');return {db,user};}
export async function masterGrant(athleteId:string,unit:AcademyUnit,grant:boolean){
 const {db}=context();const p=(await getDocFromServer(doc(db,'athletes_public',athleteId))).data();
 if(!p||p.unit!==unit)throw Error('Atleta ou sede inválida.');
 if(grant&&p.belt!=='Preta')throw Error('Somente faixas-pretas podem receber acesso.');
 const ref=doc(db,'masters',p.uid);
 if(grant)await setDoc(ref,{uid:p.uid,athleteId,unit});else await deleteDoc(ref);
}
export async function masterGrants(){const {db}=context();const snap=await getDocsFromServer(collection(db,'masters'));return snap.docs.map(d=>d.data() as {uid:string;athleteId:string;unit:AcademyUnit});}
export async function masterData(unit:AcademyUnit,month:string,athletes:AthleteProfile[]){
 const {db}=context();
 const [c,v,g]=await Promise.all(['training_checkins','validated_attendance','graduation_history'].map(name=>getDocsFromServer(query(collection(db,name),where('unit','==',unit)))));
 const checkins=c.docs.map(d=>({...d.data(),id:d.id}) as VerifiedAttendance).filter(r=>r.dateIso.startsWith(month));
 const verified=v.docs.map(d=>({...d.data(),id:d.id}) as VerifiedAttendance).filter(r=>r.dateIso.startsWith(month));
 const graduations=g.docs.map(d=>({...d.data(),id:d.id}) as Graduation).sort((a,b)=>b.dateIso.localeCompare(a.dateIso));
 const details=await Promise.all(athletes.filter(a=>a.unit===unit).map(async a=>{const pub=(await getDocFromServer(doc(db,'athletes_public',a.id))).data();if(!pub)return null;const p=(await getDocFromServer(doc(db,'users_private',pub.uid))).data();return {athleteId:a.id,birthDate:String(p?.birthDate||''),trainingClass:String(p?.trainingClass||'')};}));
 return {checkins,verified,graduations,details:details.filter((x):x is NonNullable<typeof x>=>x!==null)};
}
export async function validateAttendance(r:VerifiedAttendance,valid:boolean){
 const {db,user}=context();
 const id=r.uid+'_'+r.sessionId+'_'+r.dateIso,ref=doc(db,'validated_attendance',id);
 if(!valid){await deleteDoc(ref);return;}
 if(r.dateIso>formatLocalDateIso(getAcademyClock(r.unit)))throw Error('Não valide treinos futuros.');
 await setDoc(ref,{uid:r.uid,athleteId:r.athleteId,unit:r.unit,sessionId:r.sessionId,dateIso:r.dateIso,trainingClass:r.trainingClass,verifiedBy:user.uid,verifiedAt:serverTimestamp()});
}
export async function recordGraduation(a:AthleteProfile,belt:BeltColor,stripes:BeltStripes,dateIso:string){
 const {db,user}=context();
 const ref=doc(db,'athletes_public',a.id),p=(await getDocFromServer(ref)).data();
 if(!p||p.unit!==a.unit)throw Error('Atleta não encontrado.');
 if(p.uid===user.uid)throw Error('Solicite sua graduação e aguarde outro administrador.');
 const privateData=(await getDocFromServer(doc(db,'users_private',p.uid))).data();
 if(!beltsForBirthDate(privateData?.birthDate||'',getAcademyClock(a.unit)).includes(belt))throw Error('Faixa incompatível com a idade ou nascimento não cadastrado.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)||dateIso>formatLocalDateIso(getAcademyClock(a.unit)))throw Error('Data inválida.');
 const batch=writeBatch(db);batch.update(ref,{belt,stripes,updatedAt:new Date().toISOString()});
 const event=doc(collection(db,'graduation_history'));
 batch.set(event,{uid:p.uid,athleteId:a.id,unit:a.unit,belt,stripes,dateIso,verifiedBy:user.uid,createdAt:serverTimestamp()});
 if(belt==='Preta'&&p.uid!==user.uid)batch.set(doc(db,'masters',p.uid),{uid:p.uid,athleteId:a.id,unit:a.unit,graduationId:event.id});
 await batch.commit();
}
export async function ownGraduations(){const {db,user}=context();const snap=await getDocsFromServer(query(collection(db,'graduation_history'),where('uid','==',user.uid)));return snap.docs.map(d=>({...d.data(),id:d.id}) as Graduation).sort((a,b)=>b.dateIso.localeCompare(a.dateIso));}
