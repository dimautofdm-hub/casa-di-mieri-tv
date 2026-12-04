#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
source_icon="../mobile/apple-touch-icon-v3.png"
test -f "$source_icon"
cp "$source_icon" Sources/Assets.xcassets/BrandMark.imageset/brand.png
# Reuse the current mobile brand; a higher-resolution original is desirable for distribution.
sips -z 1024 1024 "$source_icon" --out Sources/Assets.xcassets/AppIcon.appiconset/AppIcon.png >/dev/null
