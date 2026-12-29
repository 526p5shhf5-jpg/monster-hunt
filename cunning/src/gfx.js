import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const U = { sunDir: { value: new T.Vector3(-.75, .72, .28).normalize() }, gobo: { value: 1 }, W: { value: 5.2 }, rim: { value: new T.Color('#ffe9c8') }, time: { value: 0 }, line: { value: .0021 }, asp: { value: 1 } };
const ramp = (() => { const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = i / (n - 1), s = (a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }; const v = (.18 + .42 * s(.47, .56) + .4 * s(.66, .8)) * 255; d.set([v, v, v, 255], i * 4); } const t = new T.DataTexture(d, n, 1); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
// 共通のトゥーン素材：窓形の日ざしと、ふちの光を足す
export function mat(o = {}) {
  const m = new T.MeshToonMaterial({ gradientMap: ramp, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uSun = U.sunDir; s.uniforms.uGobo = U.gobo; s.uniforms.uW = U.W; s.uniforms.uRim = U.rim;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wq=instanceMatrix*wq;
      #endif
      vWP=(modelMatrix*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;uniform vec3 uSun;uniform vec3 uRim;uniform float uGobo;uniform float uW;
      float winLight(vec3 p){float t=(-uW-p.x)/uSun.x;if(t<0.)return 1.;vec3 q=p+uSun*t;float e=.05+t*.018;
        float z=abs(mod(q.z+1.3,2.6)-1.3);float a=smoothstep(1.06+e,1.06-e,z)*smoothstep(.035-e*.4,.035+e*.6,z);
        return a*smoothstep(1.05-e,1.05+e,q.y)*smoothstep(3.25+e,3.25-e,q.y)*smoothstep(-6.4,-6.1,q.z);}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.directDiffuse*=mix(1.,mix(.66,1.45,winLight(vWP)),uGobo);`)
      .replace('#include <opaque_fragment>', `float rimF=pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),3.2);
      outgoingLight+=uRim*rimF*.3*(.35+diffuseColor.rgb);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon1';
  return m;
}
export const vmat = mat({ vertexColors: true });
export const outline = new T.ShaderMaterial({ side: T.BackSide, uniforms: { line: U.line, asp: U.asp, c: { value: new T.Color('#2a1c2c') } },
  vertexShader: `uniform float line,asp;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);vec2 d=normalize((projectionMatrix*vec4(n,0.)).xy+1e-5);d.x/=asp;p.xy+=d*line*min(p.w,9.)*1.5;p.z+=.0004*p.w;gl_Position=p;}`,
  fragmentShader: `uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}` });
export const C = c => new T.Color(c);
// 色つき部品
export function part(g, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...(s.length ? s : [s, s, s]))));
  const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(col); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
export const merge = a => mergeGeometries(a);
export const sph = (r, c, p, s, r2) => part(new T.SphereGeometry(r, 20, 14), c, p, r2, s);
export const bx = (w, h, d, c, p, r) => part(new T.BoxGeometry(w, h, d), c, p, r);
export const cyl = (a, b, h, c, p, r, n = 14, s) => part(new T.CylinderGeometry(a, b, h, n), c, p, r, s);
export const cone = (r, h, c, p, rr, s, n = 12) => part(new T.ConeGeometry(r, h, n), c, p, rr, s);
export const tor = (r, t, c, p, rr, s) => part(new T.TorusGeometry(r, t, 8, 24), c, p, rr, s);
// 角の丸い箱
export function rbox(w, h, d, r, c, p, rr) { const g = new T.BoxGeometry(w, h, d, 6, 6, 6), a = g.attributes.position, nn = g.attributes.normal, v = new T.Vector3(), q = new T.Vector3(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); q.set(T.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), T.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), T.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r)); v.sub(q); if (v.lengthSq() > 1e-9) v.normalize(); else v.fromBufferAttribute(nn, i); nn.setXYZ(i, v.x, v.y, v.z); a.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r); } return part(g, c, p, rr); }
export function toonMesh(g, line = true, m = vmat) { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (line) { const l = new T.Mesh(g, outline); o.add(l); o.line = l; } return o; }

// ---- うねる管（手足・首）
export class Tubes {
  constructor(list, S = 9) {
    this.list = list; this.S = S; let v = 0; const idx = []; for (const t of list) { t.o = v; t.R = t.rad.length; for (let i = 0; i < t.R - 1; i++) for (let j = 0; j < S; j++) { const a = v + i * S + j, b = v + i * S + (j + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); } v += t.R * S; }
    const g = this.g = new T.BufferGeometry(); g.setIndex(idx); this.pos = new Float32Array(v * 3); this.nor = new Float32Array(v * 3); const col = new Float32Array(v * 3);
    for (const t of list) for (let i = 0; i < t.R; i++) { const c = C(t.col[i]); for (let j = 0; j < S; j++) c.toArray(col, (t.o + i * S + j) * 3); }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    this.mesh = toonMesh(g); this.mesh.frustumCulled = false; this.mesh.line.frustumCulled = false; this.mesh.line.castShadow = false;
  }
  // pts: 管の中心の列（輪の数と同じ長さ）
  set(t, pts) {
    const { S, pos, nor } = this; let ux = 0, uy = 0, uz = 1, o = t.o * 3;
    for (let i = 0; i < t.R; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(t.R - 1, i + 1)], p = pts[i]; let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      if (!i && Math.abs(z) > .9) { ux = 1; uz = 0; } let d = ux * x + uy * y + uz * z; ux -= x * d; uy -= y * d; uz -= z * d; l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l;
      const vx = y * uz - z * uy, vy = z * ux - x * uz, vz = x * uy - y * ux, r = t.rad[i] * (t.k || 1);
      for (let j = 0; j < S; j++) { const an = j / S * 6.2832, c = Math.cos(an), s = Math.sin(an), nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s; pos[o] = p[0] + nx * r; pos[o + 1] = p[1] + ny * r; pos[o + 2] = p[2] + nz * r; const e = i === t.R - 1 ? 1 : i > t.R - 3 ? .4 : 0; nor[o] = nx + x * e; nor[o + 1] = ny + y * e; nor[o + 2] = nz + z * e; o += 3; }
    }
  }
  done() { this.g.attributes.position.needsUpdate = true; this.g.attributes.normal.needsUpdate = true; }
}
const bez = (a, b, c, t) => { const u = 1 - t, qx = 2 * b.x - (a.x + c.x) / 2, qy = 2 * b.y - (a.y + c.y) / 2, qz = 2 * b.z - (a.z + c.z) / 2; return [u * u * a.x + 2 * u * t * qx + t * t * c.x, u * u * a.y + 2 * u * t * qy + t * t * c.y, u * u * a.z + 2 * u * t * qz + t * t * c.z]; };

// ---- 髪型
function shell(c, r = 1.1, line = .12, back = -.25) { // 生えぎわより下は頭の中へしまう
  const g = new T.SphereGeometry(.3, 28, 20), a = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const n = v.clone().divideScalar(.3), th = n.z > .1 ? line + (Math.abs(n.x) > .8 ? -.45 * (Math.abs(n.x) - .8) * 5 : 0) : n.z > -.25 ? line + (back - line) * (.1 - n.z) / .35 : back; const k = T.MathUtils.smoothstep(n.y, th - .1, th + .06); v.multiplyScalar(.86 + (r - .86) * k); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return part(g, c, [0, .01, -.005]);
}
const bangs = (c, n = 5, w = .22, y = .15, l = .16) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; return cone(.075, l, c, [t * w, y, .235 - Math.abs(t) * .07], [Math.PI + .35, 0, -t * .3], [1, 1, .6]); });
const spikes = (c, l) => l.map(([x, y, z, h = .22, r = .1]) => { const v = new T.Vector3(x, y, z).normalize(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v)); return cone(r, h, c, [v.x * .34, v.y * .34, v.z * .34], [e.x, e.y, e.z]); });
const HAIR = {
  hero: c => [shell(c), ...bangs(c, 4), ...spikes(c, [[-.8, .5, -.2], [.8, .5, -.2], [.4, .8, -.5], [-.4, .8, -.5], [0, .3, -1], [.6, 0, -.9], [-.6, 0, -.9]]), cone(.045, .26, c, [.02, .43, -.02], [-.35, 0, -.35]), cone(.035, .18, c, [-.05, .4, -.03], [-.2, 0, .5])],
  bowl: c => [shell(c, 1.13, .3, -.3), part(new T.SphereGeometry(.335, 24, 8, 0, 6.2832, .75, .55), c, [0, -.03, -.01])],
  long: c => [shell(c, 1.12, .28, -.7), ...bangs(c, 6, .2, .16, .15), part(new T.CapsuleGeometry(.24, .34, 6, 16), c, [0, -.2, -.13], [.08, 0, 0], [1.15, 1, .55]), ...[-1, 1].map(s => part(new T.CapsuleGeometry(.055, .32, 4, 8), c, [s * .27, -.14, .06]))],
  reg: c => [shell(c, 1.08, .4, -.1), part(new T.CapsuleGeometry(.12, .24, 6, 14), c, [0, .3, .2], [1.35, 0, 0], [1.25, 1, 1]), part(new T.CapsuleGeometry(.08, .2, 6, 12), c, [0, .24, .27], [1.4, 0, 0], [1.4, 1, 1])],
  buns: c => [shell(c, 1.1, .25), ...bangs(c, 5), sph(.12, c, [.24, .27, -.05]), sph(.12, c, [-.24, .27, -.05])],
  drill: c => [shell(c, 1.12, .25, -.5), ...bangs(c, 5, .2, .17), ...[-1, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => sph(.115 - i * .014, c, [s * (.31 + (i % 2) * .025), .02 - i * .105, -.02], [1, .62, 1], [0, 0, s * .35]))), part(new T.TorusGeometry(.07, .03, 6, 12), '#e23a5a', [.2, .3, .1], [0, .5, .5]), part(new T.TorusGeometry(.07, .03, 6, 12), '#e23a5a', [.3, .27, .06], [0, .9, -.5])],
  short: c => [shell(c, 1.07, .32, -.15), ...spikes(c, [[-.5, 1, .5, .16], [0, 1, .55, .18], [.5, 1, .5, .16], [-.4, 1, -.1, .16], [.4, 1, -.1, .16], [0, 1, -.4, .16]])],
  bob: c => [shell(c, 1.16, .26, -.62), ...bangs(c, 7, .22, .14, .13), ...[-1, 1].map(s => sph(.12, c, [s * .27, -.1, .03], [.6, 1.3, 1]))],
  mess: c => [shell(c, 1.12, .1), ...bangs(c, 6, .24, .1, .2), ...spikes(c, [[-1, .3, 0, .16], [1, .3, 0, .16], [0, .4, -1, .18], [.4, 1, 0, .14]])],
  part: c => [shell(c, 1.09, .34, -.25), sph(.17, c, [.09, .22, .15], [1.2, .5, .9], [.3, 0, -.4])],
  afro: c => { const a = [sph(.5, c, [0, .24, -.08], [1, .9, .95])]; for (let i = 0; i < 40; i++) { const y = 1 - i / 39 * 1.45, r = Math.sqrt(Math.max(0, 1 - y * y)), t = i * 2.4, z = Math.sin(t) * r; if (z > .35 && y < .25) continue; a.push(part(new T.SphereGeometry(.13, 8, 6), c, [Math.cos(t) * r * .47, .24 + y * .42, -.08 + z * .45])); } return a; },
  bald: () => [], none: () => [],
  jii: c => [...[-1, 1].flatMap(s => [sph(.12, c, [s * .27, .04, -.07]), sph(.1, c, [s * .29, -.07, -.04]), sph(.1, c, [s * .22, .02, -.18])]), sph(.09, c, [0, -.12, .27], [1.7, .6, .7]), part(new T.CapsuleGeometry(.07, .16, 4, 10), c, [0, -.3, .19], [.2, 0, 0], [1, 1, .7])],
  bar: c => [...[-1, 1].map(s => sph(.13, c, [s * .24, .03, -.08], [.6, .9, 1.2])), sph(.2, c, [0, -.02, -.16], [1.1, .8, .8]), ...[-2, -1, 0, 1, 2].map(i => part(new T.TorusGeometry(.285, .011, 5, 20, 2.3), c, [0, .015, i * .055 + .02], [0, 0, .42]))],
  ghost: c => [shell(c, 1.13, .3, -.8), part(new T.CapsuleGeometry(.25, .7, 6, 16), c, [0, -.35, -.13], [.05, 0, 0], [1.15, 1, .5]), ...[-1, 1].map(s => part(new T.CapsuleGeometry(.085, .62, 4, 10), c, [s * .2, -.2, .2], [0, 0, s * .05]))],
  god: c => [shell(c, 1.12, .32, -.7), part(new T.CapsuleGeometry(.24, .4, 6, 16), c, [0, -.24, -.14], [.05, 0, 0], [1.2, 1, .5]), part(new T.ConeGeometry(.2, .62, 16), c, [0, -.42, .17], [Math.PI - .12, 0, 0], [1, 1, .6]), sph(.11, c, [.08, -.11, .27], [1.2, .5, .6], [0, 0, -.3]), sph(.11, c, [-.08, -.11, .27], [1.2, .5, .6], [0, 0, .3])],
};
const HATS = {
  hachimaki: () => [tor(.292, .03, '#ffffff', [0, .12, 0], [1.5, 0, 0], [1, 1, 1.6]), sph(.045, '#e02b2b', [0, .13, .31], [1, 1, .4]), cone(.05, .24, '#ffffff', [.06, .05, -.36], [-2.3, 0, .4], [1, 1, .3]), cone(.05, .24, '#ffffff', [-.06, .03, -.36], [-2.4, 0, -.4], [1, 1, .3])],
  cone: () => [bx(.42, .035, .42, '#ff6a1f', [0, .27, -.03]), cone(.17, .5, '#ff6a1f', [0, .53, -.03]), cyl(.083, .115, .1, '#ffffff', [0, .52, -.03])],
  giraffe: () => [-1, 1].flatMap(s => [cyl(.03, .038, .24, '#f0b640', [s * .12, .4, 0], [0, 0, -s * .2]), sph(.055, '#7a4320', [s * .145, .53, 0]), sph(.09, '#f0b640', [s * .34, .16, -.03], [1.3, .55, .5], [0, 0, s * .3])]),
  plant: () => [cyl(.17, .12, .2, '#c96a3b', [0, .4, 0]), cyl(.19, .19, .05, '#b85a2e', [0, .5, 0]), ...Array.from({ length: 9 }, (_, i) => cone(.07, .42, i % 2 ? '#3fae58' : '#63c96a', [Math.cos(i * .7) * .1, .66, Math.sin(i * .7) * .1], [Math.sin(i * .7) * .55, 0, -Math.cos(i * .7) * .55], [1, 1, .3]))],
  crown: () => [cyl(.2, .18, .13, '#ffc928', [0, .35, -.02], [0, 0, 0], 20), ...Array.from({ length: 6 }, (_, i) => cone(.06, .15, '#ffc928', [Math.cos(i * 1.047) * .17, .47, Math.sin(i * 1.047) * .17 - .02], [0, 0, 0])), ...Array.from({ length: 6 }, (_, i) => sph(.026, '#e23a5a', [Math.cos(i * 1.047 + .5) * .195, .35, Math.sin(i * 1.047 + .5) * .195 - .02]))],
  halo: () => [tor(.2, .028, '#fff0a0', [0, .5, 0], [1.57, 0, 0])],
  cap: () => [part(new T.SphereGeometry(.325, 24, 10, 0, 6.2832, 0, 1.3), '#24427a', [0, .06, -.01], [0, 0, 0], [1, .8, 1]), cyl(.33, .33, .05, '#1a2f58', [0, .12, 0], [0, 0, 0], 24), cyl(.2, .22, .03, '#121c30', [0, .11, .25], [.25, 0, 0], 20), sph(.05, '#ffd24a', [0, .2, .3], [1, 1.2, .4])],
};
const DEF = { skin: '#ffd2ae', top: '#2b3350', bot: '#262c44', shoe: '#f4f4f4', hair: '#2b2130', hs: 'short', eye: 1, brow: 0 };
export const LOOK = {
  player: { hs: 'hero', hair: '#5a3220', top: '#e63a3a', bot: '#e63a3a', stripe: '#ffffff', skin: '#ffcfa6', big: 1.12 },
  megane: { hs: 'bowl', hair: '#1f2433', glass: '#2a2a35', top: '#28324f', btn: 1 }, gal: { hs: 'long', hair: '#ffc85a', skin: '#e2a070', top: '#fff3ea', collar: '#ff7ab8', skirt: '#ff7ab8', lash: 1, blush: 1 },
  yankee: { hs: 'reg', hair: '#b5692a', top: '#4a2a68', bot: '#3a2155', btn: 1, brow: -.45, scar: 1 }, sleep: { hs: 'buns', hair: '#6d8bb8', top: '#f4f8ff', collar: '#3f6fae', skirt: '#3f6fae', blush: 1 },
  ojou: { hs: 'drill', hair: '#ffdf6b', top: '#ffffff', collar: '#b02a4a', skirt: '#b02a4a', lash: 1, blush: 1 }, sport: { hs: 'short', hair: '#23232b', skin: '#d8935f', top: '#ff8a2a', bot: '#ffffff', stripe: '#ffffff' },
  chief: { hs: 'bob', hair: '#3a2a35', top: '#f4f8ff', collar: '#2f7a4d', skirt: '#2f7a4d', glass: '#d03a3a', band: 1 }, otaku: { hs: 'mess', hair: '#332a3f', skin: '#ffe2cc', top: '#7d8bdc', bot: '#4a4f6a', glass: '#55556a', wide: 1.2 },
  copy: { hs: 'part', hair: '#7a5a35', top: '#28324f', btn: 1, shifty: 1 }, robo: { hs: 'none', skin: '#c9d6e2', top: '#28324f', btn: 1, robo: 1 }, afro: { hs: 'afro', hair: '#4a2a22', skin: '#a8683f', top: '#ffd34a', bot: '#3a63b8' },
  jii: { hs: 'jii', hair: '#f5f2ea', top: '#9a7a55', bot: '#6e5a48', shoe: '#5a3c2a', glass: '#7a6a50', tie: '#5b8a5a', brow: .3, vest: 1 }, taiiku: { hs: 'short', hair: '#1c1c22', skin: '#d8935f', top: '#2468d8', bot: '#2468d8', stripe: '#ffffff', whistle: 1, brow: -.4, wide: 1.25, stubble: 1 },
  kyoto: { hs: 'bar', hair: '#2b2730', top: '#5a5f70', bot: '#4a4e5c', shoe: '#2a2020', glass: '#222', tie: '#c23a3a', brow: -.3, suit: 1 }, ghost: { hs: 'ghost', hair: '#17141f', skin: '#dfe6ee', top: '#e9edf5', bot: '#e9edf5', robe: '#e9edf5', shoe: '#dfe6ee', brow: -.2 },
  police: { hs: 'part', hair: '#26242c', top: '#3f6fc0', bot: '#22345e', shoe: '#1c1c22', hat: 'cap', tie: '#1d2c50', brow: -.35 }, robot: { hs: 'none', skin: '#eef2f6', top: '#eef2f6', bot: '#cfd8e2', shoe: '#ff8a2a', robo: 2 }, god: { hs: 'god', hair: '#fffdf5', top: '#fffaf0', bot: '#fffaf0', robe: '#fffaf0', sash: '#f0b930', shoe: '#e0b060', hat: 'halo', brow: -.35 },
};
const DARK = '#241a26';
export class Look {
  constructor(id, body, opt = {}) {
    const L = this.L = { ...DEF, ...LOOK[id], ...opt }, s = body.s; this.b = body; this.g = new T.Group(); this.root = new T.Group(); this.root.add(this.g); this.id = id;
    this.look = { x: 0, y: 0, z: 1 }; this.eye = { x: 0, y: 0 }; this.blink = 1 + Math.random() * 3; this.face = 'normal'; this.q = new T.Quaternion(); this.sq = 1;
    // 頭
    const H = [part(new T.SphereGeometry(.3, 32, 24), L.skin, [0, 0, 0], [0, 0, 0], [1.02, .98, .97])];
    if (L.robo) { H.length = 0; H.push(rbox(.56, .5, .5, .13, L.skin), bx(.44, .25, .03, '#16202e', [0, .02, .25]), cyl(.015, .015, .2, '#8a97a5', [0, .34, 0]), sph(.05, L.robo > 1 ? '#ff4a3a' : '#4ad0ff', [0, .46, 0]), cyl(.08, .08, .6, '#8a97a5', [0, 0, 0], [0, 0, 1.57])); }
    else { H.push(sph(.065, L.skin, [.3, -.02, -.01], [.5, 1, .8]), sph(.065, L.skin, [-.3, -.02, -.01], [.5, 1, .8]), sph(.034, C(L.skin).lerp(C('#ff7a5a'), .25), [0, -.035, .3])); if (L.blush || id === 'player') for (const k of [-1, 1]) H.push(sph(.05, C(L.skin).lerp(C('#ff5a6a'), .45), [k * .185, -.075, .215], [1, .6, .35], [0, k * .7, 0])); }
    H.push(...HAIR[L.hs](L.hair)); const hat = L.hat || 'none'; if (HATS[hat]) H.push(...HATS[hat]());
    if (L.scar) H.push(bx(.02, .11, .012, '#c0563a', [.17, -.09, .245], [0, .6, .5])); if (L.band) H.push(tor(.325, .022, '#ff5a5a', [0, .05, -.02], [0, 0, 0], [1, 1, 1.4]));
    if (L.stubble) H.push(sph(.16, C(L.skin).lerp(C('#3a3440'), .28), [0, -.16, .13], [1.15, .7, 1]));
    const hg = merge(H.map(g => g.index ? g.toNonIndexed() : g)); this.head = toonMesh(hg); this.headG = new T.Group(); this.headG.add(this.head); this.g.add(this.headG);
    // 顔
    const f = this.f = new T.Group(); this.headG.add(f); const mk = (geo, m = vmat) => { const o = new T.Mesh(geo, m); o.receiveShadow = false; f.add(o); return o; };
    if (L.robo) { this.wh = mk(merge([sph(.05, '#7df6ff', [.1, .03, .265], [1, 1.2, .25]), sph(.05, '#7df6ff', [-.1, .03, .265], [1, 1.2, .25])]), new T.MeshBasicMaterial({ color: L.robo > 1 ? '#ffb04a' : '#8ff4ff' })); this.pu = new T.Object3D(); this.br = []; }
    else {
      const w = []; for (const k of [-1, 1]) w.push(sph(.081, DARK, [k * .108, .025, .235], [.95, 1.18, .5]), sph(.074, '#ffffff', [k * .108, .025, .245], [.95, 1.18, .55])); if (L.lash) for (const k of [-1, 1]) w.push(cone(.022, .08, DARK, [k * .195, .09, .235], [0, 0, -k * .9])); this.wh = mk(merge(w));
      this.pu = mk(merge([-1, 1].flatMap(k => [sph(.041, DARK, [k * .1, .015, .283], [1, 1.25, .3]), sph(.014, '#ffffff', [k * .1 + .014, .04, .296], [1, 1, .4])])));
      this.br = [-1, 1].map(k => { const o = mk(part(new T.CapsuleGeometry(.0165, .085, 4, 8), L.hs === 'jii' || L.hs === 'god' ? L.hair : DARK, [0, 0, 0], [0, 0, 1.57])); o.position.set(k * .115, .145, .262); return o; });
      if (L.glass) mk(merge([-1, 1].flatMap(k => [tor(.096, .013, L.glass, [k * .112, .02, .29]), cyl(.009, .009, .26, L.glass, [k * .235, .04, .17], [1.57, 0, k * .25])]).concat(cyl(.01, .01, .04, L.glass, [0, .035, .305], [0, 0, 1.57]))));
    }
    this.mo = mk(merge([sph(.06, L.robo ? '#7df6ff' : '#7a2430', [0, 0, 0], [1, 1, .3]), sph(.036, '#ff8a8a', [0, -.025, .008], [1, .7, .3])])); this.mo.position.set(0, L.robo ? -.06 : -.125, .27);
    this.closed = mk(merge([-1, 1].map(k => part(new T.TorusGeometry(.055, .011, 5, 12, Math.PI), DARK, [k * .108, .03, .283], [0, k * .25, Math.PI])))); this.closed.visible = false;
    // 胴
    const t = L.top, wd = L.wide || 1, B = [rbox(.36 * wd, .46, .25 * (1 + (wd - 1) * .8), .1, t, [0, 0, 0])];
    if (L.btn) for (let i = 0; i < 4; i++) B.push(sph(.02, '#ffcf4a', [0, .13 - i * .09, .125], [1, 1, .5])); if (L.btn) B.push(cyl(.09, .1, .05, C(t).multiplyScalar(.7), [0, .235, .01]));
    if (L.collar) B.push(bx(.3, .012, .16, L.collar, [0, .2, -.09], [.5, 0, 0]), cone(.11, .16, L.collar, [.075, .15, .115], [Math.PI + .1, 0, .5], [1, 1, .3]), cone(.11, .16, L.collar, [-.075, .15, .115], [Math.PI + .1, 0, -.5], [1, 1, .3]), sph(.04, '#e23a5a', [0, .08, .14], [2, .8, .6]));
    if (L.skirt) B.push(part(new T.CylinderGeometry(.16, .27, .24, 18), L.skirt, [0, -.24, 0]));
    if (L.robe) B.push(part(new T.CylinderGeometry(.17, .3, .62, 20), L.robe, [0, -.42, 0])); if (L.sash) B.push(tor(.24, .035, L.sash, [0, 0, 0], [0, 0, .75], [.62, 1.1, .75]));
    if (L.stripe) for (const k of [-1, 1]) B.push(bx(.02, .4, .06, L.stripe, [k * .178 * wd, 0, 0])); if (L.stripe) B.push(bx(.014, .36, .01, '#ffffff', [0, .03, .126 * (1 + (wd - 1) * .8)]));
    if (L.tie || L.suit) B.push(bx(.14, .22, .012, '#ffffff', [0, .12, .125]), bx(.045, .2, .016, L.tie, [0, .09, .134]), sph(.028, L.tie, [0, .2, .135])); if (L.whistle) B.push(sph(.035, '#ffd24a', [0, .02, .17]), tor(.11, .008, '#ffffff', [0, .12, .11], [.2, 0, 0], [.8, 1, 1])); if (L.robo > 1) B.push(bx(.16, .1, .02, '#ff8a2a', [0, .05, .125]), sph(.03, '#4ad0ff', [.09, -.09, .125]));
    this.torso = toonMesh(merge(B.map(g => g.index ? g.toNonIndexed() : g))); this.g.add(this.torso);
    // 手足
    const sk = L.skin, sl = L.top, leg = L.skirt ? sk : L.bot, arm = (l, a, b, c) => ({ k: 1, a, b, c, rad: [.03, .07, .066, .062, .058, .056, .052, .062, .066, .04, .004].map(r => r * s), col: [sl, sl, sl, sl, sl, sl, sl, sk, sk, sk, sk] }), lg = (a, b, c) => ({ leg: 1, a, b, c, rad: [.05, .09, .085, .08, .075, .07, .07, .085, .09, .075, .005].map(r => r * s), col: [leg, leg, leg, leg, leg, leg, leg, L.shoe, L.shoe, L.shoe, L.shoe] });
    this.limbs = new Tubes([arm(1, 1, 5, 7), arm(0, 2, 6, 8), lg(3, 9, 11), lg(4, 10, 12)]); this.g.add(this.limbs.mesh);
    if (body.neck) { const R = 56; this.nk = new Tubes([{ rad: Array(R).fill(.09), col: Array.from({ length: R }, (_, i) => i < 3 ? '#ffffff' : L.skin) }], 12); this.g.add(this.nk.mesh); }
    this.headG.scale.setScalar(s * (L.big || 1)); this.torso.scale.setScalar(s); this.M = new T.Matrix4(); this.tq = new T.Quaternion(); this.v = [0, 1, 2, 3, 4].map(() => new T.Vector3());
  }
  mood(f) { this.face = f; }
  update(dt, neck) {
    const p = this.b.p, [X, Y, Z, w, h] = this.v, s = this.b.s, b = this.b;
    // 胴の向き
    const sx = (p[1].x + p[2].x) / 2, sy = (p[1].y + p[2].y) / 2, sz = (p[1].z + p[2].z) / 2, hx = (p[3].x + p[4].x) / 2, hy = (p[3].y + p[4].y) / 2, hz = (p[3].z + p[4].z) / 2;
    Y.set(sx - hx, sy - hy, sz - hz).normalize(); X.set(p[1].x - p[2].x + p[3].x - p[4].x, p[1].y - p[2].y + p[3].y - p[4].y, p[1].z - p[2].z + p[3].z - p[4].z); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y);
    this.torso.quaternion.setFromRotationMatrix(this.M.makeBasis(X, Y, Z)); this.torso.position.set((sx + hx) / 2, (sy + hy) / 2 + .0, (sz + hz) / 2); this.fwd = [Z.x, Z.y, Z.z];
    // 頭の向き
    const H = p[0]; h.set(H.x, H.y, H.z); const limp = b.m < .35;
    if (neck && !b.free) { const n = neck.p[neck.n - 3]; w.set(H.x - n.x, H.y - n.y, H.z - n.z).normalize().multiplyScalar(limp ? 1 : .3); if (!limp) w.y += 1; } else w.set(H.x - sx, H.y - sy, H.z - sz).normalize(); w.normalize();
    const l = this.look; if (limp) X.set(this.fwd[0], this.fwd[1], this.fwd[2]); else X.set(l.x, l.y, l.z); if (Math.abs(X.dot(w)) > .97) X.add(Z.set(.1, .3, .2)); X.addScaledVector(w, -X.dot(w)).normalize(); Z.crossVectors(w, X); this.tq.setFromRotationMatrix(this.M.makeBasis(Z, w, X)); this.headG.quaternion.slerp(this.tq, 1 - Math.exp(-dt * (limp ? 14 : 11))); this.headG.position.copy(h);
    if (neck) { const v = Math.hypot(H.x - H.px, H.y - H.py, H.z - H.pz) * 120, q = 1 + Math.min(.28, v * .018); this.sq += (q - this.sq) * Math.min(1, dt * 14); const k = s * (this.L.big || 1); this.headG.scale.set(k / Math.sqrt(this.sq), k * this.sq, k / Math.sqrt(this.sq)); }
    // 手足
    const F = this.fwd; for (const t of this.limbs.list) { const A = p[t.a], B = p[t.b], D = p[t.c], pts = []; if (t.leg) { for (let i = 0; i < 7; i++) pts.push(bez(A, B, D, i / 6)); let fx = F[0], fz = F[2]; const fl = Math.hypot(fx, fz) || 1; const e = pts[6]; for (let i = 1; i < 5; i++) pts.push([e[0] + fx / fl * .055 * i * s, e[1] - .01 * s, e[2] + fz / fl * .055 * i * s]); } else { for (let i = 0; i < 8; i++) pts.push(bez(A, B, D, i / 7)); const a = pts[6], e = pts[7], q = [e[0] - a[0], e[1] - a[1], e[2] - a[2]], n = Math.hypot(...q) || 1; for (const m of [.04, .08, .1]) pts.push([e[0] + q[0] / n * m * s, e[1] + q[1] / n * m * s, e[2] + q[2] / n * m * s]); } this.limbs.set(t, pts); } this.limbs.done();
    if (neck) { const q = neck.p, n = neck.n, t = this.nk.list[0], pts = [], len = neck.rest * (n - 1), rr = Math.max(.052, .105 / (1 + len * .16)); for (let i = 0; i < t.R; i++) { const f = i / (t.R - 1) * (n - 1), k = Math.min(n - 2, Math.floor(f)), u = f - k, a = q[Math.max(0, k - 1)], b1 = q[k], c = q[k + 1], d = q[Math.min(n - 1, k + 2)], cr = m => .5 * (2 * b1[m] + (c[m] - a[m]) * u + (2 * a[m] - 5 * b1[m] + 4 * c[m] - d[m]) * u * u + (3 * b1[m] - a[m] - 3 * c[m] + d[m]) * u * u * u); pts.push([cr('x'), cr('y'), cr('z')]); const e = Math.min(i, t.R - 1 - i) / 7; t.rad[i] = i < 3 ? .125 : rr + (.1 - rr) * Math.max(0, 1 - e) ** 2; } this.nk.set(t, pts); this.nk.done(); }
    this.faces(dt, limp);
  }
  faces(dt, limp) {
    const L = this.L, fc = limp ? 'ko' : this.face, m = this.mo, t = U.time.value; this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 4;
    const shut = fc === 'sleep' || fc === 'joy' || (fc === 'ko' && Math.sin(t * 9) > .2), bl = this.blink < 0 ? .08 : 1; this.wh.visible = this.pu.visible = !shut; this.closed.visible = shut && !L.robo; if (L.robo) this.wh.visible = true; this.closed.rotation.z = fc === 'joy' ? 0 : 0; this.closed.scale.y = fc === 'joy' ? -1 : 1; this.closed.position.y = fc === 'joy' ? .05 : 0;
    this.wh.scale.y = this.pu.scale.y = bl; const wide = fc === 'shock' ? 1.18 : 1; this.wh.scale.x = wide; this.pu.scale.x = fc === 'shock' ? 1.18 : 1;
    this.pu.position.x += (this.eye.x * .035 - this.pu.position.x) * .3; this.pu.position.y += (this.eye.y * .035 - this.pu.position.y) * .3; if (fc === 'ko') { this.pu.position.x = Math.sin(t * 20) * .03; this.pu.position.y = Math.cos(t * 20) * .03; }
    const ang = { angry: -.55, shock: .3, joy: .15, sweat: .35, sly: -.2 }[fc] ?? L.brow, up = { shock: .06, joy: .03, angry: -.02, sweat: .02 }[fc] || 0; this.br.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.z += (-ang * k * -1 * -1 - o.rotation.z) * .25; o.position.y += (.145 + up - o.position.y) * .25; });
    const [mx, my] = { normal: [.55, .14], angry: [1.15, .75 + Math.sin(t * 30) * .2], shock: [.6, 1], joy: [1.1, .9], sleep: [.35, .3 + Math.sin(t * 2) * .12], ko: [.8, 1.1], sly: [1, .22], sweat: [.8, .2], talk: [.6, .4 + Math.sin(t * 22) * .35] }[fc] || [.55, .14]; m.scale.x += (mx - m.scale.x) * .3; m.scale.y += (my - m.scale.y) * .3; m.scale.z = 1;
  }
  dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}

// ---- 画面効果：にじみ、ミニチュア風のぼけ、色調
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const o = { type: T.HalfFloatType, depthBuffer: false }; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (u, fs) => new T.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs, depthTest: false, depthWrite: false });
    this.mb = M({ t: { value: null }, d: { value: new T.Vector2() } }, 'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(min(c,vec3(6.)),1.);}');
    this.mf = M({ t: { value: null }, b: { value: null }, danger: { value: 0 }, tilt: { value: 1 }, glow: { value: .5 }, tint: { value: new T.Color(1, 1, 1) }, time: U.time, flash: { value: 0 } }, `varying vec2 v;uniform sampler2D t,b;uniform float danger,tilt,glow,time,flash;uniform vec3 tint;
      void main(){vec2 c=v-.5;float r=dot(c,c);vec3 bl=texture2D(b,v).rgb;vec3 s=texture2D(t,v).rgb;
      if(danger>.01){vec2 o=c*r*.02*danger;s.r=texture2D(t,v+o).r;s.b=texture2D(t,v-o).b;}
      float k=tilt*max(smoothstep(.86,1.1,v.y),smoothstep(.14,-.14,v.y));s=mix(s,bl,k*.8);
      s+=max(bl-.62,0.)*glow;s*=tint;s=s*1.06;s=s/(1.+max(s-.72,0.)*.55);
      float l=dot(s,vec3(.3,.59,.11));s=mix(vec3(l),s,1.13);
      s*=1.-r*.62;s=mix(s,s*vec3(1.25,.45,.42),danger*smoothstep(.08,.5,r)*(.75+.25*sin(time*9.)));s=mix(s,vec3(1.),flash);
      gl_FragColor=vec4(pow(max(s,0.),vec3(1./2.2)),1.);}`);
  }
  size(w, h) { this.rt.setSize(w, h); this.a.setSize(w >> 2, h >> 2); this.b.setSize(w >> 2, h >> 2); this.w = w >> 2; this.h = h >> 2; }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam); let src = this.rt; const u = this.mb.uniforms;
    for (let i = 0; i < 3; i++) { const k = 1 + i * 1.3; u.t.value = src.texture; u.d.value.set(k / this.w, 0); this.pass(this.mb, this.b); u.t.value = this.b.texture; u.d.value.set(0, k / this.h); this.pass(this.mb, this.a); src = this.a; }
    this.mf.uniforms.t.value = this.rt.texture; this.mf.uniforms.b.value = this.a.texture; this.pass(this.mf, null);
  }
}
// 描いた絵を素材にする
export function tex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } return t; }
