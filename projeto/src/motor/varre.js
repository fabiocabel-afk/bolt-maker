// Um perfil que segue um caminho: espiral (molas, roscas) e alça (perfil que muda no trajeto).
const TAU = Math.PI * 2, rad = Math.PI / 180, lim = (v, a, b) => Math.min(b, Math.max(a, v));
/** Costura anéis com a mesma quantidade de pontos e fecha as pontas. tampa = triângulos do perfil. */
export function costura(R, tampa) {
  const n = R[0].length / 3, m = R.length, V = new Float32Array(n * m * 3), T = []; R.forEach((r, i) => V.set(r, i * n * 3));
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; T.push(a, b, b + n, a, b + n, a + n); }
  const z = (m - 1) * n; for (const [a, b, c] of tampa) T.push(a, c, b, z + a, z + b, z + c); return { V, T };
}
/** Contorno entre oval (c = 0) e retângulo (c = 100), com 2k pontos, medidas 1 × 1. */
export function oval(k, c) { const e = 2 / (2 + (c / 100) ** 2 * 12), f = v => Math.sign(v) * Math.abs(v) ** e / 2; return Array.from({ length: k }, (_, j) => { const g = j / k * TAU; return [f(Math.cos(g)), f(Math.sin(g))]; }); }

/* ---------- espiral ---------- */
/** Medidas prontas da espiral: diâmetros, passo e faixa de altura, já com limites e folga. */
export function medidas(p, w = []) {
  const fg = p.fg || 0, h = p.h, D = z => (p.cn === 'sim' ? p.d + (p.d2 - p.d) * lim(z / h, 0, 1) : p.d) + 2 * fg, com = p.mi !== 'sem'; let al = p.al + 2 * fg, la = p.la + 2 * fg; const Dm = Math.min(D(0), D(h));
  if (!com && la > Dm * .48) { la = Dm * .48; w.push('O perfil é largo demais para este diâmetro. Usei o máximo que cabe.'); }
  if (al > h * .98) { al = h * .98; w.push('O perfil é mais alto que a peça. Usei o máximo que cabe.'); }
  let avis = 0; const nu = z => { const a = p.dm, b = p.mi === 'reto' ? a : p.dm2, t = z / h * 100; return (p.mi === 'cone' ? a + (b - a) * lim(t / 100, 0, 1) : p.mi === 'zonas' ? a + (b - a) * lim((t - p.z1) / Math.max(1, p.z2), 0, 1) : a) + 2 * fg; }, C = z => { const c = nu(z), x = D(z) * .97; if (c > x) { avis = 1; return x; } return c; };
  if (com) { for (let i = 0; i <= 20; i++) C(h * i / 20); if (avis) w.push('O miolo não pode ser maior que a espiral. Usei o máximo que cabe.'); }
  return { h, D, C, al, la, com, en: Math.max(1, Math.round(p.en)), fg };
}
/** Meia altura do perfil inclinado. */
const meia = (U, la, al, inc) => { const s = Math.sin(inc), c = Math.cos(inc); return Math.max(...U.map(([u, v]) => Math.abs(u * la * s + v * al * c))); };
export function passoDe(p, M, hv) { return p.mv === 'voltas' ? Math.max(.05, (p.h - 2 * hv) / Math.max(.1, p.nv) / M.en) : p.passo; }
/** U = perfil em medidas 1 × 1 (u para fora, v para cima), sentido anti-horário. Devolve as malhas soltas e se elas se tocam. */
export function espiral(p, U, tampa, fino, w = []) {
  const M = medidas(p, w), { h, D, C, al, la, com, en } = M, inc = p.inc * rad, hv = com ? al / 2 : meia(U, la, al, inc), P0 = passoDe(p, M, hv), P1 = p.mv !== 'voltas' && p.pv === 'sim' ? p.passo2 : P0;
  const plana = p.po === 'plana' && !com, fina = p.po === 'fina', tomb = com ? Math.tan(inc) : 0, prof = Math.max(D(0) - (com ? C(0) : 0), D(h) - (com ? C(h) : 0)) / 2, corta = com ? !fina : plana, sobra = al / 2 + Math.abs(tomb) * prof + .01;
  const z0 = com ? (fina ? al / 2 : -sobra) : plana ? hv * .3 : hv, z1 = com ? (fina ? h - al / 2 : h + sobra) : plana ? h - hv * .3 : h - hv, jun = 2 * hv * 1.04; if (z1 <= z0) { w.push('A espiral não cabe nesta altura.'); return { L: [], M, toca: false, voltas: 0, corta }; }
  const passo = z => { const a = Math.max(.05, P0 + (P1 - P0) * lim(z / h, 0, 1)); if (!plana || a * en <= jun) return a; const q = Math.min(z - z0, z1 - z), t = lim((q - jun) / Math.max(.2, a * en * .5), 0, 1); return (jun + (a * en - jun) * t * t * (3 - 2 * t)) / en; };
  // pontos ao longo da espiral
  const Rm = Math.max(D(0), D(h)) / 2, nU = U.length; let turns = 0; for (let z = z0, i = 0; z < z1 && i < 4e4; i++) { const q = passo(z) * en; turns += 1 / 24; z += q / 24; } let sg = lim(Math.ceil(Math.PI / Math.acos(1 - Math.min(.4, (fino ? .02 : .09) / Math.max(Rm, .2)))), fino ? 28 : 16, fino ? 96 : 36); const teto = fino ? 60000 : 14000; if (turns * sg * nU * en > teto) { sg = Math.max(12, Math.floor(teto / (turns * nU * en))); }
  if (turns > 400) { w.push('São voltas demais. Aumente a distância entre elas.'); return { L: [], M, toca: false, voltas: turns, corta }; }
  const S = []; { let z = z0, a = 0; S.push([z, a]); const da = 1 / sg; for (;;) { const q = passo(z) * en, m = passo(z + q * da / 2) * en, dz = m * da; if (z + dz >= z1 - m * da * .25) { S.push([z1, a + da * (z1 - z) / dz]); break; } z += dz; a += da; S.push([z, a]); } } const voltas = S[S.length - 1][1];
  let mp = 1e9; for (const [z] of S) mp = Math.min(mp, passo(z)); const toca = mp < 2 * hv * 1.001, sag = 1 - Math.cos(Math.PI / Math.max(sg, 12));
  const fase = z0 / (Math.max(.05, P0) * en), sen = p.rs === 'esq' ? -1 : 1, anel = (z, a, g0) => {
    const g = sen * (a + fase) * TAU + g0, c = Math.cos(g), s = Math.sin(g), R = D(z) / 2, o = new Float32Array(nU * 3); let e = 1; if (fina) { const q = Math.min(a, voltas - a) / Math.min(.5, voltas / 3); e = q >= 1 ? 1 : .04 + .96 * Math.sin(lim(q, 0, 1) * Math.PI / 2); }
    if (com) { const rc = C(z) / 2, r0 = Math.max(rc * .3, rc - Math.max(.06, rc * (sag + .03))), r1 = rc + (R - rc) * e; for (let j = 0; j < nU; j++) { const [u, v] = U[j]; let r = r0 + (u + .5) * (r1 - r0); if (p.pf === 'red') r = Math.max(r0, rc + 2 * u * (r1 - rc)); const y = z + v * al * (p.pf === 'red' ? 1 : .3 + .7 * e) + tomb * (r - rc); o[j * 3] = r * c; o[j * 3 + 1] = r * s; o[j * 3 + 2] = y; } }
    else { const r = R - la / 2, T = Math.atan2(passo(z) * en / TAU, r), ct = Math.cos(T), st = Math.sin(T), ci = Math.cos(inc), si = Math.sin(inc); for (let j = 0; j < nU; j++) { const u = U[j][0] * la * e, v = U[j][1] * al * e, x = u * ci - v * si, y = u * si + v * ci, k = r + x, b = -y * st * sen; o[j * 3] = k * c - b * s; o[j * 3 + 1] = k * s + b * c; o[j * 3 + 2] = z + y * ct; } }
    return o;
  };
  const L = []; for (let k = 0; k < en; k++) { const g0 = k / en * TAU, R = S.map(([z, a]) => anel(z, a, g0)); if (!toca) L.push(costura(R, tampa)); else { const q = Math.max(3, Math.floor(sg * .8)); for (let i = 0; i < R.length - 1; i += q) { const c = R.slice(i, i + q + 1); if (c.length > 1) L.push(costura(c, tampa)); } } }
  return { L, M, toca: toca || en > 1, voltas, corta };
}
/** Contorno do miolo para girar em volta do eixo. */
export function miolo(p, M) { const n = p.mi === 'zonas' || p.mi === 'cone' || p.cn === 'sim' ? 40 : 1, R = [[0, 0]]; const zs = new Set(Array.from({ length: n + 1 }, (_, i) => i / n * M.h)); if (p.mi === 'zonas') { zs.add(M.h * p.z1 / 100); zs.add(M.h * Math.min(100, p.z1 + p.z2) / 100); } [...zs].sort((a, b) => a - b).forEach(z => R.push([M.C(z) / 2, z])); R.push([0, M.h]); return R; }
export const ESPIRAIS = {
  mola: ['Mola', { pf: 'red', la: 2, al: 2, inc: 0, d: 20, cn: 'nao', h: 40, mv: 'passo', passo: 5, pv: 'nao', mi: 'sem', en: 1, po: 'plana' }], conica: ['Mola cônica', { pf: 'red', la: 2, al: 2, inc: 0, d: 34, cn: 'sim', d2: 14, h: 36, mv: 'passo', passo: 6, pv: 'nao', mi: 'sem', en: 1, po: 'reta' }],
  quadrada: ['Mola quadrada', { pf: 'ret', la: 4, al: 3, qa: .4, inc: 0, d: 26, cn: 'nao', h: 50, mv: 'passo', passo: 6, pv: 'nao', mi: 'sem', en: 1, po: 'plana' }], transp: ['Transportador', { pf: 'ret', al: 2.5, inc: 0, d: 60, cn: 'nao', h: 120, mv: 'passo', passo: 40, pv: 'nao', mi: 'reto', dm: 14, di: 0, en: 1, po: 'reta' }],
  extrus: ['Extrusora', { pf: 'ret', al: 2.5, inc: 0, d: 20, cn: 'nao', h: 160, mv: 'passo', passo: 20, pv: 'nao', mi: 'zonas', dm: 12, dm2: 17, z1: 50, z2: 25, di: 0, en: 1, po: 'reta' }], tampa: ['Rosca de pote', { pf: 'trap', al: 2.6, pt: 45, inc: 0, d: 40, cn: 'nao', h: 12, mv: 'passo', passo: 4, pv: 'nao', mi: 'reto', dm: 36.5, di: 33, en: 1, po: 'fina' }],
  broca: ['Ponta cônica', { pf: 'tri', al: 3, pt: 4, inc: 0, d: 2, cn: 'sim', d2: 14, h: 40, mv: 'passo', passo: 4, pv: 'nao', mi: 'cone', dm: 1, dm2: 9, di: 0, en: 1, po: 'reta' }], serp: ['Serpentina', { pf: 'red', la: 6, al: 6, inc: 0, d: 60, cn: 'nao', h: 80, mv: 'passo', passo: 13, pv: 'nao', mi: 'sem', en: 1, po: 'reta' }]
};

/* ---------- alça: perfil que muda no caminho ---------- */
/** Curva suave que passa pelos pontos sem passar do ponto (cúbica monótona). */
export function suave(X, Y) {
  const n = X.length; if (n === 1) return () => Y[0]; const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / Math.max(1e-6, X[i + 1] - X[i])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { x = lim(x, X[0], X[n - 1]); let i = 0; while (i < n - 2 && x > X[i + 1]) i++; const h = Math.max(1e-6, X[i + 1] - X[i]), t = (x - X[i]) / h, a = t * t, b = a * t; return (2 * b - 3 * a + 1) * Y[i] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * Y[i + 1] + (b - a) * h * m[i + 1]; };
}
/** Desloca as pontas para encostar na peça, sem quina: o ajuste some até o meio do caminho. */
export function ajeita(P, e0 = 0, e1 = 0) { if (!e0 && !e1) return P; const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1] || 1, f = t => { const s = lim(1 - t / .55, 0, 1); return s * s * (3 - 2 * s); }; return P.map(([x, z], i) => { const t = L[i] / T; return [x + e0 * f(t) + e1 * f(1 - t), z]; }); }
/** Anéis da alça. P = caminho [x, z]; est = pontos de controle { t, a: largura, b: grossura, g: giro, c: cantos }. */
export function alca(P, est, k, w = []) {
  const E = est.slice().sort((a, b) => a.t - b.t), X = E.map(e => e.t / 100), A = suave(X, E.map(e => e.a)), B = suave(X, E.map(e => e.b)), Gi = suave(X, E.map(e => e.g)), Cn = suave(X, E.map(e => e.c)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L[L.length - 1], R = [], u = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }; let aperta = 0;
  for (let i = 0; i < P.length; i++) { const t = L[i] / T, e1 = i ? u(P[i - 1], P[i]) : null, e2 = i < P.length - 1 ? u(P[i], P[i + 1]) : null; let tx = (e1?.[0] || 0) + (e2?.[0] || 0), tz = (e1?.[1] || 0) + (e2?.[1] || 0), l = Math.hypot(tx, tz); if (l < 1e-3) { [tx, tz] = e1; l = 1; } tx /= l; tz /= l; const mt = e1 && e2 ? 1 / Math.max(.5, tx * e1[0] + tz * e1[1]) : 1, g = Gi(t) * rad, cg = Math.cos(g), sg = Math.sin(g), a = A(t), b = B(t), o = new Float32Array(k * 3), U = oval(k, Cn(t));
    if (e1 && e2) { const an = Math.abs(Math.asin(lim(e1[0] * e2[1] - e1[1] * e2[0], -1, 1))), s = Math.min(L[i] - L[i - 1], L[i + 1] - L[i]), ex = Math.abs(b * cg) / 2 + Math.abs(a * sg) / 2; if (an < .6 && s > 0 && an / s * ex > 1.05) aperta++; }
    for (let j = 0; j < k; j++) { const n0 = U[j][0] * b, y0 = U[j][1] * a, n = (n0 * cg - y0 * sg) * mt, y = n0 * sg + y0 * cg; o[j * 3] = P[i][0] - tz * n; o[j * 3 + 1] = y; o[j * 3 + 2] = P[i][1] + tx * n; } R.push(o); }
  if (aperta > 1) w.push('A curva é fechada demais para esta grossura. Afine o perfil ali ou abra a curva.'); return R;
}
export const ALCAS = { fina: ['Fina no meio', [{ t: 0, a: 18, b: 12, g: 0, c: 10 }, { t: 50, a: 9, b: 6, g: 0, c: 10 }, { t: 100, a: 18, b: 12, g: 0, c: 10 }]], vira: ['Vira no meio', [{ t: 0, a: 7, b: 17, g: 0, c: 0 }, { t: 50, a: 17, b: 6, g: 0, c: 0 }, { t: 100, a: 7, b: 17, g: 0, c: 0 }]], fita: ['Fita', [{ t: 0, a: 20, b: 5, g: 0, c: 60 }, { t: 50, a: 14, b: 4, g: 0, c: 60 }, { t: 100, a: 20, b: 5, g: 0, c: 60 }]], igual: ['Igual', [{ t: 0, a: 10, b: 10, g: 0, c: 0 }, { t: 50, a: 10, b: 10, g: 0, c: 0 }, { t: 100, a: 10, b: 10, g: 0, c: 0 }]] };
export const RISCO_ALCA = { pts: [[0, 58, 0], [16, 60, 0], [31, 50, 0], [35, 32, 0], [28, 14, 0], [13, 3, 0], [0, 2, 0]], ax: 0, smooth: true, w: 200, h: 200 };
