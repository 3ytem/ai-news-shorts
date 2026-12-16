#!/bin/zsh
# Render an episode, run every check, and write work/final.jpg (a strip of the finished video). engine/finish.sh episodes/<slug>
cd "$(dirname "$0")/.."; FF=node_modules/@ffmpeg-installer/darwin-arm64/ffmpeg; until mkdir models-cache/.heavy 2>/dev/null; do sleep 3; done; trap 'rmdir models-cache/.heavy 2>/dev/null' EXIT
node engine/build.mjs $1 2>&1 | grep -E "sync|SYNC|smooth|STUMBLE|tone|TONE|pacing|layout|LAYOUT|voice is|strob|STROB|rror|Not building|no sound called|^ - "
F=$1/short.mp4; [ $F -nt $1/work/timeline.json ] || { echo "RENDER FAILED: no new video. Run node engine/build.mjs $1 to see why"; exit 1; }; $FF -hide_banner -i $F -af ebur128=peak=true -f null - 2>&1 | grep -E "Duration|^ +(I|Peak):" | tr '\n' ' '; echo
$FF -v error -y -i $F -vf "fps=$(node -e "console.log(54.5/JSON.parse(require('fs').readFileSync('$1/work/timeline.json')).duration)"),scale=170:-1,tile=11x5" -frames:v 1 $1/work/final.jpg
$FF -v error -y -i $F -ar 16000 -ac 1 $1/work/final.wav; D=$(node -e "console.log(Math.ceil(JSON.parse(require('fs').readFileSync('$1/work/timeline.json')).duration))"); for s in $(seq 0 22 $((D-3))); do $FF -v error -y -ss $s -t 24 -i $1/work/final.wav $1/work/piece.wav; whisper-cli -m models-cache/ggml-base.en.bin -f $1/work/piece.wav -np -nt 2>/dev/null | tr '\n' ' '; done; echo
