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
    \( "$tmp/chest.png" -resize "${fit}x${fit}" \) -gravity center -composite -depth 8 "$out"
}

# Home-screen icon (iOS and older Android): chest on cream.
place 1024 80 "$CREAM" icon.png
magick icon.png -alpha off -depth 8 icon.png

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
magick icon.png -resize 48x48 -depth 8 favicon.png

# Splash: the chest and name (the tagline is cut off: too small to read here).
# Android masks the splash icon to a circle 2/3 of the canvas wide, so the
# logo is fitted to 620 px of 1024 to keep its corners inside that circle.
# The logo's background is near-white (253); it is made pure white first.
magick "$LOGO" -crop 1536x895+0+0 +repage -fuzz 2% -fill white -opaque 'srgb(253,253,253)' \
  -fuzz 5% -trim +repage -resize 620x620 -background white -gravity center -extent 1024x1024 \
  -alpha off -depth 8 splash-icon.png

# Dark splash: the chest alone, since the name's navy letters vanish on a dark
# background (set in app.json). Sized to fit the same circle.
magick -size 1024x1024 xc:none \( "$tmp/chest.png" -resize 540x540 \) \
  -gravity center -composite -depth 8 splash-icon-dark.png

echo "Brand assets written to $(pwd)"
