from turtle import *

speed(0)
bgcolor("#123a44")
hideturtle()


def petal(radius, heading, fill):
    penup()
    goto(0, 10)
    seth(heading - 30)
    pendown()
    color("#5a2a0c", fill)
    begin_fill()
    circle(radius, 60)
    left(120)
    circle(radius, 60)
    end_fill()


def blob(x, y, r, pen, fill):
    penup()
    goto(x, y - r)
    seth(0)
    pendown()
    color(pen, fill)
    begin_fill()
    circle(r)
    end_fill()


pensize(3)
for i in range(20):
    petal(265, i * 18, "#b4501a")
for i in range(20):
    petal(220, i * 18 + 9, "#d9741f")

for side in (-1, 1):
    blob(side * 92, 88, 40, "#5a2a0c", "#eaa23c")
    blob(side * 92, 92, 22, "#b8621e", "#b8621e")

blob(0, -5, 120, "#5a2a0c", "#f0b04a")
blob(0, -94, 22, "#5a2a0c", "#f6d9a2")
for side in (-1, 1):
    blob(side * 30, -62, 37, "#f6d9a2", "#fbe6bf")

for side in (-1, 1):
    x = side * 46
    blob(x, 18, 17, "#2b1608", "#2b1608")
    blob(x, 18, 12, "#e2a62a", "#f4c542")
    blob(x, 18, 6, "#120a04", "#120a04")
    penup()
    goto(x + 4, 23)
    dot(6, "white")

pensize(7)
color("#8a3f12")
penup()
goto(-72, 40)
seth(20)
pendown()
circle(-55, 45)
penup()
goto(72, 40)
seth(160)
pendown()
circle(55, 45)

pensize(4)
color("#3a1f10", "#3a1f10")
penup()
goto(-26, -28)
pendown()
begin_fill()
goto(26, -28)
goto(0, -54)
goto(-26, -28)
end_fill()
penup()
goto(-8, -34)
dot(7, "#8a5a3c")

pensize(5)
penup()
goto(0, -54)
pendown()
goto(0, -72)
seth(-90)
circle(18, 110)
penup()
goto(0, -72)
seth(-90)
pendown()
circle(-18, 110)

for side in (-1, 1):
    for dx, dy in ((40, -58), (28, -70), (46, -74)):
        penup()
        goto(side * dx, dy)
        dot(6, "#7a4a26")

pensize(2)
color("#fff3dc")
for side in (-1, 1):
    for angle in (10, 0, -10):
        penup()
        goto(side * 62, -66)
        seth(90 - side * 90 + side * angle)
        pendown()
        forward(80)

pensize(4)
color("#c9782a")
for x in (-14, 0, 14):
    penup()
    goto(x, 92)
    seth(-90)
    pendown()
    forward(22)

done()
