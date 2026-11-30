#!/usr/bin/env bash
# Suma locución (Piper, voz es_AR "daniela", local) y música al video mudo.
# Uso: tools/video/voz.sh <video_mudo.mp4> <locucion.tsv> <salida.mp4>
# locucion.tsv: "segundo<TAB>texto" por línea. Requiere: piper-tts y numpy (pip), el modelo
# es_AR-daniela-high.onnx (+ .json) de huggingface.co/rhasspy/piper-voices en $PIPER_MODEL, y ffmpeg.
set -euo pipefail
V="$1"; L="$2"; OUT="$3"; W=$(mktemp -d)
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
python3 "$(dirname "$0")/musica.py" "$W/musica.wav" "$DUR"
ins=""; flt=""; mix=""; i=0
while IFS=$'\t' read -r st txt; do
  i=$((i+1)); echo "$txt" | piper -m "$PIPER_MODEL" --length-scale 0.92 --sentence-silence 0.15 -f "$W/l$i.wav" >/dev/null 2>&1
  ms=$(python3 -c "print(int($st*1000))"); ins="$ins -i $W/l$i.wav"; flt="$flt[$i:a]aresample=44100,adelay=$ms|$ms,volume=1.6[v$i];"; mix="$mix[v$i]"
done < "$L"
m=$((i+1))
ffmpeg -y -loglevel error -i "$V" $ins -i "$W/musica.wav" -filter_complex "${flt}${mix}amix=inputs=$i:normalize=0,apad=whole_dur=$DUR[voz];[voz]asplit[v1][v2];[$m:a]volume=0.32[mu];[mu][v1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=500[md];[md][v2]amix=inputs=2:normalize=0,volume=2.2,alimiter=limit=0.8[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest "$OUT"
rm -rf "$W"; echo "listo: $OUT"
