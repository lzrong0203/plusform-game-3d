#!/usr/bin/env bash
# 建模＋四個角度預覽（最多同時 MAXJ 隻，預設 2，不佔滿電腦）：build.sh <角色…>（預覽圖在 $PV）
cd "$(dirname "$0")"; export PV=${PV:-/private/tmp/claude-501/s/087249330176/scratchpad}
for n in "$@"; do rm -f "${PV:?}/pv_${n:?}.jpg" "${PV:?}/pv_${n:?}"_[abcd].png; done      # 先清舊預覽，建模失敗才不會誤看
for n in "$@"; do nice -n 10 /opt/homebrew/bin/blender -b --factory-startup -P chars.py -- "$n" 2>&1 | grep -E "EXPORTED|Error|error|Traceback|File|line" | head -12 & while [ "$(jobs -rp | wc -l)" -ge "${MAXJ:-2}" ]; do sleep .3; done; done; wait
python3 - "$PV" "$@" <<'P'
import sys, os; from PIL import Image
S=sys.argv[1]
for n in sys.argv[2:]:
    f=[f'{S}/pv_{n}_{k}.png' for k in 'abcd']
    if all(map(os.path.exists,f)):
        W=Image.new('RGB',(1880,576)); [W.paste(Image.open(p).convert('RGB').resize((470,576)),(i*470,0)) for i,p in enumerate(f)]; W.save(f'{S}/pv_{n}.jpg',quality=92)
P
