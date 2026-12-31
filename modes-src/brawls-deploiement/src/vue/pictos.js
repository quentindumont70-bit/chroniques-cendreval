// Pictogrammes des capacités, dessinés à la main en 24 x 24. Une forme par verbe, lisible au pouce sans lire le nom.
const T = {
  corde: 'M4 20L14 10M14 10a4 4 0 1 1 5-5M4 20l4-1-3-3z', cible: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10', lien: 'M9 15l6-6M7 12l-2 2a3.5 3.5 0 0 0 5 5l2-2M12 7l2-2a3.5 3.5 0 0 1 5 5l-2 2',
  coup: 'M5 19L16 8M13 4l7 7-3 3-7-7zM4 16l4 4', cri: 'M4 10v4l4 1 6 4V5L8 9zM17 9c1.5 2 1.5 4 0 6M20 6c3 4 3 8 0 12', douze: 'M12 2l2 6 6-1-4 5 4 5-6-1-2 6-2-6-6 1 4-5-4-5 6 1z',
  soin: 'M12 5v14M5 12h14', onde: 'M2 12c2-6 4-6 6 0s4 6 6 0 4-6 8 0', silence: 'M4 10v4l4 1 6 4V5L8 9zM17 9l5 6M22 9l-5 6',
  ecu: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', ecuor: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6', renfort: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v8M8 12h8',
  bombe: 'M10 8a6 6 0 1 0 0 12a6 6 0 0 0 0-12M14 9l3-3M17 6l3 1M17 6l0-3', piege: 'M3 17h18M5 17l2-6 2 6M10 17l2-8 2 8M15 17l2-6 2 6', de: 'M5 5h14v14H5zM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1',
  racine: 'M12 3v8M12 11l-7 9M12 11l7 9M12 11v10M9 7L6 5M15 7l3-2', foret: 'M12 21v-6M12 15c-5 0-7-3-7-6 3-1 6 0 7 3 1-4 3-7 7-8 1 6-2 11-7 11',
  trait: 'M4 20L20 4M20 4l-7 1M20 4l-1 7M4 20l1-5M4 20l5-1', elan: 'M4 7h9M2 12h12M4 17h9M14 5l7 7-7 7', horizon: 'M2 18h20M5 14l4-6 4 6 3-4 4 4M12 3v2',
  mire: 'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16M12 9v6M9 12h6M20 4l-3 3', sceau: 'M12 3l7 9-7 9-7-9zM12 8v8', compte: 'M5 4v16M9 4v16M13 4v16M17 4v16M3 15L20 8',
  seisme: 'M12 3v9M8 8l4 4 4-4M3 16l4-1 3 4 4-5 3 3 4-1', tambour: 'M5 8c0-3 14-3 14 0v8c0 3-14 3-14 0zM5 8c0 3 14 3 14 0M8 11l3 6M16 11l-3 6', crescendo: 'M4 17v3M8 14v6M12 11v9M16 8v12M20 4v16',
  bol: 'M3 11h18c0 6-4 9-9 9s-9-3-9-9M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4', sommeil: 'M4 6h7l-7 8h7M14 11h6l-6 7h6', roches: 'M3 19l4-7 4 7zM10 19l5-11 6 11zM8 6l3-2 1 3z', saut: 'M4 20c2-12 12-16 15-6M19 14l-4-2M19 14l2-4M3 20h5',
  neige: 'M12 2v20M3.5 7l17 10M20.500 7l-17 10M9 4l3 3 3-3M9 20l3-3 3 3', chope: 'M5 8h10v12H5zM15 11h4v6h-4M5 8c0-4 10-4 10 0', boire: 'M7 3h10l-2 8a3 3 0 0 1-6 0zM12 14v6M8 21h8', poing: 'M6 10h12v5c0 4-3 6-6 6s-6-2-6-6zM9 10V6M12 10V5M15 10V6',
  esquive: 'M5 17c0-7 6-11 12-8M17 9l-5-1M17 9l-2 5M4 21h9', tenir: 'M12 3v18M6 5h12M8 21h8', carte: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', tour: 'M20 12a8 8 0 1 1-3-6M20 3v5h-5', troupe: 'M9 11a3.500 3.500 0 1 0 0-7a3.500 3.500 0 0 0 0 7M3 20c0-8 12-8 12 0M16 11a3 3 0 1 0 0-6M17 14c3 0 4 3 4 6', fiole: 'M9 3h6M10 3v6l-5 9c-1 2 0 3 2 3h10c2 0 3-1 2-3l-5-9V3M7 15h10', ruban: 'M12 14a5.500 5.500 0 1 0 0-11a5.500 5.500 0 0 0 0 11M8.500 13L7 21l5-3 5 3-1.500-8', avance: 'M12 20V5M5 12l7-7 7 7',
};
export const picto = (n) => `<svg class="pic" viewBox="0 0 24 24" aria-hidden="true"><path d="${T[n] || T.coup}"/></svg>`;
