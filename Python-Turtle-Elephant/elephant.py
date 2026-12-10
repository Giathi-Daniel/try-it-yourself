from turtle import *
import math

speed(0)
bgcolor("#2b1b4a")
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


def oval(cx, cy, rx, ry, pen, fill, tilt=0):
    t = math.radians(tilt)
    pts = []
    for k in range(48):
        a = math.radians(k * 7.5)
        x, y = rx * math.cos(a), ry * math.sin(a)
        pts.append((cx + x * math.cos(t) - y * math.sin(t), cy + x * math.sin(t) + y * math.cos(t)))
    shape(pts, pen, fill)


def stroke(points, width, pen):
    pensize(width)
    color(pen)
    penup()
    goto(points[0])
    pendown()
    for p in points[1:]:
        goto(p)


sky = ["#2b1b4a", "#5a2558", "#9c3557", "#d9544a", "#f28c3a", "#f9bf4f"]
for i, c in enumerate(sky):
    top = 320 - i * 70
    shape([(-320, top), (320, top), (320, top - 70), (-320, top - 70)], c, c, 1)

oval(245, -70, 70, 70, "#ffd56b", "#ffd56b")
shape([(-320, -80), (320, -80), (320, -320), (-320, -320)], "#b77a34", "#c58b3a")
shape([(-320, -80), (320, -80), (320, -100), (-320, -100)], "#9c652b", "#a96f30")

stroke([(-235, -90), (-238, -20), (-230, 40)], 14, "#2a1a14")
stroke([(-232, 10), (-270, 60)], 8, "#2a1a14")
stroke([(-232, 20), (-195, 70)], 8, "#2a1a14")
oval(-230, 78, 95, 22, "#1f2a1a", "#2d3b22")
oval(-280, 66, 45, 14, "#1f2a1a", "#2d3b22")
oval(-180, 68, 50, 15, "#1f2a1a", "#2d3b22")

for bx, by in ((-60, 230), (-30, 250), (10, 215)):
    pensize(3)
    color("#2a1a2e")
    penup()
    goto(bx, by)
    seth(60)
    pendown()
    circle(-14, 120)
    seth(60)
    circle(-14, 120)

oval(20, -205, 190, 22, "#8a5f28", "#8a5f28")

far = "#6c6f77"
near = "#8e9199"
edge = "#3b3d43"
for x in (-80, 70):
    stroke([(x, -60), (x - 4, -190)], 48, far)
oval(-10, -40, 140, 98, edge, near)
for x in (-118, 32):
    stroke([(x, -70), (x + 2, -192)], 50, near)
for x in (-118, 32, -84, 66):
    for dx in (-14, 0, 14):
        penup()
        goto(x + dx, -207)
        dot(10, "#e8dfcc")

stroke([(-148, -10), (-168, -80)], 5, edge)
penup()
goto(-170, -88)
dot(16, "#2f3035")

oval(118, 12, 74, 70, edge, near)

pts = [(150, -10), (178, -45), (192, -90), (196, -135), (205, -170), (222, -190)]
for w, i in ((40, 1), (34, 2), (30, 3), (25, 4), (20, 5)):
    stroke(pts[i - 1:i + 1], w, near)
penup()
goto(222, -190)
dot(22, near)
for i in range(1, 5):
    x, y = pts[i]
    stroke([(x - 12, y + 2), (x + 12, y - 2)], 2, "#6c6f77")

stroke([(150, -42), (168, -62), (190, -68), (206, -60)], 12, "#f3ead2")

oval(72, 8, 58, 82, edge, "#9a9ea6", tilt=-8)
oval(76, 6, 40, 62, "#b49ba0", "#b49ba0", tilt=-8)

penup()
goto(138, 30)
dot(14, "#1d1d22")
goto(141, 33)
dot(5, "white")

pensize(3)
color("#7d5527")
for k, gx in enumerate(range(-300, 320, 38)):
    gy = -300 + (k * 37) % 50
    for da, h in ((-28, 18), (-8, 30), (12, 26), (30, 16)):
        penup()
        goto(gx, gy)
        seth(90 + da)
        pendown()
        circle(-90 if da > 0 else 90, h * 1.2)

done()
