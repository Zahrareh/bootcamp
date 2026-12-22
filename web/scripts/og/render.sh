#!/usr/bin/env sh
# Renders og-image.html to the share images Next.js picks up by file name. Needs Chrome or Chromium.
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-$(command -v google-chrome || command -v chromium || command -v chromium-browser)}"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
  --window-size=1200,630 --screenshot="$PWD/../../src/app/opengraph-image.png" "file://$PWD/og-image.html"
cp ../../src/app/opengraph-image.png ../../src/app/twitter-image.png
