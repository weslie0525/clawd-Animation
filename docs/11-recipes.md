# 11 动作手册：直接抄

<!-- 这个文件由 tools/make_recipes_doc.mjs 生成，要改请改 examples/recipes/recipes.js -->

8 个试过能跑的动作。浏览器打开 [`examples/recipes/index.html`](../examples/recipes/index.html) 可以看到它们动起来，每个 3 秒。

![动作练习场](images/recipes.jpg)

（每行一个动作，从上到下就是下面的 1 ~ 8。）

## 怎么搬到自己的片子里

每个动作的时间都从 0 开始，x 以道具为中心。搬的时候定两个数：**`T0` 从第几秒开始，`X0` 放在哪里**。

```js
// timeline.js：路线的时间加 T0，x 加 X0，再补上大小 11。这里以“踢飞”为例，从第 5 秒开始，球在 x = 800
const T0 = 5, X0 = 800;
const kick = [[0.8, -115, 0, 'run'], [3, -115, 0, 'hold']].map(([t, x, y, mode]) => [T0 + t, X0 + x, y, 11, mode]);
TL.CLAWD = [ /* 前面的路线 */ ...kick /* 后面的路线 */ ];
C.push([T0 + 1.0, 'bonk']);                    // 音效时间也要加 T0（C 就是 TL.CUES）
TL.KICK = T0; TL.BALL = X0;                    // 留给 scenes.js 用

// scenes.js：表演和道具都换成自己的时间
const POSES = [[TL.KICK + 1.0, TL.KICK + 1.3, s => { s.rot = -0.3; s.armL = 2; s.eyes = 'flat'; }]];
function drawBall(t) {
  ctx.save(); ctx.translate(TL.BALL, 0);       // 挪到 X0
  t -= TL.KICK;                                // 换成从 0 开始的时间，下面照抄 draw 里的代码
  /* ... */
  ctx.restore();
}
```

注意：

- `T0` 要取 0.5 的倍数，动作才卡拍。
- 每个动作的第一条 `[0, ..., 'hold']` 是练习场的起点，搬的时候**去掉**，从你自己片子里 Clawd 当时的位置接过去，不然会瞬移（`check.js` 会提醒）。
- 看看 `POSES` 里前一段表演结束了没有。两条时间重叠时都会生效，比如跑过去踢球时还在挥手。
- 代码里的 `p` 是 Clawd 的位置。自己的片子里写 `const p = clawdPos(t)`（用没减过的时间），x 再减去 `X0`。

## 1 推开关

**用在：**开、关、调节、拖动任何东西

**关键：**推的时候身体要倾斜 `rot = 0.2`，看起来才在用力。旋钮位置从 `p.x` 算出来，手和旋钮不会分家。

```js
{
  name: '推开关',
  route: [[0, -420, 0, 'hold'], [0.5, -168, 0, 'run'], [1.0, -168, 0, 'hold'], [1.5, -58, 0, 'ride'], [2.0, -58, 0, 'hold'], [2.5, -58, 0, 'hop'], [3, -58, 0, 'hold']],
  cues: [[1.0, 'slide', 0.5], [1.5, 'click'], [1.55, 'ding']],
  pose(s, t) { if (during(t, 0.8, 1.55)) { s.rot = 0.2; s.eyes = 'flat'; s.look = 1; s.armR = 1; } else if (t >= 1.55) s.eyes = 'happy'; },
  draw(t, p) {
    const on = t >= 1.5, knob = t < 1.0 ? -55 : t < 1.5 ? p.x + 113 : 55;          // 推的时候，旋钮位置由 Clawd 决定
    rr(-100, -90, 200, 90, 45); ctx.fillStyle = on ? MINT : '#C9CED6'; ctx.fill();
    ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(knob, -45, 38, 0, TAU); ctx.fill();
    sparkleBurst(55, -45, t, 1.5, 10, 160, MINT);
  },
},
```

## 2 踢飞

**用在：**删除、拒绝、赶走

**关键：**先往前探 0.2 秒再踢。没有这个准备动作，东西就像自己飞走的。踢完让眼睛跟着看。

```js
{
  name: '踢飞',
  route: [[0, -520, 0, 'hold'], [0.8, -115, 0, 'run'], [3, -115, 0, 'hold']],
  cues: [[1.0, 'bonk'], [2.0, 'ding']],
  pose(s, t) {
    if (during(t, 0.8, 1.0)) { s.rot = 0.15; s.eyes = 'flat'; s.look = 1; }        // 先往前探，蓄力
    if (during(t, 1.0, 1.3)) { s.rot = -0.3; s.armL = 2; s.eyes = 'flat'; }        // 往后仰着踢出去
    if (t >= 1.3) { s.look = 1; s.lookY = -0.6; if (t > 2) s.eyes = 'happy'; }     // 目送它飞走
  },
  draw(t) {
    const k = Math.max(0, (t - 1.0) / 0.9), x = 900 * k, y = -40 - Math.sin(Math.PI * Math.min(k, 1)) * 420;      // 抛物线
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * 9);
    ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(0, 0, 40, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFF'; ctx.fillRect(-40, -7, 80, 14);
    ctx.restore();
    ring(-20, -45, t, 1.0, BLUE, 150);
  },
},
```

## 3 搬东西

**用在：**运送、上传、收集

**关键：**东西分四个阶段：地上、抛上头顶、跟着头走、抛出去。每个阶段的终点就是下一阶段的起点，所以不会跳。走路时加一点上下晃。

```js
{
  name: '搬东西',
  route: [[0, -520, 0, 'hold'], [0.5, -300, 0, 'run'], [1.0, -300, 0, 'hold'], [2.0, 160, 0, 'walk'], [3, 160, 0, 'hold']],
  cues: [[0.75, 'hop'], [1.0, 'pop'], [2.25, 'hop'], [2.5, 'land']],
  pose(s, t) { if (during(t, 0.7, 2.25)) { s.armL = s.armR = 3; } if (during(t, 1, 2.25)) s.sweat = 1; if (t >= 2.5) s.eyes = 'happy'; },
  draw(t, p) {
    // 四个阶段：在地上 → 抛上头顶 → 跟着头走 → 抛到终点
    const head = [p.x, p.y - 9 * p.u - 45], arc = (a, b, k, h) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(Math.PI * k) * h];
    const c = t < 0.75 ? [-300 + 160, -45] : t < 1.0 ? arc([-140, -45], head, inv(0.75, 1.0, t), 60) : t < 2.25 ? head : arc(head, [400, -45], inv(2.25, 2.5, t), 80);
    const bob = during(t, 1, 2) ? Math.sin(t * 2.4 * TAU) * 4 : 0;
    softShadow(16, 6, 0.18); rr(c[0] - 55, c[1] - 45 + bob, 110, 90, 8); ctx.fillStyle = '#D9A866'; ctx.fill(); noShadow();
    ctx.fillStyle = '#B98A48'; ctx.fillRect(c[0] - 9, c[1] - 45 + bob, 18, 90);
  },
},
```

## 4 踩着柱子上楼

**用在：**数据增长、步骤、进度

**关键：**柱子在落脚前 0.05 秒长好。如果同时长好，会有一瞬间踩空。

```js
{
  name: '踩着柱子上楼',
  route: [[0, -560, 0, 'hold'], [0.5, -320, -60, 'hop'], [1.0, -160, -130, 'hop'], [1.5, 0, -210, 'hop'], [2.0, 160, -300, 'hop'], [2.5, 320, -420, 'hop'], [3, 320, -420, 'hold']],
  cues: [[0.5, 'note', 0], [1.0, 'note', 1], [1.5, 'note', 2], [2.0, 'note', 2], [2.5, 'tada']],
  pose(s, t) { if (t > 2.5) { s.eyes = 'happy'; s.armL = s.armR = 2.5 + Math.sin(t * 12) * 0.8; } },
  draw(t) {
    [60, 130, 210, 300, 420].forEach((h, i) => {
      const land = 0.5 * (i + 1), k = E.out(inv(land - 0.4, land - 0.05, t)), hh = h * k, x = -320 + 160 * i;      // 落脚前 0.05 秒长好
      if (hh < 1) return;
      rr(x - 65, -hh, 130, hh, [14, 14, 0, 0]); ctx.fillStyle = t >= land ? ORANGE_L : '#E3D6C4'; ctx.fill();
    });
  },
},
```

## 5 吓一跳

**用在：**报错、警告、惊喜

**关键：**东西弹出来和 Clawd 起跳在同一刻，往后跳。落地以后发抖：很快、很小地晃。腾空时默认是笑脸，要用 `air` 改掉。

```js
{
  name: '吓一跳',
  route: [[0, -80, 0, 'hold'], [1.0, -80, 0, 'hold'], [1.25, -330, 0, 'hop'], [3, -330, 0, 'hold']],
  cues: [[1.0, 'buzzer'], [1.02, 'boing']],
  pose(s, t) {
    if (t < 1.0) s.look = 1;
    if (t >= 1.25) { s.eyes = 'wide'; s.look = 1; s.sweat = 1; s.rot = Math.sin(t * 60) * 0.025; s.armL = s.armR = 1; }   // 发抖 = 很快很小的左右晃
  },
  air(s) { s.eyes = 'wide'; },                                                     // 腾空默认是笑脸，被吓到时要改掉
  draw(t) {
    const k = popIn(t, 1.0, 0.25); if (t < 1.0) { rr(110, -20, 160, 20, 6); ctx.fillStyle = '#4A443E'; ctx.fill(); return; }
    ctx.save(); ctx.translate(190, 0); ctx.scale(k, k);
    ctx.fillStyle = WARN; ctx.beginPath(); ctx.moveTo(0, -300); ctx.lineTo(170, 0); ctx.lineTo(-170, 0); ctx.closePath(); ctx.fill();
    ctx.font = `900 150px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, -100);
    ctx.restore();
  },
},
```

## 6 帽子从天而降

**用在：**换身份、开场亮相

**关键：**`E.bounce` 让帽子落下后弹两下。第一次碰到头时身体缩一下，才有重量。

```js
{
  name: '帽子从天而降',
  route: [[0, 0, 0, 'hold'], [3, 0, 0, 'hold']],
  cues: [[0.5, 'whoosh'], [1.0, 'land'], [2.0, 'pop']],
  pose(s, t) {
    if (t >= 0.5) { s.hat = 1; s.hatLift = 36 * (1 - E.bounce(inv(0.5, 1.2, t))); }
    if (during(t, 0.4, 0.9)) { s.lookY = -1; s.eyes = 'wide'; }
    if (during(t, 0.95, 1.2)) { s.sy *= 0.85; s.sx *= 1.12; s.eyes = 'closed'; }    // 被砸得一缩
    if (during(t, 1.5, 2.0)) s.look = 1;
    if (t >= 2.0) { const q = Math.sin(Math.PI * inv(2.0, 2.8, t)); s.hatLift = 3 * q; s.hatTilt = -0.35 * q; s.armR = 3 * q; s.eyes = 'happy'; }   // 脱帽致意
  },
  draw() {},
},
```

## 7 骑进度条

**用在：**加载、下载、等待

**关键：**中间故意停半秒再冲到底，比匀速有意思得多。百分比由 Clawd 的位置算出来。

```js
{
  name: '骑进度条',
  route: [[0, -500, 0, 'hold'], [0.5, -400, -80, 'hop'], [1.5, 200, -80, 'ride'], [2.0, 200, -80, 'hold'], [2.25, 400, -80, 'ride'], [3, 400, -80, 'hold']],
  cues: [[0.6, 'slide', 0.9], [2.25, 'ding']],
  pose(s, t) { if (during(t, 0.5, 1.5)) { s.eyes = 'happy'; s.rot = -0.08; } if (during(t, 1.5, 2.0)) { s.eyes = 'flat'; s.lookY = 1; } if (t >= 2.25) { s.eyes = 'happy'; s.armL = s.armR = 2.8; } },
  draw(t, p) {
    const x = t < 0.5 ? -400 : clamp(p.x, -400, 400), pct = Math.round((x + 400) / 8);                             // 进度 = Clawd 站到哪
    rr(-420, -80, 840, 80, 40); ctx.fillStyle = '#E3D6C4'; ctx.fill();
    rr(-420, -80, x + 420 + 40, 80, 40); ctx.fillStyle = pct >= 100 ? MINT : BLUE; ctx.fill();
    ctx.font = `900 40px ${FONT}`; ctx.fillStyle = TEXT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pct + '%', 0, -40);
  },
},
```

## 8 敲键盘

**用在：**写代码、聊天、搜索

**关键：**两只手轮流抬，每秒 8 次。字数用 `Math.floor` 算，一个一个蹦出来。

```js
{
  name: '敲键盘',
  route: [[0, -190, 0, 'hold'], [3, -190, 0, 'hold']],
  cues: Array.from({ length: 11 }, (_, i) => [0.5 + i * 0.125, 'tick']).concat([[2.25, 'ding']]),
  pose(s, t) {
    s.look = 1;
    if (during(t, 0.5, 1.9)) { const h = Math.floor(t * 8) % 2; s.armL = h ? 1.2 : 0; s.armR = h ? 0 : 1.2; s.eyes = 'open'; }   // 两只手轮流抬
    if (t >= 2.25) { s.eyes = 'happy'; s.armR = 2.5; }
  },
  draw(t) {
    softShadow(24, 10, 0.18); rr(-20, -330, 480, 290, 18); ctx.fillStyle = '#2A2F3A'; ctx.fill(); noShadow();
    rr(-90, -36, 580, 36, 10); ctx.fillStyle = '#C9CED6'; ctx.fill();
    const text = '做动画中…', n = Math.floor(clamp((t - 0.5) * 4, 0, text.length)), caret = Math.floor(t * 4) % 2 ? '' : '▌';
    ctx.font = `700 44px ${MONO}`; ctx.fillStyle = t >= 2.25 ? '#5FE3AE' : '#FFF'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(t >= 2.25 ? '完成 ✓' : [...text].slice(0, n).join('') + caret, 20, -190);
  },
},
```
