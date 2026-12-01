# fixer-assets

Makes the pose images of the hero mascot (`frontend/public/fixer/l<level>-<pose>.webp`) from a generated picture.

## Run it

```bash
cd tools/fixer-assets
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python build.py <image> <level> <pose>
```

- `<image>`: the mascot full body on a plain white background, as a JPEG or PNG.
- `<level>`: 1 to 4.
- `<pose>`: the name in the file, for example `sit`, `rise`, `action`, `five`.
- `--scale auto` matches the feet width of the idle pose. The default, `1`, keeps the size the picture came with.
- `--dx <pixels>` moves the pose sideways when a trailing prop pulls it off centre.
- `--keep-box x0,y0,x1,y1` protects white props (paper, a cup, silver tape highlights) from the white-gap rule; repeatable.
- `--clear-corner` erases a watermark in the bottom right corner.

The script cuts the background out, including white the figure encloses (the gap between an arm and the body), and lines the feet up with the level's idle pose (`l<level>-base.webp`), so that level has to exist. Check the result on the page, over the real background, before keeping it.

## Clean an existing layer

```bash
.venv/bin/python clean.py ../../frontend/public/fixer/l3-sit.webp
```

`clean.py` clears the white scraps an older cutout left inside a layer, in place. `--dry-run` only reports how much it would clear, and `--keep-box` protects a prop. Look at the result on the dark page background before keeping it.

## Not covered

The idle layers (`base`, `head`, `iris-l`, `iris-r`) and the eye coordinates in `frontend/lib/fixer.js` are made once per level and are not part of this script.
