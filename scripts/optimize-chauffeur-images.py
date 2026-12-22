#!/usr/bin/env python3
# ── Photos du chauffeur (AVIF + WebP + image de partage) ─────────────
# CDG TRANSFERT VTC — à relancer après ajout ou remplacement d'une photo :
#   python3 scripts/optimize-chauffeur-images.py
# Source (non déployée) : images-src/chauffeur/<nom>.jpg (photos du client)
# Sorties (commitées) :
#   public/img/chauffeur/<nom>-<largeur>-<empreinte>.avif|webp
#     2 tailles, cadrage d'origine : 800 px et la pleine largeur (≤ 1600 px)
#   public/img/chauffeur/<nom>-og-<empreinte>.jpg   (partage 1200×630, OG_FOCUS)
#   src/constants/chauffeur-photos.json  (dimensions + URL, lu par
#     src/components/ChauffeurPhoto.jsx et src/seo/head.js)
# Noms avec empreinte du contenu → cache 1 an immuable (vercel.json, /img/).
# Déterministe : une photo inchangée garde ses URL.
# ────────────────────────────────────────────────────────────────────
import hashlib
import io
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'images-src' / 'chauffeur', ROOT / 'public' / 'img' / 'chauffeur'
MANIFEST = ROOT / 'src' / 'constants' / 'chauffeur-photos.json'
SMALL, LARGE = 800, 1600
AVIF_Q, WEBP_Q, JPEG_Q = 50, 74, 82
# Photos très détaillées (pavés, façades) : AVIF un peu plus compressé,
# pour rester sous le seuil de l'audit Lighthouse « image delivery »
AVIF_Q_PHOTO = {'chauffeur-ouvre-porte-client': 45}
# Images de partage (og:image) : photos des pages qui en ont une, avec
# le point de cadrage (0..1) du recadrage 1200×630
OG_FOCUS = {
    'chauffeur-accueil-aeroport-pancarte': (0.5, 0.5),
    'chauffeur-valises-aeroport-cdg': (0.5, 0.5),
    'chauffeur-mercedes-aeroport-orly': (0.5, 0.25),
    'chauffeur-mercedes-tour-eiffel': (0.5, 0.5),
    'chauffeur-ouvre-porte-client': (0.5, 0.35),
}

def crop(im, aspect, focus):
    fx, fy = focus
    if im.width / im.height > aspect:
        w, h = round(im.height * aspect), im.height
        left, top = round(fx * (im.width - w)), 0
    else:
        w, h = im.width, round(im.width / aspect)
        left, top = 0, round(fy * (im.height - h))
    return im.crop((left, top, left + w, top + h))

def save(img, stem, ext, **opts):
    buf = io.BytesIO()
    img.save(buf, format={'avif': 'AVIF', 'webp': 'WEBP', 'jpg': 'JPEG'}[ext], **opts)
    data = buf.getvalue()
    name = f'{stem}-{hashlib.sha256(data).hexdigest()[:8]}.{ext}'
    (OUT / name).write_bytes(data)
    return f'/img/chauffeur/{name}'

OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.iterdir():
    old.unlink()
manifest = {}
for f in sorted(p for p in SRC.iterdir() if p.suffix.lower() in ('.jpg', '.jpeg')):
    im = Image.open(f).convert('RGB')
    full = min(im.width, LARGE)
    big = im if im.width == full else im.resize((full, round(im.height * full / im.width)), Image.LANCZOS)
    entry = {'width': big.width, 'height': big.height, 'avif': [], 'webp': []}
    for w in (SMALL, full):
        v = big if w == full else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        entry['avif'].append([w, save(v, f'{f.stem}-{w}', 'avif', quality=AVIF_Q_PHOTO.get(f.stem, AVIF_Q), speed=4)])
        entry['webp'].append([w, save(v, f'{f.stem}-{w}', 'webp', quality=WEBP_Q, method=6)])
    if f.stem in OG_FOCUS:
        og = crop(im, 1200 / 630, OG_FOCUS[f.stem]).resize((1200, 630), Image.LANCZOS)
        entry['og'] = {'url': save(og, f'{f.stem}-og', 'jpg', quality=JPEG_Q, optimize=True, progressive=True), 'width': 1200, 'height': 630}
    manifest[f.stem] = entry
    print(f'{f.name}: {im.width}×{im.height} → {SMALL} / {full} px' + (', partage 1200×630' if 'og' in entry else ''))
MANIFEST.write_text(json.dumps(manifest, indent=2) + '\n')
