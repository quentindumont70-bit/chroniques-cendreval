// Atlas public : sept lieux, neuf missions. Les missions 5 à 9 n'affichent ni chiffre ni récit.
export const LIEUX=[{id:'route',x:17,y:74,nom:'Route marchande'},{id:'bois',x:24,y:39,nom:'Bois du Rôdeur'},{id:'ruines',x:43,y:25,nom:'Ruines du Serment'},{id:'bazar',x:50,y:58,nom:'Bazar des Ombres'},{id:'forge',x:68,y:34,nom:'Cogs & Chaos'},{id:'ile',x:81,y:78,nom:'Île des Trolls'},{id:'fleches',x:84,y:16,nom:'Flèches de Soie'}];
export const MISSIONS=[
{n:1,titre:'Le Sentier des Maraudeurs',genre:'Assaut',loc:'route',jouable:true,texte:'Des maraudeurs harcèlent la route marchande. Pousse tes figurines jusqu’à leur Totem et brise-le.'},
{n:2,titre:'La Veillée du Bois du Rôdeur',genre:'Défense',loc:'bois',jouable:true,texte:'Les créatures du bois convergent vers le campement. Tiens la ligne jusqu’au bout de la veillée.'},
{n:3,titre:'Le Serment Brisé',genre:'Assaut',loc:'ruines',jouable:true,texte:'Deux voies se rejoignent dans un goulet, la troisième le contourne. Perce les ruines et abats le Totem.'},
{n:4,titre:'L’Escorte du Bazar des Ombres',genre:'Escorte',loc:'bazar',jouable:true,texte:'Le convoi avance, tes renforts partent avec lui. Garde le chariot en vie jusqu’au dernier carrefour.'},
{n:5,titre:'La Horde de Cogs & Chaos',genre:'Assaut',loc:'forge'},
{n:6,titre:'Le Chevalier Déchu — Duel Final',genre:'Boss',loc:'ruines'},
{n:7,titre:'Les Fonderies de Cogs & Chaos',genre:'Assaut',loc:'forge'},
{n:8,titre:'Le Tambour des Trolls de Rhythm & Roots',genre:'Défense',loc:'ile'},
{n:9,titre:'Les Envoyés de Silk & Spires',genre:'Boss',loc:'fleches'}];
// Douze chefs prévus. Seul Ranulf est nommé et jouable ; les autres n'ont que leur race et leur rareté.
export const CHEFS_A_VENIR=[...['Mort-vivant','Orc','Nain','Gobelin','Elfe','Plainsfolk','Haut-Elfe','Troll'].map(race=>({race,rarete:'legendary'})),...['Elfe','Humaine','Humaine'].map(race=>({race,rarete:'mythic'}))];
