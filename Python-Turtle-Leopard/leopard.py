from turtle import *

speed(0)
bgcolor("#10291f")
hideturtle()


def blob(x, y, r, pen, fill):
    penup()
    goto(x, y - r)
    seth(0)
    pendown()
    color(pen, fill)
    begin_fill()
    circle(r)
    end_fill()


def leaf(x, y, heading, size, fill):
    penup()
    goto(x, y)
    seth(heading - 30)
    pendown()
    color("#0b1f16", fill)
    begin_fill()
    circle(size, 60)
    left(120)
    circle(size, 60)
    end_fill()


def rosette(x, y, s):
    blob(x, y, s * 0.8, "#c98a2e", "#c98a2e")
    pensize(7)
    color("#2a1a0c")
    penup()
    goto(x, y - s)
    seth(0)
    for _ in range(3):
        pendown()
        circle(s, 80)
        penup()
        circle(s, 40)


pensize(2)
leaves = [(-330, 250, -30, 220, "#1f5a3a"), (-330, 60, 10, 200, "#2a7048"), (-330, -150, 35, 230, "#1a4a30"),
          (330, 250, 210, 220, "#2a7048"), (330, 40, 170, 210, "#1f5a3a"), (330, -170, 145, 230, "#2a7048"),
          (-200, -330, 70, 200, "#2a7048"), (200, -330, 110, 200, "#1f5a3a"), (0, -330, 90, 170, "#1a4a30"),
          (-200, 330, -60, 190, "#1a4a30"), (200, 330, 240, 190, "#1f5a3a")]
for x, y, h, s, c in leaves:
    leaf(x, y, h, s, c)

pensize(4)
for side in (-1, 1):
    blob(side * 132, 151, 59, "#2a1a0c", "#3a2614")
    blob(side * 132, 146, 35, "#e9c896", "#e9c896")

blob(0, 14, 173, "#2a1a0c", "#e2a64c")
for side in (-1, 1):
    blob(side * 84, -57, 108, "#e2a64c", "#e2a64c")

spots = [(-57, 130, 20), (0, 151, 18), (57, 130, 20), (-105, 84, 19), (105, 84, 19), (-135, 14, 20),
         (135, 14, 20), (-132, -70, 19), (132, -70, 19), (-84, -132, 16), (84, -132, 16)]
for x, y, s in spots:
    rosette(x, y, s)

for x, y in ((-24, 97), (24, 97), (0, 73), (-40, 65), (40, 65)):
    penup()
    goto(x, y)
    dot(10, "#2a1a0c")

pensize(3)
blob(0, -130, 35, "#e2a64c", "#f4e2c2")
for side in (-1, 1):
    blob(side * 40, -81, 51, "#f4e2c2", "#f7ead3")

for side in (-1, 1):
    x = side * 68
    blob(x, 27, 26, "#120a04", "#120a04")
    blob(x, 27, 19, "#b7c93f", "#c9d84e")
    blob(x, 27, 9, "#0b0603", "#0b0603")
    penup()
    goto(x + 5, 34)
    dot(8, "white")

pensize(8)
color("#1a1006")
for side in (-1, 1):
    penup()
    goto(side * 46, 11)
    seth(-90 + side * 15)
    pendown()
    circle(side * 81, 35)

pensize(4)
color("#7a3c34", "#d98b7f")
penup()
goto(-32, -40)
pendown()
begin_fill()
goto(32, -40)
goto(0, -73)
goto(-32, -40)
end_fill()

pensize(6)
color("#1a1006")
penup()
goto(0, -73)
pendown()
goto(0, -97)
for side in (-1, 1):
    penup()
    goto(0, -97)
    seth(-90)
    pendown()
    circle(side * 24, 110)

for side in (-1, 1):
    for dx, dy in ((54, -76), (38, -92), (62, -97), (73, -81)):
        penup()
        goto(side * dx, dy)
        dot(6, "#3a2614")

pensize(2)
color("#ffffff")
for side in (-1, 1):
    for angle in (12, 2, -8):
        penup()
        goto(side * 86, -86)
        seth(90 - side * 90 + side * angle)
        pendown()
        forward(115)

done()
