#!/usr/bin/env bash
# 跨年直式短片（key nye2027，1080×1920、30 fps、816 格、無聲）：tools/lofi6/nye.sh <輸出.mp4> [起格] [格數]      要先開 npx vite（5291）
# 要趕上架、一段只錄兩三分鐘時：LOAD_GATE=0 bash tools/lofi6/nye.sh …
out=${1:?}; a=${2:-0}; n=${3:-816}; cd "$(dirname "$0")/../.."
GATE_KIND=render; export GATE_KIND; source "$HOME/Projects/youtube_proj/motion/tools/pipeline/load_gate.sh"
set -euo pipefail
d=$(mktemp -d "${TMPDIR:-/tmp}/nye.XXXXXX"); h=$((a + n / 2)); export PART=NY
node tools/lofi6/shot.mjs "$d" rec "$a" "$h" & p1=$!; node tools/lofi6/shot.mjs "$d" rec "$h" "$((a + n))" & p2=$!; wait $p1; wait $p2
[ "$(ls "${d:?}" | wc -l)" -eq "$n" ] || { echo "少格：$d"; exit 1; }
ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$d/%05d.jpg" -an -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:v libx264 -preset medium -crf "${CRF:-12}" -g 30 -movflags +faststart "$out"
rm -r "${d:?}"; ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$out"
