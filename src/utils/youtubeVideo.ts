/** Accept only actual YouTube video links, never arbitrary iframe sources. */
export function getYouTubeVideoId(value:string):string|null{
  if(!value||value.length>2048)return null;
  try{
    const url=new URL(value.trim());
    if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
    const host=url.hostname.toLowerCase();
    const parts=url.pathname.split('/').filter(Boolean);
    let id:string|null=null;
    if(host==='youtu.be'&&parts.length===1)id=parts[0];
    else if(['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host)){
      if(url.pathname==='/watch')id=url.searchParams.get('v');
      else if(parts.length===2&&['embed','shorts','live'].includes(parts[0]))id=parts[1];
    }
    return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
  }catch{return null}
}
export function canonicalYouTubeUrl(id:string){return 'https://www.youtube.com/watch?v='+id}
export function youtubeEmbedUrl(id:string){return 'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0'}
