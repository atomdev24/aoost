#!/usr/bin/env bash
# Builds the 3D magazine into cms/static/magazine/mag3d.js (served as /magazine/mag3d.js).
# The journals runtime loads it only when the shelf has a magazine with a cover. Run `npm install` here once.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; out="$here/../cms/static/magazine"
mkdir -p "$out"
"$here/node_modules/.bin/esbuild" "$here/app.js" --bundle --format=iife --minify --outfile="$out/mag3d.js"
