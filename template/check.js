// 自动检查时间轴。看不到画面也能发现大部分问题，改完 timeline.js 就跑一次。
//   node check.js                                   检查本目录的 timeline.js
//   node check.js ../examples/button/timeline.js    检查别的
// ✗ 是一定要改的错误（退出码 1），! 是建议，看一眼再决定。
const fs = require('fs'), path = require('path'), vm = require('vm');
const FILE = path.resolve(__dirname, process.argv[2] || 'timeline.js'), TL = require(FILE);
const errs = new Set(), warns = new Set(), err = s => errs.add(s), warn = s => warns.add(s), f = n => +(+n).toFixed(2);
const read = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
const done = () => {
  errs.forEach(s => console.log('✗ ' + s)); warns.forEach(s => console.log('! ' + s));
  console.log(errs.size ? `\n${errs.size} 个错误，${warns.size} 条建议。先改错误。` : `✓ 没有错误，${warns.size} 条建议。`); process.exit(errs.size ? 1 : 0);
};

// ---------- 1 必填项和格式 ----------
['W', 'H', 'DUR', 'B', 'AUDIO', 'CAM', 'CLAWD', 'CUES', 'groove'].forEach(k => { if (TL[k] === undefined) err(`TL.${k} 没有写`); });
if (errs.size) done();
const MODES = ['hold', 'walk', 'run', 'hop', 'drop', 'ride'];
const table = (name, nums) => (TL[name] || []).forEach((r, i, A) => {
  if (!Array.isArray(r) || r.slice(0, nums).some(v => typeof v !== 'number' || !Number.isFinite(v)) || r.length < nums) return err(`TL.${name} 第 ${i + 1} 条格式不对，前 ${nums} 个必须是数字：${JSON.stringify(r)}`);
  if (i && r[0] < A[i - 1][0]) err(`TL.${name} 第 ${i + 1} 条时间倒退了：${A[i - 1][0]} 后面是 ${r[0]}`);
});
table('CAM', 4); table('CLAWD', 4); table('SHAKE', 2); table('GROOVE', 2);
[...(TL.SAY || []), ...(TL.PCSAY || [])].forEach(r => { if (typeof r[2] !== 'string' || !(r[1] > r[0])) err(`台词格式应该是 [开始, 结束, 内容]，而且结束要晚于开始：${JSON.stringify(r)}`); });
(TL.PCSAY || []).forEach(r => { if (typeof r[3] !== 'number' || typeof r[4] !== 'number') err(`TL.PCSAY 必须写气泡坐标：${JSON.stringify(r)}`); });
if (errs.size) done();

// ---------- 2 走位 ----------
const K = TL.CLAWD, beat = t => Math.abs(t / (TL.B / 2) - Math.round(t / (TL.B / 2))) < 0.02;
K.forEach((b, i) => {
  if (!MODES.includes(b[4])) return err(`TL.CLAWD 第 ${i + 1} 条的到达方式 “${b[4]}” 不存在，只能是 ${MODES.join(' / ')}`);
  if (!i) return; const a = K[i - 1], dt = b[0] - a[0], d = Math.hypot(b[1] - a[1], b[2] - a[2]); if (!dt) return;
  if (b[4] === 'hold' && d > 1) err(`${b[0]}s：到达方式是 hold，位置却变了 ${f(d)} 像素，Clawd 会瞬移。改成 walk / run / hop，或者把坐标写成和上一条一样`);
  if (b[4] !== 'hold' && b[4] !== 'hop' && d < 1) warn(`${a[0]}–${b[0]}s：${b[4]} 但位置没变，会原地踏步。想停着就写 hold`);
  if ((b[4] === 'walk' || b[4] === 'run') && Math.abs(b[2] - a[2]) > 1) warn(`${a[0]}–${b[0]}s：${b[4]} 时 y 也变了，会斜着飘。上下移动用 hop / drop`);
  if (b[4] === 'walk' && d / dt > 700) warn(`${a[0]}–${b[0]}s：走路每秒 ${f(d / dt)} 像素，太快，改用 run 或者多给点时间`);
  if (b[4] === 'run' && d / dt > 1500) warn(`${a[0]}–${b[0]}s：跑步每秒 ${f(d / dt)} 像素，太快`);
  if (b[4] === 'hop' && (dt < 0.2 || dt > 0.9)) warn(`${a[0]}–${b[0]}s：一跳用了 ${f(dt)} 秒，0.4 ~ 0.7 秒比较自然`);
  if ((b[4] === 'hop' || b[4] === 'drop') && !beat(b[0])) warn(`${b[0]}s 落地没有卡在拍子上（一拍 ${f(TL.B)} 秒），挪到 ${f(Math.round(b[0] / (TL.B / 2)) * TL.B / 2)}`);
  if (b[4] === 'hold' && dt > 4) warn(`${a[0]}–${b[0]}s：Clawd 站着 ${f(dt)} 秒没动，中间给它加点事做`);
});

// ---------- 3 转场、音效 ----------
const TYPES = [...read('engine.js').matchAll(/case '(\w+)': \{/g)].map(m => m[1]), SFX = [...read('make-audio.js').split('const SFX = {')[1].split('\n};')[0].matchAll(/^  (\w+): /gm)].map(m => m[1]);
const cut = (A, t) => A.some((r, i) => i && r[0] === t && A[i - 1][0] === t);
(TL.TRANS || []).forEach(([b, type, d0, d1, x, y], i, A) => {
  if (!TYPES.includes(type)) return err(`${b}s 的转场 “${type}” 不存在，只能是 ${TYPES.join(' / ')}`);
  if (!(d0 > 0) || !(d1 > 0)) return err(`${b}s 的转场要写“提前多久”和“之后多久”，都大于 0`);
  if (b - d0 < 0 || b + d1 > TL.DUR) err(`${b}s 的转场超出了片长`);
  if (i && b - d0 < A[i - 1][0] + A[i - 1][3]) err(`${b}s 的转场和上一个转场重叠了`);
  if (/^zoom/.test(type)) { if (!cut(TL.CAM, b)) err(`${b}s 是 ${type}，TL.CAM 里要把 ${b} 写两次（硬切到新地方）`); if (!cut(K, b)) err(`${b}s 是 ${type}，TL.CLAWD 里要把 ${b} 写两次`); if (x === undefined || y === undefined) warn(`${b}s 的 ${type} 没写钻进哪里，会以画面中心为准`); }
});
TL.CUES.forEach(([t, name]) => {
  if (!SFX.includes(name)) err(`${f(t)}s 的音效 “${name}” 不存在，现有：${SFX.join(' ')}`);
  if (!Number.isFinite(t) || t < 0 || t > TL.DUR) err(`音效 “${name}” 的时间 ${t} 不在 0 ~ ${TL.DUR} 之间`);
});
[['CAM', TL.CAM], ['CLAWD', K]].forEach(([n, A]) => { if (A[A.length - 1][0] > TL.DUR) warn(`TL.${n} 最后一条是 ${A[A.length - 1][0]}s，超过片长 ${TL.DUR}s，后面的看不到`); });
if (errs.size) done();

// ---------- 4 用真正的引擎算位置：出画、大小、镜头 ----------
const canvas = () => ({ getContext: () => ({}) }), box = { TL, document: { getElementById: canvas, createElement: canvas }, addEventListener() {}, console };
vm.createContext(box); vm.runInContext(read('clawd.js') + read('engine.js') + '\nthis.api = { clawdPos, camAt, project };', box);
const { clawdPos, camAt, project } = box.api, inTrans = t => (TL.TRANS || []).some(([b, , d0, d1]) => t >= b - d0 && t < b + d1);
const span = (test, min, msg) => { let s = null; for (let t = 0; t <= TL.DUR + 0.05; t += 0.05) { const bad = t <= TL.DUR && test(t); if (bad && s === null) s = t; if (!bad && s !== null) { if (t - s >= min) msg(f(s), f(t)); s = null; } } };
span(t => { if (inTrans(t)) return false; const c = camAt(t), p = clawdPos(t), [x, y] = project(p.x, p.y - 4.5 * p.u, c); return x < 60 || x > TL.W - 60 || y < 50 || y > TL.H - 50; }, 0.6, (a, b) => warn(`${a}–${b}s：Clawd 在画面外面。检查 TL.CAM 有没有跟上`));
span(t => clawdPos(t).u * 9 * camAt(t).z < 80, 1, (a, b) => warn(`${a}–${b}s：Clawd 在画面里不到 80 像素高，太小了，镜头推近一点`));
const camKey = t => { const i = TL.CAM.findIndex(k => k[0] > t); return i > 0 ? [TL.CAM[i - 1], TL.CAM[i]] : null; };
span(t => { const s = camKey(t); return !s || (Math.hypot(s[1][1] - s[0][1], s[1][2] - s[0][2]) < 8 && Math.abs(s[1][3] - s[0][3]) < 0.02); }, 2.5, (a, b) => warn(`${a}–${b}s：镜头几乎没动，像 PPT。给前后两个关键帧加 30 ~ 60 像素的差别，或者慢慢推近`));

// ---------- 5 台词 ----------
const width = (s, size) => [...s].reduce((w, c) => w + (c.charCodeAt(0) > 255 ? 1 : 0.56) * size, 0);
const lines = [...(TL.SAY || []).map(r => [r, false]), ...(TL.PCSAY || []).map(r => [r, true])].sort((a, b) => a[0][0] - b[0][0]);
lines.forEach(([[a, b, s, x, y], pc], i) => {
  const n = [...s].length, need = n / 24 + (n > 8 ? 1 : 0.6), tag = `${a}s 的台词“${s}”`;
  if (b - a < need) warn(`${tag}只显示 ${f(b - a)} 秒，读不完，至少 ${f(need)} 秒`);
  if (n > 12) warn(`${tag}有 ${n} 个字，拆成两句或者缩短`);
  if (b > TL.DUR) warn(`${tag}超过了片长`);
  if (i && a < lines[i - 1][0][1]) warn(`${tag}和上一句同时出现，观众来不及读`);
  const size = pc ? 32 : 34, pad = size * 0.62, w = Math.min(720, width(s, size)) + pad * 2, h = Math.ceil(width(s, size) / 720) * size * 1.38 + pad * 1.4, q = clawdPos(a + 0.01);
  const L = pc ? x : (x ?? q.x + 150) - w, T = y ?? q.y - q.u * 9 - 140;
  let out = false, hit = false;
  for (let t = a + 0.3; t < b - 0.25; t += 0.1) {
    const c = camAt(t), [x0, y0] = project(L, T, c), [x1, y1] = project(L + w, T + h, c), p = clawdPos(t);
    if (x0 < 10 || y0 < 10 || x1 > TL.W - 10 || y1 > TL.H - 10) out = true;
    if (L < p.x + 6 * p.u && L + w > p.x - 6 * p.u && T < p.y - 2 * p.u && T + h > p.y - 9 * p.u) hit = true;
  }
  if (out) warn(`${tag}的气泡超出了画面，换个坐标或者拉远镜头`);
  if (hit) warn(`${tag}的气泡挡住了 Clawd，往上挪`);
  const e = clawdPos(b - 0.3); if (!pc && x === undefined && Math.hypot(e.x - q.x, e.y - q.y) > 250) warn(`${tag}说到一半 Clawd 走远了，气泡不会跟着走。等它停下再说`);
});

// ---------- 6 整体 ----------
let still = true; for (let t = 0; t < 1.5; t += 0.1) { const p = clawdPos(t), q = clawdPos(t + 0.1); if (Math.hypot(p.x - q.x, p.y - q.y) > 1) still = false; }
if (still && !(TL.SAY || []).some(r => r[0] < 1.5) && !TL.CUES.some(r => r[0] < 1.5)) warn('开头 1.5 秒什么都没发生');
done();
