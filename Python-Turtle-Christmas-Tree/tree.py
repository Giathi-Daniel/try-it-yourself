from turtle import *
import math
import random

random.seed(7)
speed(0)
bgcolor("#0b1a33")
hideturtle()


def shape(points, pen, fill):
    penup()
    goto(points[0])
    pendown()
    color(pen, fill)
    begin_fill()
    for p in points[1:] + points[:1]:
        goto(p)
    end_fill()


def blob(x, y, r, fill):
    penup()
    goto(x, y - r)
    seth(0)
    pendown()
    color(fill, fill)
    begin_fill()
    circle(r)
    end_fill()


for _ in range(40):
    penup()
    goto(random.randint(-310, 310), random.randint(-60, 310))
    dot(random.choice([3, 4, 5]), "#dfe8ff")

blob(-235, 215, 34, "#f6f1d1")
blob(-220, 225, 30, "#0b1a33")

pensize(1)
shape([(-320, -320), (320, -320), (320, -215), (-320, -215)], "#e8f0ff", "#e8f0ff")
blob(-200, -260, 80, "#e8f0ff")
blob(210, -270, 95, "#e8f0ff")

shape([(-22, -250), (22, -250), (22, -175), (-22, -175)], "#4a2a12", "#6b3e1f")

pensize(4)
tiers = [(-195, 170, 160), (-120, 140, 145), (-50, 110, 130), (15, 80, 120)]
for y, w, h in tiers:
    shape([(-w, y), (w, y), (0, y + h)], "#0f4a22", "#1f7a3a")

pensize(5)
color("#f2c14e")
for y, w, h in tiers:
    penup()
    goto(-w * 0.75, y + h * 0.25)
    seth(-20)
    pendown()
    circle(w * 1.9, 40)

baubles = [(-110, -170, "#e63946"), (60, -160, "#4cc9f0"), (125, -185, "#ffd23f"), (-60, -95, "#ffd23f"),
           (85, -90, "#e63946"), (-15, -140, "#9b5de5"), (-70, -25, "#4cc9f0"), (45, -30, "#9b5de5"),
           (0, 40, "#e63946"), (-40, 60, "#ffd23f"), (35, 70, "#4cc9f0"), (-140, -190, "#9b5de5")]
for x, y, c in baubles:
    penup()
    goto(x, y)
    dot(24, c)
    goto(x - 4, y + 4)
    dot(7, "white")

lights = [(-130, -150), (-80, -120), (-20, -170), (40, -120), (100, -140), (-95, -60), (-30, -75),
          (30, -60), (75, -50), (-55, 10), (5, -5), (55, 15), (-20, 85), (20, 100), (0, 115)]
for x, y in lights:
    penup()
    goto(x, y)
    dot(11, "#ffe680")

shape([(-80, -250), (-20, -250), (-20, -200), (-80, -200)], "#8c1c13", "#c0392b")
shape([(30, -250), (100, -250), (100, -210), (30, -210)], "#123c69", "#1f6fb2")
pensize(6)
color("#ffd23f")
for x0, x1, y0, y1 in ((-80, -20, -250, -200), (30, 100, -250, -210)):
    penup()
    goto((x0 + x1) / 2, y0)
    pendown()
    goto((x0 + x1) / 2, y1)
    penup()
    goto(x0, (y0 + y1) / 2)
    pendown()
    goto(x1, (y0 + y1) / 2)

star = []
for k in range(10):
    r = 44 if k % 2 == 0 else 18
    a = math.radians(90 + k * 36)
    star.append((r * math.cos(a), 148 + r * math.sin(a)))
pensize(3)
shape(star, "#f2b705", "#ffd23f")

penup()
goto(0, 245)
color("white")
write("Merry Christmas", align="center", font=("Arial", 34, "bold"))

colors = ["#ff5d73", "#ffe680", "#7bf1a8"]
for i in range(6):
    for k, (x, y) in enumerate(lights):
        penup()
        goto(x, y)
        dot(12, colors[(i + k) % 3])

done()
