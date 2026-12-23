// Clawd 本体：全部由方块拼成，没有任何图片素材。
// 坐标约定：脚底中心是原点，u = 一个方块的像素数。站着时身高 9u，连手宽 16u。
const ORANGE = '#D97757', ORANGE_D = '#B85F42', ORANGE_L = '#E8916F', INK = '#1F1A17';

/**
 * @param x,y  脚底中心
 * @param u    方块大小（1920×1080 的画面里 11 ~ 17 比较合适）
 * @param s    姿势，全部可省略：
 *   eyes  'open' | 'auto'(自动眨眼) | 'wide' | 'closed' | 'flat' | 'happy' | 'x' | 'spiral'
 *   look / lookY   -1 ~ 1，眼睛看向哪边
 *   armL / armR    手抬高几格（0 自然，2.5 挥手，3.6 吊着东西，-1.2 趴着）
 *   walk, leg      walk=1 时按 leg（步数相位）交替抬脚
 *   sx, sy, rot    挤压拉伸和倾斜，挤压以脚底为支点
 *   blush, sweat   0 ~ 1
 *   hat, hatLift, hatTilt   侦探帽；抬高几格 / 倾斜
 *   lens           举放大镜
 */
function drawClawd(x, y, u, s, t) {
  s = Object.assign({ sx: 1, sy: 1, rot: 0, eyes: 'open', look: 0, lookY: 0, armL: 0, armR: 0, walk: 0, leg: 0, blush: 0, sweat: 0, alpha: 1, shadow: true }, s);
  if (s.eyes === 'auto') s.eyes = blinking(t) ? 'closed' : 'open';
  ctx.save(); ctx.globalAlpha *= s.alpha;
  if (s.shadow) { ctx.fillStyle = 'rgba(90,60,30,0.16)'; ctx.beginPath(); ctx.ellipse(x, y + u * 0.2, u * 6.4, u * 0.8, 0, 0, TAU); ctx.fill(); }
  ctx.translate(x, y);
  ctx.translate(0, -4.5 * u); ctx.rotate(s.rot); ctx.translate(0, 4.5 * u);   // 绕身体中心转
  ctx.scale(s.sx, s.sy);                                                      // 以脚底为支点压扁
  // +0.6 像素：盖住相邻方块之间的细缝
  const R = (cx, cy, w, h, c) => { if (c) ctx.fillStyle = c; ctx.fillRect(cx * u, cy * u, w * u + 0.6, h * u + 0.6); };

  // 四条腿 → 身体 → 顶部高光 / 底部阴影 → 两只手
  [-5, -3, 2, 4].forEach((lx, i) => {
    const up = s.walk ? Math.max(0, Math.sin(s.leg * TAU + (i % 2 ? Math.PI : 0))) * 0.8 : 0;
    R(lx, -2 - up, 1, 2, ORANGE_D);
  });
  softShadow(20, 6, 0.18); R(-6, -9, 12, 7, ORANGE); noShadow();
  R(-6, -9, 12, 0.5, ORANGE_L); R(-6, -2.6, 12, 0.6, ORANGE_D);
  R(-8, -6 - s.armL, 2, 2, ORANGE); R(6, -6 - s.armR, 2, 2, ORANGE);

  // 眼睛：E1/E2 是左右眼的 x，Y 是眼睛顶部
  const E1 = -4 + s.look * 0.7, E2 = 3 + s.look * 0.7, Y = -7.6 + s.lookY * 0.7;
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = u * 0.45; ctx.lineCap = 'square';
  const line = pts => { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a * u, b * u) : ctx.moveTo(a * u, b * u)); ctx.stroke(); };
  switch (s.eyes) {
    case 'open': R(E1, Y, 1, 2); R(E2, Y, 1, 2); break;
    case 'wide': R(E1 - .2, Y - .4, 1.4, 2.6); R(E2 - .2, Y - .4, 1.4, 2.6); break;
    case 'closed': R(E1 - .3, Y + 1.2, 1.6, .45); R(E2 - .3, Y + 1.2, 1.6, .45); break;
    case 'flat': R(E1 - .3, Y + .8, 1.6, .5); R(E2 - .3, Y + .8, 1.6, .5); break;
    case 'happy': [E1, E2].forEach(e => line([[e - .4, Y + 1.7], [e + .5, Y + .6], [e + 1.4, Y + 1.7]])); break;
    case 'x': [E1, E2].forEach(e => { line([[e - .4, Y + .2], [e + 1.4, Y + 1.9]]); line([[e + 1.4, Y + .2], [e - .4, Y + 1.9]]); }); break;
    case 'spiral': [E1, E2].forEach((e, j) => {
      ctx.beginPath();
      for (let a = 0; a < 10; a += 0.3) { const r = a * 0.09; ctx.lineTo((e + .5 + Math.cos(a + t * 8 * (j ? 1 : -1)) * r) * u, (Y + 1 + Math.sin(a + t * 8) * r) * u); }
      ctx.lineWidth = u * 0.25; ctx.stroke();
    }); break;
  }
  if (s.blush > 0) { ctx.fillStyle = `rgba(255,110,130,${0.55 * s.blush})`; R(E1 - 1.3, Y + 2.3, 1.7, .8); R(E2 + .6, Y + 2.3, 1.7, .8); }
  if (s.sweat > 0) {
    ctx.fillStyle = `rgba(90,170,255,${0.85 * s.sweat})`; const sy = (-9.5 + (t * 2 % 1) * 1.5) * u;
    ctx.beginPath(); ctx.moveTo(6.4 * u, sy - u); ctx.quadraticCurveTo(7.4 * u, sy + .2 * u, 6.4 * u, sy + .6 * u); ctx.quadraticCurveTo(5.4 * u, sy + .2 * u, 6.4 * u, sy - u); ctx.fill();
  }

  // ---- 道具：跟身体画在同一个坐标系里，挤压、倾斜时会自动跟着动 ----
  if (s.lens) {
    ctx.save(); ctx.translate(-5.5 * u, -7 * u);
    ctx.strokeStyle = '#6B4A2E'; ctx.lineWidth = u * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-1.2 * u, 2.2 * u); ctx.lineTo(-3 * u, 4.6 * u); ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,255,0.45)'; ctx.beginPath(); ctx.arc(0, 0, 2.6 * u, 0, TAU); ctx.fill();
    ctx.lineWidth = u * 0.6; ctx.strokeStyle = '#3A3F4B'; ctx.stroke();
    ctx.restore();
  }
  if (s.hat) {
    ctx.save(); ctx.translate(0, -(s.hatLift || 0) * u); ctx.rotate(s.hatTilt || 0);
    R(-7, -10, 14, 1, '#6B4528'); R(-5, -13, 10, 3, '#8B5E3C');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) R(-5 + i * 2, -13 + j, 1, 1, '#A97B52');   // 格子呢
    R(-5, -10.8, 10, 0.8, '#3A2616'); R(-1, -14, 2, 1, '#6B4528');
    R(-7, -10, 2, 2.2, '#8B5E3C'); R(5, -10, 2, 2.2, '#8B5E3C');
    ctx.restore();
  }
  ctx.restore();
}
