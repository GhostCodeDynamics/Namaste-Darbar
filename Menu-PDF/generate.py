"""
Namaste Darbar - printable Menu PDF + QR stand cards generator.

Reads the restaurant menu from Backend-server/data/menu.seed.json (or the live
backend API with --live) and produces:

  output/Namaste-Darbar-Menu.pdf        - the full designed menu (also copied to
                                         Frontend/public/menu/ so the website can link it)
  output/qr-cards/qr-menu.pdf           - "Digital Menu" stand card (A6)
  output/qr-cards/qr-review.pdf         - "Google Review" stand card (A6)
  output/qr-cards/qr-book.pdf           - "Book a Table" stand card (A6)

Every QR encodes the STABLE url  {QR_BASE_URL}/{slug}. The destination can be
changed any time from the admin panel - the printed QR keeps working.

Usage:
  python generate.py            # menu + cards
  python generate.py menu
  python generate.py cards
  python generate.py --live     # read the menu from the running backend

Environment:
  QR_BASE_URL   default https://namastedarbar.vercel.app/q
  API_URL       default http://localhost:4000 (used with --live)
"""

import json
import os
import sys
import urllib.request

import fitz
import qrcode
from PIL import Image, ImageDraw

# --------------------------------------------------------------------------
# Paths
# --------------------------------------------------------------------------

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

MENU_JSON = os.path.join(ROOT, "Backend-server", "data", "menu.seed.json")
LOGO = os.path.join(ROOT, "Frontend", "public", "assets", "aistudio", "image_6d5a9164.png")
OUT_DIR = os.path.join(HERE, "output")
CARDS_DIR = os.path.join(OUT_DIR, "qr-cards")
FRONTEND_MENU_DIR = os.path.join(ROOT, "Frontend", "public", "menu")
TMP_DIR = os.path.join(HERE, ".tmp")

QR_BASE = os.environ.get("QR_BASE_URL", "https://namastedarbar.vercel.app/q").rstrip("/")
API_URL = os.environ.get("API_URL", "http://localhost:4000").rstrip("/")

# --------------------------------------------------------------------------
# Fonts (system fonts with graceful fallback to the PDF base fonts)
# --------------------------------------------------------------------------

FONT_CANDIDATES = {
    "display": [  # serif bold for headings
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
    """Name to pass to insert_text for this font key on a page that called use_fonts()."""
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
    """Draw text (optionally letter-spaced). Returns the drawn width."""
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
# Palette (warm ivory paper, deep maroon, antique gold)
# --------------------------------------------------------------------------

PAPER = (0.976, 0.957, 0.918)
PAPER_SOFT = (0.988, 0.978, 0.952)
INK = (0.127, 0.098, 0.082)
MAROON = (0.400, 0.086, 0.063)
RED = (0.760, 0.180, 0.133)
GOLD = (0.686, 0.514, 0.157)
GOLD_SOFT = (0.862, 0.780, 0.573)
MUTED = (0.420, 0.380, 0.337)
GREEN = (0.086, 0.451, 0.278)
AMBER = (0.694, 0.482, 0.086)
WHITE = (1, 1, 1)
DARK_CARD = (0.117, 0.063, 0.055)

RUPE = "\u20b9" if MEASURE["serif"].has_glyph(0x20B9) else "Rs "


def price_text(price):
    if not price or not price.strip():
        return "Ask"
    parts = [p.strip() for p in price.split("/")]
    return " / ".join(f"{RUPE}{p}" for p in parts)


def draw_marker(page, x, y, dietary, size=5.2):
    """Small Indian veg / non-veg / egg square marker. y = baseline of the item row."""
    color = {"veg": GREEN, "egg": AMBER, "non-veg": RED}.get(dietary, GREEN)
    rect = fitz.Rect(x, y - size + 0.8, x + size, y + 0.8)
    page.draw_rect(rect, color=color, width=0.6)
    dot = size * 0.42
    center = rect.tl + (rect.width / 2, rect.height / 2)
    page.draw_circle(center, dot / 2, color=color, fill=color)


# --------------------------------------------------------------------------
# QR helpers
# --------------------------------------------------------------------------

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


def qr_image(slug, dark="#1f1613", target_px=1400):
    """Crisp QR png for the STABLE url of a slug."""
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


# --------------------------------------------------------------------------
# Menu data
# --------------------------------------------------------------------------

implied_veg = {"veg": "veg", "egg": "egg", "non-veg": "non-veg"}


def load_menu(live=False):
    if live:
        with urllib.request.urlopen(f"{API_URL}/api/menu", timeout=5) as response:
            return json.loads(response.read().decode("utf-8"))
    with open(MENU_JSON, encoding="utf-8") as handle:
        return json.load(handle)


# --------------------------------------------------------------------------
# Menu PDF
# --------------------------------------------------------------------------

PAGE_W, PAGE_H = 595.28, 841.89  # A4
MX = 50
TOP = 96
BOTTOM = 60
COL_GAP = 28
COL_W = (PAGE_W - 2 * MX - COL_GAP) / 2

NAME_SIZE = 8.7
LEADING = 11.6
PRICE_SIZE = 8.4


class MenuBook:
    def __init__(self, doc):
        self.doc = doc
        self.page = None
        self.col = 0
        self.y = TOP
        self.page_no = 0
        self.pages_after_cover = 0

    # ---------------- page chrome ----------------
    def new_page(self):
        self.page = self.doc.new_page(width=PAGE_W, height=PAGE_H)
        use_fonts(self.page)
        self.page.draw_rect(fitz.Rect(0, 0, PAGE_W, PAGE_H), color=None, fill=PAPER)
        self.page_no += 1
        if self.page_no > 1:
            self.draw_header()
            self.draw_footer()
        self.col = 0
        self.y = TOP

    def draw_header(self):
        page = self.page
        draw_text(page, MX, 54, "NAMASTE DARBAR", "sansb", 7.2, MAROON, tracking=2.4)
        draw_text(page, PAGE_W - MX, 54, "FOOD MENU", "sansb", 7.2, MUTED, tracking=2.4, align="right")
        page.draw_line((MX, 62), (PAGE_W - MX, 62), color=GOLD, width=0.6)
        page.draw_line((MX, 64.5), (PAGE_W - MX, 64.5), color=GOLD_SOFT, width=0.35)

    def draw_footer(self):
        page = self.page
        y = PAGE_H - 34
        page.draw_line((MX, y - 10), (PAGE_W - MX, y - 10), color=GOLD_SOFT, width=0.4)
        draw_text(page, MX, y, "Namaste Darbar  \u00b7  Tarapur, Munger, Bihar", "sans", 6.4, MUTED)
        draw_text(page, PAGE_W / 2, y, "+91 91109 67991", "sans", 6.4, MUTED, align="center")
        draw_text(page, PAGE_W - MX, y, f"{self.page_no}", "sansb", 6.8, MAROON, align="right")

    # ---------------- flow ----------------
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

    def category(self, name):
        needed = 34 + LEADING
        self.ensure(needed)
        x = self.col_x()
        baseline = self.y + 20
        draw_text(self.page, x, baseline, name.upper(), "display", 11.2, MAROON, tracking=1.1)
        self.page.draw_line((x, baseline + 5.5), (x + COL_W, baseline + 5.5), color=GOLD, width=0.7)
        self.y = baseline + 13.5

    def item(self, item):
        name = item["name"]
        price = price_text(item.get("price", ""))
        price_w = MEASURE["serif"].text_length(price, PRICE_SIZE)
        name_x = self.col_x() + 9.5
        usable = COL_W - 9.5 - price_w - 6
        lines = wrap_text(name, "serif", NAME_SIZE, usable)
        height = LEADING * len(lines) + 2.4
        self.ensure(height)

        baseline = self.y + NAME_SIZE
        draw_marker(self.page, self.col_x(), baseline, item.get("dietary", "veg"))

        for index, line in enumerate(lines):
            last = index == len(lines) - 1
            draw_text(self.page, name_x, baseline, line, "serif", NAME_SIZE, INK)
            if last:
                line_w = MEASURE["serif"].text_length(line, NAME_SIZE)
                dots_start = name_x + line_w + 4
                dots_end = self.col_x() + COL_W - price_w - 4
                if dots_end > dots_start:
                    self.page.draw_line(
                        (dots_start, baseline - 1.6),
                        (dots_end, baseline - 1.6),
                        color=GOLD_SOFT,
                        width=0.5,
                        dashes="[0.5 2.4] 0",
                    )
                draw_text(
                    self.page,
                    self.col_x() + COL_W,
                    baseline,
                    price,
                    "serif",
                    PRICE_SIZE,
                    MAROON,
                    align="right",
                )
            baseline += LEADING
        self.y += height

    def finish_page_columns(self):
        pass


def ornament_divider(page, y, x1, x2, color=GOLD):
    mid = (x1 + x2) / 2
    page.draw_line((x1, y), (mid - 9, y), color=color, width=0.7)
    page.draw_line((mid + 9, y), (x2, y), color=color, width=0.7)
    diamond = fitz.Rect(mid - 3.4, y - 3.4, mid + 3.4, y + 3.4)
    page.draw_polyline(
        [diamond.tl, (diamond.x1, diamond.y0), diamond.br, (diamond.x0, diamond.y1), diamond.tl],
        color=color,
        width=0.7,
        closePath=True,
    )


def build_menu_pdf(menu, out_path):
    doc = fitz.open()

    # ------------------------------ cover ------------------------------
    cover = doc.new_page(width=PAGE_W, height=PAGE_H)
    use_fonts(cover)
    cover.draw_rect(fitz.Rect(0, 0, PAGE_W, PAGE_H), color=None, fill=PAPER)
    cover.draw_rect(fitz.Rect(22, 22, PAGE_W - 22, PAGE_H - 22), color=MAROON, width=1.4)
    cover.draw_rect(fitz.Rect(28, 28, PAGE_W - 28, PAGE_H - 28), color=GOLD, width=0.5)
    # corner accents
    for corner in (
        fitz.Point(22, 22),
        fitz.Point(PAGE_W - 22, 22),
        fitz.Point(22, PAGE_H - 22),
        fitz.Point(PAGE_W - 22, PAGE_H - 22),
    ):
        cover.draw_rect(
            fitz.Rect(corner.x - 4.5, corner.y - 4.5, corner.x + 4.5, corner.y + 4.5),
            color=MAROON,
            fill=MAROON,
            width=0,
        )

    lockup = os.path.join(
        ROOT, "Frontend", "public", "assets", "brand", "namaste-darbar-lockup-light.png"
    )
    if os.path.exists(lockup):
        lockup_w = 330.0
        lockup_h = lockup_w * 360 / 1440
        cover.insert_image(
            fitz.Rect(
                (PAGE_W - lockup_w) / 2, 100, (PAGE_W + lockup_w) / 2, 100 + lockup_h
            ),
            filename=lockup,
        )
        ornament_divider(cover, 218, 110, PAGE_W - 110)
        title_y = 268
    else:
        logo = circular_logo()
        logo_size = 92
        cover.insert_image(
            fitz.Rect((PAGE_W - logo_size) / 2, 92, (PAGE_W + logo_size) / 2, 92 + logo_size),
            filename=logo,
        )
        draw_text(cover, PAGE_W / 2, 232, "NAMASTE DARBAR", "display", 29, MAROON, tracking=3.2, align="center")
        draw_text(
            cover, PAGE_W / 2, 252, "A COMPLETE FAMILY RESTAURANT", "sans", 8.2, GOLD, tracking=3.4, align="center"
        )
        ornament_divider(cover, 278, 110, PAGE_W - 110)
        title_y = 322

    draw_text(cover, PAGE_W / 2, title_y, "FOOD MENU", "sansb", 10, GOLD, tracking=6, align="center")
    draw_text(cover, PAGE_W / 2, title_y + 50, "Menu", "display", 54, MAROON, align="center")
    draw_text(
        cover,
        PAGE_W / 2,
        title_y + 76,
        "Taste the Royal Flavors of India",
        "italic",
        12.5,
        MUTED,
        align="center",
    )

    # QR panel
    qr_path, qr_url = qr_image("menu", dark="#241c17")
    box_top = 470
    box = fitz.Rect((PAGE_W - 148) / 2, box_top, (PAGE_W + 148) / 2, box_top + 148)
    cover.draw_rect(fitz.Rect(box.x0 - 5, box.y0 - 5, box.x1 + 5, box.y1 + 5), color=GOLD_SOFT, width=0.8, radius=0.08)
    cover.insert_image(box, filename=qr_path)
    draw_text(
        cover, PAGE_W / 2, box.y1 + 22, "SCAN FOR DIGITAL MENU", "sansb", 8, MAROON, tracking=3, align="center"
    )
    draw_text(cover, PAGE_W / 2, box.y1 + 34, qr_url, "sans", 6, MUTED, align="center")

    # bottom contact block
    ornament_divider(cover, 690, 110, PAGE_W - 110)
    draw_text(
        cover,
        PAGE_W / 2,
        716,
        "Tarapur Main Market, In front of Shiv Market",
        "serif",
        10,
        INK,
        align="center",
    )
    draw_text(cover, PAGE_W / 2, 732, "Tarapur, Munger, Bihar 813221", "serif", 10, INK, align="center")
    draw_text(
        cover, PAGE_W / 2, 752, "+91 91109 67991   \u00b7   @namastedarbar", "serif", 9, MUTED, align="center"
    )
    draw_text(
        cover,
        PAGE_W / 2,
        PAGE_H - 48,
        "Prices in Indian Rupees (INR)",
        "sans",
        6.4,
        MUTED,
        tracking=1.4,
        align="center",
    )

    # ------------------------------ menu pages ------------------------------
    book = MenuBook(doc)
    book.page_no = 1  # cover counts as page 1
    book.new_page()  # first inner page (page 2)
    book.page_no = 2

    for category in menu["categories"]:
        items = [item for item in category["items"] if item.get("available", True)]
        if not items:
            continue
        book.category(category["name"])
        for item in items:
            book.item(item)

    # ------------------------------ back page ------------------------------
    back = doc.new_page(width=PAGE_W, height=PAGE_H)
    use_fonts(back)
    back.draw_rect(fitz.Rect(0, 0, PAGE_W, PAGE_H), color=None, fill=PAPER)
    back.draw_rect(fitz.Rect(22, 22, PAGE_W - 22, PAGE_H - 22), color=MAROON, width=1.2)
    back.draw_rect(fitz.Rect(28, 28, PAGE_W - 28, PAGE_H - 28), color=GOLD, width=0.4)

    draw_text(back, PAGE_W / 2, 86, "NAMASTE DARBAR", "display", 20, MAROON, tracking=2.4, align="center")
    draw_text(
        back, PAGE_W / 2, 102, "SCAN \u00b7 CONNECT \u00b7 SHARE", "sansb", 7.6, GOLD, tracking=4, align="center"
    )
    ornament_divider(back, 120, 130, PAGE_W - 130)

    tiles = [
        ("menu", "Digital Menu", "View the latest menu & prices"),
        ("review", "Google Review", "Rate your experience"),
        ("book", "Book a Table", "Reserve for family & friends"),
    ]
    tile_w = 132
    gap = 18
    total = tile_w * 3 + gap * 2
    start_x = (PAGE_W - total) / 2
    tile_top = 156
    for index, (slug, title, caption) in enumerate(tiles):
        qr, _ = qr_image(slug, dark="#241c17")
        x = start_x + index * (tile_w + gap)
        rect = fitz.Rect(x, tile_top, x + tile_w, tile_top + tile_w)
        back.draw_rect(
            fitz.Rect(rect.x0 - 4, rect.y0 - 4, rect.x1 + 4, rect.y1 + 4),
            color=GOLD_SOFT,
            width=0.8,
            radius=0.06,
            fill=PAPER_SOFT,
        )
        back.insert_image(rect, filename=qr)
        draw_text(back, x + tile_w / 2, tile_top + tile_w + 20, title, "display", 11, MAROON, align="center")
        draw_text(back, x + tile_w / 2, tile_top + tile_w + 33, caption, "italic", 7.6, MUTED, align="center")

    note_y = 360
    back.draw_rect(fitz.Rect(80, note_y, PAGE_W - 80, note_y + 92), color=None, fill=PAPER_SOFT, radius=0.05)
    back.draw_rect(fitz.Rect(80, note_y, PAGE_W - 80, note_y + 92), color=GOLD_SOFT, width=0.5, radius=0.05)
    draw_text(back, PAGE_W / 2, note_y + 18, "GOOD TO KNOW", "sansb", 7.4, MAROON, tracking=2.6, align="center")
    note_lines = [
        "Two prices (e.g. 180 / 100) mean dry/full and gravy/half - please confirm with staff.",
        "Menu prices are exactly as printed at the restaurant and may change seasonally.",
        "Egg dishes are marked separately. Ask us for Jain / no-onion options.",
    ]
    for index, line in enumerate(note_lines):
        draw_text(back, PAGE_W / 2, note_y + 36 + index * 15, line, "serif", 8, MUTED, align="center")

    contact_y = 520
    ornament_divider(back, contact_y, 150, PAGE_W - 150)
    draw_text(back, PAGE_W / 2, contact_y + 24, "Visit Us", "display", 13, MAROON, align="center")
    contact_lines = [
        "Tarapur Main Market, In front of Shiv Market",
        "Tarapur, Munger, Bihar 813221",
        "+91 91109 67991  \u00b7  @namastedarbar",
        "Open daily 10:00 AM - 10:00 PM",
    ]
    for index, line in enumerate(contact_lines):
        draw_text(back, PAGE_W / 2, contact_y + 42 + index * 15, line, "serif", 9.2, INK, align="center")

    draw_text(
        back, PAGE_W / 2, PAGE_H - 58, "POWERED BY", "sans", 5.6, MUTED, tracking=2.4, align="center"
    )
    draw_text(
        back,
        PAGE_W / 2,
        PAGE_H - 46,
        "GHOSTCODE DYNAMICS",
        "sansb",
        8.4,
        MAROON,
        tracking=2.2,
        align="center",
    )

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

    # soft decorative blobs
    page.draw_circle(fitz.Point(CARD_W - 14, 26), 52, color=None, fill=GOLD, fill_opacity=0.14)
    page.draw_circle(fitz.Point(16, CARD_H - 26), 58, color=None, fill=RED, fill_opacity=0.08)
    page.draw_circle(fitz.Point(CARD_W - 22, CARD_H - 40), 20, color=None, fill=RED, fill_opacity=0.10)

    # frame
    page.draw_rect(fitz.Rect(12, 12, CARD_W - 12, CARD_H - 12), color=MAROON, width=1.2)
    page.draw_rect(fitz.Rect(16.5, 16.5, CARD_W - 16.5, CARD_H - 16.5), color=GOLD, width=0.45)
    for corner in (
        fitz.Point(12, 12),
        fitz.Point(CARD_W - 12, 12),
        fitz.Point(12, CARD_H - 12),
        fitz.Point(CARD_W - 12, CARD_H - 12),
    ):
        page.draw_rect(
            fitz.Rect(corner.x - 4, corner.y - 4, corner.x + 4, corner.y + 4), color=MAROON, fill=MAROON, width=0
        )

    # logo card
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

    # title
    draw_text(page, CARD_W / 2, 174, title, "display", 23, RED, align="center")
    draw_text(page, CARD_W / 2, 188, subtitle, "italic", 7.8, MUTED, align="center")

    # QR
    qr_path, stable_url = qr_image(slug, dark="#1f1613")
    qr_size = 108
    frame = fitz.Rect((CARD_W - qr_size - 16) / 2, 200, (CARD_W + qr_size + 16) / 2, 200 + qr_size + 16)
    page.draw_rect(frame, color=MAROON, width=0.9, radius=0.05, fill=WHITE)
    page.insert_image(
        fitz.Rect(frame.x0 + 8, frame.y0 + 8, frame.x1 - 8, frame.y1 - 8), filename=qr_path
    )

    # SCAN ME bar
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
        import shutil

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
