#!/bin/zsh -l
# macOS: double-click to start JobFit. Installs dependencies the first time.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Install Node.js 22 or later from https://nodejs.org, then try again."; read -k1; exit 1; }
[ -d node_modules ] || npm install || { read -k1; exit 1; }
node server.js --open
