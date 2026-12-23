# clawd-Animation

用代码给 Clawd（那只橙色方块小家伙）做动画短片：做法、素材技巧，外加一个能直接跑的模板。

![示例短片](docs/images/preview.gif)

上面这段 20 秒的片子就是 [`template/`](template) 里的示例。没有图片素材、没有音频采样，画面是 Canvas 一笔笔画的，音乐和音效是 Node 算出来的波形。

## 快速开始

**只想看看**：下载仓库，双击 `template/index.html`，点播放（空格键暂停，可以拖进度条）。

**想听声音、导出视频**：需要 [Node.js](https://nodejs.org) 22 以上、Chrome 和 [ffmpeg](https://ffmpeg.org)，不用装任何 npm 包。

```bash
cd template
node make-audio.js                    # 合成配乐和音效 -> audio.wav
node export.mjs --stills=3,7.8,12.8   # 先抽几帧看看对不对
node export.mjs                       # 导出 -> out/index.mp4
```

**做自己的片子**：在仓库根目录运行

```bash
node new.mjs ../my-film        # 建一部空白片子，已经能播放
```

然后只改里面的 `timeline.js`（什么时候发生什么）和 `scenes.js`（画面里有什么）。

## 让 AI 帮你做

仓库里有一份写给 AI 的操作手册 [`AGENTS.md`](AGENTS.md)。用 Claude Code、Codex 这类能运行命令的工具打开这个仓库，说一句就行：

> 先读 AGENTS.md，照着做一部 12 秒的 Clawd 动画：Clawd 想关掉一个弹窗，结果越关越多。

网页版的 AI 不能运行命令，可以把 `AGENTS.md`、`docs/10-api.md`、`examples/button/` 里的两个 js 一起发给它，让它写出 `timeline.js` 和 `scenes.js`，你再放进新建的片子里。

写错了会有 `node check.js` 指出来，把它的输出原样贴回给 AI 就能改。

## 教程

| | 讲什么 |
|---|---|
| [01 工作流程](docs/01-workflow.md) | 从一个点子到成片，每一步做什么 |
| [02 画出 Clawd](docs/02-draw-clawd.md) | 方块坐标、表情、挤压拉伸、道具 |
| [03 时间轴、镜头和走位](docs/03-timeline-camera.md) | 一个文件管住画面和声音 |
| [04 怎么才不像 PPT](docs/04-not-a-slideshow.md) | 一镜到底、角色和内容互动 |
| [05 转场](docs/05-transitions.md) | 八种现成转场，以及怎么自己写 |
| [06 文字和气泡](docs/06-text-bubbles.md) | 逐字弹出、盖章、对话框 |
| [07 配乐和音效](docs/07-audio.md) | 不用素材，自己合成声音 |
| [08 素材技巧](docs/08-assets.md) | 代码画、SVG、AI 立绘分别怎么用 |
| [09 踩坑清单](docs/09-pitfalls.md) | 都是真踩过的，导出前过一遍 |
| [10 速查](docs/10-api.md) | 所有字段、函数、音效名，一页查完 |
| [11 动作手册](docs/11-recipes.md) | 推、踢、搬、跳、吓一跳……8 个直接抄 |
| [12 从零做一部片子](docs/12-walkthrough.md) | 跟着做一遍《别按那个按钮》 |
| [13 剧情怎么写](docs/13-story.md) | 公式、节奏，还有 10 个现成的点子 |

第一次做，建议先看 12，再翻 11，其他的用到再查。

## 目录

```
AGENTS.md            给 AI 的操作手册
new.mjs              新建一部片子
template/            引擎和 20 秒示例
  timeline.js          时间轴：镜头、走位、台词、转场、音效   ← 主要改这个
  scenes.js            画面和表演                             ← 和这个
  clawd.js             Clawd 本体
  engine.js            引擎：文字、气泡、镜头、转场、播放器
  make-audio.js        合成 wav
  check.js             自动检查时间轴：瞬移、出画、读不完、没卡拍……
  export.mjs           试画 / 抽帧 / 导出 mp4
  sheet.py             把抽出来的帧拼成一张图
  gallery.html         转场陈列室
examples/            blank 空白起步 · button 别按那个按钮 · recipes 动作练习场
assets/clawd/        透明背景的 Clawd PNG，16 张
tools/
  make_clawd_png.py    重新生成上面那些 PNG
  make_blink.py        给立绘补闭眼图，用来做眨眼
  make_recipes_doc.mjs 从练习场代码生成动作手册
```

![姿势一览](docs/images/poses.png)

## 说明

- 这是**非官方的粉丝作品**。Clawd 是 Anthropic 的吉祥物，形象归 Anthropic 所有。
- 仓库目前没有选许可证，想拿去用请先问仓库主人。
- 代码和文档由 Claude（Claude Code）编写，根据之前几部 Clawd 短片的制作过程整理。
