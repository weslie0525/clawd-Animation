"""把 out/still_*.png 拼成一张带时间标注的总览图（需要 pip install pillow）
    python sheet.py 2.5 6 11.5                          ->  out/sheet.png
    python sheet.py --dir=../examples/button 2.5 6 11.5 ->  那个目录的 out/sheet.png
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

dirs = [a[6:] for a in sys.argv[1:] if a.startswith('--dir=')]
out, ts = (Path(__file__).parent / dirs[0] if dirs else Path(__file__).parent) / 'out', [a for a in sys.argv[1:] if not a.startswith('--')]
cols, w, h = 3, 640, 360
sheet = Image.new('RGB', (cols * w, -(-len(ts) // cols) * h), 'white')
font = ImageFont.load_default(28)
for i, t in enumerate(ts):
    im = Image.open(out / f'still_{t}.png').convert('RGB').resize((w, h), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 90, 36], fill='black')
    d.text((6, 0), t, fill='yellow', font=font)
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out / 'sheet.png')
print(out / 'sheet.png')
