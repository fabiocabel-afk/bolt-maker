// Da ficha da peça às formas na cena: corpo, anel de nylon, acompanhantes, e como a peça fica apoiada.
import { Matrix4, Euler, Vector3 } from 'three';
import * as G from './motor/geo.js';
import { MOD, medidas, acha, vao } from './pecas.js';
import { deita } from './trechos.js';
export const ACAB = {
  zb: ['Zincado branco', { m: 'aluminio', c: '#c9d0d6', b: 74 }], za: ['Zincado amarelo', { m: 'bicro', c: '#d2ab55', b: 74 }], inox: ['Inox polido', { m: 'aco', c: '#c9cdd2', b: 86 }], escov: ['Inox escovado', { m: 'escovado', c: '#b9bdc2', b: 62 }], ox: ['Oxidado preto', { m: 'oxidado', c: '#2a2a2e', b: 52 }], fogo: ['Galvanizado a fogo', { m: 'galv', c: '#a4a9ab', b: 36 }], lam: ['Zinco lamelar', { m: 'aluminio', c: '#a9adaf', b: 42 }], aco: ['Aço sem tratamento', { m: 'aco', c: '#8f9296', b: 58 }], crom: ['Cromado', { m: 'aco', c: '#e2e5e9', b: 95 }],
  latao: ['Latão', { m: 'latao', c: '#cfa349', b: 80 }], cobre: ['Cobre', { m: 'cobre', c: '#c4764f', b: 80 }], tit: ['Titânio', { m: 'aluminio', c: '#9c9793', b: 58 }], nylb: ['Nylon branco', { m: 'pace', c: '#ebe7dc', b: 50 }], nylp: ['Nylon preto', { m: 'pace', c: '#232326', b: 48 }]
};
export const POSES = { parafuso: { deit: 'Deitado', baixo: 'Em pé, ponta para cima', cima: 'Em pé, cabeça em cima' }, porca: { deit: 'Deitada', pe: 'Em pé' }, arruela: { deit: 'Deitada', pe: 'Em pé' } };
/** Ângulos do catálogo: nome, apoio, giro e altura da câmera. */
export const ANG = {
  parafuso: { persp: ['Perspectiva', 'deit', 28, 26], perfil: ['Perfil', 'deit', 0, 0], cabeca: ['Topo', 'cima', 0, 89.95], tcab: ['Cabeça em destaque', 'deit', -52, 24], tponta: ['Ponta em destaque', 'deit', 52, 24], pe: ['Em pé', 'baixo', 30, 16], pecab: ['Em pé, vista de cima', 'cima', 30, 42], ponta: ['Ponta de frente', 'baixo', 0, 89.95] },
  porca: { persp: ['Perspectiva', 'deit', 30, 34], topo: ['Topo', 'deit', 0, 89.95], perfil: ['Perfil', 'deit', 0, 0], lado: ['Perfil da quina', 'deit', 90, 0], pe: ['Em pé', 'pe', 28, 14], frente: ['Em pé, de frente', 'pe', 0, 0] }
};
ANG.arruela = ANG.porca; POSES.especial = POSES.parafuso; ANG.especial = { ...ANG.parafuso, pe: ['Em pé', 'cima', 30, 16] };
/** As três fotos do catálogo: três faces, lado e topo. No topo, o parafuso fica em pé, para a cabeça aparecer de frente. */
export const TRES = { parafuso: ['persp', 'perfil', 'cabeca'], especial: ['persp', 'perfil', 'cabeca'], porca: ['persp', 'perfil', 'topo'], arruela: ['persp', 'perfil', 'topo'] };
const TIPO = { parafuso: 'pf', porca: 'pc', arruela: 'ar', especial: 'tr' }, rad = Math.PI / 180, NYLON = { m: 'pace', c: '#e9e4d6', b: 45 };
export const podeKit = q => q.t === 'parafuso' && ['mm', 'un'].includes(acha(q.mod, q.bit)?.fx) && !['prisio'].includes(q.mod);
/** Cabeça de topo plano, com sobra em volta do que já estiver aberto nela. */
export const podeGravar = q => q.t === 'especial' ? ['sext', 'quad', 'cil', 'pla'].includes(q.p.tr[0].k) && vao({ fu: q.p.fu }) < (q.p.tr[0].s || q.p.tr[0].d) * .36 : q.t === 'parafuso' && ['sext', 'quad', 'cil', 'esc'].includes(q.p.cab) && vao(q.p) < q.p.hs * .36;
/** Peças em posição de fábrica: eixo Z, apoio da cabeça em z = 0 e a ponta para baixo. */
export function partes(q) {
  const L = [], pe = (id, t, p, mat, z = 0, v = 0) => L.push({ id, t, p, mat, z, v }), nut = (id, p, mat, z, v) => { pe(id, 'pc', p, mat, z, v); if (p.mp === 'auto') pe(id + 'n', 'ny', p, NYLON, z, v); };
  const mat = q.us > 0 ? { ...q.mat, us: q.us } : q.mat, gv = podeGravar(q) && (q.marca?.a || q.marca?.b) ? { gv: q.marca } : {}; q = { ...q, mat };
  if (q.t !== 'porca') pe('corpo', TIPO[q.t], { ...q.p, ...gv }, q.mat); else nut('corpo', q.p, q.mat, 0);
  if (podeKit(q) && q.kit) { const un = acha(q.mod, q.bit).fx === 'un', po = un || !q.kit.po ? 'p934' : q.kit.po, mp = medidas(acha(po, q.bit) ? po : 'p934', q.bit), a = medidas('a125', q.bit), s = medidas('a127', q.bit); let z = -q.p.l + 2 * q.p.passo; if (q.kit.po) { nut('po', { ...mp, d: q.p.d, passo: q.p.passo, rp: q.p.rp, rs: q.p.rs }, q.mat, z + mp.z, 1); z += mp.z; } if (q.kit.ap) { pe('ap', 'ar', { ...s, ab: s.h * .12 }, q.mat, z); z += s.h * 1.12; } if (q.kit.al) { pe('al', 'ar', a, q.mat, z); z += a.h; } if (z > .01) L.aviso = 'O parafuso é curto demais para estes acompanhantes.'; }
  return L;
}
const pose = (q, L, k) => {
  if (q.t === 'especial') return k === 'baixo' ? new Matrix4().makeRotationX(Math.PI) : k === 'cima' ? new Matrix4() : new Matrix4().makeRotationY(deita(q.p) - Math.PI / 2);
  if (q.t !== 'parafuso') return k === 'pe' ? new Matrix4().makeRotationX(Math.PI / 2).multiply(new Matrix4().makeRotationZ(q.p.mp === 'quad' || q.p.ma === 'quad' || q.p.mp === 'borb' ? 0 : 30 * rad)) : new Matrix4();
  if (k === 'baixo') return new Matrix4().makeRotationX(Math.PI); if (k === 'cima') return new Matrix4();
  // deitado de verdade: descansa na cabeça e na ponta, então o corpo inclina um pouco
  const p = q.p, R = p.cab === 'nenhuma' ? p.d / 2 : Math.max(p.hs, p.fd) / 2, pts = p.ponta === 'agulha' ? [[p.l - p.pl, p.d / 2], [p.l, 0]] : [[p.l, p.d / 2 - (p.ponta === 'broca' ? p.d * .1 : 0)]]; L.forEach(n => { if (n.id === 'po') pts.push([-n.z + n.p.z, n.p.s / 2]); if (n.id === 'al') pts.push([-n.z, n.p.de / 2]); });
  const a = Math.max(0, Math.min(...pts.filter(x => x[0] > .01).map(([x, r]) => Math.atan((R - r) / x)))); return new Matrix4().makeRotationY(a - Math.PI / 2);
};
/** Nós prontos para a cena, centrados no zero e apoiados na mesa. giro = graus em volta do próprio centro, sem sair do apoio; o raio devolvido não muda com ele, então a mesa fica parada. */
export function nos(q, k = q.pose, qual = 1, giro = 0) {
  const L = partes(q), R = pose(q, L, k), v = new Vector3(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  const N = L.map(n => { const m = R.clone().multiply(new Matrix4().makeTranslation(0, 0, n.z)).multiply(n.v ? new Matrix4().makeRotationX(Math.PI) : new Matrix4()), no = { id: n.id, t: n.t, p: n.p, name: n.id, holes: [], mat: n.mat, pos: [0, 0, 0], rot: [0, 0, 0], m }; let P; try { P = G.toMesh(G.evalNode(no, qual)).pos; } catch (e) { P = []; } for (let i = 0; i < P.length; i += 9) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); [v.x, v.y, v.z].forEach((x, j) => { if (x < a[j]) a[j] = x; if (x > b[j]) b[j] = x; }); } return no; });
  const c = a[0] > 1e8 ? [0, 0, 0] : [-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2]], e = new Euler(), gz = new Matrix4().makeRotationZ(giro * rad); N.raio = a[0] > 1e8 ? 0 : Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2; N.forEach(n => { n.m.premultiply(new Matrix4().makeTranslation(...c)).premultiply(gz); e.setFromRotationMatrix(n.m, 'ZYX'); n.rot = [e.x, e.y, e.z].map(x => x / rad); v.setFromMatrixPosition(n.m); n.pos = [v.x, v.y, v.z]; delete n.m; }); N.aviso = L.aviso; return N;
}
/** Medidas ainda iguais às da norma? */
export function fiel(q) { if (q.t === 'especial' || MOD[q.mod].ge) return true; if (q.p.fu?.length) return false; const a = medidas(q.mod, q.bit, q.p.l), fora = ['l', 'lr', 'cp', 'pl', 'br', 'qc', 'qcs', 'fg', 'ab']; return Object.keys(a).every(k => fora.includes(k) || typeof a[k] !== 'number' ? fora.includes(k) || a[k] === q.p[k] : Math.abs(a[k] - q.p[k]) < 1e-6); }
export { MOD };
