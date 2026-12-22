#!/usr/bin/env bash
# Assemble only public, static files. No payment server or preview configuration.
set -euo pipefail
cd "$(dirname "$0")"
out=${1:?Usage: ./build-pages.sh /absolute/new-directory}
[[ "$out" == /* && ! -e "$out" ]] || { echo 'Use a new absolute directory.' >&2; exit 1; }
cache="${XDG_CACHE_HOME:-$HOME/.cache}/picopako-pages"
mkdir -p "$cache" "$out"
cp _redirects index.html app.js i18n.js style.css "$out/"
build_date=$(date +%Y.%m.%d)
build_count=$(git rev-list --count HEAD 2>/dev/null || echo 0)
build_hash=$(git rev-parse --short=7 HEAD 2>/dev/null || echo unknown)
build_tag="v${build_date}.${build_count} · ${build_hash}"
sed -i.bak "s|__PICOPAKO_BUILD__|${build_tag}|g" "$out/index.html"
rm "$out/index.html.bak"
echo "Stamped homepage version: $build_tag"
build_hash=$(git rev-parse --short HEAD 2>/dev/null || echo dev)
sed -i.bak "s|__BUILD_HASH__|$build_hash|g" "$out/index.html"
rm "$out/index.html.bak"
cp -R assets "$out/"
printf '%s\n' '<!doctype html><meta charset="utf-8"><title>404</title><a href="/">404 · PicoPako</a>' > "$out/404.html"
while read -r project rev dir; do
  [[ "$project" =~ ^[a-z0-9-]+$ && "$rev" =~ ^[a-f0-9]{40}$ && "$dir" =~ ^(docs|\.)$ ]]
  echo "Building $project at ${rev:0:8}"
  archive="$cache/$project-$rev.tar.gz"
  if [[ ! -f "$archive" ]]; then
    tmp=$(mktemp "$cache/download.XXXXXXXX")
    trap 'rm -f "$tmp"' EXIT
    curl -fsSL --retry 3 "https://codeload.github.com/picopako/$project/tar.gz/$rev" -o "$tmp"
    tar -tzf "$tmp" >/dev/null
    mv "$tmp" "$archive"
    trap - EXIT
  fi
  dest="$out/$project"
  mkdir "$dest"
  if [[ "$dir" == docs ]]; then
    tar -xzf "$archive" -C "$dest" --strip-components=2 "$project-$rev/docs/"
    tar -xzf "$archive" -C "$dest" --strip-components=1 "$project-$rev/LICENSE"
  else
    tar -xzf "$archive" -C "$dest" --strip-components=1 --exclude='*/docs/*' --exclude='*/tests/*' --exclude='*/tools/*' --exclude='*/.git*' --exclude='*.test.cjs'
  fi
  test -s "$dest/index.html"
  grep -q "href=\"./$project/\"" index.html
done < projects.lock
if [[ "${PICOPAKO_BASELINE:-0}" != 1 ]]; then
  python3 performance/apply.py "$out"
fi
# The aquarium has a hard-coded back link to the old host.
sed -i.bak 's|href="https://picopako.github.io/"|href="/"|g' "$out/stillwater-aquarium/index.html"
rm "$out/stillwater-aquarium/index.html.bak"
if find "$out" \( -type l -o -size +26214400c -o -name '_worker.js' -o -name '.env*' \) -print | grep .; then
  echo 'Unsupported files in Pages output' >&2
  exit 1
fi
