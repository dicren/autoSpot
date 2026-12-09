#!/usr/bin/env python3
"""Render the site from `web/content/` into the pages that get deployed.

    python3 web/tools/build_site.py

Each locale has two files:

    web/content/<code>.json       landing copy, labels and meta
    web/content/<code>.privacy.html   the policy body, one <section> per topic

The generated HTML is committed: the deployment is a plain copy of `web/`, with
no runtime, no Python and no template engine. Edit the content (or the
templates) and re-run this script; never edit the generated pages.

The Spanish page is at the root; every other locale gets its own folder. The
language switcher, the `hreflang` block and `sitemap.xml` are generated from
`LOCALES`, so adding a language is one entry here plus its two content files.
"""
from __future__ import annotations

import html
import json
import re
import textwrap
from pathlib import Path

WEB = Path(__file__).resolve().parents[1]
CONTENT = WEB / "content"
TEMPLATES = Path(__file__).resolve().parent / "templates"
BASE = "https://autospot.dicren.com"
LASTMOD = "2026-12-09"

# The published listing. One place to change it: the header pill, the hero and
# the download section all link here.
PLAY_URL = "https://play.google.com/store/apps/details?id=com.dicren.autospot"
PLAY_GLYPH = (
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
    '<path d="M4 2.5v19l16-9.5z"/></svg>'
)

# code: content folder; lang: <html lang>; og: og:locale; alt: extra hreflang
# codes that point at the same page (the app ships en-US/en-GB but the site
# has a single English page, written in US spelling with the UK wording only
# where it matters).
LOCALES = [
    {"code": "es", "lang": "es", "og": "es_ES", "name": "Español",
     "landing": "/", "privacy": "/privacidad/", "alt": []},
    {"code": "en", "lang": "en", "og": "en_US", "name": "English",
     "landing": "/en/", "privacy": "/en/privacy/", "alt": ["en-US", "en-GB"]},
    {"code": "es-419", "lang": "es-419", "og": "es_419", "name": "Español (Latinoamérica)",
     "landing": "/es-419/", "privacy": "/es-419/privacidad/", "alt": []},
    {"code": "de", "lang": "de", "og": "de_DE", "name": "Deutsch",
     "landing": "/de/", "privacy": "/de/datenschutz/", "alt": []},
    {"code": "fr", "lang": "fr", "og": "fr_FR", "name": "Français",
     "landing": "/fr/", "privacy": "/fr/confidentialite/", "alt": []},
    {"code": "it", "lang": "it", "og": "it_IT", "name": "Italiano",
     "landing": "/it/", "privacy": "/it/privacy/", "alt": []},
    {"code": "ja", "lang": "ja", "og": "ja_JP", "name": "日本語",
     "landing": "/ja/", "privacy": "/ja/privacy/", "alt": []},
    {"code": "ko", "lang": "ko", "og": "ko_KR", "name": "한국어",
     "landing": "/ko/", "privacy": "/ko/privacy/", "alt": []},
    {"code": "ru", "lang": "ru", "og": "ru_RU", "name": "Русский",
     "landing": "/ru/", "privacy": "/ru/privacy/", "alt": []},
    {"code": "zh", "lang": "zh", "og": "zh_CN", "name": "中文",
     "landing": "/zh/", "privacy": "/zh/privacy/", "alt": []},
]

# The feature icons, keyed by the `icon` field in the content files. Lucide
# paths, 24x24, drawn with the current colour.
ICONS = {
    "bluetooth": '<path d="m6.5 6.5 11 11-5.5 5.5v-22l5.5 5.5-11 11"/>',
    "pin": '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    "map": '<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15M9 3.236v15"/>',
    "chart": '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    "car": '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    "route": '<path d="m3 11 19-9-9 19-2-8-8-2z"/>',
    "share": '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51 8.59 10.49"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
}

CHECK = (
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<path d="M20 6 9 17l-5-5"/></svg>'
)
GLOBE = (
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 '
    '15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
)


def esc(value: str) -> str:
    return html.escape(value, quote=True)


def indent(text: str, spaces: int) -> str:
    return textwrap.indent(text, " " * spaces)


def icon(name: str) -> str:
    return (
        '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
        f"{ICONS[name]}</svg>"
    )


def render(template: str, values: dict[str, str]) -> str:
    def replace(match: re.Match[str]) -> str:
        key = match.group(1)
        if key not in values:
            raise SystemExit(f"template placeholder not provided: {key}")
        return values[key]

    out = re.sub(r"\{\{(\w+)\}\}", replace, template)
    if "{{" in out:
        raise SystemExit("unresolved placeholder in template")
    return out


def load(code: str) -> tuple[dict, str]:
    data = json.loads((CONTENT / f"{code}.json").read_text(encoding="utf-8"))
    body = (CONTENT / f"{code}.privacy.html").read_text(encoding="utf-8")
    return data, body


def url(loc: dict, page: str) -> str:
    return BASE + loc[page]


def hreflang(loc: dict, page: str) -> str:
    lines = []
    for other in LOCALES:
        lines.append(f'<link rel="alternate" hreflang="{other["lang"]}" href="{url(other, page)}">')
        for extra in other["alt"]:
            lines.append(f'<link rel="alternate" hreflang="{extra}" href="{url(other, page)}">')
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{url(LOCALES[1], page)}">')
    return "\n".join("    " + line for line in lines)


def language_menu(loc: dict, page: str, label: str) -> str:
    items = []
    for other in LOCALES:
        current = ' aria-current="page"' if other["code"] == loc["code"] else ""
        items.append(
            f'            <li><a href="{other[page]}" hreflang="{other["lang"]}" '
            f'lang="{other["lang"]}"{current}>{esc(other["name"])}</a></li>'
        )
    return (
        '<details class="lang">\n'
        f'  <summary aria-label="{esc(label)}">{GLOBE}<span>{loc["code"].upper()}</span></summary>\n'
        '  <ul>\n'
        + "\n".join("    " + item.strip() for item in items)
        + "\n  </ul>\n</details>"
    )


def header(loc: dict, page: str, data: dict) -> str:
    ui = data["ui"]
    nav = data["ui"]["nav"]
    if page == "landing":
        links = [
            (f'{loc["landing"]}#how-it-works', nav["how"]),
            (f'{loc["landing"]}#features', nav["features"]),
            (f'{loc["landing"]}#screenshots', nav["screens"]),
            (f'{loc["landing"]}#privacy', nav["privacy"]),
            (f'{loc["landing"]}#faq', nav["faq"]),
        ]
    else:
        links = [
            (f'{loc["landing"]}#how-it-works', nav["how"]),
            (f'{loc["landing"]}#privacy', nav["privacy"]),
            ("https://github.com/dicren/autoSpot", ui["github"]),
        ]
    nav_html = "\n".join(f'          <a href="{href}">{esc(text)}</a>' for href, text in links)
    play = ""
    if page == "landing":
        play = (
            f'\n          <a class="play play--sm" href="{PLAY_URL}">'
            f'{PLAY_GLYPH}{esc(ui["playShort"])}</a>'
        )
    else:
        play = ""
    return (
        '    <header class="site-header">\n'
        '      <div class="container site-header__inner">\n'
        f'        <a class="brand" href="{loc["landing"]}" aria-label="{esc(ui["brandAria"])}">\n'
        '          <img src="/assets/img/mark.svg" alt="" width="36" height="36">\n'
        '          <span class="wordmark">Auto<span class="accent">Spot</span></span>\n'
        '        </a>\n\n'
        f'        <nav class="site-nav" aria-label="{esc(ui["navAria"])}">\n'
        f'{nav_html}\n'
        '        </nav>\n\n'
        '        <div class="header-actions">\n'
        f'{indent(language_menu(loc, page, ui["langAria"]), 10)}{play}\n'
        '        </div>\n'
        '      </div>\n'
        '    </header>'
    )


def footer(loc: dict, data: dict) -> str:
    ui = data["ui"]
    nav = ui["nav"]
    f = data["footer"]
    app_links = [
        (PLAY_URL, ui["playShort"]),
        (f'{loc["landing"]}#how-it-works', nav["how"]),
        (f'{loc["landing"]}#features', nav["features"]),
        (f'{loc["landing"]}#screenshots', nav["screens"]),
        (f'{loc["landing"]}#faq', nav["faqLong"]),
    ]
    more_links = [
        (loc["privacy"], nav["privacy"]),
        ("https://github.com/dicren/autoSpot", ui["github"]),
        ("https://github.com/dicren/autoSpot/issues", ui["support"]),
        ("mailto:me@dicren.com", "me@dicren.com"),
    ]

    def items(links):
        return "\n".join(f'            <li><a href="{href}">{esc(text)}</a></li>' for href, text in links)

    return (
        '    <footer class="site-footer">\n'
        '      <div class="container site-footer__grid">\n'
        '        <div>\n'
        f'          <a class="brand" href="{loc["landing"]}">\n'
        '            <img src="/assets/img/mark.svg" alt="" width="36" height="36">\n'
        '            <span class="wordmark">Auto<span class="accent">Spot</span></span>\n'
        '          </a>\n'
        f'          <p class="site-footer__tagline">{esc(f["tagline"])}</p>\n'
        '        </div>\n\n'
        '        <div>\n'
        f'          <h3>{esc(f["appTitle"])}</h3>\n'
        '          <ul>\n'
        f'{items(app_links)}\n'
        '          </ul>\n'
        '        </div>\n\n'
        '        <div>\n'
        f'          <h3>{esc(f["moreTitle"])}</h3>\n'
        '          <ul>\n'
        f'{items(more_links)}\n'
        '          </ul>\n'
        '        </div>\n'
        '      </div>\n\n'
        '      <div class="container site-footer__bottom">\n'
        f'        <p>{esc(f["copyright"])}</p>\n'
        f'        <p>{esc(f["cookies"])}</p>\n'
        '      </div>\n'
        '    </footer>'
    )


def render_landing(loc: dict, data: dict) -> str:
    template = (TEMPLATES / "landing.html").read_text(encoding="utf-8")
    hero = data["hero"]
    how = data["how"]
    feat = data["features"]
    shots = data["shots"]
    privacy = data["privacy"]
    cta = data["cta"]

    trust = "\n".join(f"            <li>{CHECK} {esc(text)}</li>" for text in data["trust"])
    steps = "\n".join(
        f'            <li class="step">\n'
        f'              <span class="step__num">{i:02d}</span>\n'
        f'              <h3>{esc(s["title"])}</h3>\n'
        f'              <p>{esc(s["text"])}</p>\n'
        f'            </li>'
        for i, s in enumerate(how["steps"], start=1)
    )
    features = "\n".join(
        f'            <li class="feature">\n'
        f'              <span class="feature__icon" aria-hidden="true">\n'
        f'                {icon(item["icon"])}\n'
        f'              </span>\n'
        f'              <h3>{esc(item["title"])}</h3>\n'
        f'              <p>{esc(item["text"])}</p>\n'
        f'            </li>'
        for item in feat["items"]
    )
    stats = "\n".join(
        f'            <div class="stat">\n'
        f'              <p class="stat__value">{esc(s["value"])}</p>\n'
        f'              <p class="stat__label">{esc(s["label"])}</p>\n'
        f'            </div>'
        for s in feat["stats"]
    )
    gallery = "\n".join(
        f'            <figure class="shot">\n'
        f'              <div class="phone">\n'
        f'                <img src="/assets/img/screens/{item["file"]}.webp" width="540" height="1170" '
        f'loading="lazy"\n                     alt="{esc(item["alt"])}">\n'
        f'              </div>\n'
        f'              <figcaption>\n'
        f'                <strong>{esc(item["title"])}</strong>\n'
        f'                {esc(item["caption"])}\n'
        f'              </figcaption>\n'
        f'            </figure>'
        for item in shots["items"]
    )
    bullets = "\n".join(
        f'                <li>\n                  {text}\n                </li>' for text in privacy["bullets"]
    )
    rows = "\n".join(
        f'                <div class="privacy__row"><dt>{esc(r["label"])}</dt>'
        + (f'<dd class="no">{esc(r["value"])}</dd></div>' if r.get("ok")
           else f'<dd>{esc(r["value"])}</dd></div>')
        for r in privacy["rows"]
    )
    faq = "\n".join(
        f'            <details>\n'
        f'              <summary>{esc(item["q"])}</summary>\n'
        f'              <div class="faq__body">\n'
        f'{item["a"]}\n'
        f'              </div>\n'
        f'            </details>'
        for item in data["faq"]["items"]
    )

    values = {
        "lang": loc["lang"],
        "title": esc(data["meta"]["title"]),
        "description": esc(data["meta"]["description"]),
        "canonical": url(loc, "landing"),
        "hreflang": hreflang(loc, "landing"),
        "ogLocale": loc["og"],
        "ogTitle": esc(data["meta"]["ogTitle"]),
        "ogDescription": esc(data["meta"]["ogDescription"]),
        "ogImageAlt": esc(data["meta"]["ogImageAlt"]),
        "skip": esc(data["ui"]["skip"]),
        "header": header(loc, "landing", data),
        "footer": footer(loc, data),
        "home": loc["landing"],
        "heroEyebrow": esc(hero["eyebrow"]),
        "heroTitle": esc(hero["title"]),
        "heroAccent": hero["accent"],
        "heroLead": esc(hero["lead"]),
        "heroSecondary": esc(hero["secondary"]),
        "heroNote": esc(hero["note"]),
        "heroAlt": esc(hero["alt"]),
        "playButton": (
            f'<a class="play" href="{PLAY_URL}">'
            f'{PLAY_GLYPH}{esc(data["ui"]["playFull"])}</a>'
        ),
        "trust": trust,
        "howEyebrow": esc(how["eyebrow"]),
        "howTitle": esc(how["title"]),
        "howIntro": esc(how["intro"]),
        "steps": steps,
        "featuresEyebrow": esc(feat["eyebrow"]),
        "featuresTitle": esc(feat["title"]),
        "featuresIntro": esc(feat["intro"]),
        "features": features,
        "stats": stats,
        "shotsEyebrow": esc(shots["eyebrow"]),
        "shotsTitle": esc(shots["title"]),
        "shotsIntro": esc(shots["intro"]),
        "shots": gallery,
        "privacyEyebrow": esc(privacy["eyebrow"]),
        "privacyTitle": esc(privacy["title"]),
        "privacyIntro": esc(privacy["intro"]),
        "privacyBullets": bullets,
        "privacyCta": esc(privacy["cta"]),
        "privacyHref": loc["privacy"],
        "privacyCardTitle": esc(privacy["cardTitle"]),
        "privacyRows": rows,
        "faqEyebrow": esc(data["faq"]["eyebrow"]),
        "faqTitle": esc(data["faq"]["title"]),
        "faq": faq,
        "ctaEyebrow": esc(cta["eyebrow"]),
        "ctaTitle": esc(cta["title"]),
        "ctaText": esc(cta["text"]),
        "ctaGithub": esc(cta["github"]),
        "ctaNote": esc(cta["note"]),
    }
    return render(template, values)


def render_privacy(loc: dict, data: dict, body: str) -> str:
    template = (TEMPLATES / "privacy.html").read_text(encoding="utf-8")
    policy = data["policy"]

    sections = re.findall(r'<section id="([^"]+)">\s*<h2>(.*?)</h2>', body, re.S)
    if not sections:
        raise SystemExit(f"{loc['code']}: the policy body has no sections")
    toc = "\n".join(f'            <li><a href="#{sid}">{title}</a></li>' for sid, title in sections)

    values = {
        "lang": loc["lang"],
        "title": esc(policy["title"]),
        "description": esc(policy["description"]),
        "canonical": url(loc, "privacy"),
        "hreflang": hreflang(loc, "privacy"),
        "ogLocale": loc["og"],
        "ogTitle": esc(policy["title"]),
        "ogDescription": esc(policy["description"]),
        "skip": esc(data["ui"]["skip"]),
        "header": header(loc, "privacy", data),
        "footer": footer(loc, data),
        "home": loc["landing"],
        "back": esc(data["ui"]["back"]),
        "policyTitle": esc(policy["title"]),
        "updatedLabel": esc(policy["updatedLabel"]),
        "updated": esc(policy["updated"]),
        "appliesLabel": esc(policy["appliesLabel"]),
        "applies": policy["applies"],
        "policyNote": policy["note"],
        "tocTitle": esc(policy["tocTitle"]),
        "toc": toc,
        "body": body.strip(),
    }
    return render(template, values)


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    print(path.relative_to(WEB))


def build_sitemap() -> None:
    entries = []
    for page in ("landing", "privacy"):
        entries.append(f"  <!-- {page} -->")
        for loc in LOCALES:
            links = [
                f'    <xhtml:link rel="alternate" hreflang="{other["lang"]}" href="{url(other, page)}"/>'
                for other in LOCALES
            ]
            links.append(
                f'    <xhtml:link rel="alternate" hreflang="x-default" href="{url(LOCALES[1], page)}"/>'
            )
            entries.append(
                "  <url>\n"
                f"    <loc>{url(loc, page)}</loc>\n"
                f"    <lastmod>{LASTMOD}</lastmod>\n"
                f"    <changefreq>{'monthly' if page == 'landing' else 'yearly'}</changefreq>\n"
                f"    <priority>{'1.0' if page == 'landing' else '0.8'}</priority>\n"
                + "\n".join(links)
                + "\n  </url>"
            )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(entries)
        + "\n</urlset>\n"
    )
    write(WEB / "sitemap.xml", xml)


def main() -> None:
    import sys

    wanted = sys.argv[1:]
    locales = [loc for loc in LOCALES if not wanted or loc["code"] in wanted]
    for loc in locales:
        data, body = load(loc["code"])
        write(WEB / loc["landing"].lstrip("/") / "index.html", render_landing(loc, data))
        write(WEB / loc["privacy"].lstrip("/") / "index.html", render_privacy(loc, data, body))
    build_sitemap()
    print(f"{len(locales)} locales written")


if __name__ == "__main__":
    main()
