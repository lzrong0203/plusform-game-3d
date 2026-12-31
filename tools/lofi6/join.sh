#!/usr/bin/env bash
# 看接點用：A 段最後 8 小節 → 整段 B → A 段前 8 小節，配上選中的配樂樣本（96 秒）。只給人看燈光跟不跟得上音樂，不是正式音樂
#   tools/lofi6/join.sh <A.mp4> <B.mp4> <輸出.mp4>
# B 的樣本只有 24 小節（第 21～24 小節沒有大鼓），第 25～32 小節借它自己的第 9～16 小節
set -euo pipefail
a=${1:?}; b=${2:?}; out=${3:?}; m=${MUSIC:-$HOME/Projects/youtube_proj/output/lofi/lofi6_預覽}
nice -n 10 ffmpeg -v error -y -i "$a" -i "$b" -i "$m/A_可以工作.wav" -i "$m/B_晚會.wav" -filter_complex "
[0:v]split[v0][v1];[v0]trim=start_frame=1440:end_frame=1920,setpts=PTS-STARTPTS[p];[v1]trim=start_frame=0:end_frame=480,setpts=PTS-STARTPTS[r];[1:v]setpts=PTS-STARTPTS[q];[p][q][r]concat=n=3:v=1[v];
[2:a]asplit[a0][a1];[3:a]asplit[b0][b1];[a0]atrim=32:48,asetpts=PTS-STARTPTS[s0];[b0]atrim=0:48,asetpts=PTS-STARTPTS[s1];[b1]atrim=16:32,asetpts=PTS-STARTPTS[s2];[a1]atrim=0:16,asetpts=PTS-STARTPTS[s3];[s0][s1][s2][s3]concat=n=4:v=0:a=1,afade=t=in:d=0.02,afade=t=out:st=95:d=1[s]" \
  -map '[v]' -map '[s]' -r 30 -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -movflags +faststart "$out"
ffprobe -v error -show_entries stream=codec_type,nb_frames,duration -of csv=p=0 "$out"
