// Catálogo em PDF, A4 em pé: capa, índice com links, páginas de peças e contracapa.
import { TIPOS } from './pecas.js';
import { mistura, sobre } from './pdf.js';
import { LAY, paginas, secao } from './paginas.js';
import { logoEm, legivel, CINZA, PT } from './tecnico.js';
export { LAY, secao };
const W = 210, H = 297, MG = 15;
/** itens = [q] já na ordem. foto(q, larg, alt em mm, cor do fundo, { v: ângulo }) devolve um canvas. cena(q) diz se a foto vem com cenário. emp: cor principal, cor2 destaque e cor3 painel das fotos (vazias = automáticas). passo(i, n) avisa; devolve false para parar. */
export async function catalogo(D, itens, { titulo, frase, emp, lay = 'ficha', med = 'todas', sel, foto, cena = () => false, passo }) {
  const cor = emp.cor, forte = legivel(cor), cor2 = emp.cor2 || cor, sb = sobre(cor), fraca = mistura(cor, sb, .72), ruins = [], onde = new Map(), N = itens.length, S = Object.keys(TIPOS).map(t => [t, itens.filter(q => q.t === t)]).filter(s => s[1].length); itens = S.flatMap(s => s[1]);
  const g0 = D.pagina(W, H), capaQ = itens[0];
  // índice: conta as páginas antes, porque ele vem na frente
  let LI = 6.6, ind; const linhas = []; S.forEach(([t, L]) => { linhas.push({ t, n: L.length }); L.forEach(q => linhas.push({ q })); });
  const conta = () => { ind = [[]]; let yi = 52; for (const a of linhas) { const h = a.t ? 15 : LI; if (yi + h + (a.t ? LI : 0) > H - 20) { ind.push([]); yi = 30; } ind[ind.length - 1].push([a, yi]); yi += h; } }; conta(); while (LI > 5.9 && ind.length > 1 && ind[ind.length - 1].length < 5) { LI -= .1; conta(); } // não deixa uma página só com duas ou três linhas
  const gi = ind.map(() => D.pagina(W, H));
  const roda = (g, n) => { g.tx(emp.nome || titulo, MG, H - 10, { s: 7.5, c: CINZA, lim: 120 }); g.tx(String(n), W - MG, H - 10, { s: 9, p: 700, c: forte, al: 'dir' }); }, pecaFoto = async (g, q, x, y, w, h, o) => { try { g.img(await D.foto(await foto(q, w, h, o.cor, o), .86), x, y, w, h, { cobre: 1 }); } catch (e) { console.error(e); if (!ruins.includes(q.nome)) ruins.push(q.nome); } };
  if (!await paginas(D, itens, { emp, lay, med, sel, foto, passo, onde, ruins })) return null;
  // capa
  g0.ret(0, 0, W, H, { f: cor }); await pecaFoto(g0, capaQ, 0, 112, W, H - 112, { cor, capa: 1, v: 'persp' }); const comC = cena(capaQ); g0.ret(0, 110.8, W, 1.2, { f: cor2 }); if (comC) g0.ret(0, H - 24, W, 24, { f: cor }); const plac = (g, x, y, w, h) => { if (emp.img) { const k = Math.min((w - 10) / emp.img.w, (h - 7) / emp.img.h), a = emp.img.w * k, b = emp.img.h * k; g.ret(x, y, a + 10, b + 7, { f: '#ffffff', r: 2.5 }); g.img(emp.img, x + 5, y + 3.5, a, b); } else if (emp.nome) g.tx(emp.nome, x, y + 8, { s: 17, p: 700, c: sb, lim: 150 }); }; plac(g0, MG + 3, 18, 72, 30); let s = 46; while (s > 24 && (g0.quebra(titulo, W - 46, s, 700).length > 3 || titulo.split(/\s+/).some(p => g0.larg(p, s, 700) > W - 46))) s -= 1; const yt = 66 + (emp.img ? 3 : 0), y2 = g0.par(titulo, MG + 3, yt + s * PT * .3, W - 46, { s, p: 700, c: sb, n: 3, al: 1.04 }); if (frase) g0.par(frase, MG + 3, y2 + .5, 120, { s: 13, c: fraca, n: 2 }); if (emp.contato) g0.tx(emp.contato, MG + 3, H - 14, { s: 9.5, p: 600, c: sb, lim: W - 60 }); g0.tx(String(new Date().getFullYear()), W - MG - 3, H - 14, { s: 9.5, p: 600, c: sb, al: 'dir' });
  // índice
  ind.forEach((L, k) => { const g = gi[k]; roda(g, k + 2); if (!k) { g.tx('Índice', MG, 36, { s: 30, p: 700, c: forte }); logoEm(g, emp, W - MG - 40, 24, 40, 14); } for (const [a, y] of L) { if (a.t) { g.tx(secao(a.t), MG, y + 10, { s: 13, p: 700 }); g.tx(String(a.n), W - MG, y + 10, { s: 9, c: CINZA, al: 'dir' }); g.li(MG, y + 12.6, W - MG, y + 12.6, cor2, .5); } else { const p = onde.get(a.q); g.tx(a.q.nome, MG, y + 4.6, { s: 9, lim: a.q.cod ? 118 : 158, min: 7.6 }); if (a.q.cod) g.tx(a.q.cod, W - MG - 16, y + 4.6, { s: 8.5, c: CINZA, al: 'dir', lim: 40 }); g.tx(String(p + 1), W - MG, y + 4.6, { s: 9, p: 600, c: forte, al: 'dir' }); g.vai(MG, y, W - MG * 2, LI, p); } } });
  // contracapa
  const gf = D.pagina(W, H); gf.ret(0, 0, W, H, { f: cor }); plac(gf, MG + 3, H / 2 - 24, 90, 40); const ye = H / 2 + (emp.img ? 26 : 2); if (emp.contato) gf.par(emp.contato, MG + 3, ye, 150, { s: 12, p: 600, c: sb }); gf.tx('Medidas em milímetros. Imagens ilustrativas.', MG + 3, H - 14, { s: 8.5, c: fraca }); return { ruins, pecas: N };
}
