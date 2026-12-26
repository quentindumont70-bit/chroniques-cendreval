/* Local fixture-only relay boundary. No user-supplied report or command text. */
const scopes=['stock','macros','courses','menu'];
const reports={stock:'Stock fictif : 200 g de produit exemple.',macros:'Apports fictifs : 100 kcal, 10 g P.',courses:'Courses fictives : produit exemple.',menu:'Menu fictif : recette exemple.'};
const commands={courses:'Courses : Boucher | produit fictif',menu:'Menu fictif : recette exemple',stock:'Stock fictif : produit exemple',journal:'Journal fictif : consommation exemple',validate:'Valider les courses fictives'};
const prefix='DEMO FICTIVE KITCHEN\n';
const shape=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const rev=x=>Number.isSafeInteger(x)&&x>=0;
export function createRouter({relay,authenticate,clock=()=>Date.now()}){
 if(typeof authenticate!=='function')throw Error('Authentication required');
 let revoked=false;
 return function dispatch({method,path,authorization,body}){
  const role=authenticate(authorization);
  const out=(status,result)=>({status,result});
  if(!['device','assistant'].includes(role)||revoked)return out(401,{status:'unauthorized'});
  if(method!=='POST')return out(405,{status:'method-not-allowed'});
  const allowed={
   '/v1/read':['assistant','device'],'/v1/proposal':['assistant','device'],
   '/v1/publish':['device'],'/v1/propose':['assistant'],'/v1/ack':['device'],'/v1/revoke':['device']
  };
  if(!Object.hasOwn(allowed,path))return out(404,{status:'not-found'});
  if(!allowed[path].includes(role))return out(403,{status:'forbidden'});
  let result;
  const invalid=()=>out(400,{status:'invalid'});
  switch(path){
   case '/v1/read':
    if(!shape(body,['scope'])||!scopes.includes(body.scope))return invalid();
    result=relay.get(role,body.scope);break;
   case '/v1/proposal':
    if(!shape(body,[]))return invalid();
    result=relay.readProposal(role);break;
   case '/v1/publish':
    if(!shape(body,['scope','expectedRevision'])||!scopes.includes(body.scope)||!rev(body.expectedRevision))return invalid();
    result=relay.publish(role,{scope:body.scope,text:prefix+reports[body.scope],capturedAt:clock(),expectedRevision:body.expectedRevision});break;
   case '/v1/propose':
    if(!shape(body,['kind','expectedRevision'])||!Object.hasOwn(commands,body.kind)||!rev(body.expectedRevision))return invalid();
    result=relay.propose(role,{kind:body.kind,command:prefix+commands[body.kind],expectedRevision:body.expectedRevision});break;
   case '/v1/ack':
    if(!shape(body,['id','decision','expectedRevision'])||typeof body.id!=='string'||body.id.length>100||!['accepted','refused'].includes(body.decision)||!rev(body.expectedRevision))return invalid();
    result=relay.acknowledge(role,body);break;
   case '/v1/revoke':
    if(!shape(body,['expectedRevision'])||!rev(body.expectedRevision))return invalid();
    result=relay.revoke(role,body);if(result.status==='ok')revoked=true;break;
  }
  return out(({ok:200,missing:200,stale:409,busy:409,invalid:400,forbidden:403})[result.status]||500,result);
 };
}
