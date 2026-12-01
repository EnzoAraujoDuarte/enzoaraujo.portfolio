"""Clear the white scraps an older cutout left inside an existing pose layer.

    python clean.py <layer.webp> [<layer.webp> ...] [--keep-box X0,Y0,X1,Y1] [--dry-run]

Edits the files in place. A scrap is a patch of opaque near-white pixels that is not a small patch in the
head (eye whites, teeth); it becomes transparent. Run it on the layers made before build.py cleared enclosed
white itself, and look at each result on the dark page background before keeping it.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

MIN_SCRAP = 400  # smaller patches are highlights on metal and glass, not gaps


def clean(rgba, keep_boxes=()):
    """Return (cleaned image, number of pixels cleared)."""
    a = np.array(rgba.convert("RGBA"))
    opaque = a[..., 3] > 40
    near_white = opaque & (a[..., :3].min(axis=2) > 236)
    rows = np.nonzero(opaque.any(axis=1))[0]
    if not len(rows):
        return rgba, 0
    head_limit = rows.min() + (rows.max() - rows.min()) * 0.4
    lab, count = ndi.label(near_white)
    cleared = 0
    ids = range(1, count + 1)
    for i, (cy, cx), size in zip(ids, ndi.center_of_mass(near_white, lab, ids), ndi.sum(near_white, lab, ids)):
        in_head = size < 1000 and cy < head_limit
        kept = any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in keep_boxes)
        if size >= MIN_SCRAP and not in_head and not kept:
            a[lab == i, 3] = 0
            cleared += int(size)
    return Image.fromarray(a), cleared


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("layers", nargs="+", type=Path)
    parser.add_argument("--keep-box", action="append", default=[], metavar="X0,Y0,X1,Y1",
                        help="protect white props inside this box; repeatable")
    parser.add_argument("--dry-run", action="store_true", help="only report how much would be cleared")
    args = parser.parse_args()
    boxes = [tuple(map(int, b.split(","))) for b in args.keep_box]

    for path in args.layers:
        image, cleared = clean(Image.open(path), boxes)
        print(f"{path.name}: {cleared} px cleared")
        if cleared and not args.dry_run:
            image.save(path, quality=84, method=6)


if __name__ == "__main__":
    main()
