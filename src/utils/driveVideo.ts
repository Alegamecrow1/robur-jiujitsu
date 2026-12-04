export type DriveVideoLink={id:string;resourceKey?:string};
/** Restrict embedded sources to Google Drive files, preserving access resource keys. */
export function parseDriveVideoLink(value:string):DriveVideoLink|null{
  if(!value||value.length>2048)return null;
  try{
    const url=new URL(value.trim());
    if(url.protocol!=='https:'||url.hostname!=='drive.google.com'||url.username||url.password||url.port)return null;
    const match=url.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]{10,200})(?:\/(?:view|preview))?\/?$/);
    const id=match?.[1]||(url.pathname==='/open'?url.searchParams.get('id'):null);
    if(!id||!/^[A-Za-z0-9_-]{10,200}$/.test(id))return null;
    const key=url.searchParams.get('resourcekey');
    if(key&&!/^[A-Za-z0-9_-]{1,200}$/.test(key))return null;
    return {id,...(key?{resourceKey:key}:{})};
  }catch{return null}
}
export function driveVideoUrl(file:DriveVideoLink,preview=false){
  return 'https://drive.google.com/file/d/'+file.id+'/'+(preview?'preview':'view')+(file.resourceKey?'?resourcekey='+encodeURIComponent(file.resourceKey):'');
}
