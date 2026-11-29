#!/usr/bin/env python3
"""Build the site's images from the assets that already live in the repo.

The website ships its own copies so it can be deployed on its own (a plain
rsync of `web/` to any static host). Nothing here is generated at request time.

    python3 web/tools/build_assets.py

Inputs:
  store/brand/icon.svg                    the launcher icon master
  store/brand/../screenshots/es/NN.png    the Play Store screenshots (phone)

Outputs:
  web/assets/img/apple-touch-icon.png     180x180, opaque
  web/assets/img/og.png                   1200x630 social card, from og.svg
  web/assets/img/screens/NN-name.webp     the app screen alone, 2x ready

The screenshots in the store are already composed (graphite canvas, headline,
phone frame). This script keeps only the screen inside the frame, so the site
can draw its own phone and write its own copy.
"""
from __future__ import annotations

import subprocess
from pathlib import Path

WEB = Path(__file__).resolve().parents[1]
ROOT = WEB.parent
BRAND = ROOT / "store/brand"
SHOTS = ROOT / "store/screenshots/es"

ICON = BRAND / "icon.svg"
OUT_IMG = WEB / "assets/img"
OUT_SCREENS = OUT_IMG / "screens"

# Geometry of store/screenshots/frames.html, which composes every phone shot.
# canvas 1080x1920, phone 700 wide centred, 12 px of frame padding, top 372.
CANVAS_W = 1080
PHONE_W = 700
PHONE_TOP = 372
PADDING = 12
# The emulator captures are 1080x2340; the phone frame scales them by width.
SCREEN_ASPECT = 2340 / 1080

SCREENS = [
    "01-map",
    "02-history",
    "03-calendar",
    "04-stats",
    "05-vehicles",
    "06-onboarding",
]

SCREEN_WIDTH = 540  # 2x of the ~270 px the phone is drawn at


def run(*args: str) -> None:
    subprocess.run(args, check=True)


def build_screens() -> None:
    OUT_SCREENS.mkdir(parents=True, exist_ok=True)
    screen_w = PHONE_W - 2 * PADDING
    screen_h = round(screen_w * SCREEN_ASPECT)
    left = (CANVAS_W - PHONE_W) // 2 + PADDING
    top = PHONE_TOP + PADDING

    for name in SCREENS:
        src = SHOTS / f"{name}.png"
        if not src.exists():
            raise SystemExit(f"missing screenshot: {src}")
        dst = OUT_SCREENS / f"{name}.webp"
        run(
            "magick", str(src),
            "-crop", f"{screen_w}x{screen_h}+{left}+{top}", "+repage",
            "-resize", f"{SCREEN_WIDTH}x",
            "-quality", "82",
            "-define", "webp:method=6",
            str(dst),
        )
        print(f"{dst.relative_to(WEB)}  ({dst.stat().st_size // 1024} KB)")


def build_icons() -> None:
    run(
        "rsvg-convert", "-w", "180", "-h", "180", str(ICON),
        "-o", "/tmp/autospot-touch.png",
    )
    run(
        "magick", "/tmp/autospot-touch.png",
        "-background", "#0E1116", "-alpha", "remove", "-alpha", "off",
        f"PNG24:{OUT_IMG / 'apple-touch-icon.png'}",
    )
    print("assets/img/apple-touch-icon.png")


def build_og() -> None:
    svg = OUT_IMG / "og.svg"
    run("rsvg-convert", "-w", "1200", "-h", "630", str(svg), "-o", "/tmp/autospot-og.png")
    run(
        "magick", "/tmp/autospot-og.png",
        "-background", "#0E1116", "-alpha", "remove", "-alpha", "off",
        f"PNG24:{OUT_IMG / 'og.png'}",
    )
    print("assets/img/og.png")


def main() -> None:
    OUT_IMG.mkdir(parents=True, exist_ok=True)
    build_icons()
    build_og()
    build_screens()


if __name__ == "__main__":
    main()
