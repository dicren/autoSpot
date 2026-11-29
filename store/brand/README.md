# AutoSpot brand assets

The launcher icon is generated from three SVG masters:

| File | Purpose |
|---|---|
| `icon.svg` | Full icon: graphite gradient, lime parking bay, blue-grey car, lime pin |
| `icon-foreground.svg` | Adaptive foreground without the background, transparent |
| `icon-monochrome.svg` | Single-colour silhouette for Android themed icons |

## Regenerate

```bash
./store/brand/export-icons.sh
```

The script writes:

- `res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.webp`
- `res/mipmap-*/ic_launcher_round.webp`
- `res/mipmap-*/ic_launcher_foreground.webp` — transparent, 108 dp layers.
- `res/mipmap-*/ic_launcher_monochrome.webp` — separate single-colour layer.
- `logo.png` and `logo512.png`.

The adaptive icon XMLs point at `@drawable/ic_launcher_background` (graphite
gradient), `@mipmap/ic_launcher_foreground` and
`@mipmap/ic_launcher_monochrome`. Never point `monochrome` at the colour
foreground: it is opaque and the themed icon becomes a solid square.

## Verify

```bash
./gradlew :app:processDebugResources
```

The exploration history lives in `store/icon-lab/` and is not shipped.
