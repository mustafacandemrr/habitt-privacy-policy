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


def rows(p, n, total, title, items, cat, tone="pink", footer=None, notes=None):
    """A card with a title and up to 4 'label .... amount' rows."""
    fg, bgc = TONES[tone]
    s = base(p, n, total, notes or "Swap in your own photo as the background. Keep the white card on top.")
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 110, 420, 860, 1000, SURFACE, line=WHITE, radius=0.09)
    shape(s, MSO_SHAPE.OVAL, 410, 460, 260, 260, bgc)
    image(s, mascot(cat), 432, 492, w=216)
    text(s, 150, 740, 780, 100, title, 54, PLUM, bold=True)
    y = 860
    for label, amount in items:
        shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 160, y, 760, 104, WHITE, radius=0.5)
        text(s, 200, y, 470, 104, label, 38, PLUM, align=PP_ALIGN.LEFT)
        text(s, 660, y, 220, 104, amount, 42, fg, bold=True, align=PP_ALIGN.RIGHT)
        y += 124
    if footer:
        text(s, 150, max(y + 10, 1330), 780, 70, footer, 36, MUTED, bold=True)
    return s


def tip(p, n, total, num, title, body, cat, tone="pink"):
    fg, bgc = TONES[tone]
    s = base(p, n, total)
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 110, 420, 860, 1000, SURFACE, line=WHITE, radius=0.09)
    shape(s, MSO_SHAPE.OVAL, 440, 480, 200, 200, fg)
    text(s, 440, 480, 200, 200, str(num), 110, WHITE, bold=True)
    text(s, 160, 730, 760, 220, title, 64, PLUM, bold=True)
    text(s, 170, 960, 740, 200, body, 40, MUTED)
    image(s, mascot(cat), 420, 1150, w=240)
    return s


def swap(p, n, total, said, change, saved, cat, tone="green"):
    """A follower's tip (speech bubble) and what changed."""
    fg, bgc = TONES[tone]
    s = base(p, n, total, "Use a REAL comment from your earlier post here (screenshot it or quote it). Never invent comments.")
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 150, 400, 780, 300, WHITE, radius=0.2)
    shape(s, MSO_SHAPE.ISOSCELES_TRIANGLE, 220, 690, 70, 50, WHITE).rotation = 180
    text(s, 200, 420, 680, 70, "your tip 💬", 32, MUTED, bold=True, align=PP_ALIGN.LEFT)
    text(s, 200, 490, 680, 190, said, 44, PLUM, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP)
    shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, 110, 790, 860, 620, SURFACE, line=WHITE, radius=0.12)
    shape(s, MSO_SHAPE.OVAL, 420, 820, 240, 240, bgc)
    image(s, mascot(cat), 440, 850, w=200)
    text(s, 150, 1080, 780, 110, change, 50, PLUM, bold=True)
    text(s, 150, 1200, 780, 160, saved, 120, fg, bold=True)
    return s


def question(p, n, total, line, sub, cat):
    s = base(p, n, total, "Pin a comment answering the best replies, then make a follow-up post from them.")
    text(s, 110, 460, 860, 560, line, 84, PLUM, bold=True)
    text(s, 110, 1030, 860, 90, sub, 44, ACCENT, bold=True)
    image(s, mascot(cat), 300, 1150, w=480)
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

# ---------- Post 4: city series (Austin) ----------
p = new_deck()
T = 9
hook(p, T, "what $3,800 a month looks like living alone in Austin", "city series · part 1", "welcome")
expense(p, 2, T, "rent · 1-bedroom", "$1,450", "sleep", "pink", note="no roommates 🙃")
double(p, 3, T, [("utilities", "$140"), ("phone + internet", "$115")], "laptop", "violet")
expense(p, 4, T, "groceries", "$330", "shopping", "green")
double(p, 5, T, [("car payment + insurance", "$420"), ("gas", "$120")], "plane", "orange")
double(p, 6, T, [("health insurance", "$150"), ("subscriptions", "$35")], "heart", "pink")
expense(p, 7, T, "tacos + eating out 🌮", "$200", "celebrate", "yellow", note="it's Austin. obviously.")
expense(p, 8, T, "savings", "$500", "jar", "green", note="left for the month: $340")
end(p, 9, T, f"{SHOTS}/home.png", "$11 a day for fun.\nwhich city next? 👇", "welcome")
p.save(f"{OUT}/miva-tiktok-4-austin.pptx")

# ---------- Post 5: you found $310 ----------
p = new_deck()
T = 10
hook(p, T, "I asked you to roast my spending. you found $310 😭", "part 2 of my Chicago budget", "megaphone")
swap(p, 2, T, "get your nails done every 3 weeks, not 2", "nails, less often", "$40", "heart", "pink")
swap(p, 3, T, "do you really watch all of those?", "cancelled 2 subscriptions", "$24", "laptop", "violet")
swap(p, 4, T, "meal prep on Sunday. trust me", "meal prep Sundays", "$90", "shopping", "green")
swap(p, 5, T, "make coffee at home on weekdays", "weekday coffee at home", "$56", "celebrate", "yellow")
swap(p, 6, T, "it's a 15 minute walk. walk it", "walk, don't rideshare", "$50", "plane", "orange")
swap(p, 7, T, "the library exists 📚", "library, not new books", "$30", "chart", "violet")
swap(p, 8, T, "sell the clothes with tags still on", "sold 3 things I never wore", "$20", "shopping", "pink")
big(p, 9, T, "you found me", "$310", "coins", "every month")
end(p, 10, T, f"{SHOTS}/goal.png", "it all goes to my\nJapan goal now ✈️", "plane")
p.save(f"{OUT}/miva-tiktok-5-roast.pptx")

# ---------- Post 6: end of month ----------
p = new_deck()
T = 7
hook(p, T, "day 26. $41 left until payday 🫠", "end of month edition", "sleep")
rows(p, 2, T, "what I'm eating this week", [("pasta + spinach", "$1.80"), ("rice & bean bowl", "$1.20"), ("eggs on toast", "$0.90"), ("big pot of soup", "$1.50")], "shopping", "green", footer="price per serving")
rows(p, 3, T, "free things this weekend", [("picnic in the park", "$0"), ("library movie night", "$0"), ("sunset walk", "$0"), ("call my mom", "$0")], "heart", "pink")
expense(p, 4, T, "the one thing I still bought anyway", "$5.50", "celebrate", "yellow", note="iced latte. no regrets")
rows(p, 5, T, "the plan", [("money left", "$41"), ("days until payday", "5"), ("per day", "$8.20")], "chart", "violet")
big(p, 6, T, "we survive on", "$8", "coins", "a day")
end(p, 7, T, f"{SHOTS}/daily.png", "Miva tells me what's\nleft for today 🐱", "sleep")
p.save(f"{OUT}/miva-tiktok-6-end-of-month.pptx")

# ---------- Post 7: romanticize a Monday ----------
p = new_deck()
T = 9
hook(p, T, "romanticizing a Monday on a budget ☕", "a soft day, every dollar counted", "welcome")
expense(p, 2, T, "coffee at home", "$0.40", "celebrate", "yellow", note="7:30 am")
expense(p, 3, T, "walk to work", "$0", "plane", "orange", note="podcast on")
expense(p, 4, T, "library book for lunch break", "$0", "chart", "violet")
expense(p, 5, T, "lunch", "$6", "shopping", "green", note="leftovers + one fresh thing")
expense(p, 6, T, "the matcha I allowed myself 🍵", "$4", "heart", "pink")
expense(p, 7, T, "logging it all at night", "2 min", "laptop", "violet", note="with my cat (the app one)")
big(p, 8, T, "the whole day cost", "$10.40", "coins")
end(p, 9, T, f"{SHOTS}/history.png", "small days add up 💗", "heart")
p.save(f"{OUT}/miva-tiktok-7-monday.pptx")

# ---------- Post 8: savings goal tricks ----------
p = new_deck()
T = 7
hook(p, T, "5 savings goal tricks that actually work for me", "save this for payday 📌", "jar")
tip(p, 2, T, 1, "give the goal a name and a photo", "\"Japan 2027\" works better than \"savings\". you'll want to look at it.", "plane", "orange")
tip(p, 3, T, 2, "save on payday, not at the end", "whatever is \"left over\" at the end of the month is usually $0.", "coins", "green")
tip(p, 4, T, 3, "round the goal down", "a smaller goal you finish beats a big one you quit.", "chart", "violet")
tip(p, 5, T, 4, "put small wins in a vault", "refunds, birthday money, the $5 you didn't spend. straight in.", "jar", "yellow")
tip(p, 6, T, 5, "check your daily limit, not your total", "\"$16 today\" is easier to follow than \"$493 this month\".", "sleep", "pink")
end(p, 7, T, f"{SHOTS}/goals.png", "all my goals live in Miva.\nit's free 🐱", "jar")
p.save(f"{OUT}/miva-tiktok-8-goal-tricks.pptx")

# ---------- Post 9: $4,200 salary + question ----------
p = new_deck()
T = 9
hook(p, T, "my $4,200 salary in detail 👀", "where do I overspend?", "chart")
double(p, 2, T, [("rent", "$1,600"), ("utilities", "$150")], "sleep", "pink")
double(p, 3, T, [("groceries", "$380"), ("eating out", "$320")], "shopping", "green")
double(p, 4, T, [("car + insurance", "$450"), ("gas", "$110")], "plane", "orange")
double(p, 5, T, [("phone + internet", "$110"), ("gym", "$60")], "laptop", "violet")
double(p, 6, T, [("shopping", "$200"), ("subscriptions", "$45")], "heart", "yellow")
expense(p, 7, T, "savings + 401(k)", "$600", "jar", "green", note="left over: $175")
question(p, 8, T, "where do I overspend, and where do I not spend enough?", "tell me 👇", "megaphone")
end(p, 9, T, f"{SHOTS}/balance.png", "I'll read every comment.\nit's all tracked in Miva 🐱", "chart")
p.save(f"{OUT}/miva-tiktok-9-4200.pptx")

# ---------- Post 10: things I stopped buying ----------
p = new_deck()
T = 8
hook(p, T, "things I stopped buying this year and didn't miss 🤍", "yearly amounts", "shopping")
expense(p, 2, T, "bottled water", "$260", "celebrate", "violet", note="a year. got a filter jug")
expense(p, 3, T, "fast fashion hauls", "$900", "shopping", "pink", note="a year")
expense(p, 4, T, "delivery fees", "$340", "laptop", "orange", note="a year. I pick it up now")
expense(p, 5, T, "the gym I never went to", "$240", "sleep", "yellow", note="a year. I run outside")
expense(p, 6, T, "impulse beauty buys", "$100", "heart", "pink", note="a year")
big(p, 7, T, "that's", "$1,840", "coins", "back in my pocket this year")
end(p, 8, T, f"{SHOTS}/stats.png", "Miva showed me where\nit was going 🐱", "chart")
p.save(f"{OUT}/miva-tiktok-10-stopped-buying.pptx")
print("ok all")
