// Folhas em milímetros que saem em PDF de verdade (texto e traço vetoriais) ou na tela, para a prévia. Sem biblioteca de fora.
const MM = 72 / 25.4, n3 = v => String(Math.round(v * 1000) / 1000), enc = new TextEncoder();
export const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mistura = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
/** Cor de letra que se lê em cima de c. */
export const sobre = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b > .36 ? '#1b1722' : '#ffffff'; };
const aperta = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/* ---------- fonte: larguras e número de cada letra ---------- */
function fonte(buf, peso) {
  const d = new DataView(buf), T = {}, n = d.getUint16(4); for (let i = 0; i < n; i++) { const o = 12 + i * 16; T[String.fromCharCode(...new Uint8Array(buf, o, 4))] = d.getUint32(o + 8); }
  const em = d.getUint16(T.head + 18), nh = d.getUint16(T.hhea + 34), ng = d.getUint16(T.maxp + 4), W = g => d.getUint16(T.hmtx + 4 * Math.min(g, nh - 1)) / em * 1000, G = new Map();
  for (let i = 0, k = d.getUint16(T.cmap + 2); i < k; i++) { const s = T.cmap + d.getUint32(T.cmap + 4 + i * 8 + 4); if (d.getUint16(s) !== 4) continue; const c = d.getUint16(s + 6) / 2, fim = s + 14, ini = fim + c * 2 + 2, del = ini + c * 2, off = del + c * 2; for (let j = 0; j < c; j++) { const a = d.getUint16(ini + j * 2), b = d.getUint16(fim + j * 2), dl = d.getInt16(del + j * 2), ro = d.getUint16(off + j * 2); for (let u = a; u <= b && u < 65535; u++) { let g = ro ? d.getUint16(off + j * 2 + ro + (u - a) * 2) : u; if (ro && !g) continue; g = g + dl & 65535; if (g) G.set(u, g); } } }
  const box = [0, 1, 2, 3].map(i => Math.round(d.getInt16(T.head + 36 + i * 2) / em * 1000)); return { buf, peso, G, W, ng, box, sobe: Math.round(d.getInt16(T.hhea + 4) / em * 1000), desce: Math.round(d.getInt16(T.hhea + 6) / em * 1000), uso: new Map() };
}
let F = null; export const fontes = () => F ||= Promise.all([500, 600, 700].map(async p => { const r = await fetch(new URL(`barlow-${p}.ttf`, document.baseURI)); if (!r.ok) throw new Error('fonte'); return fonte(await r.arrayBuffer(), p); })).then(L => Object.fromEntries(L.map(f => [f.peso, f]))).catch(e => { F = null; throw e; });

/* ---------- documento ---------- */
/** info = { titulo, autor, app, leve: guarda só cópias pequenas para a prévia, para catálogos grandes caberem no celular }. */
export async function novoDoc(info = {}) {
  const fs = await fontes(), pags = [], imgs = [], menor = (cv, m) => { const k = m / Math.max(cv.width, cv.height); if (!info.leve || k >= 1) return cv; const c = document.createElement('canvas'); c.width = Math.round(cv.width * k); c.height = Math.round(cv.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cv, 0, 0, c.width, c.height); cv.width = cv.height = 0; return c; }; await Promise.all([500, 600, 700].map(p => document.fonts.load(`${p} 20px Barlow`))).catch(() => {});
  /** Tira o que a fonte não tem (emojis, por exemplo), para o PDF nunca sair com quadradinho. */
  const so = (t, p) => [...String(t ?? '').normalize('NFC').replace(/[\n\t]+/g, ' ')].filter(c => fs[p].G.has(c.codePointAt(0))).join(''), larg = (t, s, p = 500, e = 0) => { const f = fs[p]; let w = 0; const S = so(t, p); for (const c of S) w += f.W(f.G.get(c.codePointAt(0))); return w / 1000 * s / MM + e * S.length; };
  const D = {
    pags, larg, so,
    /** Foto sem transparência (canvas). q = qualidade do JPEG. */
    async foto(cv, q = .86) { const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', q)); if (!b) throw new Error('foto'); const i = { w: cv.width, h: cv.height, jpg: new Uint8Array(await b.arrayBuffer()) }; i.cv = menor(cv, 520); imgs.push(i); return i; },
    /** Desenho com transparência (canvas). */
    async traco(cv) { const w = cv.width, h = cv.height, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, c = new Uint8Array(w * h * 3), a = new Uint8Array(w * h); for (let i = 0, j = 0, k = 0; i < d.length; i += 4) { c[j++] = d[i]; c[j++] = d[i + 1]; c[j++] = d[i + 2]; a[k++] = d[i + 3]; } const i = { w, h, cor: await aperta(c), alfa: await aperta(a) }; i.cv = menor(cv, 900); imgs.push(i); return i; },
    pagina(W, H) { const g = pagina(W, H, larg, so); pags.push(g); return g; },
    pdf: () => escreve(pags, fs, info), tela: (i, px) => pinta(pags[i], px)
  }; return D;
}
function pagina(W, H, larg, so) {
  const O = [], g = {
    W, H, O, links: [], larg,
    /** d = [['M', x, y], ['L', x, y], ['C', ...6], ['Z']]. f cor de dentro, s cor da linha, l grossura, da traço. */
    cam(d, { f, s, l = .2, da, a = 1, redonda } = {}) { O.push({ k: 'p', d, f, s, l, da, a, rd: redonda }); return g; },
    li(x, y, X, Y, s, l = .2, da, redonda) { return g.cam([['M', x, y], ['L', X, Y]], { s, l, da, redonda }); },
    ret(x, y, w, h, o = {}) { return g.cam(cRet(x, y, w, h, o.r || 0), o); },
    circ(x, y, r, o) { return g.cam(cCirc(x, y, r), o); },
    poli(P, o) { const d = []; P.forEach(a => { a.forEach((p, i) => d.push([i ? 'L' : 'M', ...p])); d.push(['Z']); }); return g.cam(d, o); },
    corta(d, f) { O.push({ k: 'q', d }); f(); O.push({ k: 'Q' }); return g; },
    /** Texto em uma linha, s em pontos. al = esq, cen, dir; lim = largura máxima: encolhe até min e depois corta com reticências. Devolve a largura. */
    tx(t, x, y, { s = 9, p = 500, c = '#1b1722', al = 'esq', lim = 0, min = s * .72, e = 0, a = 1, rot = 0 } = {}) { t = so(t, p); if (!t) return 0; let w = larg(t, s, p, e); while (lim && w > lim && s > min) { s -= .1; w = larg(t, s, p, e); } if (lim && w > lim) { while (t.length > 1 && larg(t + '…', s, p, e) > lim) t = t.slice(0, -1); t = t.trimEnd() + '…'; w = larg(t, s, p, e); } O.push({ k: 't', t, x: rot ? x : al === 'cen' ? x - w / 2 : al === 'dir' ? x - w : x, y, s, p, c, e, a, rot }); return w; },
    quebra(t, w, s, p = 500) { const L = []; for (const par of String(t ?? '').split('\n')) { let at = ''; for (let pal of par.split(/\s+/).filter(Boolean)) { const b = at ? at + ' ' + pal : pal; if (larg(b, s, p) <= w) { at = b; continue; } if (at) L.push(at); while (larg(pal, s, p) > w && pal.length > 1) { let k = pal.length - 1; while (k > 1 && larg(pal.slice(0, k), s, p) > w) k--; L.push(pal.slice(0, k)); pal = pal.slice(k); } at = pal; } if (at) L.push(at); } return L; },
    /** Parágrafo; devolve o y depois da última linha. */
    par(t, x, y, w, o = {}) { const { s = 9, p = 500, n = 99, al = 1.32 } = o; let L = g.quebra(t, w, s, p); if (L.length > n) { L = L.slice(0, n); let u = L[n - 1]; while (u && larg(u + '…', s, p) > w) u = u.slice(0, -1); L[n - 1] = u.trimEnd() + '…'; } L.forEach((l, i) => g.tx(l, x, y + i * s * al / MM, { ...o, lim: 0 })); return y + L.length * s * al / MM; },
    img(i, x, y, w, h, { r = 0, cobre, a = 1 } = {}) { const ks = cobre ? Math.max(w / i.w, h / i.h) : Math.min(w / i.w, h / i.h), iw = i.w * ks, ih = i.h * ks, X = x + (w - iw) / 2, Y = y + (h - ih) / 2, f = () => O.push({ k: 'i', i, x: X, y: Y, w: iw, h: ih, a }); if (cobre || r) g.corta(cRet(x, y, w, h, r), f); else f(); return g; },
    vai(x, y, w, h, alvo) { g.links.push({ x, y, w, h, alvo }); return g; }
  }; return g;
}
const K = .5523; export const cRet = (x, y, w, h, r = 0) => { r = Math.min(r, w / 2, h / 2); if (!r) return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]; const q = r * (1 - K); return [['M', x + r, y], ['L', x + w - r, y], ['C', x + w - q, y, x + w, y + q, x + w, y + r], ['L', x + w, y + h - r], ['C', x + w, y + h - q, x + w - q, y + h, x + w - r, y + h], ['L', x + r, y + h], ['C', x + q, y + h, x, y + h - q, x, y + h - r], ['L', x, y + r], ['C', x, y + q, x + q, y, x + r, y], ['Z']]; };
export const cCirc = (x, y, r) => cRet(x - r, y - r, r * 2, r * 2, r);

/* ---------- na tela ---------- */
function pinta(g, px) {
  const c = document.createElement('canvas'), k = px / g.W; c.width = px; c.height = Math.round(g.H * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.scale(k, k); x.imageSmoothingQuality = 'high'; x.fontKerning = 'none';
  const P = d => { const p = new Path2D(); for (const [t, ...v] of d) t === 'M' ? p.moveTo(...v) : t === 'L' ? p.lineTo(...v) : t === 'C' ? p.bezierCurveTo(...v) : p.closePath(); return p; };
  for (const o of g.O) { x.globalAlpha = o.a ?? 1; if (o.k === 'p') { const p = P(o.d); if (o.f) { x.fillStyle = o.f; x.fill(p, 'evenodd'); } if (o.s) { x.strokeStyle = o.s; x.lineWidth = o.l; x.setLineDash((o.da || []).map(v => v || .001)); x.lineCap = o.rd ? 'round' : 'butt'; x.lineJoin = 'round'; x.stroke(p); } } else if (o.k === 't') { x.save(); x.translate(o.x, o.y); if (o.rot) x.rotate(-o.rot * Math.PI / 180); x.scale(1 / 20, 1 / 20); x.fillStyle = o.c; x.font = `${o.p} ${o.s / MM * 20}px Barlow, sans-serif`; x.letterSpacing = `${o.e * 20}px`; x.fillText(o.t, 0, 0); x.restore(); } else if (o.k === 'i') x.drawImage(o.i.cv, o.x, o.y, o.w, o.h); else if (o.k === 'q') { x.save(); x.clip(P(o.d), 'evenodd'); } else x.restore(); } return c;
}

/* ---------- arquivo PDF ---------- */
async function escreve(pags, fs, info) {
  const obs = [], novo = () => obs.push(null), poe = (i, d, s) => { obs[i - 1] = [d, s]; }, id = () => novo(), hexT = t => '<FEFF' + [...t].map(c => { const u = c.codePointAt(0); return u > 65535 ? (55296 + (u - 65536 >> 10)).toString(16).padStart(4, '0') + (56320 + (u - 65536 & 1023)).toString(16).padStart(4, '0') : u.toString(16).padStart(4, '0'); }).join('') + '>';
  const cat = id(), arv = id(), inf = id(), fid = {}, al = new Map(), iid = new Map(), pid = pags.map(() => id()), cor = c => rgb(c).map(v => n3(v / 255)).join(' ');
  for (const p of [500, 600, 700]) { fid[p] = id(); fs[p].uso = new Map(); }
  for (const g of pags) for (const o of g.O) { if (o.k === 't') for (const c of o.t) fs[o.p].uso.set(fs[o.p].G.get(c.codePointAt(0)), c.codePointAt(0)); if (o.a < 1 && !al.has(o.a)) al.set(o.a, id()); if (o.k === 'i' && !iid.has(o.i)) { const a = id(), i = o.i, b = `/Type/XObject/Subtype/Image/Width ${i.w}/Height ${i.h}/ColorSpace/DeviceRGB/BitsPerComponent 8`; iid.set(i, a); if (i.jpg) poe(a, b + '/Filter/DCTDecode', i.jpg); else { const m = id(); poe(m, `/Type/XObject/Subtype/Image/Width ${i.w}/Height ${i.h}/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode`, i.alfa); poe(a, `${b}/Filter/FlateDecode/SMask ${m} 0 R`, i.cor); } } }
  for (const [a, i] of al) poe(i, `/Type/ExtGState/ca ${n3(a)}/CA ${n3(a)}`);
  for (const p of [500, 600, 700]) { const f = fs[p], a = id(), b = id(), c = id(), u = id(), nm = `/BoltBarlow-${p}`, U = [...f.uso].sort((x, y) => x[0] - y[0]), hx = v => v.toString(16).padStart(4, '0'); poe(fid[p], `/Type/Font/Subtype/Type0/BaseFont${nm}/Encoding/Identity-H/DescendantFonts[${a} 0 R]/ToUnicode ${u} 0 R`); poe(a, `/Type/Font/Subtype/CIDFontType2/BaseFont${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${b} 0 R/DW 500/CIDToGIDMap/Identity/W[${U.map(([g]) => `${g}[${Math.round(f.W(g))}]`).join('')}]`); poe(b, `/Type/FontDescriptor/FontName${nm}/Flags 32/FontBBox[${f.box.join(' ')}]/ItalicAngle 0/Ascent ${f.sobe}/Descent ${f.desce}/CapHeight 700/StemV ${p === 500 ? 90 : p === 600 ? 110 : 130}/FontFile2 ${c} 0 R`); poe(c, `/Filter/FlateDecode/Length1 ${f.buf.byteLength}`, await aperta(f.buf));
    const B = []; for (let i = 0; i < U.length; i += 100) { const S = U.slice(i, i + 100); B.push(`${S.length} beginbfchar\n${S.map(([g, c]) => `<${hx(g)}><${hx(c)}>`).join('\n')}\nendbfchar`); } poe(u, '/Filter/FlateDecode', await aperta(enc.encode(`/CIDInit/ProcSet findresource begin 12 dict begin begincmap /CMapName/Uni def /CMapType 2 def 1 begincodespacerange <0000><FFFF> endcodespacerange\n${B.join('\n')}\nendcmap end end`))); }
  for (let j = 0; j < pags.length; j++) {
    const g = pags[j], S = [`${n3(MM)} 0 0 -${n3(MM)} 0 ${n3(g.H * MM)} cm`], cam = d => d.map(([t, ...v]) => t === 'Z' ? 'h' : v.map(n3).join(' ') + ' ' + { M: 'm', L: 'l', C: 'c' }[t]).join('\n'), I = new Set(), gs = o => o.a < 1 ? `/A${al.get(o.a)} gs ` : '';
    for (const o of g.O) {
      if (o.k === 'p') S.push(`q ${gs(o)}${o.f ? cor(o.f) + ' rg ' : ''}${o.s ? `${cor(o.s)} RG ${n3(o.l)} w 1 j ${o.rd ? 1 : 0} J ${o.da ? `[${o.da.map(n3).join(' ')}] 0 d ` : ''}` : ''}\n${cam(o.d)}\n${o.f && o.s ? 'B*' : o.f ? 'f*' : 'S'} Q`);
      else if (o.k === 't') { const f = fs[o.p], r = o.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); S.push(`q ${gs(o)}BT ${cor(o.c)} rg /F${o.p} ${n3(o.s / MM)} Tf ${n3(o.e)} Tc ${n3(c)} ${n3(-s)} ${n3(-s)} ${n3(-c)} ${n3(o.x)} ${n3(o.y)} Tm <${[...o.t].map(ch => f.G.get(ch.codePointAt(0)).toString(16).padStart(4, '0')).join('')}> Tj ET Q`); }
      else if (o.k === 'i') { const a = iid.get(o.i); I.add(a); S.push(`q ${gs(o)}${n3(o.w)} 0 0 ${n3(-o.h)} ${n3(o.x)} ${n3(o.y + o.h)} cm /I${a} Do Q`); } else if (o.k === 'q') S.push(`q\n${cam(o.d)}\nW* n`); else S.push('Q');
    }
    const ct = id(), An = g.links.map(l => { const a = id(), R = `[${[l.x, g.H - l.y - l.h, l.x + l.w, g.H - l.y].map(v => n3(v * MM)).join(' ')}]`; poe(a, `/Type/Annot/Subtype/Link/Rect${R}/Border[0 0 0]${typeof l.alvo === 'number' ? `/Dest[${pid[l.alvo]} 0 R/Fit]` : `/A<</S/URI/URI(${l.alvo.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, c => encodeURIComponent(c))})>>`}`); return a + ' 0 R'; });
    poe(ct, '/Filter/FlateDecode', await aperta(enc.encode(S.join('\n')))); poe(pid[j], `/Type/Page/Parent ${arv} 0 R/MediaBox[0 0 ${n3(g.W * MM)} ${n3(g.H * MM)}]/Contents ${ct} 0 R/Resources<</Font<<${[500, 600, 700].map(p => `/F${p} ${fid[p]} 0 R`).join('')}>>/XObject<<${[...I].map(a => `/I${a} ${a} 0 R`).join('')}>>/ExtGState<<${[...al.values()].map(i => `/A${i} ${i} 0 R`).join('')}>>>>${An.length ? `/Annots[${An.join(' ')}]` : ''}`);
  }
  const dt = new Date(), z = v => String(v).padStart(2, '0'); poe(cat, `/Type/Catalog/Pages ${arv} 0 R/Lang(pt-BR)/ViewerPreferences<</DisplayDocTitle true>>`); poe(arv, `/Type/Pages/Count ${pags.length}/Kids[${pid.map(i => i + ' 0 R').join(' ')}]`); poe(inf, `/Title${hexT(info.titulo || '')}/Author${hexT(info.autor || '')}/Creator${hexT(info.app || '')}/CreationDate(D:${dt.getUTCFullYear()}${z(dt.getUTCMonth() + 1)}${z(dt.getUTCDate())}${z(dt.getUTCHours())}${z(dt.getUTCMinutes())}${z(dt.getUTCSeconds())}Z)`);
  const out = [new Uint8Array([37, 80, 68, 70, 45, 49, 46, 55, 10, 37, 226, 227, 207, 211, 10])], X = []; let pos = out[0].length; const esc = s => { const b = typeof s === 'string' ? enc.encode(s) : s; out.push(b); pos += b.length; };
  obs.forEach(([d, s], i) => { X.push(pos); esc(`${i + 1} 0 obj\n<<${d}${s ? `/Length ${s.length}` : ''}>>\n`); if (s) { esc('stream\n'); esc(s); esc('\nendstream\n'); } esc('endobj\n'); }); const x0 = pos; esc(`xref\n0 ${obs.length + 1}\n0000000000 65535 f \n${X.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${obs.length + 1}/Root ${cat} 0 R/Info ${inf} 0 R>>\nstartxref\n${x0}\n%%EOF\n`); return new Blob(out, { type: 'application/pdf' });
}
