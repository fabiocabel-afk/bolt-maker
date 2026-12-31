// Luz própria: ilumina as peças vizinhas e o chão, e desenha o halo em volta de quem brilha.
import * as THREE from 'three';
const V = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c);
/* ---------- luzes ---------- */
const MAXP = 8, MAXS = 4, MAXF = 12; let pts = [], spots = [], pool = null, R, world, rt = [], quad, qcam, mats, black, none; export let active = false;
const POOLV = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const POOLF = `varying vec3 vW; uniform vec4 uP[${MAXF}]; uniform vec3 uC[${MAXF}]; uniform vec4 uD[${MAXF}]; uniform vec3 uS[${MAXF}]; uniform float uT;
void main(){ vec3 s = vec3(0.); for (int i = 0; i < ${MAXF}; i++) { if (uP[i].w <= 0.) continue; vec3 a = uP[i].xyz - vW; float ss = dot(uS[i], uS[i]), hl = sqrt(ss); vec3 d = a - uS[i] * (ss > 0. ? clamp(dot(a, uS[i]) / ss, -1., 1.) : 0.); float r2 = dot(d, d), c = max(d.z, 0.) / sqrt(r2 + 1e-4); vec3 l = -normalize(d); float k = uD[i].w > .5 ? smoothstep(0., .35, dot(l, uD[i].xyz)) : 1.; s += uC[i] * k * c / (r2 + uP[i].w + sqrt(r2 + uP[i].w) * hl * .9); } gl_FragColor = vec4((1. - exp(-s * uT)) , 1.); }`;
export function initGlow(r, scene, w) {
  R = r; world = w;
  const u = { uP: { value: Array.from({ length: MAXF }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: MAXF }, () => V()) }, uD: { value: Array.from({ length: MAXF }, () => new THREE.Vector4()) }, uS: { value: Array.from({ length: MAXF }, () => V()) }, uT: { value: .3 } };
  pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, vertexShader: POOLV, fragmentShader: POOLF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); pool.raycast = () => {}; pool.visible = false; pool.renderOrder = 1; scene.add(pool);
  const FS = `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`, mk = (f, un, add) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: FS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...(add ? { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : { blending: THREE.NoBlending }) });
  mats = { blur: mk(`varying vec2 vU; uniform sampler2D t; uniform vec2 d; void main(){ vec3 s = texture2D(t, vU).rgb * .227; s += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * .3162; s += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * .0703; gl_FragColor = vec4(s, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } }), sum: mk(`varying vec2 vU; uniform sampler2D a, b, c, e; void main(){ vec3 s = texture2D(a, vU).rgb * .3 + texture2D(b, vU).rgb * .45 + texture2D(c, vU).rgb * .55 + texture2D(e, vU).rgb * .6; gl_FragColor = vec4(1. - exp(-s), 1.); }`, { a: { value: null }, b: { value: null }, c: { value: null }, e: { value: null } }, 1) };
  quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mats.blur); quad.frustumCulled = false; qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  black = new THREE.MeshBasicMaterial({ color: 0, toneMapped: false }); none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
}
/** Caixa e área da parte da malha que pertence a uma peça. */
function part(ms, id) {
  ms.em ||= {}; if (ms.em[id]) return ms.em[id]; const b = new THREE.Box3(), a = V(), c = V(), d = V(), P = ms.pos; let A = 0;
  for (const g of ms.groups) if (g.o === id) for (let i = g.s * 3; i < (g.s + g.n) * 3; i += 9) { a.fromArray(P, i); c.fromArray(P, i + 3); d.fromArray(P, i + 6); b.expandByPoint(a).expandByPoint(c).expandByPoint(d); A += c.sub(a).cross(d.sub(a)).length() / 2; } return ms.em[id] = { b, A };
}
export const LE = i => Math.pow((i ?? 60) / 100, 1.6) * 9;
/** Refaz as luzes a partir das peças acesas. list: [{ matrix, ms, id, mat, color, front }] */
export function setLights(scene, list, floor, amb, noPool) {
  const L = []; for (const e of list) { const { b, A } = part(e.ms, e.id); if (b.isEmpty() || !(e.mat.i ?? 60)) continue; const s = b.getSize(V()), c = b.getCenter(V()), le = LE(e.mat.i), d = s.toArray(), o = [0, 1, 2].sort((x, y) => d[y] - d[x]), col = e.color;
    if (e.front) { const ax = e.front.toArray().findIndex(v => Math.abs(v) > .5), area = A ? d[(ax + 1) % 3] * d[(ax + 2) % 3] : 0, p = c.clone().addScaledVector(e.front, d[ax] / 2), n = e.front.clone().transformDirection(e.matrix); L.push({ w: le * area, spot: 1, p: p.applyMatrix4(e.matrix), n, col, I: le * area * .8, r: Math.sqrt(area) * .35 }); }
    else L.push({ w: le * A, c, ax: o[0], len: d[o[0]], thin: d[o[1]], m: e.matrix, col, I: le * A / 4 * 1.5, want: Math.min(4, Math.max(1, Math.round(d[o[0]] / Math.max(d[o[1]], 1e-3) / 1.6))) }); }
  L.sort((a, b) => b.w - a.w); const S = L.filter(l => l.spot).slice(0, MAXS), P = L.filter(l => !l.spot).slice(0, MAXP); P.forEach(l => { l.n = 1; }); for (let free = MAXP - P.length, go = 1; free > 0 && go;) { go = 0; for (const l of P) if (free > 0 && l.n < l.want) { l.n++; free--; go = 1; } }
  const src = []; for (const l of P) for (let k = 0; k < l.n; k++) { const p = l.c.clone(); p.setComponent(l.ax, p.getComponent(l.ax) + ((k + .5) / l.n - .5) * l.len); src.push({ p: p.applyMatrix4(l.m), col: l.col, I: l.I / l.n, r: l.thin * .5 }); }
  // quantidade em degraus: assim os materiais não são recompilados a cada luz nova
  const size = (n, st) => st.find(x => x >= n) ?? st[st.length - 1], np = size(src.length, [0, 2, 4, 8]), ns = size(S.length, [0, 1, 2, 4]);
  while (pts.length < np) { const l = new THREE.PointLight('#fff', 0); scene.add(l); pts.push(l); } while (spots.length < ns) { const l = new THREE.SpotLight('#fff', 0, 0, 1.45, .7, 2); scene.add(l, l.target); spots.push(l); }
  pts.forEach((l, i) => { l.visible = i < np; const s = src[i]; l.intensity = s ? s.I : 0; if (s) { l.position.copy(s.p); l.color.copy(s.col); } }); spots.forEach((l, i) => { l.visible = i < ns; const s = S[i]; l.intensity = s ? s.I : 0; if (s) { l.position.copy(s.p).addScaledVector(s.n, -s.r); l.target.position.copy(s.p).add(s.n); l.target.updateMatrixWorld(); l.color.copy(s.col); } });
  const bars = P.map(l => { const e = V(); e.setComponent(l.ax, Math.max(0, l.len - l.thin) / 2); return { p: l.c.clone().applyMatrix4(l.m), s: l.n > 1 ? e.transformDirection(l.m).multiplyScalar(Math.max(0, l.len - l.thin) / 2) : V(), col: l.col, I: l.I, r: l.thin * .5 }; }), all = [...bars, ...S].slice(0, MAXF), u = pool.material.uniforms; u.uP.value.forEach((v, i) => { const s = all[i]; if (s) { v.set(s.p.x, s.p.y, s.p.z, Math.max(.5, s.r * s.r)); u.uC.value[i].set(s.col.r, s.col.g, s.col.b).multiplyScalar(s.I); u.uS.value[i].copy(s.s || V()); s.n ? u.uD.value[i].set(s.n.x, s.n.y, s.n.z, 1) : u.uD.value[i].set(0, 0, 0, 0); } else v.set(0, 0, 0, 0); });
  u.uT.value = .16 + .16 * (1 - amb); pool.visible = all.length > 0 && !noPool; pool.position.copy(floor.position); pool.position.z += .005; pool.scale.copy(floor.scale); active = list.some(e => (e.mat.i ?? 60) > 0); return { total: L.length, max: L.filter(l => l.spot).length > MAXS || L.filter(l => !l.spot).length > MAXP };
}
/* ---------- halo ---------- */
const H0 = 240;
function targets(asp) { const w = Math.max(16, Math.round(H0 * asp)); if (rt.w === w) return; rt.forEach(t => { t.a.dispose(); t.b.dispose(); }); rt = [1, 2, 4, 8].map(k => { const o = { type: THREE.HalfFloatType, depthBuffer: k === 1 }, W = Math.max(2, Math.round(w / k)), H = Math.max(2, Math.round(H0 / k)); return { a: new THREE.WebGLRenderTarget(W, H, o), b: new THREE.WebGLRenderTarget(W, H, o), W, H }; }); rt.w = w; }
export const poolOn = v => { if (pool) pool.visible = v; }; export const hasPool = () => pool.material.uniforms.uP.value[0].w > 0;
const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(quad, qcam); };
/** Chamar logo depois de desenhar a cena: soma o halo por cima do que já está na tela. */
export function halo(cam) {
  if (!active) return; const sz = R.getDrawingBufferSize(new THREE.Vector2()); targets(sz.x / sz.y); const ac = R.autoClear, su = R.shadowMap.autoUpdate, tm = R.toneMapping, cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), old = [];
  world.children.forEach(o => { if (!o.visible) return; old.push([o, o.material]); if (o.userData.img) { o.material = none; return; } o.material = o.material.map(m => m.userData.glow || (m.transmission ? none : black)); });
  try {
    R.shadowMap.autoUpdate = false; R.toneMapping = THREE.NoToneMapping; R.autoClear = true; R.setClearColor(0, 1); R.setRenderTarget(rt[0].a); R.render(world, cam);
    rt.forEach((t, i) => { const u = mats.blur.uniforms; for (let k = 0; k < 2; k++) { u.t.value = k ? t.a.texture : i ? rt[i - 1].a.texture : t.a.texture; u.d.value.set(1 / t.W, 0); pass(mats.blur, t.b); u.t.value = t.b.texture; u.d.value.set(0, 1 / t.H); pass(mats.blur, t.a); } });
    const s = mats.sum.uniforms; s.a.value = rt[0].a.texture; s.b.value = rt[1].a.texture; s.c.value = rt[2].a.texture; s.e.value = rt[3].a.texture; R.autoClear = false; pass(mats.sum, null);
  } finally { old.forEach(([o, m]) => { o.material = m; }); R.setRenderTarget(null); R.autoClear = ac; R.shadowMap.autoUpdate = su; R.toneMapping = tm; R.setClearColor(cc, ca); }
}
/* ---------- materiais acesos ---------- */
/** De que lado fica a tela: a face maior, virada para quem olha de frente ou de cima. */
export function facing(dims, flip) { const m = Math.min(...dims) * 1.001, a = [1, 2, 0].find(i => dims[i] <= m), f = V(); f.setComponent(a, (a === 1 ? -1 : 1) * (flip ? -1 : 1)); return f; }
export function lit(m, mt, d, ctx) {
  const i = (mt.i ?? 60) / 100, col = new THREE.Color(mt.c), on = i > 0, u = { uCor: { value: d.core } }; m.color.copy(col).multiplyScalar(d.scr ? .02 : .35); m.emissive = col.clone(); m.emissiveIntensity = on ? .35 + 1.15 * Math.pow(i, .7) : 0;
  const g = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(Math.pow(i, 1.2) * d.halo), toneMapped: false });
  if (!d.scr) { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); sh.fragmentShader = 'uniform float uCor;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'float cor = uCor * pow(clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b))), cor);'); }; m.customProgramCacheKey = () => 'luz'; m.userData.glow = g; m.userData.core = d.core; return m; }
  // tela: só a face da frente acende, com a imagem escolhida ou um fundo em degradê
  const f = facing(ctx.dims, mt.v), up = Math.abs(f.z) > .5 ? V(0, 1, 0) : V(0, 0, 1), rx = up.clone().cross(f), b = ctx.box, lo = V(...b.min), s = V(...b.max).sub(lo), w = Math.abs(rx.dot(s)) || 1, h = Math.abs(up.dot(s)) || 1, c = lo.clone().addScaledVector(s, .5), t = ctx.tex;
  const su = { uF: { value: f }, uX: { value: rx }, uY: { value: up }, uCt: { value: c }, uWH: { value: new THREE.Vector4(w, h, Math.min(w, h) * .035, t?.image ? t.image.width / t.image.height : 1) }, uImg: { value: t || null }, uHas: { value: t?.image ? 1 : 0 }, uCo: { value: col } };
  const G = `varying vec3 vPm; varying vec3 vNm; uniform vec3 uF, uX, uY, uCt, uCo; uniform vec4 uWH; uniform sampler2D uImg; uniform float uHas;
  vec3 tela() { vec3 p = vPm - uCt; vec2 q = vec2(dot(p, uX), dot(p, uY)), z = uWH.xy * .5 - uWH.z; if (dot(normalize(vNm), uF) < .9) return vec3(0.); vec2 e = abs(q) - z + uWH.z; float dd = length(max(e, 0.)) - uWH.z; float a = 1. - smoothstep(-.02 * uWH.z, .02 * uWH.z + fwidth(dd), dd); vec2 uvs = q / (2. * z);
    if (uHas > .5) { float r = z.x / z.y / uWH.w; uvs *= r > 1. ? vec2(1., 1. / r) : vec2(r, 1.); return texture2D(uImg, uvs + .5).rgb * a; }
    float g = clamp(uvs.y + .5 + uvs.x * .35, 0., 1.); vec3 c = mix(uCo * .35, uCo, g); c += (uCo * .6 + .25) * smoothstep(.55, 0., length(uvs - vec2(.22, .2))); return c * a; }\n`, VS = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying vec3 vNm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = position; vNm = normal;');
  m.emissive.set('#fff'); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, su); sh.vertexShader = VS(sh.vertexShader); sh.fragmentShader = G + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= tela();'); }; m.customProgramCacheKey = () => 'tela';
  g.color.set('#fff').multiplyScalar(Math.pow(i, 1.2) * d.halo); g.onBeforeCompile = sh => { Object.assign(sh.uniforms, su); sh.vertexShader = `varying vec3 vPm; varying vec3 vNm;\n` + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = position; vNm = normal;'); sh.fragmentShader = G + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= tela();'); }; g.customProgramCacheKey = () => 'telah';
  m.userData.glow = g; m.userData.front = f; m.userData.su = su; return m;
}
