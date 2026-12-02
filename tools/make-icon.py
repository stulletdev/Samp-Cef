"""Generate the original Samp Cef geometric mark; no third-party image input."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
assets = root / "PC/Windows/launcher/src/assets"
image = Image.new("RGBA", (256, 256), (29, 36, 50, 255))
draw = ImageDraw.Draw(image)
points = [(170, 30), (44, 166), (119, 166), (78, 228), (216, 83), (139, 83)]
draw.polygon(points, fill=(247, 239, 245, 255))
image.save(assets / "icon.ico", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
image.save(assets / "icon.png")
