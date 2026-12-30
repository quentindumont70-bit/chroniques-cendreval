// La tablée : qui s'assoit avec vous, et ce que chacun dit à la place de l'absent.
// Le scénario est écrit pour quatre rôles (grimjaw, halgrim, elowen, sanchez). Quand un autre héros prend
// un de ces sièges, il ne récite pas le texte du voisin : LINES donne sa réplique à lui.
import { NAMES } from './ui.js';
import { LIGNES, CHOIX } from './lignes.js';

export const ROLES = ['grimjaw', 'halgrim', 'elowen', 'sanchez'];
export const COMPAGNONS = {
  grimjaw: { cl: 'Barbare', table: 'Vote avant la fin de la question.', arene: 'Encaisse et charge' },
  halgrim: { cl: 'Forgeron', table: 'Vérifie tout, y compris la table.', arene: 'Bouclier de l’équipe' },
  elowen: { cl: 'Druide', table: 'Demande leur avis aux plantes.', arene: 'Soigne et entrave' },
  sanchez: { cl: 'Barde', table: 'Peut tenter un jet « en rythme ».', arene: 'Donne la cadence' },
  ranulf: { cl: 'Rôdeur', table: 'Se tait, note, cherche le troisième chemin.', arene: 'Tire de loin' },
  kestrel: { cl: 'Roublarde', table: 'A déjà vu un endroit pareil.', arene: 'Frappe et disparaît' },
  isolde: { cl: 'Ensorceleuse', table: 'Ne ment jamais. Prévient rarement.', arene: 'Brise les coups préparés' },
};
const GOUT = { ranulf: ['halgrim', 'elowen', 'grimjaw', 'sanchez'], kestrel: ['sanchez', 'grimjaw', 'elowen', 'halgrim'], isolde: ['elowen', 'halgrim', 'sanchez', 'grimjaw'] };

export const valide = (me, ids) => Array.isArray(ids) && ids.length === 4 && new Set(ids).size === 4 && ids.every(id => COMPAGNONS[id] && id !== me);
// quatre héros choisis -> { rôle: héros }. Les habitués gardent leur chaise, les autres prennent celle qui leur va le mieux.
export function placer(ids) {
  const t = {}, libres = ROLES.filter(r => !ids.includes(r)), neufs = ids.filter(id => !ROLES.includes(id)); for (const r of ROLES) if (ids.includes(r)) t[r] = r;
  const rang = (id, r) => GOUT[id].indexOf(r); let best = null; const essai = (i, pris, s) => { if (i === neufs.length) { if (!best || s < best.s) best = { s, pris }; return; } for (const r of libres) if (!pris[r]) essai(i + 1, { ...pris, [r]: neufs[i] }, s + rang(neufs[i], r)); }; essai(0, {}, 0);
  return { ...t, ...best.pris };
}

const FEM = { elowen: 1, kestrel: 1, isolde: 1 };
const INTRO = { ranulf: 'Ranulf. …J’écoute.', kestrel: 'Kestrel. J’ai fait le tour de la pièce. Il y a une porte derrière vous que vous n’avez pas mentionnée.', isolde: 'Isolde Ver-Solane. Je ne mens pas. Ne me posez donc que des questions dont vous voulez la réponse.' };
const AVIS = { ranulf: 'Briser. Laisser. Il manque un chemin. Il en manque toujours un.', kestrel: 'Un endroit dont on ne peut pas partir, ce n’est pas un chez-soi. On casse.', isolde: 'Si on brise, les plus vieux mourront dans le mois. Je le dis, parce que lui ne le dira pas.' };
// texte d'origine -> réplique de chaque remplaçant. « si » : ce que dit l'habitué quand c'est le siège de Grimjaw qui a changé.
export const LINES = {
  'Grimjaw. On tape quoi, et il est où ?': INTRO,
  'Halgrim. Ta table a un pied plus court de deux millimètres. Je l’ai réparé pendant que tu parlais.': INTRO,
  'Elowen. Ta table est contente. Elle me l’a dit.': INTRO,
  'Sanchez. Déjà mort, donc volontaire pour tout.': INTRO,
  'On ne s’est pas présentés.': { ranulf: 'Elle a dit cinq noms. On n’en a donné aucun.', kestrel: 'Je n’ai jamais dit mon nom par ici. C’est même un peu le principe.', isolde: 'Je ne lui ai pas donné mon nom. Je m’en souviendrais.' },
  'Ben quoi ? On est connus.': { ranulf: 'Oseille. Je note. Elle sourit avant de parler.', kestrel: 'Ça m’est arrivé une fois, dans un port. On était attendus, là-bas aussi. C’était un piège très poli.', isolde: 'Quelqu’un les lui a donnés. Reste à savoir lequel de nous.' },
  'Les morts me parlent, d’habitude. Ici, personne. Même pas un petit vieux. Ça me gratte.': { ranulf: 'Pas de cimetière sur la route. J’ai regardé. Deux fois.', kestrel: 'J’ai connu une auberge comme ça, au sud de nulle part. Le registre aussi était trop propre. On est partis avant le dessert.', isolde: 'Elle n’a pas menti une seule fois. C’est bien ce qui m’inquiète.' },
  'Ce rivet. Cette inclinaison. Personne ne fait ça. Personne d’autre que moi.': { ranulf: 'Cette couture. Je couds comme ça depuis mes dix ans. Personne ne m’a jamais vu faire.', kestrel: 'Le nœud de ma sangle. Je l’ai inventé sur une falaise. Il n’y avait personne, sur cette falaise.', isolde: 'Cette gravure est de ma main. Je ne l’ai montrée à personne. Et je n’oublie pas ce genre de choses.' },
  'Il est serviable, lui. On peut le garder ?': { ranulf: 'Aubin. Je retiens son nom. Lui a déjà retenu les nôtres.', kestrel: 'Il a réparé la sangle que j’allais casser demain. C’est pratique. C’est affreux.', isolde: 'Il attendait ces réparations-là. Précisément. On ne nous accueille pas, on nous relit.' },
  'Les plantes disent qu’il y avait des chèvres. Elles disent « avant ». Elles ne veulent pas dire avant quoi.': { ranulf: 'Il y a eu un chien, ici. La chaîne est usée d’un seul côté. Il attendait quelqu’un.', kestrel: 'J’ai fait le tour. Trois fois. Il n’y a de traces que dans un sens, et ce sont les nôtres.', isolde: 'Une niche sans un poil, un perchoir sans une plume. On a retiré les bêtes avec soin. On ne met ce soin-là que dans ce qu’on regrette.' },
  'Je compte jusqu’à trois. Deux. Voilà.': { ranulf: 'Je descends en premier. Personne ne reste seul en haut.', kestrel: 'J’ai déjà fait le tour. Pas d’autre entrée. Et je n’aime pas les endroits qui n’en ont qu’une.', isolde: 'Fermé de l’intérieur. Donc quelqu’un en sort. Ou quelqu’un y reste.' },
  'J’aurais été plus vite.': { ranulf: 'Je passe devant. Comptez-vous, en bas. On remonte à cinq.', kestrel: 'Je suis déjà à la troisième marche. Vous venez ?', isolde: 'Après vous. Je veux voir ce qui referme cette porte, pas ce qui l’a ouverte.' },
  'Tu boudes.': { ranulf: 'Il boude.', kestrel: 'Tu boudes. J’ai vu une mule faire ça, sur un pont. Elle a fini par traverser.', isolde: 'Tu boudes. Ce n’est pas un reproche. C’est un constat.' },
  'Il est poli. Je déteste quand ils sont polis.': { ranulf: 'Il n’a pas demandé nos noms.', kestrel: 'J’ai connu un passeur aussi poli. Il avait déjà vendu le bateau.', isolde: 'Chaque mot est vrai. Je l’entends. Méfiez-vous davantage.' },
  'Il n’y a pas d’enfants là-haut parce qu’ils ont fini de grandir avant le marché. Et que rien ne naît, là où rien ne meurt.': { ranulf: 'Quarante ans qu’il court. Et pas un enfant, là-haut. Ils ont fini de grandir avant le marché. Depuis, rien ne naît.', kestrel: 'Voilà pourquoi personne ne court après le cerceau. Où rien ne meurt, rien ne naît. Même l’eau, quand elle s’arrête, tourne.', isolde: 'Plus de morts, donc plus de naissances. C’était dans le contrat. Personne ne le leur a lu à voix haute, manifestement.' },
  'Les étagères sont d’équerre. Au cheveu près. C’est du travail bien fait, et ça m’embête.': { ranulf: 'Il connaît chaque nom par cœur. Moi aussi, je fais ça. J’aimerais que ça nous ressemble moins.', kestrel: 'Tout est à sa place. Je n’ai jamais vu un endroit vivant où tout est à sa place.', isolde: 'Il classe mieux que le Conclave. Et lui, au moins, dit bonjour.' },
  '…C’est mon écriture.': { ranulf: '…C’est mon écriture. Je note tout. Ça, je ne l’ai noté nulle part.', kestrel: '…J’ai vu mille endroits. Je me souviens de tous. Pas de celui-ci.', isolde: '…Je ne peux pas mentir. Alors j’ai fait mieux. J’ai oublié.' },
  'Personne me… Attends. Je réfléchis. Me presse pas.': { ranulf: 'D’habitude, on ne me demande pas. On me suit. …Laissez-moi une minute.', kestrel: 'Ce que je veux ? Partir. …Non. Pour une fois, non.', isolde: 'Ce que je veux. La question est simple. Je n’ai pas de réponse prête, et ça ne m’arrive jamais.' },
  'Grimjaw. Qui réfléchit. Quelqu’un note l’heure.': { ranulf: 'Prends ton temps, {G}. On n’avance pas sans toi.', kestrel: 'Prends la minute, {G}. J’ai traversé des déserts où personne ne me l’aurait laissée.', isolde: 'Prends la minute, {G}. La vérité n’est jamais en retard.', si: { ranulf: 'Ranulf. Trois phrases d’affilée. Quelqu’un note l’heure.', kestrel: 'Kestrel. Qui tient en place. Quelqu’un note l’heure.', isolde: 'Isolde. Qui hésite. Quelqu’un note l’heure.' } },
  'J’étais là. Il y a six hivers. J’ai tout vu. Fallait choisir. Alors j’ai couru. Moi. J’ai couru.': { ranulf: 'J’étais là. Il y a six hivers. Il fallait choisir. J’ai cherché un troisième chemin jusqu’au matin. Et je suis parti sans eux. Moi. Je les ai laissés derrière.', kestrel: 'J’étais là. Il y a six hivers. Je suis restée onze jours. On m’avait gardé une chambre. J’ai failli dire « chez moi ». Alors j’ai couru.', isolde: 'J’étais là. Il y a six hivers. J’ai vu la solution tout de suite. Et ce qu’elle coûtait. J’ai demandé qu’on me retire la réponse.' },
  'Et tu es revenu.': { ranulf: 'Tu es là, maintenant. C’est ça que je note.', kestrel: 'On revient toujours par un autre chemin. Mais on revient.', isolde: 'Et tu es revenu{e}. Ça, personne ne te l’a soufflé.', si: 'Et tu es revenu{e}.' },
  'Range ça. …Merci.': { ranulf: '…Merci.', kestrel: 'Garde-la. …On bouge ?', isolde: 'Bonne décision. Et vous savez que je ne le dirais pas pour vous être agréable.' },
  'Cette fois, je cours pas. On casse.': { ranulf: 'J’ai laissé ces gens une fois. Pas deux. Ni là-haut, ni dans ces fioles.', kestrel: 'Moi, j’ai pu courir. Eux, ils ne peuvent même pas partir. On casse.', isolde: 'J’ai payé pour ne plus savoir. Je ne le recommande pas. Mais c’était ma décision. Eux, qui la leur a laissée ?' },
  'On casse. Je sais pas pourquoi, mais mes mains le savent.': AVIS,
  'Je ne détruis pas un ouvrage sans l’avoir compris. Et celui-là, je crois que je le comprends.': AVIS,
  'Écoutez-le encore. Il n’a pas demandé si on l’aimait. Il a demandé ce qu’on protège.': AVIS,
  'Moi je suis mort et je vous dis : c’est pas si terrible. Ce qui est terrible, c’est le silence. Écoutez-les, là-haut.': AVIS,
  'Je les entends, maintenant. Ils disent… attends. Ils demandent si c’est toujours l’hiver.': { ranulf: 'Une fenêtre s’est ouverte. Là. Quelqu’un crie un nom, et quelqu’un répond.', kestrel: 'Un chat qui rentre. C’est toujours par les chats que ça recommence. J’ai vu ça ailleurs.', isolde: 'Ils vont souffrir. Et ils seront là pour le savoir. Je n’ai rien de plus doux à dire qui soit vrai.' },
  'Non. …Non.': { ranulf: 'Personne ne reste. …Personne.', kestrel: 'Rester ? …Non.', isolde: 'Non. C’est ma réponse la plus honnête de la soirée.' },
  'Pas un défaut. Dans tout le village. Pas un seul. J’ai envie de vomir.': { ranulf: 'Ils disent nos noms. Tous les cinq. Dans l’ordre où on est arrivés.', kestrel: 'Ne vous retournez pas. J’ai appris ça ailleurs. …Je me suis retournée.', isolde: 'Ils sont heureux. C’est vrai, je l’entends. Je n’ai jamais rien entendu d’aussi froid.' },
  'C’est la fin la plus longue. Et la seule où ils se disputent. Écoute comme c’est vivant.': { ranulf: 'Le troisième chemin. Il est toujours plus long. C’est pour ça qu’on ne le montre pas.', kestrel: 'Écoutez-les se disputer. Voilà. Ça, c’est un village.', isolde: 'Rien n’est réglé, et tout est à eux. Le Conclave n’a jamais offert autant.' },
  'Ce n’est pas le village qui écrit.': { ranulf: 'Personne, là-haut, n’a cette écriture. Je les ai toutes regardées.', kestrel: 'J’ai fait le tour. Il n’y a pas de relais de poste. Alors qui envoie ces lettres ?', isolde: 'Le village ne sait pas mentir. Donc ce n’est pas lui qui écrit.' },
  'Bon. On relance ?': { ranulf: 'J’ai noté tous les noms. On peut continuer.', kestrel: 'Bon. On va où, maintenant ?', isolde: 'Vous n’aviez pas prévu cette tête-là, Verrou. Moi si.' },
  // --- aventure VII
  'Je m’inscris.': { ranulf: 'J’en suis.', kestrel: 'Un cercle fermé. J’ai horreur de ça. J’y vais.', isolde: 'J’accepte. Avant de connaître la clause, oui. C’est délibéré.' },
  'Il n’a pas fini sa phrase.': { ranulf: 'Laissez-le finir.', kestrel: 'Attends au moins le nom. Une fois, je suis partie avant le nom. J’ai marché trois jours dans le mauvais sens.', isolde: 'Sa phrase n’était pas finie. La clause importante est toujours à la fin.' },
  'Moi j’entends quelqu’un, là-dedans. Et il ne parle pas à nous.': { ranulf: 'Il y a quelqu’un, là-dedans. La toile respire.', kestrel: 'J’en ai fait le tour. Dehors, douze pas. L’écho, lui, en compte trente. On n’entre pas.', isolde: 'Il y a une parole donnée, là-dedans. Une vraie. Je n’y toucherai pas, et vous non plus.' },
  'Deux points de défense contre ses haches. Je l’aurais dit en moins de mots.': { ranulf: 'Gauche d’abord. Noté.', kestrel: 'J’ai vu un ours pêcher comme ça. Une patte pour l’eau, l’autre pour le poisson. Regardez l’autre.', isolde: 'Elle ment avec la gauche. C’est presque reposant, quelqu’un qui ment avec les mains.' },
  'J’ai rien senti. …J’ai un peu senti.': { ranulf: 'Ça va. …Donnez-moi une minute.', kestrel: 'Voilà pourquoi je ne marche jamais lentement.', isolde: 'Je vais b… Non. Je tiens debout. Ça, c’est vrai.' },
  'C’est moi. Je dors sous la tente. C’est qu’une nuit.': { ranulf: 'Je le porte. Personne d’autre n’y va.', kestrel: 'Une nuit entière au même endroit. Bon. Il faut bien commencer quelque part.', isolde: 'Moi. Un nom sans personne dedans, ça ressemble trop à un contrat. Je préfère le lire avant vous.' },
  'Elle a gagné propre. …Je veux voir sa tête demain.': { ranulf: 'Elle y va seule. Je n’aime pas ça. On reste jusqu’au matin.', kestrel: 'Une nuit sans bouger, à côté d’un mort. Je n’échangerais pas.', isolde: 'Elle a gagné honnêtement. J’aurais préféré l’inverse. La triche, ça se prévoit.' },
  'Il parle. Skarvold. Je n’entends pas les mots. J’entends qu’il attend une réponse.': { ranulf: 'Écoutez. Une voix. Elle s’arrête toujours au même mot.', kestrel: 'Ce vent-là ne vient de nulle part. J’ai entendu ça dans un col, une fois. C’était une question.', isolde: 'Quelqu’un parle. Je n’entends pas les mots. J’entends que c’est vrai.' },
  'Alors on attend avec lui.': { ranulf: 'On reste. Tous. Jusqu’au matin.', kestrel: 'Alors, pour une fois, je ne bouge pas.', isolde: 'Alors on lui laisse la nuit. C’est tout ce qu’il réclame.' },
  'Grimjaw. Regarde-moi.': { ranulf: '{G}. On est là.', kestrel: '{G}. Un pas. Puis un autre.', isolde: '{G}. Dis-moi seulement si c’est fini.', si: '{G}. Regarde-moi.' },
  'Il tient parole. Même mort, il tient parole.': Object.fromEntries(['ranulf', 'kestrel', 'isolde'].map(k => [k, 'Il tient parole. Même mort, il tient parole.'])),
  'Moi j’ai pas froid.': { ranulf: 'J’ai noté le nom. J’aurais préféré ne pas en avoir besoin pour m’en souvenir.', kestrel: 'Je vais marcher un peu.', isolde: 'Je n’ai pas… Non. Ça, je n’arrive pas à le dire.' },
  // --- aventure VII, actes II et III
  'Il balaie vers l’urne. Personne ne balaie vers l’intérieur.': { ranulf: 'Il balaie vers l’urne. Vers l’intérieur. Il ne veut rien perdre.', kestrel: 'Il balaie vers l’urne. Partout ailleurs, on balaie vers la porte. J’en ai vu, des portes.', isolde: 'Il balaie vers l’urne. Ce n’est pas du ménage. C’est une garde.' },
  'Une hache propre, c’est une hache qui cache quelque chose.': { ranulf: 'Personne ne se bat une journée sans une marque. Personne.', kestrel: 'J’ai traversé un champ de bataille, un jour, qui sentait l’herbe coupée. Il ne s’y était rien passé non plus.', isolde: 'Cette hache est honnête. C’est ce qu’on a chanté dessus qui ne l’est pas.' },
  'Il y en a trois tournées vers la toile. Ceux qui ont rendu le nom. Personne ne les a punis. Ils les ont tournées eux-mêmes.': { ranulf: 'Trois sont tournées vers la toile. Ceux qui ont rendu le nom. J’ai retenu les leurs. Quelqu’un doit bien le faire.', kestrel: 'Trois sont tournées vers la toile. Ceux qui ont rendu le nom. Ils n’ont pas fui. J’aurais reconnu.', isolde: 'Trois sont tournées vers la toile. Ceux qui ont rendu le nom. Personne ne les y a forcés. La honte, c’est eux qui l’ont écrite.' },
  'Il serre si fort que ça fait un bruit. Tout petit. Comme une dent.': { ranulf: 'Il serre si fort que les jointures sont blanches. Depuis dix ans. Il doit dormir comme ça.', kestrel: 'J’ai connu une femme qui gardait une clé comme ça. La maison avait brûlé depuis longtemps.', isolde: 'Il n’a rien nié. Il a changé de sujet. C’est la réponse la plus franche qu’il pouvait donner.' },
  'C’est pas sa voix que j’entends. C’est la mienne. Avec ses mots.': { ranulf: 'Ce n’est pas sa voix que j’entends. C’est la mienne. Avec ses mots.', kestrel: 'Ce n’est pas sa voix que j’entends. C’est la mienne. Avec ses mots.', isolde: 'Ce n’est pas sa voix que j’entends. C’est la mienne. Avec ses mots.' },
  'Alors ils ont préféré rendre le nom. Et aucun n’a dit pourquoi. Même leur honte est bien faite.': { ranulf: 'Ils ont rendu le nom. Et ils se sont tus. Pour que personne d’autre n’ait à choisir.', kestrel: 'Ils ont rendu le nom, et ils sont partis sans un mot. Je connais ce genre de départ.', isolde: 'Ils ont rendu le nom sans dire pourquoi. Donc ils n’ont pas menti. Je note la nuance. Eux aussi.' },
  'Regarde-les. Pas l’eau. Eux.': { ranulf: 'Ils attendent. Prenez le temps qu’il faut.', kestrel: 'Ne regardez pas l’eau. On regarde l’eau quand on veut partir.', isolde: 'Continuez. C’est vrai, et ils l’entendent. C’est pour ça que c’est long.' },
  'Il a balayé son ennemi tous les matins. Pendant dix ans. Pour qu’il reste propre.': { ranulf: 'Dix ans à garder les cendres d’en face. Il n’a laissé personne derrière. Même pas lui.', kestrel: 'Dix ans au même endroit, chez les autres. Je n’ai jamais tenu dix jours.', isolde: 'Dix ans sans mentir une seule fois, parce que personne ne lui a posé la question. C’est magnifique. C’est terrible.' },
  'Une légende, ça se répare. Un gué plein de morts, non.': { ranulf: 'Je peux porter une légende cassée. Pas ces rangs-là, un par un, en revenant.', kestrel: 'J’ai traversé des gués, après des batailles. On ne regarde pas où on met les pieds.', isolde: 'D’un côté, une chanson fausse. De l’autre, des morts exacts. Le calcul est court.' },
  'Les morts d’ici me demandent de baisser le son. C’est la première fois qu’ils ont honte.': { ranulf: 'Écoutez le camp. Plus personne ne chante, depuis ce soir. Ils sentent quelque chose.', kestrel: 'Même le vent contourne cet endroit. J’ai vu ça une fois. On avait plié bagage.', isolde: 'Tout le monde, ici, sait qu’il manque une phrase. Personne ne ment. Personne ne demande.' },
  'J’ai dit oui pour une nuit. Je savais pas ce que je disais. Je le savais quand même.': { ranulf: 'J’ai dit que je le porterais. Je n’ai pas dit combien de temps. Une parole se tient.', kestrel: 'J’avais dit une nuit. Une seule. …Si on me cherche, je serai ici.', isolde: 'J’ai accepté avant de lire la clause. Je l’ai lue. J’accepte encore.' },
  'Personne le veut ? Je le prends. J’ai l’habitude qu’on m’en veuille.': { ranulf: 'Si personne ne le prend, je le prends. Point.', kestrel: 'Je pars toujours avant qu’on m’en veuille. Pour une fois, je peux rester.', isolde: 'Donnez-le-moi. Je suis la seule ici qui ne pourra pas mentir en le portant.' },
  'Bientôt, j’aurai beaucoup de monde à qui parler, ici.': { ranulf: 'Je vais avoir beaucoup de noms à retenir.', kestrel: 'J’ai une carte où cette rivière n’a pas de nom. Demain, elle en aura un.', isolde: 'C’est légal. C’est propre. Je n’ai jamais rien vu d’aussi laid.' },
  'Moi j’ai eu un peu froid.': { ranulf: 'J’ai écrit la phrase. Pas le nom. …Si. Le nom aussi.', kestrel: 'J’ai marché. Et je suis revenue. C’est nouveau.', isolde: 'J’ai eu peur. Voilà. C’est dit, donc c’est vrai.' },
  ...LIGNES,
};
// ce que chaque remplaçant vote, question par question
export const VOTES = {
  oseille: { ranulf: 'reg', kestrel: 'reg', isolde: 'dem' }, forge: { ranulf: 'exa', kestrel: 'vis', isolde: 'exa' }, rues: { ranulf: 'eco', kestrel: 'fen', isolde: 'eco' }, prosper: { ranulf: 'sent', kestrel: 'cache', isolde: 'parle' }, fiole: { ranulf: 'lui', kestrel: 'boit', isolde: 'garde' }, fin: { kestrel: 'brise', isolde: 'laisse' }, tournoi: { ranulf: 'vorgar', kestrel: 'vite', isolde: 'gauche' },
  armure: { ranulf: 'coups', kestrel: 'fil', isolde: 'fil' }, noms: { ranulf: 'lire', kestrel: 'doigt', isolde: 'lire' }, main: { ranulf: 'mot', kestrel: 'mot', isolde: 'tient' }, veille: { ranulf: 'reste', kestrel: 'urne', isolde: 'franc' }, bruska: { ranulf: 'bras', kestrel: 'bras', isolde: 'vrai' }, tisk: { ranulf: 'joue', kestrel: 'autre', isolde: 'autre' }, eau: { ranulf: 'eau', kestrel: 'eau', isolde: 'perd' }, nom: { ranulf: 'porte', kestrel: 'meurt', isolde: 'revele' }, porteur: { ranulf: 'grimjaw', kestrel: 'grimjaw', isolde: 'moi' },
  ...CHOIX,
};

export function tablee(table) {
  const G = table.grimjaw, fill = s => s.replace(/\{G\}/g, NAMES[G]).replace(/\{e\}/g, FEM[G] ? 'e' : ''), nom = r => NAMES[table[r]], de = r => (/^[AEIOUH]/.test(nom(r)) ? 'd’' : 'de ') + nom(r), fem = r => !!FEM[table[r]], pris = r => table[r] !== r;
  return {
    nom, de, fem, pris, qui: r => table[r] || r,
    ligne(role, text) { if (!table[role]) return text; const L = LINES[text]; if (pris(role)) { if (!L?.[table[role]]) console.error('Réplique manquante', table[role], text); return fill(L?.[table[role]] || text); } const s = L?.si; return s && pris('grimjaw') ? fill(typeof s === 'string' ? s : s[G]) : text; },
    selon: (role, base, autres) => pris(role) ? autres[table[role]] : base, // une phrase du meneur qui dépend de qui tient ce siège
    votes(v, q) { const o = {}; for (const r in v) if (!pris(r)) o[r] = v[r]; for (const r of ROLES) if (pris(r) && !((q === 'fiole' || q === 'veille') && r === 'grimjaw')) { const x = typeof q === 'object' ? q[r]?.[table[r]] ?? q[r] : VOTES[q]?.[table[r]]; if (x) o[table[r]] = x; } return o; },
  };
}
