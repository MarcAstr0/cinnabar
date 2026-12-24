#!/bin/bash
# Starts the game and opens it in the browser. Ctrl+C to stop. The port is fixed so the best score is kept.
cd "$(dirname "$0")"; U=http://127.0.0.1:8971/
if curl -s "$U" 2>/dev/null | grep -q '<title>Cinnabar'; then [ "$1" = --no-open ] || xdg-open "$U"; exit; fi
[ "$1" = --no-open ] || (sleep .7; xdg-open "$U" >/dev/null 2>&1) &
echo "Cinnabar: $U   (Ctrl+C to stop)"; exec python3 serve.py
