// Os modelos: cada um diz a norma, as medidas que existem e como transformar a tabela em medidas da peça.
import * as G from './motor/geo.js';
import { ESP, monta, fura } from './trechos.js';
import { MM, UN, ST, DM, PM, DU, PU, DS, PS, T, MAD, DMAD, PMAD, SOB, DSOB, PSOB, COMP, POL } from './tabelas.js';
const r2 = G.r2, rad = Math.PI / 180, isoH = P => r2(.6134 * P);
/** Roscas comuns para escolher num toque. */
export const roscas = [...MM.map((n, i) => ({ n, d: DM[i], p: PM[i] })), ...UN.map((n, i) => ({ n, d: DU[i], p: PU[i] }))];
const FAIXAS = { mm: { b: MM, d: DM, p: PM }, un: { b: UN, d: DU, p: PU }, st: { b: ST, d: DS, p: PS }, mad: { b: MAD, d: DMAD, p: PMAD }, sob: { b: SOB, d: DSOB, p: PSOB } };
const base = G.defaults(G.TYPES.parafuso.f), baseP = G.defaults(G.TYPES.porca.f);
const EXTRA = { ponta: 'reta', pl: 8, fd: 0, fe: 1.2 };
/** Comprimento da rosca nos parafusos de rosca parcial (DIN/ISO até 125 mm: 2d + 6). */
const parc = (d, l) => { const b = 2 * d + 6; return l > b * 1.25 ? b : l; };
const rs = P => ({ passo: P, rp: isoH(P), ra: 60, re: 1, rs: 'dir', cp: isoH(P) }), chapa = (P, d) => ({ passo: P, rp: r2(Math.min(P * .42, d * .16)), ra: 48, re: 1, rs: 'dir', cp: .3 });
const phil = (dk, k, p = .6) => ({ enc: 'phillips', es: r2(dk * .58), ep: r2(k * p) });
/** t: tipo; n: nome; no: norma por faixa; fx: [faixa, tabela]; m(linha, d, P): medidas próprias; lp: comprimento de partida em diâmetros. */
/** Medida redonda para começar: de meio em meio, ou de décimo em décimo nas bem pequenas. */
const inteiro = v => v < 4 ? r2(Math.round(v * 10) / 10) : Math.round(v * 2) / 2;
export const MOD = {
  sextDIN: { t: 'parafuso', n: 'Sextavado, rosca total', no: 'DIN 933', fx: { mm: 'sextDIN', un: 'uSext' }, nu: 'ASME B18.2.1', m: x => ({ cab: 'sext', hs: x.s, hk: x.k }), lp: 4, ic: 'sext' },
  sextISO: { t: 'parafuso', n: 'Sextavado, chave ISO', no: 'ISO 4017', fx: { mm: 'sextISO' }, m: x => ({ cab: 'sext', hs: x.s, hk: x.k }), lp: 4, ic: 'sext', ob: 'Chave menor em M10, M12 e M14' },
  sextPar: { t: 'parafuso', n: 'Sextavado, rosca parcial', no: 'DIN 931', fx: { mm: 'sextDIN', un: 'uSext' }, nu: 'ASME B18.2.1', m: x => ({ cab: 'sext', hs: x.s, hk: x.k }), lp: 7, par: 1, ic: 'sext' },
  flange: { t: 'parafuso', n: 'Sextavado flangeado', no: 'DIN 6921', fx: { mm: 'din6921' }, m: x => ({ cab: 'sext', hs: x.s, hk: x.k, fd: x.dc, fe: x.c }), lp: 3.5, ic: 'flange' },
  allen: { t: 'parafuso', n: 'Allen cilíndrico', no: 'DIN 912', fx: { mm: 'din912', un: 'uAllen' }, nu: 'ASME B18.3', m: x => ({ cab: 'cil', hs: x.dk, hb: x.dk, hk: x.k, enc: 'allen', es: x.s, ep: x.t }), lp: 4, ic: 'allen' },
  abau: { t: 'parafuso', n: 'Allen cabeça abaulada', no: 'ISO 7380', fx: { mm: 'iso7380', un: 'uAbau' }, nu: 'ASME B18.3', m: x => ({ cab: 'abau', hs: x.dk, hk: x.k, enc: 'allen', es: x.s, ep: x.t }), lp: 3, ic: 'abau' },
  allenEsc: { t: 'parafuso', n: 'Allen escareado', no: 'DIN 7991', fx: { mm: 'din7991', un: 'uEsc' }, nu: 'ASME B18.3', m: (x, d) => ({ cab: 'esc', hs: x.dk, hb: d, hk: x.k, br: r2(Math.max(0, x.k - (x.dk - d) / 2)), enc: 'allen', es: x.s, ep: x.t }), lp: 3.5, ic: 'esc' },
  phPan: { t: 'parafuso', n: 'Phillips cabeça panela', no: 'DIN 7985', fx: { mm: 'din7985' }, m: x => ({ cab: 'abau', hs: x.dk, hk: x.k, ...phil(x.dk, x.k, .7) }), lp: 4, ic: 'abau' },
  phEsc: { t: 'parafuso', n: 'Phillips escareado', no: 'DIN 965', fx: { mm: 'din965' }, m: (x, d) => ({ cab: 'esc', hs: x.dk, hb: d, hk: x.k, br: r2(Math.max(0, x.k - (x.dk - d) / 2)), ...phil(x.dk, x.k, .75) }), lp: 4, ic: 'esc' },
  fenda: { t: 'parafuso', n: 'Fenda cilíndrica', no: 'DIN 84', fx: { mm: 'din84' }, m: x => ({ cab: 'cil', hs: x.dk, hb: x.dk, hk: x.k, enc: 'fenda', es: x.n, ep: x.t }), lp: 4, ic: 'fenda' },
  frances: { t: 'parafuso', n: 'Francês', no: 'DIN 603', fx: { mm: 'din603' }, m: x => ({ cab: 'abau', hs: x.dk, hk: x.k, pes: 'quad', pw: x.v, ph: x.f }), lp: 6, par: 1, ic: 'fran' },
  prisio: { t: 'parafuso', n: 'Allen sem cabeça', no: 'DIN 913', fx: { mm: 'din913' }, m: x => ({ cab: 'nenhuma', enc: 'allen', es: x.s, ep: x.t }), lp: 2, ic: 'barra' },
  barra: { t: 'parafuso', n: 'Barra roscada', so: 1, no: 'DIN 975', fx: { mm: null, un: null }, nu: 'UNC', m: () => ({ cab: 'nenhuma' }), lp: 12, ic: 'barra' },
  chPan: { t: 'parafuso', n: 'Autoatarraxante panela', no: 'DIN 7981', fx: { st: 'din7981' }, m: (x, d) => ({ cab: 'abau', hs: x.dk, hk: x.k, ...phil(x.dk, x.k, .7), ponta: 'agulha', pl: r2(d * 1.15) }), lp: 5, ic: 'auto' },
  chEsc: { t: 'parafuso', n: 'Autoatarraxante escareado', no: 'DIN 7982', fx: { st: 'din7982' }, m: (x, d) => ({ cab: 'esc', hs: x.dk, hb: d, hk: x.k, br: r2(Math.max(0, x.k - (x.dk - d) / 2)), ...phil(x.dk, x.k, .75), ponta: 'agulha', pl: r2(d * 1.15) }), lp: 5, ic: 'auto' },
  broca: { t: 'parafuso', n: 'Autobrocante sextavado', no: 'DIN 7504-K', fx: { st: 'din7504k' }, m: (x, d) => ({ cab: 'sext', hs: x.s, hk: x.k, fd: x.dc, fe: x.c, ponta: 'broca', pl: r2(d * 1.5), pd: x.dp }), lp: 5, ic: 'broca' },
  madeira: { t: 'parafuso', n: 'Para madeira, chipboard', no: 'DIN 7505', fx: { mad: 'mad' }, m: (x, d, P) => ({ cab: 'esc', hs: x.dk, hb: d, hk: r2((x.dk - d) / 2 + d * .08), br: r2(d * .08), ...phil(x.dk, d * .55, 1), ponta: 'agulha', pl: r2(d * 1.6), rp: r2(Math.min(P * .4, d * .18)), ra: 40 }), lp: 10, par: .62, ic: 'auto', ob: 'Cabeça aproximada: varia por fabricante' },
  soberba: { t: 'parafuso', n: 'Rosca soberba, sextavado', no: 'DIN 571', fx: { sob: 'din571' }, m: (x, d, P) => ({ cab: 'sext', hs: x.s, hk: x.k, ponta: 'agulha', pl: r2(d * 1.2), rp: r2(Math.min(P * .3, d * .14)), ra: 50 }), lp: 8, par: .6, ic: 'auto' },
  p934: { t: 'porca', n: 'Sextavada', no: 'DIN 934', fx: { mm: 'din934', un: 'uPorca' }, nu: 'ASME B18.2.2', m: x => ({ mp: 'sext', s: x.s, z: x.m }), ic: 'porca' },
  p4032: { t: 'porca', n: 'Sextavada, chave ISO', no: 'ISO 4032', fx: { mm: 'iso4032' }, m: x => ({ mp: 'sext', s: x.s, z: x.m }), ic: 'porca', ob: 'Chave menor em M10, M12 e M14' },
  p439: { t: 'porca', n: 'Baixa', no: 'DIN 439', fx: { mm: 'din439' }, m: x => ({ mp: 'sext', s: x.s, z: x.m }), ic: 'porca' },
  p985: { t: 'porca', n: 'Autotravante, anel de nylon', no: 'DIN 985', fx: { mm: 'din985' }, m: x => ({ mp: 'auto', s: x.s, z: x.m, h1: x.h1 }), ic: 'pauto' },
  p6923: { t: 'porca', n: 'Flangeada', no: 'DIN 6923', fx: { mm: 'din6923' }, m: x => ({ mp: 'flange', s: x.s, z: x.m, fd: x.dc, fe: x.c }), ic: 'pflange' },
  p1587: { t: 'porca', n: 'Cega, calota', no: 'DIN 1587', fx: { mm: 'din1587' }, m: x => ({ mp: 'cega', s: x.s, z: x.h, h1: x.m, dd: x.dk }), ic: 'pcega' },
  p935: { t: 'porca', n: 'Castelo', no: 'DIN 935', fx: { mm: 'din935' }, m: x => ({ mp: 'castelo', s: x.s, z: x.h, h1: x.w, lf: x.n, dd: x.de }), ic: 'pcast' },
  p557: { t: 'porca', n: 'Quadrada', no: 'DIN 557', fx: { mm: 'din557' }, m: x => ({ mp: 'quad', s: x.s, z: x.m }), ic: 'pquad' },
  p315: { t: 'porca', n: 'Borboleta', no: 'DIN 315', fx: { mm: 'din315' }, m: x => ({ mp: 'borb', s: x.d2, z: x.m, la: x.e, ha: x.h, ga: x.g }), ic: 'pborb' },
  p6334: { t: 'porca', n: 'Longa, de emenda', no: 'DIN 6334', fx: { mm: 'din6334' }, m: x => ({ mp: 'sext', s: x.s, z: x.m }), ic: 'plonga' },
  a125: { t: 'arruela', n: 'Lisa', no: 'DIN 125', fx: { mm: 'din125', un: 'uLisa' }, nu: 'SAE', m: x => ({ ma: 'lisa', di: x.di, de: x.de, h: x.h }), ic: 'arruela' },
  a9021: { t: 'arruela', n: 'Lisa, aba larga', no: 'DIN 9021', fx: { mm: 'din9021' }, m: x => ({ ma: 'lisa', di: x.di, de: x.de, h: x.h }), ic: 'alarga' },
  a127: { t: 'arruela', n: 'De pressão', no: 'DIN 127', fx: { mm: 'din127', un: 'uPres' }, nu: 'ASME B18.21.1', m: x => ({ ma: 'pressao', di: x.di, de: x.de, h: x.h, ab: x.h }), ic: 'apres' },
  a6797A: { t: 'arruela', n: 'Dentada externa', no: 'DIN 6797-A', fx: { mm: 'din6797' }, m: (x, d) => ({ ma: 'dext', di: x.di, de: x.de, h: x.h, nd: d < 5 ? 8 : d < 9 ? 8 : 10 }), ic: 'adent' },
  a6797J: { t: 'arruela', n: 'Dentada interna', no: 'DIN 6797-J', fx: { mm: 'din6797' }, m: (x, d) => ({ ma: 'dint', di: x.di, de: x.de, h: x.h, nd: d < 5 ? 7 : d < 9 ? 8 : 10 }), ic: 'adeni' },
  a6796: { t: 'arruela', n: 'Cônica, prato', no: 'DIN 6796', fx: { mm: 'din6796' }, m: x => ({ ma: 'prato', di: x.di, de: x.de, h: x.h, ho: x.ho }), ic: 'aprato' },
  a436: { t: 'arruela', n: 'Quadrada', no: 'DIN 436', fx: { mm: 'din436' }, m: x => ({ ma: 'quad', di: x.di, de: x.de, h: x.h }), ic: 'aquad' },
  ...Object.fromEntries(Object.entries(ESP).map(([k, e]) => [k, { t: 'especial', so: 1, no: 'Peça por trechos', fx: {}, ...e }])),
  // peças simples do botão Outro modelo; ficam fora da lista de exemplos (ge) e no fim, para não mexer na ordem das miniaturas
  gPf: { t: 'parafuso', ge: 1, n: 'Próprio', no: 'Peça própria', nu: 'Peça própria', fx: { mm: null, un: null }, m: (_, d) => ({ ge: 1, cab: 'sext', hs: inteiro(d * 1.6), hk: inteiro(d * .66) }), lp: 5, par: 1, ic: 'sext' },
  gPc: { t: 'porca', ge: 1, n: 'Própria', no: 'Peça própria', nu: 'Peça própria', fx: { mm: null, un: null }, m: (_, d) => ({ ge: 1, mp: 'sext', s: inteiro(d * 1.6), z: inteiro(d * .8) }), ic: 'porca' },
  gAr: { t: 'arruela', ge: 1, n: 'Própria', no: 'Peça própria', nu: 'Peça própria', fx: { mm: null, un: null }, m: (_, d) => ({ ge: 1, ma: 'lisa', di: inteiro(d * 1.06 + .1), de: inteiro(d * 2), h: inteiro(Math.max(.5, d * .18)) }), ic: 'arruela' }
};
/** Peça que empresta as medidas de cada formato, para porcas e arruelas próprias. */
export const FORMATO = { mp: { sext: 'p934', quad: 'p557', flange: 'p6923', cega: 'p1587', castelo: 'p935', auto: 'p985', borb: 'p315' }, ma: { lisa: 'a125', pressao: 'a127', dext: 'a6797A', dint: 'a6797J', prato: 'a6796', quad: 'a436' } };
/** Troca o formato e traz as medidas dele para o tamanho da peça; sem tabela nesse tamanho, usa as do M8 em proporção. */
export function formato(p, k, v, bit) { const m = FORMATO[k][v], tem = acha(m, bit), f = tem ? 1 : p.d / 8, x = medidas(m, tem ? bit : 'M8'); for (const c of ['s', 'z', 'h1', 'dd', 'lf', 'fd', 'fe', 'la', 'ha', 'ga', 'di', 'de', 'h', 'ab', 'ho', 'nd']) if (c in p && c in x) p[c] = c === 'nd' ? x[c] : r2(x[c] * f); p[k] = v; }
export const TIPOS = { parafuso: 'Parafuso', porca: 'Porca', arruela: 'Arruela', especial: 'Especial' };
const linha = (tb, i) => tb ? Object.fromEntries(Object.entries(T[tb]).map(([k, a]) => [k, a[i]])) : {};
/** Medidas que o modelo tem, com a faixa de cada uma. */
export const bitolas = mod => MOD[mod].t === 'especial' ? [{ b: '', fx: 'esp', i: 0, d: 0, P: 0 }] : Object.entries(MOD[mod].fx).flatMap(([fx, tb]) => FAIXAS[fx].b.map((b, i) => ({ b, fx, i, d: FAIXAS[fx].d[i], P: FAIXAS[fx].p[i] })).filter(x => !tb || Object.values(T[tb]).some(a => a[x.i])));
export const acha = (mod, b) => bitolas(mod).find(x => x.b === b);
export const norma = (mod, b) => acha(mod, b)?.fx === 'un' ? MOD[mod].nu : MOD[mod].no;
export const comps = q => { const x = acha(q.mod, q.bit); if (x?.fx === 'un') return POL.filter(p => p[1] >= x.d * 1.2 && p[1] <= x.d * 14).map(([n, v]) => [n, v]); const d = q.p.d; return COMP.filter(v => v >= d * 1.4 && v <= Math.max(d * 14, 40)).map(v => [String(v), v]); };
/** Medidas de tabela. l = comprimento desejado (parafusos). */
export function medidas(mod, b, l) {
  if (MOD[mod].t === 'especial') return structuredClone(MOD[mod].p);
  const M = MOD[mod], x = acha(mod, b) || bitolas(mod)[0], y = linha(M.fx[x.fx], x.i), d = x.d, P = x.P;
  if (M.t === 'parafuso') { const L0 = l || comps({ mod, bit: x.b, p: { d } }).reduce((a, [, v]) => Math.abs(v - d * M.lp) < Math.abs(a - d * M.lp) ? v : a, 1e9), L = L0 > 1e8 ? r2(d * M.lp) : L0; const o = { ...base, ...EXTRA, enc: 'nenhum', d, ...(x.fx === 'mm' || x.fx === 'un' ? rs(P) : chapa(P, d)), l: L, ...M.m(y, d, P) }; o.lr = rosca(mod, o); return o; }
  if (M.t === 'porca') return { ...baseP, d, ...rs(P), fg: .3, fd: 0, fe: 1.2, h1: 0, lf: 0, dd: 0, la: 0, ha: 0, ga: 0, ...M.m(y, d, P) };
  return { d, di: 1, de: 2, h: 1, ab: 0, ho: 0, nd: 8, ...M.m(y, d, P) };
}
/** A peça ainda tem a cabeça, o encaixe, a ponta e o formato do modelo? */
export function igualModelo(q) { if (MOD[q.mod].ge) return false; const a = medidas(q.mod, q.bit, q.p.l), p = q.p; return ['cab', 'enc', 'ponta', 'pes', 'mp', 'ma'].every(k => a[k] === p[k]) && !(a.fd > 0) === !(p.fd > 0); }
/** Outra medida de rosca. Peça que já fugiu do modelo mantém o que a pessoa escolheu e cresce em proporção. */
export function outraBit(q, b, l) { const n = medidas(q.mod, b, l), p = q.p; if (q.t === 'parafuso' && !igualModelo(q)) { const f = n.d / p.d; for (const k in p) if (!['d', 'l', 'lr', 'passo', 'rp', 'ra', 're', 'cp', 'rs', 'ge'].includes(k)) n[k] = typeof p[k] === 'number' ? r2(p[k] * f) : p[k]; n.lr = rosca(q.mod, n); } else if (MOD[q.mod].ge) { const k = q.t === 'porca' ? 'mp' : 'ma'; formato(n, k, p[k], b); } if (p.rs) n.rs = p.rs; if (p.fu?.length) { const f = n.d / p.d; n.fu = p.fu.map(x => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'number' && !['n', 'a'].includes(k) ? r2(v * f) : v]))); } return n; }
/** Trecho roscado de norma para o comprimento atual. */
export function rosca(mod, p) { const M = MOD[mod], u = p.l - (p.cab === 'esc' ? p.hk : 0); if (M.par === 1) return r2(Math.min(u, parc(p.d, p.l))); if (M.par) return r2(Math.min(u, p.l * M.par)); return r2(Math.max(p.d * .5, u - (p.cab === 'nenhuma' ? 0 : p.passo * .8))); }

/* ---------- campos que a pessoa pode mudar ---------- */
const F = (k, l, min, sm, o = {}) => ({ k, l, min, sm, step: .1, u: 'mm', max: 1000, ...o }), pega = (T0, ks) => ks.map(k => T0.find(f => f.k === k));
const PF = G.TYPES.parafuso.f, PP = G.TYPES.porca.f, tem = (...c) => p => c.includes(p.cab);
const muda = (f, o) => ({ ...f, max: f.max ?? 1000, ...o });
export const ABAS = {
  especial: [],
  // as etapas vão da cabeça para a ponta
  parafuso: [['cab', 'Cabeça', [...pega(PF, ['cab', 'hs', 'hb', 'hk', 'br']), F('fd', 'Diâmetro da flange (0 = sem)', 0, 60, { when: tem('sext', 'quad', 'cil') }), F('fe', 'Espessura da borda da flange', .2, 8, { when: p => p.fd > 0 && tem('sext', 'quad', 'cil')(p) }), ...pega(PF, ['qc', 'qcs'])]], ['enc', 'Encaixe', pega(PF, ['enc', 'es', 'ep'])], ['pes', 'Pescoço', [...pega(PF, ['pes', 'pw', 'ph']), muda(PF.find(f => f.k === 'hl'), { l: 'Distância até a cabeça (0 = encostado)', sm: 20 }), muda(PF.find(f => f.k === 'hd'), { l: 'Grossura desse espaço' })]],
    ['tam', 'Tamanho', pega(PF, ['l', 'd'])], ['rosca', 'Rosca', [muda(PF.find(f => f.k === 'lr'), { l: 'Comprimento da rosca' }), ...pega(PF, ['passo', 'rp', 'ra', 're', 'rs'])]],
    ['ponta', 'Ponta', [{ k: 'ponta', l: 'Ponta', op: [['reta', 'Chanfrada'], ['agulha', 'Agulha'], ['broca', 'Broca']] }, muda(PF.find(f => f.k === 'cp'), { when: p => p.ponta === 'reta' }), F('pl', 'Comprimento da ponta', .5, 30, { when: p => p.ponta !== 'reta' }), F('pd', 'Diâmetro da broca', .5, 20, { when: p => p.ponta === 'broca' })]]],
  porca: [['tam', 'Tamanho', pega(PP, ['d'])], ['corpo', 'Formato', [{ k: 'mp', l: 'Formato', op: [['sext', 'Sextavada'], ['quad', 'Quadrada'], ['flange', 'Flangeada'], ['cega', 'Cega'], ['castelo', 'Castelo'], ['auto', 'Autotravante'], ['borb', 'Borboleta']], when: p => p.ge }, ...pega(PP, ['s', 'z']).map(f => f.k === 's' ? { ...f, l: 'Largura entre faces' } : f.k === 'z' ? { ...f, l: 'Altura total' } : f), F('h1', 'Altura do sextavado', .5, 60, { when: p => ['auto', 'cega', 'castelo'].includes(p.mp) }), F('dd', 'Diâmetro da calota ou da coroa', 1, 60, { when: p => ['cega', 'castelo'].includes(p.mp) }), F('lf', 'Largura dos rasgos', .3, 10, { when: p => p.mp === 'castelo' }), F('fd', 'Diâmetro da flange', 1, 80, { when: p => p.mp === 'flange' }), F('fe', 'Espessura da borda da flange', .2, 8, { when: p => p.mp === 'flange' }), F('la', 'Largura das asas', 2, 120, { when: p => p.mp === 'borb' }), F('ha', 'Altura das asas', 1, 60, { when: p => p.mp === 'borb' }), F('ga', 'Grossura das asas', .3, 12, { when: p => p.mp === 'borb' })]], ['rosca', 'Rosca', [...pega(PP, ['passo', 'rp', 'ra', 're', 'rs']), PP.find(f => f.k === 'fg')]]],
  arruela: [['tam', 'Tamanho', []], ['corpo', 'Formato', [{ k: 'ma', l: 'Formato', op: [['lisa', 'Lisa'], ['pressao', 'De pressão'], ['dext', 'Dentada externa'], ['dint', 'Dentada interna'], ['prato', 'Prato'], ['quad', 'Quadrada']], when: p => p.ge }, F('di', 'Diâmetro do furo', .5, 60), F('de', 'Diâmetro de fora', 1, 100)]], ['esp', 'Espessura', [F('h', 'Espessura', .1, 12, { step: .05 }), F('ab', 'Abertura das pontas', 0, 8, { when: p => p.ma === 'pressao' }), F('ho', 'Altura total do prato', .2, 14, { step: .05, when: p => p.ma === 'prato' }), F('nd', 'Quantidade de dentes', 4, 20, { step: 1, u: '', int: 1, max: 40, when: p => ['dext', 'dint'].includes(p.ma) })]]]
};

/* ---------- gravação na cabeça ---------- */
// cada letra: traços numa grade de 4 por 6 (coluna e linha)
const TR = { 0: '10 30 41 45 36 16 05 01 10', 1: '15 26 20', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 13|33 42 41 30 10 01', 4: '30 36 02 42', 5: '46 06 04 34 43 41 30 10 01', 6: '45 36 16 05 01 10 30 41 42 33 13 02', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '01 10 30 41 45 36 16 05 04 13 33 44', '.': '20 20', '-': '03 43', '/': '00 46', '+': '03 43|21 25', A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 00 40|03 33', F: '46 06 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '20 26', J: '46 41 30 10 01', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 30 41 45 36 16 05 01 10', P: '00 06 36 45 44 33 03', Q: '10 30 41 45 36 16 05 01 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|20 26', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40' };
export const limpaMarca = (s, n = 10) => typeof s === 'string' ? [...s.normalize('NFD').toUpperCase()].filter(c => c === ' ' || Object.hasOwn(TR, c)).join('').slice(0, n) : '';
export const MODOS = [['arco', 'Em arco'], ['circ', 'Em círculo'], ['reta', 'Em linha'], ['cruz', 'Em cruz']];
/** Gravação saneada. m = formato; tm = altura das letras em mm (0 = automática); ds = do centro ao meio das letras em mm (0 = automática); di = no círculo: volta (fecha sozinho), parte (ocupa ab graus, como um C) ou junto; sp = espaço entre as letras em %; g = giro; h = fundo ou altura em mm (0 = o app escolhe); v = cavada ou em relevo; li = linhas em cruz. */
export const limpaGrav = o => { const n = (k, d, a, b) => Number.isFinite(o?.[k]) ? Math.min(b, Math.max(a, o[k])) : d; return { a: limpaMarca(o?.a, 40), b: limpaMarca(o?.b, 40), m: MODOS.some(m => m[0] === o?.m) ? o.m : 'arco', tm: n('tm', 0, 0, 100), ds: n('ds', 0, 0, 500), di: ['volta', 'parte', 'junto'].includes(o?.di) ? o.di : 'volta', sp: n('sp', 100, 90, 1000), ab: n('ab', 270, 10, 350), g: n('g', 0, -180, 180), h: n('h', 0, 0, 5), v: o?.v === 'rel' ? 'rel' : 'cav', li: o?.li ? 1 : 0 }; };
/** Raio que já está aberto no topo da cabeça, por encaixe ou furo. */
export function vao(p) { const e = (t, s) => s / 2 * ({ allen: 1.155, fenda: 1 }[t] || 1); let r = p.enc && p.enc !== 'nenhum' ? e(p.enc, p.es) : 0; (p.fu || []).forEach(f => { const c = f.lado === 'cima'; if (f.k === 'cav' && c) r = Math.max(r, f.s / 2 * { red: 1, quad: 1.415, sext: 1.155 }[f.bo]); if (f.k === 'enc' && c) r = Math.max(r, e(f.t, f.s)); if (f.k === 'eixo' && (c || !f.p) || f.k === 'rosc' && c) r = Math.max(r, f.d / 2); }); return r; }
const AV = c => c === '.' || c === 'I' ? .45 : c === '1' || c === ' ' ? .6 : 1, PASSO = .92;
/** Cabeça que recebe o texto: largura, altura e o que já está aberto no meio. */
export const cabecaDe = q => { const t = q.t === 'especial' && q.p.tr[0]; return t ? { hs: t.s || t.d, hk: t.l, fu: q.p.fu } : q.p; };
/** Tamanhos do texto na cabeça p. Tudo o que é pedido sai exatamente do tamanho pedido, até o limite do que cabe; os limites voltam junto, para as barras. */
export function contaGrav(G0, p) {
  const H = p.hs / 2, Ro = H * .93, ri = vao(p), modo = G0.m === 'reta' && ri ? 'arco' : G0.m, circ = modo === 'circ', T = (modo === 'cruz' ? [] : circ ? [G0.a] : [G0.a, G0.b]).map((t, lado) => ({ lado, L: [...(t || '').trim()] })).filter(t => t.L.length); T.forEach(t => { t.A = t.L.map(AV); t.tot = t.A.reduce((a, b) => a + b, 0); });
  const tot = Math.max(.45, modo === 'arco' ? T.reduce((s, t) => s + t.tot, 0) : Math.max(0, ...T.map(t => t.tot))), di = circ ? G0.di : 'junto', volta = circ && di === 'volta', folga = volta ? .8 : 0, lim = (v, a, b) => Math.min(Math.max(a, b), Math.max(a, v)), busca = f => { let a = 0, b = Ro * 1.2; for (let i = 0; i < 44; i++) { const h = (a + b) / 2; f(h) ? a = h : b = h; } return a; }, baixo = Math.max(.15, p.hs * .03), r = { modo, T, tot, Ro, ri, volta, folga }, teto = (v, pad) => Math.min(pad, v);
  if (modo === 'reta') {
    const dy = T.length > 1 ? .7 : 0, cabe = (h, sp) => Math.hypot(tot * h * PASSO * sp / 2, h * (dy + .5)) <= Ro, mx = busca(h => cabe(h, 1)); r.hmax = mx; r.hmin = Math.min(baixo, mx); r.h = G0.tm > 0 ? lim(G0.tm, r.hmin, mx) : teto(mx, p.hs * (dy ? .22 : .28)); r.spmax = Math.max(1, 2 * Math.sqrt(Math.max(0, Ro * Ro - (r.h * (dy + .5)) ** 2)) / (tot * r.h * PASSO)); r.sp = lim(G0.sp / 100, .9, r.spmax); r.dy = dy; return r;
  }
  // ang = quanto da volta o texto pode ocupar (em cima e embaixo dividem a volta conforme o tamanho de cada um); por dentro da curva as letras nunca se encostam
  const cheio = circ ? 2 * Math.PI * .97 : 5.5, ang0 = volta ? 2 * Math.PI : di === 'parte' ? G0.ab * Math.PI / 180 : cheio, cruz = modo === 'cruz', mn = (h, sp = 1, an = ang0) => Math.max(ri ? ri + h * .58 : 0, cruz ? h * .9 : h * .5 + h * PASSO * sp * (tot + folga) / an), mx = h => Ro - h * (cruz ? .6 : .5), todo = di === 'parte' ? Math.max(ang0, 350 * Math.PI / 180) : ang0, sp0 = di === 'junto' && T.some(t => t.L.length > 1) ? 1.2 : 1;
  r.hmax = busca(h => mn(h, 1, todo) <= mx(h)); r.hmin = Math.min(baixo, r.hmax); r.h = G0.tm > 0 ? lim(G0.tm, r.hmin, r.hmax) : teto(busca(h => mn(h, cruz ? 1 : sp0) <= mx(h)), p.hs * (cruz ? .2 : .17)); const h = r.h;
  r.abmin = Math.min(350, Math.max(10, Math.ceil(h * PASSO * tot / Math.max(1e-6, mx(h) - h * .5) * 180 / Math.PI))); r.ab = lim(G0.ab, G0.tm > 0 ? r.abmin : 10, 350); const an = di === 'parte' ? r.ab * Math.PI / 180 : ang0; r.spmax = Math.max(1, (mx(h) - h * .5) * cheio / (h * PASSO * tot)); r.sp = di === 'junto' ? lim(G0.sp / 100, .9, r.spmax) : 1;
  r.rmax = mx(h); r.rmin = Math.min(r.rmax, mn(h, r.sp, an)); r.R = lim(G0.ds > 0 ? G0.ds : ri ? Math.max(H * .63, (ri + Ro) / 2) : H * (cruz ? .58 : .68), r.rmin, r.rmax); r.pas = volta ? 2 * Math.PI / (tot + folga) : di === 'parte' ? an / tot : h * PASSO * r.sp / (r.R - h * .5); return r;
}
/** Grava o texto no topo plano (altura z) do sólido b, cavado ou em relevo, e devolve o sólido novo. */
function letras(p, X, z, b) {
  const G0 = Array.isArray(p.gv) ? limpaGrav({ a: p.gv[0], b: p.gv[1] }) : p.gv, c0 = contaGrav(G0, p), { modo, T, Ro, ri, h, R } = c0, rel = G0.v === 'rel', dep = G0.h > 0 ? Math.min(G0.h, rel ? 5 : p.hk * .6) : Math.min(p.hs * .03, p.hk * .15, h * .3), S = [], gi = G0.g * rad, eps = Math.min(.05, dep * .3);
  const conta = (q, rt, e = 1) => rel ? X.Man.cylinder(dep + eps, rt * 1.15 * e, rt * .8 * e, 10).translate([q[0], q[1], z - eps]) : X.Man.cylinder(dep * 1.5, rt * .45 * e, rt * 1.2 * e, 10).translate([q[0], q[1], z - dep]), vira = ([x, y]) => gi ? [x * Math.cos(gi) - y * Math.sin(gi), x * Math.sin(gi) + y * Math.cos(gi)] : [x, y];
  /** Uma letra de altura h, com o centro em (cx, cy) e o alto dela apontando para o ângulo up. */
  const letra = (c, h, cx, cy, up) => { if (!TR[c]) return; const rt = h * .075, ux = Math.cos(up), uy = Math.sin(up), pt = q => { const x = (+q[0] - 2) / 6 * h, y = (+q[1] - 3) / 6 * h; return vira([cx + ux * y + uy * x, cy + uy * y - ux * x]); };
    for (const l of TR[c].split('|')) { let Q = l.split(' ').map(pt); if ('03689SCGOQJU'.includes(c) && Q.length > 2) Q = [Q[0], ...Q.slice(1).flatMap((b, i) => { const a = Q[i], m = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; return [m(.25), m(.75)]; }), Q[Q.length - 1]]; for (let j = 1; j < Q.length; j++) S.push(c === '.' ? conta(Q[0], rt, 1.35) : X.Man.hull([conta(Q[j - 1], rt), conta(Q[j], rt)])); } };
  // o texto fica centrado no alto; embaixo, ele vira para ser lido de frente
  if (modo === 'arco' || modo === 'circ') T.forEach(({ L, A, tot, lado }) => { let u = -tot / 2; L.forEach((c, i) => { const a = (u + A[i] / 2) * c0.pas; u += A[i]; const t = lado ? -Math.PI / 2 + a : Math.PI / 2 - a; letra(c, h, R * Math.cos(t), R * Math.sin(t), lado ? t + Math.PI : t); }); });
  if (modo === 'reta') T.forEach(({ L, A, tot }, i) => { let u = -tot / 2; L.forEach((c, j) => { letra(c, h, (u + A[j] / 2) * h * PASSO * c0.sp, c0.dy * h * (i ? -1 : 1), Math.PI / 2); u += A[j]; }); });
  if (modo === 'cruz') { const L = [...G0.a].filter(c => c !== ' ').slice(0, 4), q = Math.PI / 4, an = G0.li ? [3 * q, q, -3 * q, -q] : [2 * q, 0, -2 * q, 4 * q]; L.forEach((c, i) => letra(c, h, R * Math.cos(an[i]), R * Math.sin(an[i]), Math.PI / 2)); if (G0.li) { const rt = Math.min(h * .07, p.hs * .016), i0 = ri ? ri + rt * 2 : 0; for (let i = 0; i < 4; i++) { const f = r => vira([r * Math.cos(i * 2 * q), r * Math.sin(i * 2 * q)]); if (i0 < Ro * .9) S.push(X.Man.hull([conta(f(i0), rt), conta(f(Ro * .94), rt)])); } } }
  if (!S.length) return b; const U = X.Man.union(S); return rel ? X.Man.union([b, X.own(U, .5)]) : b.subtract(X.own(U, .5));
}

/* ---------- formas ---------- */
const flange = (p, X, r) => { const R = p.fd / 2, e = p.fe, i = Math.min(r, R * .98), h = Math.min(p.hk ?? p.z, e + (R - i) * Math.tan(24 * rad)), a = Math.min(e * .35, .4); return X.lathe([[0, 0], [R - a, 0], [R, a], [R, e - a * .6], [R - a, e], [i, h], [0, h]]); };
const vasa = (X, d, z0, z1) => X.cyl(d / 2, z0 - .5, z1 + .5);
export function registra() {
  G.registra('pf', 'Parafuso', (p, w, X) => {
    let q = { ...p }; const br = p.ponta === 'broca' ? Math.min(p.pl, p.l * .6) : 0; if (br) { q.l = p.l - br; q.lr = Math.min(p.lr, q.l); q.cp = r2(p.rp * .8); }
    const parts = [X.bolt(q, w)];
    if (p.fd > 0 && ['sext', 'quad', 'cil'].includes(p.cab)) { if (p.fd <= p.hs) w.push('A flange precisa ser mais larga que a cabeça.'); else parts.push(X.own(flange(p, X, p.hs / 2 * 1.02))); }
    if (br) { // broca: haste, ponta de 118 graus e dois canais
      const D = Math.min(p.pd || p.d * .8, p.d * .98), R = D / 2, z = -p.l, c = R * Math.tan(31 * rad); let b = X.lathe([[0, z], [R, z + c], [R, z + br + p.d * .15], [0, z + br + p.d * .15]]);
      const g = X.cyl(R * .62, z - 1, z + br * .86), f = X.Man.cube([R, R * 1.1, br * .86 + 1]); for (const s of [1, -1]) b = b.subtract(X.own(g.translate([s * R * .78, s * R * .3, 0]), .7)).subtract(X.own(f.translate([s > 0 ? R * .12 : -R * 1.12, s > 0 ? R * .08 : -R * 1.18, z - 1]), .7)); parts.push(X.own(b));
    }
    let b = parts.length > 1 ? X.Man.union(parts) : parts[0]; const z = b.boundingBox().max[2]; if (p.gv) b = letras(p, X, z, b); return p.fu?.length ? fura(b, p, z, X, w, G.pedacosDe) : b;
  });
  G.registra('tr', 'Peça por trechos', (p, w, X) => monta(p, w, X, G.pedacosDe, letras));
  const furada = f => (p, w, X) => { const b = f(p, w, X); return p.fu?.length ? fura(b, p, b.boundingBox().max[2], X, w, G.pedacosDe) : b; };
  G.registra('pc', 'Porca', furada((p, w, X) => {
    const m = p.mp, q = { ...p, fm: m === 'quad' ? 'quad' : m === 'borb' ? 'red' : 'sext', z: ['cega', 'auto'].includes(m) ? Math.min(p.h1, p.z * .95) : p.z }, vaza = b => b.subtract(X.own(vasa(X, p.d + p.fg, 0, p.z), .8)); let b = X.porca(q, w);
    if (m === 'flange') b = X.Man.union([b, X.own(vaza(flange(p, X, p.s / 2 * 1.02)))]);
    if (m === 'cega') { const h = q.z, R = Math.min(p.dd, p.s * .99) / 2, H = p.z - h, rr = Math.min(R, H), pts = [[0, h - .01], [R, h - .01], [R, h + H - rr]]; for (let i = 1; i <= 20; i++) { const a = i / 20 * Math.PI / 2; pts.push([i === 20 ? 0 : R * Math.cos(a), h + H - rr + rr * Math.sin(a)]); } b = X.Man.union([b, X.own(X.lathe(pts))]); }
    if (m === 'auto') { const h = q.z, R = p.s / 2 * .97, e = Math.min(R - p.d / 2, p.s * .12), t = p.z, n = Math.min(e * .45, (t - h) * .4); b = X.Man.union([b, X.own(X.lathe([[p.d / 2 + p.fg, h - .01], [R, h - .01], [R, t - n * 1.6], [R - n * .5, t - n * .5], [R - n * 1.6, t], [R - e * 1.15, t], [R - e * 1.15, t - e * .3], [R - e * .8, t - e * .3], [R - e * .8, h + .02], [p.d / 2 + p.fg, h + .02]]))]); }
    if (m === 'castelo') { const h = p.h1, R = Math.min(p.dd, p.s / Math.cos(Math.PI / 6)) / 2; if (p.dd < p.s * .995) b = b.subtract(X.own(X.lathe([[R, h + (p.z - h) * .12], [p.s, h + (p.z - h) * .12], [p.s, p.z + 1], [R, p.z + 1]]))); const c = X.Man.cube([p.s * 2, p.lf, p.z], true); for (let i = 0; i < 3; i++) b = b.subtract(X.own(c.rotate([0, 0, 60 * i]).translate([0, 0, h + p.z / 2]), .8)); }
    if (m === 'borb') { const g = p.ga, H = p.ha, r = H * .3, asa = s => { const c = (x, z, a) => X.Man.cylinder(g, a, a, 40).rotate([90, 0, 0]).translate([s * x, g / 2, z]); return X.Man.hull([c(p.s * .3, Math.min(p.z * .45, p.s * .3), Math.min(p.z * .42, p.s * .28)), c(p.la / 2 - r, H - r, r)]); }; b = X.Man.union([b, X.own(vaza(X.Man.union([asa(1), asa(-1)])))]); }
    return b;
  }));
  G.registra('ny', 'Anel de nylon', (p, w, X) => { const h = Math.min(p.h1, p.z * .95), R = p.s / 2 * .97, e = Math.min(R - p.d / 2, p.s * .12), o = R - e * .82, i = p.d / 2 * .93, t = p.z - e * .34; return X.own(X.lathe([[i + .15, h + .03], [o, h + .03], [o, t], [i + .15, t], [i, t - .15], [i, h + .18]])); });
  G.registra('ar', 'Arruela', furada((p, w, X) => {
    let { di, de, h } = p; if (di >= de * .97) { di = de * .9; w.push('O furo precisa ser menor que o diâmetro de fora.'); } const a = di / 2, b = de / 2, m = p.ma;
    if (m === 'quad') { const c = h * .08, sq = i => [[b - i, -b + i], [b - i, b - i], [-b + i, b - i], [-b + i, -b + i]]; return X.own(X.block(sq, h, ['chanfro', c], ['chanfro', c], b, w)).subtract(X.own(vasa(X, di, 0, h), .8)); }
    if (m === 'prato') { const H = Math.max(p.ho, h * 1.02), dz = H - h, c = h * .1; return X.own(X.lathe([[b - c, 0], [b, c], [b, h * .9], [b - c, h], [a + c, h + dz], [a, h + dz - c], [a, dz]])); }
    if (m === 'pressao') { const N = X.seg(b) * 2, gap = Math.min(.32, h * .9 / b), V = [], T = [], c = h * .07, sec = [[a + c, 0], [b - c, 0], [b, c], [b, h - c], [b - c, h], [a + c, h], [a, h - c], [a, c]], K = sec.length; for (let i = 0; i <= N; i++) { const u = i / N, t = gap / 2 + u * (2 * Math.PI - gap), z = p.ab * u; for (const [r, y] of sec) { const g = t + (y / h - .5) * .5 * h / b * (i === 0 || i === N ? 1 : Math.max(0, 1 - Math.min(i, N - i) / 6)); V.push(r * Math.cos(g), r * Math.sin(g), z + y); } } for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const s = i * K + j, q = i * K + (j + 1) % K; T.push(s, q + K, q, s, s + K, q + K); } for (let j = 1; j < K - 1; j++) { T.push(0, j, j + 1); const o = N * K; T.push(o, o + j + 1, o + j); } return X.own(X.malha(V, T)); }
    if (m === 'dext' || m === 'dint') { const ext = m === 'dext', n = Math.max(4, Math.round(p.nd)), L = b - a, r1 = ext ? a + L * .42 : b - L * .42, anel = ext ? X.lathe([[a, 0], [r1, 0], [r1, h], [a, h]]) : X.lathe([[r1, 0], [b, 0], [b, h], [r1, h]]), rm = ext ? r1 : a, cp = ext ? b - r1 + L * .12 : r1 - a + L * .12, wd = 2 * Math.PI * (ext ? (r1 + b) / 2 : (a + r1) / 2) / n * .66, d0 = X.Man.cube([cp, wd, h], true).rotate([24, 0, 0]).translate([ext ? r1 - L * .12 + cp / 2 : a + cp / 2, 0, h / 2]); let t = X.Man.union(Array.from({ length: n }, (_, i) => d0.rotate([0, 0, 360 / n * i]))); const lim = ext ? X.cyl(b, -h * 4, h * 5) : X.cyl(b, -h * 4, h * 5).subtract(X.cyl(a, -h * 5, h * 6)); return X.own(X.Man.union([anel, t.intersect(lim)])); }
    const c = Math.min(h * .14, (b - a) * .1); return X.own(X.lathe([[a, 0], [b - c, 0], [b, c], [b, h - c], [b - c, h], [a + c * .5, h], [a, h - c * .5]]));
  }));
}
