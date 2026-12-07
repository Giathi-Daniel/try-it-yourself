#include <math.h>
#include <stdio.h>
#include <unistd.h>

#define W 160
#define H 160
#define SS 3
#define EDGE 4.0

enum { PETAL, DISC, ARC, LINE, TRI };

typedef struct {
    int kind;
    double v[7];
    unsigned fill, pen;
} Shape;

static Shape shapes[128];
static int count;
static unsigned img[H][W];

static void add(int kind, unsigned fill, unsigned pen, double a, double b, double c,
                double d, double e, double f, double g) {
    Shape s = { kind, { a, b, c, d, e, f, g }, fill, pen };
    shapes[count++] = s;
}

static void petal(double r, double heading, unsigned fill) {
    double h1 = (heading + 60) * M_PI / 180, h2 = (heading - 60) * M_PI / 180;
    add(PETAL, fill, 0x5a2a0c, r * cos(h1), 10 + r * sin(h1), r * cos(h2), 10 + r * sin(h2), r, 0, 0);
}

static void disc(double x, double y, double r, unsigned pen, unsigned fill) {
    add(DISC, fill, pen, x, y, r, 0, 0, 0, 0);
}

static void arc(double x, double y, double r, double from, double to, double w, unsigned c) {
    add(ARC, c, c, x, y, r, from, to, w, 0);
}

static void line(double x1, double y1, double x2, double y2, double w, unsigned c) {
    add(LINE, c, c, x1, y1, x2, y2, w, 0, 0);
}

static int hit(const Shape *s, double x, double y) {
    const double *v = s->v;
    if (s->kind == PETAL) {
        double d1 = hypot(x - v[0], y - v[1]), d2 = hypot(x - v[2], y - v[3]);
        if (d1 > v[4] || d2 > v[4]) return 0;
        return (v[4] - d1 < EDGE || v[4] - d2 < EDGE) ? 2 : 1;
    }
    if (s->kind == DISC) {
        double d = hypot(x - v[0], y - v[1]);
        if (d > v[2]) return 0;
        return v[2] - d < EDGE ? 2 : 1;
    }
    if (s->kind == ARC) {
        double d = hypot(x - v[0], y - v[1]);
        double a = atan2(y - v[1], x - v[0]) * 180 / M_PI;
        if (a < 0) a += 360;
        return fabs(d - v[2]) < v[5] / 2 && a >= v[3] && a <= v[4] ? 2 : 0;
    }
    if (s->kind == LINE) {
        double dx = v[2] - v[0], dy = v[3] - v[1];
        double t = ((x - v[0]) * dx + (y - v[1]) * dy) / (dx * dx + dy * dy);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        return hypot(x - v[0] - t * dx, y - v[1] - t * dy) < v[4] / 2 ? 2 : 0;
    }
    double a = (v[2] - v[0]) * (y - v[1]) - (v[3] - v[1]) * (x - v[0]);
    double b = (v[4] - v[2]) * (y - v[3]) - (v[5] - v[3]) * (x - v[2]);
    double c = (v[0] - v[4]) * (y - v[5]) - (v[1] - v[5]) * (x - v[4]);
    return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0);
}

static void render(int n) {
    for (int py = 0; py < H; py++) {
        for (int px = 0; px < W; px++) {
            unsigned r = 0, g = 0, b = 0;
            for (int sy = 0; sy < SS; sy++) {
                for (int sx = 0; sx < SS; sx++) {
                    double x = ((px + (sx + 0.5) / SS) / W - 0.5) * 640;
                    double y = (0.5 - (py + (sy + 0.5) / SS) / H) * 640;
                    unsigned c = 0x123a44;
                    for (int k = 0; k < n; k++) {
                        int h = hit(&shapes[k], x, y);
                        if (h) c = h == 2 ? shapes[k].pen : shapes[k].fill;
                    }
                    r += c >> 16;
                    g += (c >> 8) & 255;
                    b += c & 255;
                }
            }
            int m = SS * SS;
            img[py][px] = (r / m) << 16 | (g / m) << 8 | (b / m);
        }
    }
}

static void show(void) {
    printf("\x1b[H");
    for (int y = 0; y < H; y += 2) {
        for (int x = 0; x < W; x++) {
            unsigned t = img[y][x], u = img[y + 1][x];
            printf("\x1b[38;2;%u;%u;%um\x1b[48;2;%u;%u;%um▀",
                   t >> 16, (t >> 8) & 255, t & 255, u >> 16, (u >> 8) & 255, u & 255);
        }
        printf("\x1b[0m\n");
    }
    fflush(stdout);
}

int main(void) {
    for (int i = 0; i < 20; i++) petal(265, i * 18, 0xb4501a);
    for (int i = 0; i < 20; i++) petal(220, i * 18 + 9, 0xd9741f);

    for (int side = -1; side <= 1; side += 2) {
        disc(side * 92, 88, 40, 0x5a2a0c, 0xeaa23c);
        disc(side * 92, 92, 22, 0xb8621e, 0xb8621e);
    }
    disc(0, -5, 120, 0x5a2a0c, 0xf0b04a);
    disc(0, -94, 22, 0x5a2a0c, 0xf6d9a2);
    for (int side = -1; side <= 1; side += 2) disc(side * 30, -62, 37, 0xf6d9a2, 0xfbe6bf);

    for (int side = -1; side <= 1; side += 2) {
        double x = side * 46;
        disc(x, 18, 17, 0x2b1608, 0x2b1608);
        disc(x, 18, 12, 0xe2a62a, 0xf4c542);
        disc(x, 18, 7, 0x120a04, 0x120a04);
        disc(x + 4, 23, 3, 0xffffff, 0xffffff);
    }

    arc(-53, -12, 55, 65, 110, 8, 0x8a3f12);
    arc(53, -12, 55, 70, 115, 8, 0x8a3f12);

    add(TRI, 0x3a1f10, 0x3a1f10, -26, -28, 26, -28, 0, -54, 0);
    disc(-8, -34, 3.5, 0x8a5a3c, 0x8a5a3c);
    line(0, -54, 0, -72, 6, 0x3a1f10);
    arc(18, -72, 18, 180, 290, 6, 0x3a1f10);
    arc(-18, -72, 18, 250, 360, 6, 0x3a1f10);

    for (int side = -1; side <= 1; side += 2) {
        disc(side * 40, -58, 3, 0x7a4a26, 0x7a4a26);
        disc(side * 28, -70, 3, 0x7a4a26, 0x7a4a26);
        disc(side * 46, -74, 3, 0x7a4a26, 0x7a4a26);
        for (int a = -10; a <= 10; a += 10) {
            double t = (side < 0 ? 180 - a : a) * M_PI / 180;
            line(side * 62, -66, side * 62 + 80 * cos(t), -66 + 80 * sin(t), 3, 0xfff3dc);
        }
    }
    for (int x = -14; x <= 14; x += 14) line(x, 92, x, 70, 5, 0xc9782a);

    printf("\x1b[2J\x1b[?25l");
    for (int n = 1; n <= count; n++) {
        render(n);
        show();
        usleep(45000);
    }
    printf("\x1b[?25h");
    return 0;
}
