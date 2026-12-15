#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
"${CXX:-clang++}" --target=wasm32 -std=c++17 -O3 -nostdlib -fno-exceptions -fno-rtti -ffp-contract=off \
  -Wl,--no-entry,--export=transform,--export=filter,--export=__heap_base,--export-memory,--strip-all \
  visibility.cpp -o visibility.wasm
