#!/usr/bin/env python3
"""Recorta folhas pixel de fundo preto aprovadas em 2026-12-30.
Componentes grandes = sprites; rótulos/títulos são componentes baixos e
ficam fora da máscara. Saída: WebP transparente em data URI nos módulos JS.
"""
from PIL import Image
import numpy as np, pathlib, io, base64, json, statistics
from scipy import ndimage

HOME = pathlib.Path.home()
IMG = HOME / 'workspace/user/media_library/image'
OUT = HOME / 'workspace/umbra-vigia-v42/js'
EVID = HOME / 'workspace/umbra-vigia-v42-evidencia'
EVID.mkdir(exist_ok=True)

# folha -> (arquivo, grupos [(nome, quadros)], altura-alvo da forma)
STD = [('idle',4),('walk',4),('run',4)]
STD2 = [('attack',5),('hit',3),('hurt',4)]
STD3 = [('happy',4),('affection',4),('sleep',5),('wake',4)]
STD4 = [('victory',4),('defeat',5)]
POSES = [('neutral_standing',1),('defensive',1),('energy_concentration',1),('victory_pose',1)]
TURN = [(k,1) for k in ['front','front_three_quarter','right_profile','left_profile','back_three_quarter','back']]

SHEETS = {
 # forma1 slime / forma2 aprendiz / forma3 arquimago
 'forma1': [
  ('1798647259496.jpg', STD), ('1798647261669.jpg', STD2),
  ('1798647263994.jpg', STD3), ('1798647264874.jpg', STD4),
  ('1798647269228.jpg', POSES), ('1798647267389.jpg', TURN)],
 'forma2': [
  ('1798647273319.jpg', STD), ('1798647275329.jpg', STD2),
  ('1798647277308.jpg', STD3), ('1798647296532.jpg', STD4),
  ('1798647278418.jpg', POSES), ('1798647276767.jpg', TURN)],
 'forma3': [
  ('1798647284288.jpg', STD), ('1798647290267.jpg', STD2),
  ('1798647292064.jpg', STD3), ('1798647294616.jpg', STD4),
  ('1798647297529.jpg', POSES), ('1798647295527.jpg', TURN)],
 'normal': [
  ('42/4260038a0134631b058334eba98a589f5c7f43161698aff0ecfca6f0758c3176.jpg', STD),
  ('21/2145b417c0d11f66aa675876e185f4f39b63182ce8b8fc913389bc07297986a9.jpg', STD2),
  ('e2/e283d13aad2bd8f9fe2e70f266c4d2e9ce666d8622e4703addf061ed5da1484f.jpg', STD3),
  ('f4/f46c58ddbfbae6851de502d8515b621cbaa1616071ac7e7849c7fc45686d6174.jpg', STD4),
  ('1798647247154.jpg', [('neutral_standing',1),('defensive',1),('energy_concentration',1),('victory',1)])],
 'rage': [
  ('1798647234824.jpg', [('idle_breathing_front',5),('idle_breathing_three_quarter',5),('floating_hover_front',5),('floating_hover_three_quarter',5)]),
  ('1798647238117.jpg', [('locomotion',6),('dash',6),('dodge',6),('spectral_glide',6)]),
  ('1798647238458.jpg', [('combat_attack_combo',6),('rage_burst',6),('energy_pulse_front',5),('energy_pulse_three_quarter',5)]),
  ('c7/c7c686b8f7068058247b4d275726dca391988f2a04d55842c6f3e2a5f56689fd.jpg', [('hit_reaction',5),('recovery',5)]),
  ('1798647250169.jpg', [('threatening_standing',1),('aggressive_combat_stance',1),('maximum_energy_release',1),('dominating_victory',1)]),
  ('1798647252869.jpg', TURN),
  ('1798647230064.jpg', [('referencia',1)])],
 'transformacao': [('1798647244628.jpg', [('transformacao',10)])],
}
TARGET_H = {'forma1':132,'forma2':160,'forma3':176,'normal':186,'rage':192,'transformacao':190}

def components(path, expected):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    bright = a.max(2)
    mask = bright > 28
    best = None
    for dil in range(1, 9):
        lab, n = ndimage.label(ndimage.binary_dilation(mask, iterations=dil))
        boxes = []
        for i, s in enumerate(ndimage.find_objects(lab), 1):
            h = s[0].stop - s[0].start; w = s[1].stop - s[1].start
            if h >= 90 and w >= 45 and h >= 0.10 * im.height:
                boxes.append((i, s))
        if len(boxes) == expected:
            best = (dil, lab, boxes); break
        if best is None or abs(len(boxes)-expected) < abs(len(best[2])-expected):
            best = (dil, lab, boxes)
    dil, lab, boxes = best
    # fragmento solto (cajado/efeito) vira parte do sprite mais próximo
    while len(boxes) > expected:
        cents=[((s[1].start+s[1].stop)/2,(s[0].start+s[0].stop)/2) for _,s in boxes]
        pair=min((( (cents[i][0]-cents[j][0])**2+(cents[i][1]-cents[j][1])**2,i,j)
                  for i in range(len(boxes)) for j in range(i+1,len(boxes))))
        _,i,j=pair; (li,si),(lj,sj)=boxes[i],boxes[j]
        lab[lab==lj]=li
        sl=(slice(min(si[0].start,sj[0].start),max(si[0].stop,sj[0].stop)),
            slice(min(si[1].start,sj[1].start),max(si[1].stop,sj[1].stop)))
        boxes=[b for k,b in enumerate(boxes) if k not in (i,j)]+[(li,sl)]
    while len(boxes) < expected:  # dois quadros encostados: corta no vale central
        i=max(range(len(boxes)),key=lambda k:boxes[k][1][1].stop-boxes[k][1][1].start)
        li,s=boxes.pop(i); sub=(lab[s]==li)
        cols=sub.sum(0); lo,hi=len(cols)//3,2*len(cols)//3
        cut=lo+int(np.argmin(cols[lo:hi])); newlab=lab.max()+1
        region=lab[s]; region[:,cut:][sub[:,cut:]]=newlab; lab[s]=region
        boxes.append((li,(s[0],slice(s[1].start,s[1].start+cut))))
        boxes.append((newlab,(s[0],slice(s[1].start+cut,s[1].stop))))
    if len(boxes) != expected:
        raise SystemExit(f'{path}: esperado {expected}, achado {len(boxes)} (dil={dil}) '
                         f'{[(s[1].start,s[0].start,s[1].stop-s[1].start,s[0].stop-s[0].start) for _,s in boxes]}')
    # ordem de leitura: agrupa por linha (centro y próximo), depois x
    items = []
    for i, s in boxes:
        items.append({'label': i, 'slice': s,
                      'cx': (s[1].start+s[1].stop)/2, 'cy': (s[0].start+s[0].stop)/2,
                      'h': s[0].stop-s[0].start, 'w': s[1].stop-s[1].start})
    items.sort(key=lambda b: b['cy'])
    rows = []
    for it in items:
        for row in rows:
            if abs(it['cy'] - np.median([r['cy'] for r in row])) < 0.45 * it['h']:
                row.append(it); break
        else:
            rows.append([it])
    ordered = [it for row in rows for it in sorted(row, key=lambda b: b['cx'])]
    return im, a, lab, ordered, [len(r) for r in rows]

def sprite(im, a, lab, item, scale):
    s = item['slice']
    pad = 4
    y0 = max(0, s[0].start-pad); y1 = min(im.height, s[0].stop+pad)
    x0 = max(0, s[1].start-pad); x1 = min(im.width, s[1].stop+pad)
    rgb = a[y0:y1, x0:x1].astype(np.uint8)
    bright = rgb.max(2).astype(np.float32)
    alpha = np.clip((bright - 10) / 26.0, 0, 1)
    # só pixels do componente (remove rótulo/vizinho dentro do retângulo)
    comp = lab[y0:y1, x0:x1] == item['label']
    comp = ndimage.binary_dilation(comp, iterations=2)
    alpha = alpha * comp
    rgba = np.dstack([rgb, (alpha*255).astype(np.uint8)])
    out = Image.fromarray(rgba, 'RGBA')
    bbox = out.getchannel('A').getbbox()
    if bbox: out = out.crop(bbox)
    nw = max(1, round(out.width*scale)); nh = max(1, round(out.height*scale))
    out = out.resize((nw, nh), Image.LANCZOS)
    # limpa franja quase transparente do JPG
    arr = np.asarray(out).copy(); arr[arr[:,:,3] < 24, 3] = 0
    return Image.fromarray(arr, 'RGBA')

def datauri(img):
    buf = io.BytesIO(); img.save(buf, 'WEBP', quality=92, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode(), len(buf.getvalue())

all_sprites = {}; report = {}
for form, sheets in SHEETS.items():
    # escala comum: mediana das alturas de idle (1ª folha) -> altura-alvo;
    # poses/turnaround têm sprites maiores na folha: escala pela própria mediana
    form_sprites = {}
    for si, (fname, groups) in enumerate(sheets):
        expected = sum(n for _, n in groups)
        im, a, lab, items, rows = components(IMG/fname, expected)
        med = statistics.median(it['h'] for it in items)
        # folhas de animação: escala da forma (idle); poses/turnaround: mediana própria
        is_anim = si < 4 or form in ('rage','transformacao')
        if form == 'rage' and si >= 4: is_anim = False
        if form == 'normal' and si == 4: is_anim = False
        if not hasattr(sprite, '_scale'): sprite._scale = {}
        if is_anim and form not in sprite._scale:
            sprite._scale[form] = TARGET_H[form] / statistics.median(it['h'] for it in items[:4])
        scale = sprite._scale[form] if is_anim else TARGET_H[form]/med
        keys = []
        for gname, n in groups:
            for k in range(n):
                keys.append(gname if n == 1 else f'{gname}_{k+1:02d}')
        for key, item in zip(keys, items):
            form_sprites[key] = sprite(im, a, lab, item, scale)
        report[f'{form}/{fname}'] = {'quadros': expected, 'linhas': rows, 'escala': round(scale,3)}
        print(form, fname, expected, 'linhas', rows, 'escala', round(scale,3))
    all_sprites[form] = form_sprites
    print(form, 'total', len(form_sprites))

# Vigia Normal turnaround pixel: matriz 4 formas x 4 ângulos (última linha = Vigia)
im, a, lab, items, rows = components(
    IMG/'43/434cc50ee0bececb9afd37b7fe2b518204cd6f6901b24fffab180f52f9e3aa65.jpg', 16)
print('matriz linhas', rows)
vigia_row = items[-4:]
med = statistics.median(it['h'] for it in vigia_row)
scale = TARGET_H['normal']/med
turn = [sprite(im, a, lab, it, scale) for it in vigia_row]
# ordem da matriz: frente, três-quartos, perfil, costas (conferir na evidência)
for name, img in zip(['front','front_three_quarter','right_profile','back'], turn):
    all_sprites['normal'][name] = img
all_sprites['normal']['left_profile'] = turn[2].transpose(Image.FLIP_LEFT_RIGHT)
all_sprites['normal']['back_three_quarter'] = turn[1].transpose(Image.FLIP_LEFT_RIGHT)
report['normal/matriz-turnaround'] = {'quadros': 4, 'espelhados_provisorios': ['left_profile','back_three_quarter']}

# evidência visual: folha de contato por forma sobre fundo escuro
for form, sprites in all_sprites.items():
    keys = sorted(sprites); cols = 10; cell = 150
    rows_n = (len(keys)+cols-1)//cols
    sheet = Image.new('RGB', (cols*cell, rows_n*cell), (24,20,40))
    for i, k in enumerate(keys):
        img = sprites[k].copy(); img.thumbnail((cell-8, cell-8), Image.NEAREST)
        x = (i%cols)*cell + (cell-img.width)//2; y = (i//cols)*cell + cell-img.height-4
        sheet.paste(img, (x,y), img)
    sheet.save(EVID/f'contato-{form}.jpg', quality=88)

def module(fname, title, entries):
    lines = [f'// {title}', '// Pixel aprovado 2026-12-30, recortado das folhas de fundo preto,',
             '// WebP transparente em data URI. Import dinâmico só quando a forma aparece.',
             'export const SPRITES = {']
    total = 0
    for key in sorted(entries):
        uri, size = datauri(entries[key]); total += size
        lines.append(f'  {json.dumps(key)}: {json.dumps(uri)},')
    lines.append('};')
    (OUT/fname).write_text('\n'.join(lines)+'\n')
    print(fname, len(entries), 'sprites', total, 'bytes webp')

n = all_sprites['normal']; r = all_sprites['rage']; t = all_sprites['transformacao']
anim = lambda d, ks: {k: v for k, v in d.items() if k in ks}
module('sprites-vigia-normal.js', 'Vigia Normal pixel — animações (50)',
       {f'normal/animacoes/{k}': v for k, v in n.items() if '_' in k and k.rsplit('_',1)[-1].isdigit()})
module('sprites-vigia-normal-extra.js', 'Vigia Normal pixel — poses+turnaround (10)',
       {f'normal/{"turnaround" if k in [x for x,_ in TURN] else "poses"}/{k}': v
        for k, v in n.items() if not (k.rsplit('_',1)[-1].isdigit())})
rage_anim = {f'rage/animacoes/{k}': v for k, v in r.items() if k.rsplit('_',1)[-1].isdigit()}
half = sorted(rage_anim)[len(rage_anim)//2:]
module('sprites-vigia-rage.js', 'Vigia Rage pixel — animações A',
       {k: v for k, v in rage_anim.items() if k not in half})
module('sprites-vigia-rage-b.js', 'Vigia Rage pixel — animações B',
       {k: rage_anim[k] for k in half})
module('sprites-vigia-rage-extra.js', 'Vigia Rage pixel — poses+turnaround+referência',
       {('referencias/rage_pixel' if k == 'referencia' else
         f'rage/{"turnaround" if k in [x for x,_ in TURN] else "poses"}/{k}'): v
        for k, v in r.items() if not k.rsplit('_',1)[-1].isdigit()})
module('sprites-vigia-transformacao.js', 'Vigia pixel — transformação (10)',
       {f'transformacao/{k}': v for k, v in t.items()})
for form in ('forma1','forma2','forma3'):
    d = all_sprites[form]
    module(f'sprites-vigia-{form}.js', f'Linhagem do Vigia pixel — {form} (60)',
           {f'linhagem/{form}/{"animacoes" if k.rsplit("_",1)[-1].isdigit() else ("turnaround" if k in [x for x,_ in TURN] else "poses")}/{k}': v
            for k, v in d.items()})

(EVID/'extracao.json').write_text(json.dumps(report, indent=1, ensure_ascii=False))
print('OK', {f: len(s) for f, s in all_sprites.items()})
