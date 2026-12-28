#!/usr/bin/env python3
"""Ícones simples e legíveis pequenos (v21).

A arte detalhada da artista não lê em 24-32px (vínculo, masmorra, menu,
fome, banho, raio, treinar — reprovados pelo dono no Motorola). Estes são
desenhados por código: silhueta grande, contorno grosso, poucas cores,
mesma paleta roxa/dourada do jogo. Também gera ícone próprio para cada
item da loja/mochila (bolo não pode ser frango assado) e da vitrine premium.

Saída: art-processed/icon-*.webp + injeta/substitui chaves em js/sprites.js.
"""
import base64, io, os, re
from PIL import Image, ImageDraw

S = 128
OUT = os.path.join(os.path.dirname(__file__), "..", "art-processed")
SPRITES_JS = os.path.join(os.path.dirname(__file__), "..", "js", "sprites.js")

INK = (36, 26, 69, 255)       # contorno roxo escuro
PURPLE = (74, 61, 143, 255)
DEEP = (43, 35, 80, 255)
GOLD = (245, 196, 81, 255)
CREAM = (255, 243, 214, 255)
PINK = (255, 122, 156, 255)
ROSE = (232, 74, 110, 255)
CYAN = (63, 208, 201, 255)
SKY = (150, 225, 240, 255)
GREEN = (95, 214, 138, 255)
BROWN = (146, 96, 58, 255)

def canvas():
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)

def heart(d, cx, cy, r, fill):
    d.ellipse([cx - r, cy - r * 0.72, cx, cy + r * 0.28], fill=fill, outline=INK, width=7)
    d.ellipse([cx, cy - r * 0.72, cx + r, cy + r * 0.28], fill=fill, outline=INK, width=7)
    d.polygon([(cx - r * 0.92, cy - r * 0.05), (cx + r * 0.92, cy - r * 0.05),
               (cx, cy + r * 1.05)], fill=fill)
    d.line([(cx - r * 0.92, cy - r * 0.05), (cx, cy + r * 1.05)], fill=INK, width=7)
    d.line([(cx + r * 0.92, cy - r * 0.05), (cx, cy + r * 1.05)], fill=INK, width=7)
    # apaga o contorno interno entre os lóbulos
    d.rectangle([cx - r * 0.55, cy - r * 0.35, cx + r * 0.55, cy + r * 0.05], fill=fill)

def icon_bond():
    im, d = canvas()
    heart(d, 64, 62, 44, PINK)
    d.ellipse([38, 36, 54, 52], fill=(255, 255, 255, 220))
    return im

def icon_dungeon():
    im, d = canvas()
    # arco de pedra
    d.pieslice([18, 8, 110, 100], 180, 360, fill=PURPLE, outline=INK, width=7)
    d.rectangle([18, 54, 110, 118], fill=PURPLE)
    d.line([(18, 54), (18, 118)], fill=INK, width=7)
    d.line([(110, 54), (110, 118)], fill=INK, width=7)
    d.line([(14, 118), (114, 118)], fill=INK, width=7)
    # porta escura
    d.pieslice([38, 30, 90, 82], 180, 360, fill=DEEP, outline=INK, width=6)
    d.rectangle([38, 56, 90, 118], fill=DEEP)
    d.line([(38, 56), (38, 118)], fill=INK, width=6)
    d.line([(90, 56), (90, 118)], fill=INK, width=6)
    # grades + fechadura dourada
    for x in (52, 64, 76):
        d.line([(x, 44), (x, 118)], fill=GOLD, width=5)
    d.ellipse([56, 80, 72, 96], fill=GOLD, outline=INK, width=4)
    return im

def icon_menu():
    im, d = canvas()
    for i, y in enumerate((30, 58, 86)):
        d.rounded_rectangle([20, y, 108, y + 16], radius=8, fill=GOLD, outline=INK, width=6)
    return im

def icon_hunger():
    im, d = canvas()
    # vapor
    for x in (46, 68):
        d.arc([x - 10, 8, x + 10, 40], 300, 160, fill=SKY, width=7)
    # tigela
    d.pieslice([14, 28, 114, 148], 0, 180, fill=PURPLE, outline=INK, width=7)
    d.rounded_rectangle([12, 44, 116, 62], radius=9, fill=GOLD, outline=INK, width=6)
    d.polygon([(64, 84), (77, 99), (64, 114), (51, 99)], fill=GOLD, outline=INK)
    return im

def bubble(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SKY, outline=INK, width=6)
    d.ellipse([cx - r * 0.55, cy - r * 0.6, cx - r * 0.1, cy - r * 0.15],
              fill=(255, 255, 255, 235))

def icon_bath():
    im, d = canvas()
    bubble(d, 44, 78, 30)
    bubble(d, 86, 88, 24)
    bubble(d, 78, 40, 20)
    bubble(d, 34, 34, 13)
    return im

def icon_bubbles():
    # limpeza (necessidade): brilhos, para não repetir as bolhas do banho
    im, d = canvas()
    for cx, cy, r in ((64, 58, 34), (30, 96, 16), (100, 94, 18)):
        d.polygon([(cx, cy - r), (cx + r * 0.28, cy - r * 0.28), (cx + r, cy),
                   (cx + r * 0.28, cy + r * 0.28), (cx, cy + r),
                   (cx - r * 0.28, cy + r * 0.28), (cx - r, cy),
                   (cx - r * 0.28, cy - r * 0.28)], fill=CYAN, outline=INK)
    return im

def bolt(d, cx=64, cy=64, s=1.0, fill=GOLD):
    pts = [(cx + 14 * s, cy - 52 * s), (cx - 26 * s, cy + 12 * s),
           (cx - 2 * s, cy + 12 * s), (cx - 14 * s, cy + 52 * s),
           (cx + 28 * s, cy - 14 * s), (cx + 2 * s, cy - 14 * s)]
    d.polygon(pts, fill=fill, outline=INK)
    d.line(pts + [pts[0]], fill=INK, width=max(3, int(7 * s)), joint="curve")

def icon_energy():
    im, d = canvas()
    bolt(d)
    return im

def icon_train():
    im, d = canvas()
    d.rounded_rectangle([30, 56, 98, 72], radius=8, fill=BROWN, outline=INK, width=6)
    for x0, x1 in ((8, 30), (98, 120)):
        d.rounded_rectangle([x0, 30, x1, 98], radius=8, fill=PURPLE, outline=INK, width=6)
    for x0, x1 in ((30, 42), (86, 98)):
        d.rounded_rectangle([x0, 42, x1, 86], radius=6, fill=GOLD, outline=INK, width=5)
    return im

# ---------- itens da loja/mochila: um ícone que combina com cada um ----------

def icon_item_fruta():
    im, d = canvas()
    d.ellipse([24, 40, 104, 116], fill=ROSE, outline=INK, width=7)
    d.line([(64, 44), (64, 24)], fill=BROWN, width=8)
    d.ellipse([64, 10, 98, 34], fill=GREEN, outline=INK, width=5)
    d.ellipse([40, 56, 56, 78], fill=(255, 255, 255, 200))
    return im

def icon_item_bolo():
    im, d = canvas()
    # vela com estrela
    d.rectangle([58, 30, 70, 52], fill=CREAM, outline=INK, width=4)
    d.polygon([(64, 6), (69, 18), (82, 18), (71, 26), (75, 38), (64, 30),
               (53, 38), (57, 26), (46, 18), (59, 18)], fill=GOLD, outline=INK)
    # camadas
    d.rounded_rectangle([34, 50, 94, 76], radius=6, fill=PINK, outline=INK, width=6)
    d.rounded_rectangle([22, 74, 106, 104], radius=6, fill=CREAM, outline=INK, width=6)
    for x in (40, 64, 88):
        d.ellipse([x - 6, 82, x + 6, 94], fill=ROSE)
    d.rounded_rectangle([14, 104, 114, 116], radius=6, fill=GOLD, outline=INK, width=5)
    return im

def flask(d, liquid):
    d.rectangle([52, 12, 76, 30], fill=BROWN, outline=INK, width=5)
    d.polygon([(54, 30), (74, 30), (74, 48), (98, 92), (98, 108), (30, 108),
               (30, 92), (54, 48)], fill=(210, 240, 250, 255), outline=INK)
    d.polygon([(40, 84), (88, 84), (96, 100), (96, 106), (32, 106), (32, 100)],
              fill=liquid)
    d.line([(54, 30), (54, 48), (30, 92), (30, 108), (98, 108), (98, 92),
            (74, 48), (74, 30)], fill=INK, width=6, joint="curve")
    d.ellipse([48, 90, 58, 100], fill=(255, 255, 255, 220))

def icon_item_pocao():
    im, d = canvas()
    flask(d, CYAN)
    return im

def icon_item_elixir():
    im, d = canvas()
    flask(d, GOLD)
    bolt(d, 64, 66, 0.34, fill=CREAM)
    return im

def icon_item_novelo():
    im, d = canvas()
    d.ellipse([22, 26, 106, 110], fill=PINK, outline=INK, width=7)
    for box, a0, a1 in (([30, 34, 98, 102], 200, 340), ([26, 44, 102, 112], 190, 330),
                        ([38, 26, 90, 110], 90, 260), ([22, 52, 106, 96], 0, 180)):
        d.arc(box, a0, a1, fill=ROSE, width=6)
    d.arc([84, 88, 122, 126], 270, 60, fill=ROSE, width=6)
    return im

def icon_item_amuleto():
    im, d = canvas()
    d.arc([24, -30, 104, 70], 20, 160, fill=GOLD, width=7)
    d.polygon([(64, 44), (92, 72), (64, 114), (36, 72)], fill=PURPLE, outline=INK)
    d.line([(64, 44), (92, 72), (64, 114), (36, 72), (64, 44)], fill=INK, width=6, joint="curve")
    d.ellipse([52, 64, 76, 88], fill=CYAN, outline=INK, width=5)
    d.ellipse([58, 70, 70, 82], fill=INK)
    return im

# ---------- vitrine premium ----------

def icon_premium_hat():
    im, d = canvas()
    d.polygon([(64, 8), (92, 84), (36, 84)], fill=DEEP, outline=INK)
    d.line([(64, 8), (92, 84), (36, 84), (64, 8)], fill=INK, width=6, joint="curve")
    d.rectangle([42, 68, 86, 84], fill=GOLD)
    d.ellipse([10, 82, 118, 104], fill=PURPLE, outline=INK, width=6)
    d.polygon([(64, 34), (68, 44), (78, 44), (70, 50), (73, 60), (64, 54),
               (55, 60), (58, 50), (50, 44), (60, 44)], fill=GOLD)
    return im

def icon_premium_home():
    im, d = canvas()
    d.polygon([(64, 14), (110, 58), (18, 58)], fill=CYAN, outline=INK)
    d.line([(64, 14), (110, 58), (18, 58), (64, 14)], fill=INK, width=6, joint="curve")
    d.rectangle([32, 58, 96, 112], fill=SKY, outline=INK, width=6)
    d.rounded_rectangle([54, 78, 74, 112], radius=8, fill=DEEP, outline=INK, width=5)
    d.ellipse([58, 36, 70, 48], fill=GOLD)
    return im

def icon_premium_ticket():
    im, d = canvas()
    d.rounded_rectangle([12, 38, 116, 92], radius=10, fill=GOLD, outline=INK, width=6)
    for x in (12, 116):
        d.ellipse([x - 11, 54, x + 11, 76], fill=(0, 0, 0, 0))
    d.line([(84, 42), (84, 88)], fill=INK, width=5)
    d.polygon([(44, 48), (49, 60), (62, 60), (52, 68), (56, 80), (44, 72),
               (32, 80), (36, 68), (26, 60), (39, 60)], fill=PURPLE)
    return im

ICONS = {
    "icon_bond": icon_bond, "icon_dungeon": icon_dungeon, "icon_menu": icon_menu,
    "icon_hunger": icon_hunger, "icon_bath": icon_bath, "icon_bubbles": icon_bubbles,
    "icon_energy": icon_energy, "icon_train": icon_train,
    "icon_item_fruta": icon_item_fruta, "icon_item_bolo": icon_item_bolo,
    "icon_item_pocao": icon_item_pocao, "icon_item_elixir": icon_item_elixir,
    "icon_item_novelo": icon_item_novelo, "icon_item_amuleto": icon_item_amuleto,
    "icon_premium_hat": icon_premium_hat, "icon_premium_home": icon_premium_home,
    "icon_premium_ticket": icon_premium_ticket,
}

def main():
    os.makedirs(OUT, exist_ok=True)
    uris = {}
    for key, fn in ICONS.items():
        im = fn()
        path = os.path.join(OUT, key.replace("_", "-") + ".webp")
        im.save(path, "WEBP", quality=90, method=6)
        buf = io.BytesIO(); im.save(buf, "WEBP", quality=90, method=6)
        uris[key] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
        print(key, os.path.getsize(path), "bytes")
    src = open(SPRITES_JS).read()
    for key, uri in uris.items():
        line = f'  {key}: "{uri}",'
        if re.search(rf"^  {key}: ", src, re.M):
            src = re.sub(rf'^  {key}: "[^"]*",', line, src, count=1, flags=re.M)
        else:
            src = src.replace("\n};", "\n" + line + "\n};", 1)
    open(SPRITES_JS, "w").write(src)
    print("sprites.js atualizado:", len(uris), "ícones")

if __name__ == "__main__":
    main()
