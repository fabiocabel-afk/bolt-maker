// Catálogo guardado no aparelho (IndexedDB). Cada peça tem uma revisão, para duas abas não se atropelarem.
let db; const abre = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('boltmaker', 1); r.onupgradeneeded = () => { r.result.createObjectStore('pecas', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; });
const tx = async (modo, f) => { const d = await abre(); return new Promise((ok, no) => { let v; const t = d.transaction('pecas', modo); t.oncomplete = () => ok(v); t.onerror = t.onabort = () => no(t.error || new Error('gravação')); f(t.objectStore('pecas'), x => { v = x; }); }); };
export const lista = () => tx('readonly', (s, out) => { const r = s.getAll(); r.onsuccess = () => out(r.result.sort((a, b) => b.upd - a.upd)); });
export const abrir = id => tx('readonly', (s, out) => { const r = s.get(id); r.onsuccess = () => out(r.result); });
/** Devolve { rev } ou { conflito: true } se outra aba gravou antes. */
export const grava = (rec, sabida) => tx('readwrite', (s, out) => { const g = s.get(rec.id); g.onsuccess = () => { if (g.result && g.result.rev !== sabida) return out({ conflito: true }); const rev = (sabida || 0) + 1; s.put({ ...rec, foto: rec.foto || g.result?.foto, rev, upd: Date.now() }); out({ rev }); }; });
export const poeFoto = (id, foto) => tx('readwrite', s => { const g = s.get(id); g.onsuccess = () => { if (g.result) s.put({ ...g.result, foto }); }; });
export const apaga = id => tx('readwrite', s => { s.delete(id); });

// Rascunhos: o que está sendo editado e ainda não foi salvo. Ficam num banco à parte, para nunca se misturarem com as peças salvas.
let dr; const abreR = () => dr ||= new Promise((ok, no) => { const r = indexedDB.open('boltmaker-rascunhos', 1); r.onupgradeneeded = () => { r.result.createObjectStore('r', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dr = null; }; ok(r.result); }; r.onerror = () => { dr = null; no(r.error); }; });
const txR = async (modo, f) => { const d = await abreR(); return new Promise((ok, no) => { let v; const t = d.transaction('r', modo); t.oncomplete = () => ok(v); t.onerror = t.onabort = () => no(t.error || new Error('gravação')); f(t.objectStore('r'), x => { v = x; }); }); };
export const ras = {
  lista: () => txR('readonly', (s, out) => { const r = s.getAll(); r.onsuccess = () => out(r.result.sort((a, b) => b.upd - a.upd)); }),
  abrir: id => txR('readonly', (s, out) => { const r = s.get(id); r.onsuccess = () => out(r.result); }),
  /** Mesma regra das peças: se outra aba mexeu no mesmo rascunho, devolve { conflito: true }. */
  grava: (rec, sabida) => txR('readwrite', (s, out) => { const g = s.get(rec.id); g.onsuccess = () => { if (g.result && g.result.rr !== sabida) return out({ conflito: true }); const rr = (sabida || 0) + 1; s.put({ ...rec, rr, upd: Date.now() }); out({ rr }); }; }),
  apaga: id => txR('readwrite', s => { s.delete(id); })
};
