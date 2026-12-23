// 示例短片《Clawd 的待办清单》的时间轴。画面和声音都从这里读时间点（单位：秒），所以永远对得上。
// 120 BPM，一拍 0.5 秒：重要动作都落在 .0 或 .5 上，不用听歌也知道会卡点。
(function () {
  const TL = { W: 1920, H: 1080, FPS: 30, DUR: 20, BPM: 120, AUDIO: 'audio.wav' };
  TL.B = 60 / TL.BPM;

  // ---- 世界里的东西摆在哪（y=0 是地面，往上是负数） ----
  TL.WIN = { x: 500, y: -620, w: 800, h: 500 };        // 待办窗口
  TL.THUMB = [-540, -280];                              // 滚动条滑块顶部：开始、结束
  TL.ROW_H = 110; TL.SCROLL = 770;                      // 每行高度、列表一共滚多远
  TL.ROW = 9;                                           // 被踩的那一行
  TL.FOLDER = [2000, 0];
  const IN = TL.IN = [20000, 0];                        // “文件夹里面”是很远处的另一块地方
  const at = (x, y) => [IN[0] + x, IN[1] + y];
  TL.STEPS = [[-420, 60, '画'], [0, -80, '动'], [420, -220, '响']];

  // ---- 关键时间点 ----
  TL.WAKE = 1.5; TL.TITLE = 2.5; TL.GRAB = 5.5; TL.LETGO = 7.0; TL.STOMP = 7.5; TL.DIVE = 10; TL.LIT = [10.5, 11.5, 12.5]; TL.BACK = 14; TL.DONE = 15.5;

  // 镜头：[时间, 世界x, 世界y, 缩放]；同一时间写两次 = 硬切
  TL.CAM = [
    [0, 0, -120, 1.6], [1.5, 20, -150, 1.5], [2.5, 0, -260, 1.15], [4.0, 60, -270, 1.12],
    [5.3, 900, -330, 1.15], [7.0, 940, -320, 1.25], [7.5, 930, -330, 1.3], [8.5, 1000, -320, 1.2], [9.6, 1850, -220, 1.3], [10, 1980, -160, 1.5],
    [10, ...at(-380, -60), 1.2], [11.4, ...at(-150, -120), 1.15], [12.5, ...at(200, -200), 1.15], [14, ...at(120, -190), 1.05],
    [14, 2050, -230, 1.2], [15.3, 2360, -290, 1.25], [20, 2390, -300, 1.32],
  ];
  TL.SHAKE = [[TL.STOMP, 14], [TL.DIVE, 12], [TL.DONE, 14]];
  // 律动强度：鼓点、点头、背景闪动都看它
  TL.GROOVE = [[0, 0], [1.9, 0], [2, .5], [4, .5], [4.01, 1], [9.4, 1], [9.5, .2], [10, .2], [10.01, .7], [13.4, .7], [13.5, .2], [14, .2], [14.01, 1], [19, 1], [20, 0]];
  TL.groove = t => {
    const K = TL.GROOVE; if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, va] = K[i - 1], [b, vb] = K[i]; return va + (vb - va) * (t - a) / (b - a); }
    return K[K.length - 1][1];
  };
  // 转场：[分界时间, 类型, 提前多久, 之后多久, 世界x, 世界y]
  TL.TRANS = [[TL.DIVE, 'zoomin', 0.4, 0.4, 2000, -100], [TL.BACK, 'zoomout', 0.4, 0.5, 2000, -100]];

  // Clawd 路线：[时间, 世界x, 世界y(脚底), 大小u, 怎么到这里 hold|walk|run|hop|drop|ride]
  const U = 11, rowTop = -540 + TL.ROW * TL.ROW_H - TL.SCROLL;
  TL.CLAWD = [
    [0, 0, 0, U, 'hold'], [1.5, 0, 0, U, 'hold'], [2.0, 0, 0, U, 'hop'], [4.0, 0, 0, U, 'hold'], [5.0, 900, 0, U, 'run'],
    [5.5, 1275, TL.THUMB[0] + 170, U, 'hop'], [7.0, 1275, TL.THUMB[1] + 170, U, 'ride'], [7.5, 1000, rowTop, U, 'hop'], [8.5, 1000, rowTop, U, 'hold'],
    [9.0, 1500, 0, U, 'hop'], [9.5, 1740, 0, U, 'run'], [10, 2000, -90, 4, 'hop'],                    // 越跳越小，钻进文件夹
    [10, ...at(-420, -430), U, 'hold'], [10.5, ...at(-420, 60), U, 'drop'], [11.0, ...at(-420, 60), U, 'hold'], [11.5, ...at(0, -80), U, 'hop'],
    [12.0, ...at(0, -80), U, 'hold'], [12.5, ...at(420, -220), U, 'hop'], [14, ...at(420, -220), U, 'hold'],
    [14, 2000, -90, 4, 'hold'], [14.5, 2400, 0, U, 'hop'], [15.0, 2400, 0, U, 'hold'], [15.5, 2400, 0, U, 'hop'], [20, 2400, 0, U, 'hold'],
  ];
  TL.HANG = [[TL.GRAB, TL.LETGO]];                       // 这段时间手举着、脚乱蹬

  // 台词：[开始, 结束, 内容, 气泡x?, 气泡y?]。不写坐标就放在开口那一刻 Clawd 的左上方（之后不会跟着走）
  TL.SAY = [[2.2, 3.8, '今天要干嘛来着？', -40, -300], [7.7, 8.5, '就是它！', 960, -520], [16.4, 18.6, '下班～']];
  TL.PCSAY = [[12.7, 13.6, '三样都齐啦！', ...at(520, -480), '#19C37D']];

  // ---- 音效：[时间, 名字, 参数?] ----
  const C = TL.CUES = [[0.4, 'snore'], [TL.WAKE, 'boing'], [TL.TITLE, 'stampbig'], [TL.GRAB, 'click'], [TL.STOMP, 'stamp'], [TL.STOMP + 0.1, 'ding'], [9.5, 'riser', 0.5], [TL.DIVE, 'impact'], [13.5, 'riser', 0.5], [TL.BACK, 'impact'], [TL.DONE, 'stampbig'], [TL.DONE + 0.05, 'tada']];
  for (let t = TL.GRAB + 0.1; t < TL.LETGO; t += 0.1) C.push([t, 'tick']);
  TL.LIT.forEach((t, i) => C.push([t, 'note', i]));
  TL.SAY.forEach(([t]) => C.push([t, 'pop'])); TL.PCSAY.forEach(([t]) => C.push([t, 'send']));
  TL.autoCues = K => {                                   // 脚步、起跳、落地不用手写，从路线里自动生成
    for (let i = 1; i < K.length; i++) {
      const t0 = K[i - 1][0], t1 = K[i][0], mode = K[i][4]; if (t0 === t1) continue;
      if (mode === 'hop') C.push([t0, 'hop'], [t1, 'land']);
      if (mode === 'drop') C.push([t1, 'land']);
      if (mode === 'walk' || mode === 'run') for (let t = t0; t < t1; t += mode === 'run' ? 0.14 : 0.25) C.push([t, 'step']);
    }
  };
  TL.autoCues(TL.CLAWD);
  if (typeof module !== 'undefined') module.exports = TL; else window.TL = TL;
})();
