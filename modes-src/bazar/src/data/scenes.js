// Dialogues. qui : id d'un combattant, 'creanciere' ou null (récit). Les chapitres 3 et 4 vivent dans scenes-arc.js, hors du dépôt public.
import { ARC } from './scenes-arc.js';
const C = 'creanciere';
export const SCENES = {
  invitation: { lieu: 'etal', l: [[null, 'Un billet dans ta paie de mission. Une adresse. Une heure. « Viens seul. »'], [null, 'Le Bazar de nuit : lanternes, criée, odeur de friture.'], [C, 'Tu as escorté ma marchandise cet après-midi. Oui, la mienne : tout finit par être un peu à moi, ici.'], [C, 'J\'ai un match dans une heure et un combattant qui a « de la fièvre ». La fièvre, chez moi, ça s\'attrape les soirs de mauvaise cote.'], [C, 'Tu le remplaces. Bats-toi bien : j\'ai parié sur toi des choses qui n\'ont pas de prix.']] },
  salaire: { lieu: 'etal', l: [[null, 'Elle compte ton salaire à voix basse. Ce n\'est pas de l\'or.'], [C, 'Ce ne sont pas des pièces, ce sont des promesses. Les miennes. Ici, ça vaut plus. Tu comprendras.']] },
  cote: { lieu: 'etal', l: [[C, 'J\'ai un match particulier pour toi. Le genre qu\'on n\'annonce pas à la criée.'], [null, 'Elle glisse un billet vers toi.'], [C, 'Ne gagne pas trop vite. Ne perds surtout pas. Il y a des gens, ce soir, qui viennent VOIR quelque chose. Donne-leur une histoire.']] },
  apresCote: { lieu: 'etal', l: [[null, 'En haut, derrière les rideaux de la loge, quelqu\'un applaudit. Une seule personne. Longtemps.']] },
  ...ARC,
};
/** Mots de vestiaire, entre le premier soir et le match particulier. */
export const VESTIAIRE = [['grunda', 'Mon bouclier a tenu contre un éboulement. Cette nuit il a tenu contre Thraka. Je ne sais pas ce qui m\'impressionne le plus.'], ['nyxara', 'On parie sur toi dans trois langues maintenant. La troisième est morte. C\'est nous qui parions dedans.'], ['renn', 'Tu parierais sur toi-même, toi ? ... Non, oublie. C\'est le genre de question qui coûte cher ici.']];
/** Un mot par contrat racheté. */
export const RACHATS = {
  wrenna: 'Tu viens de racheter un atelier parti en fumée, trois brevets contestés et une rancune. Bonne affaire. Le reste de moi vient avec.',
  thraka: 'Je comptais la rembourser en victoires. À ce rythme, j\'avais encore quatre ans. T\'es pressé, toi. J\'aime bien les pressés.',
  vorga: 'Personne rachète la dette d\'un Orc. C\'est une insulte. ... C\'est aussi un sacré soulagement. On dira que je suis insulté.',
  isendra: 'Spires a accepté ton offre. Ils pensent t\'avoir infiltrée. Laissons-les penser : je vise mieux quand on me sous-estime de loin.',
  kessit: 'Ma tribu a dit oui avant que la Créancière finisse sa phrase. Ils me trouvent bruyant. Un roc, bruyant. Les familles, je te jure.',
  solenne: 'Mon mandat disait « observer ». Le tien dira « gagner ». C\'est plus clair. J\'aime la clarté.',
  nyxara: 'Les morts n\'ont pas de dettes, donc tu n\'as rien racheté du tout. Considère ça comme un don. Les morts font parfois des dons. Ça nous distrait.',
  aveline: 'Je fixais mon propre prix. Tu l\'as payé sans discuter. Première leçon : discute toujours. Deuxième leçon : trop tard.',
  renn: 'C\'était celle de mon frère. Il ne saura jamais. Toi et moi non plus, d\'accord ? D\'accord.',
};
/** La criée. Clés : évènements du match. */
export const CRIEE = {
  depart: ['Les lanternes sont hautes, les paris sont clos !', 'Écartez les paniers, ça commence !'], premier: ['Premier à terre ! Payez vos voisins !', 'Et voilà la première poussière !'], serie: ['{n} ne touche plus terre !', 'Quelqu\'un arrête {n} ? Non ? Dommage !'], multi: ['Deux d\'un coup ! {n} fait les prix !', '{n} vide l\'étal !'], ultime: ['Oh, {n} sort le grand jeu !'],
  vol: ['Bannière volée ! Fermez les portes !'], rendu: ['La bannière rentre à la maison.'], capture: ['Capture ! Le registre s\'en souviendra !'], borne: ['Une borne de plus ! La charrette avance !'], prolonge: ['Personne ne part ! On prolonge !'], inverse: ['Changement de côté ! À l\'autre de pousser !'], mene: ['La cote se retourne, écoutez-la grincer !'], fin: ['Les paris sont payés !'],
};
export const ASTUCES = ['Les fritures rendent 90 PV. Personne ne sait ce qu\'il y a dedans.', 'Le porteur d\'une bannière ne peut plus bondir : escorte-le.', 'Une cote d\'Outsider paie le double. Perdre n\'enlève jamais rien.', 'Le dos d\'un adversaire vaut trois fois son visage, si tu t\'appelles Renn.', 'Un mur de forge arrête les tirs ennemis, pas les tiens.', 'Mort, tu peux changer de combattant avant de revenir.', 'Une charge d\'Aveline se lâche dans l\'éclat doré. Pas avant. Pas après.', 'Ta charrette avance plus vite à trois.'];
