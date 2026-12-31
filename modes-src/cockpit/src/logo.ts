// Le logo du jeu, redessiné point par point (même silhouette et mêmes teintes que l'écran titre v18h).
const L: Record<string, string> = {
  O: '01110 10001 10001 10001 10001 10001 01110', U: '10001 10001 10001 10001 10001 10001 01110', T: '11111 00100 00100 00100 00100 00100 00100',
  B: '11110 10001 10001 11110 10001 10001 11110', I: '111 010 010 010 010 010 111', N: '10001 11001 11101 10111 10011 10001 10001',
  C: '01111 10000 10000 10000 10000 10000 01111', H: '10001 10001 10001 11111 10001 10001 10001', E: '11111 10000 10000 11110 10000 10000 11111', D: '11110 10001 10001 10001 10001 10001 11110',
};
export function logo(cv: HTMLCanvasElement) {
  const c = cv.getContext('2d')!, teintes = ['#fff4d0', '#ffeab0', '#ffd068', '#ffb840', '#f58a38', '#dd6a34', '#b04a30'];
  const mot = [...'OUTBINCHED'], larg = mot.reduce((n, l) => n + L[l].split(' ')[0].length * 2 + 2, -2);
  cv.width = larg + 4; cv.height = 18;
  const pts: [number, number, string][] = []; let x = 2;
  for (const l of mot) { const g = L[l].split(' '); g.forEach((r, y) => [...r].forEach((b, i) => { if (b === '1') pts.push([x + i * 2, 2 + y * 2, teintes[y]]); })); x += g[0].length * 2 + 2; }
  c.fillStyle = '#1a0f1e'; for (const [a, b] of pts) c.fillRect(a - 1, b - 1, 4, 5);
  for (const [a, b, t] of pts) { c.fillStyle = t; c.fillRect(a, b, 2, 2); }
}
