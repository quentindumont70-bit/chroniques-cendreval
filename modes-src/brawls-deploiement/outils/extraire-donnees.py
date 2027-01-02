"""Régénère src/data/roster.js depuis l'archive de conception (dossier « originaux »).
Usage : python3 -I outils/extraire-donnees.py <dossier originaux> src/data/roster.js
Aucune valeur n'est inventée ici : tout vient des fichiers cités dans SOURCES."""
import json,re,sys,os
d,out=sys.argv[1],sys.argv[2]
P='Aethelgard_Brawls_'
pack=json.load(open(os.path.join(d,'aethelgard_brawls_roster_pack_v2.json')))
prog=json.load(open(os.path.join(d,P+'Missions_Progression.json')))['progression']
lore=open(os.path.join(d,P+'Lore_Capacites_Repliques_v2.md')).read()
ladder=open(os.path.join(d,P+'Ladder_IA.md')).read()
conv=open(os.path.join(d,P+'Conversations_Deploiement.md')).read()
teintes=open(os.path.join(d,P+'Catalogue_Teintes.md')).read()
fiches={}
for bloc in re.split(r'\n### ',lore)[1:]:
    nom=re.sub(r'\*\(.*?\)\*','',bloc.split('\n')[0]).strip()
    cap=re.search(r'\*\*Capacité — (.*?)\.?\*\*\s*(.*?)(?=\n\*\*|\n\n|\Z)',bloc,re.S)
    rep=re.search(r'\*\*Réplique\.?\*\*\s*\*?["«](.*?)["»]',bloc,re.S)
    lo=re.search(r'\*\*Lore\.?\*\*\s*(.*?)(?=\n\*\*)',bloc,re.S)
    net=lambda m,i:re.sub(r'\s+',' ',m.group(i)).strip() if m else ''
    fiches[nom]=dict(capacite=net(cap,1),capaciteTexte=net(cap,2),replique=net(rep,1),lore=net(lo,1))
def fiche(nom):
    for k,v in fiches.items():
        if k==nom or k.split(',')[0]==nom.split(',')[0] or k.split(' le ')[0]==nom.split(' le ')[0]: return v
    return {}
G=['id','name','race','cost','hp','atk','spd','range','atkSpd','splash','color','rarity','role','desc','critChance','heal','dot','slow','atkBuffAura','taunt','shield','starter','unlockCost','barks']
U={}
for u in pack['roster']:
    x={k:u[k] for k in G if u.get(k) not in (None,False)}
    f=fiche(u['name']); x.update({k:v for k,v in f.items() if v}); U[u['id']]=x
H={}
for h in pack['heroes']:
    x={k:h[k] for k in ('id','name','race','color','lore','passiveLabel','unlockCost') if h.get(k) is not None}
    if h.get('rarity')=='Mythique':
        x['rarity']='mythic'; c=re.search(r'(\d+) Éclats',h.get('_unlockCostRealValue') or h.get('_unlockCostNote',''))
        if x.get('unlockCost') is None and c: x['unlockCost']=int(c[1]) # valeur confirmée le 22/07, notée à côté du champ resté vide
    x['possession']=h.get('draftPossessionStats'); f=fiche(h['name'])
    if f.get('replique'): x['replique']=f['replique']
    elif h.get('favoriteQuote'): x['replique']=h['favoriteQuote']
    H[h['id']]=x
adv=[]
for l in ladder.split('\n'):
    m=re.match(r'\| \*\*(.+?)\*\* \| (.+?) \| (.+?) \| (.+?) \|',l)
    if m: adv.append(dict(nom=m[1],race=m[2],archetype=m[3],bio=m[4]))
paires=[]
for b in re.findall(r'((?:^> .*\n)+)',conv,re.M):
    t=re.search(r'\*\*(.+?) × (.+?)\*\*',b); L=re.findall(r'`(.+?) : "(.+?)"`',b)
    if t and L: paires.append(dict(a=t[1],b=t[2],l=[list(x) for x in L]))
T={}
for s in re.split(r'\n### ',teintes)[1:]:
    r=re.split(r' [—*]',s.split('\n')[0])[0].strip(); n=re.findall(r'^\d\. \*\*(.+?)\*\*',s,re.M)
    if len(n)==5: T[r]=n
S='// Fichier généré par outils/extraire-donnees.py. Ne pas éditer à la main.\n// SOURCES : aethelgard_brawls_roster_pack_v2.json, Missions_Progression.json, Lore_Capacites_Repliques_v2.md,\n// Ladder_IA.md, Conversations_Deploiement.md, Catalogue_Teintes.md (archive Claude du 25/12/2026).\n'
j=lambda n,v:f'export const {n} = {json.dumps(v,ensure_ascii=False,separators=(",",":"))};\n'
S+=j('UNITES',U)+j('HEROS',H)+j('RARETES',pack['rarity']['tiers'])+j('ROLES',pack['roles'])+j('RANGS',dict(seuils=prog['campaignRank']['xpThresholdsCumulative'],noms=prog['campaignRank']['rankNames']))+j('ADVERSAIRES',adv)+j('PAIRES',paires)+j('TEINTES',T)
open(out,'w').write(S)
print(len(U),'unités',len(H),'héros',len(adv),'adversaires',len(paires),'conversations',{k:len(v) for k,v in T.items()})
print('sans réplique',[u for u in U if 'replique' not in U[u]])
