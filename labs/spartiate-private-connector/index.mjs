// Bobinch Spartiate demonstration; no production app links/data, no photo/media fields.
const datasets = {
 programme:{cycle:'Démo A',seances:[{id:'demo-a',nom:'Full body fictif',ordre:['squat','tirage']}],personnalisees:[{id:'demo-b',nom:'Mobilité fictive'}]},
 performances:{releves:[{exercice:'Squat fictif',charge_kg:35,series:3,repetitions:[8,8,7]}]},
 recuperation:{bilans:[{jour:'Lundi fictif',sommeil_h:7,ressenti_sur_5:4}],mensurations:[{libelle:'Tour de taille fictif',valeur_cm:81}]},
 full_metal_merguez:{journal:[{seance:'Démo A',tours:3,charge_kg:20,ressenti_sur_10:6}]},
 progression:{talents:[{nom:'Technique fictive',niveau:2}],hauts_faits:['Démarrage fictif'],statistiques:{seances:3,series:17}}
};
const proposals={
 seance:{titre:'Séance mobilité fictive',type:'seance'},
 programme:{titre:'Déplacer la séance fictive au jeudi',type:'programme'},
 coach_technique:{titre:'Rappeler la priorité technique au coach fictif',type:'coach',theme:'technique'},
 coach_recuperation:{titre:'Donner la priorité à la récupération dans le scénario fictif',type:'coach',theme:'recuperation'},
 coach_progression:{titre:'Privilégier une progression graduelle dans le scénario fictif',type:'coach',theme:'progression'}
};
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const tools=[
 {name:'spartiate_lire',description:'Lire les données fictives de Spartiate par rubrique.',inputSchema:schema({scope:{type:'string',enum:Object.keys(datasets)}},['scope']),annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'spartiate_statut',description:'Lire le statut de la file de propositions fictives.',inputSchema:schema(),annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'spartiate_proposer',description:'Créer une proposition fictive prédéfinie de séance, programme ou consigne au coach. Ne modifie pas Spartiate.',inputSchema:schema({kind:{type:'string',enum:Object.keys(proposals)},expectedRevision:{type:'integer',minimum:0}},['kind','expectedRevision']),annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false}}
];
const rpc=(id,p)=>Response.json({jsonrpc:'2.0',id:id??null,...p},{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const out=(id,p,isError=false)=>rpc(id,{result:{content:[{type:'text',text:JSON.stringify({environnement:'fictif',...p})}],isError}});
const exact=(a,k)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(',')===k;
async function body(req){
 const reader=req.body?.getReader(),dec=new TextDecoder('utf-8',{fatal:true});
 if(!reader)throw Error();let n=0,s='';
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>4096){await reader.cancel();throw Error();}s+=dec.decode(value,{stream:true});}
 return JSON.parse(s+dec.decode());
}
async function status(db,owner,now){
 await db.prepare('UPDATE proposals SET proposal_id=NULL, kind=NULL, expires=NULL, revision=revision+1 WHERE owner=? AND expires<=?').bind(owner,now).run();
 return (await db.prepare('SELECT revision, proposal_id, kind, expires FROM proposals WHERE owner=?').bind(owner).first())??{revision:0,proposal_id:null};
}
export default {async fetch(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/'&&req.method==='GET')return new Response('Bobinch Spartiate · Connecteur privé · données fictives uniquement.',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
 if(u.pathname!=='/mcp'||u.search||req.method!=='POST')return new Response('Introuvable',{status:404});
 let msg;try{msg=await body(req);}catch{return rpc(null,{error:{code:-32700,message:'JSON invalide.'}});}
 const {id,method,params}=msg??{};
 if(method==='server/discover')return rpc(id,{result:{supportedVersions:['2026-07-28'],capabilities:{tools:{}}}});
 if(method==='initialize')return rpc(id,{result:{protocolVersion:params?.protocolVersion??'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'bobinch-spartiate-fixtures',version:'1.0.0'}}});
 if(typeof method==='string'&&method.startsWith('notifications/'))return new Response(null,{status:204});
 if(method==='tools/list')return rpc(id,{result:{tools}});
 if(method!=='tools/call')return rpc(id,{error:{code:-32601,message:'Méthode inconnue.'}});
 const owner=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 if(!owner||owner.length>128||!email||email!==env.OWNER_EMAIL?.trim().toLowerCase())return out(id,{error:'Accès réservé au propriétaire.'},true);
 const a=params?.arguments??{}, name=params?.name,now=Date.now();
 if(name==='spartiate_lire'&&(!exact(a,'scope')||!Object.hasOwn(datasets,a.scope)))return out(id,{error:'Rubrique inconnue.'},true);
 if(name==='spartiate_statut'&&!exact(a,''))return out(id,{error:'Paramètres inattendus.'},true);
 if(name==='spartiate_proposer'&&(!exact(a,'expectedRevision,kind')||!Object.hasOwn(proposals,a.kind)||!Number.isSafeInteger(a.expectedRevision)||a.expectedRevision<0))return out(id,{error:'Type ou révision invalide. Aucun texte libre ni média.'},true);
 if(!tools.some(x=>x.name===name))return out(id,{error:'Outil inconnu.'},true);
 try{
 const db=env.SPARTIATE_DB,s=await status(db,owner,now);
 if(name==='spartiate_lire')return out(id,{scope:a.scope,revision:s.revision,rapport:datasets[a.scope]});
 if(name==='spartiate_statut')return out(id,{revision:s.revision,proposition:s.proposal_id?{id:s.proposal_id,...proposals[s.kind],expiresAt:s.expires,etat:'en attente'}:null});
 if(s.revision!==a.expectedRevision||s.proposal_id)return out(id,{error:s.proposal_id?'Une proposition fictive est déjà en attente.':'Révision périmée.',revision:s.revision},true);
 const proposalId=crypto.randomUUID(),expires=now+15*60*1000;
 await db.prepare('INSERT INTO proposals(owner,revision) VALUES(?,0) ON CONFLICT(owner) DO NOTHING').bind(owner).run();
 const next=await db.prepare('UPDATE proposals SET proposal_id=?,kind=?,expires=?,revision=revision+1 WHERE owner=? AND revision=? AND proposal_id IS NULL RETURNING revision').bind(proposalId,a.kind,expires,owner,a.expectedRevision).first();
 if(!next)return out(id,{error:'Révision modifiée ou proposition déjà en attente.'},true);
 return out(id,{revision:next.revision,proposition:{id:proposalId,...proposals[a.kind],expiresAt:expires,etat:'en attente'},applicationReelle:false});
 }catch{return out(id,{error:'Connecteur de démonstration indisponible.'},true);}
}};
