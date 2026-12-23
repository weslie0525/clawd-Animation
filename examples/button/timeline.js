// 示例《别按那个按钮》12 秒。制作过程一步步写在 docs/12-walkthrough.md。
(function () {
  const TL = { W: 1920, H: 1080, FPS: 30, DUR: 12, BPM: 120, AUDIO: 'audio.wav' };
  TL.B = 60 / TL.BPM;

  // ① 关键时间点
  TL.SEE = 2.0;          // 走到按钮前，看见牌子
  TL.LEAVE = 4.0;        // 转身走开
  TL.TEMPT = 5.0;        // 停下，心里痒
  TL.PRESS = 7.0;        // 踩下去
  TL.PARTY = 7.5;        // 半拍安静之后，炸开

  // 道具位置
  TL.BTN = 200; TL.UP = -120; TL.DOWN = -70;            // 按钮中心 x；没按 / 按下时的顶面 y

  // ② 镜头：比 Clawd 早一点到；犹豫时慢慢推近；炸开时一下子拉远
  TL.CAM = [[0, -350, -230, 1.25], [1.8, 40, -240, 1.3], [4.0, 70, -240, 1.4], [5.0, -350, -210, 1.5], [6.0, -330, -200, 1.75], [6.6, 60, -240, 1.4], [7.4, 120, -230, 1.6], [7.7, 150, -330, 1.1], [12, 200, -340, 1.2]];
  TL.SHAKE = [[TL.PRESS, 10], [TL.PARTY, 20]];
  TL.TRANS = [[TL.PARTY, 'confetti', 0.1, 0.9]];         // 前半段很短：几乎是“砰”一下

  // ③ 律动：犹豫时完全安静，炸开后拉满
  TL.GROOVE = [[0, .6], [3.9, .6], [4, .4], [4.9, .4], [5, 0], [7.4, 0], [7.5, 1], [11, 1], [12, 0]];
  TL.groove = t => {
    const K = TL.GROOVE; if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (t - a) / (b - a); }
    return K[K.length - 1][1];
  };

  // ④ 路线
  const U = 11, X = TL.BTN;
  TL.CLAWD = [
    [0, -800, 0, U, 'hold'], [2.0, -60, 0, U, 'walk'], [4.0, -60, 0, U, 'hold'],
    [5.0, -420, 0, U, 'walk'], [6.0, -420, 0, U, 'hold'],
    [6.5, -60, 0, U, 'run'], [TL.PRESS, X, TL.UP, U, 'hop'], [TL.PRESS + 0.1, X, TL.DOWN, U, 'ride'], [8.0, X, TL.DOWN, U, 'hold'],
    [8.5, X, TL.DOWN, U, 'hop'], [9.0, X, TL.DOWN, U, 'hop'], [9.5, X, TL.DOWN, U, 'hop'], [10, X, TL.DOWN, U, 'hop'], [12, X, TL.DOWN, U, 'hold'],
  ];
  TL.HANG = [];

  // ⑤ 台词：全片只有两句
  TL.SAY = [[2.3, 3.8, '为什么不能按？'], [10.2, 11.7, '早说嘛！', 160, -330]];
  TL.PCSAY = [];

  // ⑥ 音效
  const C = TL.CUES = [[5.5, 'tick'], [5.75, 'tick'], [TL.PRESS, 'click'], [TL.PARTY, 'impact'], [TL.PARTY + 0.05, 'tada']];
  TL.SAY.forEach(([t]) => C.push([t, 'pop']));
  for (let i = 1; i < TL.CLAWD.length; i++) {
    const t0 = TL.CLAWD[i - 1][0], t1 = TL.CLAWD[i][0], mode = TL.CLAWD[i][4]; if (t0 === t1) continue;
    if (mode === 'hop') C.push([t0, 'hop'], [t1, 'land']);
    if (mode === 'walk' || mode === 'run') for (let t = t0; t < t1; t += mode === 'run' ? 0.14 : 0.25) C.push([t, 'step']);
  }
  if (typeof module !== 'undefined') module.exports = TL; else window.TL = TL;
})();
