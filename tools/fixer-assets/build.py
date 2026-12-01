"""Turn a generated mascot image into a pose layer for the hero.

    python build.py <image> <level> <pose> [--scale auto|<number>] [--clear-corner]

Reads a picture of the mascot on a plain white background, cuts the background
out, lines the feet up with the level's idle pose, and writes
frontend/public/fixer/l<level>-<pose>.webp at 896x1200.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

W, H = 896, 1200
FIXER_DIR = Path(__file__).resolve().parents[2] / "frontend" / "public" / "fixer"


def load(path, clear_corner):
    im = Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)
    a = np.array(im)
    if clear_corner:  # the Higgsfield mark sits on plain white in the bottom right
        a[1120:, 560:] = 255
    return a


def cutout(a):
    """White studio background to transparent, edge softened."""
    near_white = a.min(axis=2) > 236
    lab, _ = ndi.label(near_white)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = ~np.isin(lab, list(border))
    fg = ndi.binary_opening(fg, iterations=1)
    # small enclosed white (eye whites) stays opaque; big gaps (between an arm and the body) stay open
    holes = ndi.binary_fill_holes(fg) & ~fg
    hole_lab, hole_count = ndi.label(holes)
    if hole_count:
        sizes = ndi.sum(holes, hole_lab, range(1, hole_count + 1))
        small = [i + 1 for i, size in enumerate(sizes) if size < 2500]
        fg = fg | np.isin(hole_lab, small)
    alpha = ndi.binary_erosion(fg, iterations=1).astype(np.float32)
    alpha = np.array(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9)))
    return np.dstack([a, alpha]).astype(np.uint8)


def feet_metrics(rgba):
    """Bottom edge, horizontal centre and width of the feet (the lowest 60 px)."""
    alpha = rgba[..., 3] > 40
    ys, _ = np.nonzero(alpha)
    bottom = ys.max()
    columns = np.nonzero(alpha[int(bottom - 60):bottom + 1].any(axis=0))[0]
    return bottom, (columns.min() + columns.max()) / 2, columns.max() - columns.min()


def place(rgba, idle_rgba, scale):
    """Scale the pose, then put its feet where the idle pose's feet are."""
    idle_bottom, idle_centre, idle_width = feet_metrics(idle_rgba)
    bottom, centre, width = feet_metrics(rgba)
    s = idle_width / width if scale == "auto" else float(scale)
    im = Image.fromarray(rgba).resize((int(W * s), int(H * s)), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.paste(im, (round(idle_centre - centre * s), round(idle_bottom - bottom * s)), im)
    return canvas, s


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("image", type=Path)
    parser.add_argument("level", type=int, choices=(1, 2, 3, 4))
    parser.add_argument("pose", help="name of the pose, for example sit, rise, action, five")
    parser.add_argument("--scale", default="1", help="1 keeps the size (default); auto matches the idle feet width")
    parser.add_argument("--clear-corner", action="store_true", help="erase a watermark in the bottom right corner")
    args = parser.parse_args()

    idle = np.array(Image.open(FIXER_DIR / f"l{args.level}-base.webp").convert("RGBA"))
    pose, scale = place(cutout(load(args.image, args.clear_corner)), idle, args.scale)
    out = FIXER_DIR / f"l{args.level}-{args.pose}.webp"
    pose.save(out, quality=84, method=6)
    print(f"{out.relative_to(FIXER_DIR.parents[2])}  scale {scale:.3f}  {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
