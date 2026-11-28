"""Optimize catalog images in the release archive, never in the checkout."""
import hashlib
import io
import json
import os
import re
import sys
import tarfile
from pathlib import Path
from PIL import Image, ImageOps

archive = Path(sys.argv[1])
tmp = archive.with_suffix('.optimized.tar')
try:
    with tarfile.open(archive, 'r') as src, tarfile.open(tmp, 'w') as dst:
        members = src.getmembers()
        names = {m.name for m in members}
        mapping = {}
        before = after = 0
        for m in members:
            if not m.isfile() or not re.fullmatch(r'product-[a-zA-Z0-9_-]+\.png', m.name):
                continue
            raw = src.extractfile(m).read()
            with Image.open(io.BytesIO(raw)) as original:
                image = ImageOps.exif_transpose(original)
                image.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
                image = image.convert('RGBA' if 'A' in image.getbands() or 'transparency' in image.info else 'RGB')
                out = io.BytesIO()
                image.save(out, 'WEBP', quality=85, method=6)
            data = out.getvalue()
            if len(data) >= len(raw):
                continue
            name = 'rhaff-opt-' + m.name[:-4] + '.webp'
            if name in names:
                raise ValueError('Generated filename collision: ' + name)
            info = tarfile.TarInfo(name)
            info.size = len(data)
            info.mode = 0o644
            dst.addfile(info, io.BytesIO(data))
            mapping[m.name] = name + '?v=' + hashlib.sha256(data).hexdigest()[:16]
            before += len(raw)
            after += len(data)
        for m in members:
            if m.name != 'index.html':
                dst.addfile(m, src.extractfile(m) if m.isfile() else None)
                continue
            html = src.extractfile(m).read().decode('utf-8')
            def replace(old, new):
                global html
                if html.count(old) != 1:
                    raise ValueError('Unexpected frontend source: ' + old[:100])
                html = html.replace(old, new)
            replace('let productImageUrls={},cart=[];', 'const optimizedProductImages='+json.dumps(mapping, separators=(',', ':'))+';\nfunction optimizedProductImage(id){const name=`product-${id}.png`;return optimizedProductImages[name]||name}\nlet productImageUrls={},cart=[];')
            for expr in ('item.id', 'p?.id', 'p.id'):
                replace('||`product-${'+expr+'}.png`', '||optimizedProductImage('+expr+')')
            replace('class="pcard-img loaded" src="${img}" decoding="async" loading="${loading}"', 'class="pcard-img" src="${img}" decoding="async" loading="${loading}" fetchpriority="${i<2?\'high\':\'auto\'}" onload="this.classList.add(\'loaded\')"')
            replace('</head>', '<style>.pcard-img:not(.loaded){visibility:hidden;}</style>\n</head>')
            data = html.encode('utf-8')
            m.size = len(data)
            dst.addfile(m, io.BytesIO(data))
        if 'index.html' not in names:
            raise ValueError('Missing index.html')
    os.replace(tmp, archive)
    print(f'{len(mapping)} optimized images: {before:,} -> {after:,} bytes')
finally:
    tmp.unlink(missing_ok=True)
