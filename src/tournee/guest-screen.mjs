import {createGuestClient,parseGuestLink} from "./guest-client.mjs";
const message=document.querySelector("#notice"), form=document.querySelector("form"), input=document.querySelector("#pin");
const content=document.querySelector("main"), entries=document.querySelector("#entries");
const count=document.querySelector("#progress"), submit=form.querySelector("button");
const origin=location.origin;
const client=createGuestClient({origin});
let invite=null,lease="",snapshot=null,completed=new Set(),busy=false;
const SESSION_KEY="tournee-guest-session-v1";
function getSession(){try{return JSON.parse(sessionStorage.getItem(SESSION_KEY)||"null")}catch(_){return null}}
function saveSession(){try{sessionStorage.setItem(SESSION_KEY,JSON.stringify({invite,lease,checks:[...completed]}))}catch(_){}}
function clearSession(){try{sessionStorage.removeItem(SESSION_KEY)}catch(_){}};

const put=(parent,tag,value)=>{const a=document.createElement(tag);a.textContent=value;parent.append(a);return a};
const photoPattern=/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;
function showDay(data){
  entries.replaceChildren();
  document.querySelector("#day").textContent=new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"})
    .format(new Date(data.date+"T12:00:00Z"));
  function update(){count.textContent=data.stops.filter(s=>completed.has(s.key)).length+" sur "+data.stops.length+" cochés";}
  for(const stop of data.stops){
    const li=put(entries,"li","");
    const details=put(li,"details","");
    put(details,"summary",(stop.time||"Horaire non précisé")+" · "+stop.name);
    if(stop.address)put(details,"p",stop.address);
    if(stop.floor)put(details,"p",stop.floor);
    if(stop.access){const access=put(details,"details","");put(access,"summary","Infos d’accès");put(access,"p",stop.access).className="access";}
    if(typeof stop.photo==="string"&&stop.photo.length<=1000000&&photoPattern.test(stop.photo)){
      const img=document.createElement("img");img.src=stop.photo;img.alt="Photo d’entrée";img.loading="lazy";details.append(img);
    }
    const label=put(details,"label","");
    const check=document.createElement("input");check.type="checkbox";check.checked=completed.has(stop.key);
    label.append(check,document.createTextNode(" Cocher pour se repérer"));
    check.addEventListener("change",()=>{if(check.checked)completed.add(stop.key);else completed.delete(stop.key);saveSession();update()});
  }
  update();form.hidden=true;content.hidden=false;message.textContent="";
}
function hideDay(){entries.replaceChildren();snapshot=null;lease="";clearSession();content.hidden=true;message.textContent="L’accès n’est plus disponible. Demande à Quentin si un nouveau lien est nécessaire."}
async function recheck(){
  if(!invite||!lease||!snapshot||busy)return;
  try{await client.read(invite,lease)}catch(_){hideDay()}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)void recheck()});
const saved=getSession();
try{
  if(location.hash){
    invite=parseGuestLink(location.href,origin);
    history.replaceState(null,"",location.pathname);
  }else if(saved?.invite){
    invite=parseGuestLink(origin+"/passation/#"+saved.invite.id+"."+saved.invite.keyFragment,origin);
  }else throw Error();
  if(saved?.invite?.id===invite.id&&saved.invite.keyFragment===invite.keyFragment&&typeof saved.lease==="string"){
    lease=saved.lease;completed=new Set(Array.isArray(saved.checks)?saved.checks.slice(0,100):[]);
    busy=true;message.textContent="Vérification de l’accès…";
    client.read(invite,lease).then(data=>{snapshot=data;showDay(data)}).catch(hideDay).finally(()=>{busy=false});
  }else{clearSession();form.hidden=false;message.textContent="Saisis le code transmis par Quentin."}
}catch(_){message.textContent="Ouvre le lien complet reçu dans WhatsApp."}
form.addEventListener("submit",async e=>{
  e.preventDefault();if(!invite||busy)return;
  submit.disabled=true;busy=true;
  try{
    if(!lease)lease=await client.claim(invite.id,input.value);
    snapshot=await client.read(invite,lease);
    input.value="";saveSession();showDay(snapshot);
  }catch(error){message.textContent=error.message;input.value="";input.focus()}
  finally{busy=false;submit.disabled=false}
});
