#!/usr/bin/env bash
# 錄第六集正式版（一段 32 小節＝1,920 格、無聲）：tools/lofi6/parts.sh <輸出資料夾> A1 B1 …      要先開 npx vite（5291）
# 每一段各自排隊（一段錄完就讓出位子，別的影片可以插進來）；檢查不過就停在那一段
set -euo pipefail
out=${1:?輸出資料夾}; shift; mkdir -p "$out"; here=$(cd "$(dirname "$0")" && pwd)
for p in "$@"; do
  echo "== $p $(date '+%m/%d %H:%M') 開始排隊"
  CRF=${CRF:-12} PART=$p GATE_3D=1 GATE_TIMEOUT_S=${GATE_TIMEOUT_S:-432000} bash "$here/preview.sh" "$out/$p.mp4" 0 1920
  "$HOME/Projects/plusform-game/.venv/bin/python" "$here/pops.py" "$out/$p.mp4" > "$out/$p.跳動.txt"; echo "== $p $(date '+%m/%d %H:%M') 好了"
done
