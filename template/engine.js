// 引擎：缓动、文字、气泡、背景、镜头、走位、转场、播放器。换片子时一般不用改这个文件。
// 加载顺序：timeline → clawd → engine → scenes。scenes 里必须定义 drawWorld(t, cam)，可选 pose(s, t, p)、poseAir(s, t, p)、drawOverlay(t)。
const { W, H, B } = TL;
const C = document.getElementById('c'); C.width = W; C.height = H;
const MAIN = C.getContext('2d');
let ctx = MAIN;                       // 所有绘制都走这个变量，转场时临时换成离屏画布
const FONT = '"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans CJK SC","Segoe UI Emoji",sans-serif';
const MONO = 'Consolas,Menlo,"Microsoft YaHei UI","PingFang SC","Segoe UI Emoji",monospace';
const TEXT = '#2A2622', SUB = '#8A8178', MINT = '#19C37D', MINT_D = '#0E9C62', WARN = '#FFC83D', RED = '#FF4D5E', BLUE = '#3B82F6';
const TAU = Math.PI * 2;

// ---------- 小工具 ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const inv = (a, b, v) => clamp((v - a) / (b - a));          // v 走到 a→b 的百分之几
const during = (t, a, b) => t >= a && t < b;
const E = {
  io: k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  back: k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },   // 冲过头再回来
  bounce: k => {
    const n = 7.5625, d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75;
    if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375;
    return n * (k -= 2.625 / d) * k + .984375;
  },
};
// 固定随机数：同一个 i 永远同一个结果。不能用 Math.random()，否则每帧都在闪
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hexA = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const blinking = t => t % 3.7 < 0.13;
const pulse = t => TL.groove(t) * Math.exp(-(t % B) * 8);              // 每拍一下
const downPulse = t => TL.groove(t) * Math.exp(-(t % (B * 4)) * 4);    // 每小节一下
const popIn = (t, t0, d = 0.38) => E.back(clamp((t - t0) / d));
const life = (t, t0, t1, d = 0.35) => t < t0 || t > t1 ? 0 : popIn(t, t0, d) * (1 - E.in(clamp((t - (t1 - 0.25)) / 0.25)));
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function softShadow(blur = 40, y = 14, a = 0.12) { ctx.shadowColor = `rgba(60,40,20,${a})`; ctx.shadowBlur = blur; ctx.shadowOffsetY = y; }
function noShadow() { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }

// ---------- 文字 ----------
// mode: 'pop' 逐字弹出 | 'stamp' 从大到小盖下来
function txt(str, x, y, t, t0, t1, o = {}) {
  if (t < t0 || t > t1) return;
  const size = o.size || 56, stamp = o.mode === 'stamp';
  ctx.save();
  ctx.font = `${o.weight || 900} ${size}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const chars = [...str], ws = chars.map(c => ctx.measureText(c).width), total = ws.reduce((a, b) => a + b, 0);
  ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  ctx.globalAlpha *= 1 - E.in(clamp((t - (t1 - 0.2)) / 0.2));
  if (stamp) { const k = clamp((t - t0) / 0.25), sc = lerp(2.6, 1, E.out(k)); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(k * 3); }
  // 分两遍：先画完所有字的描边，再画所有字的填充，不然后一个字的描边会吃掉前一个字
  [0, 1].forEach(pass => {
    if (pass === 0 && !o.outline) return;
    let cx = -total / 2;
    chars.forEach((ch, i) => {
      const w = ws[i], lt = t - t0 - (stamp ? 0 : i * 0.035); cx += w;
      if (lt < 0) return;
      const sc = (1 + 0.04 * pulse(t)) * (stamp ? 1 : E.back(clamp(lt / 0.32)));
      ctx.save(); ctx.translate(cx - w / 2, 0); ctx.scale(sc, sc);
      if (pass === 0) { ctx.lineWidth = o.outline; ctx.strokeStyle = o.stroke || '#FFF'; ctx.lineJoin = 'round'; ctx.strokeText(ch, -w / 2, 0); }
      else { ctx.fillStyle = o.color || TEXT; ctx.fillText(ch, -w / 2, 0); }
      ctx.restore();
    });
  });
  ctx.restore();
}
function wrap(str, maxW) {
  const out = []; let line = '';
  for (const ch of [...str]) {
    if (ch === '\n') { out.push(line); line = ''; continue; }
    if (line && ctx.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch;
  }
  if (line) out.push(line);
  return out;
}

// ---------- 对话气泡 ----------
// who: 'clawd' 橙色像素风，x 是右边缘 | 'pc' 白底圆角，x 是左边缘，说话前先冒三个点
function bubble(str, x, y, t, t0, t1, o = {}) {
  const pc = o.who === 'pc', think = pc ? 0.45 : 0;
  if (t < t0 - think || t > t1) return;
  const size = o.size || 36, pad = size * 0.62, thinking = t < t0;
  ctx.save();
  ctx.font = `700 ${size}px ${pc ? FONT : MONO}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';   // 显式设对齐，别继承前面画别的东西时的设置
  const lines = wrap(str, o.maxW || 720), lh = size * 1.38, tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const bw = thinking ? size * 3.2 : tw + pad * 2, bh = thinking ? size * 1.9 : lines.length * lh + pad * 1.4;
  const outK = clamp((t - (t1 - 0.25)) / 0.25), k = popIn(t, thinking ? t0 - think : t0, 0.33) * (1 - outK * 0.3);
  ctx.translate(x, y + Math.sin(t * 1.4 + x * 0.003) * 4); ctx.scale(k, k); ctx.globalAlpha = 1 - outK; ctx.translate(pc ? 0 : -bw, 0);
  if (pc) {
    softShadow(30, 12, 0.14); rr(0, 0, bw, bh, Math.min(30, bh / 2)); ctx.fillStyle = '#FFF'; ctx.fill(); noShadow();
    ctx.lineWidth = 3; ctx.strokeStyle = hexA(o.edge || BLUE, 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, bh - 12); ctx.quadraticCurveTo(-6, bh + 10, -16, bh + 8); ctx.quadraticCurveTo(10, bh + 2, 34, bh - 4); ctx.fillStyle = '#FFF'; ctx.fill();
  } else {
    softShadow(26, 10, 0.16); ctx.fillStyle = ORANGE; ctx.fillRect(0, 0, bw, bh); noShadow();
    ctx.fillStyle = ORANGE_L; ctx.fillRect(0, 0, bw, 6); ctx.fillStyle = ORANGE_D; ctx.fillRect(0, bh - 6, bw, 6);
    ctx.fillStyle = ORANGE; ctx.fillRect(bw - 42, bh, 18, 12); ctx.fillRect(bw - 30, bh + 12, 12, 10);
  }
  if (thinking) for (let i = 0; i < 3; i++) {
    const b = Math.sin(t * 9 - i * 0.9) * 0.5 + 0.5;
    ctx.fillStyle = hexA(o.edge || BLUE, 0.45 + 0.45 * b); ctx.beginPath(); ctx.arc(bw / 2 + (i - 1) * size * 0.8, bh / 2 - b * 6, size * 0.17, 0, TAU); ctx.fill();
  } else {
    let left = Math.floor((t - t0) * 24);                    // 打字机：每秒 24 个字
    ctx.fillStyle = pc ? TEXT : '#FFF';
    lines.forEach((l, i) => { if (left <= 0) return; const cs = [...l]; ctx.fillText(cs.slice(0, left).join(''), pad, pad * 0.7 + lh * (i + 0.5)); left -= cs.length; });
  }
  ctx.restore();
}
function chip(str, x, y, t, t0, t1, o = {}) {
  const k = life(t, t0, t1, 0.3); if (k <= 0) return;
  const size = o.size || 30;
  ctx.save(); ctx.font = `700 ${size}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  const w = ctx.measureText(str).width + size * 1.3, h = size * 1.7;
  ctx.translate(x, y + Math.sin(t * 1.6 + x) * 5); ctx.scale(k, k);
  softShadow(20, 8, 0.14); rr(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = o.bg || '#FFF'; ctx.fill(); noShadow();
  ctx.fillStyle = o.color || TEXT; ctx.fillText(str, 0, 2); ctx.restore();
}
function emote(ch, x, y, t, t0, t1, col = RED, size = 64) {
  const k = life(t, t0, t1, 0.3); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y - (t - t0) * 16); ctx.scale(k, k); ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 10; ctx.strokeStyle = '#FFF'; ctx.lineJoin = 'round'; ctx.strokeText(ch, 0, 0); ctx.fillStyle = col; ctx.fillText(ch, 0, 0); ctx.restore();
}

// ---------- 小特效 ----------
function star(x, y, r, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
function sparkleBurst(x, y, t, t0, n = 10, R = 160, col = WARN) {
  const k = (t - t0) / 0.7; if (k < 0 || k > 1) return;
  ctx.save(); ctx.globalAlpha = 1 - k;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(i) * 0.5, d = R * E.out(k) * (0.6 + rnd(i + 3) * 0.6); star(x + Math.cos(a) * d, y + Math.sin(a) * d, 14 * (1 - k * 0.5), k * 6, i % 3 ? col : ORANGE_L); }
  ctx.restore();
}
function ring(x, y, t, t0, col = ORANGE, R = 260) {
  const k = (t - t0) / 0.6; if (k < 0 || k > 1) return;
  ctx.save(); ctx.globalAlpha = 1 - k; ctx.lineWidth = 10; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, 40 + k * R, 0, TAU); ctx.stroke(); ctx.restore();
}
function zzz(x, y, t) {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.7 + i / 3) % 1;
    ctx.save(); ctx.globalAlpha = Math.sin(Math.PI * k) * 0.9; ctx.font = `900 ${26 + i * 8}px ${FONT}`; ctx.fillStyle = '#7C8CC9'; ctx.textAlign = 'center'; ctx.fillText('z', x + k * 40 + i * 14, y - k * 90); ctx.restore();
  }
}

// ---------- 背景（屏幕坐标）：渐变 + 柔光 + 两层视差点阵 ----------
function drawBG(t, cam) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#FBF7F0'); g.addColorStop(1, '#F1E9DC');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  [[0.2, 0.25, '#FFD9C4', 0.7], [0.82, 0.6, '#CFE2FF', 0.6], [0.6, 0.1, '#FFE9B8', 0.45]].forEach(([fx, fy, col, a], i) => {
    const m = W * 1.4, cx = ((W * fx + Math.sin(t * 0.25 + i * 2) * 140 - cam.x * 0.06) % m + m) % m - W * 0.2, cy = H * fy + Math.cos(t * 0.2 + i) * 90 - cam.y * 0.04, r = 560 + 50 * downPulse(t);
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, hexA(col, a)); rg.addColorStop(1, hexA(col, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  });
  // 离得远的一层走得慢（0.5），近的一层走得快（0.85），镜头一动就有纵深
  [[64, 0.5, 0.14], [128, 0.85, 0.09]].forEach(([gap, par, a]) => {
    const ox = ((-cam.x * par) % gap + gap) % gap, oy = ((-cam.y * par) % gap + gap) % gap;
    ctx.fillStyle = `rgba(120,95,70,${a * (0.8 + 0.6 * pulse(t))})`;
    for (let x = ox; x < W; x += gap) for (let y = oy; y < H; y += gap) { ctx.beginPath(); ctx.arc(x, y, gap > 100 ? 2.4 : 1.6, 0, TAU); ctx.fill(); }
  });
}

// ---------- 关键帧：返回 t 前后两帧（同一时间写两次 = 硬切） ----------
function pair(K, t) {
  const i = K.findIndex(k => k[0] > t);
  if (i < 0) return [K[K.length - 1], K[K.length - 1]];
  if (i === 0) return [K[0], K[0]];
  return [K[i - 1], K[i]];
}

// ---------- 镜头 ----------
function camAt(t) {
  const [a, b] = pair(TL.CAM, t), k = a === b ? 0 : E.io(inv(a[0], b[0], t));
  let x = lerp(a[1], b[1], k), y = lerp(a[2], b[2], k), z = lerp(a[3], b[3], k);
  x += Math.sin(t * 0.35) * 12; y += Math.cos(t * 0.29) * 7;                    // 一直有一点手持漂移，画面不会“死”
  z *= 1 + 0.01 * downPulse(t);
  (TL.SHAKE || []).forEach(([t0, amp]) => { const d = t - t0; if (d >= 0 && d < 0.5) { const s = amp * (1 - d / 0.5); x += Math.sin(t * 90) * s; y += Math.cos(t * 71) * s; } });
  return { x, y, z, rot: Math.sin(t * 0.21) * 0.004 };
}
const project = (wx, wy, cam) => [W / 2 + (wx - cam.x) * cam.z, H / 2 + (wy - cam.y) * cam.z];

// ---------- Clawd 走位 ----------
const LANDS = TL.CLAWD.filter((k, i) => i && (k[4] === 'hop' || k[4] === 'drop') && k[0] !== TL.CLAWD[i - 1][0]).map(k => k[0]);
function clawdPos(t) {
  const [a, b] = pair(TL.CLAWD, t), k = a === b ? 1 : inv(a[0], b[0], t), mode = a === b ? 'hold' : b[4];
  const r = { u: lerp(a[3], b[3], k), mode, air: false, walk: false, run: false, vx: 0 };
  if (mode === 'hold') { r.x = a[1]; r.y = a[2]; r.u = a[3]; }
  else if (mode === 'hop') {
    const d = Math.hypot(b[1] - a[1], b[2] - a[2]), h = d < 20 ? 55 : clamp(d * 0.35, 110, 360);   // 原地跳要矮，跳远要高
    r.x = lerp(a[1], b[1], k); r.y = lerp(a[2], b[2], E.io(k)) - Math.sin(Math.PI * k) * h; r.air = k > 0 && k < 1;
  } else if (mode === 'drop') { r.x = lerp(a[1], b[1], k); r.y = lerp(a[2], b[2], E.in(k)); r.air = k < 1; }
  else {
    const e = mode === 'ride' ? E.io(k) : k;                                    // ride：被滑块、电梯之类的东西带着走
    r.x = lerp(a[1], b[1], e); r.y = lerp(a[2], b[2], e);
    r.run = mode === 'run'; r.walk = r.run || mode === 'walk'; r.vx = (b[1] - a[1]) / (b[0] - a[0]);
  }
  r.hang = (TL.HANG || []).some(([p, q]) => during(t, p, q));
  return r;
}
function clawdLook(t, p) {
  const s = { eyes: 'auto', sx: 1, sy: 1, rot: 0, look: 0, lookY: 0, armL: 0, armR: 0 };
  if (p.air) { s.sy = 1.1; s.sx = 0.93; s.armL = s.armR = 3; s.eyes = 'happy'; }                    // 腾空拉长
  if (p.walk) { s.walk = 1; s.leg = t * (p.run ? 4.5 : 2.4); s.look = Math.sign(p.vx); }
  if (!p.air && !p.hang) {
    const last = LANDS.filter(l => l <= t).pop() ?? -9, k = (t - last) / 0.3;
    if (k >= 0 && k <= 1) { const q = Math.sin(Math.PI * k); s.sy *= 1 - 0.25 * q; s.sx *= 1 + 0.2 * q; }   // 落地压扁
    if (!p.walk && p.mode !== 'ride') { const q = pulse(t); s.sy *= 1 - 0.05 * q; s.sx *= 1 + 0.035 * q; }  // 站着时跟着拍子点头
  }
  if (p.hang) { s.armL = s.armR = 3.6; s.walk = 1; s.leg = t * 3; s.eyes = 'wide'; s.sy = 1.06; s.sx = 0.96; }
  if (!p.air && typeof pose === 'function') pose(s, t, p);
  if (p.air && typeof poseAir === 'function') poseAir(s, t, p);                   // 想改腾空时的表情就定义它
  s.shadow = !p.air && !p.hang;
  return s;
}
function drawClawdWorld(t) {
  const p = clawdPos(t), s = clawdLook(t, p);
  if (p.run) {                                                                  // 跑起来身后有速度线
    const dir = -Math.sign(p.vx); ctx.save(); ctx.strokeStyle = 'rgba(150,110,80,0.35)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const y = p.y - p.u * (2.5 + i * 2.5), x = p.x + dir * p.u * (8 + (t * 30 + i * 7) % 6); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * p.u * 6, y); ctx.stroke(); }
    ctx.restore();
  }
  drawClawd(p.x, p.y, p.u, s, t);
}

// ---------- 合成一帧 ----------
function frame(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  const cam = camAt(t);
  drawBG(t, cam);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(cam.rot); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  drawWorld(t, cam);
  (TL.PCSAY || []).forEach(([a, b, s, x, y, edge]) => bubble(s, x, y, t, a, b, { who: 'pc', size: 32, edge }));
  (TL.SAY || []).forEach(([a, b, s, x, y]) => { if (t < a || t > b) return; const q = clawdPos(a + 0.01); bubble(s, x ?? q.x + 150, y ?? q.y - q.u * 9 - 140, t, a, b, { who: 'clawd', size: 34 }); });
  ctx.restore();
}

// ---------- 转场 ----------
// 思路：把“前一段的最后画面”和“后一段的开头画面”各画到一张离屏画布上，再决定怎么拼。
// TL.TRANS = [[分界时间, 类型, 提前多久开始, 之后多久结束, 世界x, 世界y], ...]，最后两个只有 zoomin / zoomout / iris 用得到
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const LA = mk(), LB = mk(), A2 = LA.getContext('2d'), B2 = LB.getContext('2d');
const layer = (c2d, t) => { ctx = c2d; frame(t); ctx = MAIN; };
const scaled = (img, s, px, py, sy = s) => { MAIN.save(); MAIN.translate(px, py); MAIN.scale(s, sy); MAIN.translate(-px, -py); MAIN.drawImage(img, 0, 0); MAIN.restore(); };
const white = a => { if (a > 0.005) { MAIN.fillStyle = `rgba(255,255,255,${clamp(a)})`; MAIN.fillRect(0, 0, W, H); } };
const CONF = Array.from({ length: 170 }, (_, i) => ({ a: rnd(i) * TAU, R: 500 + rnd(i + 1) * 900, s: 50 + rnd(i + 2) * 120, spin: (rnd(i + 3) - 0.5) * 12, c: [MINT, ORANGE, WARN, '#FF7AA2', BLUE, '#5FE3AE'][i % 6] }));
function tapeBand(len, h, label) {
  softShadow(18, 8, 0.22); ctx.fillStyle = WARN; ctx.fillRect(-len / 2, -h / 2, len, h); noShadow(); ctx.fillStyle = INK;
  for (let x = -len / 2 - h; x < len / 2 + h; x += h * 1.05) { ctx.beginPath(); ctx.moveTo(x, -h / 2); ctx.lineTo(x + h / 2, -h / 2); ctx.lineTo(x, h / 2); ctx.lineTo(x - h / 2, h / 2); ctx.fill(); }
  ctx.font = `900 ${h * 0.44}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const lw = ctx.measureText(label).width + h * 0.6;
  for (let x = -len / 2 + lw; x < len / 2; x += lw * 2.2) { ctx.fillStyle = WARN; rr(x - lw / 2, -h * 0.36, lw, h * 0.72, 8); ctx.fill(); ctx.fillStyle = INK; ctx.fillText(label, x, 2); }
}
function transition(t, [b, type, d0, d1, wx, wy]) {
  const EPS = 0.001, k = inv(b - d0, b + d1, t), before = inv(b - d0, b, t), after = inv(b, b + d1, t), old = t < b;
  const prev = () => layer(A2, Math.min(t, b - EPS)), next = () => layer(B2, Math.max(t, b));
  const show = () => { if (old) prev(); else next(); return old ? LA : LB; };
  const at = time => wx === undefined ? [W / 2, H / 2] : project(wx, wy, camAt(time));
  switch (type) {
    case 'zoomin': {                         // 冲进某个东西里（文件夹、按钮、屏幕）
      const img = show(), [px, py] = at(Math.min(t, b - EPS));
      if (old) { scaled(img, 1 + 9 * E.in(before), px, py); white(E.in(before)); } else { scaled(img, lerp(1.35, 1, E.out(after)), W / 2, H / 2); white(1 - E.out(after)); }
      break;
    }
    case 'zoomout': {                        // 从里面钻出来
      const img = show(), [px, py] = at(Math.max(t, b));
      if (old) { scaled(img, 1 + 2.5 * E.in(before), W / 2, H * 0.4); white(E.in(before)); } else { scaled(img, lerp(4, 1, E.out(after)), px, py); white(1 - E.out(after)); }
      break;
    }
    case 'scroll': {                         // 像网页一样往上滚
      prev(); next(); const e = E.io(k); MAIN.drawImage(LA, 0, -e * H); MAIN.drawImage(LB, 0, H - e * H); break;
    }
    case 'whip': {                           // 甩镜头：同一帧画几次、错开一点再平均，就是动态模糊
      prev(); next(); const N = 16;
      for (let i = 0; i < N; i++) {
        const e = E.io(clamp(k + (i / (N - 1) - 0.5) * 0.09)); MAIN.globalAlpha = 1 / (i + 1);
        MAIN.drawImage(LA, -e * W, 0); MAIN.drawImage(LB, W - e * W, 0);
      }
      MAIN.globalAlpha = 1; break;
    }
    case 'iris': {                           // 从一个胶囊按钮撑开成整个画面
      prev(); MAIN.drawImage(LA, 0, 0); const [px, py] = at(b - EPS), pop = old ? popIn(t, b - d0, 0.3) : 1, e = E.in(after), w = lerp(420, 4600, e) * pop, h = lerp(100, 3200, e) * pop;
      ctx.save(); rr(px - w / 2, py - h / 2, w, h, h / 2);
      if (old) { ctx.fillStyle = '#FFF'; ctx.fill(); } else { next(); ctx.clip(); ctx.drawImage(LB, 0, 0); }
      ctx.restore(); ctx.save(); rr(px - w / 2, py - h / 2, w, h, h / 2); ctx.lineWidth = 8; ctx.strokeStyle = MINT; ctx.stroke(); ctx.restore(); break;
    }
    case 'tape': {                           // 警戒线斜着扫过去，扫过的地方换成新画面
      prev(); next(); const ang = -0.38, e = lerp(-1500, 1500, E.io(k)); MAIN.drawImage(LA, 0, 0);
      MAIN.save(); MAIN.translate(W / 2, H / 2); MAIN.rotate(ang); MAIN.beginPath(); MAIN.rect(-3000, -3000, 3000 + e, 6000); MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.clip(); MAIN.drawImage(LB, 0, 0); MAIN.restore();
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang + Math.PI / 2); ctx.translate(0, -e); tapeBand(3200, 210, '注意 · CAUTION'); ctx.restore(); break;
    }
    case 'confetti': {                       // 彩纸炸满屏，趁挡住的时候换画面
      MAIN.drawImage(show(), 0, 0); MAIN.save();
      CONF.forEach(p => {
        const q = E.out(before), sz = p.s * (0.25 + 0.75 * q); MAIN.globalAlpha = 1 - after;
        MAIN.save(); MAIN.translate(W / 2 + Math.cos(p.a) * p.R * q, H / 2 + Math.sin(p.a) * p.R * q * 0.7 + after * after * 1600); MAIN.rotate(p.spin * (t - b + d0)); MAIN.fillStyle = p.c; MAIN.fillRect(-sz / 2, -sz * 0.3, sz, sz * 0.6); MAIN.restore();
      });
      MAIN.restore(); if (!old) white(Math.exp(-(t - b) * 8) * 0.5); break;
    }
    case 'tvoff': {                          // 老电视关机：压成一条线 → 一个点 → 再打开
      MAIN.fillStyle = '#15120F'; MAIN.fillRect(0, 0, W, H);
      const p1 = inv(b - d0, b - 0.18, t), p2 = inv(b - 0.18, b, t), p3 = inv(b + d1 - 0.25, b + d1, t);
      if (p1 < 1) { prev(); scaled(LA, 1 + 0.04 * p1, W / 2, H / 2, lerp(1, 0.006, E.in(p1))); }
      else if (old) { const w = lerp(W, 8, E.in(p2)); MAIN.fillStyle = '#FFF'; MAIN.fillRect((W - w) / 2, H / 2 - 3, w, 6); }
      else if (p3 <= 0) { const a = 1 - inv(b, b + 0.45, t); MAIN.fillStyle = `rgba(255,255,255,${a})`; MAIN.beginPath(); MAIN.arc(W / 2, H / 2, 6 + 10 * a, 0, TAU); MAIN.fill(); }
      else { next(); scaled(LB, 1, W / 2, H / 2, lerp(0.006, 1, E.out(p3))); }
      break;
    }
    default: throw new Error('未知转场 ' + type);
  }
}

function render(t) {
  ctx = MAIN; MAIN.setTransform(1, 0, 0, 1, 0, 0); MAIN.globalAlpha = 1;
  const tr = (TL.TRANS || []).find(([b, , d0, d1]) => t >= b - d0 && t < b + d1);
  if (tr) transition(t, tr); else frame(t);
  ctx = MAIN; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  if (typeof drawOverlay === 'function') drawOverlay(t);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,80,40,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  const fade = clamp(Math.max(1 - t / 0.4, inv(TL.DUR - 0.5, TL.DUR, t))); if (fade > 0) { ctx.fillStyle = `rgba(246,241,232,${fade})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- 播放器 / 导出接口 ----------
addEventListener('load', async () => {
  await document.fonts.ready;
  if (new URLSearchParams(location.search).has('export')) {
    document.body.classList.add('export');
    window.__dur = TL.DUR; window.__audio = TL.AUDIO;
    window.__frame = (t, type = 'image/jpeg', q = 0.92) => { render(t); return C.toDataURL(type, q).split(',')[1]; };
    window.__ready = true; return;
  }
  const bar = document.createElement('div'); bar.id = 'bar';
  bar.innerHTML = `<button>▶ 播放</button><input type="range" min="0" max="${TL.DUR}" step="0.01" value="0"><span></span>`;
  document.body.append(bar);
  const [btn, seek, tc] = bar.children, au = new Audio(TL.AUDIO);
  let playing = false, T = 0, last = performance.now();
  const set = on => { if (on && T >= TL.DUR) T = 0; playing = on; btn.textContent = on ? '❚❚ 暂停' : '▶ 播放'; if (on) { au.currentTime = T; au.play().catch(() => {}); } else au.pause(); };
  btn.onclick = () => set(!playing);
  seek.oninput = () => { T = +seek.value; if (playing) au.currentTime = T; };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); set(!playing); } });
  const tick = now => {
    // 有声音时以声音的进度为准，画面永远不会和音乐越差越远；没有 wav 就用时钟
    if (playing) { T = !au.paused && !au.error && au.readyState >= 2 ? au.currentTime : T + (now - last) / 1000; if (T >= TL.DUR) { T = TL.DUR; set(false); } seek.value = T; }
    last = now; render(T); tc.textContent = `${T.toFixed(1)} / ${TL.DUR}s`; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
