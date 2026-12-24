const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../big-cthu-beta/discobinch.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const album={art:'The Chemical Brothers',alb:'Born in the Echoes',fmt:'Vinyle',an:'2015'};
const stock={id:'prior',art:'Artiste existant',alb:'Disque existant',fmt:'Vinyle',fav:false};
const hash=x=>'#fiche='+encodeURIComponent(JSON.stringify(x));
function boot({records=[album],store=null,newHash,camera,reader}={}){
 const nodes={}, events={};let raw=store,writes=0;
 const node=()=>({value:'',children:[],style:{},dataset:{},on:{},setAttribute(){},addEventListener(e,cb){this.on[e]=cb},append(...a){this.children.push(...a)},appendChild(a){this.append(a);return a},replaceChildren(...a){this.children=a}});
 const get=id=>nodes[id]??=node();
 get('filter').value='all'; get('sort').value='artist';
 const location={origin:'https://discobinch.test',hash:newHash||hash({v:1,records}),pathname:'/discobinch.html',search:''};
 const opened=[];
 const sandbox={URL,navigator:{mediaDevices:{getUserMedia:camera}},
 document:{getElementById:get,createElement:node,head:{append:lib=>lib.onload()}},
 window:{ZXingBrowser:{BrowserMultiFormatOneDReader:function(){return reader}},open:(...args)=>opened.push(args),addEventListener:(e,cb)=>events[e]=cb},
 history:{replaceState(){location.hash=''}},location,crypto:{randomUUID:()=>String(Math.random())},
 localStorage:{getItem:()=>raw,setItem:(k,v)=>{writes++;raw=v}},alert(){},setTimeout(){},clearTimeout(){}};
 vm.runInNewContext(source,sandbox);
 return {get,location,events,opened,read:()=>JSON.parse(raw||'null'),writes:()=>writes};
}
test('aperçu puis ajout sans écraser la collection ni la wishlist',()=>{
 const wish=[{id:'wishlist',art:'Autre',alb:'A chercher'}];
 const x=boot({store:JSON.stringify({d:[stock],wish})});
 assert.equal(x.writes(),0);
 assert.match(x.get('ficheList').children[0].textContent,/Born in the Echoes/);
 assert.equal(x.location.hash,'');
 x.get('ficheAdd').on.click();
 assert.equal(x.writes(),1);
 assert.deepEqual(x.read().wish,wish);
 assert.deepEqual(x.read().d.map(y=>y.alb),[stock.alb,album.alb]);
});
test('les doubles clics et les liens répétés ne créent pas de doublon',()=>{
 const x=boot();x.get('ficheAdd').on.click();x.get('ficheAdd').on.click();
 x.location.hash=hash({v:1,records:[album]});x.events.hashchange();x.get('ficheAdd').on.click();
 assert.equal(x.read().d.length,1);assert.equal(x.writes(),1);assert.match(x.get('ficheStatus').textContent,/1 doublon/);
});
test('pochettes, champs non autorisés et données existantes illisibles sont refusés',()=>{
 const x=boot({records:[{...album,cover:'https://third-party.test/image'}]});
 assert.equal(x.get('ficheAdd').disabled,true);assert.match(x.get('ficheStatus').textContent,/refusé/);assert.equal(x.writes(),0);
 const y=boot({store:'{'});y.get('ficheAdd').on.click();assert.equal(y.writes(),0);
});

test('un lien collé depuis la PWA utilise la collection de cette PWA',()=>{
 const x=boot({newHash:'#rien'});
 x.get('fichePaste').value='https://other.invalid/discobinch.html'+hash({v:1,records:[album]});
 x.get('fichePasteLoad').on.click();assert.match(x.get('fichePasteStatus').textContent,/pas une fiche/);
 x.get('fichePaste').value='https://discobinch.test/discobinch.html'+hash({v:1,records:[album]});
 x.get('fichePasteLoad').on.click(); assert.equal(x.writes(),0);
 x.get('ficheAdd').on.click();assert.equal(x.read().d[0].alb,album.alb);
});
test('affiche une pochette Apple vérifiée et complète une fiche sans modifier ses autres champs',()=>{
 const cover='https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/68/35/ac/6835ac1c-20f0-4597-cbb2-e1c2e8071c17/00602547328618.rgb.jpg/1200x1200bb.jpg';
 const old={...stock,art:album.art,alb:album.alb,an:'2026',gen:'Électronique',fav:true};
 const x=boot({records:[{...album,cover}],store:JSON.stringify({d:[old],wish:[]})});
 assert.equal(x.get('ficheList').children[0].children[0].src,cover);
 assert.equal(x.get('ficheList').children[0].children[0].referrerPolicy,'no-referrer');
 assert.equal(x.writes(),0);
 x.get('ficheAdd').on.click();
 assert.deepEqual(x.read().d,[{...old,cover}]);
 const y=boot({records:[{...album,cover:cover+'?tracker=yes'}]});
 assert.equal(y.get('ficheAdd').disabled,true);
});

test('les pochettes officielles et les métadonnées de l’édition sont conservées',()=>{
 const cover='https://store.rocnation.com/cdn/shop/files/jay-zreasonabledoubttargetvinylfront.png';
 const variant={...album,edition:'30e anniversaire (2026) · 2 LP blancs',label:'Roc Nation',catalog:'JAYZ30ALTLP',barcode:'840571800674',coul:'#e6ddd4',cover};
 const x=boot({records:[variant]});
 assert.match(x.get('ficheList').children[0].textContent,/2 LP blancs/);
 assert.equal(x.get('ficheList').children[0].children[0].src,cover);
 assert.equal(x.writes(),0);
 x.get('ficheAdd').on.click();
 for(const [k,v] of Object.entries(variant))assert.equal(x.read().d[0][k],v);
 for(const bad of [{...variant,barcode:'=1+1'},{...variant,cover:cover+'?v=1'},{...variant,cover:'https://store.rocnation.com/cdn/shop/files/autre.png'}]){
  assert.equal(boot({records:[bad]}).get('ficheAdd').disabled,true);
 }
});
test('une pochette de variante ne modifie pas une autre édition existante',()=>{
 const old={...stock,art:album.art,alb:album.alb,edition:'Édition précédente'};
 const cover='https://djshadow.com/cdn/shop/files/Untitled_design_-_2026-09-16T132953.101_1200x1200.png';
 const x=boot({records:[{...album,edition:'30e anniversaire',cover}],store:JSON.stringify({d:[old],wish:[]})});
 x.get('ficheAdd').on.click();
 assert.equal(x.writes(),0);
 assert.deepEqual(x.read().d,[old]);
});

test('un code EAN lu remplit le champ, arrête la caméra et ne crée aucune fiche',async()=>{
 let stopped=0,stoppedControl=0,callback;
 const x=boot({camera:async()=>({getTracks:()=>[{stop(){stopped++}}]}),
  reader:{async decodeFromStream(_,video,cb){assert.equal(video.hidden,false);callback=cb;return {stop(){stoppedControl++}}}}});
 await x.get('barcodeStart').on.click();
 callback({getText:()=> '5400863210022'});
 assert.equal(x.get('barcode').value,'');
 callback({getText:()=> '5400863210021'});
 assert.equal(x.get('barcode').value,'5400863210021');
 assert.equal(stopped,1);
 assert.equal(stoppedControl,1);
 assert.equal(x.writes(),0);
 assert.equal(x.opened.length,0);
 x.get('barcodeSearch').on.click();
 assert.match(x.opened[0][0],/musicbrainz\.org\/search\?query=barcode%3A5400863210021/);
});
test('un scan annulé libère aussi la caméra si la permission arrive trop tard',async()=>{
 let grant,stopped=0;
 const x=boot({camera:()=>new Promise(r=>grant=r)});
 const task=x.get('barcodeStart').on.click();
 x.get('barcodeStop').on.click();
 grant({getTracks:()=>[{stop(){stopped++}}]});
 await task;
 assert.equal(stopped,1);
 assert.equal(x.get('barcodeVideo').hidden,true);
 assert.equal(x.writes(),0);
});
test('une photo est décodée sur place sans enregistrement ni recherche automatique',async()=>{
 let used='';
 const x=boot({reader:{async decodeFromImageUrl(url){used=url;return {getText:()=> '840571800674'}}}});
 await x.get('barcodePhoto').on.change({currentTarget:{files:[new Blob(['test'],{type:'image/png'})]}});
 assert.match(used,/^blob:/);
 assert.equal(x.get('barcode').value,'840571800674');
 assert.equal(x.writes(),0);
 assert.equal(x.opened.length,0);
});
test('un lien refusé reste récupérable et ne déclenche aucun ajout',()=>{
 const bad=hash({v:1,records:[{...album,cover:'https://invalid.test/non-verifie.jpg'}]});
 const x=boot({newHash:bad});
 assert.equal(x.location.hash,bad);
 x.get('fichePaste').value='https://discobinch.test/discobinch.html'+bad;
 x.get('fichePasteLoad').on.click();
 assert.match(x.get('fichePaste').value,/#fiche=/);
 assert.match(x.get('fichePasteStatus').textContent,/pas une fiche/);
 assert.equal(x.writes(),0);
});

test('un nouveau lien invalide désarme l’ancienne proposition ; ni ancienne fiche ni lien copié',()=>{
 const x=boot();assert.equal(x.get('ficheAdd').disabled,false);
 x.get('fichePaste').value='https://other.invalid/discobinch.html'+hash({v:1,records:[album]});
 x.get('fichePasteLoad').on.click();
 assert.equal(x.get('ficheAdd').disabled,true);assert.equal(x.get('ficheLink').hidden,true);
 assert.equal(x.get('ficheCopy').hidden,true);
 x.get('ficheAdd').on.click();assert.equal(x.writes(),0);
});
