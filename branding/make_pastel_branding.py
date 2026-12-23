# -*- coding: utf-8 -*-
"""K-Pop Fan Studio x Seoul Local Lab — pastel minimal branding assets.

Same design language as projects/seoul-local-lab-fb-branding (blush / sky / lilac /
mint + N Seoul Tower line art, deep plum text).

Outputs (in this folder):
  favicon_pastel.svg                         — pastel disc + N Seoul Tower favicon
  og_kpop_fan_studio_pastel_1200x630.png     — Open Graph / Twitter card image
  apple_touch_icon_180.png                   — 180x180 PNG (from pastel avatar)
  seoul_local_lab_avatar_pastel.png          — 800x800 avatar (copy of Ko-fi/FB kit)
  seoul_local_lab_cover_pastel.png           — 1200x400 cover (copy of Ko-fi kit)
"""
import os, shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
FB_DIR = os.path.join(ROOT, "projects", "seoul-local-lab-fb-branding")
KOFI_DIR = os.path.join(ROOT, "projects", "seoul-local-lab-kofi-branding")
FONTS = os.path.join(ROOT, "etsy", "product1-kpop-seoul-guide", "fonts")

PLUM = (74, 59, 107)
PLUM_SOFT = (120, 104, 158)
WHITE = (255, 255, 255)


def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(w, h, c1, c2, c3, c4=None):
    c4 = c4 or c3
    img = Image.new("RGB", (w, h))
    px = img.load()
    for y in range(h):
        ty = y / max(1, h - 1)
        left = lerp(c1, c3, ty)
        right = lerp(c2, c4, ty)
        for x in range(w):
            tx = x / max(1, w - 1)
            px[x, y] = lerp(left, right, tx)
    return img.convert("RGBA")


def blob(base, cx, cy, r, color, alpha=110, blur=60):
    mask = Image.new("L", base.size, 0)
    ImageDraw.Draw(mask).ellipse([cx - r, cy - r, cx + r, cy + r], fill=alpha)
    mask = mask.filter(ImageFilter.GaussianBlur(blur))
    solid = Image.new("RGBA", base.size, tuple(color) + (255,))
    out = Image.composite(solid, base, mask)
    if base.mode == "RGBA":
        out.putalpha(base.getchannel("A"))
    return out


def sparkle(img, cx, cy, r, color, alpha=255):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    k = 0.26 * r
    pts = [(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k),
           (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)]
    d.polygon(pts, fill=color + (alpha,))
    return Image.alpha_composite(img, layer)


def spaced_width(text, fnt, spacing=0.0):
    d = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    return sum(d.textlength(ch, font=fnt) + spacing for ch in text) - spacing


def draw_spaced(img, x, y, text, fnt, fill, spacing=0.0, align="left"):
    d = ImageDraw.Draw(img)
    total = spaced_width(text, fnt, spacing)
    if align == "center":
        x = x - total / 2
    elif align == "right":
        x = x - total
    bb = d.textbbox((0, 0), "Hg", font=fnt)
    cy = y - bb[1]
    cx = x
    for ch in text:
        d.text((cx, cy), ch, font=fnt, fill=fill)
        cx += d.textlength(ch, font=fnt) + spacing
    return total


def draw_tower(d, cx, base_y, h, color, w=6):
    top = base_y - h
    d.line([(cx, top), (cx, top + h * 0.16)], fill=color, width=max(2, w - 2))
    pw, ph = h * 0.20, h * 0.075
    d.rounded_rectangle([cx - pw / 2, top + h * 0.15, cx + pw / 2, top + h * 0.15 + ph],
                        radius=ph * 0.45, outline=color, width=w)
    d.line([(cx - pw * 0.36, top + h * 0.15 + ph + h * 0.028),
            (cx + pw * 0.36, top + h * 0.15 + ph + h * 0.028)], fill=color, width=w)
    sw_top, sw_bot = h * 0.075, h * 0.14
    y0 = top + h * 0.155 + ph + h * 0.028
    d.line([(cx - sw_top, y0), (cx - sw_bot, base_y)], fill=color, width=w)
    d.line([(cx + sw_top, y0), (cx + sw_bot, base_y)], fill=color, width=w)
    d.arc([cx - h * 0.22, base_y - h * 0.07, cx + h * 0.22, base_y + h * 0.07],
          start=180, end=360, fill=color, width=w)


def hanok_roof(d, cx, y, w, color, width=5):
    half = w / 2
    lift = w * 0.085
    d.arc([cx - half, y - lift, cx, y + lift], start=270, end=360, fill=color, width=width)
    d.arc([cx, y - lift, cx + half, y + lift], start=180, end=270, fill=color, width=width)
    d.line([(cx - half, y), (cx + half, y)], fill=color, width=width)


def make_favicon():
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe1ea"/>
      <stop offset="0.5" stop-color="#e6dcff"/>
      <stop offset="1" stop-color="#d6f0fb"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#g)"/>
  <circle cx="32" cy="32" r="24" fill="#ffffff" fill-opacity="0.92"/>
  <g fill="none" stroke="#4a3b6b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M32 10.5 V16.5"/>
    <rect x="25.5" y="16.5" width="13" height="4.4" rx="2.1"/>
    <path d="M27.3 22.6 H36.7"/>
    <path d="M29.2 22.6 L26.2 47.5"/>
    <path d="M34.8 22.6 L37.8 47.5"/>
    <path d="M19 47.5 Q32 41.5 45 47.5"/>
  </g>
  <path d="M48 12 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 z" fill="#f2a3bf"/>
  <path d="M13.5 22 l1 2.1 2.1 1 -2.1 1 -1 2.1 -1 -2.1 -2.1 -1 2.1 -1 z" fill="#8ec9ea"/>
</svg>
"""
    out = os.path.join(HERE, "favicon_pastel.svg")
    with open(out, "w", encoding="utf-8") as f:
        f.write(svg)
    print("saved", out)


def make_og():
    W, H = 1200, 630
    img = gradient(W, H, (255, 223, 232), (231, 222, 255), (255, 231, 224), (214, 245, 236))
    img = blob(img, 120, 100, 280, (255, 205, 220), 120, 90)
    img = blob(img, 1100, 560, 300, (255, 214, 205), 120, 100)
    img = blob(img, 1070, 90, 230, (210, 228, 255), 130, 80)
    img = blob(img, 80, 560, 250, (208, 242, 232), 120, 90)

    gmask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(gmask).ellipse([W / 2 - 500, 40, W / 2 + 500, 400], fill=140)
    gmask = gmask.filter(ImageFilter.GaussianBlur(70))
    img = Image.composite(Image.new("RGBA", (W, H), (255, 255, 255, 255)), img, gmask)

    sky = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sky)
    col = PLUM + (150,)
    col_soft = PLUM_SOFT + (120,)
    base = H - 22
    for x, h, w in [(50, 110, 62), (124, 66, 50), (186, 132, 54), (250, 86, 42)]:
        sd.rectangle([x, base - h, x + w, base], outline=col_soft, width=4)
    hanok_roof(sd, 390, base - 76, 130, col_soft, 4)
    sd.rectangle([390 - 40, base - 76, 390 + 40, base], outline=col_soft, width=4)
    draw_tower(sd, W - 170, base, 220, col, w=5)
    for x, h, w in [(W - 360, 66, 42), (W - 306, 98, 46), (W - 250, 58, 36)]:
        sd.rectangle([x, base - h, x + w, base], outline=col_soft, width=4)
    hanok_roof(sd, W - 76, base - 54, 100, col_soft, 4)
    sd.line([(36, base), (W - 36, base)], fill=col_soft, width=4)
    img = Image.alpha_composite(img, sky)

    for x, y, r, c in [(62, 76, 11, (255, 180, 205)), (1138, 76, 11, (150, 205, 235)),
                       (58, 330, 8, (190, 170, 240)), (1142, 330, 8, (190, 170, 240)),
                       (112, 158, 7, (190, 170, 240)), (1092, 158, 7, (255, 180, 205))]:
        img = sparkle(img, x, y, r, c)

    f_eye = font("Poppins-SemiBold.ttf", 23)
    draw_spaced(img, W / 2, 92, "SEOUL LOCAL LAB  ·  FREE FAN TOOLS", f_eye, PLUM_SOFT, spacing=4.5, align="center")

    f_title = font("Poppins-Bold.ttf", 100)
    draw_spaced(img, W / 2, 132, "K-Pop Fan Studio", f_title, PLUM, spacing=0.8, align="center")

    f_sub = font("Poppins-Medium.ttf", 31)
    draw_spaced(img, W / 2, 268, "Photocard Deco · Fan Letters · Concert LED · Hangul Lockscreens", f_sub, PLUM, spacing=0.3, align="center")

    f_note = font("Poppins-Medium.ttf", 24)
    draw_spaced(img, W / 2, 342, "100% free  ·  100% private  —  your photos never leave your device", f_note, PLUM_SOFT, spacing=0.4, align="center")

    f_url = font("Poppins-SemiBold.ttf", 22)
    draw_spaced(img, W / 2, 392, "seoullocallab.github.io/kpop-fan-studio", f_url, PLUM_SOFT, spacing=0.6, align="center")

    out = os.path.join(HERE, "og_kpop_fan_studio_pastel_1200x630.png")
    img.convert("RGB").save(out, "PNG", optimize=True)
    print("saved", out, (W, H))


def make_icons_and_copies():
    av_src = os.path.join(FB_DIR, "fb_seoul_local_lab_profile_800.png")
    av_out = os.path.join(HERE, "seoul_local_lab_avatar_pastel.png")
    shutil.copyfile(av_src, av_out)
    im = Image.open(av_src).convert("RGB").resize((180, 180), Image.LANCZOS)
    im.save(os.path.join(HERE, "apple_touch_icon_180.png"), "PNG", optimize=True)
    print("saved apple_touch_icon_180.png, avatar pastel")

    cover_src = os.path.join(KOFI_DIR, "kofi_seoul_local_lab_cover_1200.png")
    cover_out = os.path.join(HERE, "seoul_local_lab_cover_pastel.png")
    shutil.copyfile(cover_src, cover_out)
    print("copied", cover_out)


if __name__ == "__main__":
    make_favicon()
    make_og()
    make_icons_and_copies()
