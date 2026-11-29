#!/usr/bin/env python3
"""Generate the localized 1024×500 Play feature graphics from feature-graphic.svg.

The wordmark and mark are universal; only the tagline and the subline change.
Run: python3 store/brand/generate-feature-graphics.py
"""
from __future__ import annotations

import subprocess
from pathlib import Path

BRAND = Path(__file__).resolve().parent
TEMPLATE = BRAND / "feature-graphic.svg"

# locale: (tagline, subline, tagline font size)
LOCALES = {
    "en-US": ("Never circle the parking lot again.", "Automatic parking spot saver", 26),
    "en-GB": ("Never circle the car park again.", "Automatic parking space saver", 26),
    "es": ("No vuelvas a dar vueltas al aparcamiento.", "Guarda tu plaza automáticamente", 24),
    "es-419": ("No vuelvas a dar vueltas al estacionamiento.", "Guarda tu lugar automáticamente", 24),
    "de": ("Nie wieder Parkplatzsuche.", "Parkplatz automatisch speichern", 26),
    "fr": ("Ne tournez plus pour trouver une place.", "Votre place enregistrée automatiquement", 24),
    "it": ("Non girare più per il parcheggio.", "Salva il parcheggio automaticamente", 24),
    "ja": ("駐車場をぐるぐる探さない。", "駐車場所を自動で保存", 24),
    "ko": ("주차 자리를 다시 찾지 마세요.", "주차 위치 자동 저장", 24),
    "ru": ("Больше не ищите парковку.", "Автоматическое сохранение парковки", 24),
    "zh": ("再也不用绕着停车场找车位。", "自动保存停车位置", 24),
}

FONT_STACK = "Noto Sans, Noto Sans CJK JP, Noto Sans CJK KR, Noto Sans CJK SC, sans-serif"


def main() -> None:
    template = TEMPLATE.read_text(encoding="utf-8")
    for locale, (tagline, subline, size) in LOCALES.items():
        svg = template.replace("Never circle the parking lot again.", tagline)
        svg = svg.replace("Automatic parking spot saver", subline)
        svg = svg.replace(
            'font-size="26" font-weight="400" fill="#D7E2F5"',
            f'font-size="{size}" font-weight="400" fill="#D7E2F5"',
        )
        svg = svg.replace('font-family="Noto Sans"', f'font-family="{FONT_STACK}"')

        svg_path = BRAND / f"feature-graphic-{locale}.svg"
        png_path = BRAND / f"feature-graphic-{locale}.png"
        svg_path.write_text(svg, encoding="utf-8")
        subprocess.run(
            ["rsvg-convert", "-w", "1024", "-h", "500", str(svg_path), "-o", "/tmp/feature-localized.png"],
            check=True,
        )
        subprocess.run(
            [
                "magick", "/tmp/feature-localized.png",
                "-background", "#0E1116", "-alpha", "remove", "-alpha", "off",
                f"PNG24:{png_path}",
            ],
            check=True,
        )
        print(f"feature-graphic-{locale}.png")


if __name__ == "__main__":
    main()
