"""Build reference-vs-app comparison sheets into visual-output/compare-*.png.
Usage: python3 scripts/compare.py   (after npm run visual)
Crop boxes are (left, top, right, bottom) of one phone inside a reference collage."""
from PIL import Image, ImageDraw, ImageFont
import os, sys
R = 'references/latest/'
O = 'visual-output/'
SHEETS = {
    'home': [('Ref EN', R+'pastel-finance-dashboard.png', (15, 15, 592, 1295)), ('App EN', O+'home-en-390.png', None), ('App TR', O+'home-tr-390.png', None)],
    'add-expense': [('Ref TR Gider Ekle', R+'tr-finance-screens.png', (610, 68, 902, 980)), ('App TR', O+'add-expense-tr-390.png', None), ('Ref EN Add Transaction', R+'cat-finance-screenshots.png', (390, 12, 768, 1006)), ('App EN', O+'add-expense-en-390.png', None)],
    'add-income': [('Ref TR Gelir Ekle', R+'tr-finance-screens.png', (316, 68, 606, 980)), ('App TR', O+'add-income-tr-390.png', None), ('App EN', O+'add-income-en-390.png', None)],
    'history': [('Ref TR Harcama Geçmişi', R+'tr-finance-screens.png', (906, 68, 1218, 980)), ('App TR', O+'history-tr-390.png', None), ('Ref EN Transaction History', R+'cat-finance-screenshots.png', (1156, 12, 1532, 1006)), ('App EN', O+'history-en-390.png', None)],
    'detail': [('Ref TR İşlem Detayı', R+'tr-finance-screens.png', (1222, 68, 1536, 980)), ('App TR', O+'detail-tr-390.png', None), ('App EN', O+'detail-en-390.png', None), ('Ref TR collage', R+'tr-finance-collage.png', (928, 568, 1222, 1020)), ('App TR income', O+'detail-income-tr-390.png', None)],
    'edit': [('Ref TR Gider Ekle (form)', R+'tr-finance-screens.png', (610, 68, 902, 980)), ('App TR Edit', O+'edit-tr-390.png', None), ('App EN Edit', O+'edit-en-390.png', None)],
    'stats': [('Ref Stats', R+'stats-dashboard.png', (4, 4, 246, 634)), ('App EN', O+'stats-en-390.png', None), ('App TR', O+'stats-tr-390.png', None)],
    'stats-categories': [('Ref Categories', R+'stats-dashboard.png', (250, 4, 486, 634)), ('App EN', O+'categories-en-390.png', None), ('Ref Category', R+'stats-dashboard.png', (488, 4, 722, 634)), ('App EN', O+'category-en-390.png', None)],
    'stats-income-compare': [('Ref Income vs Expenses', R+'stats-dashboard.png', (724, 4, 958, 634)), ('App EN', O+'income-expenses-en-390.png', None), ('Ref Comparisons', R+'stats-dashboard.png', (962, 4, 1202, 634)), ('App EN', O+'comparisons-en-390.png', None)],
    'stats-budget-report': [('Ref Budget Analysis', R+'stats-dashboard.png', (4, 652, 246, 1296)), ('App EN', O+'budgets-en-390.png', None), ('Ref Monthly Report', R+'stats-dashboard.png', (250, 652, 486, 1296)), ('App EN', O+'report-en-390.png', None)],
    'stats-rate-range': [('Ref Savings Rate', R+'stats-dashboard.png', (488, 652, 722, 1296)), ('App EN', O+'savings-rate-en-390.png', None), ('Ref Date Range', R+'stats-dashboard.png', (724, 652, 958, 1296)), ('App EN', O+'date-range-en-390.png', None)],
    'stats-trends': [('Ref Trends', R+'stats-dashboard.png', (962, 652, 1202, 1296)), ('App EN', O+'trends-en-390.png', None), ('App TR', O+'trends-tr-390.png', None)],
    'vaults': [('Ref My Vaults', R+'savings-screen-collage.png', (912, 540, 1202, 1012)), ('App EN', O+'vaults-en-390.png', None), ('Ref Vault Detail', R+'savings-screen-collage.png', (1210, 540, 1500, 1012)), ('App EN', O+'vault-detail-en-390.png', None)],
    'vault-form': [('Ref Create Vault', R+'savings-screen-collage.png', (616, 540, 906, 1012)), ('App EN', O+'vault-form-en-390.png', None), ('App TR', O+'vault-form-tr-390.png', None)],
    'challenges': [('Ref Challenges', R+'savings-screen-collage.png', (24, 540, 306, 1012)), ('App EN', O+'challenges-en-390.png', None), ('Ref 30 Day', R+'savings-screen-collage.png', (320, 540, 602, 1012)), ('App EN', O+'challenge-en-390.png', None)],
    'goal-progress-stats': [('Ref Goal Progress', R+'savings-ui-collage.png', (532, 700, 952, 1022)), ('App EN', O+'goal-progress-en-390.png', None), ('Ref Savings Statistics', R+'savings-ui-collage.png', (988, 700, 1456, 1022)), ('App EN', O+'savings-stats-en-390.png', None)],
    'savings': [('Ref Savings', R+'savings-ui-collage.png', (36, 8, 388, 690)), ('App EN', O+'savings-en-390.png', None), ('Ref Savings (icons)', R+'savings-screen-collage.png', (6, 6, 236, 522)), ('App TR', O+'savings-tr-390.png', None)],
    'balance': [('Ref EN Balance Detail', R+'pastel-finance-dashboard.png', (606, 15, 1190, 1295)), ('App EN', O+'balance-en-390.png', None), ('Ref TR Bakiye Detayı', R+'tr-finance-collage.png', (320, 6, 616, 556)), ('App TR', O+'balance-tr-390.png', None)],
    'budgets': [('Ref TR Aylık Bütçe', R+'tr-finance-collage.png', (320, 566, 616, 1020)), ('App TR', O+'budgets-tr-390.png', None), ('App EN', O+'budgets-en-390.png', None)],
    'notifications': [('Ref Notifications', R+'settings-suite.png', (350, 8, 674, 764)), ('App EN', O+'notifications-en-390.png', None), ('App TR', O+'notifications-tr-390.png', None)],
    'daily-goals': [('App EN Daily Limit (no ref)', O+'daily-en-390.png', None), ('App TR Günlük Limit', O+'daily-tr-390.png', None), ('App EN My Goals', O+'goals-en-390.png', None), ('App TR Hedeflerim', O+'goals-tr-390.png', None)],
    'goal-detail': [('Ref Goal Detail', R+'savings-screen-collage.png', (462, 8, 678, 522)), ('App EN', O+'goal-detail-en-390.png', None), ('App TR', O+'goal-detail-tr-390.png', None)],
    'goal-form': [('Ref New Goal', R+'savings-screen-collage.png', (244, 8, 460, 522)), ('App EN New Goal', O+'new-goal-en-390.png', None), ('Ref Add Savings', R+'savings-screen-collage.png', (683, 8, 899, 522)), ('App EN Add Savings', O+'add-savings-en-390.png', None)],
    'savings-history': [('Ref Contribution History', R+'savings-ui-collage.png', (58, 698, 498, 1022)), ('App EN', O+'savings-history-en-390.png', None), ('App TR', O+'savings-history-tr-390.png', None)],
    'settings-1': [('Ref Edit Profile', R+'profile-screens.png', (306, 6, 598, 640)), ('App Edit Profile', O+'edit-profile-en-390.png', None), ('Ref Preferences', R+'profile-screens.png', (900, 6, 1196, 640)), ('App Preferences', O+'settings-preferences-en-390.png', None)],
    'settings-2': [('Ref Data & Backup', R+'profile-screens.png', (6, 666, 300, 1306)), ('App Data & Backup', O+'settings-data-en-390.png', None), ('Ref Help / About', R+'profile-screens.png', (604, 666, 898, 1306)), ('App Help & Support', O+'settings-help-en-390.png', None)],
    'settings-3': [('Ref Plan & Subscription', R+'profile-screens.png', (604, 6, 896, 640)), ('App Plan', O+'settings-plan-tr-390.png', None), ('Ref Security', R+'profile-screens.png', (306, 666, 598, 1306)), ('App Security', O+'settings-security-tr-390.png', None)],
    'profile': [('Ref Profile', R+'profile-screens.png', (6, 6, 300, 640)), ('App EN', O+'profile-en-390.png', None), ('App TR', O+'profile-tr-390.png', None)],
}
W = 390
def load(path, box):
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(box)
    return im.resize((W, int(im.height * W / im.width)))
which = sys.argv[1:] or SHEETS.keys()
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except Exception:
    font = ImageFont.load_default()
for name in which:
    ims = [(t, load(p, b)) for t, p, b in SHEETS[name] if os.path.exists(p)]
    H = max(i.height for _, i in ims) + 36
    sheet = Image.new('RGB', (len(ims) * (W + 16) + 16, H), 'white')
    d = ImageDraw.Draw(sheet)
    for k, (t, im) in enumerate(ims):
        x = 16 + k * (W + 16)
        d.text((x, 9), t, fill=(74, 18, 56), font=font)
        sheet.paste(im, (x, 32))
    sheet.save(O + f'compare-{name}.png')
    print('wrote', O + f'compare-{name}.png', sheet.size)
