"""Regenerate the Pocket Printer Studio icon. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
s = 1024
im = Image.new("RGBA", (s, s))
mask = Image.new("L", (s, s))
ImageDraw.Draw(mask).rounded_rectangle((36, 36, 988, 988), radius=220, fill=255)
gradient = Image.new("RGBA", (s, s))
pixels = gradient.load()
for y in range(s):
    for x in range(s):
        t = min(1, max(0, (x * .45 + y * .55) / s))
        pixels[x, y] = (int(40 - 19*t), int(107 - 64*t), int(221 - 91*t), 255)
im.paste(gradient, (0, 0), mask)
d = ImageDraw.Draw(im)
d.rounded_rectangle((47, 47, 977, 977), radius=210, outline=(109, 158, 255, 255), width=7)
# Paper above the printer
d.rounded_rectangle((303, 187, 721, 515), radius=32, fill="#ffffff")
d.rounded_rectangle((359, 245, 662, 269), radius=12, fill="#85b8ff")
d.rounded_rectangle((359, 299, 566, 323), radius=12, fill="#85b8ff")
# Printer body and output slot
d.rounded_rectangle((173, 380, 851, 736), radius=86, fill="#dbeaff")
d.rounded_rectangle((190, 389, 834, 693), radius=71, fill="#ffffff")
d.rounded_rectangle((253, 523, 771, 598), radius=30, fill="#173568")
d.ellipse((731, 431, 777, 477), fill="#15b8a6")
# Printed label with simple barcode
d.rounded_rectangle((312, 568, 712, 837), radius=25, fill="#173568")
d.rounded_rectangle((326, 576, 698, 819), radius=20, fill="#ffffff")
x = 366
for width in (17, 9, 23, 12, 9, 20, 10, 25, 12, 15):
    d.rounded_rectangle((x, 631, x+width, 743), radius=3, fill="#173568")
    x += width + 10
d.rounded_rectangle((369, 769, 556, 787), radius=9, fill="#75a7e8")
icon = im.resize((256,256), Image.Resampling.LANCZOS)
icon.save(root / "assets/icon.png")
(root / "assets/icon.rgba").write_bytes(icon.tobytes())
icon.save(root / "assets/icon.ico", sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
