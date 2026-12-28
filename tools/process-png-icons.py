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
    "1798475960527.png": ["icon_play"],                    # bola brincar
    "1798475984248.png": ["icon_potion"],                  # poção roxa (batalha)
    "1798478765811.png": ["icon_item_pocao"],              # poção vermelha vida
    "1798478773460.png": ["icon_item_elixir"],             # poção dourada energia
    "1798478753368.png": ["icon_item_bolo"],               # bolo
    "1798475954148.png": ["icon_feed", "icon_food"],       # carne
    "1798478759841.png": ["icon_item_fruta"],              # maçã
    "1798478752346.png": ["icon_item_amuleto"],            # gema/amuleto
    "1798478749558.png": ["icon_item_novelo"],             # novelo
    "1798475997787.png": ["icon_energy"],                  # raio energia
    "1798475971241.png": ["icon_bubbles"],                 # sabão/limpeza
    "1798475963184.png": ["icon_train"],                   # halter treinar
    "1798475966706.png": ["icon_hunger"],                  # tigela fome
    "1798475968108.png": ["icon_bath"],                    # bolhas banho
    "1798475949586.png": ["icon_menu"],                    # menu três placas
    "1798478720710.png": ["icon_heart"],      # coração HP/vínculo
    "1798475995156.png": ["icon_bag"],                     # saco de moedas
    "1798475988226.png": ["icon_coin"],                    # moeda
    "1798475973425.png": ["icon_bond"],                    # vínculo mãos
    "1798475941223.png": ["icon_dungeon"],                 # masmorra portão/chave
    "1798475979785.png": ["icon_settings"],                # engrenagens
    "1798475977470.png": ["icon_story"],                   # livro história
    "1798475981547.png": ["icon_bell"],                    # sino acordar
    "1798475973194.png": ["icon_clean"],                   # vassoura limpar
    "1798475981910.png": ["icon_tools"],                   # ferramentas
    "1798475980318.png": ["icon_rest"],                    # travesseiro descansar
    "1798475974741.png": ["icon_backpack"],                # mochila
    "1798475972065.png": ["icon_status"],                  # status ficha
    "1798475969378.png": ["icon_happy"],                   # felicidade rosto
    "1798475962341.png": ["icon_trophy"],                  # troféu
    "1798475964831.png": ["icon_key"],                     # chave
    "1798475936794.png": ["icon_home"],                    # casinha lar
    "1798475946555.png": ["icon_shop"],                    # carrinho loja
}
DPAD = "1798475995611.png"  # cruz de setas, recortada em 4 braços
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
    # dpad: recorta os 4 braços da cruz
    dp = Image.open(os.path.join(SRC, DPAD)).convert("RGBA")
    w, h = dp.size
    arms = {"dpad_up": (w//3, 0, 2*w//3, h//2), "dpad_down": (w//3, h//2, 2*w//3, h),
            "dpad_left": (0, h//3, w//2, 2*h//3), "dpad_right": (w//2, h//3, w, 2*h//3)}
    for key, box in arms.items():
        arm = dp.crop(box)
        mask = arm.getchannel("A").point(lambda v: 255 if v > 10 else 0)
        bb = mask.getbbox()
        if bb: arm = arm.crop(bb)
        uri, size, nbytes = uri_and_save(arm, key.replace("_", "-"), 128)
        new, count = re.subn(r'(?m)^(\s+' + key + r': )"data:[^"]*"',
                             lambda m: m.group(1) + '"' + uri + '"', src)
        assert count == 1, (key, count)
        src = new
        print(key, "<-", DPAD, size, nbytes, "bytes")
    # tiles JPG 256px opacos
    for fname, key in TILES.items():
        im = Image.open(os.path.join(SRC, fname)).convert("RGB")
        uri, size, nbytes = uri_and_save(im, key.replace("_", "-"), 256, q=82)
        new, count = re.subn(r'(?m)^(\s+' + key + r': )"data:[^"]*"',
                             lambda m: m.group(1) + '"' + uri + '"', src)
        assert count == 1, (key, count)
        src = new
        print(key, "<-", fname, size, nbytes, "bytes")
    # folha de monstros overworld 4x2, sem halo (matte do defringe)
    import importlib.util
    spec = importlib.util.spec_from_file_location(
        "defringe", os.path.join(ROOT, "tools", "defringe-sprites.py"))
    defringe = importlib.util.module_from_spec(spec); spec.loader.exec_module(defringe)
    ow = defringe.matte(Image.open(os.path.join(SRC, OW_SHEET)))
    W, H = ow.size
    for i, name in enumerate(["imp", "fox", "doll", "eye",
                              "costurinha", "sombra", "vigilia", "mimico"]):
        cx, cy = i % 4, i // 4
        cell = ow.crop((cx*W//4, cy*H//2, (cx+1)*W//4, (cy+1)*H//2))
        key = "ow_" + name
        uri = defringe.save(defringe.crop_alpha(cell), key, 192)
        new, count = re.subn(r'(?m)^(\s+' + key + r': )"data:[^"]*"',
                             lambda m: m.group(1) + '"' + uri + '"', src)
        assert count == 1, (key, count)
        src = new
        print(key, "<-", OW_SHEET)
    bg = Image.open(os.path.join(SRC, HOME_BG)).convert("RGB")
    uri, size, nbytes = uri_and_save(bg, "home-bg", 640, q=80)
    new, count = re.subn(r'(?m)^(\s+home_bg: )"data:[^"]*"',
                         lambda m: m.group(1) + '"' + uri + '"', src)
    assert count == 1, ("home_bg", count)
    print("home_bg <-", HOME_BG, size, nbytes, "bytes")
    open(sprites_path, "w").write(new)
    print("sprites.js atualizado:", len(new), "chars")


TILES = {
    "1798423668473.jpg": "tile_floor_light",   # chão lajotas
    "1798423665507.jpg": "tile_floor_dark",    # chão claro (variação)
    "1798423661253.jpg": "tile_wall_stone",    # pedra escura
    "1798423662633.jpg": "tile_wall_brick",    # parede tijolo
    "1798423658233.jpg": "tile_wall_corner",   # parede canto
    "1798423656088.jpg": "tile_door",          # porta arco
    "1798423654367.jpg": "tile_stairs_down",   # escada descendo
    "1798423652737.jpg": "tile_stairs_up",     # escada subindo
    "1798423649889.jpg": "tile_portal",        # portal runas
}
OW_SHEET = "1798417035127.jpg"  # folha monstros 4x2

if __name__ == "__main__":
    main()

