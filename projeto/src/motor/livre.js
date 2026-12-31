// Modelo livre: faces planas ligadas por linhas, no estilo do SketchUp.
// g = { v: [[x,y,z]], f: [{ l: [contorno, furo, furo...], s: 1 sólido | 0 folha }], e: [[a,b]] linhas soltas }
let W, Man, keep;
export function setLib(w, man, k) { W = w; Man = man; keep = k; }
export class Aviso extends Error {}
export const empty = () => ({ v: [], f: [], e: [] });
const EP = 1e-3, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V3 = { sub, add, dot, cross, len, unit };
const ek = (a, b) => a < b ? a + ',' + b : b + ',' + a;
const rnd = p => p.map(x => { const r = Math.round(x * 1e6) / 1e6; return r === 0 ? 0 : r; });
export function normal(g, f) { const L = f.l[0], n = [0, 0, 0]; for (let i = 0; i < L.length; i++) { const a = g.v[L[i]], b = g.v[L[(i + 1) % L.length]]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return unit(n); }
export function axes(n) { // eixos do plano: horizontais e verticais de verdade sempre que possível
  const u = Math.abs(n[2]) > .999 ? [1, 0, 0] : unit(cross([0, 0, 1], n)); return { u, v: cross(n, u), n };
}
export const planeOf = (g, f) => ({ ...axes(normal(g, f)), o: g.v[f.l[0][0]] });
const to2 = (P, p) => { const d = sub(p, P.o); return [dot(d, P.u), dot(d, P.v)]; };
const to3 = (P, q) => add(add(P.o, P.u, q[0]), P.v, q[1]);
export { to2, to3 };
const onPlane = (P, p) => Math.abs(dot(sub(p, P.o), P.n)) < EP;
const area2 = L => { let a = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; a += p[0] * q[1] - p[1] * q[0]; } return a / 2; };
const inside = (Ls, p) => { let c = false; for (const L of Ls) for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** Triângulos da face usando todos os pontos do contorno (sem rachaduras entre faces vizinhas). */
export function tris(g, f, P = planeOf(g, f)) {
  const Ls = f.l.map(L => L.map(i => to2(P, g.v[i]))), flat = f.l.flat(); if (flat.length === 3) return [flat.slice()];
  return W.triangulate(Ls, 1e-5).map(t => [flat[t[0]], flat[t[1]], flat[t[2]]]);
}
const innerPt = (g, f, P) => { let b = null, m = -1; for (const t of tris(g, f, P)) { const [x, y, z] = t.map(i => to2(P, g.v[i])), a = Math.abs(area2([x, y, z])); if (a > m) { m = a; b = [(x[0] + y[0] + z[0]) / 3, (x[1] + y[1] + z[1]) / 3]; } } return b; };
export const faceArea = (g, f) => { const P = planeOf(g, f); return f.l.reduce((s, L) => s + area2(L.map(i => to2(P, g.v[i]))), 0); };

/** Todas as linhas: chave "a,b" -> { a, b, f: [faces que usam] }. */
export function edges(g) {
  const m = new Map(), put = (a, b, i) => { const k = ek(a, b); let e = m.get(k); if (!e) m.set(k, e = { a: Math.min(a, b), b: Math.max(a, b), f: [] }); if (i >= 0) e.f.push(i); };
  g.f.forEach((f, i) => f.l.forEach(L => L.forEach((a, k) => put(a, L[(k + 1) % L.length], i)))); g.e.forEach(([a, b]) => put(a, b, -1)); return m;
}
const COS = Math.cos(24 * Math.PI / 180);
/** A linha é uma divisa da repetição em volta (na lateral redonda)? */
export function divisa(g, i, j) { const r = g.r; if (!r?.R) return false; const f = k => { const d = sub(g.v[k], r.o), z = dot(d, r.a), x = dot(d, r.u), y = dot(d, cross(r.a, r.u)); return [Math.hypot(x, y), Math.atan2(y, x) / (2 * Math.PI) * r.q, z]; }, a = f(i), b = f(j); return Math.abs(a[0] - r.R) < 3e-3 && Math.abs(b[0] - r.R) < 3e-3 && Math.abs(a[2] - b[2]) > 1e-3 && Math.abs(a[1] - Math.round(a[1])) < 2e-3 && Math.abs(b[1] - Math.round(b[1])) < 2e-3 && Math.abs(Math.sin((a[1] - b[1]) / r.q * Math.PI)) < 1e-4; }
const CT = new WeakMap();
/** Linhas dos cortes em volta, por corte: elas aparecem sempre, mesmo quando a lateral é suave. g.c = [[pontos do corte]] */
export function marcados(g) {
  if (!g.c?.length) return []; if (CT.has(g)) return CT.get(g); const C = 4e-3, H = new Map(); g.v.forEach((p, i) => { const k = p.map(x => Math.floor(x / C)).join(); (H.get(k) || H.set(k, []).get(k)).push(i); });
  const S = g.c.map(l => { const s = new Set(); for (const p of l) { const c = p.map(x => Math.floor(x / C)), q = p.map((x, k) => x / C - c[k] < .5 ? -1 : 1); for (let b = 0; b < 8; b++) for (const i of H.get(c.map((x, k) => b >> k & 1 ? x + q[k] : x).join()) || []) if (len(sub(g.v[i], p)) < 1.5e-3) s.add(i); } return s; }), o = S.map(() => []); for (const e of edges(g).values()) S.forEach((s, k) => { if (s.has(e.a) && s.has(e.b)) o[k].push([e.a, e.b]); }); CT.set(g, o); return o;
}
/** Linhas que aparecem: as emendas de superfícies curvas ficam escondidas. */
export function visible(g) { const N = g.f.map(f => normal(g, f)), out = [], cm = new Set(marcados(g).flat().map(([a, b]) => ek(a, b))); for (const e of edges(g).values()) { const s = e.f.filter(i => g.f[i].s); if (s.length === 2 && e.f.length === 2) { const c = dot(N[s[0]], N[s[1]]); if (c > COS && c < 1 - 1e-7 && !(g.r && divisa(g, e.a, e.b)) && !cm.has(ek(e.a, e.b))) continue; } out.push(e); } return out; }
/** Curva inteira a que a linha pertence (círculo, arco), ou só ela. */
export function chain(g, e) {
  const at = new Map(), vis = visible(g); vis.forEach(x => [x.a, x.b].forEach(i => at.set(i, [...(at.get(i) || []), x]))); const got = new Set([ek(e.a, e.b)]), out = [e];
  for (let st = [[e, e.a], [e, e.b]]; st.length;) { const [c, v] = st.pop(), o = (at.get(v) || []).filter(x => x !== c && !(x.a === c.a && x.b === c.b)); if (o.length !== 1) continue; const n = o[0], d1 = unit(sub(g.v[v], g.v[c.a === v ? c.b : c.a])), w = n.a === v ? n.b : n.a, d2 = unit(sub(g.v[w], g.v[v])), k = dot(d1, d2); if (k < Math.cos(31 * Math.PI / 180) || k > 1 - 1e-9 || got.has(ek(n.a, n.b))) continue; got.add(ek(n.a, n.b)); out.push(n); st.push([n, w]); }
  return out.length > 4 ? out : [e];
}
/** A face faz parte de uma superfície curva (lateral de cilindro)? */
export function curved(g, i) { const N = normal(g, g.f[i]); for (const e of edges(g).values()) if (e.f.includes(i) && e.f.length === 2) { const o = e.f[0] === i ? e.f[1] : e.f[0], c = dot(N, normal(g, g.f[o])); if (c > COS && c < 1 - 1e-7) return true; } return false; }

/* ---------- limpeza ---------- */
function compact(g) { const m = new Map(), v = [], id = i => { if (!m.has(i)) { m.set(i, v.length); v.push(rnd(g.v[i])); } return m.get(i); }; const f = g.f.map(x => ({ l: x.l.map(L => L.map(id)), s: x.s ? 1 : 0 })), e = g.e.map(([a, b]) => [id(a), id(b)]); return { v, f, e }; }
function weld(g) { const m = new Map(), C = 2e-4, id = g.v.map((p, i) => { // pontos a menos de 0,0001 mm viram um só, mesmo na divisa entre duas células
    const c = p.map(x => Math.floor(x / C)), s = p.map((x, k) => x / C - c[k] < .5 ? -1 : 1); for (let q = 0; q < 8; q++) for (const j of m.get(c.map((x, k) => q >> k & 1 ? x + s[k] : x).join()) || []) { const o = g.v[j]; if (Math.abs(o[0] - p[0]) < 1e-4 && Math.abs(o[1] - p[1]) < 1e-4 && Math.abs(o[2] - p[2]) < 1e-4) return j; }
    const k = c.join(); if (m.has(k)) m.get(k).push(i); else m.set(k, [i]); return i; }); const L2 = L => { const o = L.map(i => id[i]); return o.filter((x, i) => x !== o[(i + 1) % o.length]); }; const seen = new Set(); g = { v: g.v, f: g.f.map(f => ({ l: f.l.map(L2).filter(L => L.length > 2), s: f.s })).filter(f => f.l.length), e: g.e.map(([a, b]) => [id[a], id[b]]).filter(([a, b]) => a !== b && !seen.has(ek(a, b)) && seen.add(ek(a, b))) }; const E = edges({ ...g, e: [] }); g.e = g.e.filter(([a, b]) => !E.has(ek(a, b))); return g; }
/** Tira pontos que sobraram no meio de uma linha reta. */
function heal(g) {
  for (let again = true; again;) {
    again = false; const nb = new Map(); for (const e of edges(g).values()) { nb.set(e.a, [...(nb.get(e.a) || []), e.b]); nb.set(e.b, [...(nb.get(e.b) || []), e.a]); }
    const kill = new Set(); for (const [i, n] of nb) if (n.length === 2 && !kill.has(n[0]) && !kill.has(n[1])) { const a = sub(g.v[i], g.v[n[0]]), b = sub(g.v[n[1]], g.v[i]), la = len(a), lb = len(b); if (dot(a, b) > 0 && len(cross(a, b)) / (la + lb) < 1e-5 && !nb.get(n[0]).includes(n[1])) kill.add(i); }
    if (kill.size) { again = true; const ne = []; for (const i of kill) { const L = g.e.filter(x => x.includes(i)); if (L.length === 2) ne.push([i, L.map(x => x[0] === i ? x[1] : x[0])]); }
      g = { v: g.v, f: g.f.map(f => ({ l: f.l.map(L => L.filter(i => !kill.has(i))).filter(L => L.length > 2), s: f.s })), e: g.e.filter(x => !kill.has(x[0]) && !kill.has(x[1])).concat(ne.map(x => x[1])) }; }
  }
  return g;
}

/* ---------- sólido ---------- */
export const hasSolid = g => g.f.some(f => f.s);
function mesh(g, labels, at = g.v) { // labels: rótulo por face do sólido
  const m = new Map(), V = [], T = [], F = [], id = i => { if (!m.has(i)) { m.set(i, V.length / 3); V.push(...at[i]); } return m.get(i); };
  g.f.forEach((f, i) => { if (f.s) for (const t of tris(g, f)) { T.push(...t.map(id)); F.push(labels ? labels[i] : i); } }); const o = Man.reserveIDs(1);
  return new W.Mesh64({ numProp: 3, vertProperties: new Float64Array(V), triVerts: new Uint32Array(T), runIndex: new Uint32Array([0, T.length]), runOriginalID: new Uint32Array([o]), faceID: new Uint32Array(F) });
}
export function solid(g) {
  const P = partes(g).filter(p => p.vol > 0); if (P.length > 1 && P.some((a, i) => P.some((b, j) => j > i && [0, 1, 2].every(k => a.lo[k] <= b.hi[k] && b.lo[k] <= a.hi[k])))) { const L = P.map(p => { const m = new Man(mesh(recorte(g, p.ids))); keep(m); return m; }), u = Man.union(L); keep(u); return u; }
  const m = new Man(mesh(g)); keep(m); return m;
}
/** Partes que não se tocam. Um vazio interno conta como parte de quem está em volta. */
export function partes(g) {
  const at = new Map(), out = []; g.f.forEach(f => f.l.flat().forEach(i => at.set(i, -1))); g.e.forEach(e => e.forEach(i => at.set(i, -1)));
  for (const i of at.keys()) { if (at.get(i) >= 0) continue; const ids = whole(g, [i]), k = out.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; ids.forEach(j => { at.set(j, k); for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], g.v[j][c]); hi[c] = Math.max(hi[c], g.v[j][c]); } }); out.push({ ids, lo, hi, vol: 0, cheio: false }); }
  g.f.forEach(f => { if (!f.s) return; const p = out[at.get(f.l[0][0])]; p.cheio = true; for (const t of tris(g, f)) { const [a, b, c] = t.map(i => g.v[i]); p.vol += dot(a, cross(b, c)) / 6; } });
  const bom = out.filter(p => !(p.cheio && p.vol < 0)); for (const v of out) if (v.cheio && v.vol < 0) { let d = null; for (const p of bom) if ([0, 1, 2].every(k => p.lo[k] <= v.lo[k] && p.hi[k] >= v.hi[k]) && (!d || p.vol < d.vol)) d = p; if (d) { d.ids = d.ids.concat(v.ids); d.vol += v.vol; } else bom.push(v); } return bom;
}
/** Só estas partes, num desenho próprio. */
/** Leva os pontos dos cortes para as novas posições v (mesma numeração). */
export function levaC(g, v) { if (!g.c) return undefined; const m = marcados(g); return g.c.map((l, k) => { const n = [...new Set(m[k].flat())]; return n.length ? n.map(i => v[i].slice()) : l; }); }
/** Leva as linhas com acabamento para as novas posições v (mesma numeração). */
export function levaB(g, v) { if (!g.b) return undefined; const H = new Map(), C = 4e-3; g.v.forEach((p, i) => { const k = p.map(x => Math.floor(x / C)).join(); (H.get(k) || H.set(k, []).get(k)).push(i); }); const acha = p => { const c = p.map(x => Math.floor(x / C)), q = p.map((x, k) => x / C - c[k] < .5 ? -1 : 1); for (let b = 0; b < 8; b++) for (const i of H.get(c.map((x, k) => b >> k & 1 ? x + q[k] : x).join()) || []) if (len(sub(g.v[i], p)) < 2e-3) return v[i].slice(); return p; }; return g.b.map(t => ({ ...t, l: t.l.map(e => e.map(acha)) })); }
/** A repetição acompanha estes pontos? */
export const comR = (g, ids) => !!g.r && (s => g.v.some((p, i) => s.has(i) && len(sub(p, g.r.p)) < 2e-3))(new Set(ids));
export const recorte = (g, ids) => { const s = new Set(ids), m = new Map(), v = [], id = i => { if (!m.has(i)) { m.set(i, v.length); v.push(g.v[i].slice()); } return m.get(i); }; return { f: g.f.filter(f => s.has(f.l[0][0])).map(f => ({ l: f.l.map(L => L.map(id)), s: f.s })), e: g.e.filter(e => s.has(e[0])).map(e => e.map(id)), v, ...(comR(g, ids) ? { r: g.r } : {}), ...(g.c ? { c: g.c } : {}), ...(g.b ? { b: g.b } : {}) }; };
export const desloca = (g, ids, d) => { const s = new Set(ids); const nv = g.v.map((p, i) => s.has(i) ? add(p, d) : p); return { ...g, ...(g.c ? { c: levaC(g, nv) } : {}), ...(g.b ? { b: levaB(g, nv) } : {}), ...(comR(g, ids) ? { r: { ...g.r, o: add(g.r.o, d), p: add(g.r.p, d) } } : {}), v: g.v.map((p, i) => s.has(i) ? add(p, d) : p) }; };
export const soma = (g, h) => { const k = g.v.length; return { v: g.v.concat(h.v), f: g.f.concat(h.f.map(f => ({ l: f.l.map(L => L.map(i => i + k)), s: f.s }))), e: g.e.concat(h.e.map(e => e.map(i => i + k))), ...(g.r ? { r: g.r } : {}), ...(g.c || h.c ? { c: [...(g.c || []), ...(h.c || [])] } : {}), ...(g.b || h.b ? { b: [...(g.b || []), ...(h.b || [])] } : {}) }; };
const valid = m => m.status() === 'NoError' && m.volume() > 1e-6;
/** Volta da malha para faces planas. Triângulos com o mesmo rótulo, vizinhos e no mesmo plano viram uma face só. */
function fromMan(m) {
  const k = m.getMesh64(), S = k.numProp, T = k.triVerts, n = T.length / 3, root = Array.from({ length: k.vertProperties.length / S }, (_, i) => i); if (k.mergeFromVert) for (let i = 0; i < k.mergeFromVert.length; i++) root[k.mergeFromVert[i]] = k.mergeToVert[i];
  const v = root.map((_, i) => [k.vertProperties[i * S], k.vertProperties[i * S + 1], k.vertProperties[i * S + 2]]), t = Array.from({ length: n * 3 }, (_, i) => root[Number(T[i])]), tw = new Map(), nx = h => h % 3 === 2 ? h - 2 : h + 1; for (let h = 0; h < n * 3; h++) tw.set(t[h] + ',' + t[nx(h)], h);
  const twin = h => tw.get(t[nx(h)] + ',' + t[h]), N = Array.from({ length: n }, (_, i) => cross(sub(v[t[i * 3 + 1]], v[t[i * 3]]), sub(v[t[i * 3 + 2]], v[t[i * 3]]))), grp = new Int32Array(n).fill(-1), f = [];
  const lab = i => Number(k.faceID[i]);
  for (let i = 0, c = 0; i < n; i++) { if (grp[i] >= 0) continue; grp[i] = c; const st = [i], all = [i]; while (st.length) { const a = st.pop(); for (let j = 0; j < 3; j++) { const o = twin(a * 3 + j); if (o === undefined) continue; const b = o / 3 | 0; if (grp[b] < 0 && lab(b) === lab(i)) { grp[b] = c; st.push(b); all.push(b); } } }
    const used = new Set(), Ls = []; for (const a of all) for (let j = 0; j < 3; j++) { const h0 = a * 3 + j; if (used.has(h0) || grp[twin(h0) / 3 | 0] === c) continue; const L = []; let h = h0, lim = n * 3 + 5; do { used.add(h); L.push(t[h]); h = nx(h); while (grp[twin(h) / 3 | 0] === c) h = nx(twin(h)); } while (h !== h0 && lim-- > 0); Ls.push(L); }
    const nn = unit(all.reduce((s, a) => add(s, N[a]), [0, 0, 0])), P = { ...axes(nn), o: v[t[i * 3]] }; Ls.sort((a, b) => area2(b.map(x => to2(P, v[x]))) - area2(a.map(x => to2(P, v[x])))); if (Ls.length) f.push({ l: Ls, s: 1 }); c++; }
  return { v, f, e: [] };
}
const join = (a, b) => { const o = a.v.length, m = i => i + o; return { v: a.v.concat(b.v), f: a.f.concat(b.f.map(f => ({ l: f.l.map(L => L.map(m)), s: f.s }))), e: a.e.concat(b.e.map(x => x.map(m))) }; };
export const tidy = g => compact(heal(weld(g)));

/* ---------- desenhar e apagar: refaz as faces de um plano ---------- */
function splitAll(g, P, segs) { // corta todas as linhas do plano onde se cruzam; devolve as novas já cortadas
  const v = g.v.slice(), at = p => { for (let i = 0; i < v.length; i++) if (Math.abs(v[i][0] - p[0]) < 1e-4 && Math.abs(v[i][1] - p[1]) < 1e-4 && Math.abs(v[i][2] - p[2]) < 1e-4) return i; v.push(p); return v.length - 1; };
  const S = []; for (const e of edges(g).values()) if (onPlane(P, v[e.a]) && onPlane(P, v[e.b])) S.push({ a: e.a, b: e.b, old: 1 }); for (const [p, q] of segs) { const a = at(p), b = at(q); if (a !== b) S.push({ a, b }); }
  const q = S.map(s => [to2(P, v[s.a]), to2(P, v[s.b])]), cuts = S.map(() => []), T = 1e-4;
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const [a, b] = q[i], [c, d] = q[j]; if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) - T || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) - T || Math.max(a[1], b[1]) < Math.min(c[1], d[1]) - T || Math.max(c[1], d[1]) < Math.min(a[1], b[1]) - T) continue;
    const on = (p, x, y) => { const dx = y[0] - x[0], dy = y[1] - x[1], L = Math.hypot(dx, dy), t = ((p[0] - x[0]) * dx + (p[1] - x[1]) * dy) / L; return t > T && t < L - T && Math.abs((p[0] - x[0]) * dy - (p[1] - x[1]) * dx) / L < T; };
    let touch = false; for (const k of ['a', 'b']) { if (on(to2(P, v[S[j][k]]), a, b)) { cuts[i].push(S[j][k]); touch = true; } if (on(to2(P, v[S[i][k]]), c, d)) { cuts[j].push(S[i][k]); touch = true; } } if (touch || [S[j].a, S[j].b].some(x => x === S[i].a || x === S[i].b)) continue;
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], D = r[0] * s[1] - r[1] * s[0]; if (Math.abs(D) < 1e-12) continue; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / D, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / D; if (t > 0 && t < 1 && u > 0 && u < 1) { const x = at(to3(P, [a[0] + r[0] * t, a[1] + r[1] * t])); cuts[i].push(x); cuts[j].push(x); }
  }
  const path = i => { const s = S[i], o = v[s.a]; return [s.a, ...[...new Set(cuts[i])].filter(x => x !== s.a && x !== s.b).sort((x, y) => len(sub(v[x], o)) - len(sub(v[y], o))), s.b]; }, map = new Map(), fresh = new Set(), all = new Map();
  S.forEach((s, i) => { const p = path(i); if (s.old && p.length > 2) map.set(ek(s.a, s.b), p); for (let k = 1; k < p.length; k++) { const y = ek(p[k - 1], p[k]); all.set(y, [p[k - 1], p[k]]); if (!s.old) fresh.add(y); else fresh.delete(y); } }); S.forEach((s, i) => { if (s.old) { const p = path(i); for (let k = 1; k < p.length; k++) fresh.delete(ek(p[k - 1], p[k])); } });
  const f = g.f.map(x => ({ s: x.s, l: x.l.map(L => L.flatMap((a, i) => { const b = L[(i + 1) % L.length], p = map.get(ek(a, b)); return !p ? [a] : a === p[0] ? p.slice(0, -1) : p.slice(1).reverse(); })) })), e = g.e.flatMap(([a, b]) => { const p = map.get(ek(a, b)) || [a, b]; return p.slice(1).map((x, i) => [p[i], x]); });
  return { g: { v, f, e }, all, fresh };
}
/** all = linhas do plano que continuam; fresh = as recém-desenhadas. Uma região vira face se já era coberta ou se uma linha nova a fechou. */
function reface(g, P, all, fresh) {
  const old = g.f.map((f, i) => ({ f, i })).filter(({ f }) => f.l[0].every(i => onPlane(P, g.v[i])) && Math.abs(dot(normal(g, f), P.n)) > .999), q = i => to2(P, g.v[i]);
  const O = old.map(o => ({ ...o, Ls: o.f.l.map(L => L.map(q)), pt: innerPt(g, o.f, planeOf(g, o.f)), A: Math.abs(faceArea(g, o.f)), up: dot(normal(g, o.f), P.n) > 0 })); O.forEach(o => { o.pt = to2(P, to3(planeOf(g, o.f), o.pt)); });
  let E = [...all.values()], cyc, cid;
  for (;;) { // ciclos mínimos do desenho; linhas com o mesmo ciclo dos dois lados são pontas soltas
    const nb = new Map(); for (const [a, b] of E) { nb.set(a, [...(nb.get(a) || []), b]); nb.set(b, [...(nb.get(b) || []), a]); } for (const [i, L] of nb) { const c = q(i); L.sort((x, y) => { const a = q(x), b = q(y); return Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]); }); }
    cyc = []; cid = new Map(); for (const [a0, b0] of E.flatMap(([a, b]) => [[a, b], [b, a]])) { if (cid.has(a0 + '>' + b0)) continue; const L = []; let a = a0, b = b0; do { cid.set(a + '>' + b, cyc.length); L.push(a); const n = nb.get(b), i = n.indexOf(a), c = n[(i - 1 + n.length) % n.length]; a = b; b = c; } while (a !== a0 || b !== b0); cyc.push(L); }
    const k = E.filter(([a, b]) => cid.get(a + '>' + b) !== cid.get(b + '>' + a)); if (k.length === E.length) break; E = k;
  }
  const A = cyc.map(L => area2(L.map(q))), reg = cyc.map((L, i) => ({ L, A: A[i], h: [] })).filter(r => r.A > 1e-7); cyc.forEach((L, i) => { if (A[i] > -1e-7) return; const s = new Set(L); let best = null; for (const r of reg) { if (r.A <= -A[i] + 1e-7) continue; const Rl = r.L.map(q), p = L.find(x => !r.L.includes(x)); if (p === undefined || !inside([Rl], q(p)) || r.L.every(x => s.has(x))) continue; if (!best || r.A < best.A) best = r; } if (best) best.h.push(L); });
  const gone = new Set(old.map(o => o.i)), f = g.f.filter((_, i) => !gone.has(i));
  for (const r of reg) {
    const x = { l: [r.L, ...r.h], s: 0 }, Ls = x.l.map(L => L.map(q)), ar = r.A + r.h.reduce((s, L) => s + area2(L.map(q)), 0), pt = innerPt(g, x, P); let src = O.find(o => inside(o.Ls, pt)); const cov = O.filter(o => inside(Ls, o.pt)).reduce((s, o) => s + o.A, 0);
    if (!fresh) { if (Math.abs(cov - ar) > Math.max(1e-4, ar * 1e-5)) continue; src = src || O.find(o => inside(Ls, o.pt)); if (!src) continue; } else if (!src && !r.L.some((a, i) => fresh.has(ek(a, r.L[(i + 1) % r.L.length])))) continue;
    if (src) { x.s = src.f.s; if (!src.up) x.l = x.l.map(L => L.slice().reverse()); } f.push(x);
  }
  const has = edges({ v: g.v, f, e: [] }), inP = new Set(all.keys()), loose = g.e.filter(([a, b]) => !has.has(ek(a, b)) && !inP.has(ek(a, b))); for (const [k, e] of all) if (!has.has(k)) loose.push(e); return { v: g.v, f, e: loose };
}
export function draw(g, P, segs) { const r = splitAll(g, P, segs); const h = tidy(reface(r.g, P, r.all, r.fresh)); if (hasSolid(g)) check(h); return h; }
/** A linha pode ser apagada? Quinas do sólido não podem. */
export const erasable = (g, e) => { const s = e.f.filter(i => g.f[i].s); return !s.length || s.length === 2 && dot(normal(g, g.f[s[0]]), normal(g, g.f[s[1]])) > 1 - 1e-6; };
export function erase(g, list) {
  const E = edges(g), N = g.f.map(f => normal(g, f)), del = new Set(list.map(e => ek(e.a, e.b)));
  for (const k of del) { const e = E.get(k); if (!e) continue; const s = e.f.filter(i => g.f[i].s); if (s.length && !(s.length === 2 && dot(N[s[0]], N[s[1]]) > 1 - 1e-6)) throw new Aviso('Esta linha é uma quina da peça. Só dá para apagar linhas que dividem uma mesma face.'); }
  const planes = []; for (const k of del) for (const i of E.get(k)?.f || []) { const P = planeOf(g, g.f[i]); if (!planes.some(Q => Math.abs(dot(Q.n, P.n)) > .99999 && onPlane(Q, P.o))) planes.push(P); }
  const cut = [...del].map(k => E.get(k)).filter(Boolean).map(e => [g.v[e.a], g.v[e.b]]), out = (v, a, b) => { const m = add(v[a], sub(v[b], v[a]), .5); return cut.some(([p, q]) => { const d = sub(q, p), t = dot(sub(m, p), d) / dot(d, d); return t > 0 && t < 1 && len(sub(m, add(p, d, t))) < 1e-4; }); };
  let h = { v: g.v, f: g.f, e: g.e.filter(([a, b]) => !del.has(ek(a, b))) };
  for (const P of planes) { const r = splitAll(h, P, []); for (const [k, [a, b]] of r.all) if (out(r.g.v, a, b)) r.all.delete(k); h = reface(r.g, P, r.all, null); }
  if (planes.length > 1) h.f = h.f.filter(f => f.s || !f.l.some(L => L.some((a, i) => out(h.v, a, L[(i + 1) % L.length]))));
  h = tidy(h); if (hasSolid(g)) check(h); return h;
}
export const dropFace = (g, i) => { if (g.f[i].s) throw new Aviso('Esta face fecha a peça e não pode ser apagada. Para abrir um vão, empurre a face para dentro.'); const old = edges(g), h = { v: g.v, f: g.f.filter((_, k) => k !== i), e: g.e.slice() }, has = edges(h); for (const [k, e] of old) if (!has.has(k)) h.e.push([e.a, e.b]); return tidy(h); };
/** Monta o sólido; forma impossível vira aviso, nunca erro solto. */
const make = k => { try { return new Man(k); } catch (e) { throw new Aviso('Não dá para montar a peça assim. Nada foi alterado.'); } };
function check(g) { const m = make(mesh(g)); const ok = valid(m); m.delete(); if (!ok) throw new Aviso('Este movimento deixaria a peça impossível de fabricar. Nada foi alterado.'); }

/* ---------- puxar e empurrar ---------- */
/** Leva os pontos para um sistema em que a face é horizontal e alinha valores quase iguais: sem isso, peças inclinadas deixam lascas. */
function aligned(g, F, extra, A) {
  const N = A ? A.N : normal(g, F), Lp = F.l[0]; let U = null, m = 0; Lp.forEach((a, k) => { const d = sub(g.v[Lp[(k + 1) % Lp.length]], g.v[a]); if (len(d) > m) { m = len(d); U = d; } }); if (A) U = A.U; U = unit(sub(U, N.map(x => x * dot(U, N)))); const V = cross(N, U), o = A ? A.o : g.v[Lp[0]];
  const q = extra.map(p => { const d = sub(p, o); return [dot(d, U), dot(d, V), dot(d, N)]; });
  for (let c = 0; c < 3; c++) { const s = q.map((_, i) => i).sort((a, b) => q[a][c] - q[b][c]); let ref = null, prev = -1e99; for (const i of s) { const x = q[i][c]; if (x - prev > 2e-5) ref = Math.abs(x - Math.round(x * 1e3) / 1e3) < 1e-5 ? Math.round(x * 1e3) / 1e3 : x; prev = x; q[i][c] = ref; } }
  return { q, back: p => add(add(add(o, U, p[0]), V, p[1]), N, p[2]) };
}
/** Puxa (d > 0) ou empurra (d < 0) uma face plana. A parede vizinha no mesmo plano cresce junto, sem criar emenda. */
export function push(g, i, d) {
  if (Math.abs(d) < 1e-4) return g; const F = g.f[i], N = normal(g, F), E = edges(g), solidF = !!F.s; if (solidF && curved(g, i)) throw new Aviso('Esta é uma superfície curva. Puxe uma face plana.');
  const labels = g.f.map((_, k) => k), base = g.f.length + 1, loops = F.l, up = d > 0;
  // prisma da face até a nova posição
  const flat = F.l.flat(), n = flat.length, pv = flat.map(k => g.v[k]).concat(flat.map(k => add(g.v[k], N, d))), T = [], L = [], P = planeOf(g, F), al = aligned(g, F, g.v.concat(pv)), gv = al.q.slice(0, g.v.length), qv = al.q.slice(g.v.length), idx = new Map(flat.map((k, j) => [k, j]));
  for (const t of tris(g, F, P)) { const [a, b, c] = t.map(k => idx.get(k)); if (up) { T.push(a, c, b, a + n, b + n, c + n); } else { T.push(a, b, c, a + n, c + n, b + n); } L.push(base, i); }
  let o = 0, w = base + 1; for (const lp of loops) { for (let k = 0; k < lp.length; k++) { const a = o + k, b = o + (k + 1) % lp.length, e = E.get(ek(lp[k], lp[(k + 1) % lp.length])), wn = unit(cross(sub(pv[b], pv[a]), N)); let lb = w++; if (solidF && up) for (const x of e.f) if (x !== i && g.f[x].s && Math.abs(dot(normal(g, g.f[x]), wn)) > 1 - 1e-7) lb = x; if (up) T.push(a, b, b + n, a, b + n, a + n); else T.push(a, b + n, b, a, a + n, b + n); L.push(lb, lb); } o += lp.length; }
  if (new Set(flat).size !== n) throw new Aviso('Esta face encosta nela mesma num ponto. Separe o contorno antes de puxar.');
  const id = Man.reserveIDs(1), prism = make(new W.Mesh64({ numProp: 3, vertProperties: new Float64Array(qv.flat()), triVerts: new Uint32Array(T), runIndex: new Uint32Array([0, T.length]), runOriginalID: new Uint32Array([id]), faceID: new Uint32Array(L) })); let S = null, r = null;
  try {
    if (hasSolid(g)) { S = make(mesh(g, labels, gv)); r = solidF && !up ? S.subtract(prism) : S.add(prism); } else r = prism; if (r.isEmpty()) throw new Aviso('Empurrar tudo isso faria a peça sumir. Nada foi alterado.'); if (!valid(r)) throw new Aviso('Não consegui montar esta forma. Nada foi alterado.');
    const body = fromMan(r); body.v = body.v.map(al.back); const rest = { v: g.v, f: g.f.filter((f, k) => !f.s && k !== i), e: g.e.filter(([a, b]) => !(onPlane(P, g.v[a]) && onPlane(P, g.v[b]) && inside(F.l.map(x => x.map(k => to2(P, g.v[k]))), to2(P, add(g.v[a], sub(g.v[b], g.v[a]), .5))))) }; const out = tidy(join(body, rest)); check(out); return out;
  } finally { for (const m of new Set([prism, S, r])) if (m) try { m.delete(); } catch (e) { /* já liberado */ } }
}

/* ---------- mover ponta, linha ou face ---------- */
export function move(g, ids, d, final = true) {
  const varios = d instanceof Map; if (!varios && len(d) < 1e-6) return g; const set = new Set(ids), v = g.v.map((p, i) => set.has(i) ? add(p, varios ? d.get(i) : d) : p), f = [];
  for (const x of g.f) { const all = x.l.flat(); if (!all.some(i => set.has(i))) { f.push(x); continue; } const h = { v, f: [], e: [] }, P = planeOf(h, x); if (all.every(i => onPlane(P, v[i])) && Math.abs(faceArea(h, x)) > 1e-6) f.push(x); else for (const l of fold(v, tris(g, x))) f.push({ l, s: x.s }); } // face que entorta é dobrada em triângulos
  let h = { v, f, e: g.e }; const c = levaC(g, v), b = levaB(g, v), sai = x => c || b ? { ...x, ...(c ? { c } : {}), ...(b ? { b } : {}) } : x; if (!final) return sai(h);
  const near = [...edges(h).values()].some(e => len(sub(h.v[e.a], h.v[e.b])) < 1e-3) || h.f.some(x => Math.abs(faceArea(h, x)) < 1e-6);
  if (near) h = rebuild(h); h = tidy(h); if (hasSolid(g)) { if (!hasSolid(h)) throw new Aviso('Este movimento achataria a peça. Nada foi alterado.'); check(h); } return sai(h);
}
/** Triângulos de uma face dobrada: os que continuaram no mesmo plano voltam a ser uma face só. */
function fold(v, T) {
  const N = T.map(t => unit(cross(sub(v[t[1]], v[t[0]]), sub(v[t[2]], v[t[0]])))), at = new Map(); T.forEach((t, i) => t.forEach((a, k) => at.set(a + ',' + t[(k + 1) % 3], i))); const grp = T.map(() => -1), out = [];
  T.forEach((_, i) => { if (grp[i] >= 0) return; grp[i] = i; const all = [i]; for (const a of all) T[a].forEach((x, k) => { const b = at.get(T[a][(k + 1) % 3] + ',' + x); if (b !== undefined && grp[b] < 0 && dot(N[i], N[b]) > 1 - 1e-9) { grp[b] = i; all.push(b); } });
    const nx = new Map(); let pinch = false; for (const a of all) T[a].forEach((x, k) => { const y = T[a][(k + 1) % 3], b = at.get(y + ',' + x); if (b === undefined || grp[b] !== i) { if (nx.has(x)) pinch = true; nx.set(x, y); } }); if (pinch) return all.forEach(a => out.push([T[a]]));
    const Ls = []; while (nx.size) { const s = nx.keys().next().value, L = []; let c = s; do { L.push(c); const n = nx.get(c); nx.delete(c); c = n; } while (c !== s && nx.has(c)); Ls.push(L); } const P = { ...axes(N[i]), o: v[T[i][0]] }; Ls.sort((x, y) => area2(y.map(k => to2(P, v[k]))) - area2(x.map(k => to2(P, v[k])))); out.push(Ls); });
  return out;
}
function rebuild(g) { // pontos que se encontraram: solda e deixa o motor de sólidos refazer
  const T = [], lab = []; g.f.forEach((f, i) => { if (f.s) { let t; try { t = tris(g, f); } catch (e) { t = []; } t.forEach(x => { T.push(x); lab.push(i); }); } }); const key = new Map(), V = [], id = i => { const k = g.v[i].map(x => Math.round(x * 500)).join(); if (!key.has(k)) { key.set(k, V.length / 3); V.push(...g.v[i]); } return key.get(k); }, U = [], L = [];
  T.forEach((t, i) => { const [a, b, c] = t.map(id); if (a !== b && b !== c && a !== c) { U.push(a, b, c); L.push(lab[i]); } }); let m; try { m = new Man(new W.Mesh64({ numProp: 3, vertProperties: new Float64Array(V), triVerts: new Uint32Array(U), runIndex: new Uint32Array([0, U.length]), runOriginalID: new Uint32Array([Man.reserveIDs(1)]), faceID: new Uint32Array(L) })); if (!valid(m)) throw 0; } catch (e) { throw new Aviso('Este movimento deixaria a peça impossível de fabricar. Nada foi alterado.'); } const b = fromMan(m); m.delete(); return join(b, { v: g.v, f: g.f.filter(f => !f.s), e: g.e });
}

/** Qualquer sólido vira modelo livre: cada plano, uma face. */
export function fromSolid(m) {
  const k = m.getMesh64(), n = k.triVerts.length / 3; if (n > 6000) throw new Aviso('Esta peça tem detalhes demais (como roscas) para virar desenho livre.'); const S = k.numProp, p = i => { const a = Number(k.triVerts[i]) * S; return [k.vertProperties[a], k.vertProperties[a + 1], k.vertProperties[a + 2]]; }, lab = new Uint32Array(n), pl = []; for (let i = 0; i < n; i++) { const a = p(i * 3), N = unit(cross(sub(p(i * 3 + 1), a), sub(p(i * 3 + 2), a))), d = dot(N, a); let j = pl.findIndex(q => dot(q.N, N) > 1 - 1e-7 && Math.abs(q.d - d) < 1e-3); if (j < 0) { j = pl.length; pl.push({ N, d }); } lab[i] = j; }
  const g = fromMan({ getMesh64: () => ({ numProp: S, vertProperties: k.vertProperties, triVerts: k.triVerts, mergeFromVert: k.mergeFromVert, mergeToVert: k.mergeToVert, faceID: lab }) }), r = tidy(g); check(r); return r;
}
/** Folhas (faces sem volume) dos dois lados, para mostrar na cena. */
export function sheets(g) { const pos = [], nor = []; for (const f of g.f) if (!f.s) { const N = normal(g, f); for (const [a, b, c] of tris(g, f)) { pos.push(...g.v[a], ...g.v[b], ...g.v[c], ...g.v[a], ...g.v[c], ...g.v[b]); for (let i = 0; i < 3; i++) nor.push(...N); for (let i = 0; i < 3; i++) nor.push(-N[0], -N[1], -N[2]); } } return pos.length ? { pos, nor } : null; }
/** Perfil livre nunca volta para trás: x só diminui e y só aumenta. */
export const monot = p => { let x = 1, y = 0; return p.map(q => { x = Math.min(x, q[0]); y = Math.max(y, q[1]); return [x, y]; }); };
/** Confere um desenho vindo de arquivo. */
export function cleanG(g) {
  const bad = () => { throw new Error('desenho'); }; if (!g || !Array.isArray(g.v) || !Array.isArray(g.f) || !Array.isArray(g.e) || g.v.length > 20000 || g.f.length > 20000) bad(); const v = g.v.map(p => { if (!Array.isArray(p) || p.length !== 3 || !p.every(x => Number.isFinite(x) && Math.abs(x) < 1e6)) bad(); return p.slice(); }), ok = i => Number.isInteger(i) && i >= 0 && i < v.length;
  const r = { v, f: g.f.map(f => { if (!Array.isArray(f?.l) || !f.l.length || !f.l.every(L => Array.isArray(L) && L.length > 2 && L.every(ok))) bad(); return { l: f.l.map(L => L.slice()), s: f.s ? 1 : 0 }; }), e: g.e.map(e => { if (!Array.isArray(e) || e.length !== 2 || !e.every(ok)) bad(); return e.slice(); }) }; { const R = g.r, p3 = p => Array.isArray(p) && p.length === 3 && p.every(x => Number.isFinite(x) && Math.abs(x) < 1e6); if (R && typeof R === 'object' && ['v', 'l'].includes(R.t) && p3(R.o) && p3(R.a) && len(R.a) > 1e-3 && p3(R.p) && Number.isInteger(R.q) && R.q > 1 && R.q <= 200) { r.r = { t: R.t, o: R.o.slice(), a: R.t === 'v' ? unit(R.a) : R.a.slice(), q: R.q, k: Number.isInteger(R.k) && R.k >= 0 && R.k <= 100 ? R.k : 1, p: R.p.slice() }; if (p3(R.u) && len(R.u) > .5) r.r.u = unit(R.u); if (r.r.u && Number.isFinite(R.R) && R.R > 0 && R.R < 1e6) r.r.R = R.R; } } if (Array.isArray(g.c)) { const c = g.c.slice(0, 200).filter(l => Array.isArray(l) && l.length < 5000 && l.every(p => Array.isArray(p) && p.length === 3 && p.every(x => Number.isFinite(x) && Math.abs(x) < 1e6))).map(l => l.map(p => p.slice())); if (c.length) r.c = c; } if (Array.isArray(g.b)) { const p3 = p => Array.isArray(p) && p.length === 3 && p.every(x => Number.isFinite(x) && Math.abs(x) < 1e6), n = (x, d) => Number.isFinite(x) && x >= 0 && x < 1e4 ? x : d, b = g.b.slice(0, 100).filter(t => t && ['red', 'oval', 'cha', 'con', 'deg', 'mol', 'fil', 'liv'].includes(t.k) && Array.isArray(t.l) && t.l.length < 3000 && t.l.every(e => Array.isArray(e) && e.length === 2 && e.every(p3))).map(t => ({ k: t.k, a: n(t.a, 1), b: n(t.b, 1), ...(t.sep ? { sep: 1 } : {}), ...(t.inv ? { inv: 1 } : {}), ...(t.cv ? { cv: 1 } : {}), ...(Array.isArray(t.pts) ? { pts: monot(t.pts.slice(0, 12).filter(p => Array.isArray(p) && p.length === 2 && p.every(x => Number.isFinite(x) && x >= 0 && x <= 1))) } : {}), l: t.l.map(e => e.map(p => p.slice())) })); if (b.length) r.b = b; } if (hasSolid(r)) check(r); return r;
}
/** Todos os pontos ligados à seleção: o objeto inteiro. */
export function whole(g, ids) { const nb = new Map(), link = L => L.forEach(i => { (nb.get(i) || nb.set(i, new Set()).get(i)).add(L[0]); (nb.get(L[0]) || nb.set(L[0], new Set()).get(L[0])).add(i); }); g.f.forEach(f => link(f.l.flat())); g.e.forEach(link); const s = new Set(ids), st = [...s]; while (st.length) for (const x of nb.get(st.pop()) || []) if (!s.has(x)) { s.add(x); st.push(x); } return [...s]; }
/** Apaga tudo que usa estes pontos (sempre um objeto inteiro). */
export const drop = (g, ids) => { const s = new Set(ids); return tidy({ v: g.v, f: g.f.filter(f => !f.l[0].some(i => s.has(i))), e: g.e.filter(e => !s.has(e[0])) }); };
/** Linhas paralelas ao contorno da face. d > 0 vai para dentro; d < 0, para fora. */
export function paralela(g, i, d) {
  const F = g.f[i]; if (F.s && curved(g, i)) throw new Aviso('Esta é uma superfície curva. Use uma face plana.'); const P = planeOf(g, F), Ls = F.l.map(L => L.map(k => to2(P, g.v[k]))), c = new W.CrossSection(d < 0 ? [Ls[0]] : Ls, 'EvenOdd'); let o = null;
  try { o = c.offset(-d, 'Miter', 6); const R = o.toPolygons().map(L => L.filter((p, k) => { const q = L[(k + 1) % L.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2e-3; })).filter(L => L.length > 2); if (!R.length || o.area() < 1e-3) throw new Aviso('Esta distância não cabe dentro da face.'); return { P, segs: R.flatMap(L => L.map((p, k) => [to3(P, p), to3(P, L[(k + 1) % L.length])])) }; } finally { c.delete(); o?.delete(); }
}
/** Distância do ponto ao contorno de fora da face: positiva dentro, negativa fora. */
export function recuo(g, i, p) { const F = g.f[i], P = planeOf(g, F), L = F.l[0].map(k => to2(P, g.v[k])), q = to2(P, p); let m = 1e30; L.forEach((a, k) => { const b = L[(k + 1) % L.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1])); }); return inside([L], q) ? m : -m; }
export const poly = (P, c, r, n, a0 = 0) => { const q = Array.from({ length: n }, (_, i) => to3(P, [c[0] + r * Math.cos(a0 + i / n * 2 * Math.PI), c[1] + r * Math.sin(a0 + i / n * 2 * Math.PI)])); return q.map((p, i) => [p, q[(i + 1) % n]]); };
export const rect = (P, a, b) => { const q = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]].map(x => to3(P, x)); return q.map((p, i) => [p, q[(i + 1) % 4]]); };

/** Peças internas usadas pela repetição. */
export const X = { get W() { return W; }, get Man() { return Man; }, mesh, fromMan, join, aligned, make, check, valid, onPlane, inside, area2 };
