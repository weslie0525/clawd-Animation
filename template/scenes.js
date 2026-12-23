// 示例短片《Clawd 的待办清单》的画面。换片子主要改 timeline.js 和这个文件。
const inside = cam => cam.x > 15000;
const TODO = ['起床', '刷牙', '伸懒腰', '想一个点子', '再想一个', '喝口水', '发一会儿呆', '回来接着想', '写好时间轴', '做一段动画', '下班'];

// ---- 表演：每一条是 [开始, 结束, 改姿势的函数]。腾空时不会调用 ----
const POSES = [
  [0, TL.WAKE, s => { s.eyes = 'closed'; s.sy *= 0.84; s.sx *= 1.08; s.armL = s.armR = -1.2; }],           // 趴着睡
  [2.0, 4.0, (s, t) => { s.lookY = -1; if (t < 2.5) s.eyes = 'wide'; else s.armR = 2.2 + Math.sin(t * 12) * 0.8; }],
  [TL.STOMP, 8.5, s => { s.eyes = 'happy'; s.look = -1; s.lookY = 0.6; }],
  [TL.LIT[2], TL.BACK, (s, t) => { s.eyes = 'happy'; s.armL = 2.5 + Math.sin(t * 9); s.armR = 2.5 - Math.sin(t * 9); }],
  [TL.DONE, 99, (s, t) => { s.eyes = 'happy'; s.blush = 0.8; s.armL = 2.5 + Math.sin(t * 8) * 1.2; s.armR = 2.5 - Math.sin(t * 8) * 1.2; }],
];
function pose(s, t, p) { POSES.forEach(([a, b, fn]) => { if (during(t, a, b)) fn(s, t, p); }); }

function drawGround() {
  softShadow(30, -6, 0.08); rr(-1800, 0, 6400, 900, 30); ctx.fillStyle = '#E9DDCB'; ctx.fill(); noShadow();
  ctx.fillStyle = '#F7EFE3'; ctx.fillRect(-1800, 0, 6400, 8);
  rr(-95, -14, 190, 26, 13); ctx.fillStyle = '#CFE2FF'; ctx.fill();                                     // 小枕头
}

// 滑块的位置直接从 Clawd 的位置算出来，手和滑块就不会错位
const thumbTop = t => t < TL.GRAB ? TL.THUMB[0] : t < TL.LETGO ? clawdPos(t).y - 170 : TL.THUMB[1];
function drawWindow(t) {
  const { x, y, w, h } = TL.WIN, top = thumbTop(t), off = TL.SCROLL * inv(TL.THUMB[0], TL.THUMB[1], top);
  softShadow(50, 20, 0.18); rr(x, y, w, h, 18); ctx.fillStyle = '#FFF'; ctx.fill(); noShadow();
  ctx.save(); rr(x, y, w, h, 18); ctx.clip();
  ctx.fillStyle = '#F3EEE7'; ctx.fillRect(x, y, w, 70);
  [RED, WARN, MINT].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 36 + i * 34, y + 35, 10, 0, TAU); ctx.fill(); });
  ctx.font = `700 28px ${FONT}`; ctx.fillStyle = TEXT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('待办.txt', x + w / 2, y + 36);
  ctx.beginPath(); ctx.rect(x, y + 70, w, h - 70); ctx.clip();
  TODO.forEach((s, i) => {
    const hit = i === TL.ROW && t >= TL.STOMP, done = i < 9 || hit, squash = hit ? 12 * Math.exp(-(t - TL.STOMP) * 7) : 0, ry = -540 + i * TL.ROW_H - off + squash;
    rr(x + 24, ry, w - 100, TL.ROW_H - 16, 14); ctx.fillStyle = hit ? '#E6F7EF' : '#FAF6EF'; ctx.fill();
    const cy = ry + (TL.ROW_H - 16) / 2; rr(x + 46, cy - 20, 40, 40, 10); ctx.fillStyle = done ? MINT : '#FFF'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = done ? MINT_D : '#CFC6B8'; ctx.stroke();
    if (done) { ctx.strokeStyle = '#FFF'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 56, cy); ctx.lineTo(x + 64, cy + 9); ctx.lineTo(x + 77, cy - 9); ctx.stroke(); }
    ctx.textAlign = 'left'; ctx.font = `700 34px ${FONT}`; ctx.fillStyle = done ? SUB : TEXT; ctx.fillText(s, x + 108, cy + 2);
  });
  rr(x + w - 44, -540, 30, 420, 15); ctx.fillStyle = '#EFE8DD'; ctx.fill();
  rr(x + w - 42, top, 26, 155, 13); ctx.fillStyle = during(t, TL.GRAB, TL.LETGO) ? BLUE : '#C9BDAB'; ctx.fill();
  ctx.restore();
  sparkleBurst(x + 66, -540 + TL.ROW * TL.ROW_H - TL.SCROLL + 47, t, TL.STOMP, 10, 150, MINT);
}

function drawFolder(t) {
  const [x, y] = TL.FOLDER, open = E.out(inv(9.5, 9.9, t)) * (1 - E.io(inv(14.6, 15.0, t)));
  ctx.save(); ctx.translate(x, y);
  softShadow(30, 10, 0.2); rr(-150, -190, 130, 60, 14); ctx.fillStyle = '#E5A93B'; ctx.fill(); rr(-150, -165, 300, 165, 16); ctx.fill(); noShadow();
  rr(-125, -178, 250, 100, 8); ctx.fillStyle = '#FFF'; ctx.fill();
  ctx.transform(1, 0, -0.35 * open, 1 - 0.3 * open, 0, 0);                                              // 前盖往前倒
  rr(-150, -135, 300, 135, 16); ctx.fillStyle = '#FFCB5C'; ctx.fill();
  ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#8A5A10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('做动画', 0, -65);
  ctx.restore();
}

function drawInside(t) {
  TL.STEPS.forEach(([x, y, word], i) => {
    const t0 = TL.LIT[i], on = t >= t0, dip = on ? 14 * Math.exp(-(t - t0) * 7) : 0, up = popIn(t, t0 + 0.05, 0.4), col = [ORANGE, BLUE, MINT][i];
    ctx.save(); ctx.translate(TL.IN[0] + x, TL.IN[1] + y + dip);
    if (on) { ctx.save(); ctx.translate(-105, 0); ctx.scale(1, up); ctx.fillStyle = '#8A8178'; ctx.fillRect(-4, -210, 8, 210); ctx.fillStyle = col; ctx.fillRect(4, -210, 84, 66); ctx.font = `900 44px ${FONT}`; ctx.fillStyle = '#FFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(word, 46, -176); ctx.restore(); }
    softShadow(34, 14, 0.18); rr(-140, 0, 280, 84, 20); ctx.fillStyle = on ? col : '#FFF'; ctx.fill(); noShadow();
    ctx.restore();
    ring(TL.IN[0] + x, TL.IN[1] + y, t, t0, col, 220); sparkleBurst(TL.IN[0] + x, TL.IN[1] + y - 60, t, t0, 10, 220, col);
  });
}

function drawWorld(t, cam) {
  if (inside(cam)) { drawInside(t); drawClawdWorld(t); return; }
  drawGround(); drawWindow(t); drawFolder(t);
  txt('Clawd 的待办清单', 0, -470, t, TL.TITLE, 4.3, { size: 96, mode: 'stamp', color: ORANGE, outline: 16 });
  drawClawdWorld(t);
  if (t < TL.WAKE) zzz(70, -110, t);
  emote('!', 100, -130, t, TL.WAKE, 2.2);
  txt('搞定 ✓', 2400, -520, t, TL.DONE, 99, { size: 130, mode: 'stamp', color: MINT_D, outline: 18 });
  chip('改改 timeline.js，就是你的片子', 2400, -390, t, 16.0, 99, { size: 32, color: '#FFF', bg: BLUE });
  sparkleBurst(2400, -420, t, TL.DONE, 18, 520, WARN);
}
