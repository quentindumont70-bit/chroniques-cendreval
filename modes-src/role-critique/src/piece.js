// Aventure VIII — exact graphe de la Pièce, table commune de Rôle Critique.
// Aucun ajout de récit : les répliques des compagnons du texte sont citées par Verrou,
// sans leur inventer un visage ni substituer l'équipe librement choisie par le joueur.
import {director,V3} from './director.js';
import {scenes,END,actFor,placeFor,STOP,atCheckpoint} from './piece-data.js';
import {freshFacts,validFacts,advanceFacts,rollRaw} from './piece-session.js';
export async function piece(S,A,ui,opt={}){
 const initial=validFacts(opt.F)?opt.F:freshFacts(),D=director(S,A,ui,{...opt,F:initial}),{F,N,ask,g,wait,spd,free}=D;
 let shown=null,arrived=false;const save=(checkpoint=false,newRun=false)=>opt.save?.(actFor(F.piece.node),F,{checkpoint,newRun});
 if(!opt.act)save(false,true);
 for(;;){let node=F.piece.node,scene=scenes[node],where=placeFor(node);
  if(where!==shown){free();ui.hide();S.setMood(where==='theatre'?'salon':where==='coulisses'?'cendre':where==='repetition'?'veille':'salon');A.music('silence');await S.show(S.piece[where],1.6*spd);S.place(-.05,.32,true,.05);S.gros(V3(0,.15,-.07),S.piece[where].plan);shown=where;arrived=true;}
  if(arrived){ui.title(scene.place.split(' • ')[0],scene.place.split(' • ')[1]||scene.title);await wait(.8);arrived=false}
  if(F.piece.last)await N(F.piece.last.text,{g:'repos'});
  await N(scene.story,{g:'montre'});for(let line of scene.votes)await N(line,{g:'repos'});
  if(END[node]||node===STOP){ui.hide();S.focus(null);await S.hide(1.0*spd);S.setMood('salon');A.music('silence');g('repos');return{end:END[node]||null,F,ok:node!==STOP,suspended:node===STOP}}
  const cards=scene.choices.map((c,i)=>({v:String(i),t:c[0],icon:c[2]?'oeil':'porte',s:'',...(c[2]?{test:'D20 · '+c[2]}:{})}));const v=await ask(scene.title,cards,{}),i=Number(v),card=scene.choices[i];if(!card)throw Error('Choix de la Pièce invalide');let nat;
  if(card[2]){g('de');await ui.roll({label:card[0],dc:card[2],statName:'D20 brut',mod:0,canDrop:false});nat=Number.isInteger(opt.force)&&opt.force>=1&&opt.force<=20?opt.force:rollRaw();S.dieCam(true);if(opt.fast)S.dice.clear();else await S.dice.throw([nat],'ambre',V3(0,.62,1.22),(v)=>A.play('de',v));await ui.result({ok:nat>=card[2],nat,vals:[nat],total:nat,dc:card[2],mod:0});S.dieCam(false);S.dice.clear();g('repos')}
  const prevLen=F.ind.length,next=advanceFacts(F,i,nat);Object.assign(F,next);ui.carnet=F.ind;for(let j=prevLen;j<F.ind.length;j++)ui.noter?.(F.ind[j].t,0);
  const nextEnd=END[F.piece.node];if(nextEnd)opt.ending?.(nextEnd,F);else if(F.piece.node===STOP)opt.suspended?.(F);else save(atCheckpoint(F.piece.node)&&!atCheckpoint(node));
 }
}
