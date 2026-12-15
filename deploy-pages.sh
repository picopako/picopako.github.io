#!/usr/bin/env bash
set +x
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
./build-pages.sh "$work/site"

# Keep the CLI and caches outside the public tree.
version=4.173.1
prefix="${XDG_CACHE_HOME:-$HOME/.cache}/picopako-pages/wrangler-$version"
cli="$prefix/node_modules/.bin/wrangler"
if [[ ! -x "$cli" ]]; then
  npm install --prefix "$prefix" --no-audit --no-fund "wrangler@$version"
fi
if [[ -z ${CLOUDFLARE_API_TOKEN:-} || -z ${CLOUDFLARE_ACCOUNT_ID:-} ]]; then
  host=$(git config --local --get picopako.cloudflareHost || true)
  profile=$(git config --local --get picopako.cloudflareProfile || true)
  if [[ -z "$host" || ! "$profile" =~ ^[A-Za-z0-9_-]+$ ]]; then
    echo 'Configure Cloudflare environment variables or the local Git settings described in README.md.' >&2
    exit 1
  fi
  pair=$(ssh -o BatchMode=yes -o ConnectTimeout=15 -- "$host" \
    "cd ~/.config/cloudflare && cat '$profile-account.txt' && echo && cat '$profile.txt'")
  CLOUDFLARE_ACCOUNT_ID=$(printf '%s\n' "$pair" | head -n 1 | tr -d '[:space:]')
  CLOUDFLARE_API_TOKEN=$(printf '%s\n' "$pair" | tail -n 1 | tr -d '[:space:]')
  unset pair
  export CLOUDFLARE_ACCOUNT_ID CLOUDFLARE_API_TOKEN
fi
export WRANGLER_SEND_METRICS=false
"$cli" pages deploy "$work/site" --project-name=picopako --branch=main
