#!/bin/sh
# One command: events → text check → picture (resumable frames) → voice/score/foley mix → subtitles → masters → poster.
# Needs the library's core tier (setup.sh deps), the sample packs (fetched by the sampler) and ffmpeg 7 on PATH
# (FFMPEG7_DIR may point to a folder that holds it). Without a GPU: LEMO_ANGLE=swiftshader sh build.sh (about 4 h; frames.mjs resumes, --max N renders in batches).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
[ -n "$FFMPEG7_DIR" ] && PATH="$FFMPEG7_DIR:$PATH"
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
node core/render/events.mjs "$HERE"
node core/render/readcheck.mjs "$HERE" --q 'nogl=1' --step 0.05
node "$HERE/tools/frames.mjs" "$HERE" --fps 24 --workers 3 --q 'ss=1.5'
ffmpeg -y -loglevel error -framerate 24 -i "$HERE/out/frames/f_%05d.jpg" -c:v libx264 -preset medium -crf 14 -pix_fmt yuv420p "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
python3 "$HERE/tools/subs.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/gleichstrommotor-schulung-ohne-untertitel.mp4" 24 1
(cd "$HERE/out" && ffmpeg -y -loglevel error -i "$HERE/gleichstrommotor-schulung-ohne-untertitel.mp4" -vf "subtitles=subs.ass" -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -c:a copy -movflags +faststart "$HERE/gleichstrommotor-schulung.mp4")
ffmpeg -y -loglevel error -ss "${POSTER:-248}" -i "$HERE/gleichstrommotor-schulung-ohne-untertitel.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/gleichstrommotor-schulung.mp4"
