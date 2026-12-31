// Acabamento: um perfil (arredondado, chanfro, moldura...) que corre pelo contorno, como uma fresa.
// g.b = [{ k: tipo, a: quanto entra em cima, b: quanto desce na lateral, inv, pts: [[x,y]] do Livre, cv, l: [[p,q]...] linhas }]
import * as L from './livre.js';
const { sub, add, dot, cross, len, unit } = L.V3, { X, Aviso, to2 } = L, ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
const FORA = .02, arco = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * Math.PI / 2)), C = Math.cos, S = Math.sin;

/* ---------- perfis: de (1,0), na face de cima, a (0,1), na lateral. O canto (0,0) é o que sai ---------- */
export const TIPOS = [['red', 'Arredondado'], ['oval', 'Oval'], ['cha', 'Chanfro'], ['con', 'Côncavo'], ['deg', 'Degrau'], ['mol', 'Moldura'], ['fil', 'Meia-cana'], ['liv', 'Livre']];
export const LIVRE0 = [[.6, .25], [.25, .6]];
export function perfil(it, n = 12) {
  let p; const k = it.k; if (k === 'red' || k === 'oval') p = arco(n, t => [1 - S(t), 1 - C(t)]); else if (k === 'con') p = arco(n, t => [C(t), S(t)]); else if (k === 'deg') p = [[1, 0], [1, 1], [0, 1]]; else if (k === 'mol') { const m = Math.max(4, n >> 1); p = [...arco(m, t => [1 - .5 * S(t), .5 - .5 * C(t)]), ...arco(m, t => [.5 * C(t), .5 + .5 * S(t)]).slice(1)]; }
  else if (k === 'fil') p = [[1, 0], [1, .15], ...arco(n, t => [.15 + .7 * C(t), .15 + .7 * S(t)]), [.15, 1], [0, 1]]; else if (k === 'liv') { const q = [[1, 0], ...(it.pts || LIVRE0), [0, 1]]; p = it.cv ? suave(q, Math.max(3, n >> 1)) : q; } else p = [[1, 0], [0, 1]];
  if (it.inv) p = p.map(([x, y]) => [y, x]).reverse(); return p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-6);
}
/** Curva macia pelos pontos, sem voltar para trás. */
function suave(q, m) { const o = [q[0]]; for (let i = 0; i + 1 < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)]; for (let j = 1; j <= m; j++) { const t = j / m, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3), l = o[o.length - 1]; o.push([Math.max(c[0], Math.min(l[0], f(0))), Math.min(c[1], Math.max(l[1], f(1)))]); } } return o; }

/* ---------- achar linhas ---------- */
const naReta = (p, a, b) => { const d = sub(b, a), t = Math.min(1, Math.max(0, dot(sub(p, a), d) / (dot(d, d) || 1))); return len(sub(p, add(a, d, t))) < 3e-3; };
/** Linhas do sólido que estão sobre as linhas guardadas. */
export function casa(g, l) { const o = []; for (const e of L.edges(g).values()) { if (e.f.filter(i => g.f[i].s).length !== 2) continue; const p = g.v[e.a], q = g.v[e.b]; if (l.some(([a, b]) => naReta(p, a, b) && naReta(q, a, b))) o.push(e); } return o; }
const rumoEm = (g, i, e) => { for (const l of g.f[i].l) for (let k = 0; k < l.length; k++) { const a = l[k], b = l[(k + 1) % l.length]; if (ek(a, b) === ek(e.a, e.b)) return unit(sub(g.v[b], g.v[a])); } return null; };
/** Canto para fora? (só esses recebem acabamento) */
export function externa(g, e, N) { const [i, j] = e.f.filter(k => g.f[k].s), n = k => N ? N[k] : L.normal(g, g.f[k]); return i !== undefined && j !== undefined && dot(cross(n(i), n(j)), rumoEm(g, i, e)) > .02; }
/** Separa as linhas por face de apoio: contornos fechados e linhas soltas. */
function grupos(g, E) {
  const N = g.f.map(f => L.normal(g, f)), rest = new Map(E.filter(e => externa(g, e, N)).map(e => [ek(e.a, e.b), e])), out = [], laco = (i, S1) => g.f[i].l.map(l => ({ l, q: l.filter((a, k) => S1.has(ek(a, l[(k + 1) % l.length]))).length }));
  while (rest.size) { let b = null, m = 0; const cont = new Map(); for (const e of rest.values()) for (const i of e.f) if (g.f[i].s) cont.set(i, (cont.get(i) || 0) + 1); for (const [i, q] of cont) { const fe = laco(i, rest).filter(x => x.q === x.l.length).reduce((s, x) => s + x.q, 0), v = fe * 1000 + q + Math.abs(N[i][2]) * .1; if (v > m) { m = v; b = i; } }
    const T = laco(b, rest), fechado = T.filter(x => x.q === x.l.length); const usa = fechado.length ? fechado.map(x => x.l) : null, es = []; for (const { l } of T) if (!usa || usa.includes(l)) l.forEach((a, k) => { const y = ek(a, l[(k + 1) % l.length]); if (rest.has(y)) { es.push([g.v[a], g.v[l[(k + 1) % l.length]]]); rest.delete(y); } }); out.push({ n: N[b], o: g.v[g.f[b].l[0][0]], fechado: !!usa, l: es }); }
  return out;
}

/* ---------- a fresa ---------- */
const resolve2 = (u, v, a, b) => { const c = dot(u, v), D = 1 - c * c; return D < 1e-6 ? u.map((x, i) => (x * a + v[i] * b) / 2) : add(u.map(x => x * (a - b * c) / D), v, (b - a * c) / D); };
/** Trechos do contorno desta face que serão trabalhados: [{ v: pontos, fecha, ia, jb, pa: antes, pd: depois }] */
function trechos(g, G, avisos) {
  const E = L.edges(g), N = g.f.map(f => L.normal(g, f)), o = [], sel = new Set(casa(g, G.l).filter(e => externa(g, e, N)).map(e => ek(e.a, e.b)));
  const faces = g.f.map((f, i) => i).filter(i => g.f[i].s && dot(N[i], G.n) > .999); for (const i of faces) { if (G.fechado && Math.abs(dot(sub(g.v[g.f[i].l[0][0]], G.o), G.n)) > 3e-3) continue;
    for (const l of g.f[i].l) { const n = l.length, on = l.map((a, k) => sel.has(ek(a, l[(k + 1) % n]))); if (!on.some(Boolean)) continue; if (G.fechado) { const tot = l.reduce((s, a, k) => s + len(sub(g.v[a], g.v[l[(k + 1) % n]])), 0), q = l.reduce((s, a, k) => s + (on[k] ? len(sub(g.v[a], g.v[l[(k + 1) % n]])) : 0), 0); if (q > tot * .3) l.forEach((a, k) => { const e = E.get(ek(a, l[(k + 1) % n])); on[k] = externa(g, e, N); }); }
      const lado = k => { const a = l[k], b = l[(k + 1) % n], e = E.get(ek(a, b)), j = e.f.find(x => x !== i && g.f[x].s), d = unit(sub(g.v[b], g.v[a])), ia = cross(N[i], d); let ib = cross(d, N[j]); if (dot(ib, N[i]) > 0) ib = ib.map(x => -x); return { a, b, d, ia, ib, j, L: len(sub(g.v[b], g.v[a])) }; };
      if (on.every(Boolean)) o.push({ i, fecha: true, s: l.map((_, k) => lado(k)) }); else for (let k = 0; k < n; k++) { if (!on[k] || on[(k + n - 1) % n]) continue; const s = []; for (let q = k; on[q % n] && s.length < n; q++) s.push(lado(q % n)); o.push({ i, fecha: false, s }); } on.forEach((x, k) => { if (x) sel.delete(ek(l[k], l[(k + 1) % n])); }); } }
  // profundidade medida na perpendicular da face; numa linha solta, ao longo da própria lateral
  for (const t of o) { const n = N[t.i]; t.n = n; for (const e of t.s) { const d = -dot(e.ib, n); e.jb = t.s.length === 1 && !t.fecha ? e.ib : d > .08 ? e.ib.map(x => x / d) : null; if (!e.jb) avisos.push('Uma parte da lateral é inclinada demais para o acabamento.'); } if (t.s.some(e => !e.jb)) { t.s = []; } }
  return { T: o.filter(t => t.s.length), N, E };
}
const secao = (it, m) => { const p = perfil(it, m).map(([x, y]) => [x * it.a, y * it.b]); return { p, s: [[it.a, -FORA], ...p, [-FORA, it.b], [-FORA, -FORA]] }; };
function malha(aneis, tri, fecha) { // aneis: seções; tri: triângulos da seção para as tampas
  const { Man, W } = X, m = aneis[0].length, V = aneis.flat(2), T = [], q = aneis.length; for (let i = 0; i < (fecha ? q : q - 1); i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = (i + 1) % q * m + k, d = (i + 1) % q * m + (k + 1) % m; T.push(a, b, d, a, d, c); }
  if (!fecha) for (const [a, b, c] of tri) { T.push(a, c, b); T.push((q - 1) * m + a, (q - 1) * m + b, (q - 1) * m + c); } const faz = T2 => new Man(new W.Mesh64({ numProp: 3, vertProperties: new Float64Array(V), triVerts: new Uint32Array(T2) })); let r = faz(T); if (r.volume() < 0) { r.delete(); const U = []; for (let i = 0; i < T.length; i += 3) U.push(T[i], T[i + 2], T[i + 1]); r = faz(U); } return r;
}
/** Sólidos que a fresa tira. guarda(m) registra para limpeza. */
function fresa(g, G, it, guarda, fina, avisos) {
  const { T, N, E } = trechos(g, G, avisos), out = [], raio = Math.max(it.a, it.b), { p, s } = secao(it, fina ? Math.max(6, Math.min(20, Math.round(4 + 2.4 * Math.sqrt(raio)))) : 5), tri = X.W.triangulate([s.map(([x, y]) => [x, y])], 1e-6).map(t => [...t]);
  for (const t of T) {
    const n = t.n, q = t.s.length, no = k => t.fecha ? t.s[(k + q) % q] : t.s[k], quina = k => { const a = no(k - 1), b = no(k), v = g.v[b.a], ma = resolve2(a.ia, b.ia, 1, 1), ka = dot(a.jb, a.ia), kb = dot(b.jb, b.ia), w = add(resolve2(a.ia, b.ia, ka, kb), n, -1); return { v, ma, w, conv: dot(cross(a.d, b.d), n) > -1e-6 ? 1 : 0, ang: Math.acos(Math.max(-1, Math.min(1, dot(a.d, b.d)))) }; }, em = (k, x, y) => { const c = Q[k]; return add(add(c.v, c.ma, x), c.w, y); };
    const Q = []; for (let k = 0; k <= q; k++) Q[k] = !t.fecha && (k === 0 || k === q) ? null : quina(k % q);
    const ponta = (e, fim) => { // fim de uma linha solta: segue até a face que a encerra
      const vi = fim ? e.b : e.a, v = g.v[vi], d = fim ? e.d : e.d.map(x => -x), F = new Set(); for (const h of E.values()) if (h.a === vi || h.b === vi) h.f.forEach(i => { if (i !== t.i && i !== e.j && g.f[i].s && Math.abs(dot(N[i], N[t.i])) < .9999 && Math.abs(dot(N[i], N[e.j])) < .9999) F.add(i); }); const P = [...F].map(i => N[i]).filter(m => dot(m, d) > .05); return ([x, y]) => { const u = add(add(v, e.ia, x), e.jb, y); let k = P.length ? Math.max(...P.map(m => -dot(sub(u, v), m) / dot(d, m))) : 0; if (P.length) k = Math.max(0, k) + FORA; return add(u, d, k); }; };
    const secoes = Q.map((c, k) => c ? s.map(([x, y]) => em(k, x, y)) : s.map(ponta(k ? t.s[q - 1] : t.s[0], !!k)));
    const boa = t.s.every((e, k) => p.concat([[it.a, 0], [0, it.b]]).every(([x, y]) => { const f = c => c ? add(add(c.v, c.ma, x), c.w, y) : null, a = f(Q[k]) || g.v[e.a], b = f(Q[k + 1]) || g.v[e.b]; return dot(sub(b, a), e.d) > 1e-4; }));
    if (boa) { out.push(guarda(malha(t.fecha ? secoes.slice(0, q) : secoes, tri, t.fecha))); continue; }
    // linhas curtas demais para o encontro exato: uma fresa por linha, passando da quina para fora e parando no vão
    const alcance = (k, fim) => { let ang = 0, l = 0, j = fim ? k + 1 : k; for (let z = 0; z < q; z++) { const c = Q[t.fecha ? (j + q) % q : j]; if (!c || !c.conv) break; ang += c.ang; if (ang > 2.6) { ang = 2.6; break; } const e = no(fim ? j : j - 1); if (!e) break; l += e.L; if (l > it.a * 3) break; j += fim ? 1 : -1; } return Math.min(4 * it.a, it.a * Math.tan(Math.min(ang, 2.62) / 2)) + FORA; };
    t.s.forEach((e, k) => { const A = Q[k], B = Q[k + 1], base = (vi, d, kk) => s.map(([x, y]) => add(add(add(g.v[vi], e.ia, x), e.jb, y), d, kk)), a = !A ? secoes[0] : A.conv ? base(e.a, e.d.map(x => -x), alcance(k, false)) : s.map(([x, y]) => em(k, x, y)), b = !B ? secoes[q] : B.conv ? base(e.b, e.d, alcance(k, true)) : s.map(([x, y]) => em(k + 1, x, y)); if (s.some((_, i) => dot(sub(b[i], a[i]), e.d) < 1e-5)) { const c = s.map((_, i) => dot(sub(b[i], a[i]), e.d)); if (Math.max(...c) < 1e-4) return; s.forEach((_, i) => { if (c[i] < 1e-5) b[i] = add(a[i], e.d, 1e-5); }); } const m = guarda(malha([a, b], tri, false)); if (m.status() === 'NoError' && m.volume() > 1e-9) out.push(m); });
  }
  return out;
}
/** Aplica todos os acabamentos do desenho no sólido b. dono(m) marca a cor de quem foi cortado. */
export function aplica(b, g, guarda, dono, fina = true, avisos = []) {
  const P = []; for (const it of g.b || []) if (it.a > .01 && it.b > .01) for (const G of grupos(g, casa(g, it.l))) P.push({ it, G }); let r = b;
  for (const fechado of [false, true]) { const H = P.filter(p => p.G.fechado === fechado); if (!H.length) continue; try { const gi = r === b ? g : L.fromSolid(r), F = H.flatMap(({ it, G }) => fresa(gi, G, it, guarda, fina, avisos)); if (!F.length) continue; const c = guarda(r.subtract(dono(F.length > 1 ? guarda(X.Man.union(F)) : F[0]))); if (c.isEmpty() || c.status() !== 'NoError') throw new Aviso('O acabamento é grande demais para esta peça.'); r = c; } catch (e) { if (!(e instanceof Aviso)) console.error(e); avisos.push(e instanceof Aviso ? e.message : 'Não consegui aplicar um dos acabamentos.'); } }
  return r;
}
/** Maior medida que cabe nestas linhas: { a, b } */
export function limite(g, l) {
  const E = casa(g, l), av = []; let A = 1e9, B = 1e9; const G = grupos(g, E); for (const h of G) { const { T, N, E: ES } = trechos(g, h, av); for (const t of T) {
    const P = L.planeOf(g, g.f[t.i]), Ls = g.f[t.i].l.map(l => l.map(k => to2(P, g.v[k]))); if (t.fecha) { const eu = new Set(t.s.map(e => e.a)), i0 = g.f[t.i].l.findIndex(l => l.every(k => eu.has(k))), W = X.W, cabe = d => { const c = new W.CrossSection([Ls[0]], 'EvenOdd'), u = Ls.slice(1).map((l, k) => new W.CrossSection([l.slice().reverse()], 'Positive')), lixo = [c, ...u]; try { let ext = c; if (i0 === 0 || T.some(x => x !== t && x.i === t.i && x.fecha)) { ext = c.offset(-d, 'Miter', 6); lixo.push(ext); } const ok = ext.area() > 1e-3 && ext.numContour() === 1; let livre = ok; for (let k = 0; k < u.length && livre; k++) { let h2 = u[k]; if (k + 1 === i0) { h2 = u[k].offset(d, 'Miter', 6); lixo.push(h2); } const x = h2.subtract(ext); lixo.push(x); if (x.area() > 1e-3) livre = false; for (let z = 0; z < u.length; z++) if (z !== k) { const y = h2.intersect(u[z]); lixo.push(y); if (y.area() > 1e-3) livre = false; } } return livre; } finally { lixo.forEach(x => x.delete()); } }; let lo = 0, hi = Math.max(...Ls[0].map(p => p[0])) - Math.min(...Ls[0].map(p => p[0])); for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (cabe(m)) lo = m; else hi = m; } A = Math.min(A, lo * .98); }
    for (const e of t.s) { const v = g.v[e.a], ext = (fi, d) => Math.max(...plano(g, N, ES, fi).map(k => dot(sub(g.v[k], v), d))), meu = new Set(E.map(x => ek(x.a, x.b))), div = (fi, d, w) => { let m = 1; const F = plano(g, N, ES, fi, 1); for (const x of ES.values()) if (meu.has(ek(x.a, x.b)) && ek(x.a, x.b) !== ek(e.a, e.b) && x.f.some(q => F.has(q)) && Math.abs(dot(unit(sub(g.v[x.b], g.v[x.a])), e.d)) > .999 && dot(sub(g.v[x.a], v), d) > w * .5) m = 2; return m; }; if (!t.fecha) { const w = ext(t.i, e.ia); A = Math.min(A, w * .98 / div(t.i, e.ia, w)); } const esc = 1 / len(e.jb), w = ext(e.j, e.ib); if (!(t.fecha && L.curved(g, e.j) && w < 1e-3)) B = Math.min(B, w * esc * .98 / div(e.j, e.ib, w)); } } }
  return { a: A > 1e8 ? 0 : A, b: B > 1e8 ? 0 : B, n: G.length, avisos: av };
}
/** Pontos (ou faces) do mesmo plano ligados a esta face. */
function plano(g, N, E, i, faces) { const s = new Set([i]), st = [i]; while (st.length) { const x = st.pop(); for (const e of E.values()) if (e.f.includes(x)) for (const y of e.f) if (!s.has(y) && g.f[y].s && dot(N[x], N[y]) > .99999) { s.add(y); st.push(y); } } return faces ? s : [...new Set([...s].flatMap(x => g.f[x].l.flat()))]; }

/* ---------- escolher linhas na tela ---------- */
/** Contornos de uma face (todos os laços) como pares de pontos, só cantos para fora. */
export function contornos(g, i) { const E = L.edges(g), N = g.f.map(f => L.normal(g, f)), F = plano(g, N, E, i, 1), o = []; for (const e of E.values()) { const q = e.f.filter(x => g.f[x].s); if (q.length === 2 && F.has(q[0]) !== F.has(q[1]) && externa(g, e, N)) o.push([e.a, e.b]); } return o; }
/** Quinas em pé do objeto. */
export function emPe(g, z) { const N = g.f.map(f => L.normal(g, f)), o = []; for (const e of L.edges(g).values()) { const q = e.f.filter(x => g.f[x].s); if (q.length !== 2 || q.some(x => Math.abs(dot(N[x], z)) > .8) || dot(N[q[0]], N[q[1]]) > Math.cos(24 * Math.PI / 180) || !externa(g, e, N) || Math.abs(dot(unit(sub(g.v[e.b], g.v[e.a])), z)) < .3) continue; o.push([e.a, e.b]); } return o; }
