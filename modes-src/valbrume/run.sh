#!/bin/bash
# usage : run.sh bake/x.ts [args]
f=$1; shift; npx esbuild "$f" --bundle --platform=node --format=esm --packages=external --outfile=.tmp/$(basename $f .ts).mjs --log-level=error && node .tmp/$(basename $f .ts).mjs "$@"
