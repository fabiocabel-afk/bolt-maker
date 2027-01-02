// Exemplos prontos do app. Cada um tem medida, comprimento e acabamento próprios: abrir um exemplo nunca herda nada da peça que estava aberta.
// chave: { mod = modelo de onde partem as medidas; n = título (sem ele, o do modelo); b = medida; l = comprimento em mm; ac = acabamento (x = próprio, com nome em acn e cor em mat); p = medidas trocadas; fu, kit, marca }
const lado = (z, d) => [{ k: 'lado', z, d, p: 0, fd: 'reto', fa: 0, a: 0 }];
const COR = (acn, c) => ({ ac: 'x', acn, mat: { m: 'pace', c, b: 50 } });
const PARAFUSOS = {
  sextDIN: { b: 'M8', l: 30, ac: 'zb' }, sextISO: { b: 'M10', l: 40, ac: 'inox' }, sextPar: { b: 'M12', l: 80, ac: 'ox' }, flange: { b: 'M8', l: 30, ac: 'za' }, allen: { b: 'M10', l: 40, ac: 'ox' }, abau: { b: 'M8', l: 25, ac: 'inox' }, allenEsc: { b: 'M8', l: 30, ac: 'ox' }, phPan: { b: 'M5', l: 20, ac: 'zb' }, phEsc: { b: 'M5', l: 25, ac: 'latao' }, fenda: { b: 'M6', l: 25, ac: 'latao' }, frances: { b: 'M10', l: 60, ac: 'fogo' }, prisio: { b: 'M8', l: 16, ac: 'ox' }, barra: { b: 'M12', ac: 'zb' }, chPan: { ac: 'inox' }, chEsc: { ac: 'za' }, broca: { ac: 'zb' }, madeira: { ac: 'za' }, soberba: { ac: 'fogo' },
  xEstr: { mod: 'sextPar', n: 'Sextavado estrutural, galvanizado', b: 'M20', l: 100, ac: 'fogo' },
  xGrav: { mod: 'sextDIN', n: 'Sextavado com gravação', b: 'M16', l: 50, ac: 'escov', marca: { a: 'A2-70', b: 'INOX', m: 'arco' } },
  xSNyl: { mod: 'sextDIN', n: 'Sextavado de nylon', b: 'M8', l: 40, ac: 'nylb' },
  xSTit: { mod: 'sextISO', n: 'Sextavado de titânio', b: 'M8', l: 35, ac: 'tit' },
  xPol: { mod: 'sextPar', n: 'Sextavado em polegada', b: '1/2"', l: 76.2, ac: 'za' },
  xConj: { mod: 'sextPar', n: 'Sextavado com porca e arruelas', b: 'M12', l: 70, ac: 'zb', kit: { al: 1, ap: 1, po: 'p934' } },
  xFuro: { mod: 'sextDIN', n: 'Sextavado com furo para arame', b: 'M12', l: 45, ac: 'lam', fu: lado(3.75, 2) },
  xFlan: { mod: 'flange', n: 'Flangeado preto', b: 'M12', l: 50, ac: 'ox' },
  xAInox: { mod: 'allen', n: 'Allen cilíndrico de inox', b: 'M6', l: 30, ac: 'inox' },
  xACrom: { mod: 'allen', n: 'Allen cilíndrico cromado, longo', b: 'M8', l: 80, ac: 'crom' },
  xANyl: { mod: 'allen', n: 'Allen cilíndrico de nylon preto', b: 'M10', l: 40, ac: 'nylp' },
  xAbau: { mod: 'abau', n: 'Allen cabeça abaulada, preto', b: 'M6', l: 20, ac: 'ox' },
  xEsc: { mod: 'allenEsc', n: 'Allen escareado de inox', b: 'M10', l: 40, ac: 'escov' },
  xFran: { mod: 'frances', n: 'Francês com porca e arruela', b: 'M8', l: 50, ac: 'zb', kit: { al: 1, ap: 0, po: 'p934' } },
  xFend: { mod: 'fenda', n: 'Fenda cilíndrica de nylon azul', b: 'M6', l: 25, ...COR('Nylon azul', '#1f5fae') },
  xTCil: { mod: 'allen', n: 'Torx cabeça cilíndrica', b: 'M8', l: 35, ac: 'za', p: { enc: 'torx', es: 6.6, ep: 4 } },
  xTEsc: { mod: 'allenEsc', n: 'Torx escareado', b: 'M8', l: 35, ac: 'inox', p: { enc: 'torx', es: 6.6, ep: 3 } },
  xTAba: { mod: 'abau', n: 'Torx cabeça abaulada', b: 'M8', l: 25, ac: 'lam', p: { enc: 'torx', es: 6.6, ep: 2.6 } },
  xQuad: { mod: 'gPf', n: 'Cabeça quadrada', b: 'M12', l: 60, ac: 'aco', p: { cab: 'quad', hs: 18, hk: 8 } },
  xBola: { mod: 'gPf', n: 'Cabeça esférica, pescoço sextavado', b: 'M10', l: 50, ac: 'crom', p: { cab: 'bola', hs: 20, hk: 20, pes: 'sext', pw: 16, ph: 7, hl: 5, hd: 10 } },
  xCobre: { mod: 'gPf', n: 'Abaulada com fenda, de cobre', b: 'M6', l: 25, ac: 'cobre', p: { cab: 'abau', hs: 12, hk: 4, enc: 'fenda', es: 1.6, ep: 2 } },
  xPrFe: { mod: 'prisio', n: 'Sem cabeça, com fenda', b: 'M10', l: 25, ac: 'latao', p: { enc: 'fenda', es: 1.6, ep: 2.5 } }
};
const PORCAS = {
  p934: { b: 'M10', ac: 'zb' }, p4032: { b: 'M12', ac: 'inox' }, p439: { b: 'M12', ac: 'latao' }, p985: { b: 'M10', ac: 'za' }, p6923: { b: 'M8', ac: 'ox' }, p1587: { b: 'M10', ac: 'crom' }, p935: { b: 'M16', ac: 'aco' }, p557: { b: 'M10', ac: 'fogo' }, p315: { b: 'M8', ac: 'escov' }, p6334: { b: 'M10', ac: 'zb' },
  xPNyl: { mod: 'p934', n: 'Sextavada de nylon', b: 'M12', ac: 'nylb' }, xPLat: { mod: 'p934', n: 'Sextavada de latão', b: 'M8', ac: 'latao' }, xPEsq: { mod: 'p934', n: 'Sextavada preta, rosca esquerda', b: 'M16', ac: 'ox', p: { rs: 'esq' } }, xPTit: { mod: 'p4032', n: 'Sextavada de titânio', b: 'M10', ac: 'tit' }, xPCob: { mod: 'p934', n: 'Sextavada de cobre, em polegada', b: '3/8"', ac: 'cobre' },
  xPAut: { mod: 'p985', n: 'Autotravante de inox', b: 'M8', ac: 'inox' }, xPFla: { mod: 'p6923', n: 'Flangeada amarela', b: 'M12', ac: 'za' }, xPCeg: { mod: 'p1587', n: 'Cega de latão', b: 'M8', ac: 'latao' }, xPCas: { mod: 'p935', n: 'Castelo, zinco lamelar', b: 'M20', ac: 'lam' }, xPBor: { mod: 'p315', n: 'Borboleta de nylon preto', b: 'M10', ac: 'nylp' }
};
const ARRUELAS = {
  a125: { b: 'M8', ac: 'zb' }, a9021: { b: 'M8', ac: 'inox' }, a127: { b: 'M10', ac: 'ox' }, a6797A: { b: 'M8', ac: 'za' }, a6797J: { b: 'M8', ac: 'escov' }, a6796: { b: 'M12', ac: 'lam' }, a436: { b: 'M12', ac: 'fogo' },
  xWLat: { mod: 'a125', n: 'Lisa de latão', b: 'M6', ac: 'latao' }, xWCob: { mod: 'a9021', n: 'Lisa larga de cobre', b: 'M10', ac: 'cobre' }, xWNyl: { mod: 'a125', n: 'Lisa de nylon', b: 'M10', ac: 'nylb' }
};
const ESPECIAIS = { tPino: { ac: 'ox' }, tSoq: { ac: 'ox' }, tHaste: { ac: 'aco' }, tPris: { ac: 'za' }, tOmbro: { ac: 'ox' }, tOlhal: { ac: 'fogo' }, tCone: { ac: 'inox' }, tManip: COR('Nylon vermelho', '#c0201f'), tPux: { ac: 'crom' }, tBanjo: { ac: 'cobre' }, tBucha: { ac: 'latao' }, tFuso: { ac: 'escov' }, tPe: { ac: 'zb' }, tContra: { ac: 'lam' } };
export const EX = Object.fromEntries(Object.entries({ ...PARAFUSOS, ...PORCAS, ...ARRUELAS, ...ESPECIAIS }).map(([k, e]) => [k, { mod: k, ...e }]));
