"""Generate prize poster for 2026 World Cup prediction contest."""
from PIL import Image, ImageDraw, ImageFont
import os

W, H = 750, 1000
BG = (11, 20, 34)       # #0b1422 dark blue
GOLD = (200, 165, 94)    # #c8a55e
GOLD_LIGHT = (230, 200, 140)
WHITE = (255, 255, 255)
WHITE2 = (180, 185, 195)
CARD_BG = (20, 30, 50)
PRIZE_BG = (25, 38, 60)

img = Image.new('RGB', (W, H), BG)
draw = ImageDraw.Draw(img)

# Load fonts - use simhei which is .ttf (not .ttc)
font_dir = "C:/Windows/Fonts"
try:
    title_f = ImageFont.truetype(os.path.join(font_dir, "simhei.ttf"), 40)
    sub_f = ImageFont.truetype(os.path.join(font_dir, "simhei.ttf"), 24)
    prize_f = ImageFont.truetype(os.path.join(font_dir, "simhei.ttf"), 28)
    desc_f = ImageFont.truetype(os.path.join(font_dir, "simhei.ttf"), 22)
    small_f = ImageFont.truetype(os.path.join(font_dir, "simhei.ttf"), 18)
    print("Font: simhei.ttf OK")
except Exception as e:
    print(f"simhei error: {e}, trying simkai...")
    try:
        title_f = ImageFont.truetype(os.path.join(font_dir, "simkai.ttf"), 40)
        sub_f = ImageFont.truetype(os.path.join(font_dir, "simkai.ttf"), 24)
        prize_f = ImageFont.truetype(os.path.join(font_dir, "simkai.ttf"), 28)
        desc_f = ImageFont.truetype(os.path.join(font_dir, "simkai.ttf"), 22)
        small_f = ImageFont.truetype(os.path.join(font_dir, "simkai.ttf"), 18)
        print("Font: simkai.ttf OK")
    except:
        print("Fallback to default font")
        title_f = ImageFont.load_default()
        sub_f = ImageFont.load_default()
        prize_f = ImageFont.load_default()
        desc_f = ImageFont.load_default()
        small_f = ImageFont.load_default()

# Top decoration line
draw.rectangle([60, 80, W-60, 84], fill=GOLD)

# Title
title = "2026 世界杯预测竞猜"
tw = draw.textlength(title, font=title_f)
draw.text(((W - tw) / 2, 100), title, fill=GOLD, font=title_f)

# Subtitle
sub = "赢取精美礼品大奖"
sw = draw.textlength(sub, font=sub_f)
draw.text(((W - sw) / 2, 155), sub, fill=WHITE2, font=sub_f)

# Divider
draw.rectangle([200, 190, W-200, 192], fill=(60, 70, 85))

# Prize cards
prizes = [
    {
        "rank": "一等奖",
        "name": "世界杯官方比赛用球",
        "detail": "TRIONDA 复刻版",
        "color": GOLD
    },
    {
        "rank": "二等奖",
        "name": "世界杯吉祥物公仔套装",
        "detail": "25cm 正版套装",
        "color": (192, 192, 192)
    },
    {
        "rank": "三等奖",
        "name": "世界杯球队球衣",
        "detail": "任选一件正版球衣",
        "color": (205, 127, 50)
    }
]

card_w, card_h = 200, 240
gap = 25
total_w = card_w * 3 + gap * 2
start_x = (W - total_w) // 2
card_y = 230

for i, p in enumerate(prizes):
    x = start_x + i * (card_w + gap)
    
    # Card background
    draw.rounded_rectangle([x, card_y, x+card_w, card_y+card_h], radius=16, fill=PRIZE_BG, outline=(50, 60, 80), width=2)
    
    # Top accent bar
    draw.rounded_rectangle([x+20, card_y+30, x+card_w-20, card_y+36], radius=3, fill=p["color"])
    
    # Rank
    rw = draw.textlength(p["rank"], font=prize_f)
    draw.text((x + (card_w - rw) / 2, card_y + 50), p["rank"], fill=p["color"], font=prize_f)
    
    # Name
    nw = draw.textlength(p["name"], font=desc_f)
    draw.text((x + (card_w - nw) / 2, card_y + 95), p["name"], fill=WHITE, font=desc_f)
    
    # Detail
    dw = draw.textlength(p["detail"], font=small_f)
    draw.text((x + (card_w - dw) / 2, card_y + 125), p["detail"], fill=WHITE2, font=small_f)
    
    # Decorative circle
    cx = x + card_w // 2
    cy = card_y + 195
    draw.ellipse([cx-15, cy-15, cx+15, cy+15], outline=p["color"], width=2)
    num = str(i+1)
    num_w = draw.textlength(num, font=small_f)
    draw.text((cx - num_w/2, cy - 8), num, fill=p["color"], font=small_f)

# Bottom rules section
rules_y = card_y + card_h + 50
draw.rectangle([80, rules_y-10, W-80, rules_y-8], fill=(50, 60, 80))

rules = [
    "奖品规则：",
    "有效参与用户超过 1000 人，奖品机制即刻生效",
    "每等奖仅 1 人获得；同分随机抽选",
    "获奖后请联系客服 NewLifeYT 领取"
]

for i, rule in enumerate(rules):
    rw = draw.textlength(rule, font=small_f)
    color = GOLD if i == 0 else WHITE2
    font = desc_f if i == 0 else small_f
    draw.text(((W - rw) / 2, rules_y + 20 + i * 32), rule, fill=color, font=font)

# Footer
footer = "麦扣足球 · 世界杯预测助手"
fw = draw.textlength(footer, font=small_f)
draw.text(((W - fw) / 2, H - 60), footer, fill=(100, 110, 130), font=small_f)

# Bottom line
draw.rectangle([60, H-30, W-60, H-28], fill=GOLD)

# Save to temp first (sandbox workaround)
import tempfile
out_path = os.path.join(tempfile.gettempdir(), 'prize-poster.jpg')
img.save(out_path, 'JPEG', quality=92)
print(f"TEMP_PATH={out_path}")
