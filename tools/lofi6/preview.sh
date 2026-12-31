#!/usr/bin/env bash
# 錄一段 LoFi 第六集（無聲）：tools/lofi6/preview.sh <輸出.mp4> [起格] [格數]   要先開 npx vite（5291）；會先過負載關卡。BARS＝一圈幾小節（預設 8＝480 格）；正式版用 parts.sh（PART=A1 … 1920 格）
out=${1:?}; a=${2:-0}; n=${3:-480}; cd "$(dirname "$0")/../.."
PY=${PY:-$HOME/Projects/plusform-game/.venv/bin/python}; "$PY" -c "import numpy, PIL" || exit 1      # 檢查要用 numpy，排隊前先確認
GATE_KIND=render; export GATE_KIND; source "$HOME/Projects/youtube_proj/motion/tools/pipeline/load_gate.sh"
set -euo pipefail      # 放在關卡後面（原因同 tools/lofi/preview.sh）
d=$(mktemp -d "${TMPDIR:-/tmp}/lofi6.XXXXXX"); h=$((a + n / 2))
node tools/lofi6/shot.mjs "$d" rec "$a" "$h" & p1=$!; node tools/lofi6/shot.mjs "$d" rec "$h" "$((a + n))" & p2=$!; wait $p1; wait $p2
[ "$(ls "${d:?}" | wc -l)" -eq "$n" ] || { echo "少格：$d"; exit 1; }
nice -n 10 ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$d/%05d.jpg" -an -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:v libx264 -preset slow -crf ${CRF:-15} -movflags +faststart "$out"
r=0; "$PY" tools/lofi6/check.py "$out" "$d" "$n" || r=$?; if [ "$r" -eq 0 ]; then rm -r "${d:?}"; else echo "原圖留著：$d"; fi; ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$out"; exit $r
