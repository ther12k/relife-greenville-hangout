#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
output_dir=${1:-.}
mkdir -p -- "$output_dir"

build() {
  local stem=$1 view=$2 size=$3 source=$4
  npx --offline --yes sculta-3d@0.4.7 eval --scene --strict \
    --out "$output_dir/$stem.glb" --render "$output_dir/$stem.png" \
    --size "$size" --view "$view" "$source"
}

build monument front 1200 monument.sculta
build pos_satpam iso 1020 pos_satpam.sculta

# Evaluate all parts together to check the actual exported scene transforms.
assembly=$(mktemp)
trap 'rm -f -- "$assembly"' EXIT
{
  cat entrance_context.sculta
  printf '\n'
  awk '/^[[:alnum:]_]+ = / { $0 = $0 " | move(0,7.30,0.12) | group(\"gapura\")" } 1' monument.sculta
  printf '\n'
  awk '/^[[:alnum:]_]+ = / { $0 = $0 " | rot(0,0,180) | move(0,-6.05,0.12) | group(\"pos_satpam\")" } 1' pos_satpam.sculta
} > "$assembly"
build entrance_v3 iso 1200 "$assembly"
