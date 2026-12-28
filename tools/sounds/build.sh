#!/bin/sh
# Converts the recordings in assets/ to MP3 and creates the effect sounds. Needs ffmpeg.
set -e
cd "$(dirname "$0")/../.."
out=public/sounds
tmp=$(mktemp -d)
node tools/sounds/effects.ts "$tmp"
for f in "$tmp"/*.wav; do ffmpeg -v error -y -i "$f" -b:a 96k "$out/$(basename "$f" .wav).mp3" & done
level="loudnorm=I=-20:TP=-2"
ffmpeg -v error -y -i "assets/TownTheme.mp3" -vn -af "$level" -ar 44100 -b:a 112k $out/map-day.mp3 &
ffmpeg -v error -y -i "assets/night_tune3.ogg" -vn -af "$level" -ar 44100 -b:a 112k $out/map-night.mp3 &
ffmpeg -v error -y -t 60 -i "assets/Birds and Wind - Ambient.ogg" -vn -af "$level" -ar 44100 -b:a 96k $out/birds.mp3 &
for n in 1 2 3; do ffmpeg -v error -y -i "assets/jute-dh-steps/stepstone_$n.wav" -ac 1 -b:a 96k $out/footstep-$n.mp3 & done
wait
rm -r "$tmp"
