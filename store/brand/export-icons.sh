#!/usr/bin/env bash
# Regenerate every AutoSpot launcher/store icon from store/brand/icon.svg.
# Requires: rsvg-convert, ImageMagick (magick).
set -euo pipefail

cd "$(dirname "$0")/../.."
BRAND="store/brand"
RES="app/src/main/res"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

render_full() {
  rsvg-convert -w "$1" -h "$1" "$BRAND/icon.svg" -o "$TMP/full-$1.png"
}

# Play Store icon: 512×512, 32-bit PNG, full square (no rounded corners).
render_full 512
magick "$TMP/full-512.png" -alpha set PNG32:app/src/main/ic_launcher-playstore.png

# Legacy launcher icons per density: 48dp at mdpi … 192px at xxxhdpi.
for pair in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  density="${pair%%:*}"
  size="${pair##*:}"
  render_full "$size"
  magick "$TMP/full-$size.png" -define webp:lossless=true "$RES/mipmap-$density/ic_launcher.webp"

  # Round legacy icon: same art clipped to a circle.
  magick -size "${size}x${size}" xc:black -fill white \
    -draw "circle $((size / 2)),$((size / 2)) $((size / 2)),1" "$TMP/mask-$size.png"
  magick "$TMP/full-$size.png" "$TMP/mask-$size.png" -alpha off \
    -compose CopyOpacity -composite -define webp:lossless=true \
    "$RES/mipmap-$density/ic_launcher_round.webp"
done

# Adaptive foreground: transparent, 108dp layers at every density.
for pair in mdpi:108 hdpi:162 xhdpi:216 xxhdpi:324 xxxhdpi:432; do
  density="${pair%%:*}"
  size="${pair##*:}"
  rsvg-convert -w "$size" -h "$size" "$BRAND/icon-foreground.svg" -o "$TMP/fg-$size.png"
  magick "$TMP/fg-$size.png" -define webp:lossless=true "$RES/mipmap-$density/ic_launcher_foreground.webp"
done

# Monochrome layer: separate single-colour silhouette, never the colour foreground.
for pair in mdpi:108 hdpi:162 xhdpi:216 xxhdpi:324 xxxhdpi:432; do
  density="${pair%%:*}"
  size="${pair##*:}"
  rsvg-convert -w "$size" -h "$size" "$BRAND/icon-monochrome.svg" -o "$TMP/mono-$size.png"
  magick "$TMP/mono-$size.png" -define webp:lossless=true "$RES/mipmap-$density/ic_launcher_monochrome.webp"
done

# Brand masters.
rsvg-convert -w 1024 -h 1024 "$BRAND/icon.svg" -o logo.png
rsvg-convert -w 512 -h 512 "$BRAND/icon.svg" -o logo512.png

# Play feature graphic: 1024×500, 24-bit PNG, no alpha.
rsvg-convert -w 1024 -h 500 "$BRAND/feature-graphic.svg" -o "$TMP/feature.png"
magick "$TMP/feature.png" -background '#0E1116' -alpha remove -alpha off \
  PNG24:"$BRAND/feature-graphic.png"
magick "$BRAND/feature-graphic.png" -background '#0E1116' -alpha remove -alpha off \
  PNG24:claim.png

# Quick proofs for review.
cp "$TMP/full-512.png" "$BRAND/preview-512.png"
rsvg-convert -w 48 -h 48 "$BRAND/icon.svg" -o "$BRAND/preview-48.png"
magick -size 192x192 xc:black -fill white -draw "circle 96,96 96,1" "$TMP/circle-192.png"
rsvg-convert -w 192 -h 192 "$BRAND/icon.svg" -o "$TMP/full-192.png"
magick "$TMP/full-192.png" "$TMP/circle-192.png" -alpha off \
  -compose CopyOpacity -composite "$BRAND/preview-circle-192.png"
rsvg-convert -w 192 -h 192 "$BRAND/icon-monochrome.svg" -o "$BRAND/preview-monochrome-192.png"

echo "Icons exported."
identify -format '%f %wx%h %[channels] %[opaque]\n' \
  app/src/main/ic_launcher-playstore.png \
  "$RES/mipmap-xxxhdpi/ic_launcher_foreground.webp" \
  "$RES/mipmap-xxxhdpi/ic_launcher_monochrome.webp" \
  "$RES/mipmap-xxxhdpi/ic_launcher.webp"
