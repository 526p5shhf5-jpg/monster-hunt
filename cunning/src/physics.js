// 位置ベースのかんたん物理：人（13点）と箱（8点）。筋力 m を 0 にするとラグドールになる
export const N = { head: 0, shL: 1, shR: 2, hpL: 3, hpR: 4, elL: 5, elR: 6, haL: 7, haR: 8, knL: 9, knR: 10, ftL: 11, ftR: 12 };
export const STAND = [[0, 1.4, .02], [.17, 1.03, 0], [-.17, 1.03, 0], [.1, .63, 0], [-.1, .63, 0], [.27, .82, -.02], [-.27, .82, -.02], [.3, .58, .04], [-.3, .58, .04], [.11, .35, .04], [-.11, .35, .04], [.12, .07, 0], [-.12, .07, 0]];
const BONES = [[1, 2, 1], [3, 4, 1], [1, 3, 1], [2, 4, 1], [1, 4, 1], [2, 3, 1], [1, 5, 1], [2, 6, 1], [5, 7, 1], [6, 8, 1], [3, 9, 1], [4, 10, 1], [9, 11, 1], [10, 12, 1]];
const HB = [[0, 1, 1], [0, 2, 1], [0, 3, .15], [0, 4, .15]];
const RAD = [.3, .15, .15, .14, .14, .07, .07, .08, .08, .09, .09, .08, .08];
const KS = [120, 230, 230, 420, 420, 90, 90, 150, 150, 160, 160, 260, 260];
const pt = (x, y, z, r) => ({ x, y, z, px: x, py: y, pz: z, r, tx: x, ty: y, tz: z });
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const push = (p, vx, vy, vz, dt = 1 / 120) => { p.px -= vx * dt; p.py -= vy * dt; p.pz -= vz * dt; };

export class Body {
  constructor(s = 1, headR = .3, neck = false) {
    this.s = s; this.m = 1; this.limp = 0; this.x = 0; this.y = 0; this.z = 0; this.yaw = 0; this.neck = neck; this.free = false; this.stiff = 1; this.col = true;
    this.pose = STAND.map(p => p.slice());
    this.p = STAND.map((q, i) => pt(q[0] * s, q[1] * s, q[2] * s, (i ? RAD[i] : headR) * s));
    this.c = (neck ? BONES : BONES.concat(HB)).map(([a, b, k]) => ({ a: this.p[a], b: this.p[b], l: D(this.p[a], this.p[b]), k }));
  }
  target() { const s = this.s, c = Math.cos(this.yaw), n = Math.sin(this.yaw); this.p.forEach((p, i) => { const q = this.pose[i], x = q[0] * s, z = q[2] * s; p.tx = this.x + x * c + z * n; p.ty = this.y + q[1] * s; p.tz = this.z - x * n + z * c; }); }
  warp() { this.target(); this.limp = 0; this.m = 1; for (const p of this.p) { p.x = p.px = p.tx; p.y = p.py = p.ty; p.z = p.pz = p.tz; } }
  // 力をぬく。t 秒のあいだラグドール
  hit(vx, vy, vz, t = 1.5, up = 1) { this.limp = Math.max(this.limp, t); this.m = 0; this.p.forEach((p, i) => { const k = i < 3 ? 1.15 : i < 5 ? 1 : .7; push(p, vx * k + (Math.random() - .5) * 2, vy * k * up, vz * k + (Math.random() - .5) * 2); }); }
  force(dt, g) {
    if (this.limp > 0) { this.limp -= dt; this.m = 0; } else if (this.m < 1) this.m = Math.min(1, this.m + dt * .9);
    const m = this.m * this.m, dd = dt * dt;
    for (let i = 0; i < 13; i++) {
      if (!i && this.neck && !this.free) continue;
      const p = this.p[i], k = KS[i] * m * this.stiff, d = (3 + 11 * this.stiff) * m;
      let vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt, vz = (p.z - p.pz) / dt; const f = 1 - .25 * dt;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx * f * dt + ((p.tx - p.x) * k - vx * d) * dd; p.y += vy * f * dt + ((p.ty - p.y) * k - vy * d - g * (1 - m)) * dd; p.z += vz * f * dt + ((p.tz - p.z) * k - vz * d) * dd;
    }
  }
  solve() { for (const c of this.c) link(c.a, c.b, c.l, c.k * .5, c.k * .5); }
}
export function link(a, b, l, ka, kb) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.sqrt(x * x + y * y + z * z) || 1e-5, f = (d - l) / d; a.x += x * f * ka; a.y += y * f * ka; a.z += z * f * ka; b.x -= x * f * kb; b.y -= y * f * kb; b.z -= z * f * kb; }

// 首：根元から頭までの鎖
export class Neck {
  constructor(n = 18) { this.n = n; this.p = Array.from({ length: n }, () => pt(0, 1, 0, .1)); this.low = 0; this.rest = .02; }
  force(dt, base, head, slack, floor) {
    const n = this.n, d = D(base, head), dd = dt * dt, arch = Math.min(.55, d * .1);
    const ss = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    this.p.forEach((p, i) => {
      const t = i / (n - 1), vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt, vz = (p.z - p.pz) / dt;
      const hi = base.y + (head.y - base.y) * t + Math.sin(Math.PI * t) * arch, lo = .11 + (base.y - .11) * (1 - ss(0, .16, t)) + (head.y - .3 - .11) * ss(.84, 1, t);
      const tx = base.x + (head.x - base.x) * t, ty = hi + (lo - hi) * this.low, tz = base.z + (head.z - base.z) * t;
      const k = slack ? 0 : 55, c = slack ? .4 : 5;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx * dt + ((tx - p.x) * k - vx * c) * dd; p.y += vy * dt + ((ty - p.y) * (slack ? 0 : 90) - vy * c - (slack ? floor : 0)) * dd; p.z += vz * dt + ((tz - p.z) * k - vz * c) * dd;
    });
    this.rest = Math.max(.02, d * (slack ? 1.15 : 1.03) / (n - 1));
  }
  solve(base, head) {
    const p = this.p, n = this.n; for (let i = 1; i < n; i++) link(p[i - 1], p[i], this.rest, .5, .5);
    const a = p[0], b = p[n - 1]; a.x = base.x; a.y = base.y; a.z = base.z; b.x = head.x; b.y = head.y; b.z = head.z;
  }
}

// 箱（机・いす・チョークなど）。ぶつかるまでは home に固定
export class Box {
  constructor(hx, hy, hz, x, y, z, yaw = 0, loose = false) {
    this.h = [hx, hy, hz]; this.home = !loose; this.sleep = !loose; this.limp = 0; this.m = 1; this.p = []; this.c = [];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (let i = 0; i < 8; i++) { const a = i & 1 ? hx : -hx, b = i & 2 ? hy : -hy, d = i & 4 ? hz : -hz; this.p.push(pt(x + a * c + d * s, y + b, z - a * s + d * c, .02)); }
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) this.c.push([this.p[i], this.p[j], D(this.p[i], this.p[j])]);
    this.X = [1, 0, 0]; this.Y = [0, 1, 0]; this.Z = [0, 0, 1]; this.o = [x, y, z]; this.fit();
  }
  fit() {
    const p = this.p, ax = b => { let x = 0, y = 0, z = 0; for (let i = 0; i < 8; i++) { const s = i & b ? 1 : -1; x += p[i].x * s; y += p[i].y * s; z += p[i].z * s; } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
    const X = ax(1); let Y = ax(2); const d = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2]; Y = Y.map((v, i) => v - X[i] * d); const l = Math.hypot(...Y) || 1; Y = Y.map(v => v / l);
    this.X = X; this.Y = Y; this.Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    let x = 0, y = 0, z = 0; for (const q of p) { x += q.x; y += q.y; z += q.z; } this.o = [x / 8, y / 8, z / 8];
  }
  kick(vx, vy, vz, spin = 2, t = 2.4) { this.sleep = false; this.limp = Math.max(this.limp, t); this.m = 0; for (const p of this.p) push(p, vx + (Math.random() - .5) * spin, vy + (Math.random() - .5) * spin, vz + (Math.random() - .5) * spin); }
  force(dt, g) {
    if (this.sleep) return;
    if (this.home) { if (this.limp > 0) { this.limp -= dt; this.m = 0; } else this.m = Math.min(1, this.m + dt * .8); }
    const m = this.home ? this.m * this.m : 0, dd = dt * dt; let e = 0;
    for (const p of this.p) {
      const vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt, vz = (p.z - p.pz) / dt, k = 120 * m, d = 16 * m + .3;
      p.px = p.x; p.py = p.y; p.pz = p.z;
      p.x += vx * dt + ((p.tx - p.x) * k - vx * d) * dd; p.y += vy * dt + ((p.ty - p.y) * k - vy * d - g * (1 - m)) * dd; p.z += vz * dt + ((p.tz - p.z) * k - vz * d) * dd;
      e += Math.abs(p.x - p.tx) + Math.abs(p.y - p.ty) + Math.abs(p.z - p.tz);
    }
    if (this.home && this.m === 1 && e < .02) { this.sleep = true; for (const p of this.p) { p.x = p.px = p.tx; p.y = p.py = p.ty; p.z = p.pz = p.tz; } }
  }
  solve() { if (!this.sleep) for (const [a, b, l] of this.c) link(a, b, l, .5, .5); }
}

export class World {
  constructor() { this.bodies = []; this.boxes = []; this.g = 14; this.W = 5.2; this.zf = -6.4; this.zb = 7; this.open = false; this.outY = -6; this.onBump = null; this.pads = []; }
  ground(p) { return p.x < -this.W - .2 && this.open ? this.outY : 0; }
  wall(p, bounce) {
    const f = this.ground(p) + p.r;
    if (p.y < f) { const vy = p.y - p.py; p.y = f; p.py = f + Math.max(0, -vy) * -bounce; const k = this.open && p.x < -this.W ? .045 : .22; p.px += (p.x - p.px) * k; p.pz += (p.z - p.pz) * k; }
    const w = this.W - p.r * .6; if (p.x > w) { p.x = w; p.px = w + (p.x - p.px) * .4; } if (!this.open && p.x < -w) { p.x = -w; p.px = -w + (p.x - p.px) * .4; }
    if (p.x > -this.W - 1 || !this.open) { if (p.z < this.zf + p.r) { p.z = this.zf + p.r; } if (p.z > this.zb) p.z = this.zb; }
  }
  // 点と箱
  pb(p, b, soft) {
    const o = b.o, h = b.h, dx = p.x - o[0], dy = p.y - o[1], dz = p.z - o[2], R = p.r + Math.max(h[0], h[1], h[2]) * 1.75; if (dx * dx + dy * dy + dz * dz > R * R) return;
    const l = [b.X, b.Y, b.Z].map(a => a[0] * dx + a[1] * dy + a[2] * dz); let bi = -1, bd = 1e9; for (let i = 0; i < 3; i++) { const q = h[i] + p.r * .8 - Math.abs(l[i]); if (q <= 0) return; if (q < bd) { bd = q; bi = i; } }
    const a = [b.X, b.Y, b.Z][bi], s = Math.sign(l[bi]) || 1, nx = a[0] * s, ny = a[1] * s, nz = a[2] * s, v = -((p.x - p.px) * nx + (p.y - p.py) * ny + (p.z - p.pz) * nz) * 120;
    if (b.sleep && v > 4.5 && soft !== 2) { b.kick(-nx * v * .35, 1 + v * .12, -nz * v * .35, 3); this.onBump && this.onBump('box', v, p, b); }
    const k = b.sleep ? 1 : .75; p.x += nx * bd * k; p.y += ny * bd * k; p.z += nz * bd * k;
    if (!b.sleep) for (const q of b.p) { q.x -= nx * bd * .2; q.y -= ny * bd * .2; q.z -= nz * bd * .2; }
  }
  pp(a, b, wa, wb) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, r = a.r + b.r, d2 = x * x + y * y + z * z; if (d2 >= r * r || d2 < 1e-9) return 0; const d = Math.sqrt(d2), f = (r - d) / d; a.x -= x * f * wa; a.y -= y * f * wa; a.z -= z * f * wa; b.x += x * f * wb; b.y += y * f * wb; b.z += z * f * wb; return r - d; }
}
