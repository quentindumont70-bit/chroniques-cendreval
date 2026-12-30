#!/bin/bash
# Tests sans navigateur : bash tests/lancer.sh
cd "$(dirname "$0")/.." && npx esbuild tests/*.test.ts --bundle --platform=node --format=esm --packages=external --outdir=.tmp/tests --out-extension:.js=.mjs --log-level=error && node --test .tmp/tests/*.mjs
