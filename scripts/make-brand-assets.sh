#!/usr/bin/env bash
# Regenerate the app icons, splash image and in-app chest from the two brand
# originals in assets/brand/. Needs ImageMagick 7 (`magick`).
set -euo pipefail

cd "$(dirname "$0")/../assets"
CREAM='#FBF6EA'
LOGO=brand/logo.png              # full logo with name and tagline, white background
SOURCE=brand/chest-source.png    # the chest alone, transparent background

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# The chest, trimmed to its edges.
magick "$SOURCE" -trim +repage "$tmp/chest.png"

# In-app image: chest at 600 px wide.
magick "$tmp/chest.png" -resize 600x brand/chest.png

# Place the chest centred on a square canvas, fitted to a fraction of its side.
#   place <size> <fraction> <background> <output>
place() {
  local size=$1 fraction=$2 background=$3 out=$4
  local fit=$(( size * fraction / 100 ))
  magick -size "${size}x${size}" "xc:$background" \
    \( "$tmp/chest.png" -resize "${fit}x${fit}" \) -gravity center -composite "$out"
}

# Home-screen icon (iOS and older Android): chest on cream.
place 1024 80 "$CREAM" icon.png
magick icon.png -alpha off icon.png

# Android adaptive icon. The launcher masks it to a shape that can be as small
# as the central 66%, so the chest stays inside 60%.
place 512 60 none android-icon-foreground.png
magick -size 512x512 "xc:$CREAM" android-icon-background.png

# Themed (monochrome) icon: the chest's dark outlines as line art, same
# placement. Android tints it, so only the alpha matters.
magick "$tmp/chest.png" -resize 259x259 \
  \( +clone -alpha off -colorspace gray -threshold 30% -negate \) \
  \( -clone 0 -alpha extract \) \
  \( -clone 1 -clone 2 -compose multiply -composite \) \
  -delete 0-2 -background black -alpha shape "$tmp/lines.png"
magick -size 432x432 xc:none "$tmp/lines.png" -gravity center -composite android-icon-monochrome.png

# Favicon from the icon.
magick icon.png -resize 48x48 favicon.png

# Splash: the full logo on white, as a square.
magick "$LOGO" -trim +repage -resize 900x900 -background white -gravity center -extent 1024x1024 splash-icon.png

echo "Brand assets written to $(pwd)"
