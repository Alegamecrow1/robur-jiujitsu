import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const files=[
  "public/assets/aistudio/Gemini_Generated_Image_f4iesaf4iesaf4ie__1_-Photoroom_d38888c9.png",
  "public/assets/aistudio/Gemini_Generated_Image_f4iesaf4iesaf4ie__1__cc750600.png",
  "public/assets/aistudio/gemini_generated_video_f1605aec_56152318.mp4",
  "public/assets/aistudio/image_09820fdb.png",
  "src/assets/images/avatar_lucas_silva_1796085008585.jpg",
  "src/assets/images/avatar_mariana_costa_1796085008096.jpg",
  "src/assets/images/avatar_prof_diego_1796085006931.jpg",
  "src/assets/images/competition_gold_podium_1796085007421.jpg",
  "src/assets/images/prof_diego_seminar_1796085005212.jpg",
  "src/assets/images/robur_graduation_ceremony_1796085005779.jpg"
];
for (const file of files) {
  if (existsSync(file)) continue;
  const response=await fetch('https://raw.githubusercontent.com/Alegamecrow1/robur-jiujitsu/c2550dc787776878a21e1e8a0b64d2b417cef6a8/'+file.split('/').map(encodeURIComponent).join('/'));
  if(!response.ok)throw new Error('Asset not restored: '+file+' '+response.status);
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,Buffer.from(await response.arrayBuffer()));
  console.log('Restored '+file);
}
