// Aventure I : « Le Village qui n'Oublie Rien ». Texte adapté d'Aethelgard_Role_Critique_MJ_et_Aventure1.md
import { pol } from './scenes.js';
import { director, HEROES, V3 } from './director.js';
import { lieu, AUBERGE, RUELLES, forge } from './libre.js';

export { HEROES };
export async function play(S, A, ui, opt = {}) {
  const D = director(S, A, ui, opt), { T, F, me, M, K, moi, act, ver, spd, wait, allLook, lookTable, g, fx, say, N, free, ask, roll, walk, indice, allie } = D;
  const libre = async sc => !!opt.libre && await lieu(opt.libre, sc, D, S, A, ui, me); // vrai : la scène s'est jouée en parlant, pas de cartes
  const [ix, iz] = pol(.27, 192), [fx1, fz1] = pol(.24, 128);

  // ---------------------------------------------------------------- ouverture
  const start = opt.act || 0;
  if (start < 1) {
    S.setMood('salon'); A.music('salon'); lookTable(); await wait(.6);
    await say('verrou', 'Asseyez-vous. Les dés vous connaissent déjà. Moi, il me faut juste vos noms.', { g: 'ouvre' });
    await say('grimjaw', 'Grimjaw. On tape quoi, et il est où ?', { to: 'verrou', m: -1 });
    await say('halgrim', 'Halgrim. Ta table a un pied plus court de deux millimètres. Je l’ai réparé pendant que tu parlais.', { to: 'verrou' });
    await say('elowen', 'Elowen. Ta table est contente. Elle me l’a dit.', { m: .5 });
    await say('sanchez', 'Sanchez. Déjà mort, donc volontaire pour tout.', { m: 1 });
    await say('verrou', `Et ${moi}, en face de moi. Bien. Ce soir, j’ai une histoire qui m’encombre. Aidez-moi à la poser.`, { g: 'penche' });
    await N('La plupart des tables ne savent raconter qu’une histoire à la fois. La mienne a toujours triché un peu.', { g: 'montre' });
    free(); A.music('silence'); await fx('eveil'); M.windows(i => i % 3 ? 0 : .55); M.snap(); M.lid.visible = true; S.setMood('crepuscule'); A.music('crepuscule'); await S.show(M, 3 * spd); S.fogOn = .4; g('fier'); await wait(.9);
  }
  if (start < 2) {
    if (S.dio !== M) { S.setMood('crepuscule'); A.music('crepuscule'); M.windows(i => i % 3 ? 0 : .55); await S.show(M, 1.5 * spd); }
    ui.title('Acte I', 'Le village trop accueillant'); await wait(2.6);
    await N('Voici Mireval. Le village a un problème que personne ne veut nommer. Les lettres qu’ils envoient demandent de l’aide sans dire contre quoi.', { g: 'ouvre' });
    await N('Le voyageur qui vous a remis la dernière n’a pas voulu la relire.'); await say(me, { ranulf: 'Personne n’appelle à l’aide sans dire pourquoi. Sauf si quelqu’un relit par-dessus l’épaule.', kestrel: 'J’ai déjà reçu une lettre comme ça. Il y avait bien un village au bout. C’est le reste qui manquait.', isolde: 'Tout est vrai, dans cette lettre. C’est ce qu’elle évite qui m’a fait venir.' }[me]); ui.hide(); S.focus({ p: V3(0, .06, .1), w: .5, fov: 31 }); S.place(0, .5, true); await wait(.8); await walk(0, .15); M.faceAll = [0, .15]; A.play('silence'); await wait(1.1);
    await N('Vous arrivez au crépuscule. Et le village entier vous attend sur la place, en silence, comme s’il savait exactement quand vous arriveriez.', { g: 'penche' });
    free(); await fx('cloche'); await wait(.5); await N('Parce qu’il le savait.', { keep: 1 });
    await say('oseille', `${T.nom('grimjaw')} ! ${T.nom('halgrim')} ! ${T.nom('elowen')} ! ${T.nom('sanchez')} ! Et ${moi}, bien sûr ! Vos chambres sont prêtes, la soupe aussi !`, { npc: M.V.oseille, name: 'Madame Oseille', v: 220 }); A.play('rire');
    await say('halgrim', 'On ne s’est pas présentés.', { m: -1 }); await say('grimjaw', 'Ben quoi ? On est connus.', { to: 'halgrim', m: 1 });
    M.faceAll = null; const done = {}; let n = 0;
    while (n < 3) {
      const sp = [{ v: 'inn', t: 'Auberge du Tonneau Percé', p: [ix, .17, iz - .1], done: done.inn }, { v: 'forge', t: 'La forge', p: [fx1 + .08, .17, fz1 - .06], done: done.forge }, { v: 'rues', t: 'Les ruelles', p: [-.38, .12, .05], done: done.rues }].filter(s => !s.done);
      if (n >= 2) sp.push({ v: 'nuit', t: 'Attendre la nuit', p: [0, .16, 0] }); free(); g('montre'); const w = await ui.explore(n ? 'Où allez-vous ensuite ?' : 'Mireval est à vous. Touchez un lieu sur la table.', sp); if (w === 'nuit') break; done[w] = 1; n++;
      if (w === 'inn') {
        await walk(ix, iz + .04, .045); S.focus({ p: V3(ix, .1, iz), w: .6, fov: 27 });
        await N('Le Tonneau Percé. Le tonneau en question est exposé au mur, avec la flèche encore dedans. Madame Oseille a posé cinq clés sur le comptoir. Chacun reconnaît la sienne.');
        await say('oseille', 'La vôtre donne au nord. Vous dormez mal quand la lune entre. Non ?', { npc: M.V.oseille, name: 'Madame Oseille', v: 220 }); A.play('rire');
        if (!await libre(AUBERGE)) {
          const c = await ask('Elle rit trop vite. Que faites-vous ?', [{ v: 'reg', icon: 'oeil', t: 'Lire le registre à l’envers', s: 'Pendant qu’elle verse la soupe.', test: 'Sagesse · 12' }, { v: 'dem', icon: 'parole', t: 'Demander qui a dormi ici avant vous', s: 'Bien en face, sans sourire.', test: 'Charisme · 12' }], { grimjaw: 'dem', halgrim: 'reg', elowen: 'dem', sanchez: 'reg' }, undefined, 'oseille');
          const r = await roll(c === 'reg' ? 'Sag' : 'Cha', 12, c === 'reg' ? 'Lire le registre' : 'Faire parler Madame Oseille');
          if (r.ok) { indice('registre', 'À l’auberge : quarante ans de registre, et pas un seul décès.'); await N(c === 'reg' ? 'Vos cinq noms y sont. L’encre est sèche depuis longtemps. Et dessous, sur quarante ans de pages, pas une seule ligne au chapitre des décès.' : 'Elle répond « des héros », et la louche s’arrête au-dessus du bol. « Des héros comme vous. Avec la même lettre. » Puis elle rit.', { g: 'penche' }); }
          else await N('Raté. Et pendant que ça rate, Madame Oseille vous rend votre bourse. « Vous alliez l’oublier demain matin, sur la table de nuit. » Il est encore ce soir.', { g: 'fier' });
        }
        await say('sanchez', 'Les morts me parlent, d’habitude. Ici, personne. Même pas un petit vieux. Ça me gratte.', { m: -1 });
      }
      if (w === 'forge') {
        await walk(fx1, fz1 + .02, .04); S.focus({ p: V3(fx1, .09, fz1), w: .6, fov: 27 }); A.play('enclume'); S.add.emit({ n: 26, p: [M.forge[0], .07, M.forge[1]], vel: [0, .35, 0], jit: [.25, .2, .25], col: [[2.4, 1.1, .2]], life: .7, size: .006, grav: 1.2, floor: .03 }); await wait(.3);
        await N('Le forgeron s’appelle Aubin. Il aligne sur l’enclume votre équipement réparé. Vous ne l’avez pas encore sorti de vos sacs.');
        await say('halgrim', 'Ce rivet. Cette inclinaison. Personne ne fait ça. Personne d’autre que moi.', { m: -1, down: 1 });
        if (!await libre(forge(T))) {
          const c = await ask(`${T.nom('halgrim')} a la mâchoire serrée. Et vous ?`, [{ v: 'exa', icon: 'marteau', t: `Examiner la réparation avec ${T.fem('halgrim') ? 'elle' : 'lui'}`, s: 'Le métal ment moins que les gens.', test: 'Intelligence · 12' }, { v: 'vis', icon: 'ombre', t: 'Fouiller l’arrière-boutique', s: 'Aubin vous tourne le dos. Longtemps.', test: 'Dextérité · 13' }], { grimjaw: 'vis', halgrim: 'exa', elowen: 'exa', sanchez: 'vis' }, undefined, 'forge');
          const r = await roll(c === 'exa' ? 'Int' : 'Dex', c === 'exa' ? 12 : 13, c === 'exa' ? 'Comprendre la réparation' : 'Se glisser derrière la forge');
          if (r.ok) { indice('forge', 'À la forge : Aubin répare de mémoire des choses qu’il n’a jamais vues. Son établi d’enfant a quarante ans.'); await N(c === 'exa' ? `Le geste est celui ${T.de('halgrim')}, ${T.pris('halgrim') ? 'à l’hésitation près' : 'au coup de lime près'}. Aubin ne l’a pas imité. Aubin s’en souvient.` : 'Derrière la forge, un établi d’enfant. Des outils à la taille d’une petite main. La poussière dessus a quarante ans, et personne ne l’a chassée.', { g: 'penche' }); }
          else { A.play('enclume'); await N('Non. Mais le bruit que ça fait, lui, réussit très bien. Aubin se retourne et vous tend une lame. « Celle que vous casserez jeudi. »', { g: 'fier' }); }
        }
        await say('grimjaw', 'Il est serviable, lui. On peut le garder ?', { to: 'halgrim', m: 1 });
      }
      if (w === 'rues') {
        await walk(-.36, .06, .045); S.focus({ p: V3(-.36, .08, .04), w: .6, fov: 28 });
        await N('Des rues propres. Un cerceau contre un mur, une niche vide, un perchoir. Aucun enfant ne court après le cerceau. Rien n’aboie. Rien ne vole.');
        await say('elowen', 'Les plantes disent qu’il y avait des chèvres. Elles disent « avant ». Elles ne veulent pas dire avant quoi.', { m: -.6, down: 1 });
        if (!await libre(RUELLES)) {
          const c = await ask('Une fenêtre est entrouverte.', [{ v: 'fen', icon: 'ombre', t: 'Se hisser jusqu’à la fenêtre', s: 'Un coup d’œil, pas plus.', test: 'Dextérité · 12' }, { v: 'eco', icon: 'oeil', t: 'Ne plus bouger, écouter', s: 'Tout village fait du bruit en dormant.', test: 'Sagesse · 12' }], { grimjaw: 'fen', halgrim: 'eco', elowen: 'eco', sanchez: 'fen' }, undefined, 'rues');
          const r = await roll(c === 'fen' ? 'Dex' : 'Sag', 12, c === 'fen' ? 'Atteindre la fenêtre' : 'Écouter Mireval');
          if (r.ok) { indice('ruelles', 'Dans les ruelles : personne ne dort. Et sous les pavés, un tintement de verre.'); await N(c === 'fen' ? 'Quatre personnes debout dans le noir, face au mur. Elles ne dorment pas. Elles attendent qu’il fasse jour.' : 'Aucun ronflement. Aucune toux. Seulement, sous les pavés, un tintement de verre. Régulier. Comme on range.', { g: 'penche' }); if (c === 'eco') A.play('fiole'); }
          else await N('Une tuile glisse. Et quelqu’un referme la fenêtre de l’intérieur, très doucement, comme on borde un enfant.', { g: 'fier' });
        }
      }
    }
    // nuit
    await N('Et la nuit tombe sur Mireval.', { g: 'leve' }); ui.hide(); S.focus(null); S.setMood('nuit'); A.music('nuit'); A.play('vent'); S.fogOn = 1; await walk(0, .15); for (let i = 0; i < 46; i++) { const k = i; M.windows(j => j <= k ? 1 : 0, true); if (i % 4 === 0) A.play('vitre'); await wait(.05); } M.windows(1, true); g('fier'); await wait(.7);
    await N('Les fenêtres s’allument une à une. Toutes. Et derrière chacune, une silhouette. Debout. Immobile.', { keep: 1 });
    M.V.prosper.userData.to = [-.075, .16]; M.V.prosper.userData.sp = .2; await wait(1);
    await say('prosper', 'Partez. Partez avant qu’ils ne vous apprennent aussi. Je m’appelle Prosper, j’ai peur des chevaux, je le dis tant que c’est encore à moi !', { npc: M.V.prosper, name: 'Prosper, le garde', v: 140 });
    const p = await ask('Prosper tremble. Le temps presse. La table vote, vous tranchez.', [{ v: 'parle', icon: 'parole', t: 'Le laisser parler', s: 'Chaque mot compte. Vite.', test: 'Charisme · 11' }, { v: 'cache', icon: 'porte', t: 'L’éloigner des fenêtres', s: 'On écoute mieux à l’abri.', test: 'Dextérité · 12' }, { v: 'sent', icon: 'main', t: 'Lui tenir la main', s: 'Et sentir ce qui le quitte.', test: 'Sagesse · 11' }], { grimjaw: 'parle', halgrim: 'cache', elowen: 'sent', sanchez: 'parle' }, undefined, 'prosper');
    const r = await roll({ parle: 'Cha', cache: 'Dex', sent: 'Sag' }[p], p === 'cache' ? 12 : 11, { parle: 'Arracher un mot de plus', cache: 'L’emmener à l’abri', sent: 'Retenir Prosper' }[p]); F.prosper = r.ok; if (r.ok) indice('puits', 'Prosper : le puits est scellé de l’intérieur.');
    await say('prosper', r.ok ? 'Le puits ! Il est scellé de l’INTÉRIEUR ! Il range nos souvenirs, il les…' : 'Il prend ce qui dérange et il le…', { npc: M.V.prosper, name: 'Prosper, le garde', v: 140 });
    ui.hide(); S.focus(null); await fx('noir'); A.music('silence'); await wait(1.1); A.play('coeur'); await wait(.9); S.setMood('nuit'); M.windows(1, true); M.faceAll = [0, .15]; await wait(.7);
    await say('prosper', 'Bonsoir ! Belle soirée, n’est-ce pas ? Je ne crois pas qu’on se soit parlé.', { npc: M.V.prosper, name: 'Prosper, le garde', v: 140 });
    await say(me, { ranulf: 'Prosper. Il a peur des chevaux. Voilà, c’est noté. Au moins quelque part.', kestrel: 'Il ne m’a pas reconnue. J’ai l’habitude. Pas en onze secondes.', isolde: 'Il ne ment pas. Il ne sait plus. C’est bien pire.' }[me]); await N('Son visage est lisse. Il sourit. Le village n’oublie rien, parce que les villageois, eux, n’ont plus le droit d’oublier. Quelque chose collecte leurs souvenirs, et efface ce qui dérange.', { g: 'penche' });
    if (!r.ok) { A.play('murmures'); await N('Mais ses yeux, eux, sont restés sur le puits.', { keep: 1 }); }
    opt.save?.(2, F);
  }
  // ---------------------------------------------------------------- acte II
  if (start < 3) {
    if (S.dio !== M) { S.setMood('nuit'); A.music('nuit'); M.windows(1, true); await S.show(M, 1.5 * spd); S.place(0, .15, true); }
    ui.title('Acte II', 'La chose sous la place'); M.faceAll = null; await walk(0, .11, .05); S.focus({ p: V3(0, .07, .02), w: .6, fov: 26 }); A.play('murmures'); M.beamT = .1; A.music('nuit'); await wait(1);
    await N('Un puits. Un couvercle de chêne, deux barres de fer. Les verrous sont dessous.', { g: 'montre' });
    await say('grimjaw', 'Je compte jusqu’à trois. Deux. Voilà.', { m: -1 });
    const c = await ask('Comment ouvrir un puits fermé de l’intérieur ?', [{ v: 'for', icon: 'hache', t: `Arracher le couvercle avec ${T.nom('grimjaw')}`, s: T.selon('grimjaw', 'Subtil comme un orc pressé.', { ranulf: 'Une corde, un nœud, deux dos.', kestrel: 'Elle a déjà ouvert pire. En plein vent.', isolde: 'Elle ne tire pas. Elle fait levier.' }), test: 'Force · 12, aidé' }, { v: 'hal', icon: 'marteau', t: `Trouver la malfaçon avec ${T.nom('halgrim')}`, s: 'Tout ouvrage a un défaut.', test: 'Intelligence · 12' }, { v: 'elo', icon: 'feuille', t: T.selon('elowen', 'Demander aux racines avec Elowen', { ranulf: 'Écouter la pierre avec Ranulf', kestrel: 'Suivre le courant d’air avec Kestrel', isolde: 'Défaire le sceau avec Isolde' }), s: T.selon('elowen', 'Elles sont déjà en bas, elles.', { ranulf: 'Il sait attendre qu’on lui réponde.', kestrel: 'L’air, lui, sait par où sortir.', isolde: 'Un verrou est une promesse. Ça se rompt.' }), test: 'Sagesse · 12' }], { grimjaw: 'for', halgrim: 'hal', elowen: 'elo', sanchez: 'for' }, undefined, { grimjaw: 'for', halgrim: 'hal', elowen: 'elo', sanchez: { ranulf: 'elo', kestrel: 'for', isolde: 'hal' } });
    const r = await roll({ for: 'For', hal: 'Int', elo: 'Sag' }[c], 12, 'Ouvrir le puits', { ...(c === 'for' ? { adv: `${T.nom('grimjaw')} tire aussi` } : {}), ...(F.prosper ? { bonus: 2, why: 'Prosper vous a prévenus' } : {}) }); ui.hide(); S.focus({ p: V3(0, .07, .02), w: .6, fov: 26 }); A.play('pierre'); S.shake = 1.2; await S.tween(1.4 * spd, u => { M.lid.position.set(u * .09, u * .012, 0); M.lid.rotation.z = -u * .5; }); M.beamT = .5; S.stagePulse = 2; S.add.emit({ n: 50, p: [0, .06, 0], vel: [0, .45, 0], jit: [.08, .25, .08], col: [[.3, 1.6, 1.4]], life: 1.6, size: .006 });
    await N(r.ok ? { for: 'Le couvercle cède avec une politesse inattendue. Comme si quelqu’un, dessous, avait poussé aussi.', hal: `Un seul clou de travers sur deux cents. ${T.selon('halgrim', 'Halgrim soupire. « Un apprenti. »', { ranulf: 'Ranulf pose le doigt dessus, et ne dit rien.', kestrel: 'Kestrel l’avait senti du pied, en passant.', isolde: 'Isolde le désigne du menton. « Là. »' })} Le couvercle glisse sans un bruit.`, elo: T.selon('elowen', 'Les racines tirent ensemble, une fois. Elles attendaient qu’on le leur demande.', { ranulf: 'Ranulf attend. Vous aussi. Au bout d’un moment, la pierre montre où pousser.', kestrel: 'L’air passe par un seul joint. Kestrel y glisse une lame, et tout le reste suit.', isolde: 'Isolde dit un mot à l’envers. Dessous, quelque chose cesse de tenir parole.' }) }[c] : 'Le couvercle bascule, tombe, et sonne jusqu’au fond. Longtemps. En bas, une voix courtoise répond : « C’est ouvert. »', { g: r.ok ? 'fier' : 'penche' });
    if (T.pris('grimjaw')) await say('grimjaw', 'J’aurais été plus vite.', { m: -.4 }); else { if (c !== 'for') { await say('grimjaw', 'J’aurais été plus vite.', { m: -1 }); await say('halgrim', 'Tu boudes.', { to: 'grimjaw' }); } await say('grimjaw', 'Quatre minutes. Après, je descends.', { to: 'halgrim', m: -1 }); }
    free(); await fx('claque'); S.fogOn = 0; A.play('eveil'); await S.hide(1.2 * spd); M.lid.position.set(0, 0, 0); M.lid.rotation.z = 0; M.beamT = 0; S.setMood('crypte'); A.music('crypte'); K.restore(); K.powerT = 1; await S.show(K, 3.2 * spd); S.place(-.26, .3, true, .045); g('fier'); await wait(.8);
    await N('Une crypte d’archives. Des milliers d’étagères, des milliers de fioles. Chacune porte un nom et une date. Dans chacune, un souvenir tourne lentement sur lui-même.', { g: 'ouvre' });
    await walk(0, .1, .055); const arch = t => say('archiviste', t, { npc: K.arch, name: 'L’Archiviste', v: 118 });
    await arch('Ah, des collègues. Pardonnez le désordre, je classe deux mille entrées par nuit. Attention à la troisième marche, elle se souvient d’un accident.');
    await say('sanchez', 'Il est poli. Je déteste quand ils sont polis.', { m: -1 });
    await arch('Mireval mourait. La peste, la famine, un hiver de trop. Je leur ai proposé un marché. Je garde leurs souvenirs, tous, parfaitement, pour toujours. En échange, le village ne peut plus mourir.');
    await arch('Personne n’y vieillit. Personne n’y meurt. Depuis quarante ans.'); await say(me, { ranulf: 'Et combien vous ont dit non, depuis ?', kestrel: 'Un marché dont on ne peut plus partir, ça porte un autre nom, dehors.', isolde: 'Vous n’avez pas menti une seule fois. Vous leur avez laissé le soin de ne pas demander.' }[me]); await arch('Excellente question. Je ne l’avais pas encore.');
    let seen = 0, own = false; const did = {};
    while (!did.noms) {
      const P = i => { const v = K.names[i].userData.base; return [v.x, v.y + .05, v.z]; }; const sp = [{ v: 'noms', t: 'Le présentoir aux cinq fioles', p: P(1) }]; if (!did.ray) sp.push({ v: 'ray', t: 'Les rayonnages', p: [-.36, .22, -.2] }); if (!did.arch) sp.push({ v: 'arch', t: 'L’Archiviste', p: [.03, .36, -.18] }); if (!F.noDie) sp.push({ v: 'moi', t: 'Une fiole encore vide', p: [P(4)[0], P(4)[1] - .03, P(4)[2]], secret: 1 });
      free(); g('montre'); const w = await ui.explore('La crypte ne se défend pas. Touchez ce que vous voulez examiner.', sp); did[w] = 1;
      if (w === 'ray') { await walk(-.25, -.08, .045); A.play('fiole'); S.focus({ p: V3(-.33, .14, -.22), w: .6, fov: 26 }); await N('Une fiole de cuivre. Dedans, un garçon court derrière un cerceau. L’étiquette dit : « Aubin, dernier été ». Aubin est forgeron. Il a l’air d’avoir trente ans. Il a l’air d’avoir trente ans depuis longtemps.', { g: 'penche' }); await say('elowen', 'Il n’y a pas d’enfants là-haut parce qu’ils ont fini de grandir avant le marché. Et que rien ne naît, là où rien ne meurt.', { m: -.6 }); A.play('murmures'); }
      if (w === 'arch') { await walk(0, .0, .06); await arch('Vous voulez savoir si je suis un monstre. C’est une bonne question. Je l’ai classée à « M », trois fois. La réponse change.'); await say('halgrim', 'Les étagères sont d’équerre. Au cheveu près. C’est du travail bien fait, et ça m’embête.', { m: -1 }); F.pers = 2; }
      if (w === 'moi') { // l'imprévu : le joueur touche ce que Verrou n'avait pas montré
        F.noDie = true; await walk(.2, .12, .045); K.nameGlow = 4; A.music('silence'); A.play('silence'); g('repos'); S.focus({ p: S.headOf('verrou'), w: .75, fov: 25 }); ver.lookAt(V3(-.3, .05, -.86)); await wait(1.8); await say('verrou', '…je n’ai pas de dé pour ça.', { g: 'repos', fov: 24, w: .75 });
        await ui.say('', 'La table', 'Plus personne ne bouge. Verrou regarde sa mallette. Il ne joue pas la comédie.', 120);
        await say('verrou', 'Cette fiole est vide parce que vous ne l’avez pas encore remplie. Personne n’a jamais essayé de la prendre avant. Attendez. Je vous en invente un.', { g: 'de', fov: 28 });
        ui.hide(); A.play('fiole'); S.add.emit({ n: 70, p: [0, .5, -.8], spread: [.2, .2, .1], vel: [0, -.1, .15], jit: [.2, .2, .2], col: [[2, .4, 1.1], [1.6, .4, 2]], life: 1.4, size: .007, swirl: .6 }); await wait(.9); const r = await roll('Dex', 10, 'Voler une décision pas encore prise', { die: 'Voilà. Il est tout neuf. Il n’a encore rien vu, il a hâte. Lancez.', raw: 1, skin: 'neant', adv: 'le dé est de votre côté', noDrop: 1 }); own = F.own = r.ok; A.music('crypte');
        await N(r.ok ? 'La fiole est dans votre poche. L’Archiviste se retourne, compte ses étagères, recompte. Pour la première fois en quarante ans, il lui manque quelque chose.' : 'La fiole vous glisse des doigts et reprend sa place toute seule. Mais l’Archiviste vous a vu essayer. Il a l’air ému. « Personne n’essaie jamais. »', { g: 'fier' }); if (!r.ok) F.pers = (F.pers || 0) + 2; K.nameGlow = -1;
      }
      seen++;
    }
    await walk(.19, .13, .045); S.focus({ p: V3(.3, .1, .1), w: .65, fov: 25 }); A.play('coeur'); await wait(.5);
    await N('Cinq fioles à l’écart. Cinq noms. Les vôtres. Datées d’hier.', { g: 'penche' }); await fx('tonnerre'); K.nameGlow = 0; S.setMood('choix'); A.music('choix'); await wait(.5);
    await arch('Je suis confus. C’est gênant. Le village savait que vous viendriez parce que l’un de vous est déjà venu à Mireval. Et qu’il a demandé à oublier.');
    act('grimjaw').leanT = .12; await N(`Une des cinq fioles est pleine. Elle brûle d’une lumière orange. Sur l’étiquette, ${T.selon('grimjaw', 'une grosse écriture d’enfant appliqué : GRIMJAW.', { ranulf: 'une écriture serrée, sans une rature : RANULF.', kestrel: 'une écriture penchée, tracée debout, en partant : KESTREL.', isolde: 'une écriture parfaite, qui n’a tremblé qu’une fois : ISOLDE.' })}`, { g: 'montre' });
    await say('grimjaw', '…C’est mon écriture.', { m: 1, down: 1, w: .8, fov: 26 });
    const c2 = await ask(`La fiole est dans votre main. ${T.selon('grimjaw', 'Grimjaw ne dit rien. C’est la première fois.', { ranulf: 'Ranulf ne dit rien. Ce n’est pas son silence habituel.', kestrel: 'Kestrel ne bouge plus. C’est la première fois.', isolde: 'Isolde n’a aucun coup d’avance. C’est la première fois.' })}`, [{ v: 'boit', icon: 'fiole', t: 'La lui tendre', s: `C’est à ${T.fem('grimjaw') ? 'elle' : 'lui'}. Même si ça fait mal.` }, { v: 'garde', icon: 'cadenas', t: 'La garder fermée', s: `${T.fem('grimjaw') ? 'Elle' : 'Il'} avait ses raisons.` }, { v: 'lui', icon: 'coeur', t: `Lui demander ce qu’${T.fem('grimjaw') ? 'elle' : 'il'} veut`, s: 'Personne ne le lui demande jamais.' }], { halgrim: 'boit', elowen: 'lui', sanchez: 'garde' }, undefined, 'fiole');
    if (c2 === 'lui') { await say('grimjaw', 'Personne me… Attends. Je réfléchis. Me presse pas.', { m: 1, w: .75 }); await say('sanchez', 'Grimjaw. Qui réfléchit. Quelqu’un note l’heure.', { to: 'grimjaw' }); F.pers = (F.pers || 0) + 2; }
    if (c2 !== 'garde') { const gj = act('grimjaw'); gj.hand(0, [.05, .4, .3], [0, 0, 1], [-.2, .8, .3], true); A.play('fiole'); S.waves.ring([.3, .1, .1], '#ff9a3a', .8, 1.4); S.add.emit({ n: 90, p: [.3, .12, .1], vel: [-.55, .45, -.2], jit: [.15, .2, .15], col: [[2.4, .9, .2], [2, 1.4, .4]], life: 1.6, size: .008 }); K.names[0].visible = false; await wait(1.2); gj.rest(); F.memo = 1; await say('grimjaw', 'J’étais là. Il y a six hivers. J’ai tout vu. Fallait choisir. Alors j’ai couru. Moi. J’ai couru.', { m: 1, w: .8, fov: 25, down: 1 }); await say('elowen', 'Et tu es revenu.', { to: 'grimjaw', m: .8 }); }
    else { K.nameGlow = -1; await say('grimjaw', 'Range ça. …Merci.', { m: .5, w: .75 }); }
    act('grimjaw').leanT = 0; K.nameGlow = -1; opt.save?.(3, F);
  }
  // ---------------------------------------------------------------- acte III
  if (S.dio !== K) { S.setMood('choix'); A.music('choix'); K.restore(); await S.show(K, 1.5 * spd); S.place(.1, .12, true); }
  const arch = t => say('archiviste', t, { npc: K.arch, name: 'L’Archiviste', v: 118 });
  S.setMood('choix'); A.music('choix'); ui.title('Acte III', 'Le choix'); await walk(0, .06, .06); await wait(1.4);
  await arch('Quarante ans sans un seul mort. Pas un. Dites-moi honnêtement, avec vos cimetières et vos guerres : qu’est-ce que vous protégez de mieux, dehors ?');
  await say('grimjaw', F.memo ? 'Cette fois, je cours pas. On casse.' : 'On casse. Je sais pas pourquoi, mais mes mains le savent.', { m: -1 });
  await say('halgrim', 'Je ne détruis pas un ouvrage sans l’avoir compris. Et celui-là, je crois que je le comprends.', { m: -.5 });
  await say('elowen', 'Écoutez-le encore. Il n’a pas demandé si on l’aimait. Il a demandé ce qu’on protège.', { m: .4 });
  await say('sanchez', 'Moi je suis mort et je vous dis : c’est pas si terrible. Ce qui est terrible, c’est le silence. Écoutez-les, là-haut.', { m: 0 });
  if (F.clues >= 2) { await say(me, { ranulf: 'Un registre sans morts. Un établi d’enfant. Un garde qui a peur des chevaux et qui ne le sait plus. J’ai tout noté. C’est ça, le prix.', kestrel: 'J’ai fait le tour de votre village. Personne n’y est malheureux. Personne n’y est, non plus.', isolde: 'J’ai compté ce que vous leur avez pris. C’est parfaitement rangé. Et c’est à eux.' }[me]); await arch('Vous avez regardé. La plupart ne regardent pas.'); }
  let end = await ask('Pas de bonne réponse. Verrou vous regarde. L’Archiviste attend, les mains croisées.', [{ v: 'brise', icon: 'brise', t: 'Briser les archives', s: 'Leur rendre l’oubli, et la mort avec.' }, { v: 'laisse', icon: 'cadenas', t: 'Laisser les archives', s: 'Quarante ans sans un seul mort. Pas un.' }], { grimjaw: 'brise', halgrim: 'laisse', sanchez: 'brise' }, pick => {
    const box = document.querySelector('#spots'); box.innerHTML = ''; const b = document.createElement('button'); b.className = 'spot secret'; b.dataset.v = 'nego'; b.setAttribute('aria-label', 'Parler encore à l’Archiviste'); b.innerHTML = '<i></i><span>Lui parler encore ?</span>'; b.onclick = e => { e.stopPropagation(); pick('nego'); }; box.append(b); ui.track = () => { const [x, y] = S.project([0, .24, -.18]); b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }; ui.nudge = setTimeout(() => { ui.dlg.hidden = false; ui.who.textContent = 'Verrou'; ui.face.src = S.faces.verrou; ui.face.hidden = false; ui.txt.textContent = 'Le dé traîne dans ma paume. Celui-là préfère les questions posées à voix haute aux silences qui s’éternisent.'; document.querySelector('#more').hidden = true; b.classList.add('hot'); ui.dlg.classList.add('side'); }, 14000); }, F.memo && T.qui('grimjaw') === 'isolde' ? { ...Object.fromEntries(['halgrim', 'elowen', 'sanchez'].map(r => [r, T.qui(r) === 'kestrel' ? 'brise' : null])) } : 'fin');
  clearTimeout(ui.nudge); ui.dlg.classList.remove('side'); ui.hide(); ui.track = null; document.querySelector('#spots').innerHTML = '';
  if (end === 'nego') {
    await say('verrou', 'Ah. Celui-là, je ne l’annonce jamais. Je le laisse juste ouvert.', { g: 'fier' }); await say(me, 'Et si le choix n’était ni à vous, ni à nous ? Rendez-leur leurs fioles. Une par une. Que chacun décide.', {});
    await arch('Fiole par fiole. Des milliers de décisions. Vous n’imaginez pas le classement.');
    const r = await roll('Cha', 15, 'Convaincre l’Archiviste', { bonus: (F.pers || 0) + (F.own ? 2 : 0) + F.clues, why: F.clues ? 'vos indices' : 'ce qu’il a vu de vous', die: F.own ? 'Celui-ci sent la fiole dans votre poche. Lui aussi, il l’a sentie.' : undefined });
    if (r.ok) await arch('Soit. Je suis bibliothécaire, pas geôlier. J’avais fini par confondre les deux. Aidez-moi à les porter.'); else { F.price = 1; await N('Ça rate. Et voilà ce que ça déclenche : il accepte quand même. À un prix.', { g: 'penche' }); await arch('Je leur rendrai le choix. En échange, laissez-moi la vôtre. Votre décision de ce soir. Elle ira là, à la bonne place.'); }
  }
  opt.ending?.(end, F); ui.hide(); S.focus(null);
  const mire = async (mood, win) => { await S.hide(1.4 * spd); M.windows(win); M.snap(); M.faceAll = null; M.frozen = false; S.setMood(mood); await S.show(M, 2.6 * spd); S.place(0, .16, true); };
  if (end === 'brise') {
    const gj = act('grimjaw'); gj.hand(0, [.2, .62, .15], [0, 0, 1], [0, 1, .3], true); gj.hand(1, [-.2, .62, .15], [0, 0, 1], [0, 1, .3], true); gj.leanT = -.12; await wait(.7); gj.hand(0, [.1, .1, .5], [0, 1, 0], [0, 0, 1], true); gj.hand(1, [-.1, .1, .5], [0, 1, 0], [0, 0, 1], true); gj.leanT = .25; g('leve'); await wait(.2); S.setMood('brise'); A.play('eclats'); S.shake = 2; S.flash(1.4, [1, .55, .3]);
    for (let i = 0; i < 9; i++) { const l = K.shatter(.24 + i * .06).slice(0, 90); for (const p of l) S.add.emit({ n: 2, p: p.toArray(), vel: [-p.x * .5, .25, -p.z * .3 + .1], jit: [.3, .3, .3], col: [[.4, 1.9, 1.6], [2, 1.2, .4], [1.3, .5, 2]], life: 1.7, size: .007, grav: .8, floor: .03 }); if (i % 3 === 1) { A.play('eclats'); S.shake = 1.2; S.waves.ring([0, .05, 0], '#ff8a4a', 1.05, 1); } await wait(.3); } K.powerT = .1; gj.rest(); gj.leanT = 0;
    await N('Quarante ans de souvenirs tombent en même temps. Ça ne fait pas le bruit du verre. Ça fait le bruit d’un village entier qui inspire.', { g: 'repos' }); await arch('Tout était en ordre.'); ui.hide(); await mire('aube', 0); A.music('aube'); A.play('oiseaux'); M.cat.visible = true; await wait(.6);
    await N('Le jour se lève sur Mireval, et pour la première fois, quelqu’un dort encore. Un chat traverse la place comme s’il n’était jamais parti.', { g: 'ouvre' }); await say('prosper', 'J’ai peur des chevaux. J’ai PEUR des chevaux ! Merci. Merci.', { npc: M.V.prosper, name: 'Prosper, le garde', v: 140 }); await N('Dans le mois, les plus vieux commenceront à mourir, avec quarante ans de retard et l’air reposé. Madame Oseille ne vous pardonnera jamais. Elle a fermé l’auberge. La flèche est toujours dans le tonneau.', { g: 'penche' }); await say('sanchez', 'Je les entends, maintenant. Ils disent… attends. Ils demandent si c’est toujours l’hiver.', { m: .6 });
  } else if (end === 'laisse') {
    await arch('Vous êtes honnêtes. C’est rare, je le note. Il reste une place, si vous voulez. Pour toujours.'); await say('grimjaw', 'Non. …Non.', { m: -1 }); ui.hide(); await mire('crepuscule', 1); A.music('crepuscule'); M.faceAll = [0, .4]; await wait(.6);
    await N('Mireval continue. Immortel et lisse. Sur la place, tout le village vous salue de la main, exactement en même temps.', { g: 'ouvre' }); await say('oseille', 'Revenez quand vous voulez ! Vos chambres seront prêtes ! Elles le sont déjà !', { npc: M.V.oseille, name: 'Madame Oseille', v: 220 }); A.play('rire'); await say('halgrim', 'Pas un défaut. Dans tout le village. Pas un seul. J’ai envie de vomir.', { m: -1 });
  } else {
    S.setMood('crypte'); A.play('fiole'); for (let i = 0; i < 5; i++) { const l = K.shatter(.1).slice(0, 50); for (const p of l) S.add.emit({ n: 2, p: p.toArray(), vel: [0, .3, 0], jit: [.05, .15, .05], col: [[.4, 1.9, 1.6], [2, 1.4, .5]], life: 2.2, size: .007, swirl: .9 }); A.play('fiole'); await wait(.45); }
    await N('Les fioles montent par le puits, une par une, dans les bras de ceux qui les réclament. Et de ceux qui n’en veulent pas. Il faut onze jours.', { g: 'leve' }); ui.hide(); await mire('aube', i => i % 2 ? 1 : 0); A.music('aube'); A.play('oiseaux'); M.cat.visible = true; await wait(.5);
    await N('Mireval se divise en deux pour de bon. Une moitié des fenêtres s’éteint. L’autre reste allumée. Prosper a bu la sienne. Madame Oseille a rangé la sienne derrière le tonneau, sans l’ouvrir.', { g: 'ouvre' }); await say('elowen', 'C’est la fin la plus longue. Et la seule où ils se disputent. Écoute comme c’est vivant.', { m: 1 });
  }
  // retournement 3
  await N('Vous partez.', { g: 'montre' }); ui.hide(); S.focus({ p: V3(.04, .06, .3), w: .5, fov: 30 }); await walk(0, .4, .05); const vy = M.V.voyageur; vy.visible = true; vy.position.x = -.13; vy.position.z = .53; vy.userData.to = [-.09, .4]; vy.userData.sp = .07; await wait(1.9);
  await say('voyageur', 'Pardon, c’est bien ici, Mireval ? Le village qui a besoin d’aide ? J’ai reçu une lettre.', { npc: vy, name: 'Un voyageur', v: 155 }); await N('La même lettre que la vôtre. Au mot près.', { g: 'penche' });
  await say('halgrim', 'Ce n’est pas le village qui écrit.', { m: -1 }); A.music('silence'); await fx('tonnerre'); free(); await S.hide(1 * spd); K.restore(); K.powerT = end === 'brise' ? .25 : .7; if (end === 'brise') K.shatter(.8); K.nameGlow = 4; K.names.forEach((n, i) => n.visible = i === 4); S.setMood('crypte'); await S.show(K, 2 * spd); S.focus({ p: K.names[4].userData.base.clone(), w: .85, fov: 20 }); A.play('coeur'); A.music('crypte'); await wait(1.6);
  await N('Les lettres n’ont jamais cessé de partir. C’est l’Archiviste qui les écrit. Il collectionne aussi, une par une, les décisions des héros qui passent.', { g: 'penche' });
  await say('ruu', F.own ? `Sur l’étagère, il y a une place vide, et une étiquette toute neuve : « ${moi}, aujourd’hui ». La fiole est dans votre poche. Elle vient de se remplir.` : `Sur l’étagère, une fiole tourne déjà lentement. L’étiquette est encore humide : « ${moi}, aujourd’hui ».`, { npc: { position: K.names[4].userData.base }, name: 'Verrou', face: 'verrou', v: 92 });
  ui.hide(); S.focus(null); await S.hide(1.8 * spd); S.setMood('salon'); A.music('salon'); K.names.forEach(n => n.visible = true); K.nameGlow = -1; M.cat.visible = false; vy.visible = false; g('de'); await wait(.8);
  await say('verrou', 'Voilà. L’histoire est à vous, maintenant. Moi, je n’en garde que le dé.', { g: 'fier' }); await say('sanchez', 'Bon. On relance ?', { m: 1 }); ui.hide(); S.focus(null); return { end, F };
}
