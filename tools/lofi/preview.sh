#!/usr/bin/env bash
# 錄一段 LoFi 試看：tools/lofi/preview.sh <day|dusk|night> <起格> <格數> <輸出.mp4>   要先開 npx vite（5291）；會先過負載關卡。TAKE=1|2|3 選第幾版小動作
m=${1:?}; a=${2:?}; n=${3:?}; out=${4:?}; cd "$(dirname "$0")/../.."
GATE_KIND=render; export GATE_KIND; source "$HOME/Projects/youtube_proj/motion/tools/pipeline/load_gate.sh"
set -euo pipefail      # 放在關卡後面：關卡裡的 ioreg | awk 提早結束，開著 pipefail 會整支中斷（141）
d=$(mktemp -d "${TMPDIR:-/tmp}/lofi.XXXXXX"); 
# 分兩半同時錄（每一格只看格數，兩半接起來跟一次錄完一樣）
h=$((a + n / 2)); node tools/lofi/shot.mjs "$d" rec "$m" "$a" "$h" & p1=$!; node tools/lofi/shot.mjs "$d" rec "$m" "$h" "$((a + n))" & p2=$!; wait $p1; wait $p2
[ "$(ls "${d:?}" | wc -l)" -eq "$n" ] || { echo "少格：$d"; exit 1; }
# JPEG 是 bt601 全範圍，影片要轉成 bt709 並標清楚，不然播放器會把顏色放亮、偏黃
nice -n 10 ffmpeg -v error -y -framerate 30 -start_number "$a" -i "$d/%05d.jpg" -an -vf "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:v libx264 -preset slow -crf 15 -movflags +faststart "$out"
rm -r "${d:?}"; ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames,duration -of csv=p=0 "$out"
