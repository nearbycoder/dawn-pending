#!/bin/sh
# Optional capture. The static site already includes all finished media.
set -eu
cd "$(dirname "$0")/.."
node production/capture.mjs --stills
node production/capture.mjs
python3 production/mix.py
