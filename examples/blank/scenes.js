// 表演：[开始, 结束, 改姿势的函数]。只在脚着地时生效
const POSES = [
  [3.0, 6, (s, t) => { s.eyes = 'happy'; s.armR = 2.2 + Math.sin(t * 12) * 0.8; }],     // 挥手
];
function pose(s, t, p) { POSES.forEach(([a, b, fn]) => { if (during(t, a, b)) fn(s, t, p); }); }

function drawGround() {
  rr(-3000, 0, 6000, 900, 30); ctx.fillStyle = '#E9DDCB'; ctx.fill();
  ctx.fillStyle = '#F7EFE3'; ctx.fillRect(-3000, 0, 6000, 8);
}

// 每一帧都会调用。先画的在后面，后画的在前面
function drawWorld(t, cam) {
  drawGround();
  // 在这里画你的道具
  drawClawdWorld(t);
  // 在这里画挡在 Clawd 前面的东西
}
