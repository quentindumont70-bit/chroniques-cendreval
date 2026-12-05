/* Administre uniquement l’ordre de la navigation publique, sans accès au stockage. */
function cockpitOrder(config, known){
  if(!config||typeof config!=="object"||Object.keys(config).sort().join()!=="modules,version"||config.version!==1||
    !Array.isArray(config.modules)||!config.modules.length||config.modules.length>known.length||
    new Set(config.modules).size!==config.modules.length||
    config.modules.some(key=>typeof key!=="string"||!known.includes(key)||key==="tournee"))return null;
  const ordered=[...config.modules,...known.filter(key=>key!=="tournee"&&!config.modules.includes(key))];
  return known.includes("tournee")?["tournee",...ordered]:ordered;
}

function startCockpitAdmin(doc, win, get){
  const grid=doc.getElementById("cockpit-admin-grid");
  if(!grid)return null;
  const elements=Array.from(grid.children);
  const known=elements.map(e=>e.getAttribute("data-cockpit-module"));
  if(!known.every(Boolean)||new Set(known).size!==known.length)return null;
  const byId=new Map(known.map((id,i)=>[id,elements[i]]));
  let busy=false;
  async function refresh(){
    if(busy||doc.hidden||win.navigator.onLine===false)return false;
    busy=true;
    try{
      const response=await get("./cockpit-navigation.json",{cache:"no-store",credentials:"omit",redirect:"error"});
      if(!response.ok||!response.headers.get("content-type")?.toLowerCase().includes("application/json"))return false;
      const body=await response.text();
      if(body.length>2048)return false;
      const order=cockpitOrder(JSON.parse(body),known);
      if(!order||doc.hidden||grid.contains(doc.activeElement))return false;
      if(order.every((id,i)=>grid.children[i]===byId.get(id)))return true;
      for(const id of order)grid.appendChild(byId.get(id));
      return true;
    }catch{return false}
    finally{busy=false}
  }
  doc.addEventListener("visibilitychange",()=>{if(!doc.hidden)void refresh()});
  win.addEventListener("online",()=>{void refresh()});
  void refresh();
  return refresh;
}

export {cockpitOrder,startCockpitAdmin};
if(typeof document!=="undefined")startCockpitAdmin(document,window,(...args)=>fetch(...args));
