// 转场陈列室：每 2 秒演示一种转场，方便挑。每个卡片上写的是“接下来要用的转场”
(function () {
  const TL = { W: 1920, H: 1080, FPS: 30, DUR: 18, BPM: 120, B: 0.5, AUDIO: 'gallery.wav', GAP: 4000 };
  TL.NAMES = [['zoomin', '冲进去'], ['zoomout', '钻出来'], ['scroll', '网页上滚'], ['whip', '甩镜头 + 动态模糊'], ['iris', '按钮撑开'], ['tape', '警戒线扫屏'], ['confetti', '彩纸炸屏'], ['tvoff', '老电视关机'], ['完', '挑一个喜欢的']];
  const n = TL.NAMES.length, D = 2;
  TL.secAt = t => Math.min(n - 1, Math.floor(t / D));
  TL.groove = t => t < TL.DUR - 1 ? 1 : 0;
  TL.CAM = []; TL.CLAWD = []; TL.TRANS = []; TL.CUES = [];
  for (let i = 0; i < n; i++) {
    const a = i * D, b = a + D, x = i * TL.GAP;
    TL.CAM.push([a, x - 40, -190, 1.05], [b, x + 40, -190, 1.1]);
    TL.CLAWD.push([a, x, 120, 15, 'hold'], [b, x, 120, 15, 'hold']);
    if (i < n - 1) TL.TRANS.push([b, TL.NAMES[i][0], ...(TL.NAMES[i][0] === 'tvoff' ? [0.55, 0.8] : [0.45, 0.45])]);
  }
  const SND = { zoomin: 'impact', zoomout: 'impact', scroll: 'whoosh', whip: 'whoosh', iris: 'pop', tape: 'tape', confetti: 'tada', tvoff: 'tvoff' };
  TL.TRANS.forEach(([b, type, d0]) => TL.CUES.push([type === 'zoomin' || type === 'zoomout' || type === 'confetti' ? b : b - d0, SND[type]]));
  if (typeof module !== 'undefined') module.exports = TL; else window.TL = TL;
})();
