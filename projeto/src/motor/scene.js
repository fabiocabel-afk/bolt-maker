import * as THREE from 'three';
import { cortada } from './geo.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { build } from './mats.js';
import { initGlow, setLights, halo, active as lights_, poolOn, hasPool } from './glow.js';
import { makeCena, room } from './cena.js';
import { quandoPronta } from './fundo.js';
import { grain } from './tex.js';
import { toMesh, evalNode, nodeMat } from './geo.js';

THREE.Object3D.DEFAULT_UP.set(0, 0, 1);
export let R, scene, cam, orbit, gizmo, world, need = true;
export const redraw = () => { need = true; };
const refG = new THREE.Group(), refT = new Map(); // referências: fora do mundo, então não contam em medidas, toques, sombra nem STL
const objs = new Map(); // id do nível de cima -> Mesh
let grid, floor, key, envT, selBox, ghost, holeMark, proxyRoot, proxy, W = 1, H = 1, padB = 0, padL = 0, padR = 0, padT = 0, cv;

export { THREE };
export function studio() { // estúdio com caixas de luz, gerado aqui mesmo (sem baixar imagem)
  const s = new THREE.Scene(), add = (w, h, x, y, z, i, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: '#cfccd4', side: 1 })));
  const fl = new THREE.Mesh(new THREE.CircleGeometry(28, 32), new THREE.MeshBasicMaterial({ color: '#9a969f' })); fl.position.z = -7; s.add(fl);
  add(12, 9, 0, -3, 13, 9); add(4, 15, -13, -5, 3, 7, '#fff6ea'); add(3, 15, 14, -2, 4, 5, '#eaf1ff'); add(14, 2, 0, 15, 5, 5); add(5, 5, 5, -14, 6, 3);
  add(16, 7, 2, 14, 11, 3.2); add(3, 18, -11, 9, 2, .1); add(3, 18, 11, 8, 2, .1); add(26, 1.6, 0, -15, -3.5, .12);
  return s;
}
export function initScene(canvas) {
  cv = canvas; R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.NeutralToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.transmissionResolutionScale = .75;
  scene = new THREE.Scene(); const pm = new THREE.PMREMGenerator(R); envT = pm.fromScene(studio(), .02).texture; scene.environment = envT; scene.environmentIntensity = .85; pm.dispose();
  cam = new THREE.PerspectiveCamera(FOV, 1, .1, 5000); cam.position.set(90, -150, 95);
  world = new THREE.Group(); scene.add(world, refG);
  key = new THREE.DirectionalLight('#fff', 1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; scene.add(key, key.target);
  floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: .22, depthWrite: false })); floor.receiveShadow = true; floor.raycast = () => {}; scene.add(floor);
  selBox = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#642a90' })); selBox.visible = false; selBox.raycast = () => {}; scene.add(selBox);
  ghost = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#642a90', transparent: true, opacity: .28, depthTest: false, depthWrite: false })); ghost.visible = false; ghost.raycast = () => {}; ghost.matrixAutoUpdate = false; ghost.renderOrder = 9; scene.add(ghost);
  holeMark = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40), new THREE.MeshBasicMaterial({ color: '#ec357d', depthTest: false, side: 2, transparent: true })); holeMark.visible = false; holeMark.raycast = () => {}; holeMark.renderOrder = 10; scene.add(holeMark);
  proxyRoot = new THREE.Group(); proxyRoot.matrixAutoUpdate = false; proxy = new THREE.Object3D(); proxy.rotation.order = 'ZYX'; proxyRoot.add(proxy); scene.add(proxyRoot);
  orbit = new OrbitControls(cam, canvas); orbit.enableDamping = true; orbit.dampingFactor = .12; orbit.addEventListener('change', redraw); orbit.target.set(0, 0, 10); orbit.addEventListener('start', () => { held = true; }); orbit.addEventListener('end', () => { held = false; });
  gizmo = new TransformControls(cam, canvas); gizmo.setSize(.95); scene.add(gizmo.getHelper()); gizmo.addEventListener('change', redraw); gizmo.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; });
  quandoPronta(redraw); initGlow(R, scene, world); cena = makeCena(R, scene, redraw); setBg('claro');
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  R.setAnimationLoop(tick);
}
let spin = 0, ang = 0, spinT = 0, held = false, bs = null, keyD = 0; const keyC = new THREE.Vector3(), doc_circ = () => cena.on?.fo === 'circ', eixo = () => bs ? bs.c : keyC;
/** Prato giratório: a câmera, a luz e o fundo giram juntos, então na tela quem gira é a peça. v = graus por segundo. */
export function setSpin(v) { spin = cn ? v : 0; spinT = 0; redraw(); }
export const spinOn = () => spin;
const DIR0 = new THREE.Vector3(-.55, -.7, 1.6).normalize();
function applySpin() { const r = (cn ? cn.rot : 0) + ang; scene.environmentRotation.set(0, 0, r); scene.backgroundRotation.set(0, 0, r); if (keyD) key.position.copy(keyC).add((cn ? cn.dir : DIR0).clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang).multiplyScalar(keyD)); }
export function turn(a) { ang = (ang + a) % (Math.PI * 2); const v = cam.position.clone().sub(orbit.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a), o = orbit.target.clone().sub(eixo()).setZ(0); cam.position.copy(orbit.target).add(v); const o2 = o.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, a).sub(o); cam.position.add(o2); orbit.target.add(o2); applySpin(); need = true; }
/** Raio do conjunto visto de cima, medido nos vértices. */
function topRad(c, hf) { let m = 0; const v = new THREE.Vector3(); for (const o of objs.values()) { if (!o.visible || o.userData.img) continue; o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); m = Math.max(m, (v.x - c.x) ** 2 + (v.y - c.y) ** 2); } } return Math.sqrt(m) || Math.max(...hf); }
let lastErr = 0, cena = null, cn = null, touchd = false; // cn = números do cenário ligado
export function tick() {
  if (paused) return;
  if (spin && cn) { const n = performance.now(); if (spinT && !held && !gizmo.dragging) turn(spin * Math.PI / 180 * Math.min(.1, (n - spinT) / 1000)); spinT = n; }
  orbit.update(); if (!need) return; need = false;
  const d = cam.position.distanceTo(orbit.target); cam.near = Math.max(.02, d / 400); cam.far = d * 12 + 3000; cam.updateProjectionMatrix(); fitGrid(d);
  if (cn && touchd) { touchd = false; cena.contact(world, cn.sh); }
  try { R.render(scene, cam); halo(cam); } catch (e) { if (Date.now() - lastErr > 5000) { lastErr = Date.now(); console.error(e); } }
}
export function resize() { const p = cv.parentElement; W = p.clientWidth || 1; H = p.clientHeight || 1; R.setSize(W, H, false); view(); }
export function pad(b, l = 0, r = 0, t = 0) { padB = b; padL = l; padR = r; padT = t; view(); }
function view() { cam.aspect = W / H; cam.setViewOffset(W, H, (padR - padL) / 2, (padB - padT) / 2, W, H); cam.updateProjectionMatrix(); redraw(); }
let bg = 'claro', gStep = 0;
export const BG = { claro: '#eceaf0', escuro: '#1c1922', branco: '#ffffff', roxo: '#4a1f6c' };
export function setBg(b) { bg = BG[b] ? b : 'claro'; scene.background = new THREE.Color(BG[bg]); document.body.style.background = cv.parentElement.style.background = BG[bg]; gStep = 0; shade(); redraw(); }
export const isDark = () => cn ? cn.dark : bg === 'escuro' || bg === 'roxo';
const giroCam = () => { const v = cam.position.clone().sub(orbit.target); return Math.atan2(v.x, -v.y); };
/** O cenário atual tem foto no fundo? */
export const temFoto = () => !!cn?.foto;
export const temFolha = () => !!cn && cena.folha, folha = c => { cena.desenhoFolha(c); redraw(); }, infoFolha = () => cn ? cena.info : null, maxTex = () => Math.min(4096, R.capabilities.maxTextureSize);
/** Liga, ajusta ou desliga (null) o cenário de apresentação. */
export function setCena(c) {
  const was = cn; cn = cena.set(c); if (cn?.foto && !was?.foto) ang = giroCam(); // BoltMaker: o fundo em foto nasce de frente para a câmera
  orbit.maxPolarAngle = cn ? 1.53 : Math.PI;
  if (cn) { scene.environment = cn.env; scene.environmentIntensity = cn.ei; scene.background = cn.bg || cn.env; scene.backgroundBlurriness = cn.blur; scene.backgroundIntensity = cn.ei; scene.environmentRotation.set(0, 0, cn.rot); scene.backgroundRotation.set(0, 0, cn.rot); key.color.copy(cn.key); key.intensity = cn.ki; key.shadow.radius = cn.soft; floor.visible = !cena.bench || cn.base; floor.material.opacity = cn.base || cn.foto ? .28 : cn.sh; applySpin(); const p = '#' + (cn.bg || new THREE.Color(cn.dark ? '#121118' : '#8f8a86')).getHexString(); document.body.style.background = cv.parentElement.style.background = p; }
  else if (was) { spin = ang = 0; scene.environment = envT; scene.backgroundBlurriness = 0; scene.backgroundIntensity = 1; scene.environmentRotation.set(0, 0, 0); scene.backgroundRotation.set(0, 0, 0); key.color.set('#fff'); key.shadow.radius = 5; floor.visible = true; setBg(bg); setAmb(amb * 100); }
  if (grid) grid.visible = gridOn && !cn; if (cn || was) { lights(); emit(); } redraw();
}
let amb = 1; const shade = () => { floor.material.opacity = (bg === 'escuro' ? .5 : .22) * Math.min(1, amb * 1.2); };
/** Luz do estúdio de 0 a 100: baixar deixa as peças acesas aparecerem. */
export function setAmb(v = 100) { amb = v / 100; scene.environmentIntensity = .85 * Math.max(.015, amb); key.intensity = 1.1 * amb; shade(); if (objs.size) emit(); redraw(); }
/** Tamanho, em mm, de cada quadrado da grade. */
export const passoGrade = () => gStep;
export let gridOn = true; export function setGrid(v) { gridOn = v; if (grid) grid.visible = v && !cn; redraw(); }
function fitGrid(d) { const s = d < 60 ? 1 : 10 ** Math.max(1, Math.ceil(Math.log10(d / 900)) + 1); if (s === gStep) return; gStep = s; if (grid) { scene.remove(grid); grid.geometry.dispose(); grid.material.dispose(); } const dk = isDark(); grid = new THREE.GridHelper(s * 40, 40, dk ? '#8a7f98' : '#a79fb3', dk ? '#4b4456' : '#d3cedb'); grid.rotation.x = Math.PI / 2; grid.position.z = -.02; grid.material.transparent = true; grid.material.opacity = dk ? .35 : .7; grid.raycast = () => {}; grid.visible = gridOn && !cn; scene.add(grid); }

/* ---------- peças ---------- */
const geoOf = ms => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(ms.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(ms.nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(ms.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(ms.col, 3)); return g; };
const leaves = (n, o = {}) => { if (n.t === 'grupo') n.kids.forEach(k => leaves(k, o)); else o[n.id] = n; return o; };
const telas = n => Object.values(leaves(n)).some(l => l.mat?.m === 'tela');
const matKey = (n, sz, dm, box) => JSON.stringify([telas(n) ? box : 0, matK(n, sz, dm)]);
const matK = (n, sz, dm) => JSON.stringify([grain(dm).join(''), Object.values(leaves(n)).map(l => [l.id, l.mat]), Math.round(sz * 10)]);
const free = m => { m.userData.glow?.dispose(); m.dispose(); };
const drop = o => { if (o.userData.img) { o.material.dispose(); o.geometry.dispose(); } else { o.geometry.dispose(); o.material.forEach(m => m.dispose()); } world.remove(o); };
const texCache = new Map();
function photo(n, imgs, o) {
  if (!o || !o.userData.img) { if (o) drop(o); o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, side: 2, depthWrite: false, toneMapped: false })); o.userData = { id: n.id, img: 1 }; o.matrixAutoUpdate = false; world.add(o); objs.set(n.id, o); }
  if (!texCache.has(n.p.img) && imgs.get(n.p.img)) { const t = new THREE.TextureLoader().load(imgs.get(n.p.img), redraw); t.colorSpace = THREE.SRGBColorSpace; texCache.set(n.p.img, t); }
  o.material.map = texCache.get(n.p.img) || null; o.material.needsUpdate = true; o.material.opacity = n.p.op / 100; o.matrix.copy(nodeMat(n)).multiply(new THREE.Matrix4().makeScale(n.p.larg, 1, n.p.alt)); o.visible = !n.hid; return o;
}
function image(id, imgs) { if (!texCache.has(id) && imgs.get(id)) { const t = new THREE.TextureLoader().load(imgs.get(id), () => { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; const s = document.createElement('canvas'); s.width = s.height = 32; const y = s.getContext('2d'); y.drawImage(t.image, 0, 0, 32, 32); x.drawImage(s, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; t.userData.avg = new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); objs.forEach(o => { if (!o.userData.img && o.material.some(m => m.userData.mt?.img === id)) o.userData.mk = null; }); again?.(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(id, t); } return texCache.get(id) || null; }
let again = null, tooMany = null; export const onImage = f => { again = f; }; export const onLights = f => { tooMany = f; };
/** Junta as peças acesas e acende as luzes de verdade. */
function emit() {
  const L = []; for (const o of objs.values()) if (o.visible && !o.userData.img && o.userData.ms) for (const m of o.material) if (m.userData.glow && m.userData.mt) { const mt = m.userData.mt; L.push({ matrix: o.matrixWorld, ms: o.userData.ms, id: m.userData.id, mat: mt, front: m.userData.front, color: (mt.img && texCache.get(mt.img)?.userData.avg || new THREE.Color(mt.c)).clone() }); }
  const r = setLights(scene, L, floor, cn ? Math.min(1, cn.ei) : amb, cn && cena.bench); tooMany?.(r.max);
}
/** Desenha o documento; só refaz o que mudou. Devolve os avisos por peça. */
export function sync(nodes, imgs, q = 1) {
  const warn = {}, alive = new Set();
  for (const n of nodes) {
    alive.add(n.id); let o = objs.get(n.id);
    if (n.t === 'foto') { photo(n, imgs, o); continue; }
    let ev; try { ev = evalNode(n, q); } catch (e) { console.error(e); warn[n.id] = ['Não consegui montar esta forma com estas medidas. A última versão válida continua na tela.']; if (o) { o.matrix.copy(nodeMat(n)); } continue; }
    warn[n.id] = ev.warn; const m0 = toMesh(ev), ms = corte && !ev.m.isEmpty() ? cortado(n, ev) : m0, sz = m0.thick, dm = m0.box ? m0.box.max.map((v, i) => Math.round((v - m0.box.min[i]) * 10) / 10) : [3, 2, 1], mk = matKey(n, sz, dm, m0.box);
    if (!o) { o = new THREE.Mesh(new THREE.BufferGeometry(), []); o.userData = { id: n.id }; o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; world.add(o); objs.set(n.id, o); }
    if (o.userData.ms !== ms || o.userData.mk !== mk) {
      const L = leaves(n), ids = [...new Set(ms.groups.map(g => g.o))];
      if (o.userData.mk !== mk || o.userData.ids !== ids.join()) { const was = o.material; setTimeout(() => was.forEach(free), 400); o.material = ids.map(i => { if (corte && !L[i]) { const m = new THREE.MeshStandardMaterial({ color: '#b77fe0', roughness: .75, metalness: 0 }); m.userData.mt = { m: 'corte' }; return m; } const mt = (L[i] || Object.values(L)[0]).mat, m = build(mt, sz, dm, mt.m === 'tela' ? { box: ms.box || { min: [0, 0, 0], max: [1, 1, 1] }, tex: mt.img ? image(mt.img, imgs) : null } : {}); m.userData.mt = mt; m.userData.id = i; return m; }); o.userData.ids = ids.join(); }
      if (o.userData.ms !== ms) { o.geometry.dispose(); o.geometry = geoOf(ms); ms.groups.forEach(g => o.geometry.addGroup(g.s, g.n, ids.indexOf(g.o))); }
      o.userData.ms = ms; o.userData.mk = mk; o.castShadow = !o.material.every(m => m.transmission || m.userData.glow);
    }
    const fina = !!ev.sheet && ev.m.isEmpty(); o.material.forEach(m => { m.polygonOffset = fina; m.polygonOffsetFactor = fina ? -2 : 0; m.polygonOffsetUnits = fina ? -8 : 0; }); // desenho sem volume sobre outra peça não pisca
    o.matrix.copy(nodeMat(n)); o.visible = !n.hid; o.matrixWorldNeedsUpdate = true;
  }
  for (const [id, o] of objs) if (!alive.has(id)) { drop(o); objs.delete(id); }
  if (peds) peds.hide.forEach(id => { const o = objs.get(id); if (o) o.visible = false; });
  world.updateMatrixWorld(true); lights(); emit(); redraw(); return warn;
}
export function bounds(ids) { const b = new THREE.Box3(); for (const [id, o] of objs) if ((!ids || ids.includes(id)) && (ids || ((o.visible || peds?.hide.includes(id)) && !o.userData.img)) && o.geometry.attributes.position?.count) b.union(new THREE.Box3().setFromObject(o, true)); return b; }
let ultB = null;
/** Raio do conjunto sem o giro da peça: girar não mexe no tamanho da mesa. */
let raioF = 0; export const setRaio = r => { raioF = r; };
function lights() { const b = ultB = bounds(), c = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3()), r = b.isEmpty() ? 50 : Math.max(cn ? 1 : 10, cn && raioF || b.getSize(new THREE.Vector3()).length() / 2); if (cn && raioF) c.x = c.y = 0; key.target.position.copy(c); key.position.copy(c).add(cn ? cn.dir.clone().multiplyScalar(r * 4) : new THREE.Vector3(-.55, -.7, 1.6).multiplyScalar(r * 2.2)); const q = cn ? r * Math.min(3.4, 1.5 + .45 / Math.tan(Math.asin(Math.max(.12, cn.dir.z)))) : r * 1.5, z0 = 0; if (cn) { const O = new THREE.Vector3(), hf = b.isEmpty() ? [r * .6, r * .6] : [Math.max(-b.min.x, b.max.x), Math.max(-b.min.y, b.max.y)]; bs = cena.place(c, z0, r, hf, cena.base && doc_circ() ? topRad(O, hf) : 0, ang); if (cn.foto) cena.fundo?.userData.gira(ang); touchd = true; if (bs) { bs.c = O; bs.z = z0; } } else bs = null; const Q = bs ? Math.max(q, Math.min(q * 6, bs.h * 1.15 + Math.hypot(c.x, c.y))) : q; keyC.copy(c); keyD = r * 4; if (ang) applySpin(); const s = key.shadow.camera; s.left = s.bottom = -Q; s.right = s.top = Q; s.near = r * .1; s.far = r * 8 + (bs ? bs.h * 2 : 0); s.updateProjectionMatrix(); key.shadow.normalBias = r * .004; floor.scale.setScalar(Math.max(r, bs ? bs.h * .3 : 0) * 30); floor.position.set(c.x, c.y, z0 - .03 - (bs ? bs.t : 0)); }
const withBase = b => b.clone().union(new THREE.Box3(new THREE.Vector3(bs.c.x - bs.box[0], bs.c.y - bs.box[1], bs.z - bs.t), new THREE.Vector3(bs.c.x + bs.box[0], bs.c.y + bs.box[1], bs.z)));
const VR = { frente: [0, 0], direita: [2, Math.PI / 2], tras: [2, Math.PI], esquerda: [2, -Math.PI / 2], topo: [0, -Math.PI / 2] };
export const matRef = v => v === 'topo' ? new THREE.Matrix4().makeRotationX(-Math.PI / 2) : new THREE.Matrix4().makeRotationZ(VR[v]?.[1] || 0);
/** Onde fica o meio da imagem na cena. */
export function posRef(r, b = bounds()) { const e = b.isEmpty() ? new THREE.Box3(new THREE.Vector3(-20, -20, 0), new THREE.Vector3(20, 20, 20)) : b, g = r.ps === 'tras' ? Math.max(2, e.getSize(new THREE.Vector3()).length() * .06) : 0, z = r.z + r.h / 2; if (r.v === 'topo') return new THREE.Vector3(r.x, r.z, r.ps === 'tras' ? .2 : (e.min.z + e.max.z) / 2); const f = { frente: [0, e.max.y + g], tras: [0, e.min.y - g], direita: [1, e.min.x - g], esquerda: [1, e.max.x + g] }[r.v], q = r.ps === 'tras' ? f[1] : 0; return f[0] ? new THREE.Vector3(q, r.v === 'direita' ? r.x : -r.x, z) : new THREE.Vector3(r.v === 'tras' ? -r.x : r.x, q, z); }
/** Mostra as referências ligadas. tex(r) devolve [chave, canvas ou endereço]. */
export function setRefs(L, tex) {
  const vivas = new Set(), b = L.length ? bounds() : null;
  for (const r of L) { if (!r.on || r.v === 'ficha') continue; const t = tex(r); if (!t) continue; vivas.add(r.id); let o = refG.children.find(c => c.userData.id === r.id); if (!o) { o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })); o.userData = { id: r.id }; o.raycast = () => {}; o.matrixAutoUpdate = false; refG.add(o); }
    if (!refT.has(t[0])) { const x = typeof t[1] === 'string' ? new THREE.TextureLoader().load(t[1], redraw) : new THREE.CanvasTexture(t[1]); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; refT.set(t[0], x); } if (o.userData.k !== t[0]) { o.userData.k = t[0]; o.material.map = refT.get(t[0]); o.material.needsUpdate = true; }
    const m = o.material, c = r.ps === 'cima'; if (m.depthTest === c) { m.depthTest = !c; m.needsUpdate = true; } o.renderOrder = c ? 8 : 0; m.opacity = r.op / 100; o.matrix.copy(matRef(r.v)).setPosition(posRef(r, b)).multiply(new THREE.Matrix4().makeScale(r.w, 1, r.h)); o.matrixWorldNeedsUpdate = true; }
  for (const o of [...refG.children]) if (!vivas.has(o.userData.id)) { refG.remove(o); o.geometry.dispose(); o.material.dispose(); }
  const k = new Set(refG.children.map(o => o.userData.k)); for (const [i, t] of refT) if (!k.has(i)) { t.dispose(); refT.delete(i); } redraw();
}
export const verRefs = v => { if (v !== undefined) { refG.visible = v; redraw(); } return refG.visible; };
export const refsNaCena = () => refG.children.map(o => { o.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(o, true); return { id: o.userData.id, k: o.userData.k, min: b.min.toArray(), max: b.max.toArray(), vis: refG.visible, n: new THREE.Vector3(0, -1, 0).transformDirection(o.matrixWorld).toArray() }; });
function caixaRefs(id) { const b = new THREE.Box3(); if (refG.visible) refG.children.forEach(o => { if (!id || o.userData.id === id) { o.updateWorldMatrix(true, false); b.union(new THREE.Box3().setFromObject(o, true)); } }); return b; }
/** Olha a referência de frente, com a peça junto. */
export function goRef(r) { const [, az, el] = VIEWS[r.v], a = az * Math.PI / 180, e = el * Math.PI / 180, b = bounds().union(caixaRefs(r.id)); ang = 0; if (!b.isEmpty()) enquadra(b, [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]); if (cn) { ang = a; applySpin(); lights(); } redraw(); }
let vazioK = 1; export const setVazio = k => { vazioK = k; }; // tamanho da mesa vazia
export function frame(ids, dir, tudo) {
  let b = bounds(ids); if (b.isEmpty() && !ids) b = caixaRefs(); if (b.isEmpty()) b = new THREE.Box3(new THREE.Vector3(-30, -30, 0).multiplyScalar(vazioK), new THREE.Vector3(30, 30, 30).multiplyScalar(vazioK));
  if (!ids && bs && !bs.gr) b = withBase(b); if (tudo && cena.dim) b.union(new THREE.Box3(new THREE.Vector3(-cena.dim[0] / 2, -cena.dim[1] / 2, 0), new THREE.Vector3(cena.dim[0] / 2, cena.dim[1] / 2, 0)));
  if (!ids && !bs && cn && cena.folha) { const r = b.getSize(new THREE.Vector3()).length() / 2; b.expandByScalar(r * .22); } enquadra(b, dir);
}
/** BoltMaker: chega perto de uma ponta do conjunto. lado: 'esq' (menor x), 'alto' ou 'baixo'; az e el como em olha. */
export function perto(lado, az, el) { const b = bounds(), s = b.getSize(new THREE.Vector3()), a = az * Math.PI / 180, e = el * Math.PI / 180; if (b.isEmpty()) return; ang = 0; if (lado === 'esq') b.max.x = Math.min(b.max.x, b.min.x + s.z * .3); else if (lado === 'alto') b.min.z = Math.max(b.min.z, b.max.z - s.x * .3); else b.max.z = Math.min(b.max.z, b.min.z + s.x * .3); enquadra(b, [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]); }
function enquadra(b, dir) {
  const c = b.getCenter(new THREE.Vector3()), r = Math.max(2, b.getSize(new THREE.Vector3()).length() / 2), fw = Math.max(.25, (W - padL - padR) / W), fh = Math.max(.25, (H - padB - padT) / H - (padT ? .02 : .1)), t = Math.tan(cam.fov / 2 * Math.PI / 180), d = r / Math.min(t * fh, t * cam.aspect * fw) * 1.02;
  const v = dir ? new THREE.Vector3(...dir).normalize() : cam.position.clone().sub(orbit.target).normalize(); orbit.target.copy(c); cam.position.copy(c).addScaledVector(v, d); orbit.update(); redraw();
}
/* ---------- seleção ---------- */
export function mark({ node, chain, isChild, hole, tool, pivo }) {
  selBox.visible = ghost.visible = holeMark.visible = false; gizmo.detach(); gizmo.getHelper().visible = false;
  if (node) {
    const parent = new THREE.Matrix4(); chain.slice(0, -1).forEach(n => parent.multiply(nodeMat(n)));
    const wm = parent.clone().multiply(nodeMat(node)); let box = null;
    if (node.t === 'foto') box = { min: [-node.p.larg / 2, 0, -node.p.alt / 2], max: [node.p.larg / 2, 0, node.p.alt / 2] };
    else try { const ms = toMesh(evalNode(node, 1)); box = ms.box; if (isChild && box) { ghost.geometry.dispose(); ghost.geometry = geoOf(ms); ghost.matrix.copy(wm); ghost.matrixWorldNeedsUpdate = true; ghost.visible = true; } } catch (e) { /* forma inválida: fica sem moldura */ }
    if (box) {
      const s = box.max.map((v, i) => v - box.min[i]), m = Math.max(...s), g = m * .02 + .2, a = box.min.map(v => v - g), b = box.max.map(v => v + g), P = [];
      for (let i = 0; i < 8; i++) { const c = [0, 1, 2].map(k => i >> k & 1 ? b[k] : a[k]); for (let k = 0; k < 3; k++) { const e = c.slice(), l = Math.min((b[k] - a[k]) * .28, m * .2); e[k] += i >> k & 1 ? -l : l; P.push(...c, ...e); } }
      selBox.geometry.dispose(); selBox.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); selBox.matrixAutoUpdate = false; selBox.matrix.copy(wm); selBox.matrixWorldNeedsUpdate = true; selBox.visible = true; selBox.material.color.set(isDark() ? '#d9b8f5' : '#642a90');
    }
    if (hole) { holeMark.visible = true; holeMark.matrixAutoUpdate = false; holeMark.matrix.copy(wm).multiply(new THREE.Matrix4().makeBasis(hole.U, hole.V, hole.N).setPosition(new THREE.Vector3(...hole.p).addScaledVector(hole.N, .05))).scale(new THREE.Vector3(hole.r, hole.r, 1)); holeMark.matrixWorldNeedsUpdate = true; }
    if (tool) { proxyRoot.matrix.copy(parent); proxyRoot.matrixWorldNeedsUpdate = true; proxy.position.set(...(pivo || node.pos)); proxy.rotation.set(...node.rot.map(v => v * Math.PI / 180), 'ZYX'); proxyRoot.updateMatrixWorld(true); gizmo.attach(proxy); gizmo.setMode(tool === 'girar' ? 'rotate' : 'translate'); gizmo.setSpace('world'); gizmo.getHelper().visible = true; }
  }
  redraw();
}
export const proxyPose = () => ({ pos: proxy.position.toArray(), rot: [proxy.rotation.x, proxy.rotation.y, proxy.rotation.z].map(v => v * 180 / Math.PI), esc: proxy.scale.toArray() });
/* ---------- apoio ao modo de desenho ---------- */
export function rayAt(x, y) { const b = cv.getBoundingClientRect(); cam.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); return { o: ray.ray.origin.clone(), d: ray.ray.direction.clone() }; }
export function toScreen(p) { const b = cv.getBoundingClientRect(), v = p.clone().project(cam); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height, v.z]; }
let over = null;
/** Linhas e destaques do desenho. parts: [{ seg: [xyz...], c, w, top }] ou [{ tri: [xyz...], c, op }] */
export function overlay(matrix, parts) {
  if (over) { over.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); scene.remove(over); over = null; } if (!parts) return redraw();
  over = new THREE.Group(); over.matrixAutoUpdate = false; over.matrix.copy(matrix); over.matrixWorldNeedsUpdate = true;
  for (const p of parts) { let o; if (p.seg) { if (!p.seg.length) continue; const g = new LineSegmentsGeometry(); g.setPositions(p.seg); o = new LineSegments2(g, new LineMaterial({ color: p.c, linewidth: p.w || 2, depthTest: !p.top, transparent: !!p.top, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.material.resolution.set(W, H); }
    else { if (!p.tri.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.tri, 3)); o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: p.c, transparent: true, opacity: p.op, side: 2, depthTest: !p.top, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); }
    o.renderOrder = p.top ? 12 : 5; o.frustumCulled = false; over.add(o); }
  scene.add(over); redraw();
}
/** Medidas da bancada na tela: [largura, profundidade, espessura] ou null. */
export const bancada = () => cn && cena.dim || null;
export const setProxy = p => { proxy.position.set(...p); proxy.updateMatrixWorld(true); };
/** Quantos milímetros valem px pontos da tela na distância de agora. */
export const mm = px => px / H * 2 * Math.tan(cam.fov / 2 * Math.PI / 180) * cam.position.distanceTo(orbit.target);
let marcos = null;
/** Cruz do centro da bancada com régua, e a distância da peça até ela. g = [[x0,y0,x1,y1,cor]] */
export function marco(g, caixa) {
  if (marcos) { marcos.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); scene.remove(marcos); marcos = null; } if (!g) return redraw();
  marcos = new THREE.Group(); const b = ultB || bounds(), d = bancada(), al = b.isEmpty() ? 50 : Math.max(20, ...[b.min.x, b.max.x, b.min.y, b.max.y].map(Math.abs)) * 1.25, L = d ? [d[0] / 2, d[1] / 2] : [al, al], m = Math.max(...L), ps = [1, 5, 10, 50, 100, 500, 1000, 5000, 1e4, 5e4].find(p => m / p <= 26) || 1e5, z = Math.max(.02, m * .0004), P = [[], []];
  for (let i = 0; i < 2; i++) { const p = (a, s) => i ? [s, a, z] : [a, s, z]; P[i].push(...p(-L[i], 0), ...p(L[i], 0)); for (let k = 1; k * ps <= L[i]; k++) { const t = ps * (k % 5 ? .16 : .34); for (const s of [-1, 1]) P[i].push(...p(s * k * ps, -t), ...p(s * k * ps, t)); } }
  const put = (seg, c, w) => { const G = new LineSegmentsGeometry(); G.setPositions(seg); const o = new LineSegments2(G, new LineMaterial({ color: c, linewidth: w, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.material.resolution.set(W, H); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = 4; marcos.add(o); };
  put(P[0], '#ff2a2a', 1.8); put(P[1], '#1fae1f', 1.8); g.forEach(([a, b2, c, e, k]) => { if (Math.hypot(a - c, b2 - e) > 1e-3) put([a, b2, z * 1.5, c, e, z * 1.5], k, 5); }); if (caixa && !caixa.isEmpty()) { const a = caixa.min.toArray(), b3 = caixa.max.toArray(), s = []; for (let i = 0; i < 8; i++) { const q = [0, 1, 2].map(k => i >> k & 1 ? b3[k] : a[k]); for (let k = 0; k < 3; k++) if (!(i >> k & 1)) { const e = q.slice(); e[k] = b3[k]; s.push(...q, ...e); } } put(s, '#ff9901', 4); }
  scene.add(marcos); redraw();
}
export function handle(matrix, p, modo = 'translate', eixos = null) { gizmo.showX = gizmo.showY = gizmo.showZ = true; proxy.scale.set(1, 1, 1); if (!p) { gizmo.detach(); gizmo.getHelper().visible = false; return redraw(); } proxyRoot.matrix.copy(matrix); proxyRoot.matrixWorldNeedsUpdate = true; proxy.position.set(...p); proxy.rotation.set(0, 0, 0, 'ZYX'); if (eixos) { proxyRoot.matrix.multiply(new THREE.Matrix4().makeBasis(...eixos.map(e => new THREE.Vector3(...e)))); proxy.position.applyMatrix4(new THREE.Matrix4().makeBasis(...eixos.map(e => new THREE.Vector3(...e))).invert()); } proxyRoot.updateMatrixWorld(true); gizmo.attach(proxy); gizmo.setMode(modo); gizmo.setSpace(modo === 'translate' ? 'world' : 'local'); if (modo === 'scale') gizmo.showZ = !!eixos?.livre; gizmo.getHelper().visible = true; redraw(); }
const ray = new THREE.Raycaster();
let corte = null;
/** Corta tudo por um plano, só na tela. c = { ax: 0..2, v: posição em mm, inv } ou null. */
export function setCorte(c) { corte = c; }
function cortado(n, ev) { const M = nodeMat(n), s = corte.inv ? -1 : 1, N = new THREE.Vector3().setComponent(corte.ax, s), t = new THREE.Vector3().setFromMatrixPosition(M), d = corte.v * s - N.dot(t); N.transformDirection(M.clone().invert()); return cortada(ev, N.toArray(), d); }
let peds = null;
/** Prévia da fusão: lilás fica, rosa sai. parts = [{ ms, fica }], hide = peças de verdade escondidas enquanto isso. */
export function pedacos(m, parts, hide) {
  if (peds) { peds.g.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); scene.remove(peds.g); peds.vis.forEach(([id, v]) => { const o = objs.get(id); if (o) o.visible = v; }); peds = null; }
  if (!parts) return redraw(); const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(m); parts.forEach((p, i) => { const o = new THREE.Mesh(geoOf(p.ms), new THREE.MeshPhysicalMaterial({ color: '#8a4fc0', roughness: .5, transparent: true })); o.userData.i = i; g.add(o); }); scene.add(g); g.updateMatrixWorld(true);
  peds = { g, hide, vis: hide.map(id => [id, objs.get(id)?.visible]) }; hide.forEach(id => { const o = objs.get(id); if (o) o.visible = false; }); pinta(parts.map(p => p.fica));
}
export function pinta(f) { peds?.g.children.forEach((o, i) => { const k = f[i], m = o.material; m.color.set(k ? '#8a4fc0' : '#ec357d'); m.opacity = k ? .82 : .5; m.depthWrite = k; m.depthTest = k; m.emissive.set(k ? '#000' : '#7a1040'); o.renderOrder = k ? 6 : 8; m.needsUpdate = true; }); redraw(); }
/** Pedaço tocado. Os que saem aparecem por cima, então têm preferência. */
export function qualPed(x, y) { if (!peds) return -1; const b = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); const h = ray.intersectObjects(peds.g.children, false); return (h.find(q => !q.object.material.depthTest) || h[0])?.object.userData.i ?? -1; }
/** Primeiro ponto da peça que o raio encontra, em mm do mundo. */
export function raio(id, o, d) { const m = objs.get(id); if (!m) return null; ray.set(o, d); const h = ray.intersectObject(m, false)[0]; return h ? h.point.clone() : null; }
/** Para na hora o embalo da câmera. */
export function freia() { const d = orbit.enableDamping, p = cam.position.clone(), t = orbit.target.clone(); orbit.enableDamping = false; orbit.update(); cam.position.copy(p); orbit.target.copy(t); orbit.update(); orbit.enableDamping = d; }
export function pick(x, y, photos = true) {
  const b = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam);
  const h = ray.intersectObjects(world.children.filter(o => o.visible && (photos || !o.userData.img)), false), s = h.find(i => !i.object.userData.img) || h[0]; if (!s) return null;
  const inv = s.object.matrixWorld.clone().invert(); return { id: s.object.userData.id, p: s.point.clone().applyMatrix4(inv).toArray(), n: s.face.normal.toArray(), w: s.point.toArray(), wn: s.face.normal.clone().transformDirection(s.object.matrixWorld).toArray() };
}
/** Tira a foto do produto sem grade nem marcas. */
const FOV = 32; let topo = 0;
/** Moldura da foto na tela: o maior retângulo com esta proporção no espaço livre, centrado no olhar da câmera. */
export function quadro(r, t) { if (t !== undefined) topo = t; const fw = Math.max(40, W - padL - padR - 24), fh = Math.max(40, H - padB - 2 * topo), w = Math.min(fw, fh * r), h = w / r; return { w, h, x: padL + (W - padL - padR - w) / 2, y: (H - padB - h) / 2 }; }
/** Guarda o olhar atual e devolve a função que o traz de volta. */
export function guarda() { const p = cam.position.clone(), t = orbit.target.clone(), a = ang; return () => { cam.position.copy(p); orbit.target.copy(t); ang = a; applySpin(); lights(); orbit.update(); redraw(); }; }
export const onTouch = f => orbit.addEventListener('start', f);
/** Aponta a câmera para a imagem final: tudo centralizado e com a mesma margem, em qualquer produto. */
function aim(w, h, transparent, exact, giro) {
  if (exact) { const q = quadro(w / h); cam.updateMatrixWorld(); cam.clearViewOffset(); cam.aspect = w / h; cam.fov = 2 * Math.atan(Math.tan(FOV / 2 * Math.PI / 180) * q.h / H) * 180 / Math.PI; cam.updateProjectionMatrix(); return; }
  cam.clearViewOffset(); cam.aspect = w / h;
  // reenquadra: a área livre da tela vira a imagem inteira
  let b = bounds(); if (!b.isEmpty()) { if (bs && !bs.gr) b = withBase(b);
    const V = c => new THREE.Vector3(...c), t = Math.tan(cam.fov / 2 * Math.PI / 180), c = b.getCenter(V([])), v = cam.position.clone().sub(orbit.target).normalize(), P = [];
    let d = b.getSize(V([])).length() / 2 / (t * Math.min(1, w / h)) * 1.1 + (Math.abs(v.z) > .98 ? b.getSize(V([])).z / 2 : 0);
    if (giro) { P.push(...giro); c.x = eixo().x; c.y = eixo().y; } else world.children.filter(o => o.visible).forEach(o => { const q = new THREE.Box3().setFromObject(o, true); for (let i = 0; i < 8; i++) P.push(V([i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z])); });
    if (bs && !bs.gr && !giro) for (let i = 0; i < 48; i++) { const a = i / 24 * Math.PI, sq = doc_circ() ? 1 : 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); for (const z of [bs.z, bs.z - bs.t]) P.push(V([bs.c.x + Math.cos(a) * sq * bs.box[0], bs.c.y + Math.sin(a) * sq * bs.box[1], z])); }
    for (let k = 0; k < 14; k++) { cam.position.copy(c).addScaledVector(v, d); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const N = P.map(p => p.clone().project(cam)), X = N.map(p => p.x), Y = N.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); c.addScaledVector(V([]).setFromMatrixColumn(cam.matrixWorld, 0), (x0 + x1) / 2 * d * t * cam.aspect).addScaledVector(V([]).setFromMatrixColumn(cam.matrixWorld, 1), (y0 + y1) / 2 * d * t); const hd = Math.abs(v.z) > .98 ? b.getSize(V([])).z / 2 : 0; d = hd + (d - hd) * Math.max(x1 - x0, y1 - y0) / 2 / (cn && !transparent ? bs ? .74 : cena.folha ? .52 : .66 : .84); } // de cima, a conta parte da face mais alta: em peça comprida a câmera não pode entrar nela
    if (!bs && !giro && !transparent && cena.folha) c.addScaledVector(V([]).setFromMatrixColumn(cam.matrixWorld, 1), -d * t * .2); // com a folha, a peça sobe um pouco e o desenho aparece na frente dela
    if (giro) orbit.target.copy(c); cam.position.copy(c).addScaledVector(v, d); cam.lookAt(c); cam.near = Math.max(.02, d / 400); cam.far = d * 12 + 3000;
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/** Tudo por onde o conjunto passa ao dar uma volta: anéis com o maior raio em cada altura. */
function aneis() {
  const b = bounds(), N = 24, z0 = b.min.z, dz = Math.max(1e-6, b.max.z - z0) / N, rr = new Float32Array(N), v = new THREE.Vector3(), P = [];
  for (const o of world.children) { if (!o.visible || o.userData.img) continue; o.updateWorldMatrix(true, false); const p = o.geometry.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const k = Math.min(N - 1, Math.max(0, (v.z - z0) / dz | 0)); rr[k] = Math.max(rr[k], Math.hypot(v.x - eixo().x, v.y - eixo().y)); } }
  const anel = (r, z) => { for (let a = 0; a < 32; a++) P.push(new THREE.Vector3(eixo().x + Math.cos(a / 16 * Math.PI) * r, eixo().y + Math.sin(a / 16 * Math.PI) * r, z)); }; rr.forEach((r, k) => { if (r) { anel(r, z0 + k * dz); anel(r, z0 + (k + 1) * dz); } }); if (bs && !bs.gr) { const r = doc_circ() ? bs.box[0] : bs.h; anel(r, bs.z); anel(r, bs.z - bs.t); } return P;
}
/** Filma uma volta: quadro(f) desenha a fração f da volta num canvas; fim() devolve a tela ao normal. */
export function filme(w, h, exact) {
  paused = true; const volta = guarda(), hid = [refG, selBox, ghost, holeMark, gizmo.getHelper(), grid, over, marcos, ...world.children.filter(o => o.userData.img)].filter(o => o?.visible); hid.forEach(o => { o.visible = false; });
  const pr = R.getPixelRatio(), ss = Math.min(1.5, 2880 / Math.max(w, h)), out = document.createElement('canvas'), x = out.getContext('2d', { alpha: false }); out.width = w; out.height = h; x.imageSmoothingQuality = 'high'; R.setPixelRatio(1); R.setSize(Math.round(w * ss), Math.round(h * ss), false); aim(w, h, false, exact, exact ? null : aneis()); if (cn && touchd) { touchd = false; cena.contact(world, cn.sh); }
  const p0 = cam.position.clone().sub(keyC), t0 = orbit.target.clone().sub(keyC), a0 = ang, Z = THREE.Object3D.DEFAULT_UP;
  return { canvas: out, quadro(f) { const a = f * Math.PI * 2; ang = a0 + a; orbit.target.copy(t0).applyAxisAngle(Z, a).add(keyC); cam.position.copy(p0).applyAxisAngle(Z, a).add(keyC); cam.lookAt(orbit.target); cam.updateMatrixWorld(); applySpin(); R.render(scene, cam); halo(cam); x.drawImage(R.domElement, 0, 0, w, h); return out; }, fim() { hid.forEach(o => { o.visible = true; }); cam.fov = FOV; R.setPixelRatio(pr); resize(); volta(); paused = false; need = true; tick(); } };
}
let paused = false; export const pause = v => { paused = v; if (!v) redraw(); };
/** Posições padrão. A luz acompanha, como se girasse o produto: a foto de frente e a de lado saem com a mesma iluminação. */
export const VIEWS = { iso: ['Isométrica', 45, 35.26], frente: ['Frente', 0, 0], direita: ['Lado direito', 90, 0], tras: ['Trás', 180, 0], esquerda: ['Lado esquerdo', -90, 0], topo: ['Topo', 0, 89.95] };
export function goView(k) { const [, az, el] = VIEWS[k], a = az * Math.PI / 180, e = el * Math.PI / 180; ang = 0; frame(null, [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]); if (cn) { ang = k === 'iso' ? 0 : a; applySpin(); lights(); } redraw(); }
/** BoltMaker: olha de um azimute e uma altura quaisquer, com a luz acompanhando. */
export function olha(az, el, luz = true) { const a = az * Math.PI / 180, e = Math.max(-89.95, Math.min(89.95, el)) * Math.PI / 180; ang = 0; frame(null, [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]); if (cn && luz) { ang = a; applySpin(); lights(); } redraw(); }
/** Tudo o que a foto realista precisa, já com a câmera da imagem final. */
export function photoScene(w, h, exact) {
  const im = world.children.filter(o => o.userData.img && o.visible); im.forEach(o => { o.visible = false; }); const pos = cam.position.clone(), tg = orbit.target.clone(); aim(w, h, false, exact); if (cena.slab) cena.slab.updateMatrixWorld(true);
  const b = bounds(), solid = !cn || !!cn.bg, c = cena.on, dir = key.position.clone().sub(key.target.position).normalize(), bgc = solid ? scene.background.clone() : new THREE.Color(0), o = { w, h, solid, bg: bgc.toArray(), blur: cn?.blur || 0, ei: scene.environmentIntensity, rot: scene.environmentRotation.z, room: cn ? room(c.l, c.t, cena.foto) : studio(), key: { dir, color: key.color.clone().multiplyScalar(key.intensity).toArray(), ang: (cn ? .5 + c.s * .13 : 7) * Math.PI / 180 }, floor: floor.visible ? floor.position.z : null, meshes: [...world.children.filter(m => m.visible && m.geometry.attributes.position?.count), ...(cena.slab ? [cena.slab] : []), ...(cena.cav ? [cena.cav] : []), ...cena.papeis], proj: cam.projectionMatrix.toArray(), fundo: cena.fundo ? cena.fundo.userData.congela(cam, scene.environmentRotation.z) : null, r: Math.max(1, b.getSize(new THREE.Vector3()).length() / 2), eye: cam.position.clone(), inv: cam.matrixWorld.clone().multiply(cam.projectionMatrixInverse), fov: cam.fov * Math.PI / 180, halo: null };
  if (lights_) { const s = Math.min(1, 1024 / Math.max(w, h)), hw = Math.round(w * s), hh = Math.round(h * s), pr = R.getPixelRatio(), k = document.createElement('canvas'); k.width = hw; k.height = hh; R.setPixelRatio(1); R.setSize(hw, hh, false); const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(); R.setClearColor(0, 1); R.clear(); halo(cam); k.getContext('2d').drawImage(R.domElement, 0, 0); R.setClearColor(cc, ca); R.setPixelRatio(pr); o.halo = k; }
  im.forEach(q => { q.visible = true; }); cam.position.copy(pos); orbit.target.copy(tg); cam.fov = FOV; resize(); orbit.update(); redraw(); return o;
}
/** cru = devolve o canvas em vez do PNG, na hora. */
export function snapshot(size, transparent, ratio, exact, cru) {
  if (cn && touchd) { touchd = false; cena.contact(world, cn.sh); } // BoltMaker: sem isto a sombra de contato era a da posição anterior
  const rv = refG.visible; refG.visible = false; if (over) over.visible = false; if (marcos) marcos.visible = false; const keep = [selBox.visible, ghost.visible, holeMark.visible, gizmo.getHelper().visible, grid?.visible, scene.background], asp = ratio || W / H, w = asp >= 1 ? size : Math.round(size * asp), h = asp >= 1 ? Math.round(size / asp) : size;
  selBox.visible = ghost.visible = holeMark.visible = gizmo.getHelper().visible = false; if (grid) grid.visible = false; const fv = floor.visible; if (transparent && cn && !bs) { cena.show(false); floor.visible = true; if (hasPool()) poolOn(true); }
  const im = world.children.filter(o => o.userData.img && o.visible); im.forEach(o => { o.visible = false; });
  const pr = R.getPixelRatio(), pos = cam.position.clone(); R.setPixelRatio(1); R.setSize(w, h, false); aim(w, h, transparent, exact);
  const grab = () => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); R.render(scene, cam); halo(cam); x.drawImage(R.domElement, 0, 0, w, h); return [k, x]; };
  let out;
  if (!transparent) out = grab()[0];
  else { // vidro e sombra saem certos comparando a cena sobre preto e sobre branco
    const pickD = lights_ ? Math.min : Math.max; scene.background = new THREE.Color('#000'); const [k, x] = grab(), A = x.getImageData(0, 0, w, h), a = A.data; scene.background = new THREE.Color('#fff'); const z = grab()[1].getImageData(0, 0, w, h).data;
    for (let i = 0; i < a.length; i += 4) { const al = 255 - Math.min(255, Math.max(0, pickD(z[i] - a[i], z[i + 1] - a[i + 1], z[i + 2] - a[i + 2]))); if (cru && al < 5) { a[i + 3] = 0; continue; } a[i + 3] = al; if (al) for (let j = 0; j < 3; j++) a[i + j] = a[i + j] * 255 / al; }
    x.putImageData(A, 0, 0); out = k;
  }
  const url = cru ? out : out.toDataURL('image/png');
  refG.visible = rv; if (over) over.visible = true; if (marcos) marcos.visible = true; [selBox.visible, ghost.visible, holeMark.visible] = keep; gizmo.getHelper().visible = keep[3]; if (grid) grid.visible = keep[4]; scene.background = keep[5]; im.forEach(o => { o.visible = true; }); if (transparent && cn && !bs) { cena.show(true); floor.visible = fv; if (cena.bench) poolOn(false); }
  cam.position.copy(pos); cam.fov = FOV; R.setPixelRatio(pr); resize(); orbit.update(); need = true; tick(); return url;
}
/** Bolinhas de amostra dos materiais, desenhadas com a mesma luz do app. */
export function swatches(list) {
  const S = 96, t = new THREE.WebGLRenderer({ antialias: true, alpha: true }); t.setSize(S, S); t.toneMapping = THREE.NeutralToneMapping; const pm = new THREE.PMREMGenerator(t), s = new THREE.Scene(); s.environment = pm.fromScene(studio(), .02).texture;
  const c = new THREE.PerspectiveCamera(24, 1, .1, 200); c.position.set(0, -60, 18); c.lookAt(0, 0, 0); const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: check() })); back.position.y = 14; const g = new THREE.SphereGeometry(11.5, 48, 32), out = {};
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 72, u.getY(i) * 36);
  const tmp = []; for (const mt of list) { const m = new THREE.Mesh(g, build(mt, 8)); s.add(m); if (m.material.transmission) s.add(back); t.render(s, c); out[mt.key || mt.m] = t.domElement.toDataURL(); s.remove(m, back); tmp.push(m.material); }
  tmp.forEach(m => m.dispose());
  t.dispose(); t.forceContextLoss(); return out;
}
function check() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 64; i++) { x.fillStyle = (i % 8 + (i >> 3)) % 2 ? '#cfc8d8' : '#fff'; x.fillRect(i % 8 * 16, (i >> 3) * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
