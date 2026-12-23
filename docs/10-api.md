# 10 速查：所有能用的东西

时间单位是秒，长度单位是像素。

## timeline.js 的字段

| 字段 | 格式 | 说明 |
|---|---|---|
| `DUR` | 数字 | 片长 |
| `BPM` / `B` | 120 / `60 / BPM` | `B` 是一拍多少秒 |
| `AUDIO` | `'audio.wav'` | 声音文件名 |
| `CAM` | `[时间, x, y, 缩放]` | 镜头中心看向哪里。两条之间自动平滑过渡 |
| `CLAWD` | `[时间, x, y, 大小, 方式]` | **到达**这个点的时间和方式 |
| `HANG` | `[开始, 结束]` | 这段时间举着手、蹬着腿 |
| `SAY` | `[开始, 结束, 内容, x?, y?]` | Clawd 说话。`x` 是气泡**右**边缘，`y` 是顶边 |
| `PCSAY` | `[开始, 结束, 内容, x, y, 颜色?]` | 别人说话。`x` 是气泡**左**边缘，必须写 |
| `SHAKE` | `[时间, 幅度]` | 震 0.5 秒。落地 10，盖章 14，爆炸 20 |
| `TRANS` | `[分界, 类型, 提前, 之后, x?, y?]` | 类型见下 |
| `GROOVE` | `[时间, 0~1]` | 鼓点和律动强度 |
| `CUES` | `[时间, 音效名, 参数?]` | 音效 |

`CLAWD` 的方式：`hold` 停着、`walk` 走、`run` 跑、`hop` 跳、`drop` 掉落、`ride` 被带着移动。

`CLAWD` 和 `CAM` 里**同一时间写两条** = 瞬间切换，用在 `zoomin`、`zoomout` 这类换地方的转场。

转场类型：`zoomin` `zoomout` `scroll` `whip` `iris` `tape` `confetti` `tvoff`。

音效名：

| 类别 | 名字 |
|---|---|
| 说话、出现 | `pop` `send` `ding` `tada` `note`（参数 0、1、2，音越叠越多） |
| 动作 | `hop` `land` `step` `boing` `bonk`（踢、撞） `slide`（参数是秒数） |
| 界面 | `click` `tick` `buzzer` |
| 重击 | `stamp` `stampbig` `impact` `riser`（参数是秒数，放在重击之前） |
| 其他 | `whoosh` `tape` `tvoff` `snore` |

## scenes.js 要写的函数

| 函数 | 必须 | 说明 |
|---|---|---|
| `drawWorld(t, cam)` | 是 | 画世界。里面要调用一次 `drawClawdWorld(t)` |
| `pose(s, t, p)` | 否 | 脚着地时改 Clawd 的姿势 |
| `poseAir(s, t, p)` | 否 | 腾空时改姿势，默认是笑脸举手 |
| `drawOverlay(t)` | 否 | 画固定在屏幕上的东西（坐标 0~1920、0~1080） |

## Clawd 的姿势 `s`

| 参数 | 取值 |
|---|---|
| `eyes` | `'auto'` 平常会眨眼 · `'open'` · `'happy'` ^^ · `'wide'` 惊讶 · `'flat'` 无语 · `'closed'` 闭眼 · `'x'` 撞晕 · `'spiral'` 头晕 |
| `look` `lookY` | -1 ~ 1，往左右、上下看（上是负数） |
| `armL` `armR` | 0 放下，2.5 举手，3.6 吊着，-1.2 趴着 |
| `rot` | 倾斜，弧度。**正数往右倒**，±0.3 以内 |
| `sx` `sy` | 宽高倍数。用 `*=` 改，不要直接赋值，会盖掉落地的弹性 |
| `blush` `sweat` | 0 ~ 1 |
| `hat` `hatLift` `hatTilt` | 1 戴帽子，抬高几格，倾斜 |
| `lens` | `true` 举放大镜 |

常用组合：

```js
s.armR = 2.2 + Math.sin(t * 12) * 0.8;                                   // 挥手
s.armL = 2.5 + Math.sin(t * 8) * 1.2; s.armR = 2.5 - Math.sin(t * 8) * 1.2;   // 欢呼
s.eyes = 'closed'; s.sy *= 0.84; s.sx *= 1.08; s.armL = s.armR = -1.2;   // 趴着睡
s.rot = Math.sin(t * 60) * 0.025; s.eyes = 'wide'; s.sweat = 1;          // 发抖
s.eyes = 'flat'; s.look = -1;                                            // 假装不在意
```

## 算时间的小工具

| 函数 | 作用 | 例子 |
|---|---|---|
| `inv(a, b, t)` | 从 a 到 b 走了几成，自动卡在 0~1 | `inv(2, 3, 2.5)` → 0.5 |
| `lerp(a, b, k)` | a 和 b 之间按比例取值 | `lerp(0, 100, 0.3)` → 30 |
| `clamp(v, a, b)` | 限制范围，默认 0~1 | |
| `during(t, a, b)` | t 在不在这段里 | `if (during(t, 2, 4))` |
| `popIn(t, t0, 时长)` | 从 0 弹到 1，会冲过头一点 | 当缩放用 |
| `life(t, t0, t1)` | 弹出来、待着、缩回去 | 当缩放用 |
| `pulse(t)` | 每拍跳一下，0~1 | |
| `rnd(i)` | 固定的随机数 0~1 | `rnd(3)` 每次都一样 |

缓动 `E`：`E.out` 先快后慢（冲进来）、`E.in` 先慢后快（掉下去）、`E.io` 两头慢（移动）、`E.back` 冲过头、`E.bounce` 落地弹几下。

**一个动画基本就是这一行：**

```js
const x = lerp(起点, 终点, E.out(inv(开始, 结束, t)));
```

## 画东西

| 函数 | 作用 |
|---|---|
| `rr(x, y, w, h, r)` | 圆角矩形的路径。之后要自己 `ctx.fill()` 或 `ctx.stroke()` |
| `softShadow(模糊, 下移, 浓度)` … `noShadow()` | 阴影开、关，成对用 |
| `txt(字, x, y, t, 开始, 结束, 选项)` | 大字。选项：`size` `color` `outline`（描边粗细） `mode: 'stamp'`（盖章） |
| `chip(字, x, y, t, 开始, 结束, 选项)` | 小胶囊标签。选项：`size` `color` `bg` |
| `emote(字, x, y, t, 开始, 结束, 颜色)` | 头上冒 `!` `?` |
| `sparkleBurst(x, y, t, 开始, 个数, 半径, 颜色)` | 星星炸开，0.7 秒 |
| `ring(x, y, t, 开始, 颜色, 半径)` | 冲击圈，0.6 秒 |
| `zzz(x, y, t)` | 睡觉的 z |
| `drawClawdWorld(t)` | 按时间轴画 Clawd |
| `clawdPos(t)` | Clawd 此刻的 `{x, y, u, air, walk, ...}`，道具要跟着它时用 |

颜色：`ORANGE` `ORANGE_D` `ORANGE_L`（Clawd 专用）、`BLUE` `MINT` `MINT_D` `RED` `WARN`（黄）、`TEXT`（深字）`SUB`（灰字）`INK`（近黑）。

字体：`FONT`（普通）`MONO`（等宽）。写普通文字的完整写法：

```js
ctx.font = `700 34px ${FONT}`; ctx.fillStyle = TEXT;
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';     // 每次都要写
ctx.fillText('你好', x, y);
```

## 会动的道具模板

```js
function drawBox(t) {
  const x = 300, k = popIn(t, 2.0, 0.4);                   // 2.0 秒弹出来
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, 0);                                     // 先把原点挪到道具脚底
  ctx.rotate(Math.sin(t * 3) * 0.03);                      // 轻轻晃
  ctx.scale(k, k);                                         // 再缩放，就会从脚底长出来
  softShadow(24, 10, 0.18); rr(-60, -120, 120, 120, 14); ctx.fillStyle = BLUE; ctx.fill(); noShadow();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(-48, -112, 96, 10, 5); ctx.fill();   // 高光
  ctx.restore();
}
```

## 命令

| 命令 | 作用 |
|---|---|
| `node check.js` | 检查时间轴 |
| `node export.mjs --test` | 每 0.25 秒试画一帧，只看报不报错 |
| `node export.mjs --stills=1,2.5` | 抽帧到 `out/still_1.png` |
| `python sheet.py 1 2.5` | 拼成一张 `out/sheet.png` |
| `node make-audio.js` | 生成声音 |
| `node export.mjs` | 导出整片。`--from=3 --to=6` 只导一段，`--fps=60` 换帧率 |
