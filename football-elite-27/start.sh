#!/usr/bin/env sh
# Arranca FOOTBALL ELITE 27 (compila si hace falta).
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then echo "Instala Node.js 18+ desde https://nodejs.org"; exit 1; fi
if [ ! -f dist/server.js ]; then npm install && npm run build || exit 1; fi
node dist/server.js
