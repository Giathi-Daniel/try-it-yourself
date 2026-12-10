from turtle import *
import math

speed(0)
bgcolor("#34407e")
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


def arc(x, y, heading, radius, extent, width, pen):
    pensize(width)
    color(pen)
    penup()
    goto(x, y)
    seth(heading)
    pendown()
    circle(radius, extent)


sky = ["#34407e", "#5a5a9c", "#8f72a8", "#c98fae", "#f0b0a0", "#fbd2a8"]
for i, c in enumerate(sky):
    top = 320 - i * 60
    shape([(-320, top), (320, top), (320, top - 60), (-320, top - 60)], c, c, 1)

oval(-215, -40, 62, 62, "#ffe2a0", "#ffe2a0")
shape([(-260, -40), (-40, 190), (40, 120), (90, 150), (300, -40)], "#5c5f8f", "#6a6e9e")
shape([(-95, 133), (-40, 190), (5, 145), (-20, 150), (-45, 132), (-70, 145)], "#c9cbe0", "#f3f1f8")
shape([(40, 120), (90, 150), (115, 125), (95, 128), (75, 118)], "#c9cbe0", "#f3f1f8")

for y, rx, c in ((-20, 330, "#d8c3d6"), (-5, 260, "#e6d4de"), (10, 180, "#eedfe4")):
    oval(-30, y, rx, 16, c, c)

shape([(-320, -40), (320, -40), (320, -320), (-320, -320)], "#8c6c4e", "#a3805c")
for x, s in ((-280, 0.6), (260, 0.75), (-150, 0.45)):
    stroke([(x, -40), (x, -40 + 45 * s)], 4, "#4a3a3a")
    oval(x, -40 + 50 * s, 48 * s, 10 * s, "#4a3a3a", "#4a3a3a")

oval(20, -195, 200, 20, "#73563d", "#73563d")

far = "#5f5b58"
near = "#7f7a76"
edge = "#2e2b29"
for x in (-80, 80):
    stroke([(x, -110), (x + 3, -182)], 42, far)
oval(-5, -75, 150, 86, edge, near)
oval(75, -45, 72, 62, edge, near)
oval(-5, -75, 146, 82, near, near)
oval(75, -45, 68, 58, near, near)
for x in (-110, 50):
    stroke([(x, -120), (x + 2, -186)], 46, near)
    for dx in (-14, 0, 14):
        penup()
        goto(x + dx, -205)
        dot(10, "#d9d2c6")

arc(40, 10, -100, 90, 55, 4, "#5e5a57")
arc(-90, 0, -80, -95, 50, 4, "#5e5a57")
arc(-40, -150, 10, 120, 35, 3, "#5e5a57")
stroke([(-150, -40), (-166, -92)], 6, edge)
oval(-168, -100, 6, 11, edge, edge)

oval(160, -78, 74, 46, edge, near, tilt=-22)
oval(212, -104, 36, 30, edge, "#8b8581")
stroke([(222, -118), (240, -116)], 4, edge)

shape([(186, -76), (234, -92), (236, -62), (228, -32), (212, -8), (196, 6), (202, -26), (198, -54)], "#5c5448", "#bfb29e")
shape([(156, -58), (180, -66), (186, -26), (170, -46)], "#5c5448", "#a89c88")

for x, t in ((112, -18), (130, -10)):
    oval(x, -18, 11, 24, edge, near, tilt=t)
    oval(x, -14, 5, 14, "#9a8f8f", "#9a8f8f", tilt=t)

penup()
goto(158, -64)
dot(11, "#141211")
goto(160, -62)
dot(4, "#d8d2c8")

pensize(3)
color("#6e5238")
for k, gx in enumerate(range(-300, 320, 38)):
    gy = -305 + (k * 29) % 45
    for da, h in ((-28, 16), (-8, 26), (12, 22), (30, 14)):
        penup()
        goto(gx, gy)
        seth(90 + da)
        pendown()
        circle(-90 if da > 0 else 90, h * 1.2)

done()
