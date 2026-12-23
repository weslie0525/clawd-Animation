// 从 examples/recipes/recipes.js 生成 docs/11-recipes.md，文档里的代码就永远和能跑的代码一致。
//   node tools/make_recipes_doc.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(path.join(root, 'examples/recipes/recipes.js'), 'utf8').replaceAll('\r\n', '\n');
const WHY = {
  推开关: ['开、关、调节、拖动任何东西', '推的时候身体要倾斜 `rot = 0.2`，看起来才在用力。旋钮位置从 `p.x` 算出来，手和旋钮不会分家。'],
  踢飞: ['删除、拒绝、赶走', '先往前探 0.2 秒再踢。没有这个准备动作，东西就像自己飞走的。踢完让眼睛跟着看。'],
  搬东西: ['运送、上传、收集', '东西分四个阶段：地上、抛上头顶、跟着头走、抛出去。每个阶段的终点就是下一阶段的起点，所以不会跳。走路时加一点上下晃。'],
  踩着柱子上楼: ['数据增长、步骤、进度', '柱子在落脚前 0.05 秒长好。如果同时长好，会有一瞬间踩空。'],
  吓一跳: ['报错、警告、惊喜', '东西弹出来和 Clawd 起跳在同一刻，往后跳。落地以后发抖：很快、很小地晃。腾空时默认是笑脸，要用 `air` 改掉。'],
  帽子从天而降: ['换身份、开场亮相', '`E.bounce` 让帽子落下后弹两下。第一次碰到头时身体缩一下，才有重量。'],
  骑进度条: ['加载、下载、等待', '中间故意停半秒再冲到底，比匀速有意思得多。百分比由 Clawd 的位置算出来。'],
  敲键盘: ['写代码、聊天、搜索', '两只手轮流抬，每秒 8 次。字数用 `Math.floor` 算，一个一个蹦出来。'],
};
let out = `# 11 动作手册：直接抄

<!-- 这个文件由 tools/make_recipes_doc.mjs 生成，要改请改 examples/recipes/recipes.js -->

8 个试过能跑的动作。浏览器打开 [\`examples/recipes/index.html\`](../examples/recipes/index.html) 可以看到它们动起来，每个 3 秒。

![动作练习场](images/recipes.jpg)

（每行一个动作，从上到下就是下面的 1 ~ 8。）

## 怎么搬到自己的片子里

每个动作的时间都从 0 开始，x 以道具为中心。搬的时候定两个数：**\`T0\` 从第几秒开始，\`X0\` 放在哪里**。

\`\`\`js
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
\`\`\`

注意：

- \`T0\` 要取 0.5 的倍数，动作才卡拍。
- 每个动作的第一条 \`[0, ..., 'hold']\` 是练习场的起点，搬的时候**去掉**，从你自己片子里 Clawd 当时的位置接过去，不然会瞬移（\`check.js\` 会提醒）。
- 看看 \`POSES\` 里前一段表演结束了没有。两条时间重叠时都会生效，比如跑过去踢球时还在挥手。
- 代码里的 \`p\` 是 Clawd 的位置。自己的片子里写 \`const p = clawdPos(t)\`（用没减过的时间），x 再减去 \`X0\`。

`;
[...src.matchAll(/\/\/#(\d+) (.+)\n([\s\S]*?)(?=\/\/#)/g)].forEach(([, n, name, code]) => {
  if (!WHY[name]) throw new Error('没有写说明：' + name);
  out += `## ${n} ${name}\n\n**用在：**${WHY[name][0]}\n\n**关键：**${WHY[name][1]}\n\n\`\`\`js\n${code.trim()}\n\`\`\`\n\n`;
});
writeFileSync(path.join(root, 'docs/11-recipes.md'), out.trimEnd() + '\n'); console.log('docs/11-recipes.md');
