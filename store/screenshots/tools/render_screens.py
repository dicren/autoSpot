#!/usr/bin/env python3
"""Compose the raw captures into the 1080x1920 Play Store screenshots.

Renders `store/screenshots/frames.html` in headless Chrome with one raw capture
and the locale's headline, then flattens the result to an opaque PNG-24.

    python3 store/screenshots/tools/render_screens.py --locales en-US en-GB

Raw captures come from `capture.py`; the output goes to
`store/screenshots/<locale>/01-map.png` … `06-onboarding.png`.
"""
from __future__ import annotations

import argparse
import html
import subprocess
import tempfile
from pathlib import Path

from headlines import COPY, DEFAULT_FONT, FONT, HEADLINE_SIZE, SCREEN_ORDER

ROOT = Path(__file__).resolve().parents[3]
STORE = ROOT / "store/screenshots"
RAW = STORE / "raw"
RAW_TABLET = STORE / "raw-tablet"
TEMPLATE = STORE / "frames.html"
TEMPLATE_TABLET = STORE / "frames-tablet.html"

# Canvas and templates per device. The tablet set is 16:10 landscape, which is
# what the Play Console calls the 10-inch tablet screenshots.
DEVICES = {
    "phone": {"raw": RAW, "template": TEMPLATE, "size": "1080,1920", "out": STORE, "scale": 1.0},
    "tablet": {
        "raw": RAW_TABLET,
        "template": TEMPLATE_TABLET,
        "size": "1920,1200",
        "out": STORE / "tablet",
        "scale": 1.06,
    },
}
CHROME = "/opt/google/chrome/chrome"


def markup(headline: str) -> str:
    """Escape the copy and paint the *accented* word in lime."""
    parts = headline.split("*")
    out = []
    for index, part in enumerate(parts):
        escaped = html.escape(part, quote=False)
        out.append(f'<span class="accent">{escaped}</span>' if index % 2 else escaped)
    return "".join(out)


def render(
    device: str,
    locale: str,
    screen: str,
    eyebrow: str,
    headline: str,
    size: int,
) -> Path:
    config = DEVICES[device]
    raw = config["raw"] / locale / f"{screen}.png"
    if not raw.exists():
        raise SystemExit(f"missing raw capture: {raw}")

    page = (
        config["template"].read_text(encoding="utf-8")
        .replace("{{LANG}}", locale)
        .replace("{{SCREEN}}", screen)
        .replace("{{FONT}}", f'"{FONT.get(locale, DEFAULT_FONT)}", "Noto Sans"')
        .replace("{{SIZE}}", str(round(size * config["scale"])))
        .replace("{{EYEBROW}}", html.escape(eyebrow.upper(), quote=False))
        .replace("{{HEADLINE}}", markup(headline))
        .replace("{{IMAGE}}", raw.resolve().as_uri())
    )

    with tempfile.TemporaryDirectory(prefix="autospot-frame-") as folder:
        source = Path(folder) / "frame.html"
        source.write_text(page, encoding="utf-8")
        target = config["out"] / locale / f"{screen}.png"
        target.parent.mkdir(parents=True, exist_ok=True)
        scratch = Path(folder) / "frame.png"
        subprocess.run(
            [
                CHROME,
                "--headless=new",
                "--disable-gpu",
                "--hide-scrollbars",
                "--force-device-scale-factor=1",
                f"--window-size={config['size']}",
                "--virtual-time-budget=4000",
                "--allow-file-access-from-files",
                f"--screenshot={scratch}",
                source.as_uri(),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        subprocess.run(
            [
                "magick", str(scratch),
                "-resize", f"{config['size'].replace(',', 'x')}!",
                "-background", "#0C1016", "-alpha", "remove", "-alpha", "off",
                f"PNG24:{target}",
            ],
            check=True,
        )
    print(f"rendered {target.relative_to(ROOT)}")
    return target


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--locales", nargs="+", required=True)
    parser.add_argument("--device", choices=tuple(DEVICES), default="phone")
    args = parser.parse_args()

    for locale in args.locales:
        if locale not in COPY:
            raise SystemExit(f"no copy for {locale}")
        for screen, (eyebrow, headline) in zip(SCREEN_ORDER, COPY[locale], strict=True):
            render(args.device, locale, screen, eyebrow, headline, HEADLINE_SIZE[locale])


if __name__ == "__main__":
    main()
