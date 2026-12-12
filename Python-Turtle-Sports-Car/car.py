from turtle import *
import math
import random

random.seed(4)
speed(0)
bgcolor("#120c2c")
hideturtle()


def shape(points, pen, fill, width=3):
    pensize(width)
    penup()
    goto(points[0])
    pendown()
    color(pen, fill)
    begin_fill()
    for p in points[1:] + points[:1]:
        goto(p)
    end_fill()


def disc(x, y, r, pen, fill, width=3):
    pensize(width)
    penup()
    goto(x, y - r)
    seth(0)
    pendown()
    color(pen, fill)
    begin_fill()
    circle(r)
    end_fill()


def line(points, width, pen):
    pensize(width)
    color(pen)
    penup()
    goto(points[0])
    pendown()
    for p in points[1:]:
        goto(p)


sky = ["#120c2c", "#2a1050", "#4f1466", "#86206e", "#c2336a", "#f0625a"]
for i, c in enumerate(sky):
    top = 320 - i * 62
    shape([(-320, top), (320, top), (320, top - 62), (-320, top - 62)], c, c, 1)

disc(0, -20, 120, "#ffb347", "#ffb347", 1)
for k in range(6):
    y = -32 - k * 14
    shape([(-130, y), (130, y), (130, y - 4 - k), (-130, y - 4 - k)], "#c2336a", "#c2336a", 1)

x = -320
while x < 320:
    w = random.randint(40, 80)
    h = random.randint(60, 190)
    if -150 < x < 130:
        h = random.randint(30, 70)
    shape([(x, -60), (x + w, -60), (x + w, -60 + h), (x, -60 + h)], "#1a0e2e", "#24123f", 2)
    for wy in range(-48, -60 + h - 12, 18):
        for wx in range(x + 8, x + w - 8, 14):
            if random.random() < 0.35:
                penup()
                goto(wx, wy)
                dot(5, random.choice(["#ffd36b", "#7cf0ff", "#ff7ad9"]))
    x += w + random.randint(2, 10)

shape([(-320, -60), (320, -60), (320, -320), (-320, -320)], "#16121f", "#1d1828")
line([(-320, -60), (320, -60)], 4, "#ff4fd8")
for lx in range(-300, 320, 90):
    line([(lx, -250), (lx + 50, -250)], 6, "#f6e7a1")

for px in (-260, 0, 260):
    line([(px, -60), (px, 120)], 6, "#2c2540")
    line([(px, 120), (px + 30, 128)], 5, "#2c2540")
    for r, c in ((22, "#5a3f2e"), (14, "#b8873e"), (7, "#ffe9a8")):
        penup()
        goto(px + 34, 122)
        dot(r * 2, c)

line([(-200, -175), (205, -175)], 10, "#ff4fd8")
line([(-190, -175), (195, -175)], 4, "#ffc2f2")

for wx in (-128, 128):
    disc(wx, -124, 56, "#06050a", "#06050a", 1)

body = [(-212, -142), (-218, -100), (-206, -84), (-226, -70), (-176, -68), (-150, -70), (-96, -38),
        (-18, -32), (44, -56), (150, -86), (224, -104), (228, -128), (214, -146)]
shape(body, "#0b4f56", "#18b6bf", 4)
shape([(-206, -100), (-170, -96), (210, -112), (222, -118), (220, -126), (-210, -112)], "#0b4f56", "#11939b", 1)

glass = [(-136, -70), (-94, -44), (-22, -38), (30, -60), (-8, -72)]
shape(glass, "#0a1a33", "#1b2f5c", 3)
line([(-104, -60), (-70, -44)], 6, "#4d6fae")
line([(-30, -70), (-30, -40)], 4, "#0b4f56")

line([(-30, -78), (-24, -138)], 3, "#0b4f56")
for k in range(3):
    line([(60 + k * 14, -96), (76 + k * 14, -96)], 4, "#0b4f56")
line([(196, -102), (226, -110)], 7, "#e8fbff")
line([(196, -102), (226, -110)], 3, "#ffffff")
line([(-219, -90), (-210, -76)], 8, "#ff2e4d")

for wx in (-128, 128):
    disc(wx, -124, 46, "#05040a", "#141218", 3)
    disc(wx, -124, 30, "#8a8f99", "#c9ced6", 3)
    for k in range(5):
        a = math.radians(90 + k * 72)
        line([(wx, -124), (wx + 26 * math.cos(a), -124 + 26 * math.sin(a))], 6, "#6c717b")
    disc(wx, -124, 8, "#3a3d44", "#ff4fd8", 2)

done()
