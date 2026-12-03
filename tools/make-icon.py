"""Generate the Samp Cef sunset postcard icon from the supplied brand artwork."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
assets = root / "PC/Windows/launcher/src/assets"

size = 512
border = 14
radius = 104
scene = Image.open(assets / "sunset.jpg").convert("RGB")
side = min(scene.size)
left = (scene.width - side) // 2
top = (scene.height - side) // 2
scene = scene.crop((left, top, left + side, top + side)).resize((size - border * 2, size - border * 2), Image.Resampling.LANCZOS)

image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=(248, 236, 217, 255))
inner_mask = Image.new("L", (size - border * 2, size - border * 2), 0)
ImageDraw.Draw(inner_mask).rounded_rectangle((0, 0, size - border * 2 - 1, size - border * 2 - 1), radius=radius - border, fill=255)
image.paste(scene, (border, border), inner_mask)

image.resize((256, 256), Image.Resampling.LANCZOS).save(assets / "icon.png")
image.save(assets / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
