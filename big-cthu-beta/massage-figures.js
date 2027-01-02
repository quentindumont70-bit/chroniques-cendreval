// Dessins originaux. Les chemins sont statiques et ne reçoivent aucune saisie.
function massageFigure(kind){
 const line=(d,c='#cef1e5',w=2.5)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
 const area=d=>`<path d="${d}" fill="#21525a" stroke="#c8e9df" stroke-width="2.2"/>`;
 const gold='#ffdc93',red='#ffa093';
 const arrow=d=>`<path d="${d}" stroke="${gold}" stroke-width="4" fill="none" marker-end="url(#direction-${id})"/>`;
 const cross=(x,y)=>`<g transform="translate(${x} ${y})">${line('M-6 -6L6 6M-6 6L6 -6',red,4)}</g>`;
 const text=(x,y,s,c='#daf3ed')=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${c}" font-size="15" font-weight="600">${s}</text>`;
 const id=++massageFigure.count;
 const hand=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${area('M26 125L25 105Q14 93 12 80L1 60Q0 52 7 52L20 66L16 24Q18 16 25 20L32 53L32 10Q35 1 42 9L44 51L48 15Q52 7 58 14L57 55L65 30Q73 25 74 34L70 77Q69 92 59 105L60 125')}${line('M25 105Q43 109 59 105M22 68Q36 72 37 91M33 60Q46 64 60 60','#80b9b3',2)}</g>`;
 const arm=area('M18 50Q58 47 104 53L210 64L250 51L301 54Q312 58 301 65L270 69L302 74Q308 80 300 85L274 84L293 92Q296 100 283 98L249 92L220 88Q158 99 89 102L18 103Z')+line('M44 51L44 102M208 64L211 89M80 64Q89 77 79 91','#8bbeba',2);
 const back=area('M134 14L133 34L79 50L54 105L86 114L99 88L103 143H217L221 88L234 114L266 105L241 50L187 34L186 14')+
 line('M132 34Q159 56 188 34M97 54L99 88M223 54L221 88M116 71Q140 75 137 99M204 71Q180 75 183 99','#8bbeba',2)+
 line('M160 20V134',red,3)+cross(160,32)+cross(160,89);
 const frames={
  ask:[hand(124,7)+text(57,58,'Oui ?',gold)+line('M28 28H86Q99 28 99 41V70L110 83L87 78H28Q16 78 16 64V42Q16 28 28 28')+text(257,95,'STOP',red)+line('M226 67H287L300 80V101L287 113H226L213 101V80Z',red),'La main ouverte signifie « stop ». Sans oui clair, les mains restent levées.'],
  posture:[area('M91 56Q114 40 132 62L148 97L104 108L84 84Z')+line('M112 49A17 17 0 1 1 113 49M121 66L162 88L216 86L235 87M112 104L158 113L161 137H180M74 110H131M88 110V141M193 95H290M273 95V140M214 90L260 90', '#cef1e5',4)+line('M71 29V93M156 79H243',gold,2)+text(231,44,'Poignet droit',gold),'De profil, le dos reste long et le poignet prolonge l’avant-bras. Les pieds sont posés.'],
  breath:[line('M18 97H302M18 113H302','#41666b',1)+line('M20 97C64 97 56 37 104 37C157 37 143 97 196 97S242 37 294 37',gold,4)+text(56,25,'Inspirer')+text(166,25,'Expirer')+text(160,135,'À son rythme'),'La courbe monte à l’inspiration et descend à l’expiration, sans pause imposée.'],
  palm:[hand(119,5,1.1)+line('M153 95Q142 75 164 75Q189 77 177 95Q165 105 153 95Z',gold,4)+text(57,71,'Paume',gold)+line('M91 69L142 82',gold)+cross(166,122)+text(257,126,'Poignet',red),'L’ovale indique une surface large au centre de la paume. La croix exclut le poignet.'],
  glide:[arm+arrow('M102 75Q143 70 184 76')+cross(81,78)+cross(210,76)+text(78,130,'Coude',red)+text(211,130,'Poignet',red)+text(157,30,'Glissé court',gold),'Déplace la paume sur le milieu de l’avant-bras. Les croix marquent le coude et le poignet à éviter.'],
  weight:[line('M19 93H300','#cae8e0',5)+line('M38 49H90M132 81H184M228 89H280',gold,9)+text(64,127,'En l’air')+text(158,127,'Effleurer')+text(254,127,'Poser')+text(160,30,'Sans appuyer',gold),'Trois options de gauche à droite. Reste en l’air, effleure le tissu ou pose la paume sans ajouter de poids.'],
  shoulders:[back+arrow('M130 54L101 63')+arrow('M190 54L219 63')+cross(78,58)+cross(242,58),'Sur le vêtement, suis une courte ligne vers l’extérieur. Évite le cou, l’axe central et les pointes osseuses.'],
  back:[back+arrow('M125 125L125 103')+arrow('M195 125L195 103')+cross(128,81)+cross(192,81),'Vue de dos. Les traits courts restent sur les côtés musclés, hors colonne et reliefs des omoplates.'],
  forearm:[arm+hand(117,5,.68)+line('M119 94H179',gold,3)+cross(81,78)+cross(210,76)+text(160,132,'Bras soutenu',gold),'La paume se pose à plat sur la partie large de l’avant-bras soutenu, loin des deux articulations.'],
  legs:[area('M13 48L72 49Q94 37 123 44Q172 57 228 62L264 46Q275 41 280 48L306 90Q309 101 294 101L262 94L244 99L208 88L139 93Q105 102 70 89L13 93Z')+line('M226 62L221 92M244 55L241 94')+cross(75,67)+cross(229,78)+line('M128 63H180M266 73L279 88',gold,6)+text(74,128,'Genou',red)+text(232,128,'Cheville',red),'Jambe et pied de profil. Les traits dorés indiquent un contact très léger sur le côté ou la chaussette. Évite genou, cheville et varices.'],
  lift:[arm+arrow('M126 70Q125 12 191 24')+arrow('M210 25Q255 24 255 48')+text(76,25,'Lever',gold)+text(269,26,'Oui ?',gold)+cross(211,75),'Lève la main avant de franchir le poignet. Demande un nouvel accord avant tout autre contact.'],
  close:[hand(28,9,.82)+hand(225,9,.82)+arrow('M110 88V39')+arrow('M207 88V39')+text(158,124,'Fin du contact',gold),'Les deux mains remontent et se retirent. Laisse le temps de répondre avant de conclure.']
 };
 const [drawing,caption]=frames[kind];
 return `<figure><svg viewBox="0 0 320 152" role="img" aria-labelledby="label-${id}" stroke-linejoin="round" stroke-linecap="round">
 <title id="label-${id}">${caption}</title><defs><marker id="direction-${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${gold}"/></marker></defs>${drawing}</svg><figcaption>${caption}</figcaption></figure>`;
}
massageFigure.count=0;
