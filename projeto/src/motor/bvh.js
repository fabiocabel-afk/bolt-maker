/** Árvore de caixas (SAH em faixas). pos = triângulos soltos. Devolve nós prontos e a nova ordem. */
export function bvh(pos) {
  const n = pos.length / 9, ord = new Uint32Array(n), bb = new Float32Array(n * 6), ce = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ord[i] = i; for (let a = 0; a < 3; a++) { const x = pos[i * 9 + a], y = pos[i * 9 + 3 + a], z = pos[i * 9 + 6 + a], l = Math.min(x, y, z), h = Math.max(x, y, z); bb[i * 6 + a] = l; bb[i * 6 + 3 + a] = h; ce[i * 3 + a] = (l + h) / 2; } }
  const nd = new Float32Array(Math.max(1, 2 * n) * 8); let cnt = 1; const B = 12, bn = new Float32Array(B * 6), bc = new Uint32Array(B), rA = new Float32Array(B), st = [[0, 0, n, 0]], ar = (l, h) => { const x = Math.max(0, h[0] - l[0]), y = Math.max(0, h[1] - l[1]), z = Math.max(0, h[2] - l[2]); return x * y + y * z + z * x; };
  while (st.length) {
    const [k, s, e, dp] = st.pop(), lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30], cl = [1e30, 1e30, 1e30], ch = [-1e30, -1e30, -1e30];
    for (let i = s; i < e; i++) { const t = ord[i]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], bb[t * 6 + a]); hi[a] = Math.max(hi[a], bb[t * 6 + 3 + a]); const c = ce[t * 3 + a]; if (c < cl[a]) cl[a] = c; if (c > ch[a]) ch[a] = c; } }
    nd.set([lo[0], lo[1], lo[2], s, hi[0], hi[1], hi[2], e - s], k * 8); if (e - s <= 2 || dp > 36) continue;
    let best = (e - s) * ar(lo, hi), bA = -1, bS = 0;
    for (let a = 0; a < 3; a++) { const w = ch[a] - cl[a]; if (w < 1e-9) continue; for (let i = 0; i < B; i++) { bc[i] = 0; for (let j = 0; j < 3; j++) { bn[i * 6 + j] = 1e30; bn[i * 6 + 3 + j] = -1e30; } } const f = B * .99999 / w; for (let i = s; i < e; i++) { const t = ord[i], q = (ce[t * 3 + a] - cl[a]) * f | 0; bc[q]++; for (let j = 0; j < 3; j++) { if (bb[t * 6 + j] < bn[q * 6 + j]) bn[q * 6 + j] = bb[t * 6 + j]; if (bb[t * 6 + 3 + j] > bn[q * 6 + 3 + j]) bn[q * 6 + 3 + j] = bb[t * 6 + 3 + j]; } }
      let l = [1e30, 1e30, 1e30], h = [-1e30, -1e30, -1e30], c = 0; const grow = q => { for (let j = 0; j < 3; j++) { l[j] = Math.min(l[j], bn[q * 6 + j]); h[j] = Math.max(h[j], bn[q * 6 + 3 + j]); } c += bc[q]; }; for (let q = B - 1; q > 0; q--) { grow(q); rA[q] = c * ar(l, h); } l = [1e30, 1e30, 1e30]; h = [-1e30, -1e30, -1e30]; c = 0; for (let q = 0; q < B - 1; q++) { grow(q); if (!c || c === e - s) continue; const v = c * ar(l, h) + rA[q + 1] + ar(lo, hi) * .6; if (v < best) { best = v; bA = a; bS = q; } } }
    let m; if (bA < 0) { if (e - s <= 6) continue; m = (s + e) >> 1; } else { const f = B * .99999 / (ch[bA] - cl[bA]); let i = s, j = e - 1; while (i <= j) { if (((ce[ord[i] * 3 + bA] - cl[bA]) * f | 0) <= bS) i++; else { const t = ord[i]; ord[i] = ord[j]; ord[j--] = t; } } m = i; }
    if (m === s || m === e) continue; const L = cnt; cnt += 2; nd[k * 8 + 3] = L; nd[k * 8 + 7] = 0; st.push([L, s, m, dp + 1], [L + 1, m, e, dp + 1]);
  }
  return { nodes: nd.subarray(0, cnt * 8), ord, count: cnt };
}
