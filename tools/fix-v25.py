#!/usr/bin/env python3
"""Correções v25 pedidas pelo dono no Motorola.

1. Bolsões de fundo branco que o flood-fill da borda não alcançou porque
   ficaram cercados pelo desenho: filete entre as pernas do Cinzarel
   (ow-fox), oval atrás do braço da costurinha de batalha, branco atrás
   do braço da sombra de batalha e centro branco das argolas das
   lanternas. Remoção direcionada por região + brancura neutra, para
   não comer partes claras legítimas (corpo da costurinha, cabelo da
   boneca, olho, dentes do mímico, focinho/peito da raposa).
   Os painéis laterais da vigília idle eram fundo branco visto pelo
   vidro: viram vidro ciano translúcido.
2. Ícone de fome: osso grande e simples, legível em 24px (a tigela
   detalhada da artista não lia pequeno).
3. Ícone de vínculo: coração simples (as mãos continuavam feias).

Saída: art-processed/*.webp atualizados + chaves em js/sprites.js.
"""
import base64, io, os, re
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "art-processed")
SPRITES_JS = os.path.join(ROOT, "js", "sprites.js")

INK = (36, 26, 69, 255)
CREAM = (255, 243, 214, 255)
GOLD = (245, 196, 81, 255)
PINK = (255, 122, 156, 255)
ROSE = (232, 74, 110, 255)


def clear_pocket(path, box, min_white=225, max_sat=28):
    """Apaga branco neutro dentro da caixa (x0,y0,x1,y1), com feather."""
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1]
    rgb, alpha = sub[:, :, :3], sub[:, :, 3]
    mn, mx = rgb.min(axis=2), rgb.max(axis=2)
    # força de remoção: 1 = branco neutro puro, 0 = cor do desenho
    white = np.clip((mn - min_white) / 25.0, 0, 1)
    neutral = np.clip((max_sat - (mx - mn)) / 14.0, 0, 1)
    kill = white * neutral
    sub[:, :, 3] = alpha * (1.0 - kill)
    a[y0:y1, x0:x1] = sub
    Image.fromarray(a.astype(np.uint8), "RGBA").save(path, "WEBP", quality=90, method=6)
    print(os.path.basename(path), "bolsão limpo", box)


def tint_glass(path, boxes):
    """Painéis de vidro com fundo branco -> ciano translúcido."""
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    for x0, y0, x1, y1 in boxes:
        sub = a[y0:y1, x0:x1]
        rgb = sub[:, :, :3]
        mn = rgb.min(axis=2)
        glass = np.clip((mn - 205) / 40.0, 0, 1)[:, :, None]
        cyan = np.array([95, 205, 225], np.float32)
        sub[:, :, :3] = rgb * (1 - glass * 0.75) + cyan * (glass * 0.75)
        sub[:, :, 3] = sub[:, :, 3] * (1 - glass[:, :, 0] * 0.35)
        a[y0:y1, x0:x1] = sub
    Image.fromarray(a.astype(np.uint8), "RGBA").save(path, "WEBP", quality=90, method=6)
    print(os.path.basename(path), "vidro tingido")


def icon_hunger():
    """Osso grande diagonal: silhueta única, lê em 24px."""
    S = 128
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # haste
    d.line([(38, 90), (90, 38)], fill=CREAM, width=34)
    d.line([(38, 90), (90, 38)], fill=INK, width=40)
    d.line([(38, 90), (90, 38)], fill=CREAM, width=28)
    # pontas (dois lóbulos em cada extremidade)
    for cx, cy in ((30, 82), (46, 98), (82, 30), (98, 46)):
        d.ellipse([cx - 17, cy - 17, cx + 17, cy + 17], fill=CREAM, outline=INK, width=6)
    # cobre o contorno interno entre lóbulos e haste
    d.line([(38, 90), (90, 38)], fill=CREAM, width=24)
    # brilho
    d.line([(48, 74), (74, 48)], fill=(255, 255, 255, 255), width=7)
    return im


def icon_bond():
    """Coração simples e grande."""
    S = 128
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, r = 64, 60, 46
    d.ellipse([cx - r, cy - r * 0.72, cx, cy + r * 0.3], fill=PINK, outline=INK, width=7)
    d.ellipse([cx, cy - r * 0.72, cx + r, cy + r * 0.3], fill=PINK, outline=INK, width=7)
    d.polygon([(cx - r * 0.94, cy - r * 0.02), (cx + r * 0.94, cy - r * 0.02),
               (cx, cy + r * 1.08)], fill=PINK)
    d.line([(cx - r * 0.94, cy - r * 0.02), (cx, cy + r * 1.08)], fill=INK, width=7)
    d.line([(cx + r * 0.94, cy - r * 0.02), (cx, cy + r * 1.08)], fill=INK, width=7)
    d.rectangle([cx - r * 0.55, cy - r * 0.38, cx + r * 0.55, cy + r * 0.08], fill=PINK)
    d.ellipse([40, 38, 52, 50], fill=(255, 255, 255, 210))
    return im


def save_icon(key, im):
    path = os.path.join(OUT, key.replace("_", "-") + ".webp")
    im.save(path, "WEBP", quality=90, method=6)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=90, method=6)
    print(key, os.path.getsize(path), "bytes")
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def uri_of(path):
    buf = io.BytesIO()
    Image.open(path).convert("RGBA").save(buf, "WEBP", quality=90, method=6)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def main():
    # bolsões brancos internos (conferidos sprite a sprite sobre fundo escuro)
    clear_pocket(os.path.join(OUT, "ow-fox.webp"), (91, 148, 98, 166), min_white=120, max_sat=45)
    clear_pocket(os.path.join(OUT, "bt-costurinha_action.webp"), (168, 100, 248, 170))
    clear_pocket(os.path.join(OUT, "bt-sombra_action.webp"), (164, 90, 212, 142))
    clear_pocket(os.path.join(OUT, "bt-vigilia_idle.webp"), (44, 18, 80, 52))
    clear_pocket(os.path.join(OUT, "bt-vigilia_action.webp"), (66, 18, 104, 54))
    clear_pocket(os.path.join(OUT, "ow-vigilia.webp"), (52, 4, 82, 30))
    tint_glass(os.path.join(OUT, "bt-vigilia_idle.webp"),
               [(20, 112, 36, 188), (86, 112, 104, 188)])

    uris = {
        "ow_fox": uri_of(os.path.join(OUT, "ow-fox.webp")),
        "bt_costurinha_action": uri_of(os.path.join(OUT, "bt-costurinha_action.webp")),
        "bt_sombra_action": uri_of(os.path.join(OUT, "bt-sombra_action.webp")),
        "bt_vigilia_idle": uri_of(os.path.join(OUT, "bt-vigilia_idle.webp")),
        "bt_vigilia_action": uri_of(os.path.join(OUT, "bt-vigilia_action.webp")),
        "ow_vigilia": uri_of(os.path.join(OUT, "ow-vigilia.webp")),
        "icon_hunger": save_icon("icon_hunger", icon_hunger()),
        "icon_bond": save_icon("icon_bond", icon_bond()),
    }
    src = open(SPRITES_JS).read()
    for key, uri in uris.items():
        assert re.search(rf"^  {key}: ", src, re.M), key
        src = re.sub(rf'^  {key}: "[^"]*",', f'  {key}: "{uri}",', src, count=1, flags=re.M)
    open(SPRITES_JS, "w").write(src)
    print("sprites.js atualizado:", len(uris), "chaves")


if __name__ == "__main__":
    main()
