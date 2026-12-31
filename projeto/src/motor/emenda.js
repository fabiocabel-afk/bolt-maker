// Emenda arredondada: o espaço que uma bola de raio r não alcança no canto entre duas peças é preenchido.
import { campo } from './casca.js';
/** Devolve os preenchimentos entre A e B (lista) ou null se elas não se encostam. */
export function filetes(Man, solta, A, B, r, fina, w = []) {
  const U = A.add(B), J = A.intersect(B), bx = []; if (!J.isEmpty()) for (const c of solta(J)) if (c.volume() > 1e-5) { const b = c.boundingBox(); bx.push([b.min.slice(), b.max.slice()]); }
  if (!bx.length) { const a = A.boundingBox(), b = B.boundingBox(), lo = a.min.map((v, i) => Math.max(v, b.min[i])), hi = a.max.map((v, i) => Math.min(v, b.max[i])); if (lo.some((v, i) => v > hi[i] + 1e-3)) return null; bx.push([lo, hi]); }
  // caixas vizinhas viram uma só, para o filete não ser cortado no meio
  const g1 = r * 2; for (let m = true; m;) { m = false; for (let i = 0; i < bx.length && !m; i++) for (let j = i + 1; j < bx.length; j++) if ([0, 1, 2].every(k => bx[i][0][k] - g1 <= bx[j][1][k] + g1 && bx[j][0][k] - g1 <= bx[i][1][k] + g1)) { for (let k = 0; k < 3; k++) { bx[i][0][k] = Math.min(bx[i][0][k], bx[j][0][k]); bx[i][1][k] = Math.max(bx[i][1][k], bx[j][1][k]); } bx.splice(j, 1); m = true; break; } }
  const Bf = B.subtract(A); if (Bf.isEmpty()) return null; const Fa = campo(A), Fb = campo(Bf), out = [], ga = [0, 0, 0], gb = [0, 0, 0], gt = [0, 0, 0], ce = [0, 0, 0]; const caixas = bx; let tem = false, grossa = false;
  /** Distância com sinal (negativa dentro) e direção para fora. */
  const lado = (F, x, y, z, R, g) => { const d = F.perto(x, y, z, R), n = F.dentroP(x, y, z); F.rumo(x, y, z, d, n, g); return n ? -d : d; };
  /** O vizinho está atrás de uma parede? Então ele não conta para este lado. */
  const atras = (F, H, x, y, z, d) => { H.rumo(x, y, z, d, false, gt); for (let i = 1; i < 9; i++) { const t = d * i / 9.5; if (F.conta(x - gt[0] * t, y - gt[1] * t, z - gt[2] * t)) return true; } return false; };
  /** Distância de x até o lugar mais próximo onde o centro da bola cabe, menos o raio: positiva = preencher. Vale dentro e fora das peças. */
  const vaga = (x, y, z, a, b, raso) => {
    tem = false;
    const d = Math.min(a, b), H = a < b ? Fb : Fa, F = a < b ? Fa : Fb, g = a < b ? ga : gb, k = r - d; let cx = x + g[0] * k, cy = y + g[1] * k, cz = z + g[2] * k; if (d > r * .8 || d < -raso) return -d;
    const dh = H.perto(cx, cy, cz, r * 1.001); if (!H.dentroP(cx, cy, cz) && (dh >= r * .97 || atras(F, H, cx, cy, cz, dh))) return -d;
    for (let i = 0; i < 8; i++) {
      const u = lado(Fa, cx, cy, cz, 2.2 * r, ga), v = lado(Fb, cx, cy, cz, 2.2 * r, gb), q = ga[0] * gb[0] + ga[1] * gb[1] + ga[2] * gb[2], D = 1 - q * q; if (D < .02) return -d; const e = r - u, f = r - v, al = (e - q * f) / D, be = (f - q * e) / D; let sx = al * ga[0] + be * gb[0], sy = al * ga[1] + be * gb[1], sz = al * ga[2] + be * gb[2]; const tx = ga[1] * gb[2] - ga[2] * gb[1], ty = ga[2] * gb[0] - ga[0] * gb[2], tz = ga[0] * gb[1] - ga[1] * gb[0], m = (tx * (x - cx) + ty * (y - cy) + tz * (z - cz)) / D; sx += tx * m; sy += ty * m; sz += tz * m; const l = Math.hypot(sx, sy, sz), t = l > r ? r / l : 1; cx += sx * t; cy += sy * t; cz += sz * t; if (l < r * 1e-4) break; }
    tem = true; ce[0] = cx; ce[1] = cy; ce[2] = cz; return Math.max(-d, Math.hypot(x - cx, y - cy, z - cz) - r); };
  /** Direção exata da superfície neste ponto, se ele estiver na curva da emenda. */
  out.nor = (p, o) => { const [x, y, z] = p, T = 2.5 * r; if (!caixas.some(([lo, hi]) => p.every((v, i) => v > lo[i] - g1 && v < hi[i] + g1)) || Fa.perto(x, y, z, T) >= T * .995 || Fb.perto(x, y, z, T) >= T * .995) return false; vaga(x, y, z, lado(Fa, x, y, z, T, ga), lado(Fb, x, y, z, T, gb), r * .3); if (!tem) return false; const l = Math.hypot(ce[0] - x, ce[1] - y, ce[2] - z); if (Math.abs(l - r) > r * .08) return false; for (let i = 0; i < 3; i++) o[i] = (ce[i] - p[i]) / l; return true; };
  for (const [lo, hi] of bx) {
    const cx = g => ({ min: lo.map(v => v - g), max: hi.map(v => v + g) }), V = g => lo.reduce((s, v, i) => s * (hi[i] - v + 2 * g), 1), h = Math.max(r / (fina ? 4 : 2.4), Math.cbrt(V(g1) / (fina ? 90000 : 14000))), dl = r * .005 + h * h / r * .008; if (h > r * .8) { grossa = true; continue; }
    const T = 2.5 * r, P = Man.levelSet(([x, y, z]) => { const a = Fa.perto(x, y, z, T); if (a >= T * .995) { if (!Fa.dentro(x, y, z)) return -h; } const b = Fb.perto(x, y, z, T), ib = b >= T * .995 ? Fb.dentro(x, y, z) : false; if (b >= T * .995 && !ib) return -h; if (a >= T * .995 || ib) return h; const A = lado(Fa, x, y, z, T, ga), C = lado(Fb, x, y, z, T, gb); return Math.min(vaga(x, y, z, A, C, h * 1.8) - dl, T - A, T - C); }, cx(g1), h, 0, h * .01); if (P.isEmpty()) continue;
    const S = P.subtract(U); if (S.isEmpty()) continue; const tol = h * .3 + dl * 2;
    let bom = 0; const ruim = [], cb = []; for (const c of solta(S)) { if (c.volume() < r * r * r * 1e-4) continue; const g = c.getMesh(), k = g.numProp, v = g.vertProperties, q = Math.max(1, Math.floor(v.length / k / 4000)); let a = 1e9, b = 1e9; for (let i = 0; i < v.length && (a > tol || b > tol); i += k * q) { a = Math.min(a, Fa.perto(v[i], v[i + 1], v[i + 2], r)); b = Math.min(b, Fb.perto(v[i], v[i + 1], v[i + 2], r)); } const bb = c.boundingBox(); if (a <= tol && b <= tol) { bom++; cb.push([c, bb]); } else ruim.push(bb); }
    if (!bom) continue; let Q = P; if (ruim.length) { const toca = ruim.some(a => cb.some(([, b]) => [0, 1, 2].every(k => a.min[k] <= b.max[k] && b.min[k] <= a.max[k]))); if (toca) { cb.forEach(([c]) => out.push(c)); continue; } for (const b of ruim) Q = Q.subtract(Man.cube(b.max.map((v, k) => v - b.min[k] + dl * 6)).translate(b.min.map(v => v - dl * 3))); }
    out.push(Q);
  }
  if (grossa) w.push('O raio é pequeno demais para uma emenda deste tamanho. Aumente o raio.'); return out;
}
