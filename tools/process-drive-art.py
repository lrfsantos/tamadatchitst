#!/usr/bin/env python3
"""Processa artes do Drive (poses PNG transparentes + folhas de angulos
JPG/PNG com fundo branco/preto) em WebP pequenos embutidos em
js/sprites-drive.js (data URI, pois binarios nao sobem pelo push) e
copias em art-processed/.

Uso: process-drive-art.py <pasta_originals> <pasta_refeitas>
Folhas de angulos: 6 vistas na ordem frente, 3/4 frente, perfil dir.,
perfil esq., 3/4 costas, costas (convencao dos rotulos originais).
"""
import sys, os, io, base64, json
from collections import deque
from PIL import Image

ORIG, REFEITAS = sys.argv[1], sys.argv[2]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "art-processed")
os.makedirs(OUT, exist_ok=True)

VIEWS = ["frente", "frente34", "dir", "esq", "costas34", "costas"]
POSES = ["feliz", "dor", "ataque", "especial"]
# personagem -> (prefixo poses em originals ou None, folha de angulos)
CHARS = {
    "bau": ("bau", os.path.join(REFEITAS, "bau_assombrado_angulos_25d.jpg")),
    "boneca_pano": ("boneca_pano", os.path.join(ORIG, "boneca_pano_angulos_25d.png")),
    "boneca_capuz": (None, os.path.join(REFEITAS, "boneca_capuz_angulos_25d_v2.jpg")),
    "cachorro_fogo": (None, os.path.join(REFEITAS, "cachorro_fogo_angulos_25d_v2.jpg")),
    "capuz_chifres": (None, os.path.join(REFEITAS, "capuz_chifres_angulos_25d.jpg")),
    "demonio_sombra": ("demonio_sombra", os.path.join(REFEITAS, "demonio_sombra_angulos_25d_v2.jpg")),
    "lanterna": ("lanterna_flutuante", os.path.join(REFEITAS, "lanterna_flutuante_angulos_25d.jpg")),
    "olho": (None, os.path.join(REFEITAS, "olho_flutuante_angulos_25d_v2.jpg")),
}


def remove_bg(img):
    """Flood-fill do fundo (branco ou preto) a partir das bordas."""
    img = img.convert("RGBA")
    w, h = img.size
    px = img.load()
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    dark = sum(sum(c[:3]) for c in corners) / 12 < 60

    def is_bg(x, y):
        r, g, b, a = px[x, y]
        if a < 10:
            return True
        return max(r, g, b) < 22 if dark else min(r, g, b) > 232

    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(x, y) and not seen[y * w + x]:
                seen[y * w + x] = 1; q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(x, y) and not seen[y * w + x]:
                seen[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and is_bg(nx, ny):
                seen[ny * w + nx] = 1; q.append((nx, ny))
    # franja: pixels quase-fundo encostados na transparencia viram semitransparentes
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if not a:
                continue
            near = (max(r, g, b) < 45) if dark else (min(r, g, b) > 205)
            if near and any(0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3] == 0
                            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = (r, g, b, 110)
    return img


def crop_alpha(img, pad=4):
    bbox = img.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad),
                     min(img.width, x1 + pad), min(img.height, y1 + pad)))


def split_sheet(img, n=6):
    """Separa as vistas por projecao vertical do alfa (vales vazios)."""
    a = img.getchannel("A")
    w, h = img.size
    cols = [a.crop((x, 0, x + 1, h)).point(lambda v: 255 if v > 12 else 0).getbbox() is not None
            for x in range(w)]
    runs, s = [], None
    for x, c in enumerate(cols + [False]):
        if c and s is None:
            s = x
        if not c and s is not None:
            if x - s > 12:
                runs.append((s, x))
            s = None
    # funde fragmentos (efeitos soltos) ate sobrar n grupos
    while len(runs) > n:
        gaps = [(runs[i + 1][0] - runs[i][1], i) for i in range(len(runs) - 1)]
        _, i = min(gaps)
        runs[i:i + 2] = [(runs[i][0], runs[i + 1][1])]
    assert len(runs) == n, f"esperava {n} vistas, achei {len(runs)}: {runs}"
    return [crop_alpha(img.crop((max(0, x0 - 3), 0, min(w, x1 + 3), h))) for x0, x1 in runs]


sprites = {}
manifest = {}


def emit(key, img, maxdim):
    im = crop_alpha(img)
    im.thumbnail((maxdim, maxdim), Image.LANCZOS)
    path = os.path.join(OUT, key.replace("_", "-") + ".webp")
    im.save(path, "WEBP", quality=82, method=6)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=82, method=6)
    sprites[key] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()
    manifest[key] = {"size": im.size, "bytes": os.path.getsize(path)}
    print(key, im.size, os.path.getsize(path))


for char, (pose_prefix, sheet_path) in CHARS.items():
    if pose_prefix:
        for pose in POSES:
            p = os.path.join(ORIG, f"{pose_prefix}_{pose}.png")
            emit(f"pose_{char}_{pose}", Image.open(p).convert("RGBA"), 288)
    sheet = Image.open(sheet_path)
    if char == "boneca_pano":
        sheet = sheet.crop((0, 0, sheet.width, 580))  # corta rotulos embutidos
    sheet = remove_bg(sheet)
    for view, cell in zip(VIEWS, split_sheet(sheet)):
        emit(f"ang_{char}_{view}", cell, 224)

with open(os.path.join(ROOT, "js", "sprites-drive.js"), "w") as f:
    f.write("// Artes do Drive 2026-12-29 (poses + angulos 2.5D), WebP data URI.\n")
    f.write("// Gerado por tools/process-drive-art.py — nao editar a mao.\n")
    f.write("export const DRIVE_SPRITES = {\n")
    for k in sorted(sprites):
        f.write(f'  {k}: "{sprites[k]}",\n')
    f.write("};\n")
print("total sprites", len(sprites), "uri chars", sum(len(v) for v in sprites.values()))
with open(os.path.join(OUT, "drive-manifest.json"), "w") as f:
    json.dump(manifest, f, indent=1)
