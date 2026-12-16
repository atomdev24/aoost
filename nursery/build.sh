#!/usr/bin/env bash
# Builds the nursery page into cms/static/nursery/ (copied to the site as /nursery/).
# Run `npm install` here once. The wall, shelf and resting plants are Blender Cycles renders
# (blender/nursery_scene.py); the plants you hover and turn are the GLB scans, drawn live with three.js.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/../cms/static/nursery"
mkdir -p "$out"
"$here/node_modules/.bin/esbuild" "$here/app.js" --bundle --format=iife --minify --define:SITE=true --outfile="$out/app.bundle.js"
cp "$here/index.html" "$out/index.html"
