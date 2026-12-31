#!/usr/bin/env bash
# 跨年橫式（key nye2027，1920×1080、30 fps、無聲）：tools/lofi6/nye_h.sh <輸出資料夾> P1 C D E P2      要先開 npx vite（5291）。要趕的時候前面加 LOAD_GATE=0
out=${1:?}; shift; mkdir -p "$out"; out=$(cd "$out" && pwd); cd "$(dirname "$0")/../.."
GATE_KIND=render; export GATE_KIND; source "$HOME/Projects/youtube_proj/motion/tools/pipeline/load_gate.sh"
set -euo pipefail; renice -n 10 $$ > /dev/null 2>&1 || true
for p in "$@"; do
  n=1920; [ "$p" = C ] && n=1320; d=$(mktemp -d "${TMPDIR:-/tmp}/nyeh.XXXXXX"); a=$((n / 3)); b=$((n * 2 / 3)); export PART=$p
  node tools/lofi6/shot.mjs "$d" rec 0 $a & p1=$!; node tools/lofi6/shot.mjs "$d" rec $a $b & p2=$!; node tools/lofi6/shot.mjs "$d" rec $b $n & p3=$!; wait $p1; wait $p2; wait $p3
  [ "$(ls "${d:?}" | wc -l)" -eq "$n" ] || { echo "少格：$d"; exit 1; }
  ffmpeg -v error -y -framerate 30 -i "$d/%05d.jpg" -an -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:v libx264 -preset medium -crf "${CRF:-12}" -g 30 -movflags +faststart "$out/$p.mp4"
  rm -r "${d:?}"; echo "== $p $(date '+%H:%M:%S') $(ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 "$out/$p.mp4")"
done
