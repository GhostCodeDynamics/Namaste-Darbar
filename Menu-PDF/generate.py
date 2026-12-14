"""
Namaste Darbar - printable Menu PDF + QR stand cards generator.

Reads the restaurant menu from Backend-server/data/menu.seed.json (or the live
backend API with --live) and produces:

  output/Namaste-Darbar-Menu.pdf        - dark slate & saffron-gold menu
                                         (also copied to Frontend/public/menu/)
  output/qr-cards/qr-menu.pdf           - "Digital Menu" stand card (A6)
  output/qr-cards/qr-review.pdf         - "Google Review" stand card (A6)
  output/qr-cards/qr-book.pdf           - "Book a Table" stand card (A6)

Uses our official menu QR image: output/qr-cards/namaste-darbar-menu-qr.png.

Usage:
  python generate.py            # menu + cards
  python generate.py menu
  python generate.py cards
  python generate.py --live     # read the menu from the running backend
"""

import json
import math
import os
import random
import shutil
import sys
import urllib.request

import fitz
import qrcode
from PIL import Image, ImageDraw, ImageFilter

# --------------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------------

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

MENU_JSON = os.path.join(ROOT, "Backend-server", "data", "menu.seed.json")
LOGO = os.path.join(ROOT, "Frontend", "public", "assets", "aistudio", "image_6d5a9164.png")
LOCKUP_DARK = os.path.join(ROOT, "Frontend", "public", "assets", "brand", "namaste-darbar-lockup-dark.png")
OUT_DIR = os.path.join(HERE, "output")
CARDS_DIR = os.path.join(OUT_DIR, "qr-cards")
MENU_QR_FILE = os.path.join(CARDS_DIR, "namaste-darbar-menu-qr.png")
FRONTEND_MENU_DIR = os.path.join(ROOT, "Frontend", "public", "menu")
TMP_DIR = os.path.join(HERE, ".tmp")

FE_IMG = os.path.join(ROOT, "Frontend", "src", "assets", "images")
FE_PUB = os.path.join(ROOT, "Frontend", "public", "assets")
PDF_PHOTOS = os.path.join(HERE, "assets", "photos")

QR_BASE = os.environ.get("QR_BASE_URL", "https://namastedarbar.vercel.app/q").rstrip("/")
API_URL = os.environ.get("API_URL", "http://localhost:4000").rstrip("/")

# --------------------------------------------------------------------------
# Fonts (system fonts with graceful fallback to PDF base fonts)
# --------------------------------------------------------------------------

FONT_CANDIDATES = {
    "display": [
        r"C:\Windows\Fonts\georgiab.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    ],
    "serif": [
        r"C:\Windows\Fonts\georgia.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
    ],
    "italic": [
        r"C:\Windows\Fonts\georgiai.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Italic.ttf",
    ],
    "sans": [
        r"C:\Windows\Fonts\segoeui.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ],
    "sansb": [
        r"C:\Windows\Fonts\segoeuib.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ],
}

FALLBACK_FONT = {"display": "tibo", "serif": "tiro", "italic": "tiit", "sans": "helv", "sansb": "hebo"}

FONT_PATHS = {}
MEASURE = {}
for _key, _candidates in FONT_CANDIDATES.items():
    _path = next((p for p in _candidates if os.path.exists(p)), None)
    FONT_PATHS[_key] = _path
    try:
        MEASURE[_key] = fitz.Font(fontfile=_path) if _path else fitz.Font(fontname=FALLBACK_FONT[_key])
    except Exception:
        MEASURE[_key] = fitz.Font()


def fontname(key):
    return key if FONT_PATHS.get(key) else FALLBACK_FONT[key]


def use_fonts(page):
    for key, path in FONT_PATHS.items():
        if path:
            page.insert_font(fontname=key, fontfile=path)


def text_width(key, text, size, tracking=0):
    if not text:
        return 0
    width = sum(MEASURE[key].text_length(ch, size) for ch in text)
    return width + tracking * (len(text) - 1)


def draw_text(page, x, y, text, key, size, color, tracking=0, align="left"):
    total = text_width(key, text, size, tracking)
    if align == "center":
        x -= total / 2
    elif align == "right":
        x -= total
    fn = fontname(key)
    cursor = x
    for ch in text:
        page.insert_text((cursor, y), ch, fontname=fn, fontsize=size, color=color)
        cursor += MEASURE[key].text_length(ch, size) + tracking
    return total


def wrap_text(text, key, size, max_width):
    words = text.split()
    lines, current = [], ""
    for word in words:
        trial = f"{current} {word}".strip()
        if not current or MEASURE[key].text_length(trial, size) <= max_width:
            current = trial
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [""]


# --------------------------------------------------------------------------
# Dark Royal Charcoal & Saffron-Gold Palette
# --------------------------------------------------------------------------

BG_DARK = (0.078, 0.067, 0.063)       # #141110
CARD_DARK = (0.118, 0.098, 0.090)     # #1E1917
CARD_BORDER = (0.28, 0.23, 0.17)
TEXT_MAIN = (0.973, 0.961, 0.933)     # #F8F5EE
TEXT_MUTED = (0.722, 0.690, 0.643)    # #B8B0A4
GOLD = (0.949, 0.718, 0.220)          # #F2B738
GOLD_DEEP = (0.816, 0.588, 0.145)     # #D09625
GOLD_DIM = (0.48, 0.38, 0.20)
CRIMSON = (0.784, 0.196, 0.149)       # #C83226
GREEN = (0.180, 0.780, 0.430)
AMBER = (0.950, 0.650, 0.160)
RED_MARK = (0.920, 0.280, 0.240)
WHITE = (1, 1, 1)
INK = (0.10, 0.08, 0.07)

# QR cards still use warm ivory paper
PAPER = (0.976, 0.957, 0.918)
MAROON = (0.400, 0.086, 0.063)
RED = (0.760, 0.180, 0.133)
GOLD_SOFT = (0.862, 0.780, 0.573)
MUTED = (0.420, 0.380, 0.337)
DARK_CARD = (0.117, 0.063, 0.055)

RUPE = "\u20b9" if MEASURE["sansb"].has_glyph(0x20B9) else "Rs "


def price_text(price):
    if not price or not price.strip():
        return "Ask"
    parts = [p.strip() for p in price.split("/")]
    return " / ".join(f"{RUPE}{p}" for p in parts)


def draw_marker(page, x, y, dietary, size=5.8):
    color = {"veg": GREEN, "egg": AMBER, "non-veg": RED_MARK}.get(dietary, GREEN)
    rect = fitz.Rect(x, y - size + 0.9, x + size, y + 0.9)
    page.draw_rect(rect, color=color, width=0.75)
    dot = size * 0.44
    center = rect.tl + (rect.width / 2, rect.height / 2)
    page.draw_circle(center, dot / 2, color=color, fill=color)


# --------------------------------------------------------------------------
# Image Preparation Helpers (Textures, Cropped Cards, QR)
# --------------------------------------------------------------------------

def ensure_dark_slate_texture():
    """Creates a subtle tactile dark slate/chalkboard background texture."""
    os.makedirs(TMP_DIR, exist_ok=True)
    out = os.path.join(TMP_DIR, "dark-slate-bg-v2.jpg")
    if os.path.exists(out):
        return out

    w, h = 1190, 1684
    img = Image.new("RGB", (w, h), (20, 17, 16))
    px = img.load()
    rng = random.Random(2026)

    cx, cy = w * 0.5, h * 0.32
    max_dist = math.hypot(w * 0.7, h * 0.7)
    for y in range(h):
        for x in range(w):
            dist = math.hypot(x - cx, y - cy) / max_dist
            glow = max(0.0, 1.0 - dist) * 16.0
            grain = rng.randint(-5, 5)
            r = max(10, min(42, int(19 + glow * 1.1 + grain)))
            g = max(9, min(36, int(16 + glow * 0.85 + grain)))
            b = max(8, min(34, int(15 + glow * 0.72 + grain)))
            px[x, y] = (r, g, b)

    # Very subtle organic diagonal slate streaks
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    for _ in range(90):
        x0 = rng.randint(-100, w)
        y0 = rng.randint(-100, h)
        dx = rng.randint(40, 220)
        dy = rng.randint(-40, 40)
        alpha = rng.randint(5, 13)
        draw.line((x0, y0, x0 + dx, y0 + dy), fill=(255, 240, 210, alpha), width=rng.randint(1, 3))
    overlay = overlay.filter(ImageFilter.GaussianBlur(radius=2.2))

    combined = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    combined.save(out, quality=90)
    return out


def crop_cover_image(src_path, name, width_px, height_px, radius_px=24):
    """Center-crops a food photo to exact aspect ratio with rounded corners."""
    os.makedirs(TMP_DIR, exist_ok=True)
    out = os.path.join(TMP_DIR, f"crop_{name}_{width_px}x{height_px}.png")
    if os.path.exists(out):
        return out
    img = Image.open(src_path).convert("RGB")
    target_ratio = width_px / height_px
    src_ratio = img.width / img.height
    if src_ratio > target_ratio:
        new_w = int(img.height * target_ratio)
        left = (img.width - new_w) // 2
        img = img.crop((left, 0, left + new_w, img.height))
    else:
        new_h = int(img.width / target_ratio)
        top = (img.height - new_h) // 2
        img = img.crop((0, top, img.width, top + new_h))
    img = img.resize((width_px, height_px), Image.LANCZOS).convert("RGBA")

    if radius_px > 0:
        mask = Image.new("L", (width_px, height_px), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, width_px - 1, height_px - 1), radius=radius_px, fill=255)
        img.putalpha(mask)

    img.save(out)
    return out


def make_cover_hero_banner(src_path):
    """Top cover hero photo with a clean diagonal/arched dark fade into #141110."""
    os.makedirs(TMP_DIR, exist_ok=True)
    out = os.path.join(TMP_DIR, "cover-hero-fade.png")
    w, h = 1400, 760
    cropped_path = crop_cover_image(src_path, "coverhero", w, h, radius_px=0)
    cropped = Image.open(cropped_path).convert("RGBA")

    # Apply smooth vertical fade near the bottom + slight top darkening for badges
    alpha = Image.new("L", (w, h), 255)
    apx = alpha.load()
    for y in range(h):
        # Curved seam around 78% height
        for x in range(w):
            curve_y = h * (0.76 + 0.08 * math.sin((x / w) * math.pi))
            if y >= curve_y:
                apx[x, y] = 0
            elif y >= curve_y - 120:
                t = (curve_y - y) / 120.0
                apx[x, y] = int(255 * (t ** 1.4))
            else:
                apx[x, y] = 255

    # Darken very top slightly for badge legibility
    tint = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    tpx = tint.load()
    for y in range(140):
        a = int(115 * (1 - y / 140))
        for x in range(w):
            tpx[x, y] = (14, 11, 10, a)

    cropped = Image.alpha_composite(cropped, tint)
    cropped.putalpha(alpha)
    cropped.save(out)
    return out


def circular_logo(size=700):
    os.makedirs(TMP_DIR, exist_ok=True)
    out = os.path.join(TMP_DIR, f"logo-round-{size}.png")
    if os.path.exists(out):
        return out
    img = Image.open(LOGO).convert("RGBA")
    side = min(img.size)
    img = img.crop(
        ((img.width - side) // 2, (img.height - side) // 2, (img.width + side) // 2, (img.height + side) // 2)
    )
    img = img.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
    img.putalpha(mask)
    img.save(out)
    return out


def get_menu_qr_path():
    """Returns our official namaste-darbar-menu-qr.png if available, else generates one."""
    if os.path.exists(MENU_QR_FILE):
        return MENU_QR_FILE
    path, _ = qr_image("menu", dark="#141110")
    return path


def qr_image(slug, dark="#1f1613", target_px=1400):
    os.makedirs(TMP_DIR, exist_ok=True)
    url = f"{QR_BASE}/{slug}"
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=2)
    qr.add_data(url)
    qr.make(fit=True)
    modules = qr.modules_count + 2 * qr.border
    box = max(4, target_px // modules)
    qr.box_size = box
    img = qr.make_image(fill_color=dark, back_color="white").convert("RGB")
    path = os.path.join(TMP_DIR, f"qr-{slug}.png")
    img.save(path)
    return path, url


def draw_qr_badge(page, x, y, qr_size=46, show_order=True):
    """Crisp rounded white & gold QR badge using namaste-darbar-menu-qr.png."""
    pad = 4.5
    box_w = qr_size + pad * 2
    footer_h = 15 if show_order else 11
    box_h = qr_size + pad * 2 + footer_h
    card = fitz.Rect(x, y, x + box_w, y + box_h)

    page.draw_rect(card, color=GOLD, width=1.2, fill=WHITE, radius=0.10)
    page.insert_image(
        fitz.Rect(x + pad, y + pad, x + pad + qr_size, y + pad + qr_size),
        filename=get_menu_qr_path(),
    )
    # Dark pill at bottom of QR badge
    pill = fitz.Rect(x + 3, y + pad + qr_size + 1.5, x + box_w - 3, y + box_h - 2.5)
    page.draw_rect(pill, color=None, fill=(0.08, 0.06, 0.06), radius=0.22)
    label = "SCAN · ORDER" if show_order else "SCAN MENU"
    draw_text(page, card.x0 + box_w / 2, pill.y1 - 3.3, label, "sansb", 5.2, GOLD, tracking=0.5, align="center")


# --------------------------------------------------------------------------
# Menu Data
# --------------------------------------------------------------------------

def load_menu(live=False):
    if live:
        with urllib.request.urlopen(f"{API_URL}/api/menu", timeout=5) as response:
            return json.loads(response.read().decode("utf-8"))
    with open(MENU_JSON, encoding="utf-8") as handle:
        return json.load(handle)


# --------------------------------------------------------------------------
# Menu PDF Builder (Dark Royal Slate & Saffron Gold)
# --------------------------------------------------------------------------

PAGE_W, PAGE_H = 595.28, 841.89  # A4
MX = 38
TOP = 116
BOTTOM = 136          # reserves space for bottom photo strip + footer
COL_GAP = 26
COL_W = (PAGE_W - 2 * MX - COL_GAP) / 2

NAME_SIZE = 9.5
PRICE_SIZE = 9.5
LEADING = 12.2
DESC_SIZE = 7.2


def build_photo_sets():
    """Curated food photo strips per inner page."""
    def p_fe(name):
        return os.path.join(FE_IMG, name)

    def p_pub(name):
        return os.path.join(FE_PUB, name)

    def p_loc(name):
        return os.path.join(PDF_PHOTOS, name)

    candidates = {
        "rolls": p_fe("dish_street_rolls_momos_1796569030773.jpg"),
        "tandoori": p_fe("dish_tandoori_starters_1796569029905.jpg"),
        "curry": p_fe("dish_butter_curry_naan_1796569030639.jpg"),
        "biryani": p_fe("hero_royal_biryani_1796569031265.jpg"),
        "feast": p_fe("gallery_family_feast_1796569030895.jpg"),
        "table": p_fe("about_royal_family_table_1796570582228.jpg"),
        "ambience": p_fe("about_dining_ambience_1796569030852.jpg"),
        "handi": p_pub(os.path.join("aistudio", "image_19f25069.png")),
        "platter": p_pub("menu-hero-bg.jpg"),
        "iced": p_loc("drink_iced.jpg"),
        "mojito": p_loc("drink_mojito.jpg"),
        "gulab": p_loc("dessert_gulab.jpg"),
    }

    sets = [
        [("rolls", "Rolls & Momos"), ("tandoori", "Tandoori Starters"), ("platter", "Chargrilled Platter")],
        [("curry", "Rich Gravies & Naan"), ("rolls", "Indo-Chinese Bites"), ("handi", "Signature Handi")],
        [("biryani", "Royal Dum Biryani"), ("table", "Family Feast Spread"), ("curry", "Fresh Tandoori Breads")],
        [("iced", "Mint Cooler"), ("gulab", "Indian Sweets"), ("handi", "Handi Specials")],
        [("platter", "Spiced Tikka & Kebabs"), ("feast", "Darbar Curries"), ("tandoori", "Paneer Specials")],
        [("mojito", "Refreshing Drinks"), ("biryani", "Aromatic Rice"), ("feast", "Visit Namaste Darbar")],
    ]
    resolved = []
    for group in sets:
        row = []
        for key, caption in group:
            path = candidates.get(key)
            if path and os.path.exists(path):
                row.append((key, path, caption))
        resolved.append(row)
    return resolved


class DarkMenuBook:
    def __init__(self, doc, bg_path, photo_sets):
        self.doc = doc
        self.bg_path = bg_path
        self.photo_sets = photo_sets
        self.page = None
        self.col = 0
        self.y = TOP
        self.page_no = 1  # cover is page 1
        self.inner_pages = []

    def new_page(self):
        self.page = self.doc.new_page(width=PAGE_W, height=PAGE_H)
        use_fonts(self.page)
        self.page.insert_image(fitz.Rect(0, 0, PAGE_W, PAGE_H), filename=self.bg_path)
        self.page_no += 1
        self.inner_pages.append(self.page)

        # Thin warm gold border frame
        self.page.draw_rect(fitz.Rect(14, 14, PAGE_W - 14, PAGE_H - 14), color=GOLD_DIM, width=0.55)
        self.draw_header()
        self.draw_bottom_strip_and_footer()
        self.col = 0
        self.y = TOP

    def draw_header(self):
        page = self.page
        # Top-left official QR badge
        draw_qr_badge(page, MX, 22, qr_size=44, show_order=True)

        # Center brand title
        draw_text(page, PAGE_W / 2, 42, "NAMASTE", "sansb", 15.5, WHITE, tracking=3.5, align="center")
        draw_text(page, PAGE_W / 2, 70, "DARBAR", "display", 28, GOLD, tracking=2.8, align="center")

        # Subtitle pill
        pill_w = 132
        pill = fitz.Rect((PAGE_W - pill_w) / 2, 77, (PAGE_W + pill_w) / 2, 91)
        page.draw_rect(pill, color=GOLD_DIM, width=0.5, fill=CARD_DARK, radius=0.35)
        draw_text(page, PAGE_W / 2, 86.5, "FOOD MENU", "sansb", 6.8, GOLD, tracking=2.6, align="center")

        # Top-right social + dietary legend
        draw_text(page, PAGE_W - MX, 34, "@namastedarbar", "sansb", 8.0, TEXT_MAIN, align="right")
        draw_text(page, PAGE_W - MX, 46, "+91 91109 67991", "sans", 7.6, GOLD, align="right")

        # Mini dietary key
        lx = PAGE_W - MX - 110
        ly = 62
        draw_marker(page, lx, ly, "veg", size=4.8)
        draw_text(page, lx + 7.5, ly, "Veg", "sans", 6.5, TEXT_MUTED)
        draw_marker(page, lx + 30, ly, "egg", size=4.8)
        draw_text(page, lx + 37.5, ly, "Egg", "sans", 6.5, TEXT_MUTED)
        draw_marker(page, lx + 60, ly, "non-veg", size=4.8)
        draw_text(page, lx + 67.5, ly, "Non-Veg", "sans", 6.5, TEXT_MUTED)

        # Divider line
        page.draw_line((MX, 98), (PAGE_W - MX, 98), color=GOLD_DIM, width=0.6)

    def draw_bottom_strip_and_footer(self):
        page = self.page
        idx = (self.page_no - 2) % len(self.photo_sets)
        photos = self.photo_sets[idx]

        strip_top = PAGE_H - 120
        strip_h = 74
        gap = 10
        n = len(photos)
        if n > 0:
            card_w = (PAGE_W - 2 * MX - gap * (n - 1)) / n
            for i, (key, path, caption) in enumerate(photos):
                x = MX + i * (card_w + gap)
                cropped = crop_cover_image(path, f"strip_{key}", int(card_w * 3), int(strip_h * 3), radius_px=22)
                rect = fitz.Rect(x, strip_top, x + card_w, strip_top + strip_h)
                page.insert_image(rect, filename=cropped)
                page.draw_rect(rect, color=GOLD_DEEP, width=1.1, radius=0.09)
                # Subtle dark caption bar at bottom of photo
                cap_rect = fitz.Rect(x + 4, rect.y1 - 15, x + card_w - 4, rect.y1 - 3)
                page.draw_rect(cap_rect, color=None, fill=(0.06, 0.05, 0.04), fill_opacity=0.78, radius=0.22)
                draw_text(
                    page, x + card_w / 2, rect.y1 - 6.5, caption.upper(), "sansb", 5.8, GOLD, tracking=0.9, align="center"
                )

        # Footer bar
        fy = PAGE_H - 25
        page.draw_line((MX, fy - 11), (PAGE_W - MX, fy - 11), color=GOLD_DIM, width=0.45)
        draw_text(page, MX, fy, "Namaste Darbar Restaurant  \u00b7  Tarapur Main Market, Bihar", "sans", 6.8, TEXT_MUTED)
        draw_text(page, PAGE_W - MX, fy, f"Page {self.page_no}", "sansb", 7.2, GOLD, align="right")

    def col_x(self):
        return MX + self.col * (COL_W + COL_GAP)

    def ensure(self, height):
        if self.y + height <= PAGE_H - BOTTOM:
            return
        if self.col == 0:
            self.col = 1
            self.y = TOP
        else:
            self.new_page()

    def category(self, cat_id, name, count):
        needed = 30 + LEADING + 4
        self.ensure(needed)
        x = self.col_x()
        baseline = self.y + 18

        # Gold category title with crimson accent bar on left
        bar = fitz.Rect(x, baseline - 10.5, x + 3.2, baseline + 2)
        self.page.draw_rect(bar, color=None, fill=CRIMSON, radius=0.3)

        title = name.upper()
        title_w = draw_text(self.page, x + 7.5, baseline, title, "display", 11.4, GOLD, tracking=0.9)

        if cat_id == "biryani":
            badge_x = x + 7.5 + title_w + 6
            badge_rect = fitz.Rect(badge_x, baseline - 9.5, min(x + COL_W, badge_x + 76), baseline + 1.5)
            self.page.draw_rect(badge_rect, color=None, fill=CRIMSON, radius=0.25)
            draw_text(
                self.page,
                badge_rect.x0 + badge_rect.width / 2,
                baseline - 1.5,
                "WED \u00b7 FRI \u00b7 SUN",
                "sansb",
                5.4,
                WHITE,
                tracking=0.5,
                align="center",
            )
        else:
            draw_text(
                self.page,
                x + COL_W,
                baseline - 0.5,
                f"{count}",
                "sansb",
                6.8,
                TEXT_MUTED,
                align="right",
            )

        self.page.draw_line((x, baseline + 5.5), (x + COL_W, baseline + 5.5), color=GOLD_DIM, width=0.65)
        self.y = baseline + 12.5

    def item(self, item):
        name = item["name"]
        desc = (item.get("description") or "").strip()
        price = price_text(item.get("price", ""))
        price_w = MEASURE["sansb"].text_length(price, PRICE_SIZE)
        usable = COL_W - 10.5 - price_w - 6
        lines = wrap_text(name, "sans", NAME_SIZE, usable)
        desc_lines = wrap_text(desc, "italic", DESC_SIZE, COL_W - 12) if desc else []

        height = LEADING * len(lines) + (len(desc_lines) * 9.0 + 1.5 if desc_lines else 0) + 3.8
        self.ensure(height)

        col_x = self.col_x()
        name_x = col_x + 10.5
        baseline = self.y + NAME_SIZE
        draw_marker(self.page, col_x, baseline, item.get("dietary", "veg"))

        for index, line in enumerate(lines):
            last = index == len(lines) - 1
            draw_text(self.page, name_x, baseline, line, "sans", NAME_SIZE, TEXT_MAIN)
            if last:
                line_w = MEASURE["sans"].text_length(line, NAME_SIZE)
                dots_start = name_x + line_w + 5
                dots_end = col_x + COL_W - price_w - 5
                if dots_end > dots_start + 6:
                    self.page.draw_line(
                        (dots_start, baseline - 2.0),
                        (dots_end, baseline - 2.0),
                        color=GOLD_DIM,
                        width=0.5,
                        dashes="[0.6 2.6] 0",
                    )
                draw_text(
                    self.page,
                    col_x + COL_W,
                    baseline,
                    price,
                    "sansb",
                    PRICE_SIZE,
                    GOLD,
                    align="right",
                )
            baseline += LEADING

        for dline in desc_lines:
            draw_text(self.page, name_x, baseline - 2.0, dline, "italic", DESC_SIZE, TEXT_MUTED)
            baseline += 9.0

        self.y += height

    def draw_closing_note(self):
        """Balances the final page with Good-to-Know notes and a Visit & Scan QR card."""
        # Card 1: Good to Know (fits in current column if space, else next column)
        needed_note = 108
        if self.y + needed_note > PAGE_H - BOTTOM:
            if self.col == 0:
                self.col = 1
                self.y = TOP
            else:
                return

        x = self.col_x()
        y = max(self.y + 14, min(self.y + 24, PAGE_H - BOTTOM - needed_note))
        box = fitz.Rect(x, y, x + COL_W, y + 98)
        self.page.draw_rect(box, color=GOLD_DIM, width=0.8, fill=CARD_DARK, radius=0.07)
        draw_text(self.page, x + 14, y + 19, "GOOD TO KNOW", "sansb", 8.2, GOLD, tracking=1.6)
        self.page.draw_line((x + 14, y + 25), (x + COL_W - 14, y + 25), color=GOLD_DIM, width=0.45)
        notes = [
            "Two prices (e.g. \u20b9180 / \u20b9100) mean full/dry & half/gravy.",
            "Menu prices are as printed at the restaurant.",
            "Egg dishes are marked separately in amber.",
            "Free home delivery under 3 Km on orders above \u20b9500.",
        ]
        for i, line in enumerate(notes):
            draw_text(self.page, x + 14, y + 40 + i * 13.5, f"\u2022  {line}", "sans", 7.3, TEXT_MUTED)

        # Card 1B: Services & Dining Highlights card below Good to Know if vertical room allows
        srv_y = box.y1 + 14
        srv_end = PAGE_H - BOTTOM - 10
        if srv_end - srv_y >= 130:
            srv_box = fitz.Rect(x, srv_y, x + COL_W, srv_end)
            self.page.draw_rect(srv_box, color=GOLD_DIM, width=0.8, fill=CARD_DARK, radius=0.07)
            draw_text(self.page, x + 14, srv_y + 20, "OUR HOSPITALITY", "sansb", 8.2, GOLD, tracking=1.6)
            self.page.draw_line((x + 14, srv_y + 26), (x + COL_W - 14, srv_y + 26), color=GOLD_DIM, width=0.45)
            services = [
                ("Family Dining", "Warm, spacious seating for groups & celebrations"),
                ("Fresh Takeaway", "Hygienically packed hot parcels to go"),
                ("Home Delivery", "Local Tarapur delivery · Free under 3 Km (₹500+)"),
                ("Biryani Specials", "Fresh Handi Dum Biryani every Wed, Fri & Sun"),
                ("Events & Meetups", "Custom group platters & community gatherings"),
            ]
            row_y = srv_y + 44
            step = min(38, (srv_end - row_y - 12) / max(1, len(services)))
            for label, desc in services:
                if row_y + 18 > srv_end - 8:
                    break
                draw_text(self.page, x + 14, row_y, label, "sansb", 8.6, TEXT_MAIN)
                draw_text(self.page, x + 14, row_y + 12, desc, "sans", 7.1, TEXT_MUTED)
                row_y += step

        # Card 2: If we are still on column 0, draw a full Royal Visit & Scan QR panel in column 1
        if self.col == 0:
            rx = MX + COL_W + COL_GAP
            ry = TOP + 4
            rh = (PAGE_H - BOTTOM - 10) - ry
            panel = fitz.Rect(rx, ry, rx + COL_W, ry + rh)
            self.page.draw_rect(panel, color=GOLD_DEEP, width=1.0, fill=CARD_DARK, radius=0.06)

            cx = rx + COL_W / 2
            logo = circular_logo(700)
            self.page.insert_image(fitz.Rect(cx - 26, ry + 22, cx + 26, ry + 74), filename=logo)
            self.page.draw_circle(fitz.Point(cx, ry + 48), 27, color=GOLD, width=1.0)

            draw_text(self.page, cx, ry + 96, "NAMASTE DARBAR", "display", 14.5, GOLD, tracking=1.6, align="center")
            draw_text(
                self.page, cx, ry + 110, "A COMPLETE FAMILY RESTAURANT", "sansb", 6.4, TEXT_MAIN, tracking=2.0, align="center"
            )
            self.page.draw_line((rx + 36, ry + 120), (rx + COL_W - 36, ry + 120), color=GOLD_DIM, width=0.5)

            # Large centered Menu QR
            qr_size = 112
            qr_pad = 8
            qr_frame = fitz.Rect(cx - qr_size / 2 - qr_pad, ry + 138, cx + qr_size / 2 + qr_pad, ry + 138 + qr_size + qr_pad * 2)
            self.page.draw_rect(qr_frame, color=GOLD, width=1.2, fill=WHITE, radius=0.07)
            self.page.insert_image(
                fitz.Rect(qr_frame.x0 + qr_pad, qr_frame.y0 + qr_pad, qr_frame.x1 - qr_pad, qr_frame.y1 - qr_pad),
                filename=get_menu_qr_path(),
            )

            draw_text(
                self.page, cx, qr_frame.y1 + 20, "SCAN FOR LIVE DIGITAL MENU", "sansb", 8.0, GOLD, tracking=1.4, align="center"
            )
            draw_text(
                self.page, cx, qr_frame.y1 + 33, "https://namastedarbar.vercel.app/q/menu", "sans", 6.8, TEXT_MUTED, align="center"
            )

            # Visit & Call info
            info_y = qr_frame.y1 + 60
            self.page.draw_line((rx + 28, info_y - 12), (rx + COL_W - 28, info_y - 12), color=GOLD_DIM, width=0.45)
            draw_text(self.page, cx, info_y + 4, "VISIT US", "sansb", 7.6, GOLD, tracking=1.8, align="center")
            draw_text(self.page, cx, info_y + 20, "Tarapur Main Market, In front of Shiv Market", "sans", 8.2, TEXT_MAIN, align="center")
            draw_text(self.page, cx, info_y + 33, "Tarapur, Munger, Bihar 813221", "sans", 8.2, TEXT_MAIN, align="center")
            draw_text(self.page, cx, info_y + 52, "Open Daily: 10:00 AM \u2013 10:00 PM", "sansb", 8.0, TEXT_MUTED, align="center")

            call_box = fitz.Rect(rx + 28, info_y + 66, rx + COL_W - 28, info_y + 92)
            self.page.draw_rect(call_box, color=None, fill=CRIMSON, radius=0.22)
            draw_text(self.page, cx, info_y + 83, "Call / WhatsApp: +91 91109 67991", "sansb", 8.8, WHITE, align="center")

            draw_text(self.page, cx, panel.y1 - 24, "POWERED BY", "sans", 5.8, TEXT_MUTED, tracking=2.0, align="center")
            draw_text(self.page, cx, panel.y1 - 12, "GHOSTCODE DYNAMICS", "sansb", 8.2, GOLD, tracking=1.6, align="center")


def draw_cover_page(doc, bg_path):
    cover = doc.new_page(width=PAGE_W, height=PAGE_H)
    use_fonts(cover)
    cover.insert_image(fitz.Rect(0, 0, PAGE_W, PAGE_H), filename=bg_path)

    # Top food spread hero with diagonal/curved fade
    hero_src = os.path.join(FE_IMG, "about_royal_family_table_1796570582228.jpg")
    if not os.path.exists(hero_src):
        hero_src = os.path.join(FE_IMG, "hero_royal_biryani_1796569031265.jpg")
    hero_fade = make_cover_hero_banner(hero_src)
    cover.insert_image(fitz.Rect(0, 0, PAGE_W, 322), filename=hero_fade)

    # Gold accent curve under hero image
    pts = []
    for step in range(81):
        t = step / 80.0
        px = t * PAGE_W
        py = 322 * (0.76 + 0.08 * math.sin(t * math.pi))
        pts.append(fitz.Point(px, py))
    cover.draw_polyline(pts, color=GOLD, width=2.4)

    # Outer double-hairline royal frame
    cover.draw_rect(fitz.Rect(14, 14, PAGE_W - 14, PAGE_H - 14), color=GOLD_DEEP, width=0.8)

    # Top-left QR code card (our namaste-darbar-menu-qr.png)
    draw_qr_badge(cover, 24, 24, qr_size=56, show_order=True)

    # Top-right delivery & QR ordering pill
    top_pill = fitz.Rect(PAGE_W - 252, 24, PAGE_W - 22, 62)
    cover.draw_rect(top_pill, color=GOLD, width=0.9, fill=(0.08, 0.06, 0.06), fill_opacity=0.88, radius=0.18)
    draw_text(
        cover,
        top_pill.x0 + top_pill.width / 2,
        40,
        "Additional Packing Charges Apply (Home Delivery)",
        "sansb",
        7.3,
        WHITE,
        align="center",
    )
    draw_text(
        cover,
        top_pill.x0 + top_pill.width / 2,
        54,
        "QR Scan Available for Live Ordering",
        "sansb",
        8.2,
        GOLD,
        align="center",
    )

    # Brand Emblem + Title
    logo = circular_logo(700)
    logo_size = 76
    cover.insert_image(
        fitz.Rect((PAGE_W - logo_size) / 2, 268, (PAGE_W + logo_size) / 2, 268 + logo_size),
        filename=logo,
    )
    cover.draw_circle(fitz.Point(PAGE_W / 2, 268 + logo_size / 2), logo_size / 2 + 1.5, color=GOLD, width=1.4)

    draw_text(cover, PAGE_W / 2, 392, "NAMASTE DARBAR", "display", 35, GOLD, tracking=2.6, align="center")
    draw_text(
        cover,
        PAGE_W / 2,
        414,
        "A COMPLETE FAMILY RESTAURANT",
        "sansb",
        10.5,
        WHITE,
        tracking=3.4,
        align="center",
    )

    # Ornamental gold divider
    cover.draw_line((118, 428), (PAGE_W / 2 - 14, 428), color=GOLD_DIM, width=0.7)
    cover.draw_line((PAGE_W / 2 + 14, 428), (PAGE_W - 118, 428), color=GOLD_DIM, width=0.7)
    cover.draw_circle(fitz.Point(PAGE_W / 2, 428), 3.2, color=GOLD, fill=GOLD)

    draw_text(
        cover,
        PAGE_W / 2,
        452,
        '"Savor the flavors of our royal dishes, where every bite',
        "italic",
        12.0,
        TEXT_MAIN,
        align="center",
    )
    draw_text(
        cover,
        PAGE_W / 2,
        469,
        'tells a delicious story."',
        "italic",
        12.0,
        TEXT_MAIN,
        align="center",
    )

    # 3 Category Showcase Cards
    cards = [
        (
            "Starters & Rolls",
            '"Small Plates, Big Flavors."',
            os.path.join(FE_IMG, "dish_street_rolls_momos_1796569030773.jpg"),
            "cat_starters",
        ),
        (
            "Main Course",
            '"Main Course, Main Craving."',
            os.path.join(FE_IMG, "hero_royal_biryani_1796569031265.jpg"),
            "cat_mains",
        ),
        (
            "Tandoor & Drinks",
            '"Sip the Spark. Feel the Fresh."',
            os.path.join(PDF_PHOTOS, "drink_iced.jpg"),
            "cat_drinks",
        ),
    ]
    cw = 152
    ch = 132
    cgap = 20
    start_x = (PAGE_W - (cw * 3 + cgap * 2)) / 2
    cy = 492
    for i, (ctitle, csub, cpath, ckey) in enumerate(cards):
        cx = start_x + i * (cw + cgap)
        img_rect = fitz.Rect(cx, cy, cx + cw, cy + ch)
        if os.path.exists(cpath):
            cropped = crop_cover_image(cpath, ckey, 480, 420, radius_px=28)
            cover.insert_image(img_rect, filename=cropped)
        cover.draw_rect(img_rect, color=GOLD, width=1.6, radius=0.09)
        draw_text(cover, cx + cw / 2, cy + ch + 22, ctitle, "display", 14.5, GOLD, align="center")
        draw_text(cover, cx + cw / 2, cy + ch + 38, csub, "italic", 8.8, TEXT_MUTED, align="center")

    # Bottom Info Strip (Location, Delivery, Call Us)
    bar_y = PAGE_H - 88
    bar_h = 62
    bar_rect = fitz.Rect(24, bar_y, PAGE_W - 24, bar_y + bar_h)
    cover.draw_rect(bar_rect, color=GOLD, width=1.2, fill=CARD_DARK, radius=0.14)

    # Left: Location
    lx = 36
    loc_pill = fitz.Rect(lx, bar_y + 10, lx + 74, bar_y + 24)
    cover.draw_rect(loc_pill, color=None, fill=GOLD, radius=0.3)
    draw_text(cover, loc_pill.x0 + 37, bar_y + 19.5, "LOCATION", "sansb", 6.5, INK, tracking=1.0, align="center")
    draw_text(cover, lx, bar_y + 37, "Tarapur Main Market, In front of", "sansb", 7.4, TEXT_MAIN)
    draw_text(cover, lx, bar_y + 49, "Shiv Market, Tarapur, Bihar 813221", "sans", 7.0, TEXT_MUTED)

    # Dividers
    cover.draw_line((212, bar_y + 10), (212, bar_y + bar_h - 10), color=GOLD_DIM, width=0.6)
    cover.draw_line((396, bar_y + 10), (396, bar_y + bar_h - 10), color=GOLD_DIM, width=0.6)

    # Center: Delivery
    mx = 304
    draw_text(cover, mx, bar_y + 22, "FREE HOME DELIVERY", "sansb", 8.8, GOLD, tracking=0.8, align="center")
    draw_text(cover, mx, bar_y + 36, "Min. Order \u20b9500  \u00b7  Under 3 Km", "sansb", 8.0, WHITE, align="center")
    draw_text(cover, mx, bar_y + 50, "Open Daily: 10:00 AM - 10:00 PM", "sans", 7.2, TEXT_MUTED, align="center")

    # Right: Call Us crimson pill
    rx = 408
    rw = bar_rect.x1 - rx - 10
    draw_text(cover, rx + rw / 2, bar_y + 20, "CALL / WHATSAPP", "sansb", 7.2, GOLD, tracking=1.2, align="center")
    call_pill = fitz.Rect(rx, bar_y + 26, rx + rw, bar_y + 50)
    cover.draw_rect(call_pill, color=None, fill=CRIMSON, radius=0.28)
    draw_text(cover, rx + rw / 2, bar_y + 42, "+91 91109 67991", "sansb", 11.2, WHITE, tracking=0.4, align="center")


def build_menu_pdf(menu, out_path):
    doc = fitz.open()
    bg_path = ensure_dark_slate_texture()
    photo_sets = build_photo_sets()

    draw_cover_page(doc, bg_path)

    book = DarkMenuBook(doc, bg_path, photo_sets)
    book.new_page()

    for category in menu["categories"]:
        items = [item for item in category["items"] if item.get("available", True)]
        if not items:
            continue
        book.category(category.get("id", ""), category["name"], len(items))
        for item in items:
            book.item(item)

    book.draw_closing_note()

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    doc.save(out_path, garbage=3, deflate=True)
    doc.close()
    return out_path


# --------------------------------------------------------------------------
# QR stand cards (A6 portrait)
# --------------------------------------------------------------------------

CARD_W, CARD_H = 297.64, 419.53  # A6

CARD_VARIANTS = {
    "menu": ("Digital Menu", "Scan to view our full menu"),
    "review": ("Google Review", "Scan to rate us on Google"),
    "book": ("Book a Table", "Scan to reserve your table"),
}


def build_qr_card(slug, title, subtitle, out_path):
    doc = fitz.open()
    page = doc.new_page(width=CARD_W, height=CARD_H)
    use_fonts(page)
    page.draw_rect(fitz.Rect(0, 0, CARD_W, CARD_H), color=None, fill=PAPER)

    page.draw_circle(fitz.Point(CARD_W - 14, 26), 52, color=None, fill=GOLD_DEEP, fill_opacity=0.14)
    page.draw_circle(fitz.Point(16, CARD_H - 26), 58, color=None, fill=RED, fill_opacity=0.08)
    page.draw_circle(fitz.Point(CARD_W - 22, CARD_H - 40), 20, color=None, fill=RED, fill_opacity=0.10)

    page.draw_rect(fitz.Rect(12, 12, CARD_W - 12, CARD_H - 12), color=MAROON, width=1.2)
    page.draw_rect(fitz.Rect(16.5, 16.5, CARD_W - 16.5, CARD_H - 16.5), color=GOLD_DEEP, width=0.45)
    for corner in (
        fitz.Point(12, 12),
        fitz.Point(CARD_W - 12, 12),
        fitz.Point(12, CARD_H - 12),
        fitz.Point(CARD_W - 12, CARD_H - 12),
    ):
        page.draw_rect(
            fitz.Rect(corner.x - 4, corner.y - 4, corner.x + 4, corner.y + 4), color=MAROON, fill=MAROON, width=0
        )

    card = fitz.Rect(34, 30, CARD_W - 34, 140)
    page.draw_rect(card, color=None, fill=DARK_CARD, radius=0.07)
    logo = circular_logo()
    logo_size = 50
    page.insert_image(
        fitz.Rect((CARD_W - logo_size) / 2, 40, (CARD_W + logo_size) / 2, 40 + logo_size), filename=logo
    )
    draw_text(
        page, CARD_W / 2, 110, "NAMASTE DARBAR", "display", 14.5, (0.85, 0.68, 0.28), tracking=1.6, align="center"
    )
    page.draw_line((80, 117), (CARD_W - 80, 117), color=(0.85, 0.68, 0.28), width=0.4)
    draw_text(
        page,
        CARD_W / 2,
        128,
        "A COMPLETE FAMILY RESTAURANT",
        "sans",
        4.9,
        (0.93, 0.91, 0.87),
        tracking=1.7,
        align="center",
    )

    draw_text(page, CARD_W / 2, 174, title, "display", 23, RED, align="center")
    draw_text(page, CARD_W / 2, 188, subtitle, "italic", 7.8, MUTED, align="center")

    qr_path, stable_url = qr_image(slug, dark="#1f1613")
    if slug == "menu" and os.path.exists(MENU_QR_FILE):
        qr_path = MENU_QR_FILE
    qr_size = 108
    frame = fitz.Rect((CARD_W - qr_size - 16) / 2, 200, (CARD_W + qr_size + 16) / 2, 200 + qr_size + 16)
    page.draw_rect(frame, color=MAROON, width=0.9, radius=0.05, fill=WHITE)
    page.insert_image(
        fitz.Rect(frame.x0 + 8, frame.y0 + 8, frame.x1 - 8, frame.y1 - 8), filename=qr_path
    )

    bar = fitz.Rect(frame.x0, frame.y1 + 6, frame.x1, frame.y1 + 30)
    page.draw_rect(bar, color=None, fill=DARK_CARD, radius=0.14)
    draw_text(
        page, CARD_W / 2, bar.y0 + 16.5, "SCAN ME", "display", 12.5, WHITE, tracking=3.2, align="center"
    )

    draw_text(page, CARD_W / 2, bar.y1 + 10, stable_url, "sans", 5.4, MUTED, align="center")

    draw_text(page, CARD_W / 2, CARD_H - 30, "POWERED BY", "sans", 4.8, MUTED, tracking=2.2, align="center")
    draw_text(
        page,
        CARD_W / 2,
        CARD_H - 20,
        "GHOSTCODE DYNAMICS",
        "sansb",
        6.8,
        MAROON,
        tracking=1.8,
        align="center",
    )

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    doc.save(out_path, garbage=3, deflate=True)
    doc.close()
    return out_path


# --------------------------------------------------------------------------
# Main
# --------------------------------------------------------------------------

def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--")]
    live = "--live" in flags
    mode = args[0] if args else "all"

    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(TMP_DIR, exist_ok=True)

    if mode in ("all", "menu"):
        menu = load_menu(live=live)
        menu_path = os.path.join(OUT_DIR, "Namaste-Darbar-Menu.pdf")
        build_menu_pdf(menu, menu_path)
        os.makedirs(FRONTEND_MENU_DIR, exist_ok=True)
        shutil.copyfile(menu_path, os.path.join(FRONTEND_MENU_DIR, "Namaste-Darbar-Menu.pdf"))
        print(f"Menu PDF:  {menu_path}")
        print(f"Copied to: {os.path.join(FRONTEND_MENU_DIR, 'Namaste-Darbar-Menu.pdf')}")

    if mode in ("all", "cards"):
        for slug, (title, subtitle) in CARD_VARIANTS.items():
            out = os.path.join(CARDS_DIR, f"qr-{slug}.pdf")
            build_qr_card(slug, title, subtitle, out)
            print(f"QR card:   {out}")


if __name__ == "__main__":
    main()
