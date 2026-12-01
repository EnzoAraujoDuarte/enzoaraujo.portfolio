"""Turn a generated mascot image into a pose layer for the hero.

    python build.py <image> <level> <pose> [--scale auto|<number>] [--dx <pixels>] [--keep-box x0,y0,x1,y1] [--clear-corner]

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


def cutout(a, keep_boxes=()):
    """White studio background to transparent, edge softened.

    White the picture encloses (the gap between an arm and the body, the loop of a cable) is
    background too, except small patches in the head (eye whites, teeth) and white props the
    caller boxes in with keep_boxes, as (x0, y0, x1, y1) in the 896x1200 picture.
    """
    near_white = a.min(axis=2) > 236
    lab, count = ndi.label(near_white)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    rows = np.nonzero((~near_white).any(axis=1))[0]
    head_limit = rows.min() + (rows.max() - rows.min()) * 0.4
    for i, (cy, cx, size) in enumerate(
        zip(*[[v[k] for v in ndi.center_of_mass(near_white, lab, range(1, count + 1))] for k in (0, 1)],
            ndi.sum(near_white, lab, range(1, count + 1))), start=1):
        if i in border:
            continue
        in_head = size < 1000 and cy < head_limit
        kept_prop = any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in keep_boxes)
        if not in_head and not kept_prop and size >= 60:
            bg |= lab == i
    fg = ~bg
    fg = ndi.binary_opening(fg, iterations=1)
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


def place(rgba, idle_rgba, scale, dx=0):
    """Scale the pose, then put its feet where the idle pose's feet are."""
    idle_bottom, idle_centre, idle_width = feet_metrics(idle_rgba)
    bottom, centre, width = feet_metrics(rgba)
    s = idle_width / width if scale == "auto" else float(scale)
    im = Image.fromarray(rgba).resize((int(W * s), int(H * s)), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.paste(im, (round(idle_centre - centre * s) + dx, round(idle_bottom - bottom * s)), im)
    return canvas, s


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("image", type=Path)
    parser.add_argument("level", type=int, choices=(1, 2, 3, 4))
    parser.add_argument("pose", help="name of the pose, for example sit, rise, action, five")
    parser.add_argument("--scale", default="1", help="1 keeps the size (default); auto matches the idle feet width")
    parser.add_argument("--dx", type=int, default=0, help="move the pose sideways by this many pixels (a trailing prop can pull it off centre)")
    parser.add_argument("--keep-box", action="append", default=[], metavar="X0,Y0,X1,Y1",
                        help="protect white props (paper, a cup) inside this box of the 896x1200 picture; repeatable")
    parser.add_argument("--clear-corner", action="store_true", help="erase a watermark in the bottom right corner")
    args = parser.parse_args()

    idle = np.array(Image.open(FIXER_DIR / f"l{args.level}-base.webp").convert("RGBA"))
    pose, scale = place(cutout(load(args.image, args.clear_corner), [tuple(map(int, b.split(','))) for b in args.keep_box]), idle, args.scale, args.dx)
    out = FIXER_DIR / f"l{args.level}-{args.pose}.webp"
    pose.save(out, quality=84, method=6)
    print(f"{out.relative_to(FIXER_DIR.parents[2])}  scale {scale:.3f}  {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
