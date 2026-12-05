// Read-only transport for a single Discobinch outbox picked by the owner.
// The trusted shell must obtain the drive.file token after a user gesture and Google Picker.
export async function fetchDiscobinchQueue({fileId,accessToken,fetcher=fetch}){
 if(typeof fileId!=='string'||!/^[A-Za-z0-9_-]{12,128}$/.test(fileId))throw Error('Fichier Drive non reconnu.');
 if(typeof accessToken!=='string'||accessToken.length<20||accessToken.length>4096||/[\s\u0000-\u001f]/.test(accessToken))throw Error('Autorisation Google requise.');
 const url='https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media';
 const response=await fetcher(url,{method:'GET',headers:{Authorization:'Bearer '+accessToken},credentials:'omit',cache:'no-store',redirect:'error'});
 if(response.status===401||response.status===403)throw Error('Le fichier doit être autorisé dans Drive.');
 if(!response.ok)throw Error('Impossible de lire la file Discobinch.');
 const raw=await response.text();
 if(raw.length>160000)throw Error('File trop grande.');
 return parseDiscobinchQueue(raw);
}
export function parseDiscobinchQueue(raw){
 if(typeof raw!=='string'||raw.length>160000)throw Error('File trop grande.');
 const queue=JSON.parse(raw);
 if(!queue||Object.keys(queue).sort().join()!=='commands,schema'||queue.schema!=='discobinch-outbox-v1'||!Array.isArray(queue.commands)||queue.commands.length>100)throw Error('Format de file inattendu.');
 const seen=new Set(),allowed=new Set(['art','alb','fmt','an','gen','cover']);
 const txt=(v,m)=>typeof v==='string'&&v.length>0&&v.length<=m&&v.trim()&&!/[\u0000-\u001f\u007f]/.test(v);
 function artwork(v){
  if(typeof v!=='string'||v.length>400)return false;
  try{
   const u=new URL(v);
   return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&
     /^is[1-5]-ssl\.mzstatic\.com$/.test(u.hostname)&&/^\/image\/thumb\/Music\d*\/[A-Za-z0-9._/-]+\/\d{2,4}x\d{2,4}bb\.(?:jpg|png)$/.test(u.pathname);
  }catch{return false}
 }
 return queue.commands.map(c=>{
  if(!c||Object.keys(c).sort().join()!=='id,op,record'||typeof c.id!=='string'||!/^[a-z0-9-]{1,100}$/.test(c.id)||c.op!=='add-record'||seen.has(c.id))throw Error('Commande non reconnue ou répétée.');
  const r=c.record;
  if(!r||Array.isArray(r)||Object.keys(r).some(k=>!allowed.has(k))||!txt(r.art,140)||!txt(r.alb,160)||!['Vinyle','CD'].includes(r.fmt)||
     (r.an!==undefined&&(typeof r.an!=='string'||!/^\d{4}$/.test(r.an)||+r.an<1900||+r.an>2100))||
     (r.gen!==undefined&&!txt(r.gen,80))||(r.cover!==undefined&&!artwork(r.cover)))throw Error('Fiche inattendue.');
  seen.add(c.id);
  return {id:c.id,record:{...r}};
 });
}
