#!/usr/bin/env python3
"""Integra lote PNG da artista (fundo transparente) nos ícones do jogo.

Recorta pelo alfa, reduz para 128px, salva WebP em art-processed/ e
substitui o data URI correspondente em js/sprites.js.
Uso: python3 tools/process-png-icons.py [pasta-dos-png]
"""
import base64, io, os, re, sys
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser(
    "~/workspace/user/media_library/image")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# arquivo da artista -> chaves em js/sprites.js
MAP = {
    "1798478780853.png": ["icon_play"],                    # bola brincar
    "1798478776938.png": ["icon_potion"],                  # poção roxa (batalha)
    "1798478765811.png": ["icon_item_pocao"],              # poção vermelha vida
    "1798478773460.png": ["icon_item_elixir"],             # poção dourada energia
    "1798478753368.png": ["icon_item_bolo"],               # bolo
    "1798478763085.png": ["icon_feed", "icon_food"],       # carne
    "1798478759841.png": ["icon_item_fruta"],              # maçã
    "1798478752346.png": ["icon_item_amuleto"],            # gema/amuleto
    "1798478749558.png": ["icon_item_novelo"],             # novelo
    "1798475997787.png": ["icon_energy"],                  # raio energia
    "1798478746763.png": ["icon_bubbles"],                 # sabão/limpeza
    "1798478751348.png": ["icon_train"],                   # halter treinar
    "1798478744410.png": ["icon_hunger"],                  # tigela fome
    "1798478741376.png": ["icon_bath"],                    # bolhas banho
    "1798478728845.png": ["icon_menu"],                    # menu três placas
    "1798475995522.png": ["icon_heart", "icon_bond"],      # coração HP/vínculo
    "1798475995156.png": ["icon_bag"],                     # saco de moedas
    "1798475988226.png": ["icon_coin"],                    # moeda
}
HOME_BG = "1798475996522.jpg"  # fundo do lar, cidade estrelada


def uri_and_save(img, name, maxdim, q=85):
    im = img.copy()
    im.thumbnail((maxdim, maxdim), Image.LANCZOS)
    path = os.path.join(ROOT, "art-processed", name + ".webp")
    im.save(path, "WEBP", quality=q, method=6)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=q, method=6)
    return ("data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode(),
            im.size, os.path.getsize(path))


def process_icon(fname):
    im = Image.open(os.path.join(SRC, fname)).convert("RGBA")
    mask = im.getchannel("A").point(lambda v: 255 if v > 10 else 0)
    bbox = mask.getbbox()
    if bbox:
        pad = max(4, int(0.02 * max(bbox[2] - bbox[0], bbox[3] - bbox[1])))
        bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad),
                min(im.width, bbox[2] + pad), min(im.height, bbox[3] + pad))
        im = im.crop(bbox)
    return im


def main():
    sprites_path = os.path.join(ROOT, "js", "sprites.js")
    src = open(sprites_path).read()
    for fname, keys in MAP.items():
        img = process_icon(fname)
        for key in keys:
            uri, size, nbytes = uri_and_save(img, key.replace("_", "-"), 128)
            new, count = re.subn(r'(?m)^(\s+' + key + r': )"data:[^"]*"',
                                 lambda m: m.group(1) + '"' + uri + '"', src)
            assert count == 1, (key, count)
            src = new
            print(key, "<-", fname, size, nbytes, "bytes")
    bg = Image.open(os.path.join(SRC, HOME_BG)).convert("RGB")
    uri, size, nbytes = uri_and_save(bg, "home-bg", 640, q=80)
    new, count = re.subn(r'(?m)^(\s+home_bg: )"data:[^"]*"',
                         lambda m: m.group(1) + '"' + uri + '"', src)
    assert count == 1, ("home_bg", count)
    print("home_bg <-", HOME_BG, size, nbytes, "bytes")
    open(sprites_path, "w").write(new)
    print("sprites.js atualizado:", len(new), "chars")


if __name__ == "__main__":
    main()
