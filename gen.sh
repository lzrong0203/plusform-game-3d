#!/usr/bin/env bash
# 原型素材：Codex 生圖。用法 gen.sh <名稱> <比例說明> [key]
set -u
cd "$(dirname "$0")"; n=$1; asp=$2; key=${3:-}
{ echo "Use your image generation tool. Generate exactly one image ($asp) and save it in the current directory as $n.png. Do not write or run any code to draw it, do not crop or edit the image afterwards; just generate it and save it. The attached image is a style reference only."
  echo; cat "prompts/$n.txt"; echo; [ -n "$key" ] && cat prompts/_key.txt; echo; cat prompts/_style.txt; } > "art_raw/$n.prompt.txt"
cd art_raw
nice -n 10 codex exec -c model_reasoning_effort=low --sandbox workspace-write --skip-git-repo-check "$(cat "$n.prompt.txt")" -i ref_title.png < /dev/null > "$n.log" 2>&1
[ -f "$n.png" ] && echo "OK $n" || echo "FAIL $n"
