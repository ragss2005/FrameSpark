import sys
from PIL import Image

img = Image.open(sys.argv[1])
img = img.convert("RGBA")
colors = img.getcolors(maxcolors=1000000)

transparent_pixels = 0
white_pixels = 0
black_pixels = 0
total_pixels = img.width * img.height

if colors:
    for count, color in colors:
        if color[3] == 0:
            transparent_pixels += count
        elif color[0] > 240 and color[1] > 240 and color[2] > 240:
            white_pixels += count
        elif color[0] < 15 and color[1] < 15 and color[2] < 15:
            black_pixels += count

print(f"Total: {total_pixels}, Transparent: {transparent_pixels}, White: {white_pixels}, Black: {black_pixels}")
