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

**做自己的片子**：复制一份 `template/`，改 `timeline.js`（什么时候发生什么）和 `scenes.js`（画面里有什么）。别的文件一般不用动。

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

## 目录

```
template/            能跑的模板
  timeline.js          时间轴：镜头、走位、台词、转场、音效   ← 主要改这个
  scenes.js            画面和表演                             ← 和这个
  clawd.js             Clawd 本体
  engine.js            引擎：文字、气泡、镜头、转场、播放器
  make-audio.js        合成 wav
  export.mjs           抽帧 / 导出 mp4
  sheet.py             把抽出来的帧拼成一张图
  gallery.html         转场陈列室
assets/clawd/        透明背景的 Clawd PNG，16 张
tools/
  make_clawd_png.py    重新生成上面那些 PNG
  make_blink.py        给立绘补闭眼图，用来做眨眼
```

![姿势一览](docs/images/poses.png)

## 说明

- 这是**非官方的粉丝作品**。Clawd 是 Anthropic 的吉祥物，形象归 Anthropic 所有。
- 仓库目前没有选许可证，想拿去用请先问仓库主人。
- 代码和文档由 Claude（Claude Code）编写，根据之前几部 Clawd 短片的制作过程整理。
