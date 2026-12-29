// すべてその場で合成する音
let ac, master, mus, sfx, nb, next = 0, step = 0, timer; export const A = { bgm: .55, se: .8, danger: 0, mode: 'menu', key: 0 };
export function initAudio() {
  if (ac) { ac.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; ac = new X(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master);
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; vol(); next = ac.currentTime + .1; timer = setInterval(sched, 60);
  document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
}
export const vol = () => { if (ac) { mus.gain.value = A.bgm * .5; sfx.gain.value = A.se * .9; } };
const F = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(t, f, d, ty = 'sine', g = .2, f2, out = sfx, at = .005, lp) { const o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a); if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; a.connect(q); q.connect(out); } else a.connect(out); o.start(t); o.stop(t + d + .02); return o; }
function noise(t, d, g, f, q = 1, ty = 'bandpass', f2, out = sfx) { const s = ac.createBufferSource(), a = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = ty; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(a); a.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
// 忍び足のジャズ風。16分×32の2小節
const BASS = [45, 0, 0, 52, 0, 0, 51, 0, 50, 0, 0, 45, 0, 0, 44, 0, 43, 0, 0, 50, 0, 0, 49, 0, 41, 0, 0, 40, 0, 44, 0, 0], MEL = [[69, 0, 0, 72, 0, 71, 0, 69, 0, 0, 0, 0, 64, 0, 0, 0, 67, 0, 0, 70, 0, 69, 0, 67, 0, 0, 65, 0, 64, 0, 0, 0], [0, 0, 76, 0, 75, 0, 76, 0, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0, 74, 0, 73, 0, 74, 0, 0, 0, 68, 0, 71, 0, 0, 0], Array(32).fill(0)];
function sched() {
  if (ac.state !== 'running') { next = ac.currentTime + .05; return; } if (next < ac.currentTime - .3) next = ac.currentTime + .02;
  while (next < ac.currentTime + .2) {
    const m = A.mode, i = step % 32, bar = Math.floor(step / 32), dg = A.danger, k = A.key, sp = (m === 'fly' ? .1 : m === 'menu' ? .135 : .128 - dg * .03), sw = step % 2 ? .3 : 0, t = next + sp * sw;
    if (m !== 'off') {
      const b = BASS[i]; if (b) { tone(t, F(b + k), .26, 'triangle', .5, 0, mus, .004, 700); tone(t, F(b + k + 12), .1, 'sine', .14, 0, mus); }
      if (i % 8 === 4) noise(t, .09, .13, 1900, 2, 'bandpass', 0, mus); if (i % 4 === 2) noise(t, .035, .05, 8000, 1, 'highpass', 0, mus); if (m === 'fly' && i % 4 === 0) tone(t, 120, .16, 'sine', .6, 45, mus);
      const n = MEL[m === 'menu' || m === 'fly' ? bar % 2 : bar % 3][i]; if (n) { tone(t, F(n + k), .22, 'triangle', .13, 0, mus, .012, 2200); tone(t, F(n + k + .08), .17, 'square', .022, 0, mus, .012, 1800); }
      if (dg > .25 && i % 2 === 0) tone(t, F(81 + k + (i % 4 ? 1 : 0)), .07, 'sawtooth', .05 * dg, 0, mus, .003, 3500); if (dg > .5 && i % 8 === 0) tone(t, 62, .2, 'sine', .55 * dg, 40, mus);
    }
    next += sp; step++;
  }
}
const S = {
  tap: t => tone(t, 900, .05, 'sine', .15, 1300), boing: t => { const o = tone(t, 170, .5, 'triangle', .26, 330), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 17; g.gain.value = 60; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + .5); },
  stretch: t => tone(t, 230, .18, 'sine', .1, 420), snap: t => { tone(t, 1000, .16, 'sawtooth', .12, 160, sfx, .003, 2600); noise(t, .1, .2, 2600, 1, 'bandpass', 700); }, bonk: (t, v = 1) => { tone(t, 260, .16, 'sine', .5 * v, 90); noise(t, .06, .4 * v, 900, 1); tone(t, 1240, .12, 'triangle', .07 * v, 900); },
  read: t => { tone(t, 880, .09, 'triangle', .2); tone(t + .07, 1318, .16, 'triangle', .2); }, scan: t => tone(t, 1500, .025, 'square', .025), write: t => { for (let i = 0; i < 4; i++) noise(t + i * .055, .045, .16, 3000 + Math.random() * 1500, 3); }, huh: t => { tone(t, 300, .12, 'square', .08, 420, sfx, .01, 1200); tone(t + .13, 420, .18, 'square', .08, 620, sfx, .01, 1200); },
  shout: t => { for (let i = 0; i < 3; i++) { const o = tone(t + i * .1, 190 - i * 14, .13, 'sawtooth', .28, 150, sfx, .01, 1500); } noise(t, .3, .12, 700, 2); }, caught: t => { [57, 60, 63, 66].forEach(n => tone(t, F(n), .5, 'sawtooth', .1, 0, sfx, .004, 2400)); }, throw: t => noise(t, .16, .25, 900, 2, 'bandpass', 3200),
  hit: t => { tone(t, 150, .25, 'square', .35, 45, sfx, .002, 900); noise(t, .18, .5, 1800, .7); }, crash: t => { noise(t, .5, .5, 700, .6); for (let i = 0; i < 4; i++) tone(t + i * .06 + Math.random() * .03, 200 + Math.random() * 300, .12, 'square', .12, 90, sfx, .002, 1200); }, glass: t => { for (let i = 0; i < 14; i++) tone(t + Math.random() * .4, 2200 + Math.random() * 3600, .22, 'triangle', .09); noise(t, .5, .45, 5200, .6, 'highpass'); },
  gas: t => { const o = tone(t, 95, 1.1, 'sawtooth', .5, 55, sfx, .02, 520), l = ac.createOscillator(), g = ac.createGain(); l.type = 'square'; l.frequency.setValueAtTime(34, t); l.frequency.linearRampToValueAtTime(13, t + 1.1); g.gain.value = 26; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + 1.1); }, ring: t => { for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) tone(t + k * .6 + i * .07, i % 2 ? 1050 : 1320, .07, 'square', .07); },
  just: t => [76, 81, 88].forEach((n, i) => tone(t + i * .05, F(n), .25, 'triangle', .2)), slip: t => tone(t, 500, .35, 'sine', .25, 1700), bell: t => { [76, 72, 74, 67, 67, 74, 76, 72].forEach((n, i) => { tone(t + i * .42 + (i > 3 ? .4 : 0), F(n), .9, 'sine', .2); tone(t + i * .42 + (i > 3 ? .4 : 0), F(n + 12), .5, 'sine', .05); }); },
  maru: t => { tone(t, F(84), .3, 'triangle', .22); tone(t + .07, F(88), .3, 'triangle', .18); }, batsu: t => { tone(t, 150, .2, 'square', .14, 0, sfx, .004, 900); tone(t + .1, 130, .22, 'square', .14, 0, sfx, .004, 900); }, win: t => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { tone(t + i * .08, F(n), .5, 'triangle', .2); tone(t + i * .08, F(n - 12), .4, 'square', .04, 0, sfx, .01, 1500); }), lose: t => [64, 63, 62, 57].forEach((n, i) => tone(t + i * .26, F(n), .4, 'triangle', .24, F(n - (i === 3 ? 5 : .3)))),
  coin: t => { tone(t, F(83), .08, 'square', .07); tone(t + .07, F(88), .28, 'square', .07); }, punch: t => { tone(t, 90, .6, 'sine', .9, 28); noise(t, .35, .8, 1200, .5); tone(t, 700, .2, 'square', .16, 60, sfx, .002, 1600); }, tick: t => tone(t, 1900, .03, 'square', .06), pad: t => tone(t, 190, .4, 'triangle', .4, 720), wake: t => tone(t, 380, .35, 'sawtooth', .16, 820, sfx, .02, 1800),
};
export function se(n, v) { if (ac && ac.state === 'running') try { S[n](ac.currentTime, v); } catch (e) { } }
// もごもご声
export function voice(p = 1, n = 4) { if (!ac || ac.state !== 'running') return; for (let i = 0; i < n; i++) { const t = ac.currentTime + i * .085, f = (150 + Math.random() * 70) * p, o = tone(t, f, .09, 'sawtooth', .16, f * (.85 + Math.random() * .3), sfx, .012, 700 + Math.random() * 1200); } }
