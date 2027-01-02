// O catálogo montado pela pessoa: quais peças entram, em que ordem e como ele sai. Guarda só a referência de cada peça, então ele sempre usa a última versão salva.
// Formato pronto para vários catálogos; por enquanto o app usa um só.
import { LAY } from './paginas.js';
import { limpaId } from './codigo.js';
const K = 'boltmaker-catalogo', s = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
/** cenaOk diz se o cenário existe; exOk, se o exemplo existe. itens = [{ k: 'p' + id do projeto ou 'e' + exemplo, cod: ID do exemplo no catálogo, cen: cenário próprio }]. */
export function limpaCat(o, { cenaOk, exOk }) {
  const v = new Set(), itens = []; for (const i of Array.isArray(o?.itens) ? o.itens.slice(0, 5000) : []) { const k = s(i?.k, 60); if (!/^[pe][\w-]+$/.test(k) || v.has(k) || k[0] === 'e' && !exOk(k.slice(1))) continue; v.add(k); const r = { k }, c = k[0] === 'e' ? limpaId(i.cod).trim() : ''; if (c) r.cod = c; if (cenaOk(i.cen)) r.cen = i.cen; itens.push(r); }
  const sel = {}; for (const t of ['parafuso', 'porca', 'arruela']) if (Array.isArray(o?.sel?.[t])) { const L = o.sel[t].filter(x => typeof x === 'string' && x.length < 80).slice(0, 80); if (L.length) sel[t] = L; }
  return { id: /^c\w{1,20}$/.test(o?.id) ? o.id : 'c1', titulo: s(o?.titulo, 70), frase: s(o?.frase, 90), lay: Object.hasOwn(LAY, o?.lay) ? o.lay : 'compacta', med: ['principais', 'todas', 'escolho'].includes(o?.med) ? o.med : 'todas', sel, cen: cenaOk(o?.cen) ? o.cen : 'almox', itens };
}
const cru = () => { const t = localStorage.getItem(K); if (!t) return null; const o = JSON.parse(t); return Array.isArray(o?.L) && o.L.length ? o : null; };
export const leCat = (ok, antes) => { let o = null; try { o = cru()?.L[0]; } catch (e) { console.warn(e); } return limpaCat(o || antes, ok); };
/** Lê de novo antes de mudar, para duas abas não se atropelarem; grava e confere. Lança erro se não couber. */
export function mudaCat(f, ok, antes) { let o = null; try { o = cru(); } catch (e) { /* estragado: começa outro */ } const c = limpaCat(o ? o.L[0] : antes, ok); f(c); const n = limpaCat(c, ok), t = JSON.stringify({ v: 1, atual: n.id, L: [n, ...(o ? o.L.slice(1) : [])] }); localStorage.setItem(K, t); if (localStorage.getItem(K) !== t) throw new Error('o catálogo gravado não confere'); return n; }
export const CHAVE = K;
