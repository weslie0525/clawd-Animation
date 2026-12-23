// 合成配乐 + 音效，写出 44.1kHz 立体声 wav。不用任何采样素材，也不用装包。
//   node make-audio.js                       -> audio.wav
//   node make-audio.js gallery-timeline.js   -> gallery.wav
//   node make-audio.js ../examples/button/timeline.js   -> 别的目录也行，wav 写在那个 timeline 旁边
const fs = require('fs'), path = require('path');
const FILE = path.resolve(__dirname, process.argv[2] || 'timeline.js'), TL = require(FILE);

const SR = 44100, N = Math.ceil(SR * TL.DUR), TAU = Math.PI * 2;
const bus = () => [new Float32Array(N), new Float32Array(N)];
const D = bus(), M = bus(), S = bus();     // D：和弦贝斯（会被底鼓压一下）；M：鼓；S：音效
let seed = 12345;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);                          // MIDI 音高 → 频率
const env = (x, a, d) => x < a ? x / a : Math.exp(-(x - a) * d);              // a 秒起音，之后按 d 的速度衰减

// 往某条总线上叠一个声音：fn(x) 返回第 x 秒的波形，pan 是左右位置 -1 ~ 1
function add(b, t0, dur, fn, gain = 1, pan = 0) {
  const s0 = Math.round(t0 * SR), n = Math.round(dur * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  for (let i = 0; i < n; i++) { const j = s0 + i, v = fn(i / SR); if (j < 0) continue; if (j >= N) break; b[0][j] += v * gl; b[1][j] += v * gr; }
}
// 从 f0 滑到 f1 的振荡器。必须累加相位，直接 sin(2πf(t)t) 会跑调
function osc(f0, f1, dur, wave = 'sine') {
  let ph = 0;
  return x => {
    ph += TAU * f0 * Math.pow(f1 / f0, Math.min(x / dur, 1)) / SR;
    if (wave === 'sq') return Math.sin(ph) + Math.sin(3 * ph) / 3 + Math.sin(5 * ph) / 5;
    if (wave === 'saw') return [1, 2, 3, 4, 5].reduce((s, h) => s + Math.sin(h * ph) / h, 0);
    return Math.sin(ph);
  };
}
const lowNoise = c => { let y = 0; return () => (y += c * (noise() - y)); };                    // 闷的噪声：风声、鼾声
const highNoise = () => { let p = 0; return () => { const n = noise(), v = n - p; p = n; return v; }; };   // 亮的噪声：镲片、撕胶带

// ---------- 乐器 ----------
const pluck = (b, t, m, g, pan = 0) => { const f = mtof(m); add(b, t, 0.5, x => (Math.sin(TAU * f * x) + 0.5 * Math.sin(TAU * 2 * f * x) * Math.exp(-x * 20) + 0.2 * Math.sin(TAU * 3 * f * x) * Math.exp(-x * 30)) * env(x, 0.002, 9), g, pan); };
const bass = (b, t, m, dur, g) => { const f = mtof(m), o = osc(f, f, 1, 'saw'); add(b, t, dur + 0.05, x => (o(x) * 0.5 + Math.sin(TAU * f * x)) * Math.min(1, x / 0.005) * (x > dur ? Math.exp(-(x - dur) * 40) : 1) * Math.exp(-x * 2), g); };
const pad = (b, t, ms, dur, g) => ms.forEach((m, k) => { const f = mtof(m); add(b, t, dur + 0.6, x => (Math.sin(TAU * f * x) + 0.6 * Math.sin(TAU * f * 1.006 * x)) * Math.min(1, x / 0.3) * (x > dur ? Math.max(0, 1 - (x - dur) / 0.6) : 1) * 0.5, g / ms.length, (k - 1) * 0.4); });
const lead = (b, t, m, len, g) => { const o = osc(mtof(m), mtof(m), 1, 'saw'); add(b, t, len + 0.15, x => o(x) * Math.min(1, x / 0.01) * (x > len ? Math.exp(-(x - len) * 25) : 1), g, 0.1); };
const kick = (b, t, g) => { let ph = 0; add(b, t, 0.45, x => { ph += TAU * (48 + 110 * Math.exp(-x * 28)) / SR; return Math.sin(ph) * Math.exp(-x * 7) * 1.2; }, g); };
const clap = (b, t, g) => { const n = highNoise(); add(b, t, 0.25, x => n() * (Math.exp(-x * 24) + 0.6 * Math.exp(-Math.abs(x - 0.012) * 400)), g, -0.05); };
const hat = (b, t, g) => { const n = highNoise(); add(b, t, 0.06, x => n() * Math.exp(-x * 70), g, 0.3); };
const crash = (b, t, g) => { const n = highNoise(); add(b, t, 2.2, x => n() * Math.exp(-x * 2.2), g); };

// ---------- 编曲：C - G - Am - F，一小节一个和弦；TL.groove 决定哪些乐器进来 ----------
const B = TL.B, BAR = 4 * B;
const PROG = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]], ROOT = [48, 43, 45, 41], ARP = [0, 1, 2, 1, 0, 2, 1, 2];
const LEAD = [79, 0, 76, 79, 81, 79, 76, 0, 74, 0, 74, 76, 79, 0, 74, 0, 72, 0, 76, 0, 79, 81, 84, 81, 77, 76, 74, 0, 72, 0, 0, 0];
for (let bar = 0; bar * BAR < TL.DUR; bar++) {
  const t0 = bar * BAR, i = bar % 4, ch = PROG[i];
  pad(D, t0, ch, BAR, 0.2);
  for (let e = 0; e < 8; e++) {
    const t = t0 + e * B / 2, g = TL.groove(t);
    pluck(D, t, ch[ARP[e]] + 12 + (e >= 4 ? 12 : 0), 0.06 + 0.12 * g, e % 2 ? 0.35 : -0.35);
    if (g > 0.4 && e % 2) bass(D, t, ROOT[i], B * 0.42, 0.3);                 // 贝斯踩反拍，和底鼓错开
    if (g > 0.9 && LEAD[i * 8 + e]) lead(D, t, LEAD[i * 8 + e], B * 0.42, 0.027);
  }
  for (let bt = 0; bt < 4; bt++) {
    const t = t0 + bt * B, g = TL.groove(t); if (g <= 0.3) continue;
    if (g > 0.6 || bt % 2 === 0) kick(M, t, g * 0.9);
    if (g > 0.6 ? bt % 2 : bt === 2) clap(M, t, g * 0.4);
    hat(M, t + B / 2, g * 0.25);
  }
}

// ---------- 音效 ----------
const SFX = {
  pop: t => { const o = osc(1100, 420, 0.08); add(S, t, 0.14, x => o(x) * env(x, 0.002, 30), 0.18); },
  send: t => { const o = osc(500, 1300, 0.12); add(S, t, 0.16, x => o(x) * env(x, 0.002, 18), 0.16, 0.3); },
  ding: t => [88, 95].forEach((m, i) => pluck(S, t + i * 0.09, m, 0.22)),
  note: (t, i = 0) => [72, 76, 79].slice(0, i + 1).forEach(m => pluck(S, t, m, 0.25)),
  tada: t => { [72, 76, 79, 84].forEach((m, i) => { pluck(S, t + i * 0.07, m, 0.18, (i - 1.5) * 0.3); lead(S, t + i * 0.07, m, 0.25, 0.05); }); crash(S, t, 0.05); },
  click: t => [0, 0.09].forEach((d, i) => { const n = highNoise(); add(S, t + d, 0.05, x => (n() * 0.6 + Math.sin(TAU * (i ? 2400 : 1600) * x)) * env(x, 0.0005, 120), 0.35); }),
  tick: t => { const n = highNoise(); add(S, t, 0.03, x => (n() * 0.5 + Math.sin(TAU * 3200 * x)) * env(x, 0.0005, 260), 0.22, -0.3); },
  step: t => { const o = osc(140, 90, 0.1); add(S, t, 0.15, x => o(x) * env(x, 0.003, 25), 0.18); },
  hop: t => { const o = osc(300, 820, 0.18); add(S, t, 0.2, x => o(x) * env(x, 0.005, 12), 0.22); },
  land: t => { const o = osc(150, 55, 0.15), n = lowNoise(0.3); add(S, t, 0.25, x => (o(x) + n() * 0.3) * env(x, 0.002, 22), 0.4); },
  boing: t => { let ph = 0; add(S, t, 0.5, x => { ph += TAU * (220 + 160 * Math.sin(x * 38) * Math.exp(-x * 5)) / SR; return Math.sin(ph) * env(x, 0.003, 6); }, 0.25); },
  bonk: t => { const o = osc(260, 120, 0.12), n = lowNoise(0.35); add(S, t, 0.25, x => (o(x) + n() * 0.6) * env(x, 0.001, 18), 0.4); SFX.boing(t + 0.05); },
  slide: (t, len = 0.5) => { let ph = 0; add(S, t, len, x => { ph += TAU * 1500 * Math.pow(0.25, x / len) / SR; return Math.sin(ph) * Math.min(1, x / 0.05) * Math.min(1, (len - x) / 0.1); }, 0.08); },
  stamp: t => { const o = osc(220, 50, 0.3), n = lowNoise(0.25); add(S, t, 0.6, x => (o(x) * 1.2 + n() * 0.8) * env(x, 0.002, 8), 0.55); crash(S, t, 0.08); },
  stampbig: t => { SFX.stamp(t); kick(S, t, 0.8); crash(S, t, 0.15); },
  whoosh: t => { const n = lowNoise(0.06); add(S, t, 0.8, x => n() * 3 * Math.sin(Math.PI * x / 0.8), 0.5); },
  riser: (t, len = 0.5) => { const n = lowNoise(0.05), o = osc(200, 1400, len, 'saw'); add(S, t, len, x => (n() * 2.5 + o(x) * 0.12) * Math.pow(x / len, 2.2), 0.35); },
  impact: t => { kick(S, t, 0.9); const n = lowNoise(0.4); add(S, t, 1.2, x => n() * env(x, 0.002, 4), 0.3); crash(S, t, 0.22); },
  tape: t => { const n = highNoise(); add(S, t, 0.8, x => n() * (0.6 + 0.4 * Math.sin(x * 220)) * env(x, 0.01, 4), 0.3); },
  tvoff: t => { const o = osc(2400, 60, 0.6); add(S, t, 0.7, x => o(x) * env(x, 0.002, 4), 0.14); const n = highNoise(); add(S, t + 0.5, 0.12, x => n() * env(x, 0.001, 50), 0.3); },
  buzzer: t => { const o = osc(110, 98, 0.6, 'sq'); add(S, t, 0.65, x => o(x) * Math.min(1, x / 0.01) * (x > 0.55 ? Math.exp(-(x - 0.55) * 60) : 1), 0.16); },
  // 打呼噜 = 闷噪声 × 一次呼吸的包络 × 32Hz 的抖动
  snore: t => { const n = lowNoise(0.04); add(S, t, 1.0, x => n() * 4 * Math.pow(Math.sin(Math.PI * x), 2) * (0.6 + 0.4 * Math.sin(TAU * 32 * x)), 0.3); },
};
TL.CUES.forEach(([t, name, arg]) => { if (!SFX[name]) throw new Error('未知音效 ' + name); SFX[name](t, arg); });

// ---------- 混音 ----------
const out = bus(); let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR, g = TL.groove(t), duck = g > 0.3 ? 1 - 0.6 * g * Math.exp(-(t % B) * 12) : 1;   // 每拍开头把和弦压低一下，有“呼吸感”
  const master = Math.min(1, (TL.DUR - t) / 0.8);
  for (let c = 0; c < 2; c++) { out[c][i] = Math.tanh((D[c][i] * duck * 0.7 + M[c][i] * 0.6 + S[c][i]) * master); peak = Math.max(peak, Math.abs(out[c][i])); }
}
const norm = 0.92 / peak, buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) buf.writeInt16LE(Math.round(out[c][i] * norm * 32767), 44 + i * 4 + c * 2);
fs.writeFileSync(path.join(path.dirname(FILE), TL.AUDIO), buf);
console.log(`${TL.AUDIO} 已生成：${TL.DUR}s，${TL.CUES.length} 个音效`);
