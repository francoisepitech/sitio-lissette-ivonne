#!/usr/bin/env python3
"""
Prépare les médias pour le web.

  - Lit les originaux dans  img/<categorie>/   (on n'y touche jamais)
  - Écrit les versions web dans  media/<categorie>/
      <nom>-800.webp, <nom>-1600.webp, <nom>-2400.webp  (largeurs max, jamais agrandies)
  - Convertit les vidéos (.mov, .mp4...) en  media/videos/<nom>.mp4  (1080p, H.264, sans son si --mute)
    + une image d'affiche <nom>-poster.webp
  - Génère media/manifest.json + media/medios.js (dimensions, chemins) :
    les galeries du site se remplissent toutes seules à partir de ce fichier

Usage (dans le dossier du site) :
    python tools/optimizar-medios.py            # traite seulement les nouveaux fichiers
    python tools/optimizar-medios.py --force    # retraite tout

Dépendances : Pillow (pip install pillow), ffmpeg pour les vidéos.
"""
import io
import json
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "img"
OUT = ROOT / "media"
WIDTHS = [800, 1600, 2400]
QUALITY = 80
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".heic"}
VID_EXT = {".mov", ".mp4", ".m4v", ".avi", ".mkv"}
FORCE = "--force" in sys.argv


def slug(name: str) -> str:
    """'FOTO PRIMER PLANO- LISSETTE.JPG' -> 'foto-primer-plano-lissette'"""
    name = Path(name).stem
    name = re.sub(r"\.(jpe?g|png)$", "", name, flags=re.I)  # 'x.JPG.jpeg'
    name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    name = re.sub(r"[^a-zA-Z0-9]+", "-", name).strip("-").lower()
    return re.sub(r"-(\d)$", r"-0\1", name)  # theatre-1 -> theatre-01 (tri propre)


def do_image(path: Path, dest_dir: Path) -> dict:
    base = slug(path.name)
    im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    w, h = im.size
    variants = {}
    for target in WIDTHS:
        tw = min(target, w)  # jamais d'agrandissement
        out = dest_dir / f"{base}-{target}.webp"
        if FORCE or not out.exists():
            im.resize((tw, round(h * tw / w)), Image.LANCZOS).save(
                out, "WEBP", quality=QUALITY, method=6
            )
        variants[tw] = out.relative_to(ROOT).as_posix()
        if tw == w:
            break
    return {
        "id": base,
        "source": path.relative_to(ROOT).as_posix(),
        "width": w,
        "height": h,
        "ratio": round(w / h, 3),
        "orientation": "portrait" if h > w else "paysage" if w > h else "carre",
        "srcset": variants,
    }


def do_video(path: Path, dest_dir: Path) -> dict:
    base = slug(path.name)
    mp4 = dest_dir / f"{base}.mp4"
    poster = dest_dir / f"{base}-poster.webp"
    if not shutil.which("ffmpeg"):
        print(f"  ! ffmpeg introuvable, vidéo ignorée : {path.name}")
        return {}
    if FORCE or not mp4.exists():
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", str(path),
             "-vf", "scale=-2:'min(1080,ih)'", "-c:v", "libx264", "-preset", "veryfast",
             "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
             "-c:a", "aac", "-b:a", "128k", str(mp4)],
            check=True,
        )
    if FORCE or not poster.exists():
        frame = subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-ss", "1", "-i", str(mp4),
             "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"],
            check=True, capture_output=True,
        ).stdout
        Image.open(io.BytesIO(frame)).save(poster, "WEBP", quality=QUALITY)
    return {
        "id": base,
        "source": path.relative_to(ROOT).as_posix(),
        "src": mp4.relative_to(ROOT).as_posix(),
        "poster": poster.relative_to(ROOT).as_posix(),
    }


def main():
    manifest = {}
    for cat_dir in sorted(p for p in SRC.iterdir() if p.is_dir()):
        dest = OUT / cat_dir.name
        dest.mkdir(parents=True, exist_ok=True)
        items = []
        for f in sorted(cat_dir.iterdir()):
            ext = f.suffix.lower()
            if ext in IMG_EXT:
                print(f"  image  {cat_dir.name}/{f.name}")
                items.append(do_image(f, dest))
            elif ext in VID_EXT:
                print(f"  vidéo  {cat_dir.name}/{f.name}  (peut prendre 1-2 min)")
                items.append(do_video(f, dest))
        manifest[cat_dir.name] = [i for i in items if i]
    data = json.dumps(manifest, indent=2, ensure_ascii=False)
    (OUT / "manifest.json").write_text(data, encoding="utf-8")
    # Même contenu en JS : le site le lit directement, même ouvert sans serveur
    (OUT / "medios.js").write_text(
        "// Généré par tools/optimizar-medios.py — ne pas modifier à la main\n"
        f"window.MEDIOS = {data};\n",
        encoding="utf-8",
    )
    print(f"\nOK → {OUT.relative_to(ROOT)}/  ({sum(len(v) for v in manifest.values())} médias)")


if __name__ == "__main__":
    main()
