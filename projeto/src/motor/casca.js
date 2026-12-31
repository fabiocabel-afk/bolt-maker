// Peça oca: calcula o vazio de dentro, sempre à mesma distância da superfície.
import { bvh } from './bvh.js';
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tri = m => { const g = m.getMesh(), S = g.numProp, v = g.vertProperties, T = g.triVerts, p = new Float32Array(T.length * 3); for (let i = 0; i < T.length; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = v[T[i] * S + k]; return p; };
/** Forma convexa: cada plano anda e para dentro. Exato, feito pela figura dual. */
function convexa(Man, m, e) {
  const g = m.getMesh(), S = g.numProp, v = g.vertProperties, T = g.triVerts, P = new Map(), at = i => [v[i * S], v[i * S + 1], v[i * S + 2]], b = m.boundingBox(); let c = [0, 0, 0], w = 0;
  for (let i = 0; i < T.length; i += 3) { const A = at(T[i]), B = at(T[i + 1]), C = at(T[i + 2]), n = cross(sub(B, A), sub(C, A)), l = Math.hypot(...n); if (l < 1e-9) continue; const k = 1; for (let j = 0; j < 3; j++) c[j] += (A[j] + B[j] + C[j]) / 3 * l * k; w += l * k; const N = n.map(x => x / l), d = dot(N, A), key = N.map(x => Math.round(x * 2e4)).join(), o = P.get(key); if (!o || d < o.d) P.set(key, { N, d }); }
  c = c.map(x => x / w); const L = [...P.values()].map(p => ({ N: p.N, h: p.d - e - dot(p.N, c) }));
  // o centro precisa estar dentro do vazio; procura um ponto folgado
  let q = [0, 0, 0]; for (let k = 0; k < 200; k++) { let pior = null, h = 1e30; for (const p of L) { const s = p.h - dot(p.N, q); if (s < h) { h = s; pior = p; } } if (h > e * .02 + (b.max[2] - b.min[2]) * 1e-3 && k > 60) break; const st = Math.max(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) * .1 / (1 + k * .4); q = q.map((x, i) => x - pior.N[i] * st); }
  let min = 1e30; for (const p of L) { p.s = p.h - dot(p.N, q); min = Math.min(min, p.s); } if (min < 1e-3) return null;
  const D = Man.hull(L.map(p => p.N.map(x => x / p.s))), G2 = D.getMesh(), V = G2.vertProperties, S2 = G2.numProp, F = G2.triVerts, pt = i => [V[i * S2], V[i * S2 + 1], V[i * S2 + 2]], out = [];
  for (let i = 0; i < F.length; i += 3) { const A = pt(F[i]), n = cross(sub(pt(F[i + 1]), A), sub(pt(F[i + 2]), A)), d = dot(n, A); if (Math.abs(d) < 1e-14) continue; out.push(n.map((x, k) => x / d + q[k] + c[k])); }
  return out.length > 3 ? Man.hull(out) : null;
}
/** Perfil puxado reto: recua o contorno e as duas tampas. */
function perfil(m, e) {
  const V = m.volume(); for (const r of [[0, 0, 0], [0, 90, 0], [90, 0, 0]]) { const k = m.rotate(r), b = k.boundingBox(), h = b.max[2] - b.min[2], s = k.slice(b.min[2] + h * .5); if (Math.abs(s.area() * h - V) > V * 2e-5) continue; const t = k.slice(b.min[2] + h * .13); if (Math.abs(t.subtract(s).area()) > s.area() * 1e-4) continue; if (h <= 2 * e) return { nada: 1 }; const i = s.offset(-e, 'Miter', 4); if (i.isEmpty()) return { nada: 1 }; const c = i.extrude(h - 2 * e).translate([0, 0, b.min[2] + e]); return { m: r[0] ? c.rotate([-90, 0, 0]) : r[1] ? c.rotate([0, -90, 0]) : c }; } return null;
}
/** Distância até a superfície e teste de dentro ou fora, para qualquer sólido. */
export function campo(m) {
  const p = tri(m), B = bvh(p), N = B.nodes, O = B.ord, st = new Int32Array(80);
  const caixa = (n, x, y, z) => { const o = n * 8, a = Math.max(N[o] - x, 0, x - N[o + 4]), c = Math.max(N[o + 1] - y, 0, y - N[o + 5]), d = Math.max(N[o + 2] - z, 0, z - N[o + 6]); return a * a + c * c + d * d; };
  let gu = 0, gv = 0, bi = -1, bu = 0, bv = 0;
  const dt = (i, x, y, z) => { // ponto do triângulo mais perto: guarda em gu, gv
    const k = O[i] * 9, ax = p[k], ay = p[k + 1], az = p[k + 2], abx = p[k + 3] - ax, aby = p[k + 4] - ay, abz = p[k + 5] - az, acx = p[k + 6] - ax, acy = p[k + 7] - ay, acz = p[k + 8] - az, X = x - ax, Y = y - ay, Z = z - az, d1 = abx * X + aby * Y + abz * Z, d2 = acx * X + acy * Y + acz * Z; gu = gv = 0;
    if (d1 > 0 || d2 > 0) { const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz, d3 = d1 - bb, d4 = d2 - bc; if (d3 >= 0 && d4 <= d3) gu = 1; else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) gu = d1 / (d1 - d3); else { const d5 = d1 - bc, d6 = d2 - cc; if (d6 >= 0 && d5 <= d6) gv = 1; else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) gv = d2 / (d2 - d6); else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { gv = (d4 - d3) / (d4 - d3 + d5 - d6); gu = 1 - gv; } else { const q = 1 / (va + vb + vc); gu = vb * q; gv = vc * q; } } } } } }
    const a = X - abx * gu - acx * gv, c = Y - aby * gu - acy * gv, d = Z - abz * gu - acz * gv; return a * a + c * c + d * d; };
  const perto = (x, y, z, r) => { let best = r * r, sp = 0; bi = -1; st[sp++] = 0; while (sp) { const n = st[--sp]; if (caixa(n, x, y, z) >= best) continue; const o = n * 8, L = N[o + 3], c = N[o + 7]; if (c > 0) for (let i = L; i < L + c; i++) { const d = dt(i, x, y, z); if (d < best) { best = d; bi = O[i] * 9; bu = gu; bv = gv; } } else { const a = caixa(L, x, y, z), f = caixa(L + 1, x, y, z); if (a < f) { st[sp++] = L + 1; st[sp++] = L; } else { st[sp++] = L; st[sp++] = L + 1; } } } return Math.sqrt(best); };
  /** Depois de perto(): direção para fora da superfície no ponto achado, escrita em g. */
  const rumo = (x, y, z, d, dn, g) => { if (bi < 0) return false; const k = bi, e = [0, 0, 0]; for (let c = 0; c < 3; c++) { const a = p[k + c]; e[c] = [x, y, z][c] - a - bu * (p[k + 3 + c] - a) - bv * (p[k + 6 + c] - a); } if (d < 1e-5) { const u = [p[k + 3] - p[k], p[k + 4] - p[k + 1], p[k + 5] - p[k + 2]], v = [p[k + 6] - p[k], p[k + 7] - p[k + 1], p[k + 8] - p[k + 2]], n = cross(u, v), l = Math.hypot(...n) || 1; for (let c = 0; c < 3; c++) g[c] = n[c] / l; } else for (let c = 0; c < 3; c++) g[c] = e[c] / d * (dn ? -1 : 1); return true; };
  // dentro ou fora: quantas vezes uma reta para cima atravessa a pele, guardado por coluna
  const coluna = (x, y) => { const l = [], X = x + 1.37e-4, Y = y + 2.11e-4; let sp = 0; st[sp++] = 0; while (sp) { const n = st[--sp], o = n * 8; if (X < N[o] || X > N[o + 4] || Y < N[o + 1] || Y > N[o + 5]) continue; const L = N[o + 3], c = N[o + 7]; if (c > 0) for (let i = L; i < L + c; i++) { const k = O[i] * 9, ax = p[k], ay = p[k + 1], bx = p[k + 3], by = p[k + 4], cx = p[k + 6], cy = p[k + 7], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!D) continue; const u = ((X - ax) * (cy - ay) - (cx - ax) * (Y - ay)) / D, v = ((bx - ax) * (Y - ay) - (X - ax) * (by - ay)) / D; if (u >= 0 && v >= 0 && u + v <= 1) l.push(p[k + 2] + u * (p[k + 5] - p[k + 2]) + v * (p[k + 8] - p[k + 2])); } else { st[sp++] = L; st[sp++] = L + 1; } } return l; };
  const col = new Map(), par = (l, z) => { let c = 0; for (const h of l) if (h > z) c++; return !!(c & 1); }, conta = (x, y, z) => par(coluna(x, y), z), dentro = (x, y, z) => { const K = x + '_' + y; let l = col.get(K); if (!l) { l = coluna(x, y); col.set(K, l); } return par(l, z); };
  /** Depois de perto(): o ponto está dentro? Pela face mais próxima; em quina, confere com a reta. */
  const dentroP = (x, y, z) => { if (bi < 0) return dentro(x, y, z); if (bu > 1e-4 && bv > 1e-4 && bu + bv < .9999) { const k = bi, ux = p[k + 3] - p[k], uy = p[k + 4] - p[k + 1], uz = p[k + 5] - p[k + 2], vx = p[k + 6] - p[k], vy = p[k + 7] - p[k + 1], vz = p[k + 8] - p[k + 2]; return (x - p[k]) * (uy * vz - uz * vy) + (y - p[k + 1]) * (uz * vx - ux * vz) + (z - p[k + 2]) * (ux * vy - uy * vx) < 0; } const u = bi, v = bu, w = bv, r = conta(x, y, z); bi = u; bu = v; bv = w; return r; };
  return { perto, dentro, rumo, dentroP, conta };
}
/** Qualquer outra forma: distância até a superfície numa grade fina. */
function grade(Man, m, e, fina) {
  const { perto, dentro } = campo(m), b = m.boundingBox(), dm = b.max.map((v, i) => v - b.min[i]), vol = dm[0] * dm[1] * dm[2];
  const ed = Math.max(Math.min(e * .7, Math.cbrt(vol) / 22), Math.cbrt(vol / (fina ? 100000 : 24000))), R = e + ed * 2.5; return Man.levelSet(q => { const [x, y, z] = q; return dentro(x, y, z) ? perto(x, y, z, R) - e : -e - ed; }, { min: b.min.map(v => v + e * .3), max: b.max.map(v => v - e * .3) }, ed, 0, ed * .02);
}
const VIRA = { topo: [0, 0, 0], base: [180, 0, 0], frente: [-90, 0, 0], tras: [90, 0, 0], dir: [0, -90, 0], esq: [0, 90, 0] };
/** Vazio completo, já com as bocas abertas. null = a parede não cabe. */
export function vazio(Man, m, e, ab, fina = true) {
  let c, modo = 'perfil'; const p = perfil(m, e); if (p?.nada) return null; if (p) c = p.m; else if (Math.abs(m.hull().volume() - m.volume()) < m.volume() * 1e-5) { modo = 'convexa'; c = convexa(Man, m, e); } else { modo = 'grade'; c = grade(Man, m, e, fina); } if (!c || c.isEmpty() || c.status() !== 'NoError') return null;
  const b0 = m.boundingBox(), T = Math.hypot(...b0.max.map((v, i) => v - b0.min[i])); let r = c; for (const k of ab) { const R = VIRA[k]; if (!R) continue; const q = c.rotate(R), b = q.boundingBox(), z = Math.max(b.max[2] - e, (b.min[2] + b.max[2]) / 2), s = q.slice(z); if (s.isEmpty()) continue; r = r.add(s.extrude(T * 2).translate([0, 0, z]).rotate(R.map(x => -x))); }
  r.modo = modo; return r;
}
