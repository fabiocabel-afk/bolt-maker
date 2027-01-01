// Motor de geometria: tudo em milímetros, eixo Z para cima.
import { vazio } from './casca.js';
import { filetes } from './emenda.js';
import { espiral, miolo, medidas, costura, alca, ajeita, ESPIRAIS, ALCAS, RISCO_ALCA } from './varre.js';
export { ESPIRAIS, ALCAS, RISCO_ALCA };
import * as AC from './acab.js';
import * as L from './livre.js';
import { Matrix4, Euler, Vector3, Quaternion } from 'three';

let W, Man, CS, bag = [];
const rad = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function initGeo(mod) {
  W = mod; W.setup(); Man = W.Manifold; CS = W.CrossSection;
  // Todo sólido criado entra numa "sacola" e é liberado da memória ao final do cálculo.
  const wrap = (o, k) => {
    const f = o[k]; if (typeof f !== 'function') return;
    o[k] = function (...a) { const r = f.apply(this, a); if (r && typeof r.delete === 'function') bag.push(r); return r; };
  };
  ['cube', 'cylinder', 'sphere', 'extrude', 'revolve', 'union', 'difference', 'intersection', 'hull', 'levelSet'].forEach(k => wrap(Man, k));
  // Os métodos moram no protótipo das instâncias, que não é o mesmo de Man.prototype.
  const cubo = W.Manifold.cube(1), quad = W.CrossSection.square(1), MP = Object.getPrototypeOf(cubo), CP = Object.getPrototypeOf(quad);
  cubo.delete(); quad.delete(); bag = []; L.setLib(W, Man, m => bag.push(m));
  ['transform', 'translate', 'rotate', 'scale', 'mirror', 'add', 'subtract', 'intersect', 'trimByPlane', 'hull', 'asOriginal', 'slice'].forEach(k => wrap(MP, k));
  ['nonZero', 'evenOdd', 'circle', 'square', 'union'].forEach(k => wrap(CS, k));
  ['offset', 'intersect', 'subtract', 'add', 'translate', 'scale', 'simplify', 'extrude'].forEach(k => wrap(CP, k));
}
export function scoped(fn) {
  const old = bag; bag = []; let r;
  try { r = fn(); } finally {
    const s = new Set(bag); bag = old;
    for (const x of s) if (x !== r) { try { x.delete(); } catch (e) { /* já liberado */ } }
  }
  return r;
}

/* ---------- tabelas métricas (valores nominais de catálogo) ---------- */
// passo, sextavado s/k, cilíndrica dk/k/allen, abaulada dk/k/allen, escareada dk/allen, porca m, arruela di/de/h, furo de passagem
export const M = {
  M2: [.4, 4, 1.4, 3.8, 2, 1.5, 3.5, 1.1, 1.3, 4, 1.3, 1.6, 2.2, 5, .3, 2.4],
  'M2.5': [.45, 5, 1.7, 4.5, 2.5, 2, 4.7, 1.4, 1.5, 5, 1.5, 2, 2.7, 6, .5, 2.9],
  M3: [.5, 5.5, 2, 5.5, 3, 2.5, 5.7, 1.65, 2, 6, 2, 2.4, 3.2, 7, .5, 3.4],
  M4: [.7, 7, 2.8, 7, 4, 3, 7.6, 2.2, 2.5, 8, 2.5, 3.2, 4.3, 9, .8, 4.5],
  M5: [.8, 8, 3.5, 8.5, 5, 4, 9.5, 2.75, 3, 10, 3, 4.7, 5.3, 10, 1, 5.5],
  M6: [1, 10, 4, 10, 6, 5, 10.5, 3.3, 4, 12, 4, 5.2, 6.4, 12, 1.6, 6.6],
  M8: [1.25, 13, 5.3, 13, 8, 6, 14, 4.4, 5, 16, 5, 6.8, 8.4, 16, 1.6, 9],
  M10: [1.5, 16, 6.4, 16, 10, 8, 17.5, 5.5, 6, 20, 6, 8.4, 10.5, 20, 2, 11],
  M12: [1.75, 18, 7.5, 18, 12, 10, 21, 6.6, 8, 24, 8, 10.8, 13, 24, 2.5, 13.5],
  M16: [2, 24, 10, 24, 16, 14, 28, 8.8, 10, 30, 10, 14.8, 17, 30, 3, 17.5],
  M20: [2.5, 30, 12.5, 30, 20, 17, 35, 11, 12, 36, 12, 18, 21, 37, 3, 22]
};
export const mD = k => +k.slice(1);
export const r2 = v => Math.round(v * 1000) / 1000;
export const profISO = P => r2(.6134 * P);

export function headDims(k, cab) {
  const t = M[k], d = mD(k);
  if (cab === 'sext' || cab === 'quad') return { hs: t[1], hk: t[2], es: t[5], ep: r2(t[2] * .5) };
  if (cab === 'cil') return { hs: t[3], hb: t[3], hk: t[4], es: t[5], ep: r2(d * .5) };
  if (cab === 'abau') return { hs: t[6], hk: t[7], es: t[8], ep: r2(t[7] * .6) };
  if (cab === 'esc') return { hs: t[9], hb: d, br: 0, hk: r2((t[9] - d) / 2), es: t[10], ep: r2((t[9] - d) / 2 * .6) };
  if (cab === 'bola') return { hs: r2(d * 1.8), hk: 0, es: t[8], ep: r2(d * .5) };
  return { hs: t[1], hk: t[2], es: r2(d * .4), ep: r2(d * .5) };
}

/* ---------- campos de cada forma ---------- */
const F = (k, l, d, min, sm, o = {}) => ({ k, l, d, min, sm, step: .1, u: 'mm', ...o });
const RET = [['reta', 'Reta'], ['chanfro', 'Chanfro'], ['redonda', 'Redonda']], PAD = [['pad', 'Padrão'], ...RET];
const borda = [
  { k: 'bt', l: 'Bordas de cima', d: 'reta', op: RET }, F('bc', 'Tamanho em cima', 1, .1, 10, { when: p => p.bt !== 'reta' }),
  { k: 'bb', l: 'Bordas de baixo', d: 'reta', op: RET }, F('bbc', 'Tamanho embaixo', 1, .1, 10, { when: p => p.bb !== 'reta' })];
const vert = (x, w = () => true, g) => [{ k: x + 'v', l: 'Quinas verticais (entre as faces)', d: 'reta', op: RET, when: w, g }, F(x + 'vs', 'Tamanho nas verticais', 1, .05, 20, { step: .05, when: p => w(p) && p[x + 'v'] !== 'reta', g })];
/** Quinas de cima, de baixo e verticais, cada uma por conta própria. "Padrão" = acabamento comum de fábrica. */
const quinas = (x, g, w = () => true, wv = w) => [
  { k: x + 'c', l: 'Quinas de cima', d: 'pad', op: PAD, when: w, g }, F(x + 'cs', 'Tamanho em cima', .8, .05, 10, { step: .05, when: p => w(p) && ['chanfro', 'redonda'].includes(p[x + 'c']), g }),
  { k: x + 'b', l: 'Quinas de baixo', d: 'pad', op: PAD, when: w, g }, F(x + 'bs', 'Tamanho embaixo', .8, .05, 10, { step: .05, when: p => w(p) && ['chanfro', 'redonda'].includes(p[x + 'b']), g }), ...vert(x, wv, g)];
const rosca = w => [
  F('passo', 'Passo (distância entre fios)', 1.25, .2, 6, { step: .05, when: w }),
  F('rp', 'Profundidade da rosca', .767, .05, 4, { step: .01, when: w }),
  F('ra', 'Ângulo do fio', 60, 10, 100, { step: 1, u: '°', when: w }),
  F('re', 'Número de entradas', 1, 1, 4, { step: 1, u: '', int: 1, max: 6, when: w }),
  { k: 'rs', l: 'Sentido da rosca', d: 'dir', op: [['dir', 'Direita'], ['esq', 'Esquerda']], when: w }];
export const TYPES = {
  caixa: { n: 'Caixa', desc: 'Bloco com cantos retos ou arredondados', f: [
    F('x', 'Largura', 40, .1, 200), F('y', 'Profundidade', 30, .1, 200), F('z', 'Altura', 20, .1, 200),
    F('rc', 'Raio das quinas verticais', 0, 0, 30), ...borda] },
  cilindro: { n: 'Cilindro', desc: 'Pino, eixo, disco', f: [F('d', 'Diâmetro', 20, .1, 200), F('z', 'Altura', 30, .1, 200), ...borda] },
  esfera: { n: 'Esfera', desc: 'Bola inteira ou cortada na base', f: [F('d', 'Diâmetro', 30, .1, 200), F('ct', 'Corte na base', 0, 0, 100)] },
  prisma: { n: 'Sextavado', desc: 'De 3 a 12 lados, medida entre faces', f: [
    F('nl', 'Número de lados', 6, 3, 12, { step: 1, u: '', int: 1, max: 12 }), F('s', 'Medida entre faces', 20, .1, 150), F('z', 'Altura', 15, .1, 200), ...borda, ...vert('q')] },
  cone: { n: 'Cone', desc: 'Ponta ou tronco de cone', f: [F('d', 'Diâmetro da base', 30, .1, 200), F('d2', 'Diâmetro do topo', 0, 0, 200), F('z', 'Altura', 30, .1, 200)] },
  tubo: { n: 'Tubo', desc: 'Bucha, anel reto, espaçador', f: [F('d', 'Diâmetro externo', 24, .2, 200), F('di', 'Diâmetro interno', 16, .1, 200), F('z', 'Altura', 30, .1, 200)] },
  anel: { n: 'Anel', desc: 'Rosquinha, anel de vedação', f: [F('d', 'Diâmetro externo', 30, .5, 200), F('e', 'Espessura', 4, .1, 50)] },
  parafuso: { n: 'Parafuso', desc: 'Cabeça, encaixe e rosca ajustáveis', f: [
    F('d', 'Diâmetro da rosca', 8, .5, 40), F('l', 'Comprimento', 30, .5, 150), F('lr', 'Trecho com rosca', 22, 0, 150),
    { k: 'cab', l: 'Cabeça', d: 'sext', op: [['sext', 'Sextavada'], ['quad', 'Quadrada'], ['cil', 'Cilíndrica'], ['esc', 'Cônica (embutida)'], ['abau', 'Abaulada'], ['bola', 'Esfera'], ['nenhuma', 'Sem cabeça']] },
    F('hs', 'Largura da cabeça', 13, .5, 80, { when: p => p.cab !== 'nenhuma' }),
    F('hb', 'Largura da cabeça embaixo', 13, .5, 80, { when: p => ['cil', 'esc'].includes(p.cab) }),
    F('hk', 'Altura da cabeça', 5.3, .2, 40, { when: p => ['sext', 'quad', 'cil', 'abau', 'esc'].includes(p.cab) }),
    F('br', 'Borda reta no topo', 0, 0, 10, { step: .05, when: p => p.cab === 'esc' }),
    ...quinas('q', 'Quinas da cabeça', p => ['sext', 'quad', 'cil'].includes(p.cab), p => ['sext', 'quad'].includes(p.cab)),
    { k: 'enc', l: 'Encaixe da chave', d: 'nenhum', op: [['nenhum', 'Nenhum'], ['allen', 'Allen'], ['phillips', 'Phillips'], ['fenda', 'Fenda'], ['torx', 'Torx']] },
    F('es', 'Tamanho do encaixe', 6, .3, 30, { when: p => p.enc !== 'nenhum' }),
    F('ep', 'Profundidade do encaixe', 2.6, .1, 30, { when: p => p.enc !== 'nenhum' }),
    { k: 'pes', l: 'Pescoço (entre a cabeça e a rosca)', d: 'nao', op: [['nao', 'Sem pescoço'], ['sext', 'Sextavado'], ['quad', 'Quadrado'], ['red', 'Redondo liso'], ['2f', 'Dois lados planos']] },
    F('pw', 'Largura do pescoço', 11, .3, 80, { when: p => p.pes !== 'nao' }), F('ph', 'Altura do pescoço', 4, .1, 100, { when: p => p.pes !== 'nao' }),
    ...quinas('n', 'Quinas do pescoço', p => p.pes !== 'nao', p => ['sext', 'quad'].includes(p.pes)),
    F('hl', 'Comprimento da haste fina', 0, 0, 60, { when: p => p.cab !== 'nenhuma' && (p.cab === 'bola' || p.pes !== 'nao') }),
    F('hd', 'Diâmetro da haste fina', 6, .2, 60, { when: p => p.cab !== 'nenhuma' && p.hl > 0 && (p.cab === 'bola' || p.pes !== 'nao') }),
    ...rosca(p => p.lr > 0), F('cp', 'Chanfro da ponta', .8, 0, 5, { step: .05 })] },
  porca: { n: 'Porca', desc: 'Rosca interna com folga', f: [
    F('d', 'Diâmetro da rosca', 8, .5, 40),
    { k: 'fm', l: 'Formato', d: 'sext', op: [['sext', 'Sextavada'], ['quad', 'Quadrada'], ['red', 'Redonda']] },
    F('s', 'Largura', 13, 1, 80), F('z', 'Altura', 6.8, .3, 60),
    F('fg', 'Folga no diâmetro', .3, 0, 2, { step: .05 }), ...quinas('q', 'Quinas da porca', () => true, p => p.fm !== 'red'), ...rosca()] },
  soquete: { n: 'Soquete esférico', desc: 'Cavidade onde a esfera encaixa e articula', f: [
    F('d', 'Diâmetro da esfera', 13, .5, 80), F('fg', 'Folga no diâmetro', .3, 0, 2, { step: .05 }),
    F('de', 'Diâmetro externo', 20, 1, 120), F('z', 'Altura', 14, 1, 120),
    F('ab', 'Quanto abraça a esfera', 30, 0, 70, { step: 1, u: '%', max: 70 }),
    F('nf', 'Fendas para abrir ao encaixar', 4, 0, 8, { step: 1, u: '', int: 1, max: 12 }), F('lf', 'Largura das fendas', 1.2, .1, 10, { when: p => p.nf > 0 })] },
  giro: { n: 'Peça girada', desc: 'Perfil riscado, girado em 360°', trace: 1, f: [
    F('alt', 'Altura', 100, .1, 400), F('diam', 'Maior diâmetro', 60, .1, 400),
    { k: 'oco', l: 'Interior', d: 'macico', op: [['macico', 'Maciço'], ['aberto', 'Oco, boca aberta'], ['fechado', 'Oco fechado']] },
    F('esp', 'Espessura da parede', 2, .2, 20, { when: p => p.oco !== 'macico' }),
    F('fun', 'Espessura do fundo', 3, .2, 30, { when: p => p.oco !== 'macico' })] },
  contorno: { n: 'Contorno', desc: 'Desenho fechado com espessura', trace: 1, f: [
    F('larg', 'Largura', 50, .1, 400), F('alt', 'Altura', 50, .1, 400), F('e', 'Espessura', 5, .1, 100)] },
  caminho: { n: 'Tubo no caminho', desc: 'Alça, cabo, arame', trace: 1, f: [
    F('larg', 'Largura do caminho', 50, .1, 400), F('alt', 'Altura do caminho', 50, .1, 400),
    F('d', 'Grossura', 8, .1, 60, { when: p => !p.est }), F('e', 'Largura do tubo', 8, .1, 60, { when: p => !p.est })] },
  espiral: { n: 'Espiral', desc: 'Mola, rosca, serpentina', f: [
    { k: 'pf', l: 'Perfil', d: 'red', op: [['red', 'Redondo'], ['ret', 'Retangular'], ['trap', 'Trapézio'], ['tri', 'Triângulo'], ['risco', 'Riscado']] },
    F('la', 'Largura do perfil', 2, .1, 40, { when: p => p.mi === 'sem' }), F('al', 'Altura do perfil', 2, .1, 40),
    F('pt', 'Largura da ponta', 45, 0, 100, { step: 1, u: '%', max: 100, when: p => p.pf === 'trap' }), F('qa', 'Arredondar quinas', 0, 0, 10, { when: p => ['ret', 'trap', 'tri'].includes(p.pf) && p.mi === 'sem' }),
    F('inc', 'Inclinação do perfil', 0, -60, 60, { step: 1, u: '°', max: 60 }),
    { k: 'mv', l: 'Voltas', d: 'passo', op: [['passo', 'Pela distância'], ['voltas', 'Pela quantidade']] },
    F('passo', 'Distância entre as voltas', 5, .1, 80, { when: p => p.mv === 'passo' }), F('nv', 'Quantidade de voltas', 8, .1, 40, { u: '', max: 300, when: p => p.mv === 'voltas' }),
    { k: 'pv', l: 'Distância no caminho', d: 'nao', op: [['nao', 'Sempre igual'], ['sim', 'Vai mudando']], when: p => p.mv === 'passo' }, F('passo2', 'Distância lá em cima', 10, .1, 80, { when: p => p.mv === 'passo' && p.pv === 'sim' }),
    F('h', 'Altura total', 40, .5, 300), F('d', 'Diâmetro de fora', 20, .5, 200), { k: 'cn', l: 'Diâmetro no caminho', d: 'nao', op: [['nao', 'Sempre igual'], ['sim', 'Cônico']] }, F('d2', 'Diâmetro lá em cima', 12, .5, 200, { when: p => p.cn === 'sim' }),
    { k: 'mi', l: 'Miolo', d: 'sem', op: [['sem', 'Sem miolo'], ['reto', 'Reto'], ['cone', 'Cônico'], ['zonas', 'Três zonas']] }, F('dm', 'Diâmetro do miolo', 10, .2, 200, { when: p => p.mi !== 'sem' }), F('dm2', 'Miolo lá em cima', 14, .2, 200, { when: p => ['cone', 'zonas'].includes(p.mi) }),
    F('z1', 'Trecho inicial reto', 50, 0, 100, { step: 1, u: '%', max: 100, when: p => p.mi === 'zonas' }), F('z2', 'Trecho em que engrossa', 25, 0, 100, { step: 1, u: '%', max: 100, when: p => p.mi === 'zonas' }), F('di', 'Furo no centro (0 = maciço)', 0, 0, 200, { when: p => p.mi !== 'sem' }),
    { k: 'en', l: 'Espirais juntas', d: 1, min: 1, sm: 8, max: 12, step: 1, u: '', int: 1 }, { k: 'rs', l: 'Sentido', d: 'dir', op: [['dir', 'Direita'], ['esq', 'Esquerda']] },
    { k: 'po', l: 'Pontas', d: 'reta', op: [['reta', 'Cortadas'], ['fina', 'Afinando'], ['plana', 'Apoio plano']] }, F('fg', 'Folga (para usar como furo)', 0, 0, 2, { step: .05 })] },
  foto: { n: 'Foto', desc: 'Imagem de referência', f: [F('larg', 'Largura', 100, 1, 1000), F('alt', 'Altura', 100, 1, 1000), F('op', 'Opacidade', 70, 5, 100, { step: 1, u: '%', max: 100 })] },
  livre: { n: 'Desenho', desc: 'Formas, linhas e faces que você puxa', f: [] },
  grupo: { n: 'Grupo', desc: 'Peças combinadas', f: [
    { k: 'op', l: 'Combinação', d: 'unir', op: [['unir', 'Unir'], ['tirar', 'Subtrair'], ['comum', 'Interseção'], ['partes', 'Por pedaços']] },
    { k: 'um', l: 'Material', d: 'nao', op: [['nao', 'Cada parte com o seu'], ['sim', 'Um só na peça toda']] },
    { k: 'em', l: 'Emenda entre as peças', d: 'dir', op: [['dir', 'Direta'], ['red', 'Arredondada']], when: p => ['unir', 'partes'].includes(p.op) }, F('er', 'Raio da emenda', 3, .3, 20, { when: p => ['unir', 'partes'].includes(p.op) && p.em === 'red' })] }
};
export const HOLE = [
  { k: 't', l: 'Tipo de furo', d: 'liso', op: [['liso', 'Liso'], ['esc', 'Escareado'], ['reb', 'Com rebaixo'], ['rosca', 'Com rosca']] },
  F('d', 'Diâmetro', 5, .2, 60),
  { k: 'ps', l: 'Fundo', d: 'pas', op: [['pas', 'Atravessa'], ['cego', 'Cego']] },
  F('pf', 'Profundidade', 10, .1, 100, { when: h => h.ps === 'cego' }),
  F('dc', 'Diâmetro do rebaixo', 10, .3, 80, { when: h => h.t === 'esc' || h.t === 'reb' }),
  F('ae', 'Ângulo do cone', 90, 20, 160, { step: 1, u: '°', max: 170, when: h => h.t === 'esc' }), F('br', 'Borda reta no topo', 0, 0, 20, { step: .05, when: h => h.t === 'esc' }),
  F('pc', 'Profundidade do rebaixo', 4, .1, 60, { when: h => h.t === 'reb' }),
  F('fg', 'Folga no diâmetro', .3, 0, 2, { step: .05, when: h => h.t === 'rosca' }),
  ...rosca(h => h.t === 'rosca'),
  { k: 'rep', l: 'Repetir', d: 'um', op: [['um', 'Um só'], ['linha', 'Em linha'], ['circ', 'Em círculo']] },
  F('rq', 'Quantidade', 4, 2, 24, { step: 1, u: '', int: 1, max: 60, when: h => h.rep !== 'um' }),
  F('rd', 'Distância entre furos', 10, .1, 100, { when: h => h.rep === 'linha' }),
  F('rc', 'Diâmetro do círculo', 20, .1, 200, { when: h => h.rep === 'circ' })
];
/** Modelos prontos com pescoço (medidas aproximadas de catálogo; ajuste conforme a peça real). */
const near = (o, d, k) => o[d] || k.map(v => r2(v * d));
export const MODELS = {
  esf: { n: 'Pino esférico', desc: 'Cabeça de esfera, pescoço sextavado', set(p) { const d = p.d, [b, s] = near({ 5: [8, 7], 6: [10, 8], 8: [13, 11], 10: [16, 13], 12: [19, 16] }, d, [1.6, 1.35]); Object.assign(p, { cab: 'bola', enc: 'nenhum', hs: b, pes: 'sext', pw: s, ph: r2(d * .5), hd: r2(b * .55), hl: r2(b * .3), l: r2(d * 2), lr: r2(d * 2) }); } },
  fran: { n: 'Parafuso francês', desc: 'Cabeça lisa, pescoço quadrado', set(p) { const d = p.d, [a, k, v, f] = near({ 5: [13, 3.1, 5.3, 3.8], 6: [16, 3.6, 6.3, 4.3], 8: [20, 4.6, 8.3, 5.3], 10: [24, 5.1, 10.3, 6.3], 12: [30, 6.6, 12.4, 8.3], 16: [38, 8.6, 16.4, 12.3], 20: [46, 10.6, 20.5, 15.3] }, d, [2.6, .6, 1.05, .75]); Object.assign(p, { cab: 'abau', enc: 'nenhum', hs: a, hk: k, pes: 'quad', pw: v, ph: f, hl: 0, l: r2(d * 5), lr: r2(d * 2.5) }); } },
  emb: { n: 'Parafuso embutido', desc: 'Cabeça cônica que some dentro da peça', set(p) { const d = p.d, k = Object.keys(M).reduce((a, x) => Math.abs(mD(x) - d) < Math.abs(mD(a) - d) ? x : a), s = d / mD(k), h = headDims(k, 'esc'); for (const x in h) h[x] = r2(h[x] * s); Object.assign(p, h, { cab: 'esc', enc: 'phillips', es: r2(d * 1.05), ep: r2(h.hk * .75), pes: 'nao', hl: 0, l: r2(d * 4), lr: r2(d * 3) }); } },
  omb: { n: 'Parafuso de ombro', desc: 'Pescoço liso que serve de eixo', set(p) { const d = p.d, [o, a, k, s, b] = near({ 5: [6, 10, 4.5, 3, 9.5], 6: [8, 13, 5.5, 4, 11], 8: [10, 16, 7, 5, 13], 10: [13, 18, 9, 6, 16], 12: [16, 24, 11, 8, 18], 16: [20, 30, 14, 10, 22], 20: [25, 36, 16, 12, 27] }, d, [1.25, 2, .9, .6, 1.8]); Object.assign(p, { cab: 'cil', enc: 'allen', hs: a, hb: a, hk: k, es: s, ep: r2(k * .5), pes: 'red', pw: o, ph: r2(o * 2), hl: 0, l: b, lr: b }); } }
};
export const neckDef = (p, t = p.pes) => { const [a, b] = { sext: [1.35, .5], quad: [1.05, .65], red: [1.25, 1.5], '2f': [1.3, .5] }[t] || [1.35, .5]; p.pw = r2(p.d * a); p.ph = r2(p.d * b); };
/** Peças salvas antes destes campos: completa com os valores que mantêm a forma igual. */
export function upgrade(t, p) {
  p = { ...p }; if (t === 'parafuso' && p.hb === undefined && p.d) { if (p.cab === 'esc') { p.hb = p.d; p.hk = Math.max(.2, (p.hs - p.d) / 2); } else p.hb = p.hs; }
  if (['caixa', 'cilindro', 'prisma'].includes(t) && p.bb === undefined && p.bt !== undefined) { p.bb = p.bt; p.bbc = p.bc; } return p;
}
export const HARD_MAX = 200000;
// Ferragens e furos continuam com o limite de 5 m: uma rosca de centenas de metros teria voltas demais para o aparelho.
[TYPES.parafuso.f, TYPES.porca.f, TYPES.soquete.f, HOLE].flat().forEach(f => { if (f.u === 'mm' && f.max === undefined) f.max = 5000; });
export const defaults = fs => Object.fromEntries(fs.map(f => [f.k, f.d]));

/* ---------- blocos de construção ---------- */
let Q = 1; // 1 = qualidade final, 0 = rascunho enquanto arrasta
const seg = r => { const t = Q ? .012 : .06; const n = Math.PI / Math.acos(1 - Math.min(.5, t / Math.max(r, .05))); return clamp(Math.ceil(n / 8) * 8, Q ? 32 : 24, Q ? 176 : 56); };
const circ = (r, n = seg(r)) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]);
const ngon = (n, ap, rot = 0) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * 2 * Math.PI + rot, R = ap / Math.cos(Math.PI / n); return [R * Math.cos(a), R * Math.sin(a)]; });
const cyl = (r, z0, z1, r1 = r) => Man.cylinder(z1 - z0, r, r1, seg(Math.max(r, r1))).translate([0, 0, z0]);
const lathe = pts => Man.revolve([pts], seg(Math.max(...pts.map(p => p[0]))));

/** Bloco convexo com bordas próprias em cima e embaixo. ring(ins, t): contorno recuado; t = 0 base, 1 topo. */
function block(ring, z, top, bot, maxB, w, taper) {
  const cs = [bot, top].map(e => { let c = e[0] === 'chanfro' || e[0] === 'redonda' ? e[1] : 0; const lim = Math.min(maxB, z / 2) * .999; if (c > lim) { c = lim; w.push('A borda foi limitada ao máximo que cabe na peça.'); } return c; });
  if (!cs[0] && !cs[1] && !taper) return Man.extrude([ring(0, 0)], z);
  const pts = []; [bot, top].forEach((e, t) => { const c = cs[t], lv = []; if (!c) lv.push([0, 0]); else if (e[0] === 'chanfro') lv.push([c, 0], [0, c]); else { const n = Q ? 7 : 3; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; lv.push([c * (1 - Math.sin(a)), c * (1 - Math.cos(a))]); } } for (const [ins, h] of lv) for (const [x, y] of ring(ins, t)) pts.push([x, y, t ? z - h : h]); });
  return Man.hull(pts);
}
const prism = (poly, z, bt, bc, maxB, w) => block(poly, z, [bt, bc], [bt, bc], maxB, w);
/** Polígono com as quinas verticais retas, chanfradas ou redondas. */
function corners(n, ap, tp, size, w, chave = true, rot = 0) {
  const t = Math.tan(Math.PI / n); let r = tp === 'reta' ? 0 : size; const lim = tp === 'redonda' ? ap * .98 : ap * t * .92; if (r > lim) { r = lim; w && w.push('As quinas verticais foram limitadas ao máximo que cabe.'); }
  if (chave && w && r && (tp === 'redonda' ? r / ap : r / (ap * t)) > .5) w.push('As quinas verticais estão muito cortadas: a chave pega em menos da metade da face e pode espanar.');
  return (ins = 0) => { const a = Math.max(.01, ap - ins), base = ngon(n, a, rot); if (!r) return base; if (tp === 'chanfro') { const L = 2 * a * t, c = Math.min(r * a / ap, L * .49); return base.flatMap((p, i) => { const q = base[(i + n - 1) % n], s = base[(i + 1) % n], f = c / L; return [[p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], [p[0] + (s[0] - p[0]) * f, p[1] + (s[1] - p[1]) * f]]; }); }
    const rr = Math.max(1e-3, Math.min(r - ins, a * .999)), m = Math.max(2, Math.ceil(seg(rr) / n)), R = (a - rr) / Math.cos(Math.PI / n); return Array.from({ length: n }, (_, i) => { const g = (i + .5) / n * 2 * Math.PI + rot, c = [R * Math.cos(g), R * Math.sin(g)]; return Array.from({ length: m + 1 }, (_, j) => { const h = g - Math.PI / n + j / m * 2 * Math.PI / n; return [c[0] + rr * Math.cos(h), c[1] + rr * Math.sin(h)]; }); }).flat(); };
}
/** Cabeça ou porca de n lados com o acabamento escolhido; tp/bt = cortar em cima/embaixo no torno quando "Padrão". */
function faceted(n, H, k, p, x, dzMax, padTop, padBot, w) {
  const e = s => [p[x + s] === 'pad' ? 'reta' : p[x + s], p[x + s + 's']], body = block(corners(n, H, p[x + 'v'], p[x + 'vs'], w), k, e('c'), e('b'), H * .9, w), tT = padTop && p[x + 'c'] === 'pad', tB = padBot && p[x + 'b'] === 'pad'; if (!tT && !tB) return body;
  const C = H / Math.cos(Math.PI / n), a = H * .95, dz = Math.min((C - a) * Math.tan(30 * rad), k * dzMax), f = (C + .1 - a) / (C - a);
  return body.intersect(lathe([...(tB ? [[0, 0], [a, 0], [C + .1, dz * f]] : [[0, 0], [C + .1, 0]]), ...(tT ? [[C + .1, k - dz * f], [a, k]] : [[C + .1, k]]), [0, k]]));
}
function rrect(x, y, r) {
  if (r < 1e-4) return [[x / 2, -y / 2], [x / 2, y / 2], [-x / 2, y / 2], [-x / 2, -y / 2]];
  const n = Math.max(3, seg(r) / 4), o = [];
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a0]) => {
    for (let i = 0; i <= n; i++) { const a = (a0 + i / n * 90) * rad; o.push([sx * (x / 2 - r) + r * Math.cos(a), sy * (y / 2 - r) + r * Math.sin(a)]); }
  });
  return o;
}

/** Valida os números da rosca e devolve os que cabem de verdade. */
export function threadSpec(d, P, h, ang, w = []) {
  const t = Math.tan(clamp(ang, 5, 140) / 2 * rad), crest = P / 8;
  const lim = Math.min((P * .96 - crest) / (2 * t), d * .42);
  if (h > lim + 1e-6) { h = lim; w.push(`Profundidade da rosca limitada a ${lim.toFixed(2).replace('.', ',')} mm: com este passo, ângulo e diâmetro não cabe mais.`); }
  return { h, crest, fl: h * t, root: P - crest - 2 * h * t };
}
/** Corpo roscado de z=0 a z=L. A seção é girada enquanto sobe, então os vértices seguem a hélice. */
function thread(d, P, h, ang, starts, left, L, w, shank = 0, env = null, extra = []) {
  const s = threadSpec(d, P, h, ang, w), R = d / 2, lead = P * starts, turns = L / lead;
  const N = clamp(Math.floor(Math.sqrt((Q ? 64000 : 12000) / (2 * Math.max(turns, .5))) / 4) * 4, 16, Math.max(24, Math.min(64, seg(R))));
  const br = [[0, R - s.h], [s.root / P, R - s.h], [(s.root + s.fl) / P, R], [(s.root + s.fl + s.crest) / P, R], [1, R - s.h]], poly = [];
  for (let k = 0; k < starts; k++) for (let i = 0; i < 4; i++) {
    const [u0, a] = br[i], [u1, b] = br[i + 1], n = Math.max(1, Math.ceil((u1 - u0) / starts * N));
    if (u1 - u0 < 1e-6) continue;
    for (let j = 0; j < n; j++) { const f = j / n, th = 2 * Math.PI * (k + u0 + (u1 - u0) * f) / starts, r = a + (b - a) * f; poly.push([r * Math.cos(th), r * Math.sin(th)]); }
  }
  // Malha montada direto (sem operações booleanas): r = perfil, limitado pelo envelope env(z, r).
  const K = poly.length, base = poly.map(([x, y]) => [Math.hypot(x, y), Math.atan2(y, x)]), dir = left ? -1 : 1, V = [], T = [];
  const zs = []; { const n = Math.max(1, Math.ceil(turns * N)); for (let i = 0; i <= n; i++) zs.push(L * i / n); }
  for (const z of extra) if (z > 1e-4 && z < L - 1e-4) { const i = zs.findIndex(v => v > z); if (z - zs[i - 1] > 1e-3 && zs[i] - z > 1e-3) zs.splice(i, 0, z); }
  const ring = (z, f) => { const g = dir * 2 * Math.PI * z / lead; for (const [r, a] of base) { const q = f(r); V.push(q * Math.cos(a + g), q * Math.sin(a + g), z); } };
  for (const z of zs) ring(z, r => env ? env(z, r) : r);
  let rows = zs.length;
  if (shank > 0) { const g = dir * 2 * Math.PI * L / lead, put = z => { for (const [, a] of base) V.push(R * Math.cos(a + g), R * Math.sin(a + g), z); rows++; }; const e = Math.min(.01, shank / 4); put(L + e); put(L + shank); }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; if (dir > 0) T.push(a, b, a + K, b, b + K, a + K); else T.push(a, b, b + K, a, b + K, a + K); } // diagonal a favor da hélice
  const c0 = V.length / 3; V.push(0, 0, 0, 0, 0, L + shank);
  for (let j = 0; j < K; j++) { const n = (j + 1) % K, t = (rows - 1) * K; T.push(c0, n, j, c0 + 1, t + j, t + n); }
  const m = new Man(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })); bag.push(m); return m;
}
function threadCutter(p, L, d, both, w) { // ocupa de z=-L a z=+0,2, com entrada chanfrada
  const D = d + p.fg, R = D / 2, c = threadSpec(D, p.passo, p.rp, p.ra).h, e = .2, H = L + e, flare = x => R - c + Math.max(0, x);
  return thread(D, p.passo, p.rp, p.ra, p.re, p.rs === 'esq', H, w, 0, (z, r) => Math.max(r, Math.min(R + e, flare(z - (L - c))), both ? Math.min(R + e, flare(c + e - z)) : 0), [L - c, L, c + e, e]).translate([0, 0, -L]);
}

/** Altura do centro da esfera, medida do topo da rosca. */
export function ballZ(p) {
  const H = p.hs / 2, nk = p.pes !== 'nao', r = Math.min(p.hl > 0 ? p.hd / 2 : nk ? Math.min(p.pw / 2, H * .6) : p.d / 2, H * .999);
  return (nk ? p.ph : 0) + p.hl + Math.sqrt(Math.max(0, H * H - (p.hl > 0 || nk ? r * r : p.d * p.d / 4))) * .98;
}
function neck(p, w) {
  const h = p.ph, a = p.pw / 2, c = Math.min(p.pw * .05, h * .15);
  const ed = (s, c0) => p['n' + s] === 'pad' ? ['chanfro', c0] : [p['n' + s], p['n' + s + 's']], bl = (ring, m, c0) => block(ring, h, ed('c', c0), ed('b', c0), m * .9, w);
  if (p.pes === 'sext') return bl(corners(6, a, p.nv, p.nvs, w), a, c); if (p.pes === 'quad') return bl(p.nv === 'reta' ? i => rrect(p.pw - 2 * i, p.pw - 2 * i, 0) : corners(4, a, p.nv, p.nvs, w), a, c * .5);
  const R = p.pes === 'red' ? a : a * 1.2, b = bl(i => circ(R - i, seg(R)), R, c * (p.pes === 'red' ? .4 : 1));
  return p.pes === 'red' ? b : b.intersect(Man.cube([p.pw, R * 3, h * 3], true));
}
/** Medidas do soquete já corrigidas: r da cavidade, a = altura da borda acima do centro, c = centro. */
export function sock(p, w = []) {
  const r = (p.d + p.fg) / 2, a = r * p.ab / 100, m = Math.max(.4, r * .08); let z = p.z, R = p.de / 2;
  if (z < r + a + m) { z = r + a + m; w.push(`Altura do soquete ajustada para ${z.toFixed(1).replace('.', ',')} mm: menos que isso a esfera fura o fundo.`); }
  if (R < r + m) { R = r + m; w.push(`Diâmetro externo ajustado para ${(2 * R).toFixed(1).replace('.', ',')} mm: menos que isso a parede some.`); }
  return { r, a, z, R, c: z - a };
}
function socket(p, w) {
  const s = sock(p, w), e = .3, rim = Math.sqrt(s.r * s.r - s.a * s.a), ch = Math.min((s.R - rim) * .35, s.r * .12);
  const body = prism(i => circ(s.R - i, seg(s.R)), s.z, 'chanfro', Math.min(.5, (s.R - s.r) * .25), s.R, []), n = seg(s.r);
  let cav = Man.union([Man.sphere(s.r, n).translate([0, 0, s.c]), lathe([[0, s.z - ch], [rim, s.z - ch], [rim + ch + e, s.z + e], [0, s.z + e]])]);
  if (p.nf > 0) { // fendas radiais: da borda até pouco abaixo do centro
    let lf = p.lf; const lim = 2 * Math.PI * s.r / p.nf * .6; if (lf > lim) { lf = lim; w.push('Largura das fendas limitada para sobrar parede.'); }
    const z0 = Math.max(s.c - s.r * .55, s.z * .15), H = s.z - z0 + e, one = Man.cube([s.R + 1, lf, H]).translate([0, -lf / 2, z0]);
    cav = Man.union([cav, ...Array.from({ length: p.nf }, (_, i) => one.rotate([0, 0, 360 / p.nf * i + 180 / p.nf]))]);
  }
  return own_(body).subtract(own_(cav, .6));
}
function bolt(p, w) {
  const R = p.d / 2, L = p.l, none = p.cab === 'nenhuma';
  let lr = p.lr; if (lr > L) { lr = L; w.push('O trecho com rosca foi limitado ao comprimento do parafuso.'); }
  const parts = [];
  const nk = p.pes !== 'nao', hl = !none && (nk || p.cab === 'bola') ? p.hl : 0, up = (nk ? p.ph : 0) + hl; // o que fica entre a rosca e a cabeça
  const cone = p.cab === 'esc' ? p.hk : 0; let hb = p.hb; if (['cil', 'esc'].includes(p.cab) && hb < p.d) { hb = p.d; w.push('A parte de baixo da cabeça não pode ser menor que o corpo do parafuso: usei o diâmetro dele.'); }
  if (p.cab === 'esc') {
    if (p.hs <= p.d) w.push('A cabeça escareada precisa ser mais larga que o diâmetro da rosca.');
    if (!up && lr > L - cone) lr = Math.max(0, L - Math.max(0, cone));
  }
  const pa = p.ponta === 'agulha' && lr > 0 ? Math.min(p.pl, lr * .98) : 0, tipo = z => pa && z < pa ? .025 + .975 * Math.pow(z / pa, .82) : 1; // BoltMaker: ponta agulha, a rosca afina junto
  let c = pa ? 0 : p.cp; const cl = Math.min(R * .9, L * .45); if (c > cl) { c = cl; w.push('Chanfro da ponta limitado ao que cabe.'); }
  let shaft;
  if (lr > 0) shaft = thread(p.d, p.passo, p.rp, p.ra, p.re, p.rs === 'esq', lr, w, L - lr > .02 ? L - lr + (none || p.cab === 'esc' && !up ? 0 : .02) : 0, // BoltMaker: entra 0,02 mm na cabeça, para nunca sobrar um vão
    (z, r) => Math.max(.01, Math.min(r * tipo(z), c > 0 ? R - c + z : r, c > 0 && none && !nk && lr === L ? R - c + L - z : r)), none && !nk ? [c, L - c] : [pa || c]).translate([0, 0, -L]);
  else shaft = lathe(c > 0 ? [[0, -L], [R - c, -L], [R, -L + c], ...(none && !nk ? [[R, -c], [R - c, 0]] : [[R, 0]]), [0, 0]] : [[0, -L], [R, -L], [R, 0], [0, 0]]);
  if (L - lr <= .02 && lr > 0 && lr < L) shaft = shaft.translate([0, 0, L - lr]);
  shaft = own_(shaft); parts.push(shaft);
  const H = p.hs / 2, k = p.hk; let top = 0;
  if (p.cab === 'sext' || p.cab === 'quad') { parts.push(faceted(p.cab === 'sext' ? 6 : 4, H, k, p, 'q', .6, true, false, w)); top = k; }
  else if (p.cab === 'cil') { const c0 = Math.min(k * .08, H * .08), e = s => p['q' + s] === 'pad' ? ['chanfro', c0] : [p['q' + s], p['q' + s + 's']], N = seg(Math.max(H, hb / 2)); parts.push(block((i, t) => circ(Math.max(.01, (t ? H : hb / 2) - i), N), k, e('c'), e('b'), Math.min(H, hb / 2) * .95, w, hb !== p.hs)); top = k; }
  else if (p.cab === 'abau') {
    const kk = Math.min(k, H), b = kk * .12, hh = kk - b, S = (H * H + hh * hh) / (2 * hh), am = Math.asin(Math.min(1, H / S)), n = Q ? 20 : 8;
    if (k > H) w.push('Altura da cabeça abaulada limitada à metade da largura.');
    if (p.enc === 'allen') { const f = Math.min(H * .85, p.es * .62), z0 = (f * f + kk * kk - H * H - b * b) / (2 * (kk - b)), S2 = Math.hypot(H, b - z0), a1 = Math.atan2(H, b - z0), a2 = Math.atan2(f, kk - z0), q = [[0, 0], [H, 0]]; for (let i = 0; i <= n; i++) { const a = a1 + (a2 - a1) * i / n; q.push([S2 * Math.sin(a), z0 + S2 * Math.cos(a)]); } q.push([0, kk]); parts.push(lathe(q)); top = kk; } else { // BoltMaker: topo plano em volta do Allen, com a altura exata da norma
    const pt = [[0, 0], [H, 0]]; for (let i = 0; i <= n; i++) { const a = am * (1 - i / n); pt.push([S * Math.sin(a), b + S * Math.cos(a) - S + hh]); } pt[pt.length - 1][0] = 0;
    parts.push(lathe(pt)); top = kk; }
  } else if (p.cab === 'esc' && cone > 0) { const cc = up ? cone : Math.min(cone, L), br = Math.min(p.br, cone * .9), rb = H - (H - hb / 2) * Math.min(1, (cc - br) / (cone - br)), t = lathe([[0, -cc], [rb, -cc], ...(br > 0 ? [[H, -br]] : []), [H, 0], [0, 0]]); if (br < p.br) w.push('A borda reta foi limitada à altura da cabeça.'); parts.push(up ? t.translate([0, 0, cc]) : t); if (up) top = cc; }
  else if (p.cab === 'bola') {
    if (H < R) w.push('A esfera precisa ser mais larga que o diâmetro da rosca.');
    const z = ballZ(p) - up; parts.push(Man.sphere(H, seg(H)).translate([0, 0, z])); top = z + H;
  }
  if (up) { // pescoço e haste entram na mesma peça da cabeça
    const mid = []; if (nk) mid.push(neck(p, w));
    if (hl > 0) { if (p.cab !== 'bola' ? p.hd > p.hs : p.hd >= p.hs * .97) w.push('A haste fina está mais grossa que a cabeça.'); mid.push(cyl(p.hd / 2, up - hl, up)); }
    if (parts[1]) mid.push(parts[1].translate([0, 0, up])); parts[1] = mid.length > 1 ? Man.union(mid) : mid[0]; top += up;
  }
  let b = null, head = parts[1] && own_(parts[1]);
  if (p.enc !== 'nenhum') {
    const maxS = none && nk ? p.pw : none ? p.d - 2 * (lr > 0 ? threadSpec(p.d, p.passo, p.rp, p.ra).h : 0) : p.hs, total = L + top; let es = p.es, ep = p.ep;
    if (es > maxS * .9 && p.enc !== 'fenda') { es = maxS * .9; w.push('O encaixe foi limitado ao tamanho da cabeça.'); }
    if (p.enc === 'fenda' && es > maxS * .6) { es = maxS * .6; w.push('A largura da fenda foi limitada.'); }
    if (ep > total * .8) { ep = total * .8; w.push('A profundidade do encaixe foi limitada.'); }
    const z0 = top - ep, H2 = ep + 1; let cut;
    if (p.enc === 'allen') cut = Man.extrude([ngon(6, es / 2)], H2);
    else if (p.enc === 'torx') cut = Man.extrude([Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * Math.PI, r = es / 2 * (.86 + .14 * Math.cos(6 * a)); return [r * Math.cos(a), r * Math.sin(a)]; })], H2);
    else if (p.enc === 'fenda') cut = Man.cube([maxS * 2 + 2, es, H2], true).translate([0, 0, H2 / 2]);
    else {
      const wd = es * .22, bl = Man.hull([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [[x * es * .22, y * wd * .35, 0], [x * es / 2, y * wd / 2, ep], [x * es / 2, y * wd / 2, H2]]));
      cut = Man.union([bl, bl.rotate([0, 0, 90])]);
    }
    cut = own_(cut.translate([0, 0, z0]), .6);
    if (head && z0 >= .01) head = head.subtract(cut); else b = (head ? Man.union([shaft, head]) : shaft).subtract(cut);
  }
  return b || (head ? Man.union([shaft, head]) : shaft);
}

/* ---------- riscos (foto) ---------- */
export function curve(pts, smooth, closed, per) { // Catmull-Rom centrípeta; ponto com [2]=1 é canto vivo
  const n = pts.length; if (n < 3 || !smooth) return pts.map(p => [p[0], p[1]]);
  const out = [], at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], m = closed ? n : n - 1;
  const ref = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  for (let i = 0; i < m; i++) {
    const p1 = at(i), p2 = at(i + 1);
    let p0 = at(i - 1), p3 = at(i + 2);
    if (p1[2] || (!closed && i === 0)) p0 = ref(p1, p2);
    if (p2[2] || (!closed && i === m - 1)) p3 = ref(p2, p1);
    const t = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])));
    const t1 = t(p0, p1), t2 = t1 + t(p1, p2), t3 = t2 + t(p2, p3);
    for (let j = 0; j < per; j++) {
      const u = t1 + (t2 - t1) * j / per, q = [];
      for (let c = 0; c < 2; c++) {
        const A1 = (t1 - u) / t1 * p0[c] + u / t1 * p1[c], A2 = (t2 - u) / (t2 - t1) * p1[c] + (u - t1) / (t2 - t1) * p2[c], A3 = (t3 - u) / (t3 - t2) * p2[c] + (u - t2) / (t3 - t2) * p3[c];
        const B1 = (t2 - u) / t2 * A1 + u / t2 * A2, B2 = (t3 - u) / (t3 - t1) * A2 + (u - t1) / (t3 - t1) * A3;
        q.push((t2 - u) / (t2 - t1) * B1 + (u - t1) / (t2 - t1) * B2);
      }
      out.push(q);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
const bb2 = P => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of P) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x0: a, y0: b, x1: c, y1: d, w: c - a, h: d - b }; };
/** Curva do risco já em milímetros + caixa. tr = {pts, ax, smooth} em coordenadas da foto. */
export function traceInfo(type, tr, q = 1) {
  const per = q ? 12 : 5, P = curve(tr.pts, tr.smooth, type === 'contorno', per);
  if (type === 'giro') {
    let R = P.map(([x, y]) => [Math.abs(x - tr.ax), y]); if (R[0][1] > R[R.length - 1][1]) R.reverse();
    const b = bb2(R); return { P: R.map(([x, y]) => [x, y - b.y0]), w: 2 * b.x1, h: b.h, cx: tr.ax, z0: b.y0 };
  }
  const b = bb2(P), cx = (b.x0 + b.x1) / 2;
  return { P: P.map(([x, y]) => [x - cx, y - b.y0]), w: b.w, h: b.h, cx, z0: b.y0 };
}
function revolveTrace(p, w) {
  const t = traceInfo('giro', p.tr, Q), sx = p.diam / Math.max(t.w, 1e-3), sy = p.alt / Math.max(t.h, 1e-3);
  const P = t.P.map(([r, z]) => [Math.max(0, r * sx), z * sy]), a = P[0], b = P[P.length - 1];
  const half = [[0, a[1]], ...P, [0, b[1]]], n = seg(p.diam / 2);
  const outer = CS.nonZero([half]).simplify(.002), solid = Man.revolve(outer, n);
  if (p.oco === 'macico') return solid;
  const mir = [...P, ...P.slice().reverse().map(([r, z]) => [-r, z])];
  let full = CS.nonZero([mir]);
  const open = p.oco === 'aberto' && b[0] > p.esp + .05;
  if (p.oco === 'aberto' && !open) w.push('A boca é estreita demais para abrir com esta parede: ficou oco e fechado.');
  if (open) { const up = p.esp * 2 + 2; full = CS.union(full, CS.nonZero([[[-b[0], b[1] - .001], [b[0], b[1] - .001], [b[0], b[1] + up], [-b[0], b[1] + up]]])); }
  let inn = full.offset(-p.esp, 'Round', 2, 32).simplify(.002);
  if (inn.isEmpty()) { w.push('A parede é grossa demais para esta peça: ficou maciça.'); return solid; }
  let cav = Man.revolve(inn, n).trimByPlane([0, 0, 1], p.fun);
  if (cav.isEmpty()) { w.push('O fundo é grosso demais: a peça ficou maciça.'); return solid; }
  return solid.subtract(cav);
}
const leque = n => Array.from({ length: n - 2 }, (_, j) => [0, j + 1, j + 2]);
function deMalha({ V, T }) { const f = () => { const g = new Man(new W.Mesh({ numProp: 3, vertProperties: V, triVerts: new Uint32Array(T) })); bag.push(g); return g; }; let g = f(); if (g.volume() < 0) { for (let i = 0; i < T.length; i += 3) { const x = T[i]; T[i] = T[i + 1]; T[i + 1] = x; } g = f(); } return g; }
/** Caminho da alça já com as medidas e o encaixe, no espaço da peça. */
export function caminhoDe(p, q = 1) { const t = traceInfo('caminho', p.tr, q), sx = t.w > .01 ? p.larg / t.w : 1, sy = t.h > .01 ? p.alt / t.h : 1; return ajeita(t.P.map(([x, z]) => [x * sx, z * sy]).filter((a, i, A) => !i || Math.hypot(a[0] - A[i - 1][0], a[1] - A[i - 1][1]) > 1e-3), p.e0, p.e1); }
/** Anel do ponto de controle i, para destacar na tela. */
export function anelDe(p, i) { const P = caminhoDe(p), R = alca(P, p.est, 40), L = [0]; for (let k = 1; k < P.length; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const t = p.est[i].t / 100 * L[L.length - 1]; let b = 0; L.forEach((l, k) => { if (Math.abs(l - t) < Math.abs(L[b] - t)) b = k; }); const r = R[b], o = []; for (let j = 0; j < 40; j++) { const a = j * 3, c = (j + 1) % 40 * 3; o.push(r[a], r[a + 1], r[a + 2], r[c], r[c + 1], r[c + 2]); } return o; }
/** Perfil da espiral em medidas 1 × 1. */
function perfilEsp(p) {
  if (p.pf === 'red') { const k = Q ? 20 : 12; return Array.from({ length: k }, (_, j) => [Math.cos(j / k * 2 * Math.PI) / 2, Math.sin(j / k * 2 * Math.PI) / 2]); }
  if (p.pf === 'risco' && p.tr) { const t = traceInfo('contorno', p.tr, 0); let q = CS.nonZero([t.P.map(([x, y]) => [x / Math.max(t.w, .01), y / Math.max(t.h, .01) - .5])]).simplify(.006).toPolygons().sort((a, b) => Math.abs(b.reduce((s, c, i) => s + c[0] * b[(i + 1) % b.length][1] - c[1] * b[(i + 1) % b.length][0], 0)) - Math.abs(a.reduce((s, c, i) => s + c[0] * a[(i + 1) % a.length][1] - c[1] * a[(i + 1) % a.length][0], 0)))[0]; if (q?.length > 2) return q.map(c => [c[0], c[1]]); }
  const y = p.pf === 'trap' ? Math.max(.02, p.pt / 100) / 2 : p.pf === 'tri' ? .02 : .5, U = [[-.5, -.5], [.5, -y], [.5, y], [-.5, .5]]; if (p.mi !== 'sem') { const k = Q ? 7 : 3, o = []; U.forEach((a, i) => { const b = U[(i + 1) % 4], n = i % 2 ? 1 : k; for (let j = 0; j < n; j++) o.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }); return o; } if (!(p.qa > .01)) return U;
  const a = p.la, b = p.al, r = Math.min(p.qa, Math.min(a, b) * .48 * (p.pf === 'tri' ? .5 : p.pf === 'trap' ? .7 : 1)), c = CS.nonZero([U.map(([u, v]) => [u * a, v * b])]).offset(-r, 'Miter', 4).offset(r, 'Round', 2, Q ? 24 : 12).toPolygons()[0]; return c?.length > 2 ? c.map(([u, v]) => [u / a, v / b]) : U;
}
/** Voltas da espiral, para mostrar no painel. */
export const voltasDe = p => { const old = Q; Q = 0; try { return scoped(() => { const U = perfilEsp(p); return espiral(p, U, [], 0).voltas; }); } finally { Q = old; } };
function espiralSolida(p, w) {
  const U = perfilEsp(p), tampa = W.triangulate([U], 1e-6), r = espiral(p, U, [...tampa].map(t => [t[0], t[1], t[2]]), Q, w); let S = r.L.map(deMalha); if (r.M.com) S.push(Man.revolve(CS.nonZero([miolo(p, r.M)]), seg(Math.max(r.M.D(0), r.M.D(r.M.h)) / 2))); if (!S.length) return nada(); let m = S.length > 1 ? Man.union(S) : S[0];
  if (r.corta) m = m.trimByPlane([0, 0, 1], 0).trimByPlane([0, 0, -1], -r.M.h); if (r.M.com && p.di > .01) { let dm = 1e9; for (let i = 0; i <= 20; i++) dm = Math.min(dm, r.M.C(r.M.h * i / 20)); let di = p.di; if (di > dm - .1) { di = Math.max(.05, dm * .9); w.push('O furo precisa ser menor que o miolo. Usei uma parede fina.'); } m = m.subtract(Man.cylinder(r.M.h + 2, di / 2, di / 2, seg(di / 2)).translate([0, 0, -1])); }
  return m;
}
function sweep(p, w = []) {
  const t = traceInfo('caminho', p.tr, Q), sx = t.w > .01 ? p.larg / t.w : 1, sy = t.h > .01 ? p.alt / t.h : 1;
  let P = t.P.map(([x, z]) => [x * sx, z * sy]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-3);
  P = ajeita(P, p.e0, p.e1); if (p.est?.length > 1) { const k = Q ? 40 : 18; return deMalha(costura(alca(P, p.est, k, w), leque(k))); }
  const n = Q ? 28 : 14, V = [], T = [], m = P.length;
  for (let i = 0; i < m; i++) {
    const a = P[Math.max(0, i - 1)], c = P[Math.min(m - 1, i + 1)], b = P[i];
    const d1 = i ? [b[0] - a[0], b[1] - a[1]] : null, d2 = i < m - 1 ? [c[0] - b[0], c[1] - b[1]] : null;
    const u = v => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l]; };
    const e1 = d1 && u(d1), e2 = d2 && u(d2); let tx = (e1 ? e1[0] : 0) + (e2 ? e2[0] : 0), tz = (e1 ? e1[1] : 0) + (e2 ? e2[1] : 0);
    let l = Math.hypot(tx, tz); if (l < 1e-3) { [tx, tz] = e1; l = 1; } tx /= l; tz /= l;
    const k = e1 && e2 ? 1 / Math.max(.5, tx * e1[0] + tz * e1[1]) : 1; // mantém a grossura nas quinas
    for (let j = 0; j < n; j++) { const g = j / n * 2 * Math.PI, s = p.d / 2 * k * Math.cos(g), y = p.e / 2 * Math.sin(g); V.push(b[0] - tz * s, y, b[1] + tx * s); }
  }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; T.push(a, b, b + n, a, b + n, a + n); }
  for (let j = 1; j < n - 1; j++) T.push(0, j + 1, j, (m - 1) * n, (m - 1) * n + j, (m - 1) * n + j + 1);
  let g = new Man(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })); bag.push(g);
  if (g.volume() < 0) { for (let i = 0; i < T.length; i += 3) { const x = T[i]; T[i] = T[i + 1]; T[i + 1] = x; } g = new Man(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })); bag.push(g); }
  return g;
}

const BUILD = {
  caixa(p, w) {
    let r = p.rc; const m = Math.min(p.x, p.y) / 2 * .999; if (r > m) { r = m; w.push('Raio dos cantos limitado à metade do lado menor.'); }
    return block(i => rrect(p.x - 2 * i, p.y - 2 * i, r > 0 ? Math.max(1e-3, r - i) : 0), p.z, [p.bt, p.bc], [p.bb, p.bbc], Math.min(p.x, p.y) / 2, w);
  },
  cilindro: (p, w) => block(i => circ(p.d / 2 - i, seg(p.d / 2)), p.z, [p.bt, p.bc], [p.bb, p.bbc], p.d / 2, w),
  esfera(p, w) {
    const R = p.d / 2; let c = p.ct; if (c > p.d * .98) { c = p.d * .98; w.push('O corte foi limitado para sobrar peça.'); }
    const s = Man.sphere(R, Math.min(128, seg(R))); return c > 0 ? s.trimByPlane([0, 0, 1], -R + c) : s;
  },
  prisma: (p, w) => block(corners(p.nl, p.s / 2, p.qv, p.qvs, w, false), p.z, [p.bt, p.bc], [p.bb, p.bbc], p.s / 2, w),
  cone: p => Man.cylinder(p.z, p.d / 2, p.d2 / 2, seg(Math.max(p.d, p.d2) / 2)),
  tubo(p, w) {
    let i = p.di; if (i >= p.d) { i = p.d * .95; w.push('O diâmetro interno precisa ser menor que o externo; usei uma parede fina.'); }
    return cyl(p.d / 2, 0, p.z).subtract(cyl(i / 2, -1, p.z + 1));
  },
  anel(p, w) {
    let e = p.e; if (e > p.d * .499) { e = p.d * .499; w.push('Espessura limitada: o anel fecharia no meio.'); }
    return Man.revolve([circ(e / 2, Q ? 40 : 16).map(([x, y]) => [x + p.d / 2 - e / 2, y])], seg(p.d / 2));
  },
  parafuso: bolt, soquete: socket,
  porca(p, w) {
    const D = p.d + p.fg; let S = p.s, b;
    if (S < D * 1.12) { S = D * 1.12; w.push('A porca ficaria sem parede: usei a menor largura que cabe nesta rosca.'); }
    const H = S / 2;
    const ed = s => p['q' + s] === 'pad' ? ['chanfro', Math.min(p.z, S) * .04] : [p['q' + s], p['q' + s + 's']];
    if (p.fm === 'sext') b = faceted(6, H, p.z, p, 'q', .3, true, true, w);
    else if (p.fm === 'quad') b = block(p.qv === 'reta' ? i => rrect(S - 2 * i, S - 2 * i, Math.max(.001, S * .05 - i)) : corners(4, H, p.qv, p.qvs, w), p.z, ed('c'), ed('b'), H * .9, w);
    else b = block(i => circ(H - i, seg(H)), p.z, ed('c'), ed('b'), H * .9, w);
    return own_(b).subtract(own_(threadCutter(p, p.z + .2, p.d, true, w).translate([0, 0, p.z]), .55));
  },
  giro: revolveTrace,
  contorno(p) {
    const t = traceInfo('contorno', p.tr, Q), sx = p.larg / Math.max(t.w, 1e-3), sy = p.alt / Math.max(t.h, 1e-3);
    return Man.extrude(CS.nonZero([t.P.map(([x, y]) => [x * sx, y * sy])]).simplify(.002), p.e, 0, 0, 1, true).rotate([90, 0, 0]);
  },
  caminho: sweep,
  espiral: espiralSolida,
  livre: p => L.hasSolid(p.g) ? L.solid(p.g) : nada()
};

/* ---------- furos ---------- */
export function basis(n) {
  const N = new Vector3(...n).normalize(), U = Math.abs(N.z) > .999 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1).cross(N).normalize();
  return { N, U, V: N.clone().cross(U) };
}
export function holePos(h, box) { // ponto de entrada, acompanhando a face se a peça mudar de tamanho
  const p = h.p.slice();
  if (h.anc && box) { const a = h.n.findIndex(v => Math.abs(v) > .9); p[a] = h.n[a] > 0 ? box.max[a] : box.min[a]; }
  return p;
}
function cutHoles(base, holes, w) {
  const box = base.boundingBox(), cuts = [];
  for (const h of holes) {
    const { N, U, V } = basis(h.n), P = new Vector3(...holePos(h, box)), ext = h.anc ? .2 : Math.max(.2, h.d * .5);
    let far = 0; for (let i = 0; i < 8; i++) { const c = new Vector3(i & 1 ? box.max[0] : box.min[0], i & 2 ? box.max[1] : box.min[1], i & 4 ? box.max[2] : box.min[2]); far = Math.max(far, -c.sub(P).dot(N)); }
    const L = h.ps === 'cego' ? h.pf : far + .5, R = h.d / 2; let c;
    if (h.t === 'rosca') c = threadCutter(h, L, h.d, false, w);
    else {
      c = cyl(R, -L, ext);
      if (h.t !== 'liso' && h.dc <= h.d) w.push('O rebaixo do furo precisa ser maior que o diâmetro.');
      else if (h.t === 'reb') c = c.add(cyl(h.dc / 2, -h.pc, ext));
      else if (h.t === 'esc') { const k = (h.dc - h.d) / 2 / Math.tan(h.ae / 2 * rad), D = h.dc / 2, tg = Math.tan(h.ae / 2 * rad); c = c.add(lathe(h.br > 0 ? [[0, -k - h.br], [R, -k - h.br], [D, -h.br], [D, ext], [0, ext]] : [[0, -k], [R, -k], [D + ext * tg, ext], [0, ext]])); }
    }
    const off = h.rep === 'linha' ? Array.from({ length: h.rq }, (_, i) => [i * h.rd, 0]) : h.rep === 'circ' ? Array.from({ length: h.rq }, (_, i) => [h.rc / 2 * Math.cos(i / h.rq * 2 * Math.PI), h.rc / 2 * Math.sin(i / h.rq * 2 * Math.PI)]) : [[0, 0]];
    for (const [a, b] of off) {
      const o = P.clone().addScaledVector(U, a).addScaledVector(V, b);
      cuts.push(c.transform(new Matrix4().makeBasis(U, V, N).setPosition(o).toArray()));
    }
  }
  return cuts.length > 1 ? Man.union(cuts) : cuts[0];
}

/* ---------- avaliação da árvore ---------- */
export const nodeMat = n => new Matrix4().compose(new Vector3(...n.pos), new Quaternion().setFromEuler(new Euler(n.rot[0] * rad, n.rot[1] * rad, n.rot[2] * rad, 'ZYX')), new Vector3(1, 1, 1));
export const isSolid = n => n.t !== 'foto' && (n.t !== 'livre' || L.hasSolid(n.p.g)) && (n.t !== 'grupo' || n.kids.some(isSolid));
const cache = new Map(), owner = new Map(); // owner: id de malha -> id da peça dona do material
let CUR = null; // peça sendo montada
/** Marca de quem é a superfície e quanto ela escurece (1 = normal; menor = interior de furo). */
/** BoltMaker: porta de entrada para tipos de peça criados fora do motor. */
export const registra = (t, n, f) => { TYPES[t] = { n, f: [] }; BUILD[t] = (p, w) => f(p, w, { Man, cyl, lathe, block, circ, ngon, seg, bolt, porca: BUILD.porca, own: own_, thread, corte: threadCutter, malha: (V, T) => { const m = new Man(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })); bag.push(m); return m; } }); PRONTAS.add(t); };
const PRONTAS = new Set(['porca', 'parafuso', 'soquete']);
const own_ = (m, a = 1, id = CUR) => { const o = m.asOriginal(); owner.set(o.originalID(), { o: id, a }); return o; };
const nada = () => Man.cube(1).subtract(Man.cube(3, true));
const leafOf = n => n.t === 'grupo' ? leafOf(n.kids[n.p.um === 'sim' && n.p.dono || 0] || n.kids[0]) : n.id;
const firstLeaf = n => n.t === 'grupo' ? firstLeaf(n.kids[0]) : n.id;
const shape = n => ({ i: n.id, t: n.t, p: n.p, h: n.holes, o: n.oco, k: n.kids && n.kids.map(c => [shape(c), c.pos, c.rot, !!c.hid]) });
/* ---------- fusão por pedaços ---------- */
export const MAXP = 4;
export const pedacosDe = m => m.isEmpty() ? 0 : scoped(() => solta(m).length), junta = L2 => L2.length > 1 ? Man.union(L2) : L2[0], cubinho = (p, t) => Man.cube(t, true).translate(p), solido = g => L.solid(g);
const solta = m => { const a = m.decompose(); a.forEach(x => bag.push(x)); return a; }, meio = m => { const b = m.boundingBox(); return b.max.map((v, i) => (v + b.min[i]) / 2); };
/** Separa os sólidos em pedaços soltos. s = quais peças ocupam o pedaço (bit 0 = primeira). */
export function regioes(ms) {
  let cel = [{ s: 0, m: null }]; ms.forEach((k, i) => { const nx = []; let resto = k; for (const c of cel) if (c.m) { const d = c.m.intersect(k), f = c.m.subtract(k); if (!d.isEmpty()) nx.push({ s: c.s | 1 << i, m: d }); if (!f.isEmpty()) nx.push({ s: c.s, m: f }); resto = resto.subtract(c.m); } if (!resto.isEmpty()) nx.push({ s: 1 << i, m: resto }); cel = nx; });
  const min = Math.max(1e-7, ms.reduce((t, k) => t + k.volume(), 0) * 1e-6), out = []; for (const c of cel) for (const m of solta(c.m)) { const v = m.volume(); if (v > min) out.push({ s: c.s, m, v, c: meio(m) }); }
  return out.sort((a, b) => a.s - b.s || b.v - a.v);
}
/** Liga cada pedaço guardado ao pedaço de agora mais parecido, mesmo que as medidas tenham mudado. */
export function acha(R, fora) { const got = new Set(); for (const f of fora) { let b = -1, d = 1e30; R.forEach((r, i) => { if (r.s !== f.s || got.has(i)) return; const e = Math.hypot(...r.c.map((v, k) => v - f.c[k])); if (e < d) { d = e; b = i; } }); if (b >= 0) got.add(b); } return got; }
const limpa = (m, t) => { const p = solta(m), bom = p.filter(x => x.volume() > t * 1e-6); return bom.length === p.length ? m : bom.length ? Man.union(bom) : nada(); };
/** Tira do conjunto os pedaços marcados. */
export function semPedacos(ms, R, fora) { let b = ms.length > 1 ? Man.union(ms) : ms[0]; if (fora.size >= R.length) return nada(); for (const i of fora) b = b.subtract(R[i].m); return fora.size ? limpa(b, ms.reduce((t, k) => t + k.volume(), 0)) : b; }
/** Quais pedaços saem em cada jeito de fundir. */
export function receita(op, R, ms) {
  const todos = (1 << ms.length) - 1, bits = s => { let c = 0; for (; s; s >>= 1) c += s & 1; return c; }, sai = f => new Set(R.map((r, i) => f(r, i) ? i : -1).filter(i => i >= 0));
  if (op === 'tirar') return sai(r => r.s !== 1); if (op === 'comum') return sai(r => r.s !== todos); if (op === 'combinar') return sai(r => bits(r.s) % 2 === 0);
  if (op === 'aparar') { const casco = ms[0].hull(), maior = {}; R.forEach((r, i) => { if (!(r.s & 1) && !(r.s in maior)) maior[r.s] = i; }); return sai((r, i) => !(r.s & 1) && maior[r.s] !== i && r.m.subtract(casco).volume() < r.v * .05); }
  return new Set();
}
export const fundeTudo = (op, ms) => op === 'tirar' ? Man.difference(ms) : op === 'comum' ? Man.intersection(ms) : Man.union(ms);
/** Tira bolhas minúsculas que a colagem pode deixar por dentro. */
function semBolhas(m, lim) {
  const g = m.getMesh(), S = g.numProp, V = g.vertProperties, T = g.triVerts, nv = V.length / S, nt = T.length / 3, r = new Int32Array(nv).map((_, i) => i), ach = i => { while (r[i] !== i) { r[i] = r[r[i]]; i = r[i]; } return i; }; for (let i = 0; i < (g.mergeFromVert?.length || 0); i++) r[ach(g.mergeFromVert[i])] = ach(g.mergeToVert[i]); for (let i = 0; i < nt; i++) { const a = ach(T[i * 3]); r[ach(T[i * 3 + 1])] = a; r[ach(T[i * 3 + 2])] = a; }
  const vol = new Map(); for (let i = 0; i < nt; i++) { const [a, b, c] = [0, 1, 2].map(k => { const o = T[i * 3 + k] * S; return [V[o], V[o + 1], V[o + 2]]; }), k = ach(T[i * 3]); vol.set(k, (vol.get(k) || 0) + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6); }
  const fora = new Set([...vol].filter(([, v]) => Math.abs(v) < lim).map(x => x[0])); if (!fora.size || fora.size === vol.size) return m; const N = [], RI = [0], RO = []; for (let q = 0; q < g.runOriginalID.length; q++) { for (let i = g.runIndex[q] / 3; i < g.runIndex[q + 1] / 3; i++) if (!fora.has(ach(T[i * 3]))) N.push(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]); RI.push(N.length); RO.push(g.runOriginalID[q]); }
  try { const k = new Man(new W.Mesh({ numProp: S, vertProperties: V, triVerts: new Uint32Array(N), mergeFromVert: g.mergeFromVert, mergeToVert: g.mergeToVert, runIndex: new Uint32Array(RI), runOriginalID: new Uint32Array(RO) })); bag.push(k); return k.status() === 'NoError' && Math.abs(k.volume() - m.volume()) < lim * fora.size * 2 ? k : m; } catch (e) { return m; }
}
/** Preenche os cantos entre as peças do grupo, uma de cada vez. */
function comEmenda(b, ks, n, q, own, fil) { const S = []; let A = null; for (const k of ks) { const c = n.p.op === 'partes' ? k.intersect(b) : k; if (c.isEmpty()) continue; if (A) { const f = filetes(Man, solta, A, c, n.p.er, !!q, own); if (f) { S.push(...f); if (f.length) fil.push({ f: f.nor }); } } A = A ? A.add(c) : c; } if (!S.length) { if (!own.length) own.push('As peças não formam um canto para arredondar.'); return b; } return semBolhas(Man.union([b, ...S.map(s => own_(s, 1, firstLeaf(n)))]), n.p.er ** 3 * .002); }
export function evalNode(n, q = 1) {
  const slot = n.id + ':' + q, key = JSON.stringify(shape(n)), old = cache.get(slot);
  if (old && old.key === key) return old;
  const warn = [], own = [], fil = [];
  const m = scoped(() => {
    let b;
    if (n.t === 'grupo') {
      const pt = n.p.op === 'partes', ks = n.kids.filter(k => !k.hid || n.p.op !== 'unir').map((k, i) => {
        const e = evalNode(k, q); warn.push(...e.warn); if (e.fil?.length) { const M = nodeMat(k); e.fil.forEach(x => fil.push({ f: x.f, m: x.m ? M.clone().multiply(x.m) : M })); } let s = e.m.transform(nodeMat(k).toArray());
        if (i && n.p.op !== 'unir' && !pt) s = own_(s, n.p.op === 'tirar' ? .8 : 1, firstLeaf(n));
        return s;
      });
      if (!ks.length) b = nada();
      else if (pt) { const R = ks.length > MAXP ? [] : regioes(ks); b = semPedacos(ks, R, acha(R, n.p.fora || [])); }
      else b = ks.length === 1 ? ks[0].translate([0, 0, 0]) : n.p.op === 'unir' ? Man.union(ks) : n.p.op === 'tirar' ? Man.difference(ks) : Man.intersection(ks);
      if (b.isEmpty()) warn.push(n.p.op === 'comum' ? 'As peças não se cruzam: a interseção ficou vazia.' : 'O resultado ficou vazio.'); else if (n.p.em === 'red' && ks.length > 1 && (pt || n.p.op === 'unir')) b = comEmenda(b, ks, n, q, own, fil);
      if (!b.isEmpty() && n.p.um === 'sim') b = own_(b, 1, leafOf(n.kids[n.p.dono] || n.kids[0]));
    } else {
      Q = q; CUR = n.id; b = BUILD[n.t](n.p, own); if (!PRONTAS.has(n.t)) b = own_(b); if (n.t === 'livre' && n.p.g.b?.length && !b.isEmpty()) b = AC.aplica(b, n.p.g, m => { bag.push(m); return m; }, m => own_(m, 1, n.id), !!q, own);
    }
    if (n.oco && !b.isEmpty()) { const c = vazio(Man, b, n.oco.e, n.oco.ab, !!q); if (c) b = b.subtract(own_(c, .94, n.p.um === 'sim' ? leafOf(n.kids[n.p.dono] || n.kids[0]) : firstLeaf(n))); else own.push('A parede é grossa demais para esta peça: ficou maciça.'); }
    if (n.holes?.length && !b.isEmpty()) {
      Q = q; b = b.subtract(own_(cutHoles(b, n.holes, own), .5, firstLeaf(n)));
      if (b.isEmpty()) own.push('O furo consumiu a peça inteira.');
    }
    if (b.status() !== 'NoError') throw new Error('Forma inválida: ' + b.status());
    return b;
  });
  if (old) old.m.delete();
  const r = { key, m, warn: [...new Set([...own, ...warn])], mesh: null, fil, sheet: n.t === 'livre' ? L.sheets(n.p.g) : null, id: n.id }; cache.set(slot, r); return r;
}
export function purge(ids) { for (const [k, v] of cache) if (!ids || !ids.has(k.split(':')[0])) { v.m.delete(); cache.delete(k); } }

/** Marca os triângulos que estão na curva de uma emenda e dá a direção exata de cada canto deles. */
function curvas(fil, src, S, T, nt, fn, root) {
  if (!fil?.length) return null; const nv = src.length / S, st = new Uint8Array(nv), n = new Float32Array(nv * 3), t = new Uint8Array(nt), o = [0, 0, 0], F = fil.map(x => { if (!x.m) return { f: x.f }; const M = x.m.elements, I = x.m.clone().invert().elements; return { f: x.f, M, I }; });
  const em = (I, x, y, z, w) => [0, 1, 2].map(i => I[i] * x + I[i + 4] * y + I[i + 8] * z + (w ? I[i + 12] : 0)), calc = v => { if (st[v]) return st[v] === 2; st[v] = 1; const p = [src[v * S], src[v * S + 1], src[v * S + 2]]; for (const k of F) if (k.f(k.I ? em(k.I, ...p, 1) : p, o)) { n.set(k.M ? em(k.M, ...o, 0) : o, v * 3); st[v] = 2; return true; } return false; };
  for (let f = 0; f < nt; f++) { let ok = 1; for (let i = 0; i < 3 && ok; i++) { const r = root[T[f * 3 + i]]; ok = calc(r) && n[r * 3] * fn[f * 3] + n[r * 3 + 1] * fn[f * 3 + 1] + n[r * 3 + 2] * fn[f * 3 + 2] > .8 ? 1 : 0; } t[f] = ok; }
  return { t, n };
}
/** Malha pronta para desenhar: normais suaves até 24° e quina viva acima disso. */
/** Peça cortada só para olhar por dentro. n·x > d é o lado que fica, no espaço da peça. */
export function cortada(ev, n, d) { const k = [...n, d].map(x => Math.round(x * 1e4)).join(); if (ev.cut?.k === k) return ev.cut.ms; const m = ev.m.trimByPlane(n, d); let ms; try { ms = toMesh({ m, fil: ev.fil }); } finally { m.delete(); } ev.cut = { k, ms }; return ms; }
export function toMesh(ev) {
  if (ev.mesh) return ev.mesh;
  const g = ev.m.getMesh(), S = g.numProp, src = g.vertProperties, T = g.triVerts, nt = T.length / 3, nv = src.length / S;
  const root = new Uint32Array(nv); for (let i = 0; i < nv; i++) root[i] = i;
  if (g.mergeFromVert) for (let i = 0; i < g.mergeFromVert.length; i++) root[g.mergeFromVert[i]] = g.mergeToVert[i];
  const fn = new Float32Array(nt * 3), wt = new Float32Array(nt * 3), cnt = new Uint32Array(nv + 1);
  const P = (v, o) => { o[0] = src[v * S]; o[1] = src[v * S + 1]; o[2] = src[v * S + 2]; }, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0];
  for (let f = 0; f < nt; f++) {
    P(T[f * 3], a); P(T[f * 3 + 1], b); P(T[f * 3 + 2], c);
    const e = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - b[0], c[1] - b[1], c[2] - b[2]], [a[0] - c[0], a[1] - c[1], a[2] - c[2]]];
    let x = e[0][1] * -e[2][2] + e[0][2] * e[2][1], y = e[0][2] * -e[2][0] + e[0][0] * e[2][2], z = e[0][0] * -e[2][1] + e[0][1] * e[2][0]; const l = Math.hypot(x, y, z) || 1;
    fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l;
    for (let i = 0; i < 3; i++) { const u = e[i], v = e[(i + 2) % 3], d = -(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1); wt[f * 3 + i] = Math.acos(clamp(d, -1, 1)) * (l + 1e-9); cnt[root[T[f * 3 + i]] + 1]++; }
  }
  for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const adj = new Uint32Array(nt * 3), cur = cnt.slice(); for (let i = 0; i < nt * 3; i++) adj[cur[root[T[i]]]++] = i;
  const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), uv = new Float32Array(nt * 6), col = new Float32Array(nt * 9).fill(1), cs = Math.cos(24 * rad);
  const cv = curvas(ev.fil, src, S, T, nt, fn, root);
  for (let i = 0; i < nt * 3; i++) {
    const v = T[i], f = (i / 3 | 0) * 3, r = root[v], X = fn[f], Y = fn[f + 1], Z = fn[f + 2]; let x = 0, y = 0, z = 0;
    for (let k = cnt[r]; k < cnt[r + 1]; k++) { const c2 = adj[k], g2 = (c2 / 3 | 0) * 3, u = fn[g2], w = fn[g2 + 1], q = fn[g2 + 2]; if (u * X + w * Y + q * Z > cs && !cv?.t[c2 / 3 | 0]) { const t = wt[c2]; x += u * t; y += w * t; z += q * t; } }
    const l = Math.hypot(x, y, z); if (cv?.t[i / 3 | 0]) { const A = cv.n[r * 3], B = cv.n[r * 3 + 1], C = cv.n[r * 3 + 2]; x = y = z = 0; for (let k = cnt[r]; k < cnt[r + 1]; k++) { const c2 = adj[k], g2 = c2 / 3 | 0; if (!cv.t[g2] && fn[g2 * 3] * A + fn[g2 * 3 + 1] * B + fn[g2 * 3 + 2] * C > .96) { x += fn[g2 * 3] * wt[c2]; y += fn[g2 * 3 + 1] * wt[c2]; z += fn[g2 * 3 + 2] * wt[c2]; } } const h = Math.hypot(x, y, z); if (h > 1e-9) { x /= h; y /= h; z /= h; } else { x = A; y = B; z = C; } } else if (l < 1e-9) { x = X; y = Y; z = Z; } else { x /= l; y /= l; z /= l; }
    const px = src[v * S], py = src[v * S + 1], pz = src[v * S + 2];
    pos.set([px, py, pz], i * 3); nor.set([x, y, z], i * 3);
    const ax = Math.abs(X), ay = Math.abs(Y), az = Math.abs(Z);
    if (az >= ax && az >= ay) uv.set([px, py], i * 2); else if (ax >= ay) uv.set([py, pz], i * 2); else uv.set([px, pz], i * 2);
  }
  const groups = []; for (let i = 0; i < g.runOriginalID.length; i++) { const s = g.runIndex[i], e = g.runIndex[i + 1], w = owner.get(g.runOriginalID[i]), o = w?.o, L = groups[groups.length - 1]; if (e <= s) continue; if (w && w.a < 1) col.fill(w.a, s * 3, e * 3); if (L && L.o === o && L.s + L.n === s) L.n += e - s; else groups.push({ s, n: e - s, o }); }
  if (ev.sheet) return ev.mesh = withSheet(ev, { pos, nor, uv, col, groups });
  return ev.mesh = { pos, nor, uv, col, groups, box: ev.m.isEmpty() ? null : ev.m.boundingBox(), thick: ev.m.isEmpty() ? 1 : 2 * ev.m.volume() / Math.max(1e-6, ev.m.surfaceArea()) };
}

/** Junta à malha as faces planas ainda sem volume de um desenho. */
function withSheet(ev, m) {
  const n = ev.sheet.pos.length / 3, cat = (a, b) => { const r = new Float32Array(a.length + b.length); r.set(a); r.set(b, a.length); return r; }, uv = new Float32Array(n * 2), s = m.pos.length / 3, b = ev.m.isEmpty() ? { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] } : ev.m.boundingBox();
  for (let i = 0; i < n; i++) { uv[i * 2] = ev.sheet.pos[i * 3]; uv[i * 2 + 1] = ev.sheet.pos[i * 3 + 1]; for (let k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k], ev.sheet.pos[i * 3 + k]); b.max[k] = Math.max(b.max[k], ev.sheet.pos[i * 3 + k]); } }
  return { pos: cat(m.pos, ev.sheet.pos), nor: cat(m.nor, ev.sheet.nor), uv: cat(m.uv, uv), col: cat(m.col, new Float32Array(n * 3).fill(1)), groups: [...m.groups, { s, n, o: ev.id }], box: b, thick: 2 };
}
/** STL binário (mm). `parts` = peças do nível de cima; várias são unidas num sólido só. */
export function solidOf(parts) { return scoped(() => { const s = parts.map(n => evalNode(n, 1).m.transform(nodeMat(n).toArray())); return s.length > 1 ? Man.union(s) : s[0]; }); }
/** esc = 100 grava a peça cem vezes menor (escala 1:100). */
export function stl(parts, esc = 1) {
  const s = solidOf(parts), g = s.getMesh(), T = g.triVerts, V = g.vertProperties, S = g.numProp, n = T.length / 3; s.delete();
  const buf = new ArrayBuffer(84 + n * 50), d = new DataView(buf); 'BoltMaker - mm'.split('').forEach((c, i) => d.setUint8(i, c.charCodeAt(0))); d.setUint32(80, n, true);
  for (let f = 0, o = 84; f < n; f++, o += 50) {
    const p = [0, 1, 2].map(i => { const v = T[f * 3 + i] * S; return [V[v] / esc, V[v + 1] / esc, V[v + 2] / esc]; }), u = p[1].map((x, i) => x - p[0][i]), v = p[2].map((x, i) => x - p[0][i]);
    const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1;
    [...N.map(x => x / l), ...p.flat()].forEach((x, i) => d.setFloat32(o + i * 4, x, true));
  }
  return buf;
}
