#!/usr/bin/env bash
# LoFi 正式版：三種天色 × 三版小動作，各一圈 1885 格。tools/lofi/all.sh <輸出資料夾>   已經有的檔會跳過
out=${1:?}; cd "$(dirname "$0")/../.."
for k in 1 2 3; do for m in day dusk night; do f="$out/${m}_${k}.mp4"; [ -s "$f" ] && continue; TAKE=$k bash tools/lofi/preview.sh "$m" 0 1885 "$out/_錄製中.mp4" && mv "$out/_錄製中.mp4" "$f" && echo "$(date +%H:%M) 好了 $f" || echo "失敗 $m $k"; done; done
