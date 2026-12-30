@echo off
rem MJ Libre : lance la voix de Verrou sur cette machine, et seulement sur cette machine.
cd /d "%~dp0"
set M=llama-server
if exist moteur\llama-server.exe set M=moteur\llama-server.exe
set Q=-hf ggml-org/gemma-4-E4B-it-GGUF:Q4_0 --no-mmproj
if exist modele.gguf set Q=-m modele.gguf
echo Laissez cette fenetre ouverte pendant la partie. Le premier lancement telecharge environ 5 Go.
"%M%" %Q% --host 127.0.0.1 --port 8177 -c 12288 -np 2 --cache-ram 512 --jinja --cors-origins null
pause
