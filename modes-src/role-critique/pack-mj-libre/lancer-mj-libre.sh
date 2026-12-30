#!/bin/sh
# MJ Libre : lance la voix de Verrou sur cette machine, et seulement sur cette machine.
cd "$(dirname "$0")" || exit 1
M=llama-server; [ -x moteur/llama-server ] && M=moteur/llama-server
if [ -f modele.gguf ]; then set -- -m modele.gguf; else set -- -hf ggml-org/gemma-4-E4B-it-GGUF:Q4_0 --no-mmproj; fi
exec "$M" "$@" --host 127.0.0.1 --port 8177 -c 12288 -np 2 --cache-ram 512 --jinja --cors-origins null
