// 空白片子：6 秒，Clawd 走进来，跳一下，说一句话。从这里开始改。单位：秒、像素。
(function () {
  const TL = { W: 1920, H: 1080, FPS: 30, DUR: 6, BPM: 120, AUDIO: 'audio.wav' };
  TL.B = 60 / TL.BPM;                                    // 一拍 0.5 秒

  // ① 关键时间点：先写这里，后面都引用它，别到处写死数字
  TL.LAND = 2.5;

  // ② 镜头 [时间, 看向x, 看向y, 缩放]
  TL.CAM = [[0, -120, -240, 1.2], [2.5, 0, -260, 1.3], [6, 40, -260, 1.4]];
  TL.SHAKE = [];                                         // [[时间, 幅度]]
  TL.TRANS = [];                                         // [[分界时间, 类型, 提前, 之后, 世界x?, 世界y?]]

  // ③ 律动强度 0 ~ 1：[[时间, 强度], ...]，中间自动过渡
  TL.GROOVE = [[0, .5], [2, .5], [2.5, 1], [5.5, 1], [6, 0]];
  TL.groove = t => {
    const K = TL.GROOVE; if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (t - a) / (b - a); }
    return K[K.length - 1][1];
  };

  // ④ Clawd 路线 [时间, x, y(脚底，地面是 0，往上是负数), 大小, 怎么到这里 hold|walk|run|hop|drop|ride]
  TL.CLAWD = [
    [0, -700, 0, 11, 'hold'], [2.0, 0, 0, 11, 'walk'],
    [TL.LAND, 0, 0, 11, 'hop'], [6, 0, 0, 11, 'hold'],
  ];
  TL.HANG = [];                                          // [[开始, 结束]] 这段时间举着手吊着

  // ⑤ 台词 [开始, 结束, 内容, 气泡x?, 气泡y?]
  TL.SAY = [[3.0, 4.6, '你好呀～']];
  TL.PCSAY = [];                                         // 别的角色 [开始, 结束, 内容, x, y, 边框颜色]

  // ⑥ 音效 [时间, 名字, 参数?]。脚步、起跳、落地会自动加
  const C = TL.CUES = [];
  TL.SAY.forEach(([t]) => C.push([t, 'pop'])); TL.PCSAY.forEach(([t]) => C.push([t, 'send']));
  for (let i = 1; i < TL.CLAWD.length; i++) {
    const t0 = TL.CLAWD[i - 1][0], t1 = TL.CLAWD[i][0], mode = TL.CLAWD[i][4]; if (t0 === t1) continue;
    if (mode === 'hop') C.push([t0, 'hop'], [t1, 'land']);
    if (mode === 'drop') C.push([t1, 'land']);
    if (mode === 'walk' || mode === 'run') for (let t = t0; t < t1; t += mode === 'run' ? 0.14 : 0.25) C.push([t, 'step']);
  }
  if (typeof module !== 'undefined') module.exports = TL; else window.TL = TL;
})();
