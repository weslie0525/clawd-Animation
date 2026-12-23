// 动作练习场：把 recipes.js 里的 8 个动作排成一排，每个 3 秒。
(function () {
  const R = typeof module !== 'undefined' ? require('./recipes.js') : RECIPES;
  const LEN = 3, GAP = 4000, TL = { W: 1920, H: 1080, FPS: 30, DUR: R.length * LEN, BPM: 120, B: 0.5, AUDIO: 'audio.wav', LEN, GAP };
  TL.groove = t => t > TL.DUR - 0.5 ? 0 : 0.7;
  TL.CAM = []; TL.CLAWD = []; TL.CUES = []; TL.SAY = []; TL.PCSAY = []; TL.TRANS = [];
  R.forEach((r, i) => {
    const T0 = i * LEN, X0 = i * GAP;                    // 搬动作就是这两个数：时间加 T0，x 加 X0
    TL.CAM.push([T0, X0 - 30, -260, 1.38], [T0 + LEN, X0 + 30, -260, 1.46]);
    r.route.forEach(([t, x, y, mode]) => TL.CLAWD.push([T0 + t, X0 + x, y, 11, mode]));
    r.cues.forEach(([t, name, arg]) => TL.CUES.push([T0 + t, name, arg]));
  });
  if (typeof module !== 'undefined') module.exports = TL; else window.TL = TL;
})();
