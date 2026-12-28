#!/usr/bin/env python3
"""Remove o halo/contorno branco dos sprites de personagem e inimigo.

Causa: as folhas da artista vêm com fundo branco; o flood-fill antigo
(tools/process-art.py) só apagava branco quase puro (>235) e deixava a
franja antialiasada/JPEG clara grudada na silhueta — sobre o fundo escuro
do jogo vira contorno branco feio.

Correção, reprocessando das folhas originais:
1. Flood-fill a partir da borda por pixels claros (min(r,g,b) > 185) para
   achar o fundo sem comer partes claras internas do personagem.
2. Alpha suave pela distância ao branco dentro da região de fundo/borda.
3. Descontaminação de cor: desfaz a mistura com branco
   (c' = (c - (1-a)*255) / a), tirando o véu claro dos pixels de borda.
4. Erosão do alpha (MinFilter 3x3) para comer a franja restante.
5. Só então reduz (ow 192px, bt 256px) e salva WebP.

Uso: python3 tools/defringe-sprites.py <folha-overworld.jpg> <folha-inimigos.jpg>
Saída: art-processed/ow-*.webp, bt-*.webp + substitui chaves em js/sprites.js.
"""
import base64, io, os, re, sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), "..", "art-processed")
SPRITES_JS = os.path.join(os.path.dirname(__file__), "..", "js", "sprites.js")


def matte(img):
    """RGBA com fundo branco removido, sem halo."""
    rgb = np.asarray(img.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    mn = rgb.min(axis=2)
    # região de fundo: flood-fill da borda por pixels claros
    light = mn > 212
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if light[y, x] and not bg[y, x]:
                bg[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if light[y, x] and not bg[y, x]:
                bg[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
            if 0 <= ny < h and 0 <= nx < w and light[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True; q.append((ny, nx))
    # alpha: fora do fundo = 1; dentro, cai conforme o pixel clareia
    # (mn<=185 -> opaco mesmo na borda; mn>=248 -> transparente)
    a_bg = np.clip((250.0 - mn) / 38.0, 0.0, 1.0)
    alpha = np.where(bg, a_bg, 1.0)
    # descontaminação: remove a parcela de branco dos pixels translúcidos
    a3 = alpha[:, :, None]
    safe = np.maximum(a3, 0.05)
    rgb = np.clip((rgb - (1.0 - a3) * 255.0) / safe, 0, 255)
    rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    # erosão da franja: 2 passadas de MinFilter no alpha, em resolução cheia
    al = im.getchannel("A")
    for _ in range(1):
        al = al.filter(ImageFilter.MinFilter(3))
    im.putalpha(al)
    return im


def crop_alpha(img, pad=4):
    bbox = img.getchannel("A").getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0-pad), max(0, y0-pad),
                     min(img.width, x1+pad), min(img.height, y1+pad)))


def save(img, key, maxdim):
    im = img.copy()
    im.thumbnail((maxdim, maxdim), Image.LANCZOS)
    im = crop_alpha(im, pad=2)
    path = os.path.join(OUT, key.replace("_", "-", 1) + ".webp")
    im.save(path, "WEBP", quality=88, method=6)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=88, method=6)
    print(key, im.size, os.path.getsize(path), "bytes")
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def main():
    ow_path, en_path = sys.argv[1:3]
    os.makedirs(OUT, exist_ok=True)
    uris = {}
    # overworld 4x2
    ow = matte(Image.open(ow_path)); W, H = ow.size
    names = ["imp", "fox", "doll", "eye", "costurinha", "sombra", "vigilia", "mimico"]
    for i, name in enumerate(names):
        cx, cy = i % 4, i // 4
        cell = ow.crop((cx*W//4, cy*H//2, (cx+1)*W//4, (cy+1)*H//2))
        uris["ow_" + name] = save(crop_alpha(cell), "ow_" + name, 192)
    # inimigos batalha: 6 colunas por projeção vertical do alpha
    en = matte(Image.open(en_path)); W, H = en.size
    alpha = en.getchannel("A")
    cols = [alpha.crop((x, 0, x+1, H)).getbbox() is not None for x in range(W)]
    runs, s = [], None
    for x, c in enumerate(cols + [False]):
        if c and s is None:
            s = x
        if not c and s is not None:
            if x - s > 20:
                runs.append((s, x))
            s = None
    enames = ["costurinha_idle", "costurinha_action", "sombra_idle",
              "sombra_action", "vigilia_idle", "vigilia_action"]
    assert len(runs) == 6, runs
    for (x0, x1), name in zip(runs, enames):
        cell = en.crop((max(0, x0-4), 0, min(W, x1+4), H))
        uris["bt_" + name] = save(crop_alpha(cell), "bt_" + name, 256)
    src = open(SPRITES_JS).read()
    for key, uri in uris.items():
        line = f'  {key}: "{uri}",'
        assert re.search(rf"^  {key}: ", src, re.M), key
        src = re.sub(rf'^  {key}: "[^"]*",', line, src, count=1, flags=re.M)
    open(SPRITES_JS, "w").write(src)
    print("sprites.js atualizado:", len(uris), "sprites sem halo")


if __name__ == "__main__":
    main()
