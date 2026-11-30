#!/usr/bin/env python3
from pathlib import Path
import html

OUT = Path('/Users/admin/Desktop/工业革命/SteamFactory/public/assets/history')
OUT.mkdir(parents=True, exist_ok=True)

INK = '#2a2119'
COPPER = '#9c5c37'
BRASS = '#b98a4c'
BLUE = '#507a74'
RED = '#8b3a2f'
PAPER = '#e6d7bb'
DARK = '#171a18'

def esc(s):
    return html.escape(s, quote=False)

def t(x, y, s, size=28, color=INK, weight=400, anchor='start', family='Songti SC, STSong, serif'):
    return (f'<text x="{x}" y="{y}" font-family="{family}" font-size="{size}" '
            f'font-weight="{weight}" fill="{color}" text-anchor="{anchor}">{esc(s)}</text>')

def line(x1, y1, x2, y2, color=INK, width=3, dash=None, opacity=1):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" '
            f'stroke-width="{width}" opacity="{opacity}"{d}/>')

def rect(x, y, w, h, color='none', stroke=INK, sw=3, rx=0, opacity=1):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{color}" '
            f'stroke="{stroke}" stroke-width="{sw}" rx="{rx}" opacity="{opacity}"/>')

def circle(cx, cy, r, color='none', stroke=INK, sw=3, opacity=1):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}" '
            f'stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"/>')

def poly(points, color='none', stroke=INK, sw=3, opacity=1):
    return (f'<polygon points="{points}" fill="{color}" stroke="{stroke}" '
            f'stroke-width="{sw}" opacity="{opacity}"/>')

def path(d, color='none', stroke=INK, sw=3, opacity=1):
    return (f'<path d="{d}" fill="{color}" stroke="{stroke}" stroke-width="{sw}" opacity="{opacity}"/>')

def callout(x, y, tx, ty, s, color=COPPER):
    return (line(x, y, tx, ty, color, 2, '8 5', 0.8) +
            t(x, y, s, 19, color))

def frame(title, subtitle, body, plate, footer='STEAMFACTORY · HISTORY PLATE'):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
<defs>
  <pattern id="paper" width="9" height="9" patternUnits="userSpaceOnUse">
    <rect width="9" height="9" fill="{PAPER}"/>
    <path d="M0 8.5H9" stroke="#8f6f4c" stroke-width="0.35" opacity="0.18"/>
  </pattern>
  <linearGradient id="vignette" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#fff8e5" stop-opacity="0.16"/>
    <stop offset="1" stop-color="#4e2d18" stop-opacity="0.12"/>
  </linearGradient>
</defs>
<rect width="1600" height="1000" fill="url(#paper)"/>
<rect width="1600" height="1000" fill="url(#vignette)"/>
<rect x="28" y="28" width="1544" height="944" fill="none" stroke="{COPPER}" stroke-width="3"/>
<rect x="40" y="40" width="1520" height="920" fill="none" stroke="{COPPER}" stroke-width="1" opacity="0.55"/>
{line(66, 138, 1534, 138, COPPER, 1.5)}
{line(66, 922, 1534, 922, COPPER, 1.5)}
{t(68, 94, title, 42, INK, 500)}
{t(70, 126, subtitle, 19, '#6c4b32', 400, 'start', 'Helvetica Neue, Arial, sans-serif')}
{t(1532, 84, plate, 18, COPPER, 500, 'end', 'Helvetica Neue, Arial, sans-serif')}
{t(68, 946, footer, 15, '#6c4b32', 400, 'start', 'Helvetica Neue, Arial, sans-serif')}
{t(1532, 946, '1760–1870', 15, '#6c4b32', 400, 'end', 'Helvetica Neue, Arial, sans-serif')}
{body}
</svg>'''

# 01 Flying shuttle
body = f'''
{rect(110, 250, 390, 390, '#d8c49f', COPPER, 2)}
{t(130, 292, '经线 / WARP', 19, COPPER, 500, 'start', 'Helvetica Neue, Arial, sans-serif')}
'''
for i in range(12):
    body += line(150 + i * 28, 320, 150 + i * 28, 610, '#7d664d', 2, '4 6', 0.8)
body += f'''
{poly('340,390 470,390 440,440 310,440', '#b98a4c', INK, 3)}
{poly('355,410 455,410 435,428 325,428', '#2a2119', '#2a2119', 2)}
{t(300, 470, '梭子 / SHUTTLE', 16, INK)}
{circle(250, 225, 15, '#e6d7bb', COPPER, 2)}
{circle(410, 225, 15, '#e6d7bb', COPPER, 2)}
{path('M250 240 C250 205 410 205 410 240', 'none', COPPER, 3)}
{callout(510, 300, 455, 385, '拉绳控制投梭', COPPER)}
{callout(550, 530, 470, 430, '宽布幅', COPPER)}
{rect(820, 205, 610, 445, 'none', '#6c4b32', 1.5)}
{t(850, 250, '织布动作', 26, INK, 500)}
{t(850, 294, '开口 → 投梭 → 打纬 → 卷取', 20, '#6c4b32')}
{line(850, 330, 1395, 330, COPPER, 1.5)}
{circle(930, 425, 52, '#d8c49f', INK, 3)}
{circle(930, 425, 18, BRASS, INK, 2)}
{t(930, 435, '梭', 20, INK, 500, 'middle')}
{path('M1010 425 C1110 390 1200 390 1300 425', 'none', COPPER, 4)}
{poly('1300,405 1350,425 1300,445', BRASS, INK, 2)}
{t(870, 520, '布面宽度增加', 21, INK, 500)}
{t(870, 555, '单位时间投入的纬线增加', 19, '#6c4b32')}
{t(870, 590, '但飞梭本身仍由人力驱动', 19, RED, 500)}
'''
out = frame('飞梭 / FLYING SHUTTLE', 'John Kay · 专利 1733 · 18 世纪中后期扩散', body, 'PLATE 01')
(OUT / 'object-flying-shuttle.svg').write_text(out, encoding='utf-8')

# 02 Spinning Jenny
body = f'''
{rect(120, 220, 580, 560, '#d8c49f', COPPER, 2)}
{line(130, 600, 690, 600, INK, 4)}
{circle(230, 570, 82, 'none', INK, 5)}
{circle(230, 570, 20, BRASS, INK, 2)}
{line(230, 570, 285, 520, INK, 3)}
{line(230, 570, 175, 520, INK, 3)}
{t(230, 680, '手轮', 20, COPPER, 500, 'middle')}
{rect(350, 300, 230, 70, 'none', INK, 3)}
{t(465, 345, '滑架 / CARRIAGE', 19, INK, 500, 'middle')}
{line(350, 335, 300, 335, INK, 3)}
{line(580, 335, 640, 335, INK, 3)}
{rect(300, 385, 360, 38, '#b98a4c', INK, 2)}
'''
for i in range(8):
    x = 320 + i * 42
    body += line(x, 420, x, 560, INK, 2)
    body += circle(x, 430, 8, 'none', COPPER, 2)
    body += line(x, 430, x + 20, 485, COPPER, 1.5, '4 6', 0.7)
body += f'''
{t(300, 735, '多枚锭子同时加捻', 20, INK, 500)}
{callout(760, 320, 590, 340, '一次多锭', COPPER)}
{callout(760, 560, 672, 560, '人力间歇操作', COPPER)}
{rect(820, 210, 610, 500, 'none', '#6c4b32', 1.5)}
{t(852, 260, '时间切片', 26, INK, 500)}
{t(852, 305, '研制 约 1764–1766', 22, INK)}
{line(852, 330, 1360, 330, COPPER, 1.5)}
{t(852, 375, '专利 1770', 22, COPPER, 500)}
{line(852, 397, 1360, 397, COPPER, 1.5)}
{t(852, 442, '扩散 18 世纪末', 22, INK)}
{t(852, 510, '不是所有机型都从 120 锭开始。', 20, '#6c4b32')}
{t(852, 552, '早期锭数有限，后来逐步增加。', 20, '#6c4b32')}
{t(852, 622, '它仍靠人力，不是蒸汽动力。', 20, RED, 500)}
'''
out = frame('珍妮纺纱机 / SPINNING JENNY', 'James Hargreaves · 约 1764–1766 研制 · 1770 专利', body, 'PLATE 02')
(OUT / 'object-spinning-jenny.svg').write_text(out, encoding='utf-8')

# 03 Water frame
body = f'''
{rect(100, 220, 430, 560, '#d8c49f', COPPER, 2)}
{circle(290, 580, 132, 'none', INK, 5)}
'''
for i in range(12):
    a = i * 30
    import math
    body += line(290, 580, 290 + 124 * math.cos(math.radians(a)), 580 + 124 * math.sin(math.radians(a)), COPPER, 3)
body += f'''
{circle(290, 580, 22, BRASS, INK, 2)}
{t(290, 720, '水轮 / WATER WHEEL', 19, COPPER, 500, 'middle')}
{rect(560, 260, 350, 420, '#d8c49f', COPPER, 2)}
'''
for y in (330, 420, 510):
    body += line(590, y, 880, y, INK, 4)
    body += circle(610, y, 18, 'none', BRASS, 2)
    body += circle(850, y, 18, 'none', BRASS, 2)
    body += line(610, y, 850, y, COPPER, 2, '5 5', 0.7)
body += f'''
{t(735, 285, '递进罗拉 / ROLLERS', 18, INK, 500, 'middle')}
'''
for i in range(4):
    body += line(680 + i * 45, 560, 680 + i * 45, 700, INK, 3)
    body += circle(680 + i * 45, 570, 9, 'none', COPPER, 2)
body += f'''
{t(735, 735, '翼锭加捻并卷绕', 19, COPPER, 500, 'middle')}
{path('M290 448 C420 400 500 360 590 350', 'none', COPPER, 4, 0.8)}
{path('M310 690 C420 740 500 700 600 650', 'none', COPPER, 4, 0.8)}
{callout(930, 330, 880, 330, '水轮驱动', COPPER)}
{callout(930, 510, 880, 510, '多对罗拉', COPPER)}
{rect(960, 210, 470, 500, 'none', '#6c4b32', 1.5)}
{t(990, 260, '工厂化前夜', 26, INK, 500)}
{t(990, 305, '1769 专利', 22, COPPER, 500)}
{line(990, 330, 1380, 330, COPPER, 1.5)}
{t(990, 375, '1771 Cromford 工厂', 21, INK)}
{line(990, 397, 1380, 397, COPPER, 1.5)}
{t(990, 442, '1770s 商业化', 21, INK)}
{t(990, 510, '水轮选址依赖河流，', 20, '#6c4b32')}
{t(990, 548, '工厂沿谷地形成聚落。', 20, '#6c4b32')}
{t(990, 622, '它不是蒸汽机。', 20, RED, 500)}
'''
out = frame('水力纺纱机 / WATER FRAME', 'Richard Arkwright · 1769 专利 · 1771 Cromford', body, 'PLATE 03')
(OUT / 'object-water-frame.svg').write_text(out, encoding='utf-8')

# 04 Mule
body = f'''
{rect(100, 230, 860, 520, '#d8c49f', COPPER, 2)}
{line(120, 680, 930, 680, INK, 5)}
{rect(180, 300, 640, 90, 'none', INK, 3)}
{t(500, 350, '往复滑架 / CARRIAGE', 22, INK, 500, 'middle')}
'''
for i in range(10):
    x = 205 + i * 58
    body += line(x, 390, x, 650, INK, 3)
    body += circle(x, 410, 10, 'none', COPPER, 2)
    body += line(x, 410, x + 20, 500, COPPER, 1.5, '4 5', 0.75)
body += f'''
{rect(190, 650, 620, 28, '#b98a4c', INK, 2)}
{t(210, 735, '锭子 / SPINDLES', 19, COPPER, 500)}
{rect(700, 310, 180, 280, 'none', INK, 3)}
'''
for y in (360, 420, 480):
    body += line(715, y, 865, y, INK, 3)
    body += circle(730, y, 13, 'none', BRASS, 2)
    body += circle(850, y, 13, 'none', BRASS, 2)
body += f'''
{t(790, 270, '罗拉牵伸', 18, COPPER, 500, 'middle')}
{path('M890 360 C980 390 1020 470 980 560', 'none', COPPER, 4, 0.8)}
{callout(1000, 300, 900, 330, '罗拉控制纤维', COPPER)}
{callout(1000, 620, 800, 620, '滑架拉出并加捻', COPPER)}
{rect(1050, 215, 390, 500, 'none', '#6c4b32', 1.5)}
{t(1080, 265, '细纱与产量', 26, INK, 500)}
{t(1080, 310, '1770s 研制', 21, INK)}
{line(1080, 335, 1400, 335, COPPER, 1.5)}
{t(1080, 380, '约 1778–79 原型', 21, COPPER, 500)}
{line(1080, 402, 1400, 402, COPPER, 1.5)}
{t(1080, 447, '19 世纪成为主力', 21, INK)}
{t(1080, 518, '更细、更均匀的纱', 20, INK)}
{t(1080, 558, '机器更大、更耗能', 20, '#6c4b32')}
{t(1080, 630, '未申请专利，靠工匠仿制扩散。', 19, RED, 500)}
'''
out = frame('骡机 / SPINNING MULE', 'Samuel Crompton · 约 1779 原型 · 19 世纪扩散', body, 'PLATE 04')
(OUT / 'object-spinning-mule.svg').write_text(out, encoding='utf-8')

# 05 Power loom
body = f'''
{rect(120, 220, 870, 570, '#d8c49f', COPPER, 2)}
{rect(170, 300, 740, 330, 'none', INK, 4)}
{line(170, 330, 910, 330, COPPER, 5)}
{circle(250, 250, 34, 'none', INK, 3)}
{circle(250, 250, 13, BRASS, INK, 2)}
{path('M250 285 C250 330 250 390 300 390', 'none', INK, 3)}
{path('M300 390 C420 360 520 360 620 390', 'none', COPPER, 4)}
{t(230, 230, '天轴 / LINE SHAFT', 18, COPPER, 500)}
'''
for i in range(6):
    x = 260 + i * 75
    body += line(x, 390, x, 560, INK, 2)
    body += rect(x - 23, 480, 46, 30, 'none', COPPER, 2)
body += f'''
{rect(220, 560, 530, 38, '#b98a4c', INK, 2)}
{t(250, 630, '综框 / HEDDLES', 19, INK, 500)}
{rect(540, 420, 300, 150, '#d8c49f', COPPER, 2)}
'''
for i in range(7):
    body += line(560 + i * 38, 430, 560 + i * 38, 560, '#7d664d', 2, '5 5', 0.7)
body += f'''
{t(690, 610, '布面 / CLOTH', 19, COPPER, 500, 'middle')}
{path('M540 620 C620 660 780 660 860 610', 'none', COPPER, 4, 0.8)}
{callout(1030, 290, 915, 330, '皮带驱动', COPPER)}
{callout(1030, 620, 850, 590, '凸轮与连杆', COPPER)}
{rect(1030, 210, 400, 500, 'none', '#6c4b32', 1.5)}
{t(1055, 260, '从手织到动力', 26, INK, 500)}
{t(1055, 305, '1785 专利', 22, COPPER, 500)}
{line(1055, 330, 1400, 330, COPPER, 1.5)}
{t(1055, 375, '1780s–90s 商业失败', 20, INK)}
{line(1055, 397, 1400, 397, COPPER, 1.5)}
{t(1055, 442, '19 世纪上半叶扩散', 20, INK)}
{t(1055, 510, '产量提高，手织工收入受压。', 19, '#6c4b32')}
{t(1055, 550, '卢德运动等冲突由此加剧。', 19, '#6c4b32')}
{t(1055, 625, '专利 1785 ≠ 普及 1785', 19, RED, 500)}
'''
out = frame('动力织机 / POWER LOOM', 'Edmund Cartwright · 1785 专利 · 19 世纪上半叶扩散', body, 'PLATE 05')
(OUT / 'object-power-loom.svg').write_text(out, encoding='utf-8')

# 06 Watt engine
body = f'''
{rect(100, 225, 910, 555, '#d8c49f', COPPER, 2)}
{rect(170, 360, 190, 260, 'none', INK, 4)}
{rect(195, 385, 140, 210, '#b98a4c', INK, 2)}
{rect(170, 300, 190, 45, 'none', INK, 4)}
{t(265, 330, '汽缸', 21, COPPER, 500, 'middle')}
{circle(265, 510, 20, 'none', INK, 2)}
{line(265, 490, 265, 410, INK, 5)}
{line(265, 530, 265, 620, INK, 5)}
{line(370, 390, 530, 390, INK, 5)}
{circle(580, 390, 48, 'none', INK, 4)}
{line(530, 390, 670, 280, INK, 4)}
{circle(720, 280, 74, 'none', INK, 5)}
{circle(720, 280, 22, BRASS, INK, 2)}
{path('M790 280 C870 240 960 280 980 360', 'none', COPPER, 4)}
{circle(920, 360, 98, 'none', INK, 4)}
{circle(920, 360, 36, BRASS, INK, 3)}
{path('M920 360 L1010 360 M920 360 L970 300', 'none', COPPER, 3)}
{t(920, 485, '飞轮', 22, COPPER, 500, 'middle')}
{rect(430, 510, 300, 70, 'none', INK, 3)}
{t(580, 552, '分离冷凝器 / CONDENSER', 16, INK, 500, 'middle')}
{circle(580, 560, 28, 'none', COPPER, 2)}
{callout(760, 175, 265, 300, '保持汽缸高温', COPPER)}
{callout(1080, 540, 780, 530, '独立冷凝', COPPER)}
{rect(1080, 215, 390, 500, 'none', '#6c4b32', 1.5)}
{t(1105, 265, '瓦特不是发明蒸汽机', 22, RED, 500)}
{t(1105, 315, '1765 实验', 21, INK)}
{line(1105, 338, 1430, 338, COPPER, 1.5)}
{t(1105, 382, '1769 分离冷凝器专利', 21, COPPER, 500)}
{line(1105, 404, 1430, 404, COPPER, 1.5)}
{t(1105, 448, '1776 商业化', 21, INK)}
{line(1105, 470, 1430, 470, COPPER, 1.5)}
{t(1105, 514, '1781–84 旋转改进', 21, INK)}
{t(1105, 585, '1788 发动机装离心调速器', 18, '#6c4b32')}
{t(1105, 650, '它是改良纽科门机。', 19, INK, 500)}
'''
out = frame('瓦特改良蒸汽机 / WATT ENGINE', 'James Watt & Matthew Boulton · 1765–1788', body, 'PLATE 06')
(OUT / 'object-watt-engine.svg').write_text(out, encoding='utf-8')

# 07 Steam applications
body = f'''
{rect(90, 220, 480, 560, '#d8c49f', COPPER, 2)}
{t(115, 265, '矿山 / MINE', 23, COPPER, 500)}
{line(180, 300, 180, 680, INK, 4)}
{line(180, 300, 430, 300, INK, 4)}
{line(430, 300, 430, 680, INK, 4)}
{line(180, 300, 430, 680, INK, 3, '7 5', 0.5)}
{line(430, 300, 180, 680, INK, 3, '7 5', 0.5)}
{circle(305, 300, 40, 'none', INK, 3)}
{circle(305, 300, 16, BRASS, INK, 2)}
{line(305, 340, 305, 430, INK, 3)}
{rect(235, 430, 140, 65, 'none', INK, 3)}
{t(305, 472, '泵', 20, INK, 500, 'middle')}
{path('M305 495 L305 650', 'none', COPPER, 4)}
{t(305, 735, '1712 纽科门机排水', 19, INK, 500, 'middle')}
{rect(610, 220, 420, 560, '#d8c49f', COPPER, 2)}
{t(635, 265, '工厂 / FACTORY', 23, COPPER, 500)}
{rect(660, 560, 150, 105, 'none', INK, 3)}
{t(735, 620, '锅炉', 20, INK, 500, 'middle')}
{circle(870, 500, 70, 'none', INK, 4)}
{circle(870, 500, 20, BRASS, INK, 2)}
{line(810, 590, 870, 570, INK, 3)}
{line(870, 570, 930, 500, INK, 3)}
{line(930, 500, 960, 560, INK, 3)}
{t(870, 605, '蒸汽机', 20, COPPER, 500, 'middle')}
{line(940, 560, 1000, 400, INK, 4)}
{line(1000, 400, 1000, 300, INK, 4)}
{line(1000, 330, 750, 330, INK, 3)}
{line(750, 330, 750, 560, INK, 3)}
{t(775, 315, '天轴 / 传动', 16, INK, 500)}
{callout(1110, 300, 1005, 320, '旋转动力', COPPER)}
{callout(1110, 620, 950, 580, '工厂集中', COPPER)}
{rect(1060, 210, 420, 500, 'none', '#6c4b32', 1.5)}
{t(1085, 260, '两种应用不是同一种机器', 20, RED, 500)}
{t(1085, 315, '矿山：泵水', 21, INK)}
{line(1085, 338, 1440, 338, COPPER, 1.5)}
{t(1085, 382, '工厂：旋转输出', 21, COPPER, 500)}
{line(1085, 404, 1440, 404, COPPER, 1.5)}
{t(1085, 448, '1780s–90s 起扩大', 21, INK)}
{t(1085, 518, '煤耗、锅炉风险与污染', 19, '#6c4b32')}
{t(1085, 558, '也随之扩大。', 19, '#6c4b32')}
{t(1085, 630, '不是所有工厂都采用同一条链。', 18, INK, 500)}
'''
out = frame('蒸汽机在矿山与工厂的应用 / STEAM APPLICATIONS', '1712 矿山排水 · 1780s–90s 工厂旋转动力', body, 'PLATE 07')
(OUT / 'object-steam-applications.svg').write_text(out, encoding='utf-8')

# 08 Coal and iron
body = f'''
{rect(80, 190, 900, 600, '#d8c49f', COPPER, 2)}
{t(110, 240, '高炉 → 焦炭 → 生铁 → 铁轨与机器', 19, COPPER, 500)}
{rect(160, 360, 230, 320, 'none', INK, 4)}
{rect(185, 390, 180, 260, 'none', COPPER, 2)}
{rect(205, 275, 140, 85, 'none', INK, 4)}
{t(275, 325, '高炉', 22, COPPER, 500, 'middle')}
{path('M275 275 C250 230 250 205 275 180', 'none', COPPER, 3, 0.7)}
{circle(275, 195, 28, 'none', COPPER, 2, 0.5)}
{t(275, 730, '焦炭冶铁 · 1709', 18, INK, 500, 'middle')}
{rect(455, 430, 150, 105, '#2a2119', INK, 2)}
{t(530, 490, '焦炭', 21, PAPER, 500, 'middle')}
{line(605, 482, 675, 482, INK, 3)}
{poly('675,445 735,482 675,519', '#b98a4c', INK, 3)}
{t(700, 555, '生铁', 19, COPPER, 500, 'middle')}
{line(735, 482, 800, 430, INK, 3)}
{t(810, 412, '铁轨', 19, INK, 500)}
{line(760, 500, 940, 500, INK, 3)}
{line(760, 540, 940, 540, INK, 3)}
{t(760, 585, '铁轨与机器', 18, '#6c4b32')}
{callout(430, 300, 500, 390, '煤、铁矿、石灰石', COPPER)}
{callout(760, 655, 700, 560, '轧制成材', COPPER)}
{rect(1010, 190, 500, 600, 'none', '#6c4b32', 1.5)}
{t(1040, 245, '煤铁共同体', 26, INK, 500)}
{t(1040, 300, '1709 焦炭冶铁', 22, COPPER, 500)}
{line(1040, 322, 1450, 322, COPPER, 1.5)}
{t(1040, 370, '1784 搅拌炼铁', 22, INK)}
{line(1040, 392, 1450, 392, COPPER, 1.5)}
{t(1040, 440, '18–19 世纪扩张', 22, INK)}
{t(1040, 505, '煤是燃料，也是蒸汽动力来源。', 19, '#6c4b32')}
{t(1040, 548, '采矿与冶铁劳动艰苦、污染重。', 19, '#6c4b32')}
{t(1040, 605, '铁桥与铁轨改变运输。', 19, INK, 500)}
{t(1040, 670, '高炉、焦炭、铁路共同扩张。', 19, '#6c4b32')}
'''
out = frame('煤炭与铁工业 / COAL AND IRON', '1709 焦炭冶铁 · 1784 搅拌炼铁 · 18–19 世纪', body, 'PLATE 08')
(OUT / 'object-coal-iron.svg').write_text(out, encoding='utf-8')

# 09 Context factory
body = f'''
{rect(70, 190, 1460, 690, '#d8c49f', COPPER, 2)}
{t(100, 245, '工厂内部 / FACTORY INTERIOR', 27, COPPER, 500)}
{line(80, 680, 1520, 680, INK, 4)}
'''
for i in range(8):
    x = 100 + i * 185
    body += line(x, 270, x, 680, '#6c4b32', 4)
    body += line(x, 270, x + 130, 220, '#6c4b32', 3, '8 5', 0.6)
for i in range(7):
    body += rect(120 + i * 190, 470, 120, 130, 'none', INK, 3)
    body += circle(155 + i * 190, 500, 22, 'none', BRASS, 2)
    body += line(150 + i * 190, 470, 150 + i * 190, 330, INK, 2)
    body += line(150 + i * 190, 330, 250 + i * 190, 330, INK, 2)
    body += line(250 + i * 190, 330, 250 + i * 190, 400, INK, 2)
body += f'''
{t(120, 650, '机器沿天轴排列，动力集中分配。', 19, '#6c4b32')}
'''
for i in range(5):
    x = 160 + i * 240
    body += circle(x, 575, 13, 'none', INK, 2)
    body += line(x, 588, x, 640, INK, 3)
    body += line(x, 610, x - 18, 625, INK, 2)
    body += line(x, 610, x + 18, 625, INK, 2)
    body += line(x, 640, x - 14, 675, INK, 2)
    body += line(x, 640, x + 14, 675, INK, 2)
body += f'''
{t(1120, 250, '工人、机器与管理者在同一空间。', 18, RED, 500, 'end')}
{callout(1080, 350, 1010, 330, '皮带与天轴', COPPER)}
{callout(1100, 460, 1010, 470, '机器节拍', COPPER)}
'''
out = frame('工厂内部 / FACTORY INTERIOR', '19 世纪蒸汽工厂语境图 · 展陈化示意', body, 'CONTEXT 01')
(OUT / 'context-factory.svg').write_text(out, encoding='utf-8')

# 10 Child labour
body = f'''
{rect(80, 200, 900, 650, '#d8c49f', COPPER, 2)}
{rect(120, 260, 820, 520, 'none', INK, 3)}
'''
for i in range(5):
    x = 190 + i * 145
    body += rect(x, 360, 82, 270, 'none', INK, 3)
    body += line(x + 10, 380, x + 10, 610, '#6c4b32', 1.5, '5 5', 0.6)
    body += line(x + 72, 380, x + 72, 610, '#6c4b32', 1.5, '5 5', 0.6)
    body += circle(x + 40, 410, 22, 'none', COPPER, 2)
    body += line(x + 40, 432, x + 40, 500, INK, 3)
    body += line(x + 40, 500, x + 70, 560, INK, 2)
    body += line(x + 40, 500, x + 10, 560, INK, 2)
body += f'''
{t(150, 300, '儿童在机器间穿行，接断线、清理飞花。', 21, INK, 500)}
{t(150, 730, '长工时、噪音、粉尘、高温与机械伤害', 19, RED, 500)}
{rect(1010, 210, 430, 540, 'none', '#6c4b32', 1.5)}
{t(1035, 260, '劳动不是抽象数字', 24, INK, 500)}
{t(1035, 315, '1833 工厂法', 21, COPPER, 500)}
{line(1035, 338, 1405, 338, COPPER, 1.5)}
{t(1035, 382, '1842 矿法', 21, INK)}
{line(1035, 404, 1405, 404, COPPER, 1.5)}
{t(1035, 448, '1847 十小时法', 21, INK)}
{t(1035, 520, '立法逐步限制，不等于立即改善。', 19, '#6c4b32')}
{t(1035, 560, '执法、地方差异与工人抗争同样重要。', 18, '#6c4b32')}
{t(1035, 630, '不把儿童画成无名受害者。', 18, RED, 500)}
'''
out = frame('工人劳动 / WORK AND CHILDHOOD', '工厂童工与工作环境语境图 · 不美化、不猎奇', body, 'CONTEXT 02')
(OUT / 'context-child-labour.svg').write_text(out, encoding='utf-8')

# 11 Railway
body = f'''
{rect(90, 210, 1420, 650, '#d8c49f', COPPER, 2)}
{line(120, 690, 1480, 690, INK, 5)}
{line(120, 730, 1480, 730, INK, 2)}
'''
for i in range(11):
    body += line(150 + i * 125, 690, 150 + i * 125, 730, INK, 2)
body += f'''
{rect(220, 450, 390, 170, 'none', INK, 4)}
{rect(270, 390, 90, 90, 'none', INK, 4)}
{rect(370, 390, 90, 90, 'none', INK, 4)}
{circle(300, 650, 45, 'none', INK, 4)}
{circle(300, 650, 15, BRASS, INK, 2)}
{circle(550, 650, 45, 'none', INK, 4)}
{circle(550, 650, 15, BRASS, INK, 2)}
{rect(620, 470, 260, 120, 'none', INK, 3)}
{t(750, 535, '车厢', 22, COPPER, 500, 'middle')}
{path('M620 470 L680 350 L850 350 L900 470', 'none', INK, 3)}
{t(740, 330, '货物与乘客', 18, INK, 500, 'middle')}
{circle(890, 390, 18, 'none', COPPER, 2)}
{line(890, 390, 890, 320, INK, 3)}
{path('M800 320 C820 280 860 280 890 300', 'none', COPPER, 2, 0.6)}
{callout(1100, 300, 970, 390, '蒸汽机车', COPPER)}
{callout(1100, 620, 900, 680, '客货运输', COPPER)}
{t(1080, 430, '1825 Stockton–Darlington', 20, INK, 500, 'end')}
{t(1080, 466, '1830 Liverpool–Manchester', 20, COPPER, 500, 'end')}
{t(1080, 520, '铁路时代加速，网络普及在随后数十年。', 18, '#6c4b32', 400, 'end')}
'''
out = frame('铁路 / RAILWAY', '1830 利物浦—曼彻斯特铁路语境图', body, 'CONTEXT 03')
(OUT / 'context-railway.svg').write_text(out, encoding='utf-8')

# 12 Manchester
body = f'''
{rect(90, 200, 1420, 670, '#d8c49f', COPPER, 2)}
'''
for i in range(7):
    x = 110 + i * 195
    h = 180 + (i % 3) * 40
    body += rect(x, 590 - h, 150, h, '#c0a77f', INK, 3)
    body += line(x + 20, 590 - h + 40, x + 45, 590 - h + 40, INK, 2)
    body += line(x + 20, 590 - h + 65, x + 45, 590 - h + 65, INK, 2)
    body += line(x + 95, 590 - h + 40, x + 120, 590 - h + 40, INK, 2)
    body += line(x + 95, 590 - h + 65, x + 120, 590 - h + 65, INK, 2)
for i in range(4):
    x = 250 + i * 250
    h = 260 + (i % 2) * 50
    body += rect(x, 590 - h, 36, h, '#7b5a3d', INK, 2)
    for j in range(4):
        body += circle(x + 18, 350 - j * 20 + (i * 2), 20, 'none', '#6c4b32', 1.5, 0.4)
body += f'''
{t(130, 660, '排屋、工厂与烟囱共享同一片天空。', 20, INK, 500)}
{callout(840, 240, 740, 330, '煤烟与健康', COPPER)}
{t(1020, 260, '工业城市不是单纯的繁荣。', 22, RED, 500, 'end')}
{t(1020, 315, '住房、供水、排污常跟不上人口增长。', 18, '#6c4b32', 400, 'end')}
{t(1020, 355, '污染治理长期失败。', 18, '#6c4b32', 400, 'end')}
{path('M990 470 C1050 420 1120 440 1160 500 C1200 560 1180 610 1120 640', 'none', '#6c4b32', 3, 0.5)}
{path('M990 470 C940 430 870 460 860 520', 'none', '#6c4b32', 3, 0.5)}
'''
out = frame('工业城市 / INDUSTRIAL CITY', '曼彻斯特煤烟与排屋语境图 · 19 世纪', body, 'CONTEXT 04')
(OUT / 'context-manchester.svg').write_text(out, encoding='utf-8')

# 13 Process coal
body = f'''
{rect(100, 260, 340, 430, '#d8c49f', COPPER, 2)}
{t(120, 305, '矿场 / 堆场', 22, COPPER, 500)}
{poly('170,560 230,360 290,560', '#b98a4c', INK, 3)}
{rect(210, 560, 120, 80, 'none', INK, 3)}
{t(270, 690, '煤', 24, INK, 500, 'middle')}
{path('M360 600 C500 600 520 480 650 480', 'none', COPPER, 4)}
{path('M650 480 C760 480 800 540 900 540', 'none', COPPER, 4)}
{rect(900, 420, 380, 230, 'none', INK, 4)}
{rect(940, 470, 300, 120, 'none', COPPER, 2)}
{t(1090, 540, '锅炉房 / BOILER HOUSE', 20, INK, 500, 'middle')}
{callout(680, 360, 650, 470, '运河 / 马车 / 人力', COPPER)}
{callout(1050, 350, 1020, 420, '带式输送机 = 展陈辅助', COPPER)}
{rect(100, 780, 1400, 70, 'none', '#6c4b32', 1.5)}
{t(130, 825, '边界：不代表 18 世纪工厂普遍设备；运输方式因地区和工厂而异。', 18, RED, 500)}
'''
out = frame('流程 01 / 煤炭供应', 'COAL SUPPLY · 展览讲解简化模型', body, 'PROCESS 01')
(OUT / 'process-coal.svg').write_text(out, encoding='utf-8')

# 14 Process boiler
body = f'''
{rect(100, 250, 800, 480, '#d8c49f', COPPER, 2)}
{rect(170, 380, 560, 210, 'none', INK, 4)}
{rect(210, 420, 480, 130, '#b98a4c', INK, 2)}
{rect(250, 455, 100, 60, '#8b3a2f', INK, 2)}
{path('M250 515 C280 480 330 500 350 455', 'none', '#e07a2e', 3, 0.9)}
{t(220, 450, '炉膛 / FIRE', 18, RED, 500)}
{rect(430, 400, 200, 90, 'none', COPPER, 2)}
{t(530, 452, '水 / WATER', 18, BLUE, 500, 'middle')}
{path('M400 380 C430 350 470 350 500 380', 'none', PAPER, 3, 0.6)}
{t(450, 380, '蒸汽', 18, PAPER, 500, 'middle')}
{rect(680, 320, 80, 80, 'none', INK, 3)}
{line(720, 320, 720, 260, INK, 3)}
{callout(850, 300, 750, 340, '安全阀', COPPER)}
{callout(850, 500, 620, 460, '锅壳 / 火管', COPPER)}
{rect(980, 250, 460, 430, 'none', '#6c4b32', 1.5)}
{t(1005, 300, '压力不是装饰数字', 22, INK, 500)}
{t(1005, 345, '煤燃烧 → 水汽化 → 压力上升', 18, '#6c4b32')}
{t(1005, 405, '锅炉、烟道、安全阀共同维持', 18, '#6c4b32')}
{t(1005, 465, '面板压力为模拟值。', 19, RED, 500)}
{t(1005, 530, '锅炉形式为 19 世纪式示意。', 18, INK, 500)}
'''
out = frame('流程 02 / 锅炉燃烧', 'BOILER COMBUSTION · 简化动力链', body, 'PROCESS 02')
(OUT / 'process-boiler.svg').write_text(out, encoding='utf-8')

# 15 Process steam
body = f'''
{rect(100, 260, 430, 430, '#d8c49f', COPPER, 2)}
{rect(180, 380, 250, 200, 'none', INK, 4)}
{circle(305, 480, 60, 'none', COPPER, 2)}
{t(305, 660, '锅炉', 22, COPPER, 500, 'middle')}
{path('M430 480 C560 480 610 380 680 380', 'none', COPPER, 5)}
{rect(700, 300, 290, 230, 'none', INK, 4)}
{rect(735, 345, 220, 90, 'none', COPPER, 2)}
{circle(845, 390, 24, 'none', BRASS, 2)}
{t(845, 580, '汽缸 / CYLINDER', 20, INK, 500, 'middle')}
{callout(1050, 260, 980, 350, '主汽管', COPPER)}
{callout(1050, 620, 850, 560, '压力推动活塞', COPPER)}
{rect(1060, 260, 400, 430, 'none', '#6c4b32', 1.5)}
{t(1085, 310, '蒸汽是能量载体', 22, INK, 500)}
{t(1085, 355, '压力越高，推动活塞的力越大。', 18, '#6c4b32')}
{t(1085, 415, '面板压力是模拟值。', 19, RED, 500)}
{t(1085, 475, '历史锅炉的压力、温度与阀门形式并不相同。', 17, INK, 500)}
'''
out = frame('流程 03 / 产生蒸汽', 'STEAM GENERATION · 简化动力链', body, 'PROCESS 03')
(OUT / 'process-steam.svg').write_text(out, encoding='utf-8')

# 16 Process engine
body = f'''
{rect(100, 240, 900, 500, '#d8c49f', COPPER, 2)}
{rect(170, 360, 230, 160, 'none', INK, 4)}
{rect(200, 385, 170, 110, '#b98a4c', INK, 2)}
{line(400, 440, 560, 440, INK, 5)}
{circle(600, 440, 42, 'none', INK, 3)}
{line(600, 440, 720, 340, INK, 4)}
{circle(780, 340, 78, 'none', INK, 5)}
{circle(780, 340, 22, BRASS, INK, 2)}
{path('M780 340 C850 300 930 340 960 420', 'none', COPPER, 4)}
{t(300, 680, '活塞 / PISTON', 19, COPPER, 500, 'middle')}
{t(600, 680, '连杆 / CONNECTING ROD', 19, COPPER, 500, 'middle')}
{t(780, 470, '飞轮 / FLYWHEEL', 18, INK, 500, 'middle')}
{callout(1070, 280, 880, 330, '往复 → 旋转', COPPER)}
{callout(1070, 650, 900, 520, '飞轮削平扭矩波动', COPPER)}
{rect(1070, 240, 400, 450, 'none', '#6c4b32', 1.5)}
{t(1095, 290, '单缸立式示意', 22, INK, 500)}
{t(1095, 335, '不是瓦特梁式机复原', 19, RED, 500)}
{t(1095, 395, '不同机器的配汽与传动各异。', 18, '#6c4b32')}
{t(1095, 455, '早期泵水机与后期旋转式', 18, '#6c4b32')}
{t(1095, 490, '不是同一种机器。', 18, '#6c4b32')}
'''
out = frame('流程 04 / 蒸汽机输出动力', 'ENGINE OUTPUT · 简化动力链', body, 'PROCESS 04')
(OUT / 'process-engine.svg').write_text(out, encoding='utf-8')

# 17 Process gears
body = f'''
{rect(100, 240, 920, 520, '#d8c49f', COPPER, 2)}
{circle(300, 450, 105, 'none', INK, 5)}
{circle(300, 450, 28, BRASS, INK, 2)}
'''
import math
for i in range(16):
    a = i * 22.5
    x = 300 + 118 * math.cos(math.radians(a))
    y = 450 + 118 * math.sin(math.radians(a))
    body += rect(x - 9, y - 9, 18, 18, COPPER, INK, 2)
body += f'''
{circle(620, 420, 72, 'none', INK, 4)}
{circle(620, 420, 18, BRASS, INK, 2)}
{path('M300 345 C420 350 500 380 548 400', 'none', COPPER, 4)}
{path('M620 348 L620 280 L1000 280', 'none', COPPER, 4)}
{rect(960, 260, 70, 70, 'none', INK, 3)}
{line(1000, 295, 1180, 295, INK, 3)}
{line(1180, 295, 1180, 600, INK, 3, '8 5', 0.6)}
{t(300, 610, '飞轮', 20, COPPER, 500, 'middle')}
{t(620, 540, '主齿轮 / 24 齿', 18, INK, 500, 'middle')}
{t(1100, 260, '天轴 / LINE SHAFT', 17, COPPER, 500, 'middle')}
{callout(1050, 620, 650, 460, '传动比决定转速', COPPER)}
{rect(1050, 410, 420, 300, 'none', '#6c4b32', 1.5)}
{t(1075, 460, '不是唯一传动方式', 22, INK, 500)}
{t(1075, 505, '皮带、齿轮、连杆、直接驱动', 18, '#6c4b32')}
{t(1075, 545, '都可能出现。', 18, '#6c4b32')}
{t(1075, 610, '36 / 24 = 3:2 是本场景模型。', 18, RED, 500)}
'''
out = frame('流程 05 / 齿轮与传动轴传递动力', 'GEARS AND LINE SHAFT · 简化动力链', body, 'PROCESS 05')
(OUT / 'process-gears.svg').write_text(out, encoding='utf-8')

# 18 Process machines
body = f'''
{rect(100, 230, 900, 520, '#d8c49f', COPPER, 2)}
{line(150, 330, 880, 330, INK, 4)}
'''
for i in range(4):
    x = 230 + i * 165
    body += circle(x, 330, 24, 'none', BRASS, 2)
    body += path(f'M{x} 354 C{x} 420 {x - 60} 430 {x - 60} 470', 'none', INK, 3)
    body += rect(x - 95, 470, 70, 80, 'none', INK, 3)
body += f'''
{t(170, 280, '天轴 → 皮带 → 机台', 20, COPPER, 500)}
{rect(650, 480, 150, 100, 'none', INK, 3)}
{t(725, 545, '织机', 18, INK, 500, 'middle')}
{rect(820, 500, 150, 80, 'none', INK, 3)}
{t(895, 550, '输送', 18, COPPER, 500, 'middle')}
{callout(1040, 300, 880, 330, '速度受传动比影响', COPPER)}
{callout(1040, 620, 950, 580, '本场景没有纺织机', RED)}
{rect(1040, 250, 420, 440, 'none', '#6c4b32', 1.5)}
{t(1065, 300, '机械设备运行', 22, INK, 500)}
{t(1065, 350, '皮带、齿轮或连杆驱动', 18, '#6c4b32')}
{t(1065, 405, '纺织、输送等机械。', 18, '#6c4b32')}
{t(1065, 475, '传送带是展陈辅助装置。', 19, RED, 500)}
{t(1065, 540, '不代表所有历史工厂。', 18, INK, 500)}
'''
out = frame('流程 06 / 机械设备运行', 'MACHINES IN MOTION · 简化动力链', body, 'PROCESS 06')
(OUT / 'process-machines.svg').write_text(out, encoding='utf-8')

# 19 Process factory
body = f'''
{rect(100, 230, 1400, 540, '#d8c49f', COPPER, 2)}
{rect(130, 280, 250, 150, 'none', INK, 3)}
{t(255, 365, '原料', 20, INK, 500, 'middle')}
{path('M380 355 L520 355', 'none', COPPER, 5)}
{rect(520, 280, 300, 220, 'none', INK, 3)}
{t(670, 330, '多道工序', 21, COPPER, 500, 'middle')}
'''
for i in range(3):
    body += rect(560 + i * 80, 380, 55, 55, 'none', COPPER, 2)
body += f'''
{t(670, 475, '工人 / 管理 / 机器', 17, '#6c4b32', 400, 'middle')}
{path('M820 390 L960 390', 'none', COPPER, 5)}
{rect(960, 280, 230, 220, 'none', INK, 3)}
{t(1075, 330, '仓储', 20, INK, 500, 'middle')}
{t(1075, 400, '成品', 20, COPPER, 500, 'middle')}
{path('M1190 390 L1320 390', 'none', COPPER, 5)}
{rect(1320, 300, 140, 170, 'none', INK, 3)}
{t(1390, 360, '市场', 20, INK, 500, 'middle')}
{t(1390, 405, '运输', 18, '#6c4b32', 400, 'middle')}
{t(170, 600, '动力只是生产系统的一部分。', 18, RED, 500)}
{t(170, 640, '劳动、资本、殖民贸易与市场同样塑造生产。', 18, '#6c4b32')}
'''
out = frame('流程 07 / 工厂生产', 'FACTORY PRODUCTION · 简化动力链的边界', body, 'PROCESS 07')
(OUT / 'process-factory.svg').write_text(out, encoding='utf-8')

print('written', len(list(OUT.glob('*.svg'))), 'svg files')
