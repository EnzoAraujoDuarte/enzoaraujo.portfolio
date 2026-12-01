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
- `--clear-corner` erases a watermark in the bottom right corner.

The script cuts the background out and lines the feet up with the level's idle pose (`l<level>-base.webp`), so that level has to exist. Check the result on the page, over the real background, before keeping it.

## Not covered

The idle layers (`base`, `head`, `iris-l`, `iris-r`) and the eye coordinates in `frontend/lib/fixer.js` are made once per level and are not part of this script.
