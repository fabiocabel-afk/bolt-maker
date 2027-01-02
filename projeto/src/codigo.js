// ID das peças: começo por tipo, letra do formato, medida e número em sequência. Tudo pode ser trocado pela empresa.
import { papeis } from './trechos.js';
const CAB = [['sext', 'Sextavada', 'S'], ['quad', 'Quadrada', 'Q'], ['cil', 'Cilíndrica', 'C'], ['esc', 'Escareada', 'E'], ['abau', 'Abaulada', 'A'], ['bola', 'Esfera', 'B'], ['nenhuma', 'Sem cabeça', 'N']];
/** Formatos de cada tipo: [chave, nome, letra de fábrica]. */
export const FORMATOS = { parafuso: CAB, porca: [['sext', 'Sextavada', 'S'], ['quad', 'Quadrada', 'Q'], ['flange', 'Flangeada', 'F'], ['cega', 'Cega', 'C'], ['castelo', 'Castelo', 'T'], ['auto', 'Autotravante', 'A'], ['borb', 'Borboleta', 'B']], arruela: [['lisa', 'Lisa', 'L'], ['pressao', 'De pressão', 'P'], ['dext', 'Dentada externa', 'D'], ['dint', 'Dentada interna', 'I'], ['prato', 'Prato', 'R'], ['quad', 'Quadrada', 'Q']], especial: CAB };
const PRE = { parafuso: 'PF', porca: 'PC', arruela: 'AR', especial: 'ES' };
/** Texto que pode fazer parte de um ID. */
export const limpaId = (v, n = 40) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f<>"]/g, '').replace(/\s+/g, ' ').slice(0, n);
/** Padrão saneado. Por tipo: pre = começo; fo = usa a letra do formato; med = usa a medida; sep = separador; dig = quantos algarismos; ini = menor número; let = letras por formato. */
export function limpaPadrao(o) { const r = {}; for (const t in PRE) { const x = o?.[t] || {}, n = (k, d, a, b) => Number.isInteger(x[k]) ? Math.min(b, Math.max(a, x[k])) : d; r[t] = { pre: typeof x.pre === 'string' ? limpaId(x.pre, 20) : PRE[t], fo: 'fo' in x ? x.fo ? 1 : 0 : t === 'especial' ? 0 : 1, med: x.med ? 1 : 0, sep: ['', '-', '.', '/', ' '].includes(x.sep) ? x.sep : '-', dig: n('dig', 4, 1, 8), ini: n('ini', 1, 0, 99999999), let: Object.fromEntries(FORMATOS[t].map(([k, , l]) => [k, typeof x.let?.[k] === 'string' ? limpaId(x.let[k], 6).trim() : l])) }; } return r; }
/** Formato da peça, com a mesma chave usada nas letras. */
export function formatoDe(q) { if (q.t === 'parafuso') return q.p.cab; if (q.t === 'porca') return q.p.mp; if (q.t === 'arruela') return q.p.ma; if (papeis(q.p.tr)[0] !== 'cab') return 'nenhuma'; const k = q.p.tr[0].k; return { esf: 'bola', cone: 'esc', pla: 'cil' }[k] || (CAB.some(c => c[0] === k) ? k : 'cil'); }
/** O que vem antes do número. */
export function comeco(q, P) { const c = P[q.t], b = c.pre + (c.fo ? c.let[formatoDe(q)] ?? '' : '') + (c.med ? c.sep + String(q.bit).replace(/["\s]/g, m => m === '"' ? '' : '.') : ''); return b && !b.endsWith(c.sep || '\u0000') ? b + c.sep : b; }
/** Próximo ID livre. usados = todos os IDs que já existem. */
export function proximo(q, P, usados) { const c = P[q.t], b = comeco(q, P), B = b.toUpperCase(), U = new Set(usados.map(x => String(x || '').trim().toUpperCase())); let m = c.ini - 1; for (const u of U) if (u.startsWith(B)) { const r = u.slice(B.length); if (/^\d{1,9}$/.test(r)) m = Math.max(m, +r); } let id; do id = (b + String(++m).padStart(c.dig, '0')).trim(); while (U.has(id.toUpperCase())); return id; }
/** Aprende o padrão de um ID que a empresa já usa: PAR-SX-00125 continua em PAR-SX-00126. null = não tem número no fim. */
export function aprende(ex) { const m = /^(.*?)(\d{1,8})$/.exec(limpaId(ex).trim()); if (!m || m[1].length > 20) return null; const s = /[-./ ]$/.exec(m[1])?.[0] || ''; return { pre: s ? m[1].slice(0, -1) : m[1], sep: s, fo: 0, med: 0, dig: m[2].length, ini: Math.min(99999999, +m[2] + 1) }; }
