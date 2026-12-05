/* Big Cthu, module de commandes non activé. Aucun transport ni accès au coffre. */
export function createTourneeCommandCore(){
  const initial=()=>({version:0,rules:[]});
  const dayPattern=/^\d{4}-\d{2}-\d{2}$/;
  function dateOK(s){
    if(typeof s!=="string"||!dayPattern.test(s))return false;
    const d=new Date(s+"T12:00:00Z");
    return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
  }
  const idOK=s=>typeof s==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
  const daysOK=x=>Array.isArray(x)&&x.length>=1&&x.length<=7&&
    new Set(x).size===x.length&&x.every(n=>Number.isInteger(n)&&n>=0&&n<=6);
  const ruleOK=r=>r&&idOK(r.id)&&idOK(r.target)&&dateOK(r.from)&&daysOK(r.days);
  function checked(s){
    if(!s||!Number.isSafeInteger(s.version)||s.version<0||!Array.isArray(s.rules)||
      s.version!==s.rules.length||s.rules.length>2000||!s.rules.every(ruleOK)||
      new Set(s.rules.map(r=>r.id)).size!==s.rules.length)throw Error("Historique des rythmes illisible.");
    return s;
  }
  function recurring(state, target, date){
    let chosen=null;
    for(const r of state.rules)
      if(r.target===target&&r.from<=date&&(!chosen||r.from>=chosen.from))chosen=r;
    return chosen?chosen.days:null;
  }
  function prepare(state, command, patient, today){
    const s=checked(state),c=command;
    if(!c||Object.keys(c).sort().join()!=="days,from,id,op,target,version"||c.op!=="rythme-passages"||
      !Number.isSafeInteger(c.version)||c.version<0||!ruleOK(c))throw Error("Commande de rythme invalide.");
    const r={id:c.id,target:c.target,from:c.from,days:[...c.days].sort()};
    const existing=s.rules.find(x=>x.id===r.id);
    if(existing){
      if(JSON.stringify(existing)!==JSON.stringify(r))throw Error("Identifiant déjà utilisé pour une autre commande.");
      return s;
    }
    if(c.version!==s.version)throw Error("Version périmée : relire la tournée.");
    if(s.rules.length===2000)throw Error("Historique plein : aucune modification.");
    if(!dateOK(today)||c.from<today)throw Error("Pas de modification rétroactive.");
    if(!patient||patient.id!==c.target)throw Error("Fiche cible non confirmée.");
    if(patient.only||patient.cyc)throw Error("Planning spécial : vérifier dans Tournée.");
    if((patient.deb&&c.from<patient.deb)||(patient.fin&&c.from>patient.fin))throw Error("Date hors période de prise en charge.");
    if(s.rules.some(x=>x.target===c.target&&x.from>c.from))throw Error("Une règle ultérieure existe déjà.");
    return {version:s.version+1,rules:[...s.rules,r]};
  }
  return {initial,checked,prepare,recurring};
}

export function createTourneeCommandAdapter(core, port){
  // The host supplies the authenticated owner session and an atomic vault write.
  // This adapter deliberately does not expose a network listener.
  let pending=null, epoch=0, committing=false;
  async function stage(command){
    if(committing)throw Error("Un enregistrement est en cours.");
    const ticket=++epoch;
    pending=null;
    const input=structuredClone(command);
    const ctx=await port.read(input?.target);
    if(ticket!==epoch)throw Error("Cette proposition a été remplacée.");
    if(!ctx?.owner)throw Error("Session titulaire requise.");
    const next=core.prepare(ctx.state,input,ctx.patient,ctx.today);
    if(next===ctx.state)return {status:"already-applied",version:ctx.state.version};
    pending={input,revision:ctx.revision};
    return {status:"awaiting-confirmation",version:ctx.state.version,from:input.from,days:[...input.days]};
  }
  async function confirm(){
    if(committing)throw Error("Un enregistrement est en cours.");
    const job=pending;
    pending=null;
    if(!job)throw Error("Aucune commande à confirmer.");
    committing=true;
    try{
    const ctx=await port.read(job.input.target);
    if(!ctx?.owner||ctx.revision!==job.revision)throw Error("La tournée a changé : prépare à nouveau la commande.");
    const next=core.prepare(ctx.state,job.input,ctx.patient,ctx.today);
    if(!await port.compareAndWrite(ctx.revision,next)){
      throw Error("Écriture non confirmée : recharger le coffre.");
    }
    return {status:"saved",version:next.version};
    }finally{committing=false}
  }
  function cancel(){epoch++;pending=null}
  return {stage,confirm,cancel};
}
