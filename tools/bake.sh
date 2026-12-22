#!/bin/sh
# Regenera assets/*.bin.gz, un archivo por personaje y en paralelo (macOS: usa el JavaScriptCore del sistema, sin instalar nada).
# Uso: tools/bake.sh [personaje ...]      p. ej. tools/bake.sh daniel hands
cd "$(dirname "$0")/.." && mkdir -p assets
[ $# -eq 0 ] && set -- alejandro daniel claudia pablo lucia miguel amigo hands
printf '%s\n' "$@" | xargs -P 4 -I{} sh -c '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc tools/bake-actors.js -- "$PWD/assets/{}.bin" {} > /dev/null && gzip -9nf "assets/{}.bin" || echo "error: {}"'
