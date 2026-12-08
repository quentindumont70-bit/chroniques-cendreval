import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../big-cthu-beta/anniversaires.html',import.meta.url),'utf8');
const source=readFileSync(new URL('../big-cthu-beta/anniversaires.js',import.meta.url),'utf8');
function suite(source,html,check){
 const test=[];
 const verify=(label,fn)=>{fn();test.push(label);};
 const module={exports:{}};
 new Function('module',source)(module);
 const api=module.exports;
 const people=[{name:'Chloé de la Cœur',day:17,month:12,year:null},{name:'Camille Test',day:3,month:2,year:null}];
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 class Element{
  constructor(){this.value='';this.hidden=false;this.children=[];this.handlers={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(){}
  addEventListener(type,fn){this.handlers[type]=fn;}
  reset(){for(const id of ['name','day','month','year'])elements[id].value='';}
  focus(){active=this;}
  click(){this.onclick?.();}
 }
 let active, writes=0,raw=JSON.stringify(people);
 const elements=Object.fromEntries(ids.map(id=>[id,new Element()]));
 const document={getElementById:id=>elements[id],createElement:()=>new Element(),createTextNode:text=>({textContent:text})};
 const setup=()=>new Function('document','localStorage','window','location',source)(document,{getItem:()=>raw,setItem:(key,value)=>{check(key==='big-cthu-anniversaires-v1');writes++;raw=value;}},{addEventListener(){}},{hash:''});
 const names=()=>elements.birthdays.children.map(e=>e.children[0].children[0].textContent);
 const search=q=>{elements['birthday-search'].value=q;elements['birthday-search'].handlers.input();};
 verify('Identifiants HTML uniques et contrôles présents',()=>{check(new Set(ids).size===ids.length);check(ids.includes('quick-add')&&ids.includes('birthday-search'));setup();});
 verify('Recherche insensible aux accents, ligatures, ordre et casse',()=>{check(api.matchesName(people[0].name,'COEUR chloe'));check(!api.matchesName(people[0].name,'chloe inconnu'));});
 verify('Liste filtrée sans toucher au prochain anniversaire ni au stockage',()=>{const next=elements.next.children[0];search('coeur chloe');check(names().join()==='Chloé de la Cœur');check(elements.next.children[0]===next);check(writes===0);});
 verify('Aucun résultat distinct du carnet vide ; effacer rétablit la liste',()=>{search('introuvable');check(names().length===0&&elements.empty.hidden&&elements['birthday-count'].textContent==='Aucun proche trouvé.');elements['birthday-clear'].click();check(names().length===2&&active===elements['birthday-search']);});
 verify('Raccourcis donnent le focus aux bons champs sans écriture',()=>{elements['quick-find'].click();check(active===elements['birthday-search']);elements['quick-add'].click();check(active===elements.name&&writes===0);});
 verify('Une date ajoutée reste visible même si le filtre l’excluait',()=>{search('camille');elements.name.value='Alex Test';elements.day.value='12';elements.month.value='6';elements['birthday-form'].handlers.submit({preventDefault(){}});check(names().includes('Alex Test')&&elements['birthday-search'].value===''&&writes===1);check(JSON.parse(raw).length===3);});
 verify('Calcul de date et sauvegarde existants préservés',()=>{check(api.parseBackup(api.formatBackup(people),{year:2026,month:12,day:8}).length===2);check(api.nextFor({name:'Test',day:29,month:2},{year:2027,month:2,day:27}).distance===1);});
 return test;
}
test('Anniversaires : accès rapides et conservation du carnet',()=>{assert.equal(suite(source,html,assert.ok).length,7);});
