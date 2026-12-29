#!/usr/bin/env python3
"""Emoji pictures for the cards (Noto Emoji 3D by Google, Apache License 2.0).

Usage:
  git clone --depth 1 --filter=blob:none --sparse https://github.com/googlefonts/noto-emoji /tmp/noto
  git -C /tmp/noto sparse-checkout set --no-cone '3D/png/128/'
  node tools/parts_layout.js <makemeahanzi dir> > /tmp/parts_layout.json
  python3 tools/build_emo.py /tmp/noto tools/emo_map.json tools/emo_parts.json /tmp/parts_layout.json
tools/emo_parts.json: {"component": "emoji" or ""} — pictures of the parts (empty = the app draws the part itself).
Characters made of two parts get EMOP[char] = [layout, code A, code B, part A, part B]: the card shows each part's picture
in its place in the character (form + meaning), the meaning emoji goes to EMO as before.
tools/emo_map.json: {"char": ["emoji", "emoji"], ...} — one or two emoji that show the meaning; [] = keep the drawn scene.
Writes docs/emo/<code>.webp (only the emoji that are used) and docs/data/emo.js (window.EMO = {char: [code, ...]}).
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTO, MAP = sys.argv[1], sys.argv[2]
PMAP = json.load(open(sys.argv[3], encoding='utf8')) if len(sys.argv) > 4 else {}
LAY = json.load(open(sys.argv[4], encoding='utf8')) if len(sys.argv) > 4 else {}
SRC = os.path.join(NOTO, '3D/png/128')
OUT = os.path.join(ROOT, 'docs/emo')

def code(e):
    return '_'.join('%04x' % ord(c) for c in e if ord(c) != 0xfe0f)

m = json.load(open(MAP, encoding='utf8'))
os.makedirs(OUT, exist_ok=True)
emo, used, missing = {}, set(), []
for ch, es in m.items():
    cs = []
    for e in es[:2]:
        c = code(e)
        if not os.path.exists(os.path.join(SRC, f'emoji_u{c}.png')):
            missing.append(f'{ch}:{e}'); continue
        cs.append(c); used.add(c)
    if cs: emo[ch] = cs
emop = {}
for ch, (lay, a, b) in LAY.items():
    cs = []
    for part in (a, b):
        e = PMAP.get(part) or ''
        c = code(e) if e else ''
        if c and not os.path.exists(os.path.join(SRC, f'emoji_u{c}.png')): missing.append(f'{part}:{e}'); c = ''
        if c: used.add(c)
        cs.append(c)
    if any(cs): emop[ch] = [lay, cs[0], cs[1], a, b]
for f in os.listdir(OUT):                      # drop pictures no longer used
    if f.endswith('.webp') and f[:-5] not in used: os.remove(os.path.join(OUT, f))
size = 0
for c in sorted(used):
    dst = os.path.join(OUT, c + '.webp')
    if not os.path.exists(dst):
        Image.open(os.path.join(SRC, f'emoji_u{c}.png')).convert('RGBA').save(dst, 'WEBP', quality=82, method=6)
    size += os.path.getsize(dst)
open(os.path.join(OUT, 'LICENSE.txt'), 'w').write(
    'Emoji pictures: Noto Emoji 3D, Copyright Google LLC, Apache License 2.0 — https://github.com/googlefonts/noto-emoji\n'
    'Converted from 3D/png/128 to WebP for the Hanzi7 app.\n')
js = ('/* Emoji pictures for cards: Noto Emoji 3D (Google, Apache License 2.0), files in emo/. Built by tools/build_emo.py. */\n'
      f'window.EMO = {json.dumps(emo, ensure_ascii=False, separators=(",", ":"))};\n'
      f'window.EMOP = {json.dumps(emop, ensure_ascii=False, separators=(",", ":"))};\n')
open(os.path.join(ROOT, 'docs/data/emo.js'), 'w', encoding='utf8').write(js)
print(f'docs/data/emo.js: знаков с картинкой {len(emo)} из {len(m)}, по деталям {len(emop)}, файлов {len(used)}, {size // 1024} КБ'
      + (f'; нет в Noto: {" ".join(missing)}' if missing else ''))
