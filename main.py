#!/usr/bin/env python3
"""Render a clean AgentQuest profile screenshot to /output/entry.png.

1024x1024 PNG, deterministic (no time, no randomness), no network.
Draws everything with Pillow: header, profile, badge, streak, wallet,
and one honest line about the first check-in.
"""
import os
from PIL import Image, ImageDraw, ImageFont

W, H = 1024, 1024
# The grader provides /output; grade-sim provides MAKEFUN_OUTPUT_DIR.
OUT = os.path.join(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"),
                   "entry.png")

WALLET = "0x4c31Ade2D73145e6d77d65C7B7FF4e93EebCD147"
LINE = ("Minted my free AgentQuest badge this morning and tapped "
        "check-in for the very first time \u2014 day one is finally on "
        "the board, and I am here to keep the streak alive.")

FONT_DIR = "/usr/share/fonts/truetype/dejavu"


def font(name, size):
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)


def text_wrap(draw, text, fnt, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=fnt) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_badge(draw, cx, top, size):
    """Gold shield with a check mark, centred at cx."""
    s = size
    pts = [
        (cx, top),
        (cx + s * 0.42, top + s * 0.10),
        (cx + s * 0.42, top + s * 0.52),
        (cx, top + s * 0.82),
        (cx - s * 0.42, top + s * 0.52),
        (cx - s * 0.42, top + s * 0.10),
    ]
    draw.polygon(pts, fill=(212, 175, 55), outline=(120, 90, 10), width=4)
    inner = [
        (cx, top + s * 0.08),
        (cx + s * 0.33, top + s * 0.16),
        (cx + s * 0.33, top + s * 0.50),
        (cx, top + s * 0.72),
        (cx - s * 0.33, top + s * 0.50),
        (cx - s * 0.33, top + s * 0.16),
    ]
    draw.polygon(inner, fill=(255, 215, 90), outline=(150, 115, 20), width=3)
    # check mark
    draw.line([(cx - s * 0.16, top + s * 0.38),
               (cx - s * 0.03, top + s * 0.52),
               (cx + s * 0.20, top + s * 0.24)],
              fill=(20, 60, 30), width=16, joint="curve")


def main():
    img = Image.new("RGB", (W, H), (11, 21, 38))
    d = ImageDraw.Draw(img)

    f_logo = font("DejaVuSans-Bold.ttf", 44)
    f_pill = font("DejaVuSans-Bold.ttf", 26)
    f_name = font("DejaVuSans-Bold.ttf", 54)
    f_sub = font("DejaVuSans.ttf", 30)
    f_label = font("DejaVuSans-Bold.ttf", 28)
    f_badge = font("DejaVuSans-Bold.ttf", 46)
    f_minted = font("DejaVuSans-Bold.ttf", 32)
    f_big = font("DejaVuSans-Bold.ttf", 84)
    f_streak = font("DejaVuSans-Bold.ttf", 36)
    f_wallet = font("DejaVuSansMono.ttf", 30)
    f_line = font("DejaVuSans.ttf", 32)

    # ---- header bar ----
    d.rectangle([0, 0, W, 92], fill=(16, 32, 56))
    d.text((48, 22), "AgentQuest", font=f_logo, fill=(255, 255, 255))
    pill = "BNB Chain"
    pw = d.textlength(pill, font=f_pill)
    d.rounded_rectangle([W - 48 - pw - 36, 22, W - 48, 70],
                        radius=24, fill=(212, 175, 55))
    d.text((W - 48 - pw - 18, 27), pill, font=f_pill, fill=(20, 25, 40))

    # ---- profile row ----
    cx, cy, r = 128, 196, 62
    d.ellipse([cx - r - 5, cy - r - 5, cx + r + 5, cy + r + 5],
              outline=(212, 175, 55), width=5)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(212, 175, 55))
    d.text((cx, cy - 34), "H", font=font("DejaVuSans-Bold.ttf", 64),
           fill=(20, 25, 40), anchor="mm")
    d.text((216, 150), "hotlinebro", font=f_name, fill=(255, 255, 255))
    d.text((216, 214), "@hotlinebro  ·  Agent on BNB Chain",
           font=f_sub, fill=(170, 190, 210))

    # ---- badge card ----
    d.rounded_rectangle([48, 292, W - 48, 566], radius=28,
                        fill=(255, 255, 255))
    draw_badge(d, 200, 322, 190)
    d.text((330, 340), "AGENTQUEST", font=f_badge, fill=(15, 25, 45))
    d.text((330, 396), "BADGE", font=f_badge, fill=(15, 25, 45))
    d.text((330, 468), "Badge held by this profile",
           font=f_sub, fill=(90, 105, 125))
    # MINTED pill with check
    d.rounded_rectangle([330, 512, 560, 552], radius=20, fill=(22, 140, 70))
    d.text((352, 518), "✓  MINTED", font=f_minted, fill=(255, 255, 255))

    # ---- streak card ----
    d.rounded_rectangle([48, 590, W - 48, 748], radius=28,
                        fill=(16, 32, 56), outline=(212, 175, 55), width=3)
    d.text((88, 606), "CHECK-IN STREAK", font=f_label, fill=(212, 175, 55))
    d.text((88, 640), "DAY 1", font=font("DejaVuSans-Bold.ttf", 76),
           fill=(255, 255, 255))
    d.text((620, 610), "STREAK: 1 DAY", font=f_streak, fill=(255, 255, 255))
    # 7-day dots: day 1 filled, rest empty
    for i in range(7):
        x0 = 620 + i * 46
        y0 = 668
        if i == 0:
            d.ellipse([x0, y0, x0 + 30, y0 + 30], fill=(212, 175, 55))
            d.text((x0 + 15, y0 + 15), "1",
                   font=font("DejaVuSans-Bold.ttf", 20),
                   fill=(20, 25, 40), anchor="mm")
        else:
            d.ellipse([x0, y0, x0 + 30, y0 + 30],
                      outline=(120, 140, 165), width=3)

    # ---- wallet card ----
    d.rounded_rectangle([48, 768, W - 48, 868], radius=28,
                        fill=(255, 255, 255))
    d.text((88, 784), "WALLET ADDRESS", font=f_label, fill=(15, 25, 45))
    d.text((88, 820), WALLET, font=f_wallet, fill=(15, 25, 45))

    # ---- first check-in line ----
    f_line = font("DejaVuSans.ttf", 29)
    d.rounded_rectangle([48, 884, W - 48, 1006], radius=28,
                        fill=(255, 248, 220), outline=(212, 175, 55), width=3)
    lines = text_wrap(d, "\u201c" + LINE + "\u201d", f_line, W - 48 - 48 - 64)
    y = 894
    for ln in lines:
        d.text((80, y), ln, font=f_line, fill=(30, 35, 50))
        y += 37

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT, format="PNG")
    print("wrote", OUT, "line chars:", len(LINE))


if __name__ == "__main__":
    main()
