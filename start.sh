#!/bin/sh
# Linux / macOS terminal: ./start.sh starts JobFit. Installs dependencies the first time.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node.js 22 or later from https://nodejs.org, then try again."; exit 1; }
[ -d node_modules ] || npm install || exit 1
exec node server.js --open
