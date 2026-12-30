#!/bin/bash
# Assemble la démo en un seul fichier HTML autonome : out/valbrume.html
cd "$(dirname "$0")/.." && mkdir -p out && npx esbuild demo/jeu.ts --bundle --format=iife --charset=utf8 --minify-whitespace --minify-syntax --target=safari16 --define:import.meta.url='"about:blank"' --outfile=out/jeu.js --log-level=error && node -e '
const fs=require("fs"),b=f=>fs.readFileSync(f).toString("base64");
const m=`<script>globalThis.MODELES={decor:"${b("src/seuil-decor.glb")}",leger:"${b("src/seuil-decor-leger.glb")}",veilleur:"${b("src/veilleur.glb")}",epee:"${b("demo/epee.glb")}",vallee:"${b("src/vallee.glb")}",monde:"${b("src/monde.glb")}"}</script>\n`;
const js=fs.readFileSync("out/jeu.js","utf8").replace(/<\/script/g,"<\\/script");
const h=fs.readFileSync("demo/page.html","utf8").replace("<!--SCRIPTS-->",()=>m+"<script>"+js+"</script>");fs.writeFileSync("out/valbrume.html",h);console.log("démo",(h.length/1048576).toFixed(2)+" Mo")'
