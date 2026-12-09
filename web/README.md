# AutoSpot website

The public site: <https://autospot.dicren.com>. It carries the landing page and the
privacy policy, in ten languages.

The pages are **generated** from `web/content/` by `web/tools/build_site.py` and committed.
The deployment is still a plain copy of `web/`: no runtime, no Python, no template engine.
Static HTML and one stylesheet, with **no JavaScript, no cookies and no requests to any other
domain** (fonts are the system stack, icons are inline SVG). The footer says so; keep it true.

## Preview locally

```bash
cd web
python3 -m http.server 8000
# http://localhost:8000/            → Spanish landing (and the language menu for the rest)
# http://localhost:8000/privacidad/ → Spanish policy
```

Absolute paths (`/assets/…`, `/en/…`) mean the site must be served from the root of a domain,
which is what happens in production.

## Build the pages

```bash
python3 web/tools/build_site.py          # every locale
python3 web/tools/build_site.py de fr    # only some, while translating
```

It writes the landing and policy of each locale plus `sitemap.xml`, and refuses to render a
page with a missing placeholder. The generated HTML is committed, so **edit the content, not
the HTML**: the next build overwrites it.

## Google Play

The published listing is <https://play.google.com/store/apps/details?id=com.dicren.autospot>.
The header badge, the hero button, the download section and the footer all read it from
`PLAY_URL` in `build_site.py`: change it there, never in the generated pages.

The badge is not an image: it is the site's own lime pill with the Play triangle as inline SVG,
like every other icon. A Google-hosted badge would add a third-party request, which the footer
promises does not exist.

## Locales

| Code | Landing | Policy | Notes |
|---|---|---|---|
| `es` | `/` | `/privacidad/` | Root. The `x-default` hreflang points at English. |
| `en` | `/en/` | `/en/privacy/` | One page for `en`, `en-US` and `en-GB` (US spelling, UK wording where it matters). |
| `es-419` | `/es-419/` | `/es-419/privacidad/` | |
| `de` | `/de/` | `/de/datenschutz/` | |
| `fr` | `/fr/` | `/fr/confidentialite/` | |
| `it` | `/it/` | `/it/privacy/` | |
| `ja` | `/ja/` | `/ja/privacy/` | |
| `ko` | `/ko/` | `/ko/privacy/` | |
| `ru` | `/ru/` | `/ru/privacy/` | |
| `zh` | `/zh/` | `/zh/privacy/` | Simplified Chinese. |

`LOCALES` in `build_site.py` is the single source for the folder, the `<html lang>`, the
`og:locale`, the native name in the switcher, the two paths, and the extra `hreflang` codes.
The switcher, the `hreflang` block and `sitemap.xml` are generated from it, so they cannot
disagree.

## Layout

| Path | What |
|---|---|
| `web/content/<code>.json` | Landing copy, labels and meta for one locale. |
| `web/content/<code>.privacy.html` | The policy body, one `<section id>` per topic. |
| `web/tools/templates/` | The page shells (head, hero, sections, policy wrapper). |
| `web/tools/build_site.py` | Renders everything and writes `sitemap.xml`. |
| `web/assets/css/site.css` | Every style, with the palette as custom properties at the top. |
| `web/assets/img/mark.svg` | The header/footer mark (lime pin on a graphite tile). |
| `web/assets/img/og.svg` → `og.png` | 1200×630 social card. |
| `web/assets/img/screens/*.webp` | The app screens alone, 540 px wide, in a 2x phone frame. |
| `web/tools/build_assets.py` | Regenerates the images from the repo's own assets. |
| `web/favicon.svg`, `robots.txt` | As named. `sitemap.xml` is generated. |
| `index.html`, `en/…`, `privacidad/…` | **Generated.** Do not edit. |

## Design

The palette is the app icon's: graphite, lime and steel blue.

| Token | Value | Use |
|---|---|---|
| `--bg` / `--bg-1` | `#080B0F` / `#0E1116` | Page and header |
| `--lime` | `#C6FF00` | Accent, calls to action, the wordmark's "Spot" |
| `--steel` | `#6B7F9C` | Background glows only |
| `--soft` / `--muted` | `#D7E2F5` / `#8FA0BE` | Body copy and secondary copy |

The site is dark only on purpose: it matches the screenshots and the icon. There is no theme
switch, and `color-scheme: dark` keeps form controls and scrollbars consistent.

Three layout rules matter on small screens. The header stacks its nav below 1024 px, because
five links plus the language menu and the badge do not fit on one row in German or French. On
phones the nav becomes a wrapped flex row (a 3-column grid would push a long label off the
edge). The screenshots become a horizontal `scroll-snap` strip, so the page does not grow six
phone screens tall.

The language menu is a `<details>` element: it opens without JavaScript, closes on a second
click and carries `hreflang`/`lang` on each link.

## Images

```bash
python3 web/tools/build_assets.py
```

It crops the phone screen out of the composed screenshots
(`store/screenshots/es/NN-*.png`, 1080×1920, geometry from `store/screenshots/frames.html`),
resizes to 540 px and writes WebP. The social card is rendered from `assets/img/og.svg` with
`rsvg-convert`, and the 180×180 touch icon from `store/brand/icon.svg`.

Re-run it when those screenshots change. The generated files are committed, so a deployment
never needs Python, ImageMagick or `rsvg-convert`.

## Adding a language

1. Add an entry to `LOCALES` in `web/tools/build_site.py` with its code, `<html lang>`,
   `og:locale`, native name, landing path, policy path and any extra `hreflang` codes.
2. Copy `web/content/es.json` and `web/content/es.privacy.html` to `<code>.json` and
   `<code>.privacy.html` and translate them (the JSON holds the landing, the HTML file the
   policy body).
3. Translate the meta title/description, the `alt` texts, the FAQ answers and the policy's
   "English is the reference" note.
4. Run `python3 web/tools/build_site.py`. The switcher, the `hreflang` tags and the sitemap
   update on every page by themselves.

The policy body uses stable English ids (`#stored`, `#leaves`, …) in every language, so a link
to `#permissions` works on all of them, and the table of contents is built from the `<h2>`s.

## The privacy policy

`PRIVACY_POLICY.md` at the repo root is the English reference. Each
`web/content/<code>.privacy.html` is its translation, and the Spanish page is the published
one. When the policy changes, update the Markdown and all the fragments in the
same commit, including the date. The translations were done by the project, not by a lawyer:
if one is ever used in a dispute, have a native speaker review it first.

## Deployment

Live at <https://autospot.dicren.com> since 2026-11-28: static files on the OVH VPS
(`prod.dicren.com`, `54.37.157.210`), served by the Caddy of the `edge` stack from
`/srv/autospot` (a read-only bind mount). The Caddy block and the rest of the VPS edge are
versioned in `~/Proyectos/NibblersLab/vps/edge/`; a change there is a NibblersLab change and is
not duplicated in this repo.

Deploy after rebuilding, from the repo root:

```bash
# content/, tools/ and this file are not needed at runtime
rsync -a --delete --exclude content --exclude tools --exclude README.md \
  web/ dicren@prod.dicren.com:/srv/autospot/
```

No restart: Caddy reads the files on every request. `/srv/autospot` belongs to `dicren`, so a
content deploy needs no root; only the Caddy block does.

The same `rsync` runs in CI: `.github/workflows/website.yml` deploys on every push to `master`
that touches `web/` and on every `v*` tag (an app version, so the site ships with the release).
It rebuilds first and fails if the committed pages are stale. The runner authenticates with the
`VPS_SSH_KEY` and `VPS_KNOWN_HOSTS` secrets; on the VPS that key is locked with `rrsync` to
writing inside `/srv/autospot`, with no shell and no read access.

DNS: `A autospot → 54.37.157.210` in OVH (`./scripts/ovh-dns.sh add A autospot
54.37.157.210`). The certificate is automatic (Caddy, HTTP-01). HTTPS is not optional: the links
the app and the store listing publish must resolve over TLS.

## Rules for agents

- Keep the promise in the footer: no analytics, no cookies, no third-party requests, no
  JavaScript. If something needs a script, it probably does not belong on this page.
- Edit `web/content/` and the templates, then rebuild. Never hand-edit the generated pages.
- Copy is in each language; code identifiers, CSS comments and this document are English,
  like the rest of the repo.
- The site is not part of the APK: do not add it to the Gradle build.
