#!/usr/bin/env bash
# 錄一段 LoFi 試看：tools/lofi/preview.sh <day|dusk|night> <起格> <格數> <輸出.mp4>   要先開 npx vite（5291）；會先過負載關卡
set -euo pipefail
m=${1:?}; a=${2:?}; n=${3:?}; out=${4:?}; cd "$(dirname "$0")/../.."
GATE_KIND=render; export GATE_KIND; source "$HOME/Projects/youtube_proj/motion/tools/pipeline/load_gate.sh"
d=$(mktemp -d "${TMPDIR:-/tmp}/lofi.XXXXXX"); node tools/lofi/shot.mjs "$d" rec "$m" "$a" "$((a + n))"
[ "$(ls "${d:?}" | wc -l)" -eq "$n" ] || { echo "少格：$d"; exit 1; }
nice -n 10 ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$d/%05d.jpg" -an -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -movflags +faststart "$out"
rm -r "${d:?}"; ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$out"
