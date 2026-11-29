#!/usr/bin/env python3
"""
Rebuild every image/logo asset used by the landing page from the FALCON
Brand Profile PDF, so the pipeline survives a lost session.

Usage (from the repo root):
    python3 scripts/extract_brand_assets.py /path/to/FALCON_Brand_Profile.pdf

Requires: poppler-utils (pdfimages, pdftoppm), Pillow, numpy, opencv-python.

Outputs
    src/assets/falcon.webp            falcon cutout (PDF page 2, transparent)
    src/assets/founder.webp           founder portrait cutout (page 5, transparent)
    src/assets/work/*.webp            portfolio pages rendered 1280px wide
    src/components/logoPaths.js       traced vector paths of the logo (page 33)
    public/favicon.svg                ink tile + white falcon mark
    public/logo-mark.svg, public/logo-lockup.svg   standalone vector logos
"""
import glob
import json
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = sys.argv[1] if len(sys.argv) > 1 else "FALCON_Brand_Profile.pdf"

# Palette (from the supplied swatch image)
PAPER, SLATE, INK, SKY = "#FFFFFF", "#585B5C", "#231F20", "#3B9ED8"

# PDF page -> output name for the portfolio grid
WORK_PAGES = {
    9: "furaya",          # Furaya, luxury attar identity
    7: "usmani",          # Usmani Institute identity
    10: "shayan",         # Shayan identity
    15: "small-bags",     # Customizable small bags packaging
    16: "packaging-set",  # Hatronyx / Lotus Breeze / Color Nest packaging
    12: "portraits",      # Vector portraits
}


def run(cmd):
    subprocess.run(cmd, check=True)


def extract_with_alpha(page, out_path, max_w, quality=84):
    """Pull the (RGB + soft-mask) image on a PDF page, merge, crop, save WebP."""
    with tempfile.TemporaryDirectory() as tmp:
        run(["pdfimages", "-png", "-f", str(page), "-l", str(page), PDF, f"{tmp}/i"])
        files = sorted(glob.glob(f"{tmp}/i-*.png"))
        best = None
        for i, f in enumerate(files):
            im = Image.open(f)
            if im.mode == "L" and i > 0:
                prev = Image.open(files[i - 1])
                if prev.size == im.size and prev.mode == "RGB":
                    best = (prev, im) if best is None or prev.width * prev.height > best[0].width * best[0].height else best
        if not best:
            raise RuntimeError(f"no image+mask pair on page {page}")
        rgb, mask = best
        img = rgb.convert("RGB")
        img.putalpha(mask)
        img = img.crop(mask.getbbox())
        if img.width > max_w:
            img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
        img.save(out_path, "WEBP", quality=quality, method=6)
        print(f"  {os.path.relpath(out_path, ROOT)}  {img.size}  {os.path.getsize(out_path)//1024} KB")
        return rgb, mask


def render_work_pages():
    out_dir = os.path.join(ROOT, "src/assets/work")
    os.makedirs(out_dir, exist_ok=True)
    for page, name in WORK_PAGES.items():
        with tempfile.TemporaryDirectory() as tmp:
            run(["pdftoppm", "-png", "-scale-to-x", "1280", "-scale-to-y", "-1",
                 "-f", str(page), "-l", str(page), PDF, f"{tmp}/p"])
            src = glob.glob(f"{tmp}/p-*.png")[0]
            dst = os.path.join(out_dir, f"{name}.webp")
            im = Image.open(src).convert("RGB")
            im.save(dst, "WEBP", quality=80, method=6)
            print(f"  {os.path.relpath(dst, ROOT)}  {im.size}  {os.path.getsize(dst)//1024} KB")


def trace_logo():
    """Trace the white-on-transparent logo on page 33 into vector paths."""
    with tempfile.TemporaryDirectory() as tmp:
        run(["pdfimages", "-png", "-f", "33", "-l", "33", PDF, f"{tmp}/l"])
        rgb = np.array(Image.open(f"{tmp}/l-000.png").convert("RGB")).astype(np.int32)
        alpha = np.array(Image.open(f"{tmp}/l-001.png").convert("L")).astype(np.int32)

    ys, xs = np.where(alpha > 0)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgb, alpha = rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
    H, W = alpha.shape
    S = 4  # upscale for smoother contours

    def up(a):
        return cv2.resize(a.astype(np.float32), (W * S, H * S), interpolation=cv2.INTER_CUBIC)

    A = up(alpha)
    R, G, B = (up(rgb[:, :, i]) for i in range(3))
    lum = (R + G + B) / 3
    blue = (B - R) > 70
    solid = A > 128
    white = solid & (lum > 200) & ~blue
    bluem = solid & blue

    yy = (np.arange(H * S) / S)[:, None] * np.ones((1, W * S))
    mark_r, word_r, sub_r = yy < 335, (yy >= 340) & (yy < 505), yy >= 505

    def contours(mask, eps):
        m = (mask * 255).astype(np.uint8)
        m = (cv2.GaussianBlur(m, (0, 0), 1.2) > 127).astype(np.uint8) * 255
        cs, _ = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        return [cv2.approxPolyDP(c, eps, True)[:, 0, :] / S for c in cs if cv2.contourArea(c) >= 12 * S * S / 4]

    def to_path(polys):
        return "".join("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in p) + "Z" for p in polys)

    parts = {
        "markShadow": to_path(contours(solid & ~blue & mark_r, 1.6)),
        "markWhite": to_path(contours(white & mark_r, 1.6)),
        "wordmark": to_path(contours(white & word_r, 1.4)),
        "subtitle": to_path(contours(white & sub_r, 1.2)),
    }
    dashes = []
    for d in contours(bluem, 1.0):
        lo, hi = d.min(0), d.max(0)
        dashes.append({"x": round(lo[0], 1), "y": round(lo[1] - 0.3, 1),
                       "w": round(hi[0] - lo[0], 1), "h": round(hi[1] - lo[1] + 0.6, 1)})

    # React module consumed by src/components/Logo.jsx
    js = "// GENERATED by scripts/extract_brand_assets.py: do not edit by hand.\n"
    js += f"export const LOGO_W = {W}\nexport const LOGO_H = {H}\n"
    for k, v in parts.items():
        js += f"export const {k} = {json.dumps(v)}\n"
    js += f"export const dashes = {json.dumps(dashes)}\n"
    with open(os.path.join(ROOT, "src/components/logoPaths.js"), "w") as f:
        f.write(js)

    # Standalone SVGs
    rects = "".join(f'<rect x="{d["x"]}" y="{d["y"]}" width="{d["w"]}" height="{d["h"]}" fill="{SKY}"/>' for d in dashes)
    lockup = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="FALCON BrandCraft">'
              f'<path d="{parts["markShadow"]}" fill="{SLATE}"/><path d="{parts["markWhite"]}" fill="{PAPER}"/>'
              f'<path d="{parts["wordmark"]}" fill="{PAPER}" fill-rule="evenodd"/>'
              f'<path d="{parts["subtitle"]}" fill="{PAPER}" fill-rule="evenodd"/>{rects}</svg>')
    mark_inner = (f'<path d="{parts["markShadow"]}" fill="{SLATE}"/><path d="{parts["markWhite"]}" fill="{PAPER}"/>')
    mark = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="68 0 380 322" role="img" aria-label="FALCON falcon mark">{mark_inner}</svg>'
    favicon = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="{INK}"/>'
               f'<svg x="76" y="110" width="360" height="304" viewBox="68 0 380 322">{mark_inner}</svg></svg>')
    pub = os.path.join(ROOT, "public")
    os.makedirs(pub, exist_ok=True)
    for name, svg in (("logo-lockup.svg", lockup), ("logo-mark.svg", mark), ("favicon.svg", favicon)):
        with open(os.path.join(pub, name), "w") as f:
            f.write(svg)
    print("  src/components/logoPaths.js, public/logo-*.svg, public/favicon.svg")


if __name__ == "__main__":
    os.makedirs(os.path.join(ROOT, "src/assets"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "src/components"), exist_ok=True)
    print("Falcon cutout (page 2)")
    extract_with_alpha(2, os.path.join(ROOT, "src/assets/falcon.webp"), max_w=1100)
    print("Founder portrait (page 5)")
    extract_with_alpha(5, os.path.join(ROOT, "src/assets/founder.webp"), max_w=760)
    print("Portfolio pages")
    render_work_pages()
    print("Logo vector trace (page 33)")
    trace_logo()
    print("Done.")
