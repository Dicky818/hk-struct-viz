#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/transfer-audit151/beam
REPO=/home/ubuntu/hk-struct-viz
BIN="$REPO/node_modules/.bin"
python3 reference.py > reference-stdout.json
mkdir -p compiled/utils
"$BIN/tsc" "$REPO/src/engine/beamSolver.ts" --outDir ./compiled --target ES2022 --module commonjs --moduleResolution node --skipLibCheck
"$BIN/esbuild" "$REPO/src/utils/elementTransfer.ts" --bundle --platform=node --format=cjs --define:import.meta.hot=undefined --outfile=compiled/utils/elementTransfer.js
node run-actual.cjs
python3 build-evidence.py
"$BIN/esbuild" import-proof.ts --bundle --platform=node --format=esm --define:import.meta.hot=undefined --outfile=import-proof.mjs
node import-proof.mjs
node threshold-probe.cjs
printf 'Complete. Product files were read only; no Git/CI/publishing operations.\n'
