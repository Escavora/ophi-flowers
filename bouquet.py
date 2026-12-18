#!/usr/bin/env python3
"""
bouquet.py - procedural point-cloud bouquet (pink lilies, roses, blue butterfly).

Everything is generated from maths: petals are parametric sheets, flowers sit
on a dome (Fibonacci layout), the wrapping paper is a pleated cone. The scene
is a few hundred thousand coloured points, rendered with a software z-buffer
into a low-resolution cell grid (the blocky "mosaic" look) and piped to ffmpeg.

Usage
  python bouquet.py                          # -> output/bouquet.mp4  (720x1280, 15 s, 30 fps)
  python bouquet.py --stills 0.5,3,7,14      # PNG previews -> output/stills/
  python bouquet.py --panel                  # add a typing "code" panel below the bouquet
  python bouquet.py --cell 3 --spacing 0.026 # finer mosaic, denser points (slower)

Needs: numpy, Pillow, opencv-python and ffmpeg on PATH.
"""
from __future__ import annotations

import argparse
import math
import re
import subprocess
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TAU = math.tau
GOLDEN = math.pi * (3.0 - math.sqrt(5.0))
HERE = Path(__file__).resolve().parent

# ----------------------------------------------------------------- settings
DURATION = 15.0          # seconds
FPS = 30
OUT_W, OUT_H = 720, 1280
PANEL_H = 496            # height of the optional code panel (px)
CELL = 4                 # px per mosaic cell
SPACING = 0.032          # world distance between surface samples (smaller = denser)
SEED = 7
DENSITY = 1.35           # extra sampling density on flower petals (less streaking when zoomed)

Y_BOT, Y_RIM = -3.5, 0.35                    # wrapping paper: bottom and rim height
DOME_C = np.array([0.0, 0.20, 0.0], np.float32)   # centre of the flower dome
DOME_R = 2.25                                      # dome radius
LIGHT = np.array([-0.35, 0.55, 0.76], np.float32)  # light direction (camera space)
LIGHT /= np.linalg.norm(LIGHT)


# ------------------------------------------------------------------ helpers
def hexrgb(h: str) -> np.ndarray:
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0


def smoothstep(a, b, x):
    t = np.clip((np.asarray(x, np.float32) - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mix(a, b, t):
    t = np.asarray(t, np.float32)[..., None]
    return np.asarray(a, np.float32) * (1.0 - t) + np.asarray(b, np.float32) * t


def unit(v):
    v = np.asarray(v, np.float32)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def hash2(a, b, seed=0.0):
    """Deterministic pseudo-random numbers in [0, 1) from two number grids."""
    x = np.sin(np.asarray(a, np.float64) * 12.9898 + np.asarray(b, np.float64) * 78.233
               + seed * 37.719) * 43758.5453
    return (x - np.floor(x)).astype(np.float32)


def cumint(y, x):
    return np.concatenate([[0.0], np.cumsum(0.5 * (y[1:] + y[:-1]) * np.diff(x))])


def fib_sphere(n):
    i = np.arange(n) + 0.5
    phi = np.arccos(1.0 - 2.0 * i / n)
    th = GOLDEN * i
    return np.stack([np.sin(phi) * np.cos(th), np.cos(phi), np.sin(phi) * np.sin(th)], -1).astype(np.float32)


def flower_frame(axis, spin=0.0):
    """Orthonormal frame (e1, e2, axis) around a flower axis."""
    ax = unit(axis)
    ref = np.array([0, 0, 1], np.float32) if abs(ax[2]) < 0.9 else np.array([1, 0, 0], np.float32)
    e1 = unit(np.cross(ref, ax))
    e2 = np.cross(ax, e1)
    c, s = math.cos(spin), math.sin(spin)
    return c * e1 + s * e2, -s * e1 + c * e2, ax


def sheet_normals(grid):
    """Normals of a parametric sheet given as a (rows, cols, 3) grid of points."""
    ds = np.gradient(grid, axis=0)
    du = np.gradient(grid, axis=1)
    return unit(np.cross(ds, du))


def tube(path, radius, ring=4):
    """Thin tube around a polyline. Returns ((m, ring, 3) positions, normals)."""
    T = unit(np.gradient(path, axis=0))
    ref = np.where(np.abs(T[:, 1:2]) < 0.9, np.array([[0, 1, 0]], np.float32),
                   np.array([[1, 0, 0]], np.float32))
    p1 = unit(np.cross(T, ref))
    p2 = np.cross(T, p1)
    ang = np.arange(ring) * TAU / ring
    dirs = np.cos(ang)[None, :, None] * p1[:, None, :] + np.sin(ang)[None, :, None] * p2[:, None, :]
    return path[:, None, :] + dirs * radius, dirs


def ellipsoid(center, T, a, b, n):
    T = unit(T)
    ref = np.array([0, 1, 0], np.float32) if abs(T[1]) < 0.9 else np.array([1, 0, 0], np.float32)
    p1 = unit(np.cross(T, ref))
    p2 = np.cross(T, p1)
    d = fib_sphere(n)
    pos = center + T * (a * d[:, :1]) + p1 * (b * d[:, 1:2]) + p2 * (b * d[:, 2:3])
    nrm = unit(T * (d[:, :1] / a) + p1 * (d[:, 1:2] / b) + p2 * (d[:, 2:3] / b))
    return pos, nrm


# ------------------------------------------------------------ point storage
class Points:
    """Growing list of surface samples: position, normal, colour, gloss, glitter."""

    def __init__(self, rng):
        self.rng = rng
        self.p, self.n, self.c, self.g, self.s = [], [], [], [], []

    def add(self, pos, nrm, col, gloss=0.0, glitter=0.04):
        pos = np.asarray(pos, np.float32).reshape(-1, 3)
        k = len(pos)
        if k == 0:
            return
        self.p.append(pos)
        self.n.append(np.broadcast_to(np.asarray(nrm, np.float32).reshape(-1, 3), (k, 3)).copy())
        self.c.append(np.broadcast_to(np.asarray(col, np.float32).reshape(-1, 3), (k, 3)).copy())
        self.g.append(np.broadcast_to(np.asarray(gloss, np.float32).reshape(-1), (k,)).copy())
        sp = np.where(self.rng.random(k) < glitter, self.rng.random(k), -1.0).astype(np.float32)
        self.s.append(sp)

    def arrays(self):
        return (np.concatenate(self.p), np.concatenate(self.n), np.concatenate(self.c),
                np.concatenate(self.g), np.concatenate(self.s))


# ------------------------------------------------------------ wrapping paper
PAPER_DARK = hexrgb("#d4527a")
PAPER_LIGHT = hexrgb("#ffb6cc")
RIBBON = hexrgb("#ffffff") * 1.6     # >1 so it still reads white when shaded
CONE_T = np.array([0.0, 0.03, 0.08, 0.14, 0.35, 0.65, 1.0])
CONE_R = np.array([0.55, 0.40, 0.33, 0.37, 0.78, 1.50, 2.28])


def cone_radius(a, t, corners, turn, amp):
    """Radius of the pleated cone at angle a and height fraction t (+ the fold wave)."""
    base = np.interp(t, CONE_T, CONE_R)
    wave = np.abs(2.0 * ((a / TAU * corners + turn) % 1.0) - 1.0)      # triangular folds
    return base * (1.0 + amp * smoothstep(0.08, 0.8, t) * (wave - 0.5)), wave


def cone_surface(a, t, corners, turn, amp, offset):
    def S(a_, t_):
        r, _ = cone_radius(a_, t_, corners, turn, amp)
        r = r + offset
        return np.stack([r * np.cos(a_), Y_BOT + (Y_RIM - Y_BOT) * t_, r * np.sin(a_)], -1)

    e = 1e-3
    pos = S(a, t)
    n = unit(np.cross(S(a, t + e) - S(a, t - e), S(a + e, t) - S(a - e, t)))
    return pos, n, cone_radius(a, t, corners, turn, amp)[1]


def paper_paint(t, wave):
    tone = np.clip(0.55 + 0.32 * (wave - 0.5) + 0.30 * smoothstep(0.25, 1.0, t), 0, 1)
    ao = 0.72 + 0.28 * float(smoothstep(0.0, 0.30, t))
    return mix(PAPER_DARK, PAPER_LIGHT, tone) * ao


def cone_rows(P, ts, spacing, corners, turn, amp, offset, paint, gloss, jagged):
    for j, t in enumerate(ts):
        r0 = float(np.interp(t, CONE_T, CONE_R)) + offset
        n = max(16, int(TAU * r0 / spacing))
        a = (np.arange(n) + 0.5 * (j % 2)) * (TAU / n)
        tt = np.full(n, t)
        pos, nrm, wave = cone_surface(a, tt, corners, turn, amp, offset)
        col = paint(t, wave)
        if jagged:                                   # ragged paper edge at the rim
            keep = t <= 1.0 - 0.10 * (1.0 - wave) ** 1.5
            pos, nrm, col = pos[keep], nrm[keep], col[keep]
        P.add(pos, nrm, col, gloss=gloss)


def build_paper(P, spacing):
    ts = np.linspace(0.0, 1.0, int(4.4 / spacing))
    cone_rows(P, ts, spacing, 6, 0.15, 0.11, 0.0, paper_paint, 0.25, True)
    # inner lining, so the rim never shows a hole
    cone_rows(P, ts[::2], spacing * 1.4, 6, 0.15, 0.11, -0.05,
              lambda t, w: np.broadcast_to(PAPER_DARK * 0.55, (len(w), 3)), 0.0, True)
    # ribbon band around the neck
    band = np.linspace(0.096, 0.138, max(4, int(0.042 * 4.4 / spacing)))
    cone_rows(P, band, spacing, 1, 0.0, 0.0, 0.035,
              lambda t, w: np.broadcast_to(RIBBON, (len(w), 3)), 0.35, False)


def build_bow(P, spacing):
    t, a = 0.117, math.pi / 2 - 0.35
    r = float(np.interp(t, CONE_T, CONE_R)) + 0.06
    B = np.array([r * math.cos(a), Y_BOT + (Y_RIM - Y_BOT) * t, r * math.sin(a)], np.float32)
    ex = np.array([-math.sin(a), 0, math.cos(a)], np.float32)      # around the cone
    ey = np.array([0, 1, 0], np.float32)                           # up
    ez = np.array([math.cos(a), 0, math.sin(a)], np.float32)       # outwards
    tilt = 0.45
    for side in (-1, 1):
        out = side * ex * math.cos(tilt) + ey * math.sin(tilt)
        perp = -side * ex * math.sin(tilt) + ey * math.cos(tilt)
        rx, ry = 0.27, 0.15
        centre = B + out * rx
        th = np.linspace(0, TAU, int(TAU * 0.2 / spacing) + 6)[:, None]
        k = np.linspace(1.0, 0.62, 5)[None, :]
        pos = (centre + out * (rx * k * np.cos(th))[..., None] + perp * (ry * k * np.sin(th))[..., None]
               + ez * (0.06 * (1.0 + np.cos(th)) * 0.5)[..., None])
        P.add(pos, sheet_normals(pos), RIBBON * (0.85 + 0.15 * k.repeat(len(th), 0))[..., None], gloss=0.35)
        # tail
        s = np.linspace(0, 1, int(0.7 / spacing))[:, None]
        w = np.linspace(-1, 1, 4)[None, :]
        c = B + ey * (-0.72 * s) + ex * (side * 0.30 * s ** 1.6) + ez * (0.10 * s)
        g = c[:, None, :] + ex * (0.05 * w)[..., None]
        P.add(g, sheet_normals(g), RIBBON, gloss=0.35)
    pos, nrm = ellipsoid(B, ex, 0.07, 0.07, 80)
    P.add(pos, nrm, RIBBON, gloss=0.35)


# ------------------------------------------------------------------- lilies
LILY_PINK = hexrgb("#e2418c")
LILY_DEEP = hexrgb("#b8156a")
LILY_PALE = hexrgb("#fbd3e3")
LILY_SPOT = hexrgb("#7d0f4a")
LILY_STAR = hexrgb("#f7f3d0")
LILY_THROAT = hexrgb("#cfe39a")
FILAMENT = hexrgb("#ecf0c8")
ANTHER = hexrgb("#e8651a")
ANTHER_DK = hexrgb("#8a3510")
STIGMA = hexrgb("#e9a9c2")


# [panel:start]
def build_lily(P, origin, axis, spin, size, spacing, rng):
    """Star-gazer lily: 6 recurved tepals, speckles, stamens with orange anthers."""
    e1, e2, ax = flower_frame(axis, spin)
    for k in range(6):
        inner = k % 2
        phi = k * TAU / 6 + 0.08 * rng.standard_normal()
        rh = math.cos(phi) * e1 + math.sin(phi) * e2          # radial direction
        wh = -math.sin(phi) * e1 + math.cos(phi) * e2         # across the tepal
        wmax = size * (0.30 if inner else 0.24)
        ns, nu = int(1.4 * size / spacing * DENSITY) + 2, int(2 * wmax / spacing * DENSITY) + 3
        s, u = np.linspace(0.02, 1.0, ns), np.linspace(-1.0, 1.0, nu)
        alpha = np.radians(26 + rng.uniform(-8, 8) + 94 * s ** 1.25)   # rises, then recurves
        centre = (origin + (1.15 * size * cumint(np.cos(alpha), s))[:, None] * ax
                  + (1.15 * size * cumint(np.sin(alpha), s))[:, None] * rh)
        width = wmax * np.sin(np.pi * s ** 0.8) ** 0.7                  # lance shape
        face = np.sin(alpha)[:, None] * ax - np.cos(alpha)[:, None] * rh
        cup = 0.20 * width[:, None] * u[None] ** 2 + 0.02 * size * np.sin(16 * s + k)[:, None] * u[None] ** 2
        grid = centre[:, None, :] + (width[:, None] * u[None])[..., None] * wh + cup[..., None] * face[:, None, :]

        S, U = np.meshgrid(s, u, indexing="ij")
        au = np.abs(U)
        col = mix(LILY_PINK, LILY_PALE, smoothstep(0.55, 1.0, au) * 0.85)
        col = mix(col, LILY_PALE, smoothstep(0.88, 1.0, S) * 0.35)
        rib = (1 - smoothstep(0.0, 0.22, au)) * smoothstep(0.08, 0.25, S) * (1 - smoothstep(0.7, 0.95, S))
        col = mix(col, LILY_DEEP, rib * 0.8)
        dots = (hash2(np.floor(S * 28), np.floor(U * 8) + k * 11) < 0.20) & (S > 0.14) & (S < 0.68) & (au < 0.78)
        col = np.where(dots[..., None], LILY_SPOT, col)
        star = 1 - smoothstep(0.05, 0.30, S)
        col = mix(col, mix(LILY_THROAT, LILY_STAR, smoothstep(0.0, 0.15, S)), star)
        col = col * (0.75 + 0.25 * smoothstep(0.0, 0.4, S))[..., None]
        P.add(grid, sheet_normals(grid), col, gloss=0.5, glitter=0.07)

    for m in range(6):                                      # stamens
        phi = m * TAU / 6 + 0.5
        rh = math.cos(phi) * e1 + math.sin(phi) * e2
        s = np.linspace(0, 1, int(0.9 * size / spacing) + 3)[:, None]
        path = (origin + ax * (0.08 * size + 0.78 * size * s * (1 - 0.25 * s))
                + rh * (0.04 * size + 0.36 * size * s ** 1.8 * (0.85 + 0.3 * rng.random())))
        pos, nrm = tube(path, 0.012 * size, 4)
        P.add(pos, nrm, FILAMENT, gloss=0.1, glitter=0.0)
        tan = path[-1] - path[-4]
        pos, nrm = ellipsoid(path[-1], tan, 0.11 * size, 0.034 * size, 70)
        col = np.where(rng.random((70, 1)) < 0.25, ANTHER_DK, ANTHER)
        P.add(pos, nrm, col, gloss=0.2, glitter=0.0)
    rh = math.cos(rng.uniform(0, TAU)) * e1 + math.sin(rng.uniform(0, TAU)) * e2
    s = np.linspace(0, 1, int(1.0 * size / spacing) + 3)[:, None]
    path = origin + ax * (0.1 * size + 0.95 * size * s) + rh * (0.22 * size * s ** 2)
    pos, nrm = tube(path, 0.017 * size, 5)
    P.add(pos, nrm, LILY_THROAT, gloss=0.1, glitter=0.0)
    pos, nrm = ellipsoid(path[-1], path[-1] - path[-3], 0.05 * size, 0.045 * size, 50)
    P.add(pos, nrm, STIGMA, gloss=0.2, glitter=0.0)


# ------------------------------------------------------------------- roses
ROSE_PALETTES = [
    (hexrgb("#7d2c47"), hexrgb("#d98a9a")),    # dusty rose
    (hexrgb("#8a7a52"), hexrgb("#dfcda4")),    # cream / beige
    (hexrgb("#6b2038"), hexrgb("#c26a78")),    # deep mauve
]


def build_rose(P, origin, axis, spin, size, palette, spacing):
    """Rose: 17 curved petals laid at the golden angle, tight in the middle."""
    dark, light = palette
    e1, e2, ax = flower_frame(axis, spin)
    petals, ks = 17, size / 0.5
    for k in range(petals):
        q = k / (petals - 1)
        reach = size * (0.95 + 0.22 * q)
        span = 1.35 - 0.50 * q
        lean = math.radians(3 + 62 * q ** 1.15)               # outer petals open up
        rmax = ks * (0.035 + 0.11 * q) + reach * math.sin(lean) * 1.08
        ns = max(6, int(0.85 * reach / spacing * DENSITY))
        nu = max(6, int(rmax * span / spacing * DENSITY) + 1)
        s = np.linspace(0.22, 1.0, ns)[:, None]
        u = np.linspace(-1.0, 1.0, nu)[None, :]
        curl = 0.55 * q * smoothstep(0.62, 1.0, s)             # lip rolls outwards
        edge = 1.0 - 0.20 * np.abs(u) ** 2.6
        radius = ks * (0.035 + 0.11 * q) + reach * s * edge * math.sin(lean) + 0.10 * reach * curl
        height = 0.62 * reach * s * edge * math.cos(lean) * (1 - 0.12 * q) - 0.12 * reach * curl + 0.03 * ks
        ang = GOLDEN * k + u * span
        grid = (origin + (radius * np.cos(ang))[..., None] * e1 + (radius * np.sin(ang))[..., None] * e2
                + height[..., None] * ax)
        tone = np.clip(smoothstep(0.55, 1.0, s) * 0.9 + 0.1 * q, 0, 1) + 0 * u
        ao = (0.55 + 0.45 * smoothstep(0.0, 0.8, (s - 0.22) / 0.78 * (0.4 + 0.6 * q) + 0 * u)) * (1 - 0.12 * np.abs(u) ** 3)
        P.add(grid, sheet_normals(grid), mix(dark, light, tone) * ao[..., None], gloss=0.3, glitter=0.03)
# [panel:end]


LEAF_DK, LEAF_LT = hexrgb("#234d2c"), hexrgb("#5a9448")


def build_leaf(P, o, d, length, spacing):
    s = np.linspace(0.0, 1.0, int(length / spacing) + 2)[:, None]
    wdir = unit(np.cross(d, np.array([0, 1, 0], np.float32)) + 1e-4)
    cen = o + d * (length * s) + np.array([0, -1, 0], np.float32) * (0.25 * length * s ** 2)
    width = 0.20 * length * np.sin(np.pi * s ** 0.9) + 0.004
    u = np.linspace(-1, 1, max(4, int(0.4 * length / spacing)))[None, :]
    g = cen[:, None, :] + (width * u)[..., None] * wdir
    col = mix(LEAF_DK, LEAF_LT, np.clip(0.3 + 0.5 * s + 0 * u, 0, 1) * (1 - 0.5 * np.abs(u)))
    P.add(g, sheet_normals(g), col, gloss=0.2, glitter=0.0)


# ------------------------------------------------------------------- scene
class Scene:
    pass


def build_scene(spacing, seed=SEED):
    rng = np.random.default_rng(seed)
    P = Points(rng)
    build_paper(P, spacing)
    build_bow(P, spacing)

    n_fl, theta_max = 48, math.radians(86)
    lilies = []
    for i in range(n_fl):
        cth = 1 - (i + 0.5) / n_fl * (1 - math.cos(theta_max))
        sth, ph = math.sqrt(1 - cth * cth), i * GOLDEN
        d = np.array([sth * math.cos(ph), cth, sth * math.sin(ph)], np.float32)
        d = unit(d + 0.10 * rng.standard_normal(3).astype(np.float32))
        origin = DOME_C + d * DOME_R
        spin = rng.uniform(0, TAU)
        if i % 4 == 1:
            lilies.append((origin, d))
            build_lily(P, origin, d, spin, rng.uniform(0.95, 1.08), spacing, rng)
        else:
            pal = ROSE_PALETTES[int(rng.choice(3, p=[0.5, 0.28, 0.22]))]
            build_rose(P, origin, d, spin, rng.uniform(0.50, 0.58), pal, spacing)

    for i in range(34):                                     # leaves between the flowers
        cth = 1 - (i + 0.5) / 34 * (1 - math.cos(math.radians(88)))
        sth, ph = math.sqrt(1 - cth * cth), i * GOLDEN * 1.7 + 0.4
        d = np.array([sth * math.cos(ph), cth, sth * math.sin(ph)], np.float32)
        tang = unit(np.cross(d, np.array([0, 1, 0], np.float32)) + 1e-4)
        build_leaf(P, DOME_C + d * DOME_R * 0.97, unit(d + 0.7 * tang), rng.uniform(0.55, 0.8), spacing)

    # dark filler under the flowers so no gaps show black
    m = int(2 * math.pi * DOME_R ** 2 * 1.0 / 0.05 ** 2 * 0.5)
    dirs = fib_sphere(m)
    dirs = dirs[dirs[:, 1] > math.cos(math.radians(92))]
    colr = mix(hexrgb("#4a1c2c"), hexrgb("#1f3d26"), (rng.random(len(dirs)) < 0.35).astype(np.float32))
    P.add(DOME_C + dirs * DOME_R * 0.93, dirs, colr, gloss=0.0, glitter=0.0)

    sc = Scene()
    # zoom target: the lily facing the camera most (front, slightly up)
    face = [float(d[1]) - 0.5 * abs(float(d[0])) - (5.0 if d[2] < 0.3 else 0.0) for o, d in lilies]
    o, d = lilies[int(np.argmax(face))]
    sc.zoom_target = (o + d * 0.45).astype(np.float32)
    sc.zoom_pitch = float(math.asin(np.clip(d[1], -1, 1))) * 0.85
    sc.final, sc.nrm, sc.col, sc.gloss, sc.spark = P.arrays()
    N = len(sc.final)
    y = sc.final[:, 1]
    rank = (y - y.min()) / (y.max() - y.min())
    sc.T = (0.30 + 3.5 * rank ** 0.95 + rng.uniform(0, 0.4, N)).astype(np.float32)   # birth time
    sc.dur = rng.uniform(0.7, 1.4, N).astype(np.float32)                           # flight time
    sc.t_done = float((sc.T + sc.dur).max())
    sc.start = (bf_path(sc.T) + rng.normal(0, 1, (N, 3)) * np.array([0.35, 0.35, 0.25])).astype(np.float32)
    sc.bulge = rng.normal(0, 0.5, (N, 3)).astype(np.float32)
    return sc


# --------------------------------------------------------------- butterfly
BF_KEYS = [
    (0.0, (-3.9, -0.6, 1.0)), (1.5, (-2.6, -1.0, 1.2)), (3.0, (1.2, 0.0, 1.5)),
    (4.5, (0.5, 2.8, 1.5)), (6.0, (0.2, 2.6, 1.4)), (7.5, (1.8, 3.9, 1.2)),
    (9.0, (3.6, 4.7, 0.5)), (10.5, (3.7, 5.1, 0.5)), (12.0, (-2.6, 4.4, 1.0)),
    (13.5, (-1.0, 3.1, 1.4)), (15.0, (-0.7, 2.8, 1.3)),
]
BF_T = np.array([k[0] for k in BF_KEYS], np.float64)
BF_P = np.array([k[1] for k in BF_KEYS], np.float64)


def bf_path(t):
    """Catmull-Rom path of the butterfly (vectorised over t)."""
    t = np.atleast_1d(np.asarray(t, np.float64))
    i = np.clip(np.searchsorted(BF_T, t, side="right") - 1, 0, len(BF_T) - 2)
    u = np.clip((t - BF_T[i]) / (BF_T[i + 1] - BF_T[i]), 0, 1)[:, None]
    p0, p1 = BF_P[np.maximum(i - 1, 0)], BF_P[i]
    p2, p3 = BF_P[i + 1], BF_P[np.minimum(i + 2, len(BF_T) - 1)]
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u ** 2
                  + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3)


class Butterfly:
    WS = 0.90     # size of the butterfly in world units

    def __init__(self, spacing):
        d = spacing / self.WS * 0.9
        x, y = np.meshgrid(np.arange(0.0, 0.76, d), np.arange(-0.56, 0.66, d))
        x, y = x.ravel(), y.ravel()

        def lobe(cx, cy, rx, ry, deg):
            c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
            dx, dy = x - cx, y - cy
            return ((dx * c + dy * s) / rx) ** 2 + ((-dx * s + dy * c) / ry) ** 2

        f = np.minimum(lobe(0.32, 0.24, 0.34, 0.27, 28), lobe(0.20, -0.20, 0.20, 0.17, -15))
        keep = f <= 1.0
        x, y, f = x[keep], y[keep], f[keep]
        blue = mix(hexrgb("#1b3fc9"), hexrgb("#37a3ff"), np.clip(0.25 + 0.9 * f + 0.4 * x, 0, 1))
        vein = np.abs(np.sin(11 * np.arctan2(y, x + 0.1))) < 0.09
        blue = np.where(vein[:, None], blue * 0.6, blue)
        blue = mix(blue, hexrgb("#10131c"), smoothstep(0.70, 0.80, f))
        dots = (f > 0.83) & (f < 0.93) & (hash2(np.floor(x * 30), np.floor(y * 30)) < 0.30)
        blue = np.where(dots[:, None], hexrgb("#e8f0ff"), blue)
        self.wx, self.wy, self.wcol = x, y, blue.astype(np.float32)
        # body + antennae (local coordinates, along +y)
        yb = np.arange(-0.28, 0.20, d * 0.8)
        body = np.stack([np.zeros_like(yb), yb, np.zeros_like(yb)], -1)
        ring = np.array([[0.025, 0, 0], [-0.025, 0, 0], [0, 0, 0.025], [0, 0, -0.025]], np.float32)
        body = (body[:, None, :] + ring[None]).reshape(-1, 3)
        k = np.linspace(0, 1, 14)[:, None]
        ant = np.concatenate([np.hstack([sd * 0.13 * k ** 1.3, 0.22 + 0.22 * k, 0 * k]) for sd in (-1, 1)])
        head = fib_sphere(30) * 0.045 + np.array([0, 0.24, 0], np.float32)
        self.body = np.concatenate([body, ant, head]).astype(np.float32)
        # flap phase table: wings beat faster while flying, slowly when perched
        tt = np.arange(0.0, DURATION + 0.2, 0.01)
        vel = np.gradient(bf_path(tt), 0.01, axis=0)
        self.tt = tt
        self.speed = np.hypot(vel[:, 0], vel[:, 1])
        freq = 2.5 + 8.0 * smoothstep(0.2, 1.4, self.speed)
        self.phase = np.cumsum(freq) * 0.01 * TAU

    def points(self, t, R, target):
        pos = bf_path(t)[0]
        v = (bf_path(t + 0.05)[0] - bf_path(t - 0.05)[0]) / 0.10
        speed = float(np.interp(t, self.tt, self.speed))
        phase = float(np.interp(t, self.tt, self.phase))
        vc = R @ v
        mv = float(smoothstep(0.25, 0.9, speed))
        h = np.array([vc[0], vc[1]]) / max(math.hypot(vc[0], vc[1]), 1e-6) * mv + np.array([0.12, 1.0]) * (1 - mv)
        h /= np.linalg.norm(h)
        b = h[0] * R[0] + h[1] * R[1]                       # body axis
        s = h[1] * R[0] - h[0] * R[1]                       # sideways (screen plane)
        n = R[2]                                            # towards the viewer
        amp = 0.45 + 0.55 * float(smoothstep(0.2, 1.0, speed))
        psi = 0.15 + 0.55 * amp * (1.0 + math.sin(phase))
        wing = s * math.cos(psi) + n * math.sin(psi)
        W = self.WS
        pts, cols = [], []
        for side in (-1.0, 1.0):
            pts.append(pos + W * (np.outer(self.wy, b) + np.outer(self.wx * side, wing)))
            cols.append(self.wcol)
        pts.append(pos + W * (self.body[:, 1:2] * b + self.body[:, 0:1] * s + self.body[:, 2:3] * n))
        cols.append(np.broadcast_to(hexrgb("#14161c"), (len(self.body), 3)))
        return np.concatenate(pts).astype(np.float32), np.concatenate(cols).astype(np.float32)


# ---------------------------------------------------------------- renderer
def sstep(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * x * (x * (x * 6 - 15) + 10)


def zoom_amount(t):
    return sstep((t - 5.6) / 2.0) - sstep((t - 11.2) / 1.8)


def rotation(yaw, pitch):
    cy, sy, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], np.float32)
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]], np.float32)
    return Rx @ Ry


class Renderer:
    PERSP = 16.0

    def __init__(self, scene, spacing, view_w, view_h, cell):
        self.sc, self.spacing, self.cell = scene, spacing, cell
        self.W, self.H = view_w // cell, view_h // cell
        self.S0 = min(self.W / 5.4, self.H / 7.4)    # cells per world unit (fit width and height)
        self.bf = Butterfly(spacing)
        tex = np.ones((cell, cell), np.float32)    # stitched-cell texture
        tex[-1, :], tex[:, -1] = 0.74, 0.84
        self.tex = np.tile(tex, (self.H, self.W))[..., None]

    def view(self, t):
        sc, W, H = self.sc, self.W, self.H
        z = zoom_amount(t)
        R = rotation(0.5 * math.sin(0.55 * t), 0.24 + (sc.zoom_pitch - 0.24) * z)
        S = self.S0 * (1.0 + 1.8 * z)
        target = (np.array([0.0, -0.45, 0.0], np.float32) * (1 - z) + sc.zoom_target * z).astype(np.float32)

        # 1) assembly animation: points fly from the butterfly to their place
        if t < sc.t_done:
            idx = np.nonzero(t > sc.T)[0]
            p = np.clip((t - sc.T[idx]) / sc.dur[idx], 0, 1)
            e = (1 - (1 - p) ** 3)[:, None]
            pos = sc.final[idx] + (sc.start[idx] - sc.final[idx]) * (1 - e) + sc.bulge[idx] * (4 * e * (1 - e))
            dust = (1 - e[:, 0]) ** 0.7
        else:
            idx, pos, dust = None, sc.final, None
        nb = len(pos)
        bpos, bcol = self.bf.points(t, R, target)
        allp = np.concatenate([pos, bpos])

        # 2) project
        pc = (allp - target) @ R.T
        f = self.PERSP / (self.PERSP - pc[:, 2])
        ix = np.floor(W * 0.5 + S * pc[:, 0] * f).astype(np.int32)
        iy = np.floor(H * 0.5 - S * pc[:, 1] * f).astype(np.int32)
        size = int(np.clip(math.ceil(self.spacing * S * 1.15), 1, 4))
        m = size
        vis = (ix >= -m) & (ix < W + m) & (iy >= -m) & (iy < H + m)
        sel = np.nonzero(vis)[0]
        ix, iy, depth = ix[sel], iy[sel], pc[sel, 2]

        # 3) shade the bouquet points that survived culling
        isb = sel < nb
        gb = sel[isb] if idx is None else idx[sel[isb]]
        nrm = sc.nrm[gb] @ R.T
        nrm *= np.where(nrm[:, 2:3] < 0, -1.0, 1.0)             # two-sided lighting
        h = 0.5 + 0.5 * (nrm @ LIGHT)
        col = sc.col[gb] * (0.34 + 1.10 * h * h)[:, None]
        Hv = LIGHT + np.array([0, 0, 1], np.float32)
        Hv /= np.linalg.norm(Hv)
        col += (np.clip(nrm @ Hv, 0, 1) ** 28 * sc.gloss[gb] * 0.7)[:, None]
        sp = sc.spark[gb]
        tw = (sp >= 0) & (np.sin(7.0 * t + sp * 97.0) > 0.93)   # glitter
        col[tw] = col[tw] * 0.25 + 0.75
        if dust is not None:
            col = mix(col, np.ones(3, np.float32), dust[sel[isb]] * 0.85)
        full = np.empty((len(sel), 3), np.float32)
        full[isb] = col
        full[~isb] = bcol[sel[~isb] - nb]
        rgb = (np.clip(full, 0, 1) * 255).astype(np.uint8)

        img = self.splat(ix, iy, depth, rgb, size)
        up = cv2.resize(img, (W * self.cell, H * self.cell), interpolation=cv2.INTER_NEAREST)
        return (up * self.tex).astype(np.uint8)

    def splat(self, ix, iy, depth, rgb, size):
        """Software z-buffer. Nearest point wins; each point covers size x size cells."""
        W, H = self.W, self.H
        img = np.zeros((H, W, 3), np.uint8)
        if len(ix) == 0:
            return img
        M = 4
        order = np.argsort(-depth, kind="stable")                 # nearest first
        key = (iy[order] + M) * (W + 2 * M) + (ix[order] + M)
        _, first = np.unique(key, return_index=True)              # nearest point per centre cell
        keep = order[first]                                       # (same footprint => lossless)
        keep = keep[np.argsort(-depth[keep], kind="stable")]
        ix, iy, rgb = ix[keep], iy[keep], rgb[keep]
        offs = np.arange(size) - (size - 1) // 2
        dx, dy = np.meshgrid(offs, offs)
        X = (ix[:, None] + dx.ravel()[None]).ravel()
        Y = (iy[:, None] + dy.ravel()[None]).ravel()
        C = np.repeat(rgb, size * size, axis=0)
        ok = (X >= 0) & (X < W) & (Y >= 0) & (Y < H)
        X, Y, C = X[ok], Y[ok], C[ok]
        _, first = np.unique(Y * W + X, return_index=True)        # first = nearest (array is depth-ordered)
        img[Y[first], X[first]] = C[first]
        return img


# -------------------------------------------------------------- code panel
class CodePanel:
    """Types out the bouquet-building source (the real lines of this file)."""
    CPS = 200.0
    TOKEN = re.compile(r"(?P<com>#.*)|(?P<str>\"[^\"]*\"|'[^']*')|"
                       r"(?P<kw>\b(?:def|for|in|if|else|return|import|from|and|or|not|None|True|False)\b)|"
                       r"(?P<num>\b\d+\.?\d*\b)|(?P<fn>\b\w+(?=\())|(?P<oth>.)", re.S)
    COLORS = {"com": (110, 106, 98), "str": (150, 200, 140), "kw": (232, 130, 90),
              "num": (229, 166, 78), "fn": (127, 182, 232), "oth": (216, 210, 200)}

    def __init__(self, w, h):
        self.w, self.h = w, h
        src = Path(__file__).read_text(encoding="utf8").splitlines()
        a = next(i for i, l in enumerate(src) if l.strip() == "# [panel:start]") + 1
        b = next(i for i, l in enumerate(src) if l.strip() == "# [panel:end]")
        self.lines = [(i + 1, src[i]) for i in range(a, b)]
        self.total = sum(len(l) + 1 for _, l in self.lines)
        for name in ("consola.ttf", "DejaVuSansMono.ttf", "cour.ttf"):
            try:
                self.font = ImageFont.truetype(name, 15)
                break
            except OSError:
                self.font = ImageFont.load_default()
        self.cw = self.font.getlength("M")
        self.lh = 21
        self.rows = (h - 64) // self.lh

    def draw(self, t):
        img = Image.new("RGB", (self.w, self.h), (0, 0, 0))
        d = ImageDraw.Draw(img)
        d.text((36, 14), "bouquet.py", font=self.font, fill=(235, 230, 222))
        left = int(t * self.CPS) % (self.total + 1) if t * self.CPS < self.total else self.total
        shown = []
        for no, text in self.lines:
            if left <= 0:
                break
            shown.append((no, text[:left]))
            left -= len(text) + 1
        shown = shown[-self.rows:]
        cols = int((self.w - 36 - 36 - 4 * self.cw) / self.cw)
        y = 54
        for no, text in shown:
            text = text[:cols]
            d.text((36, y), f"{no:>3}", font=self.font, fill=(92, 88, 82))
            x = 36 + 4.5 * self.cw
            for m in self.TOKEN.finditer(text):
                kind = m.lastgroup
                d.text((x, y), m.group(), font=self.font, fill=self.COLORS[kind])
                x += self.cw * len(m.group())
            y += self.lh
        if shown and int(t * 2.2) % 2 == 0:                       # blinking cursor
            x = 36 + 4.5 * self.cw + self.cw * min(len(shown[-1][1]), cols)
            d.rectangle([x, y - self.lh + 2, x + self.cw * 0.8, y - 4], fill=(235, 230, 222))
        return np.asarray(img)


# --------------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", default=str(HERE / "output" / "bouquet.mp4"))
    ap.add_argument("--stills", help="comma-separated times (s); write PNG previews instead of a video")
    ap.add_argument("--panel", action="store_true", help="add the typing code panel under the bouquet")
    ap.add_argument("--fps", type=int, default=FPS)
    ap.add_argument("--duration", type=float, default=DURATION)
    ap.add_argument("--cell", type=int, default=CELL, help="px per mosaic cell")
    ap.add_argument("--spacing", type=float, default=SPACING, help="point spacing (world units)")
    ap.add_argument("--seed", type=int, default=SEED)
    args = ap.parse_args()

    t0 = time.time()
    scene = build_scene(args.spacing, args.seed)
    view_h = OUT_H - PANEL_H if args.panel else OUT_H
    rend = Renderer(scene, args.spacing, OUT_W, view_h, args.cell)
    panel = CodePanel(OUT_W, PANEL_H) if args.panel else None
    print(f"scene: {len(scene.final):,} points, built in {time.time() - t0:.1f}s, "
          f"grid {rend.W}x{rend.H} cells", flush=True)

    def frame(t):
        v = rend.view(t)
        return np.vstack([v, panel.draw(t)]) if panel else v

    if args.stills:
        out = Path(args.out).parent / "stills"
        out.mkdir(parents=True, exist_ok=True)
        for tv in (float(x) for x in args.stills.split(",")):
            t1 = time.time()
            Image.fromarray(frame(tv)).save(out / f"still_{tv:05.2f}.png")
            print(f"t={tv:5.2f}s  {time.time() - t1:.2f}s/frame", flush=True)
        return

    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OUT_W}x{OUT_H}",
         "-r", str(args.fps), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
         "-preset", "medium", "-movflags", "+faststart", args.out], stdin=subprocess.PIPE)
    n = int(args.duration * args.fps)
    for i in range(n):
        ff.stdin.write(np.ascontiguousarray(frame(i / args.fps)).tobytes())
        if i % args.fps == 0:
            print(f"  {i / args.fps:4.0f}s / {args.duration:.0f}s   ({time.time() - t0:.0f}s elapsed)", flush=True)
    ff.stdin.close()
    ff.wait()
    print(f"done -> {args.out}  ({time.time() - t0:.0f}s)")


if __name__ == "__main__":
    sys.exit(main())
