// Fundo em foto, desfocado como numa lente. A mesma foto vira dia, tarde ou noite conforme a luz do cenário.
// As fotos são os arquivos pub/amb-*.webp, todos com 1400 pontos de largura, sem mesa e sem peça. Para trocar uma, substitua o arquivo.
import * as THREE from 'three';
/** n nome; b superfície e l luz sugeridas; w largura da placa (1,3 = enche a imagem larga); k força da foto; dm desfoque mínimo; fp = já vem com a folha de projeto. */
export const AMB = {
  almox: { n: 'Almoxarifado', desc: 'Prateleiras com caixas', b: 'almox', l: 'janela', w: 1.3, k: 1, dm: 0 }, rustico: { n: 'Oficina rústica', desc: 'Galpão antigo, ferramentas na parede', b: 'verde', l: 'noite', w: 1.7, k: 3, dm: 4, d: 12, st: .62 },
  usinagem: { n: 'Usinagem', desc: 'Fábrica com centros de usinagem', b: 'inoxr', l: 'claro', w: 2.3, k: .62, dm: 8, d: 20 }, montadora: { n: 'Montadora', desc: 'Linha de carros com robôs', b: 'inoxr', l: 'claro', w: 2.1, k: .66, dm: 8, d: 16 },
  obra: { n: 'Obra', desc: 'Prédios em construção e guindastes', b: 'concreto', l: 'janela', w: 2.1, k: .8, dm: 8, d: 16 }, projeto: { n: 'Sala de projeto', desc: 'Escritório técnico, com a folha do desenho', b: 'mclara', l: 'janela', w: 1.6, k: .72, dm: 10, d: 20, fp: 1 },
  reuniao: { n: 'Sala de reunião', desc: 'Janela, plantas e estante', b: 'mescura', l: 'janela', w: 2, k: .75, dm: 14, d: 20 }, ferramentas: { n: 'Loja de ferramentas', desc: 'Corredores e painéis', b: 'vidro', l: 'claro', w: 2.1, k: .62, dm: 14 },
  parafusos: { n: 'Loja de parafusos', desc: 'Loja clara, especializada', b: 'vidro', l: 'claro', w: 1.9, k: .6, dm: 16 }
};
// g = cor e força da foto; s = saturação; p = onde fica a claridade (0 a 1 na largura e na altura); c = cor dela; r = tamanho
const DIA = { claro: { g: [1.5, 1.5, 1.5], s: .9, p: [.5, 1], c: [.3, .3, .3], r: .6 }, janela: { g: [1.05, 1.1, 1.17], s: .95, p: [0, .9], c: [1, 1.05, 1.1], r: .45 }, galpao: { g: [.62, .67, .7], s: .9, p: [.5, 1.3], c: [.6, .66, .7], r: .5 }, tarde: { g: [.72, .47, .3], s: .85, p: [.08, .7], c: [2.6, 1.3, .5], r: .38 }, escuro: { g: [.13, .13, .15], s: .6, p: [.7, .8], c: [.2, .2, .24], r: .3 }, noite: { g: [.07, .09, .15], s: .75, p: [.32, .8], c: [1.5, .95, .5], r: .33 } };
const LAR = 1400, texs = {}, pronta = []; let preta = null;
const foto = am => { if (!texs[am]) { const t = texs[am] = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.userData.ok = new Promise(ok => { const i = new Image(); i.onload = () => { t.image = i; t.userData.a = i.height / i.width; t.needsUpdate = true; pronta.forEach(f => f()); ok(true); }; i.onerror = () => { delete texs[am]; ok(false); }; i.src = `amb-${am}.webp`; }); } return texs[am]; };
/** Avisa quando uma foto terminou de abrir. */
export const quandoPronta = f => { pronta.push(f); };
/** Espera a foto do ambiente abrir. false = não abriu. */
export const esperaFoto = am => AMB[am] ? foto(am).userData.ok : Promise.resolve(true);
const VS = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }';
const FS = `varying vec3 vD; uniform sampler2D t; uniform mat3 uV; uniform vec3 uG, uC, uT; uniform vec2 uP; uniform float uS, uR, uB, uY, uX, uI, uA, uW;
void main(){ vec3 d = uV * normalize(vD); if (d.z > -.05) discard; vec2 p = d.xy / -d.z, u = vec2(p.x / uW + .5 + uX, (p.y - uY) / (uW * uA)); vec3 s = vec3(0.); float w = 0., l = log2(max(1., uB * 1400. * .46));
  for (int i = 0; i < 36; i++) { float k = float(i) + .5, r = sqrt(k / 36.) * uB, a = k * 2.399963; vec3 c = textureLod(t, u + vec2(cos(a), sin(a) / uA) * r, l).rgb; float h = 1. + 5. * pow(max(c.r, max(c.g, c.b)), 3.); s += c * h; w += h; } // pontos claros viram bolinhas
  s /= w; s *= .45 + .55 * smoothstep(-.02, .22, u.y); s = mix(vec3(dot(s, vec3(.2126, .7152, .0722))), s, uS); vec2 e = (u - uP) * vec2(1., uA * 1.6); s *= uG + uC * exp(-dot(e, e) / (uR * uR)); gl_FragColor = vec4(s * uT * uI, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** Placa do fundo. Sem argumento, acompanha a câmera; com os valores de congela(), fica parada (foto realista). */
export function placa(fixo) {
  const v = { t: preta ||= new THREE.DataTexture(new Uint8Array([40, 38, 36, 255]), 1, 1), uV: new THREE.Matrix3(), uG: new THREE.Vector3(1, 1, 1), uC: new THREE.Vector3(), uT: new THREE.Vector3(1, 1, 1), uP: new THREE.Vector2(), uS: 1, uR: 1, uB: .01, uY: 0, uX: 0, uI: 1, uA: .2, uW: 1.3 }; if (fixo) { Object.assign(v, fixo); v.t = fixo.t.image?.width > 1 ? fixo.t.clone() : v.t.clone(); v.t.needsUpdate = true; }
  const U = Object.fromEntries(Object.entries(v).map(([k, value]) => [k, { value }])), o = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: 2, depthWrite: false })); o.frustumCulled = false; o.renderOrder = 5; o.raycast = () => {};
  let giro = 0; const a = new THREE.Vector3(), M = new THREE.Matrix4(); o.userData = { mesa: null, gira(x) { giro = x; },
    luz(c, t, i) { const D = DIA[c.l] || DIA.claro, A = AMB[c.am] || AMB.almox, T = foto(c.am), k = A.k * (A.k < 1 && ['noite', 'escuro'].includes(c.l) ? .8 : 1); if (T.image) { U.t.value = T; U.uA.value = T.userData.a; } else { U.t.value = preta; T.userData.ok.then(ok => { if (ok && U.t.value === preta && o.userData.am === c.am) { U.t.value = T; U.uA.value = T.userData.a; pronta.forEach(f => f()); } }); } o.userData.am = c.am; U.uW.value = A.w; U.uG.value.set(...D.g).multiplyScalar(k); U.uC.value.set(...D.c).multiplyScalar(k); U.uP.value.set(...D.p); U.uS.value = D.s * (A.st || 1); U.uR.value = D.r; U.uT.value.set(t.r, t.g, t.b); U.uI.value = i; U.uB.value = .0008 + Math.max(A.dm, c.d) / 100 * .044 / A.w; },
    // a base da foto encosta na borda da mesa que está mais longe de quem olha
    mira(cam) {
      M.copy(cam.matrixWorld).invert(); U.uV.value.setFromMatrix4(M); const m = o.userData.mesa; if (!m) return; cam.getWorldDirection(a); let az = Math.atan2(-a.x, a.y) - giro; if (Math.hypot(a.x, a.y) < 1e-4) { a.setFromMatrixColumn(cam.matrixWorld, 1); az = Math.atan2(-a.x, a.y) - giro; } az = Math.atan2(Math.sin(az), Math.cos(az)); const fx = -Math.sin(az), fy = Math.cos(az), k = Math.min(Math.abs(fx) > 1e-6 ? m.x / Math.abs(fx) : 1e9, Math.abs(fy) > 1e-6 ? (fy > 0 ? m.y1 : -m.y0) / Math.abs(fy) : 1e9), c = Math.cos(m.ang), s = Math.sin(m.ang), x = fx * k, y = fy * k;
      a.set(x * c - y * s, x * s + y * c, m.z).applyMatrix4(M); U.uY.value = a.z < -1e-3 ? Math.max(-3, Math.min(3, a.y / -a.z)) - .004 : 3; U.uX.value = -az / U.uW.value;
    },
    congela(cam, rot) { o.userData.mira(cam); const r = {}; for (const k in U) r[k] = k === 't' ? U.t.value : U[k].value.clone ? U[k].value.clone() : U[k].value; r.uV.multiply(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationZ(rot))); return r; } };
  o.onBeforeRender = (R, s, cam) => { o.userData.mira(cam); }; return o;
}
