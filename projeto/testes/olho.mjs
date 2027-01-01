// Imagens de conferência. Uso: node testes/olho.mjs pasta lista.json   (lista: [{ n, mod, bit, l, ang, cen, ac, us, q, w, h }])
import fs from 'fs'; import { page, errs, fim, wait } from './h.mjs';
const [, , dir, lista] = process.argv, L = JSON.parse(fs.readFileSync(lista)), g = await page(900, 700, false);
for (const c of L) {
  await g.evaluate(async c => { const A = __app; A.q = A.nova(c.mod, c.bit, c.l); Object.assign(A.q, c.q || {}); const d = { ...A.q.cen, ...(c.cen || {}) }; if (c.ac) { A.q.ac = c.ac; A.q.mat = { ...A.ACAB[c.ac][1] }; } A.q.cen = d; A.q = A.limpa(A.q); A.commit(); A.veste(); }, c).catch(e => console.log(c.n, e.message));
  await g.evaluate(async () => { await __app.esperaFoto(__app.q.cen.am); if (__app.q.cen.b === 'vidro') await __app.esperaBandeja(); __app.papel(true); }); await wait(500); const u = await g.evaluate(c => { const A = __app; A.veste?.(); A.olha(c.ang || 'persp'); const u = A.S.snapshot(c.w || 1100, false, c.r || 1408 / 768); A.solta(); return u; }, c); fs.writeFileSync(`${dir}/${c.n}.png`, Buffer.from(u.split(',')[1], 'base64'));
  if (c.foto) { const b = await g.evaluate(async c => { const A = __app; A.olha(c.ang || 'persp'); const sc = A.S.photoScene(c.w || 900, Math.round((c.w || 900) * .5455)); const cv = document.createElement('canvas'); await new Promise((ok, no) => { A.startFoto(cv, sc, { spp: c.foto }, () => {}, ok, no); }); A.solta(); return cv.toDataURL(); }, c).catch(e => { console.log(e.message); return ''; }); if (b) fs.writeFileSync(`${dir}/${c.n}_foto.png`, Buffer.from(b.split(',')[1], 'base64')); }
}
console.log(errs.join('\n') || 'sem erros'); await fim();
