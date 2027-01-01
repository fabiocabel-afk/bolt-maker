// Materiais de produto. b = brilho de 0 (fosco) a 100 (espelhado).
import * as THREE from 'three';
import { K, procedural, grain } from './tex.js';
import { lit } from './glow.js';
export const FAM = [['metal', 'Metais'], ['mad', 'Madeira'], ['pint', 'Pintura'], ['plas', 'Plásticos'], ['trans', 'Transparentes'], ['tec', 'Tecido'], ['cou', 'Couro'], ['ped', 'Pedra'], ['cer', 'Cerâmica'], ['borr', 'Borracha'], ['luz', 'Luz']];
const W = (ring, rc, fib, por, fig, d, k = K.madeira) => ({ k, a: [ring, rc, fib, por], c: [fig, 0, 0, 0], d, rel: 1 });
export const MATS = {
  aco: { f: 'metal', n: 'Aço polido', c: '#c9cdd2', b: 88 }, escovado: { f: 'metal', n: 'Aço escovado', c: '#b9bdc2', b: 62, tex: 'brush' },
  aluminio: { f: 'metal', n: 'Alumínio', c: '#d9dbde', b: 66 }, latao: { f: 'metal', n: 'Latão', c: '#cfa349', b: 80 },
  cobre: { f: 'metal', n: 'Cobre', c: '#c4764f', b: 80 }, bicro: { f: 'metal', n: 'Zincado amarelo', c: '#d2ab55', b: 74, ir: .22 }, galv: { f: 'metal', n: 'Galvanizado a fogo', c: '#a4a9ab', b: 36, tex: 'grain' }, ouro: { f: 'metal', n: 'Ouro', c: '#eebb52', b: 88 }, oxidado: { f: 'metal', n: 'Preto oxidado', c: '#2a2a2e', b: 52 }, chapa: { f: 'metal', n: 'Chapa de oficina', c: '#9aa0a5', b: 58, p: { k: K.chapa } },
  solida: { f: 'pint', n: 'Pintura sólida', c: '#642a90', b: 94 }, metalica: { f: 'pint', n: 'Pintura metálica', c: '#2f5fa8', b: 94, tex: 'flake' },
  perolada: { f: 'pint', n: 'Pintura perolada', c: '#e9e2ee', b: 94, tex: 'flake' }, pfosca: { f: 'pint', n: 'Pintura fosca', c: '#3a3d42', b: 25 },
  vidro: { f: 'trans', n: 'Vidro', c: '#ffffff', b: 100 }, vfosco: { f: 'trans', n: 'Vidro fosco', c: '#ffffff', b: 50 },
  vcor: { f: 'trans', n: 'Vidro colorido', c: '#2f9e78', b: 100 }, acrilico: { f: 'trans', n: 'Acrílico', c: '#ec357d', b: 95 },
  pbri: { f: 'plas', n: 'Plástico brilhante', c: '#ff9901', b: 85 }, pace: { f: 'plas', n: 'Plástico acetinado', c: '#aaa3ba', b: 55 },
  pfos: { f: 'plas', n: 'Plástico fosco', c: '#99cc33', b: 22 }, ptex: { f: 'plas', n: 'Plástico texturizado', c: '#2d2d31', b: 35, tex: 'grain' },
  blisa: { f: 'borr', n: 'Borracha lisa', c: '#1d1d1f', b: 42 }, bfosca: { f: 'borr', n: 'Borracha fosca', c: '#232325', b: 8, tex: 'grain' },
  pinus: { f: 'mad', n: 'Pinus', c: '#e0bd88', b: 35, p: W(5.5, .75, .35, 0, 26, '#b27a3e') }, carvalho: { f: 'mad', n: 'Carvalho', c: '#c6a074', b: 35, p: W(3.4, .5, .6, .75, 20, '#80592f') },
  freijo: { f: 'mad', n: 'Freijó', c: '#b88d5b', b: 35, p: W(4.2, .55, .6, .45, 30, '#74502b') }, nogueira: { f: 'mad', n: 'Nogueira', c: '#855b3f', b: 38, p: W(4.6, .7, .55, .4, 34, '#3d2517') },
  imbuia: { f: 'mad', n: 'Imbuia', c: '#765135', b: 38, p: W(3.8, .85, .5, .3, 62, '#2c1a0f') }, mogno: { f: 'mad', n: 'Mogno', c: '#97502f', b: 42, p: W(7.5, .4, .7, .5, 24, '#532114') },
  ipe: { f: 'mad', n: 'Ipê', c: '#7a5a36', b: 38, p: W(2.4, .4, .75, .35, 18, '#3f2d18') }, mdf: { f: 'mad', n: 'MDF cru', c: '#bb986c', b: 18, p: { k: K.mdf } }, velha: { f: 'mad', n: 'Madeira de oficina', c: '#b08a62', b: 42, p: { k: K.velha, a: [170, .5, .5, 1e6], d: '#3a2415', rel: 1 } }, tinta: { f: 'chao', n: 'Chapa pintada descascada', c: '#2f5138', b: 52, p: { k: K.tinta, a: [.555, 0, .5, 1e6] } }, inoxr: { f: 'metal', n: 'Inox riscado', c: '#b9bcbf', b: 68, p: { k: K.inoxr, a: [0, 0, .5, 1e6] } }, vitrine: { f: 'cer', n: 'Balcão de vidro', c: '#ffffff', b: 97, p: { k: K.folha, a: [150, 150, 0, 0], c: [16, .6, 1, 1] } }, compensado: { f: 'mad', n: 'Compensado', c: '#dcbd90', b: 28, p: W(8, .45, .45, .1, 40, '#a47a48', K.compensado) },
  algodao: { f: 'tec', n: 'Algodão', c: '#ece7dc', b: 8, p: { k: K.trama, a: [.55, 2, .35, 0] }, sh: .25 }, linho: { f: 'tec', n: 'Linho', c: '#d3c5a4', b: 10, p: { k: K.trama, a: [.8, 2, 1, 0] }, sh: .2 }, jeans: { f: 'tec', n: 'Jeans', c: '#2f4a78', b: 8, p: { k: K.trama, a: [.62, 3, .7, 0], d: '#c9d2de' }, sh: .15 },
  veludo: { f: 'tec', n: 'Veludo', c: '#7a1f3d', b: 12, p: { k: K.pelo, a: [.18, .3, .03, 0] }, sh: 1 }, feltro: { f: 'tec', n: 'Feltro', c: '#5b7f73', b: 4, p: { k: K.pelo, a: [.42, .12, .22, 0] }, sh: .4 },
  couroliso: { f: 'cou', n: 'Couro liso', c: '#7a4325', b: 52, p: { k: K.couro, a: [.85, .035, .22, 0] } }, courogran: { f: 'cou', n: 'Couro granulado', c: '#2f2622', b: 42, p: { k: K.couro, a: [1.7, .16, .5, 0] } }, camurca: { f: 'cou', n: 'Camurça', c: '#a67a4c', b: 4, p: { k: K.pelo, a: [.26, .28, .08, 0] }, sh: .55 },
  marmoreb: { f: 'ped', n: 'Mármore branco', c: '#f1efeb', b: 90, p: { k: K.marmore, a: [34, 6, 1, .55], d: '#5f636b' } }, marmorep: { f: 'ped', n: 'Mármore preto', c: '#17171a', b: 90, p: { k: K.marmore, a: [30, 15, 1, .04], d: '#e2ded5' } }, granito: { f: 'ped', n: 'Granito', c: '#aaa5a1', b: 82, p: { k: K.granito, a: [.9, 0, 0, 0], d: '#242324' } },
  ardosia: { f: 'ped', n: 'Ardósia', c: '#4d565c', b: 28, p: { k: K.ardosia, a: [1, 0, 0, 0] } }, concreto: { f: 'ped', n: 'Concreto liso', c: '#b3b1ac', b: 25, p: { k: K.concreto, a: [.95, .82, .12, .35] } }, concretob: { f: 'ped', n: 'Concreto bruto', c: '#a09d97', b: 8, p: { k: K.concreto, a: [.7, .74, .3, 1.5] } },
  led: { f: 'luz', n: 'LED', c: '#eef4ff', b: 60, i: 60, core: .3, halo: 1 }, neon: { f: 'luz', n: 'Neon', c: '#ff1f8f', b: 80, i: 70, core: .75, halo: 1.5 },
  lampada: { f: 'luz', n: 'Lâmpada quente', c: '#ffae52', b: 85, i: 60, core: .45, halo: 1.1 }, tela: { f: 'luz', n: 'Tela acesa', c: '#7a4be0', b: 88, i: 50, core: 0, halo: .45, scr: 1 },
  porcelana: { f: 'cer', n: 'Porcelana', c: '#f5f3ef', b: 95 }, esmaltada: { f: 'cer', n: 'Cerâmica esmaltada', c: '#2a7391', b: 92, p: { k: K.esmalte } }, cerfosca: { f: 'cer', n: 'Cerâmica fosca', c: '#d8cdbf', b: 18 }, terracota: { f: 'cer', n: 'Terracota', c: '#bd6a45', b: 8, p: { k: K.barro } }
};
const LUZ = .66;
export const seed = () => Math.floor(Math.random() * 997) + 1;
export const newMat = m => ({ m, c: MATS[m].c, b: MATS[m].b, ...(MATS[m].i ? { i: MATS[m].i } : {}) });

const texs = {};
function normalTex(kind) {
  if (texs[kind]) return texs[kind];
  const S = 256, H = new Float32Array(S * S); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), im = x.createImageData(S, S);
  if (kind === 'flake') { // cada floco inclina para um lado
    const n = 1500, px = [], cell = {}; for (let i = 0; i < n; i++) { const p = [rnd() * S, rnd() * S, (rnd() - .5) * 90, (rnd() - .5) * 90]; px.push(p); const k = (p[0] / 16 | 0) + ',' + (p[1] / 16 | 0); (cell[k] ||= []).push(p); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let bd = 1e9, bp = px[0]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of cell[(((i >> 4) + a + 16) % 16) + ',' + (((j >> 4) + b + 16) % 16)] || []) { let dx = Math.abs(p[0] - i), dy = Math.abs(p[1] - j); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); const d = dx * dx + dy * dy; if (d < bd) { bd = d; bp = p; } } im.data.set([128 + bp[2], 128 + bp[3], 235, 255], (j * S + i) * 4); }
  } else {
    if (kind === 'brush') { for (let j = 0; j < S; j++) { let v = 0; for (let i = 0; i < S; i++) { if (rnd() < .02 || !i) v = rnd(); H[j * S + i] = v; } } }
    else { for (let i = 0; i < S * S; i++) H[i] = rnd(); for (let k = 0; k < 2; k++) { const C = H.slice(); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += C[((j + a + S) % S) * S + (i + b + S) % S]; H[j * S + i] = s / 9; } } for (let i = 0; i < S * S; i++) H[i] = (H[i] - .5) * 5; }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const g = kind === 'brush' ? 34 : 90, dx = H[j * S + (i + S - 1) % S] - H[j * S + (i + 1) % S], dy = H[((j + S - 1) % S) * S + i] - H[((j + 1) % S) * S + i]; im.data.set([128 + (kind === 'brush' ? 0 : dx * g), 128 + dy * g, 235, 255], (j * S + i) * 4); }
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.repeat.setScalar(kind === 'flake' ? 1 / 14 : kind === 'brush' ? 1 / 30 : 1 / 16); return texs[kind] = t;
}
/** size = espessura média da peça em mm: define refração e cor do vidro. */
export function build(mt, size, dims = [3, 2, 1], ctx = {}) {
  const d = MATS[mt.m] || MATS.pace, col = new THREE.Color(mt.c), g = mt.b / 100, rough = Math.min(1, Math.max(.02, 1 - g)), o = { color: col, roughness: rough, metalness: 0, side: THREE.FrontSide, vertexColors: true };
  if (d.f === 'metal') { o.metalness = 1; o.roughness = Math.max(.05, rough * .85); if (d.ir) { o.iridescence = d.ir; o.iridescenceIOR = 1.6; o.iridescenceThicknessRange = [330, 330]; } }
  else if (d.f === 'pint') {
    o.clearcoat = mt.m === 'pfosca' ? .25 : 1; o.clearcoatRoughness = rough; o.roughness = mt.m === 'pfosca' ? Math.max(.4, rough) : .5;
    if (mt.m === 'metalica') { o.metalness = .75; o.roughness = .38; }
    if (mt.m === 'perolada') { o.metalness = .25; o.roughness = .42; o.iridescence = .85; o.iridescenceIOR = 1.7; o.iridescenceThicknessRange = [280, 280]; o.sheen = .4; o.sheenColor = new THREE.Color('#cdb7ff'); }
  } else if (d.f === 'trans') {
    Object.assign(o, { transmission: 1, ior: mt.m === 'acrilico' ? 1.49 : 1.52, thickness: size, specularIntensity: 1, attenuationColor: col.clone(), attenuationDistance: size * 1.8, color: new THREE.Color('#ffffff').lerp(col, mt.m === 'vidro' || mt.m === 'vfosco' ? .25 : .6), side: THREE.DoubleSide, roughness: Math.max(0, 1 - g) * .9 });
  } else if (d.f === 'plas') { if (g > .75) { o.clearcoat = .5; o.clearcoatRoughness = rough; } o.ior = 1.46; }
  else if (d.f === 'mad') { if (mt.ac === 'ver') { o.clearcoat = 1; o.clearcoatRoughness = Math.min(.5, rough); o.roughness = .5; } else o.roughness = Math.max(.3, rough); }
  else if (d.f === 'tec' || d.sh) { o.roughness = Math.max(.6, rough); o.specularIntensity = .35; }
  else if (d.f === 'cou') { o.roughness = Math.max(.25, rough); o.specularIntensity = .8; }
  else if (d.f === 'ped') { o.roughness = Math.max(.05, rough); }
  else if (d.f === 'cer') { if (g > .6) { o.clearcoat = 1; o.clearcoatRoughness = rough; o.roughness = .45; } }
  else { o.roughness = Math.max(.35, rough); o.specularIntensity = .6; }
  if (d.sh) { o.sheen = d.sh; o.sheenRoughness = d.sh > .9 ? .32 : .6; o.sheenColor = col.clone().lerp(new THREE.Color('#fff'), d.sh > .9 ? .3 : .45); }
  if (['mad', 'tec', 'cou', 'ped', 'cer'].includes(d.f)) o.color = col.clone().multiplyScalar(LUZ); // o estúdio é bem claro: sem isto as cores lavam
  if (d.f === 'luz') { o.roughness = Math.max(.08, rough); if (d.scr) { o.roughness = .12; o.clearcoat = 1; o.clearcoatRoughness = .04; } return lit(new THREE.MeshPhysicalMaterial(o), mt, d, { dims, box: { min: dims.map(v => -v / 2), max: dims.map(v => v / 2) }, ...ctx }); }
  const m = new THREE.MeshPhysicalMaterial(o); if (d.p) return procedural(m, d.p, mt, d.c, grain(dims, mt.dv));
  const gasto = () => { const D = [...dims].sort((a, b) => b - a), e = 100 * Math.min(3, Math.max(.3, Math.pow(D[1] / 20, .8))); return procedural(m, { k: K.usado, a: [mt.us / 100, 0, 0, 0] }, { ...mt, e }, mt.c, [0, 1, 2]); }; // BoltMaker: marcas de torno e de uso, em volta do eixo da peça
  if (d.tex) { m.userData.tex = d.tex; m.normalMap = normalTex(d.tex); const s = d.tex === 'flake' ? .22 : d.tex === 'brush' ? .5 : .45; m.normalScale.set(s, s); }
  return d.f === 'metal' && mt.us > 0 ? gasto() : m;
}
