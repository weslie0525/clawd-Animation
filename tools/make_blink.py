"""给一张只有睁眼版的立绘补出闭眼 / 笑眼版，用来做眨眼。需要 pip install pillow
做法：在眼睛上铺一层羽化的肤色，再用 4 倍大小画眼线后缩小（边缘才平滑）。

    python tools/make_blink.py 原图.png 输出.png --eye 416,428,46,46 --eye 585,428,46,46 --skin 500,430
    --eye   眼睛中心x,中心y,半宽,半高（可以写多次）
    --skin  取肤色的点，选两眼之间、没有阴影的地方
    --kind  closed（︶，默认）或 happy（^）
    --line  眼线颜色，默认 #4A2E15；--grow 肤色补丁往外扩多少像素，眼睛没盖干净就调大
"""
import argparse, math
from PIL import Image, ImageColor, ImageDraw, ImageFilter

p = argparse.ArgumentParser()
p.add_argument('src'); p.add_argument('dst')
p.add_argument('--eye', action='append', required=True); p.add_argument('--skin', required=True)
p.add_argument('--kind', choices=['closed', 'happy'], default='closed')
p.add_argument('--line', default='#4A2E15'); p.add_argument('--width', type=float, default=7.5); p.add_argument('--grow', type=int, default=8)
a = p.parse_args()

nums = lambda s: [int(v) for v in s.split(',')]
S, img, color = 4, Image.open(a.src).convert('RGBA'), ImageColor.getrgb(a.line)
skin, alpha = img.getpixel(tuple(nums(a.skin)))[:3], img.getchannel('A')
for cx, cy, rx, ry in map(nums, a.eye):
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).ellipse([cx - rx - a.grow, cy - ry - a.grow, cx + rx + a.grow, cy + ry + a.grow], fill=255)
    patch = Image.new('RGBA', img.size, skin + (255,)); patch.putalpha(mask.filter(ImageFilter.GaussianBlur(2.2)))
    img = Image.alpha_composite(img, patch)
    big = Image.new('RGBA', (img.width * S, img.height * S), color + (0,)); d = ImageDraw.Draw(big); w = round(a.width * S)
    amp, base = (-0.62, 0.25) if a.kind == 'happy' else (0.38, 0.05)
    pts = [((cx - rx * 0.75 + rx * 1.5 * i / 30) * S, (cy + ry * base + math.sin(math.pi * i / 30) * ry * amp) * S) for i in range(31)]
    d.line(pts, fill=color + (255,), width=w, joint='curve')
    for x, y in (pts[0], pts[-1]): d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=color + (255,))   # 圆头
    img = Image.alpha_composite(img, big.resize(img.size, Image.LANCZOS))
img.putalpha(alpha)      # 透明边缘保持和原图一模一样
img.save(a.dst); print(a.dst)
