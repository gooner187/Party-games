#!/usr/bin/env python3
"""Add a photo to the "What Am I?" quiz.

Needs Python 3 and Pillow (pip install pillow). Run it from the what-am-i folder:

  python3 tools/add_photo.py kitchen "Rolling pin" photo.jpg --x 0.4 --y 0.5 \
      --by "Jane Smith" --licence "CC BY-SA 4.0" \
      --licence-url https://creativecommons.org/licenses/by-sa/4.0 \
      --page https://commons.wikimedia.org/wiki/File:Example.jpg

--x and --y say where to zoom in, from 0 (left/top) to 1 (right/bottom).
--size is how wide the object is in the photo, from 0 to 1 (default 0.8).
To make a new category, add --new-category "Garden Objects" and use a new short name.
"""
import argparse, json, pathlib, re
from PIL import Image, ImageOps

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('category'); ap.add_argument('name'); ap.add_argument('photo')
ap.add_argument('--x', type=float, default=.5); ap.add_argument('--y', type=float, default=.5)
ap.add_argument('--size', type=float, default=.8)
ap.add_argument('--by', required=True); ap.add_argument('--licence', required=True)
ap.add_argument('--licence-url', default=''); ap.add_argument('--page', required=True)
ap.add_argument('--new-category')
a = ap.parse_args()

root = pathlib.Path(__file__).resolve().parent.parent
library = root / 'photos.js'
text = library.read_text(encoding='utf-8')
found = re.search(r'\{id:"%s",.*?\n\]\}' % re.escape(a.category), text, re.S)
if not found and not a.new_category:
    raise SystemExit(f'No category called {a.category}. Add --new-category "Its Title" to make one.')
used = [int(n) for n in re.findall(r'^\{"id": "(\d+)"', found.group(0), re.M)] if found else []
pid = f'{max(used, default=0) + 1:02d}'

im = ImageOps.exif_transpose(Image.open(a.photo)).convert('RGB')
W, H = im.size
folder = root / 'photos' / a.category
folder.mkdir(parents=True, exist_ok=True)
zoom = {}
for level, k in (('easy', .62), ('medium', .34), ('hard', .15)):
    w = min(k * a.size, 1, H * 16 / 9 / W)
    h = w * W * 9 / 16 / H
    x, y = min(max(a.x - w / 2, 0), 1 - w), min(max(a.y - h / 2, 0), 1 - h)
    zoom[level] = [round(x, 4), round(y, 4), round(w, 4)]
    box = [round(v) for v in (x * W, y * H, (x + w) * W, (y + h) * H)]
    im.crop(box).resize((1440, 810), Image.LANCZOS).save(folder / f'{pid}-{level}.webp', quality=76)
im.thumbnail((1800, 1350), Image.LANCZOS)
im.save(folder / f'{pid}-full.webp', quality=80)

line = json.dumps(dict(id=pid, name=a.name, w=im.width, h=im.height, zoom=zoom, by=a.by, licence=a.licence,
                       licenceUrl=a.licence_url, page=a.page), ensure_ascii=False)
if found:
    text = text[:found.end() - 3] + ',\n' + line + text[found.end() - 3:]
else:
    head = '{id:%s,name:%s,cover:"%s",mixCover:"%s",items:[\n' % (json.dumps(a.category), json.dumps(a.new_category, ensure_ascii=False), pid, pid)
    end = text.rindex('];')
    text = text[:end] + head + line + '\n]},\n' + text[end:]
library.write_text(text, encoding='utf-8')
print(f'Added {a.name} to {a.category} as photo {pid}. Reload the game to see it.')
