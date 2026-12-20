"""Build three editable TikTok carousel decks (1080x1920) for Miva."""
import sys
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from PIL import Image

MASCOTS, SHOTS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
PX = 9525
W, H = 1080, 1920
BG, PLUM, MUTED, ACCENT = "FCE7F0", "4A1238", "66536F", "E85A90"
WHITE, SURFACE = "FFFFFF", "FEF1F6"
TONES = {"pink": ("D63D73", "FAD9E6"), "green": ("2E7D3E", "DFEBDD"), "orange": ("E96E1C", "FDE7DC"),
         "violet": ("7466E0", "ECE6FB"), "yellow": ("D99A00", "FDF1D6")}
FONT = "Figtree"


def rgb(h):
    return RGBColor.from_string(h)


def px(v):
    return Emu(int(v * PX))


def shape(s, kind, x, y, w, h, fill, line=None, radius=None):
    sh = s.shapes.add_shape(kind, px(x), px(y), px(w), px(h))
    sh.fill.solid()
    sh.fill.fore_color.rgb = rgb(fill)
    if line:
        sh.line.color.rgb = rgb(line)
        sh.line.width = px(4)
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    st = sh._element.find('{http://schemas.openxmlformats.org/presentationml/2006/main}style')
    if st is not None:
        sh._element.remove(st)
    if radius is not None and kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = radius
    return sh


def text(s, x, y, w, h, t, size, color=PLUM, bold=False, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE, weight=None):
    tb = s.shapes.add_textbox(px(x), px(y), px(w), px(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, line in enumerate(t.split("\n")):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = 1.1
        r = p.add_run()
        r.text = line
        r.font.size = Pt(size * 0.75)  # px -> pt at 96 dpi
        r.font.name = FONT
        r.font.bold = bold
        r.font.color.rgb = rgb(color)
    return tb


def image(s, path, x, y, w=None, h=None):
    iw, ih = Image.open(path).size
    if w and not h:
        h = w * ih / iw
    if h and not w:
        w = h * iw / ih
    return s.shapes.add_picture(path, px(x), px(y), px(w), px(h))


def mascot(name):
    return f"{MASCOTS}/cat-{name}.png"


def new_deck():
    p = Presentation()
    p.slide_width, p.slide_height = px(W), px(H)
    return p


def base(p, n, total, notes=""):
    s = p.slides.add_slide(p.slide_layouts[6])
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = rgb(BG)
    # soft decorative blobs
    shape(s, MSO_SHAPE.OVAL, -220, -160, 640, 640, "FAD9E6")
    shape(s, MSO_SHAPE.OVAL, 700, 1380, 620, 620, "F8DCE8")
    # slide counter pill (inside TikTok safe area)
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 120, 230, 170, 64, WHITE, radius=0.5)
    text(s, 120, 230, 170, 64, f"{n}/{total}", 30, MUTED, bold=True)
    if notes:
        s.notes_slide.notes_text_frame.text = notes
    return s


def hook(p, total, line, sub, cat):
    s = base(p, 1, total, "Hook slide. Keep it short. Swap the background for your own photo if you like (add a soft white overlay so the text stays readable).")
    text(s, 110, 430, 860, 640, line, 92, PLUM, bold=True)
    text(s, 110, 1080, 860, 90, sub, 40, MUTED)
    image(s, mascot(cat), 290, 1190, w=500)
    return s


def expense(p, n, total, label, amount, cat, tone="pink", note=None):
    fg, bgc = TONES[tone]
    s = base(p, n, total, "Swap in your own photo as the background (your door, your grocery bag...). Keep the white card on top.")
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 110, 420, 860, 1000, SURFACE, line=WHITE, radius=0.09)
    shape(s, MSO_SHAPE.OVAL, 340, 480, 400, 400, bgc)
    image(s, mascot(cat), 370, 520, w=340)
    text(s, 150, 920, 780, 120, label, 54, PLUM, bold=True)
    text(s, 150, 1050, 780, 190, amount, 150, fg, bold=True)
    if note:
        shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 290, 1265, 500, 84, bgc, radius=0.5)
        text(s, 290, 1265, 500, 84, note, 34, fg, bold=True)
    return s


def double(p, n, total, items, cat, tone="pink"):
    """Two small expenses on one slide."""
    fg, bgc = TONES[tone]
    s = base(p, n, total, "Swap in your own photo as the background. Keep the white card on top.")
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 110, 420, 860, 1000, SURFACE, line=WHITE, radius=0.09)
    shape(s, MSO_SHAPE.OVAL, 390, 470, 300, 300, bgc)
    image(s, mascot(cat), 415, 505, w=250)
    y = 820
    for label, amount in items:
        text(s, 150, y, 780, 90, label, 50, PLUM, bold=True)
        text(s, 150, y + 90, 780, 150, amount, 120, fg, bold=True)
        y += 280
    return s


def compare(p, n, total, title, me, him, note=None):
    s = base(p, n, total, "Optional: put a small photo of each of you above the two cards.")
    text(s, 110, 380, 860, 120, title, 64, PLUM, bold=True)
    for i, (who, amt, tone, cat) in enumerate([("me", me, "pink", "heart"), ("him", him, "violet", "laptop")]):
        fg, bgc = TONES[tone]
        x = 110 + i * 440
        shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x, 540, 420, 760, SURFACE, line=WHITE, radius=0.1)
        shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x + 110, 580, 200, 74, bgc, radius=0.5)
        text(s, x + 110, 580, 200, 74, who, 38, fg, bold=True)
        shape(s, MSO_SHAPE.OVAL, x + 70, 690, 280, 280, bgc)
        image(s, mascot(cat), x + 95, 730, w=230)
        text(s, x + 20, 1020, 380, 200, amt, 110, fg, bold=True)
    if note:
        text(s, 110, 1330, 860, 80, note, 38, MUTED)
    return s


def big(p, n, total, label, amount, cat, sub=None):
    s = base(p, n, total)
    text(s, 110, 520, 860, 110, label, 60, MUTED, bold=True)
    text(s, 60, 630, 960, 260, amount, 220, ACCENT, bold=True)
    if sub:
        text(s, 110, 900, 860, 90, sub, 44, PLUM)
    image(s, mascot(cat), 290, 1020, w=500)
    return s


def end(p, n, total, shot, line, cat):
    s = base(p, n, total, "Before posting: replace the phone screenshot with your own Miva screen showing these exact numbers.")
    # phone mockup: plum frame + cropped screenshot
    fx, fy, fw, fh = 200, 360, 470, 960
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, fx, fy, fw, fh, PLUM, radius=0.12)
    pic = image(s, shot, fx + 18, fy + 18, w=fw - 36)
    natural_h = pic.height / PX
    target_h = fh - 36
    if natural_h > target_h:
        pic.crop_bottom = 1 - target_h / natural_h
        pic.height = px(target_h)
    image(s, mascot(cat), 600, 980, w=360)
    text(s, 110, 1350, 860, 170, line, 56, PLUM, bold=True)
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 240, 1530, 600, 90, ACCENT, radius=0.5)
    text(s, 240, 1530, 600, 90, "Miva · free on Google Play", 36, WHITE, bold=True)
    return s


# ---------- Post 1: Chicago ----------
p = new_deck()
T = 10
hook(p, T, "my monthly expenses living alone in Chicago on $3,100 🥲", "every dollar, no filter", "welcome")
expense(p, 2, T, "rent · studio, Logan Square", "$1,350", "sleep", "pink")
expense(p, 3, T, "groceries", "$310", "shopping", "green")
expense(p, 4, T, "gas + parking", "$140", "plane", "orange")
double(p, 5, T, [("phone + internet", "$95"), ("gym", "$35")], "laptop", "violet")
expense(p, 6, T, "nails 💅", "$55", "heart", "pink", note="yes, they stay")
double(p, 7, T, [("eating out + coffee", "$180"), ("subscriptions", "$42")], "celebrate", "yellow")
expense(p, 8, T, "savings", "$400", "jar", "green")
big(p, 9, T, "what's left", "$493", "coins", "out of $3,100")
end(p, 10, T, f"{SHOTS}/daily.png", "so I can spend $16 a day\nand still save 🐱", "heart")
p.save(f"{OUT}/miva-tiktok-1-chicago.pptx")

# ---------- Post 2: $2,400 salary ----------
p = new_deck()
T = 11
hook(p, T, "where my $2,400 salary actually goes 💸", "low salary, no shame", "coins")
expense(p, 2, T, "rent · with 2 roommates", "$850", "sleep", "pink")
expense(p, 3, T, "utilities", "$120", "chart", "yellow")
expense(p, 4, T, "groceries", "$260", "shopping", "green")
expense(p, 5, T, "transit pass", "$90", "plane", "orange")
expense(p, 6, T, "phone + internet", "$95", "laptop", "violet")
expense(p, 7, T, "student loan", "$250", "chart", "violet")
expense(p, 8, T, "health insurance", "$90", "heart", "pink")
expense(p, 9, T, "small treats 🍰", "$70", "celebrate", "yellow", note="non-negotiable")
expense(p, 10, T, "savings", "$150", "jar", "green", note="left for the month: $425")
end(p, 11, T, f"{SHOTS}/budgets.png", "$14 a day.\ntight, but it works 🐱", "coins")
p.save(f"{OUT}/miva-tiktok-2-salary.pptx")

# ---------- Post 3: me vs him ----------
p = new_deck()
T = 7
hook(p, T, "my monthly expenses vs my boyfriend's 💞", "who's winning? be honest", "heart")
compare(p, 2, T, "groceries", "$280", "$95", "(he eats at his mom's)")
compare(p, 3, T, "clothes", "$120", "$0")
compare(p, 4, T, "video games", "$0", "$70")
compare(p, 5, T, "coffee", "$60", "$85", "he said he doesn't drink coffee")
compare(p, 6, T, "savings", "$300", "???")
end(p, 7, T, f"{SHOTS}/home.png", "we both use Miva now.\nhe's learning 🐱", "laptop")
p.save(f"{OUT}/miva-tiktok-3-me-vs-him.pptx")
print("ok")
