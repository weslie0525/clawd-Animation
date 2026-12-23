"""导出透明背景的 Clawd PNG（表情、动作、走路四帧）和总览图。需要 pip install pillow
    python tools/make_clawd_png.py
坐标和 template/clawd.js 里的 drawClawd 是同一套，改造型时两边一起改。"""
from pathlib import Path
from PIL import Image, ImageDraw

ORANGE, ORANGE_D, ORANGE_L, INK = '#D97757', '#B85F42', '#E8916F', '#1F1A17'
BLUSH, SWEAT = (255, 110, 130, 150), (90, 170, 255, 220)
U = 40                       # 1 个方块单位 = 40 像素
X0, Y0, X1, Y1 = -10, -12, 10, 1   # 画布范围（方块单位），留出举手和汗滴的位置
OUT = Path(__file__).parent.parent / 'assets' / 'clawd'


def clawd(eyes='open', arm_l=0, arm_r=0, legs_up=(0, 0, 0, 0), look=0, blush=False, sweat=False):
    w, h = (X1 - X0) * U, (Y1 - Y0) * U
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def R(x, y, ww, hh, c):
        d.rectangle([(x - X0) * U, (y - Y0) * U, (x - X0 + ww) * U - 1, (y - Y0 + hh) * U - 1], fill=c)

    def line(pts, width=0.45):
        d.line([((a - X0) * U, (b - Y0) * U) for a, b in pts], fill=INK, width=round(width * U), joint='curve')

    for lx, up in zip((-5, -3, 2, 4), legs_up):          # 四条腿
        R(lx, -2 - up, 1, 2, ORANGE_D)
    R(-6, -9, 12, 7, ORANGE)                              # 身体
    R(-6, -9, 12, 0.5, ORANGE_L)                          # 顶部高光
    R(-6, -2.6, 12, 0.6, ORANGE_D)                        # 底部阴影
    R(-8, -6 - arm_l, 2, 2, ORANGE)                       # 左手
    R(6, -6 - arm_r, 2, 2, ORANGE)                        # 右手

    E1, E2, Y = -4 + look * 0.7, 3 + look * 0.7, -7.6
    if eyes == 'open':
        R(E1, Y, 1, 2, INK); R(E2, Y, 1, 2, INK)
    elif eyes == 'wide':
        R(E1 - .2, Y - .4, 1.4, 2.6, INK); R(E2 - .2, Y - .4, 1.4, 2.6, INK)
    elif eyes == 'closed':
        R(E1 - .3, Y + 1.2, 1.6, .45, INK); R(E2 - .3, Y + 1.2, 1.6, .45, INK)
    elif eyes == 'flat':
        R(E1 - .3, Y + .8, 1.6, .5, INK); R(E2 - .3, Y + .8, 1.6, .5, INK)
    elif eyes == 'happy':
        for e in (E1, E2):
            line([(e - .4, Y + 1.7), (e + .5, Y + .6), (e + 1.4, Y + 1.7)])
    elif eyes == 'x':
        for e in (E1, E2):
            line([(e - .4, Y + .2), (e + 1.4, Y + 1.9)]); line([(e + 1.4, Y + .2), (e - .4, Y + 1.9)])

    if blush:
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); ld = ImageDraw.Draw(layer)
        for bx in (E1 - 1.3, E2 + .6):
            ld.rectangle([(bx - X0) * U, (Y + 2.3 - Y0) * U, (bx + 1.7 - X0) * U, (Y + 3.1 - Y0) * U], fill=BLUSH)
        img = Image.alpha_composite(img, layer)
    if sweat:
        d = ImageDraw.Draw(img); sx, sy = 6.6, -10
        d.ellipse([(sx - .5 - X0) * U, (sy - Y0) * U, (sx + .5 - X0) * U, (sy + 1.2 - Y0) * U], fill=SWEAT)
        d.polygon([((sx - X0) * U, (sy - .9 - Y0) * U), ((sx - .48 - X0) * U, (sy + .5 - Y0) * U), ((sx + .48 - X0) * U, (sy + .5 - Y0) * U)], fill=SWEAT)
    return img


POSES = {
    '01_stand': {},
    '02_blink': {'eyes': 'closed'},
    '03_happy': {'eyes': 'happy'},
    '04_surprised': {'eyes': 'wide'},
    '05_speechless': {'eyes': 'flat'},
    '06_dizzy': {'eyes': 'x'},
    '07_wave': {'eyes': 'happy', 'arm_r': 2.5},
    '08_cheer': {'eyes': 'happy', 'arm_l': 2.5, 'arm_r': 2.5},
    '09_shy': {'eyes': 'happy', 'blush': True},
    '10_sweat': {'eyes': 'flat', 'sweat': True},
    '11_look_left': {'look': -1},
    '12_look_right': {'look': 1},
}
WALK = [(0, .8, 0, .8), (0, 0, 0, 0), (.8, 0, .8, 0), (0, 0, 0, 0)]

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    frames = []
    for name, kw in POSES.items():
        im = clawd(**kw); im.save(OUT / f'{name}.png'); frames.append((name, im))
    for i, legs in enumerate(WALK, 1):
        im = clawd(legs_up=legs); im.save(OUT / f'walk_{i}.png'); frames.append((f'walk_{i}', im))

    # 总览图：浅色底，方便一眼看全
    cw, ch = frames[0][1].size; cols = 4; rows = -(-len(frames) // cols)
    sheet = Image.new('RGBA', (cols * cw, rows * ch), (250, 245, 238, 255))
    for i, (_, im) in enumerate(frames):
        sheet.alpha_composite(im, ((i % cols) * cw, (i // cols) * ch))
    sheet.convert('RGB').resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(Path(__file__).parent.parent / 'docs' / 'images' / 'poses.png')
    print('done', len(frames), 'PNG ->', OUT)
