const which = t => Math.min(RECIPES.length - 1, Math.floor(t / TL.LEN));
function pose(s, t, p) { const i = which(t); RECIPES[i].pose(s, t - i * TL.LEN, { ...p, x: p.x - i * TL.GAP }); }
function poseAir(s, t) { const i = which(t); RECIPES[i].air?.(s, t - i * TL.LEN); }
function drawWorld(t) {
  const i = which(t), r = RECIPES[i], p = clawdPos(t);
  ctx.save(); ctx.translate(i * TL.GAP, 0);
  rr(-2000, 0, 4000, 900, 0); ctx.fillStyle = '#E9DDCB'; ctx.fill();
  ctx.font = `900 54px ${FONT}`; ctx.fillStyle = SUB; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${i + 1}  ${r.name}`, -610, -585);
  r.draw(t - i * TL.LEN, { ...p, x: p.x - i * TL.GAP });
  ctx.restore();
  drawClawdWorld(t);
}
