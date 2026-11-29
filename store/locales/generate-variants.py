#!/usr/bin/env python3
"""Generate the en-US, en-GB and es-419 string variants from the base locales.

Run after editing values/strings.xml or values-es/strings.xml:

    python3 store/locales/generate-variants.py

The generated files are full copies (LocaleResourcesTest requires every locale
to define the same 150 names). Only the wording changes; resource names and
format arguments stay identical.
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / "app/src/main/res"


def read_lines(path: Path) -> list[str]:
    return path.read_text(encoding="utf-8").splitlines(keepends=True)


def replace_global(lines: list[str], replacements: list[tuple[str, str]]) -> list[str]:
    out: list[str] = []
    for line in lines:
        for old, new in replacements:
            line = line.replace(old, new)
        out.append(line)
    return out


def replace_by_name(lines: list[str], mapping: dict[str, list[tuple[str, str]]]) -> list[str]:
    """Apply replacements only to the text of the string/plurals block with the given name."""
    current: str | None = None
    out: list[str] = []
    for line in lines:
        match = re.search(r'<(?:string|plurals) name="([^"]+)"', line)
        if match:
            current = match.group(1)
        if current in mapping:
            if match and ">" in line:
                # Never touch the opening tag: resource names must stay identical.
                before, after = line.split(">", 1)
                for old, new in mapping[current]:
                    after = after.replace(old, new)
                line = before + ">" + after
            else:
                for old, new in mapping[current]:
                    line = line.replace(old, new)
        out.append(line)
    return out


def write_variant(folder: str, lines: list[str]) -> None:
    target = RES / folder
    target.mkdir(parents=True, exist_ok=True)
    (target / "strings.xml").write_text("".join(lines), encoding="utf-8")


def main() -> None:
    english = read_lines(RES / "values/strings.xml")
    spanish = read_lines(RES / "values-es/strings.xml")

    # US English: the base uses "centre" once; US uses "center".
    write_variant("values-en-rUS", replace_global(english, [("centre", "center")]))

    # UK English: "parking space", "space(s)", "furthest"; "centre" stays.
    uk = {
        "notification_save_failed_title": [("parking spot", "parking space")],
        "saved_spots": [("saved spot", "saved space"), ("saved spots", "saved spaces")],
        "show_all_spots": [("spots", "spaces")],
        "no_spots_this_month": [("spots", "spaces")],
        "no_spots_this_day": [("spots", "spaces")],
        "stats_empty": [("spots", "spaces")],
        "stats_total_saved": [("Spots", "Spaces")],
        "stats_all_time_note": [("spot", "space")],
        "stats_repeated_note": [("Spots", "Spaces")],
        "stats_farthest": [("Farthest spot", "Furthest space")],
        "stats_farthest_note": [("center", "centre")],
        "background_location_description": [("parking spot", "parking space")],
        "location_permission_missing": [("parking spot", "parking space")],
        "location_services_disabled": [("parking spot", "parking space")],
    }
    write_variant("values-en-rGB", replace_by_name(english, uk))

    # Latin American Spanish: carro, estacionamiento, lugar, estacionar.
    latam = [
        ("Plaza guardada.", "Lugar guardado."),
        ("aparcamientos", "estacionamientos"),
        ("Aparcamientos", "Estacionamientos"),
        ("aparcamiento", "estacionamiento"),
        ("Aparcamiento", "Estacionamiento"),
        ("aparcados", "estacionados"),
        ("aparcado", "estacionado"),
        ("Aparcado", "Estacionado"),
        ("aparcaste", "estacionaste"),
        ("aparcar", "estacionar"),
        ("coches", "carros"),
        ("Coches", "Carros"),
        ("coche", "carro"),
        ("Coche", "Carro"),
        ("plazas", "lugares"),
        ("plaza", "lugar"),
        ("Plaza", "Lugar"),
    ]
    write_variant("values-b+es+419", replace_global(spanish, latam))

    print("Generated values-en-rUS, values-en-rGB and values-b+es+419.")


if __name__ == "__main__":
    main()
