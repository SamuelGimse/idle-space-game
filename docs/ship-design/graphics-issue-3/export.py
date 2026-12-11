"""Re-export review art from source.json. Requires Pillow; not runtime code."""
import json
from pathlib import Path

from PIL import Image, ImageColor

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SOURCE = json.loads((HERE / "source.json").read_text(encoding="utf-8"))
CACHE = {}


def render(name, size):
    image = Image.new("RGBA", size)
    for command in SOURCE["layers"][name]:
        kind = command[0]
        if kind == "s":
            _, sprite_id, x, y, *crop = command
            entry = SOURCE["sprites"][sprite_id]
            path = entry["path"]
            if path not in CACHE:
                CACHE[path] = Image.open(ROOT / path).convert("RGBA")
            left, top, width, height = entry["rect"]
            if crop:
                dx, dy, width, height = crop[0]
                left += dx
                top += dy
            part = CACHE[path].crop((left, top, left + width, top + height))
            image.alpha_composite(part, (x, y))
        else:
            _, x, y, width, height, *color = command
            if kind == "c":
                image.paste((0, 0, 0, 0), (x, y, x + width, y + height))
            else:
                part = Image.new("RGBA", (width, height), ImageColor.getcolor(color[0], "RGBA"))
                image.alpha_composite(part, (x, y))
    return image


def compose(layers, size):
    image = Image.new("RGBA", size)
    for layer in layers:
        image.alpha_composite(layer)
    return image


def main():
    size = tuple(SOURCE["canvas"])
    names = ("base", "fixtures", "foreground", "emission", "locked")
    layers = {name: render(name, size) for name in names}
    sheet = Image.new("RGBA", (size[0], size[1] * len(names)))
    for name in names:
        x, y, _, _ = SOURCE["layerRects"][name]
        sheet.paste(layers[name], (x, y))
    sheet.save(HERE / "layers.png")
    render("modules", tuple(SOURCE["moduleCanvas"])).save(HERE / "modules.png")
    compose([layers[n] for n in names[:-1]], size).save(HERE / "restored.png")
    emission = layers["emission"].copy()
    for x, y, w, h in SOURCE["startEmissionExclusions"]:
        emission.paste((0, 0, 0, 0), (x, y, x + w, y + h))
    compose([layers["base"], layers["fixtures"], layers["foreground"], emission, layers["locked"]], size).save(HERE / "start.png")


if __name__ == "__main__":
    main()
