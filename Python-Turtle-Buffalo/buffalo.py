from turtle import *
import math

speed(0)
bgcolor("#5bb3e6")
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


sky = ["#5bb3e6", "#72c0ea", "#8ccdee", "#a8daf2", "#c6e8f6"]
for i, c in enumerate(sky):
    top = 320 - i * 72
    shape([(-320, top), (320, top), (320, top - 72), (-320, top - 72)], c, c, 1)

for cx, cy, s in ((-190, 225, 1.0), (150, 255, 0.8)):
    for dx, dy, r in ((-40, 0, 32), (0, 14, 42), (42, 0, 30), (0, -8, 34)):
        oval(cx + dx * s, cy + dy * s, r * s * 1.3, r * s, "#ffffff", "#ffffff", 0)

oval(-210, -45, 250, 70, "#5d7f48", "#6d9152")
oval(190, -45, 230, 52, "#557744", "#628a4c")
shape([(-320, -45), (320, -45), (320, -320), (-320, -320)], "#b39a55", "#c9b26a")

oval(170, -235, 175, 48, "#2f6f9f", "#3f8fc9")
for rx, ry in ((120, 28), (70, 15)):
    pensize(2)
    color("#8cc6ec")
    oval(170, -235, rx, ry, "#8cc6ec", "#3f8fc9")
for x in (20, 34, 300, 312, 288):
    stroke([(x, -225), (x - 6, -170)], 4, "#4f7a2e")

oval(-40, -200, 175, 20, "#8f7a40", "#8f7a40")

far = "#1e1a18"
near = "#2f2926"
edge = "#120f0d"
for x in (-80, 70):
    stroke([(x, -110), (x + 2, -186)], 34, far)
oval(-15, -85, 135, 82, edge, near)
oval(-88, -52, 70, 66, edge, near)
oval(-15, -85, 131, 78, near, near)
oval(-88, -52, 66, 62, near, near)
for x in (-112, 40):
    stroke([(x, -120), (x - 2, -188)], 38, near)
    oval(x - 2, -196, 22, 9, "#0d0b0a", "#0d0b0a")

stroke([(118, -62), (138, -110), (142, -150)], 6, near)
oval(143, -160, 9, 16, edge, "#120f0d")

oval(-168, -102, 46, 62, edge, near, tilt=25)
oval(-198, -146, 34, 24, edge, "#4d4440", tilt=15)
for dx in (-10, 6):
    penup()
    goto(-200 + dx, -152)
    dot(7, "#0d0b0a")

oval(-120, -82, 30, 14, edge, near, tilt=-30)
oval(-120, -82, 18, 7, "#4a3b33", "#4a3b33", tilt=-30)

back = [(-138, -46), (-116, -56), (-104, -78), (-108, -100), (-98, -112), (-88, -104)]
for w, i in ((22, 1), (19, 2), (16, 3), (13, 4), (9, 5)):
    stroke(back[i - 1:i + 1], w, "#6a5e4e")
horn = [(-182, -50), (-208, -56), (-228, -76), (-234, -102), (-248, -116), (-262, -104), (-264, -84)]
for w, i in ((26, 1), (23, 2), (20, 3), (17, 4), (13, 5), (9, 6)):
    stroke(horn[i - 1:i + 1], w, "#857866" if i < 5 else "#c2b59d")
oval(-160, -44, 42, 15, "#4a4034", "#968871", tilt=-5)

penup()
goto(-176, -92)
dot(11, "#0d0b0a")
goto(-174, -90)
dot(4, "#d8d2c8")

oval(20, 8, 17, 10, "#3b2814", "#6b4a2b", tilt=10)
penup()
goto(4, 14)
dot(14, "#6b4a2b")
stroke([(-2, 14), (-16, 12)], 5, "#e2382a")
penup()
goto(2, 17)
dot(5, "#f3d54a")
stroke([(34, 10), (48, 4)], 5, "#3b2814")
for x in (16, 24):
    stroke([(x, 0), (x + 2, -8)], 2, "#e2382a")

pensize(3)
color("#9a8448")
for k, gx in enumerate(range(-300, 320, 38)):
    gy = -305 + (k * 41) % 40
    if ((gx - 170) / 190) ** 2 + ((gy + 235) / 62) ** 2 < 1:
        continue
    for da, h in ((-28, 16), (-8, 26), (12, 22), (30, 14)):
        penup()
        goto(gx, gy)
        seth(90 + da)
        pendown()
        circle(-90 if da > 0 else 90, h * 1.2)

done()
