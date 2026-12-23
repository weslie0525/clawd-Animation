const party = t => t >= TL.PARTY;

const POSES = [
  [TL.SEE, TL.LEAVE, (s, t) => { s.look = 1; s.lookY = -0.6; s.eyes = t < 2.3 ? 'wide' : 'auto'; }],                 // 抬头看牌子
  [TL.TEMPT, 5.5, s => { s.look = -1; s.eyes = 'flat'; }],                                                          // 假装不在意
  [5.5, 5.75, s => { s.look = 0; }],                                                                                // 眼睛慢慢转回来
  [5.75, 6.0, s => { s.look = 1; s.eyes = 'wide'; }],
  [TL.PRESS, TL.PARTY, s => { s.look = 0; s.eyes = 'closed'; s.armL = s.armR = -0.8; s.sweat = 1; }],               // 踩下去，缩着等后果
  [TL.PARTY, 8.0, s => { s.eyes = 'wide'; }],
  [8.0, 99, (s, t) => { s.eyes = 'happy'; s.blush = 0.8; s.armL = 2.5 + Math.sin(t * TAU) * 1.2; s.armR = 2.5 - Math.sin(t * TAU) * 1.2; }],
];
function pose(s, t, p) { POSES.forEach(([a, b, fn]) => { if (during(t, a, b)) fn(s, t, p); }); }

function drawGround(t) {
  rr(-3000, 0, 6000, 900, 30); ctx.fillStyle = '#E9DDCB'; ctx.fill();
  ctx.fillStyle = '#F7EFE3'; ctx.fillRect(-3000, 0, 6000, 8);
}

// 按钮顶面和 Clawd 的脚用同一组数、同一条缓动，所以踩下去时始终贴着
const capTop = t => lerp(TL.UP, TL.DOWN, E.io(inv(TL.PRESS, TL.PRESS + 0.1, t)));
function drawButton(t) {
  const x = TL.BTN, top = capTop(t), col = party(t) ? MINT : RED;
  // 高度写成 -top - 10：不管按到哪，下沿都停在底座里，不会从下面漏出来
  softShadow(20, 8, 0.2); rr(x - 120, top, 240, -top - 10, 26); ctx.fillStyle = col; ctx.fill(); noShadow();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(x - 96, top + 8, 192, 10, 5); ctx.fill();                             // 高光
  rr(x - 160, -50, 320, 50, 14); ctx.fillStyle = '#4A443E'; ctx.fill();                                             // 底座画在后面，挡住按钮下半截
  ring(x, top, t, TL.PRESS, col, 260);
}

function drawSign(t) {
  const swing = party(t) ? Math.sin(t * TAU) * 0.05 : Math.sin(t * 1.3) * 0.01;
  ctx.save(); ctx.translate(480, 0); ctx.rotate(swing);
  ctx.fillStyle = '#A9825A'; ctx.fillRect(-9, -330, 18, 330);
  softShadow(24, 10, 0.18); rr(-150, -430, 300, 150, 18); ctx.fillStyle = '#FFF'; ctx.fill(); noShadow();
  ctx.lineWidth = 8; ctx.strokeStyle = party(t) ? MINT : RED; ctx.stroke();
  ctx.font = `900 ${party(t) ? 54 : 76}px ${FONT}`; ctx.fillStyle = party(t) ? MINT_D : RED; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(party(t) ? '再来一次' : '别 按', 0, -353);
  ctx.restore();
}

function drawParty(t) {
  if (!party(t)) return;
  const cols = [ORANGE, BLUE, MINT, WARN, '#FF7AA2'];
  // 彩旗：一面一面掉下来，再跟着拍子晃
  for (let i = 0; i < 13; i++) {
    const x = -520 + i * 120, y = -690 + 60 * Math.sin(Math.PI * i / 12), k = E.bounce(inv(TL.PARTY + i * 0.04, TL.PARTY + i * 0.04 + 0.6, t));
    ctx.save(); ctx.translate(x, y - 400 * (1 - k)); ctx.rotate(Math.sin(t * TAU + i) * 0.12);
    ctx.fillStyle = cols[i % 5]; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.lineTo(0, 90); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // 一直飘落的彩纸：位置只由 t 和编号决定
  for (let i = 0; i < 60; i++) {
    const y = -800 + ((t - TL.PARTY) * (160 + rnd(i) * 160) + rnd(i + 9) * 800) % 800, x = -560 + rnd(i + 5) * 1500 + Math.sin(t * 2 + i) * 20;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.globalAlpha = clamp((t - TL.PARTY) * 2); ctx.fillStyle = cols[i % 5]; ctx.fillRect(-9, -5, 18, 10); ctx.restore();
  }
}

function drawWorld(t) {
  drawParty(t); drawGround(t); drawSign(t); drawButton(t);
  drawClawdWorld(t);
  if (during(t, 5.75, 6.5)) emote('!', -340, -150, t, 5.75, 6.5);
}
