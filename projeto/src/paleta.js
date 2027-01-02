// Tira do logo as cores que mais aparecem e sugere a principal e a de destaque.
const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
export const lab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b); const x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const dist = (a, b) => Math.hypot((a[0] - b[0]) * .6, a[1] - b[1], a[2] - b[2]), viva = l => Math.hypot(l[1], l[2]), hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
/** d = pontos RGBA. Devolve até 6 cores, da que mais aparece para a que menos aparece. Branco e transparente não contam. */
export function paleta(d) {
  const M = new Map(); let n = 0, passo = Math.max(1, Math.floor(d.length / 4 / 60000));
  for (let i = 0; i < d.length; i += 4 * passo) { if (d[i + 3] < 200 || d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240) continue; n++; const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; let m = M.get(k); if (!m) M.set(k, m = [0, 0, 0, 0]); m[0]++; m[1] += d[i]; m[2] += d[i + 1]; m[3] += d[i + 2]; }
  if (!n) return []; const G = [];
  for (const m of [...M.values()].sort((a, b) => b[0] - a[0])) { const c = [m[1] / m[0], m[2] / m[0], m[3] / m[0]], l = lab(c), p = G.find(g => dist(g.l, l) < 20); if (p) p.n += m[0]; else G.push({ c, l, n: m[0] }); }
  return G.filter(g => g.n / n > .045).sort((a, b) => b.n - a.n).slice(0, 6).map(g => hex(g.c));
}
const deHex = c => lab([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
/** A principal é a cor viva que mais aparece; o destaque é a próxima bem diferente dela. Logo só em preto e cinza usa o tom mais escuro. */
export function sugestao(P) {
  if (!P.length) return null; const L = P.map(c => ({ c, l: deHex(c) })), V = L.filter(x => viva(x.l) > 18), a = V[0] || [...L].sort((x, y) => x.l[0] - y.l[0])[0], b = V.find(x => x !== a && dist(x.l, a.l) > 28) || L.find(x => x !== a && viva(x.l) <= 18 && x.l[0] < 45 && dist(x.l, a.l) > 28); return { cor: a.c, cor2: b ? b.c : '' };
}
