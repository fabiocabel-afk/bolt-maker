// Texturas calculadas na placa de vídeo a partir da posição em milímetros: sem imagens, sem emendas e no tamanho real.
import { Matrix3, Color, Vector3, DataTexture } from 'three';
let branca = null;
export const K = { madeira: 1, compensado: 2, mdf: 3, trama: 4, pelo: 5, couro: 6, marmore: 7, granito: 8, ardosia: 9, concreto: 10, barro: 11, esmalte: 12, chapa: 13, velha: 14, usado: 15, tinta: 16, inoxr: 17, folha: 18 };
const COMMON = /* glsl */`
#include <common>
varying vec3 vPm; varying vec3 vNm;
uniform vec4 uA; uniform vec4 uC; uniform vec3 uDk; uniform float uE; uniform mat3 uAx; uniform vec3 uSd;
#if KIND == 18
uniform sampler2D uTx; varying vec3 vVl; float largIm() { return float(textureSize(uTx, 0).x); } vec3 imagem(vec2 u, float l) { return textureLod(uTx, u, l).rgb; }
#endif
float pH = 0.; float pR = 0.;
float h1(vec3 p) { uvec3 q = uvec3(ivec3(floor(p))) * uvec3(1597334673U, 3812015801U, 2798796415U); uint n = (q.x ^ q.y ^ q.z) * 1597334673U; n ^= n >> 15; n *= 2246822519U; n ^= n >> 13; return float(n) * (1. / 4294967295.); }
float ns(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(h1(i), h1(i + e.yxx), f.x), mix(h1(i + e.xyx), h1(i + e.yyx), f.x), f.y), mix(mix(h1(i + e.xxy), h1(i + e.yxy), f.x), mix(h1(i + e.xyy), h1(i + e.yyy), f.x), f.y), f.z); }
// dois ruídos girados somados: manchas redondas, sem cara de quadradinho
const mat3 RT = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6);
float nr(vec3 p) { return clamp((ns(p) + ns(RT * p * 1.07 + 5.3) - 1.) * .78 + .5, 0., 1.); }
float fb(vec3 p) { return ns(p) * .5 + ns(p * 2.03 + 7.1) * .27 + ns(p * 4.11 + 3.7) * .15 + ns(p * 8.3 + 1.9) * .08; }
// some com o detalhe quando ele fica menor que um ponto da tela (evita chiado de longe)
float fd(float px, float f) { return 1. - smoothstep(.25, .8, px * f); }
vec3 wood(vec3 q, float px, vec3 base, vec3 dk) {
  vec3 l = vec3(q.xy * .035, q.z * .007); vec2 c = q.xy + vec2(6., 34.) + uC.x * (vec2(ns(l), ns(l + 31.)) - .5);
  float r = length(c) / uA.x + (ns(vec3(q.xy * .12, q.z * .02)) - .5) * .7, f = fract(r), ring = smoothstep(.0, .78, f) * (1. - smoothstep(.86, 1., f)); ring = mix(.42, ring, fd(px, 1. / uA.x));
  float a = fd(px, 3.), b = fd(px, 7.), fib = mix(.5, ns(vec3(q.xy * 3., q.z * .09)), a) * .55 + mix(.5, ns(vec3(q.xy * 8., q.z * .22)), b) * .45, po = smoothstep(.7, .8, ns(vec3(q.xy * 3.6, q.z * .1) + 11.)) * uA.w * a;
  float t = clamp(uA.y * ring + uA.z * (fib - .5) + po, 0., 1.); pH = -(po * .07 + (fib - .5) * .035); pR = po * .15;
  return mix(base, dk, t) * (.88 + .24 * ns(vec3(q.xy * .02, q.z * .004) + 5.)); }
vec2 sq(vec2 x) { return x * x; }
// trama de fios: x = altura, y = 1 quando o fio de cima é o atravessado, z = tom do fio
vec3 weave(vec2 p) { vec2 x = p / uA.x, i = floor(x), u = fract(x) - .5; float ti = h1(vec3(i.x, 3., 9.)), tj = h1(vec3(i.y, 5., 2.)); float over = uA.y > 2.5 ? step(1., mod(i.x + i.y * 2., 3.)) : mod(i.x + i.y, 2.);
  float wA = .5 - uA.z * .16 * ti, wB = .5 - uA.z * .16 * tj, a = sqrt(max(0., 1. - u.x * u.x / (wA * wA))) * (.75 + .25 * cos(u.y * 3.14159)), b = sqrt(max(0., 1. - u.y * u.y / (wB * wB))) * (.75 + .25 * cos(u.x * 3.14159)); a *= over > .5 ? 1. : .55; b *= over > .5 ? .55 : 1.;
  return a > b ? vec3(a, 0., ti) : vec3(b, 1., tj); }
vec2 h2(vec2 i) { return vec2(h1(vec3(i, 1.)), h1(vec3(i, 2.))); }
float cell(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), d = g + h2(i + g) * .85 - f; float m = dot(d, d); if (m < a) { b = a; a = m; } else if (m < b) b = m; } return sqrt(b) - sqrt(a); }
vec3 bumpP(vec3 pos, vec3 n, float dir) { vec3 sx = dFdx(pos), sy = dFdy(pos); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float dt = dot(sx, r1) * dir; vec3 g = sign(dt) * (dFdx(pH) * r1 + dFdy(pH) * r2); return normalize(abs(dt) * n - g); }
vec3 material(vec3 base) { // (a cor já chega ajustada à luz do estúdio)
  vec3 m = uAx * vPm / uE, q = m + uSd, w = pow(abs(uAx * vNm), vec3(8.)); w /= w.x + w.y + w.z; float px = length(fwidth(m)) * .6; vec3 dk = uDk, c = base;
  #if KIND == 1
    c = wood(q, px, base, dk);
  #elif KIND == 2
    float y = m.y / 1.45 + .37, L = floor(y), e = abs(fract(y) - .5), o = mod(L, 2.); vec3 z = o > .5 ? q.zyx : q; c = wood(z + vec3(L * 13., 0., L * 7.), px, base, dk) * (o > .5 ? .84 : 1.); c = mix(c, dk * .7, smoothstep(.44, .49, e) * .7 * fd(px, .7) * (1. - w.y));
  #elif KIND == 3
    float a = ns(q * vec3(2.2, 2.2, 1.1)), b = ns(q * 5.5); c = base * (.9 + .12 * mix(.5, a, fd(px, 2.)) + .1 * mix(.5, b, fd(px, 5.))); pH = (b - .5) * .02 * fd(px, 5.);
  #elif KIND == 4
    vec3 s = vec3(0.); if (w.y > .02) s += weave(q.xz) * w.y; if (w.x > .02) s += weave(q.yz) * w.x; if (w.z > .02) s += weave(q.xy) * w.z; float f = fd(px, .8 / uA.x); vec3 t = mix(base, dk, s.y * .5 * step(2.5, uA.y)); vec3 av = uA.y > 2.5 ? mix(base, dk, .17) : base;
    c = mix(av * .8, t * (.42 + .6 * s.x) * (1. - uA.z * .22 * (s.z - .5) * 2.), f); c *= .93 + .14 * ns(q * .06); pH = s.x * uA.x * .32 * f;
  #elif KIND == 5
    float a = fd(px, 2.5), n = mix(.5, ns(q * 2.5), a), k = mix(.5, ns(q * vec3(6., 6., 3.)), fd(px, 6.)), g = fb(q * .05); c = base * (1. - uA.x + uA.x * (n * .9 + k * 1.1)) * (1. - uA.y + 2. * uA.y * g); pH = (n * .6 + k * .4) * uA.z;
  #elif KIND == 6
    float s = 0.; vec3 u = q / uA.x + (ns(q * .35 / uA.x * 3.) - .5) * .5; if (w.y > .02) s += cell(u.xz) * w.y; if (w.x > .02) s += cell(u.yz + 5.) * w.x; if (w.z > .02) s += cell(u.xy + 9.) * w.z; float f = fd(px, 1.1 / uA.x), v = mix(.8, smoothstep(0., .34, s), f), n = fb(q * .07);
    c = base * mix(1. - uA.z, 1., v) * (.82 + .36 * n); pH = v * uA.y + (ns(q * 4.) - .5) * .02 * fd(px, 4.); pR = (1. - v) * .2;
  #elif KIND == 7
    vec3 p = q / uA.x, u = p + 1.5 * (vec3(fb(p * .8), fb(p * .8 + 19.), fb(p * .8 + 43.)) - .5); float a = 1. - abs(ns(u * 1.1) * 2. - 1.), b = 1. - abs(ns(u * 2.7 + 9.) * 2. - 1.), v = pow(a, uA.y) * smoothstep(.3, .7, ns(p * .7 + 3.)) + pow(b, uA.y * 1.3) * .4 * ns(p + 8.); float cl = fb(p * 1.3 + 27.);
    c = mix(base, dk, clamp(v * uA.z + (cl - .45) * uA.w, 0., 1.));
  #elif KIND == 8
    float s = 1. / uA.x, f = fd(px, s), a = nr(q * s), b = nr(q * s * 1.45 + 17.), d = nr(q * s * 2.6 + 41.); c = base * (.86 + .28 * mix(.5, d, f)); c = mix(c, vec3(.58, .56, .54), smoothstep(.56, .72, b) * .55 * f); c = mix(c, base * vec3(.62, .55, .52), smoothstep(.58, .7, nr(q * s * .8 + 71.)) * .5 * f); c = mix(c, dk, smoothstep(.65, .73, a) * .9 * f + .12 * (1. - f)); c = mix(c, dk, smoothstep(.7, .78, d) * .75 * f);
  #elif KIND == 9
    float a = fb(vec3(q.x * .05, q.y * .5, q.z * .05)), b = fb(q * vec3(.25, 1.6, .25) + 9.); c = base * (.72 + .56 * a) * (.92 + .16 * mix(.5, ns(q * 3.), fd(px, 3.))); pH = floor(a * 9.) * .1 * uA.x + b * .35 * uA.x; pR = (b - .5) * .2;
  #elif KIND == 10
    float a = fb(q * .035), b = ns(q * 1.1), d = ns(q * 3.6), po = smoothstep(uA.y, uA.y + .06, nr(q * uA.x + 3.)) * fd(px, uA.x); c = base * (.72 + .5 * a) * (.94 + .06 * mix(.5, b, fd(px, 1.)) * 2.) * (.95 + .1 * mix(.5, d, fd(px, 3.6))); c *= 1. - .45 * po; pH = -po * uA.z + ((b - .5) * .12 + (d - .5) * .05) * uA.w * fd(px, 2.);
  #elif KIND == 11
    float a = fb(q * .06), d = mix(.5, ns(q * 2.8), fd(px, 2.8)), e = smoothstep(.74, .82, nr(q * 1.3 + 6.)) * fd(px, 1.3); c = base * (.82 + .3 * a) * (.92 + .16 * d); c = mix(c, base * 1.35, e * .35); pH = (d - .5) * .05 - e * .03;
  #elif KIND == 13
    vec2 g = w.y > .5 ? q.xz : w.x > .5 ? q.yz : q.xy; float a = fb(vec3(g * .012, 2.)), sc = 0., pw = max(px, .12);
    for (int i = 0; i < 6; i++) { float k = float(i), t = k * 1.93 + .28, L = 34. + k * 13.; vec2 r = vec2(g.x * cos(t) - g.y * sin(t), g.x * sin(t) + g.y * cos(t)) + k * 17.3; r.y += sin(r.x * .013 + k) * 3.; vec2 id = floor(r / vec2(L, L * .3)), f = r - (id + .5) * vec2(L, L * .3); float h = fract(sin(dot(id, vec2(127.1, 311.7)) + k * 7.) * 4375.85), h2 = fract(h * 91.7), y = abs(f.y - (h - .5) * L * .22); sc += (1. - smoothstep(0., pw * 1.4, y)) * (.12 / pw) * smoothstep(.5, .1, abs(f.x) / L / (.35 + h2 * .65)) * step(.45, h2) * (.5 + h); }
    float br = ns(vec3(g.x * .02, g.y * 2.2, 4.)) * fd(px, .5), ox = smoothstep(.6, .72, fb(vec3(g * .035, 21.))); sc = min(1., sc); c = base * (.95 + .1 * a + .06 * br); c = mix(c, base * 1.7, sc * .75); c = mix(c, base * vec3(.7, .6, .5), ox * .22); pR = .06 + ox * .1 - sc * .12;
  #elif KIND == 14
    px = max(px, max(0., length(m.xz - uC.xy) - uA.w) * .011); // longe da peça a madeira perde o foco, como numa foto
    float wo = (ns(vec3(0., 7., q.z * .01)) - .5) * 5., X = (q.x + wo) / uA.x, L = floor(X), fx = (fract(X) - .5) * uA.x, o = h1(vec3(L + 40., 3., 5.)); vec3 g = vec3(q.x + L * 37., 0., q.z + o * 900.);
    vec2 cc = vec2(fx - (o - .5) * uA.x * .9, 26. + o * 50.) + (vec2(ns(vec3(g.x * .03, 1., g.z * .006)), ns(vec3(g.x * .03, 31., g.z * .006))) - .5) * 60.; float rg = length(cc) / 6.5 + (ns(vec3(g.x * .2, 0., g.z * .02)) - .5) * .8, f = fract(rg), ring = mix(.45, smoothstep(0., .7, f) * (1. - smoothstep(.8, 1., f)), fd(px, .3));
    float fib = mix(.5, ns(vec3(g.x * .9, 1., g.z * .045)), fd(px, .9)) * .4 + mix(.5, ns(vec3(g.x * 2.3, 2., g.z * .16)), fd(px, 2.3)) * .35 + mix(.5, ns(vec3(g.x * 4.6, 5., g.z * .5)), fd(px, 4.6)) * .25, big = fb(vec3(g.x * .035, 4., g.z * .008)), mid = mix(.5, ns(vec3(g.x * .34, 6., g.z * .022)), fd(px, .5));
    float ra = abs(ns(vec3(g.x * .17, 9., g.z * .006)) * 2. - 1.), rm = smoothstep(.5, .72, ns(vec3(g.x * .05, 13., g.z * .012))), cr = (1. - smoothstep(0., .045 + px * .1, ra)) * rm * mix(.35, 1., fd(px, .3)), gp = 1. - smoothstep(.9, 2. + px, uA.x * .5 - abs(fx));
    float ol = smoothstep(.55, .62, fb(vec3(q.x * .016 + 3., 21., q.z * .011))) * uA.z, we = smoothstep(.35, .75, nr(vec3(q.x * .045, 33., q.z * .018))), sp = smoothstep(.6, 1., nr(vec3(q.x * .17, 3., q.z * .11))) * uA.z, po = smoothstep(.7, .85, ns(vec3(q.x * 1.9, 8., q.z * .11))) * fd(px, 1.9);
    c = mix(base, dk, clamp(.1 + uA.y * ring * .4 + (fib - .5) * 1.1 + (mid - .5) * .6 + (.54 - big) * 1.3 + po * .35, 0., 1.)); c *= .74 + .42 * o; c = mix(c, vec3(dot(c, vec3(.3, .6, .1))) * vec3(1.25, 1.2, 1.12), we * .45); c = mix(c, dk * .22, max(cr, gp) * .93); c = mix(c, c * vec3(.3, .28, .27), max(ol, sp * .8));
    pH = (-(cr * .9 + gp * 2.) + (fib - .5) * .3 + (mid - .5) * .2 - po * .08) * uE; pR = (fib - .5) * .2 + .08 - ol * .4;
  #elif KIND == 15
    float u = uA.x, fl = smoothstep(.3, .45, abs((uAx * vNm).z)), s = mix(m.z, length(m.xy), fl), lf = clamp(log2(.42 / max(px, 1e-4)), -2., 4.), i0 = floor(lf), f0 = exp2(i0); // linhas de torno na escala de um ponto da tela: o brilho em cone nunca some
    float a = mix(ns(vec3(s * f0, m.xy * .3)), ns(vec3(s * f0 * 2., m.xy * .3 + 9.)), lf - i0) - .5, lg = ns(vec3(s * 1.7, 3., 8.)) - .5, md = fb(m * .22 + 3.), fi = nr(m * 1.1 + 5.);
    vec2 g = w.y > .5 ? m.xz : w.x > .5 ? m.yz + 31. : m.xy + 77.; float sc = 0., pw = max(px, .035);
    for (int i = 0; i < 5; i++) { float k = float(i), t = k * 2.17 + .4, L = 5. + k * 2.6; vec2 r = vec2(g.x * cos(t) - g.y * sin(t), g.x * sin(t) + g.y * cos(t)) + k * 17.3; r.y += sin(r.x * .2 + k) * .5; vec2 id = floor(r / vec2(L, L * .4)), f = r - (id + .5) * vec2(L, L * .4); float h = fract(sin(dot(id, vec2(127.1, 311.7)) + k * 7.) * 4375.85), h2 = fract(h * 91.7), y = abs(f.y - (h - .5) * L * .25); sc += (1. - smoothstep(0., pw * 1.3, y)) * (.035 / pw) * smoothstep(.5, .15, abs(f.x) / L / (.25 + h2 * .7)) * step(1. - u * .75, h2) * (.5 + h); }
    sc = min(1., sc); float pt = smoothstep(.72, .86, nr(m * 2.1 + 41.)) * smoothstep(.45, .65, ns(m * .35 + 9.)) * u * fd(px, 2.6), su = smoothstep(.5, .72, md) * u, fe = smoothstep(.55, 1., u) * smoothstep(.62, .76, fb(m * .5 + 19.)) * smoothstep(.4, .7, fi);
    c = base * (1. + lg * .22 * (.4 + u) + a * .1); c *= 1. - su * .42; c = mix(c, base * vec3(.62, .54, .46), su * .25); c = mix(c, min(vec3(.9), base * 1.5 + .12), sc * .5); c = mix(c, c * .25, pt * .8); c = mix(c, vec3(.17, .065, .025), fe * .75);
    pH = (a * (.035 + .07 * u) * (1. + 1.4 * fl) / f0 - sc * .02 - pt * .02) * uE; pR = .05 * u + .07 * fl * min(1., u * 3.) + su * .14 + (fi - .5) * .1 * u + fe * .35 - sc * .05;
  #elif KIND == 16
    px = max(px, max(0., length(m.xz - uC.xy) - uA.w) * .011); vec2 g = q.xz; float a = fb(vec3(g * .016, 3.)), b = fb(vec3(g * .06, 9.)), d = mix(.5, nr(vec3(g * .3, 5.)), fd(px, .3)), f = a * .6 + b * .32 + d * .08, pe = smoothstep(uA.x, uA.x + .006 + px * .004, f), ed = smoothstep(uA.x - .03, uA.x, f) * (1. - pe);
    float ru = fb(vec3(g * .11, 21.)), ol = smoothstep(.56, .63, fb(vec3(g * .014 + 7., 31.))) * uA.z, fi = mix(.5, ns(vec3(g * 1.7, 4.)), fd(px, 1.7)); vec3 su = mix(vec3(.13, .115, .1), mix(vec3(.07, .03, .016), vec3(.19, .085, .04), ru), smoothstep(.4, .58, fb(vec3(g * .045, 51.)))) * (.75 + .5 * fi);
    vec3 ti = base * (.62 + .76 * fb(vec3(g * .03, 61.))) * (.94 + .12 * fi); ti = mix(ti, base * vec3(1.45, 1.3, 1.4) + .012, smoothstep(.54, .58, fb(vec3(g * .04 + 17., 71.)) * .8 + b * .2) * .45); ti = mix(ti, vec3(.16, .09, .045), smoothstep(.5, .8, ru) * .4);
    float sc = 0., pw = max(px, .25); for (int i = 0; i < 4; i++) { float k = float(i), t = k * 2.1 + .5, L = 46. + k * 15.; vec2 r = vec2(g.x * cos(t) - g.y * sin(t), g.x * sin(t) + g.y * cos(t)) + k * 23.; vec2 id = floor(r / vec2(L, L * .5)), e = r - (id + .5) * vec2(L, L * .5); float h = fract(sin(dot(id, vec2(127.1, 311.7)) + k * 7.) * 4375.85), h2 = fract(h * 91.7); sc += (1. - smoothstep(0., pw * 1.3, abs(e.y - (h - .5) * L * .3))) * (.2 / pw) * smoothstep(.5, .1, abs(e.x) / L / (.3 + h2 * .6)) * step(.5, h2); } sc = min(1., sc);
    c = mix(ti, su, pe); c = mix(c, ti * 1.7 + .01, ed * .5); c = mix(c, vec3(.34, .31, .27), sc * .45); c *= 1. - .62 * ol; pH = ((1. - pe) * 1.1 + fi * .12 * (1. + pe) - sc * .2) * uE; pR = pe * .28 + (fi - .5) * .2 - ol * .35;
  #elif KIND == 17
    float s = q.x, lf = clamp(log2(.42 / max(px, 1e-4)), -3., 4.), i0 = floor(lf), f0 = exp2(i0), a = mix(ns(vec3(s * f0, q.z * .035, 1.)), ns(vec3(s * f0 * 2., q.z * .06, 9.)), lf - i0) - .5; float sm = fb(vec3(q.xz * .018, 5.)), sc = 0., pw = max(px, .14); vec2 g = q.xz;
    for (int i = 0; i < 9; i++) { float k = float(i), t = k * 1.37 + .2, L = 24. + k * 9.; vec2 r = vec2(g.x * cos(t) - g.y * sin(t), g.x * sin(t) + g.y * cos(t)) + k * 17.3; r.y += sin(r.x * .03 + k) * 2.5; vec2 id = floor(r / vec2(L, L * .3)), f = r - (id + .5) * vec2(L, L * .3); float h = fract(sin(dot(id, vec2(127.1, 311.7)) + k * 7.) * 4375.85), h2 = fract(h * 91.7); sc += (1. - smoothstep(0., pw * 1.3, abs(f.y - (h - .5) * L * .2))) * (.11 / pw) * smoothstep(.5, .1, abs(f.x) / L / (.3 + h2 * .65)) * step(.35, h2) * (.4 + h * .8); } sc = min(1., sc);
    float ol = smoothstep(.58, .64, fb(vec3(g * .015 + 11., 21.))) * uA.z; c = base * (.94 + a * .16 + (sm - .5) * .22); c = mix(c, min(vec3(.95), base * 1.45 + .05), sc * .5); c *= 1. - .3 * ol; pH = (a * .03 / f0 - sc * .01) * uE; pR = (sm - .5) * .28 - ol * .1 + sc * .05;
  #elif KIND == 18
    // imagem deitada: folha de papel (fundo 0) ou bandeja embaixo do vidro (fundo > 0, com o desvio que o vidro causa)
    vec3 vl = uAx * normalize(vVl); bool me = uC.z > .5; vec2 p = (me ? vec2(m.z, m.x) : m.xy) - uA.zw, vd = me ? vec2(vl.z, vl.x) : vl.xy; float le = length(vd), se = le / 1.5; p -= uC.x * (le > 1e-4 ? vd / le : vec2(0.)) * se / sqrt(max(.1, 1. - se * se)); vec2 u = p / uA.xy + .5;
    c = base * imagem(u, log2(max(1., px * largIm() / uA.x)) + uC.y); if (me) { c = mix(c, c * vec3(.86, 1., .95), .8); if (w.y < .5) c = vec3(.03, .17, .13); }
  #elif KIND == 12
    float a = fb(q * .045), b = fb(q * .2 + 5.); c = base * (.78 + .44 * a) * (.93 + .14 * b); pH = a * .35;
  #endif
  return c; }
`;
/** As mesmas fórmulas para a foto realista: um programa só, com os tipos usados na cena. */
export function TEXGL(kinds) {
  let s = COMMON.slice(COMMON.indexOf('float pH = 0.;')); s = s.replace(/vec3 bumpP\([\s\S]*?\n(?=vec3 material)/, '').replace('vec3 material(vec3 base) {', 'vec3 material(int kd, vec3 base) {').replace('length(fwidth(m)) * .6', 'gPx / uE').replace(/#if KIND == 1\n/, 'if (kd < 0) {\n#elif KIND == 1\n');
  const p = s.split(/\n?\s*#elif KIND == /), last = p.pop().split('#endif'); let o = p[0]; for (const b of [...p.slice(1), last[0]]) { const k = parseInt(b); if (kinds.includes(k)) o += `\n} else if (kd == ${k}) {` + b.slice(String(k).length); }
  return 'vec3 vPm, vNm, vVl; int gId; float largIm() { return float(textureSize(tP, 0).x); } vec3 imagem(vec2 u, float l) { return gId == 0 ? textureLod(tP, u, l).rgb : textureLod(tB, u, l).rgb; } vec4 uA, uC; vec3 uDk; float uE, gPx; mat3 uAx; vec3 uSd;\n' + o + '\n}' + last[1];
}
/** Liga uma textura calculada a um material físico. p = { k, a, c, d, rel }, mt = material da peça, ax = eixos [lado, espessura, veio]. */
export function procedural(m, p, mt, base0, ax) {
  const row = i => new Vector3(+(i === 0), +(i === 1), +(i === 2)), X = row(ax[0]), Y = row(ax[1]), Z = row(ax[2]), dk = new Color(p.d || base0); if (p.rel) { const a = new Color(base0), b = new Color(mt.c); dk.setRGB(b.r * dk.r / Math.max(a.r, .002), b.g * dk.g / Math.max(a.g, .002), b.b * dk.b / Math.max(a.b, .002)); }
  dk.multiplyScalar(.66); const s = (mt.s || 0) * 1.37, u = { uA: { value: p.a || [1, 0, 0, 0] }, uC: { value: p.c || [0, 0, 0, 0] }, uDk: { value: dk }, uE: { value: (mt.e || 100) / 100 }, uAx: { value: new Matrix3().set(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z) }, uSd: { value: new Vector3(s % 97, 0, s * 3.1 % 211) } };
  if (p.k === 18) u.uTx = { value: p.tx || (branca ||= Object.assign(new DataTexture(new Uint8Array([235, 235, 232, 255]), 1, 1), { needsUpdate: true })) }; m.userData.proc = { k: p.k, u }; m.defines = { ...m.defines, KIND: p.k }; m.customProgramCacheKey = () => 'proc' + p.k;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying vec3 vNm;' + (p.k === 18 ? ' varying vec3 vVl;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = position; vNm = normal;' + (p.k === 18 ? ' vVl = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;' : ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', COMMON).replace('#include <map_fragment>', 'diffuseColor.rgb = material(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + pR, .02, 1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bumpP(-vViewPosition, normal, faceDirection);');
  };
  return m;
}
/** Eixos [lado, espessura, veio]: o veio corre no comprimento, a não ser que a pessoa escolha outro lado. */
export function grain(dims, dv) { const o = [0, 1, 2].sort((a, b) => dims[b] - dims[a] || a - b), z = { x: 0, y: 1, z: 2 }[dv] ?? o[0], r = o.filter(i => i !== z); return [r[0], r[1], z]; }
