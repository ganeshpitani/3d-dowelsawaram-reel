# usage: tools/sheet.sh <dir> <out.png> [cols] [width]
d=$1; o=$2; c=${3:-6}; w=${4:-360}; args=(); n=0
for f in $(ls $d/f*.png | sort); do args+=(-i $f); n=$((n+1)); done
fl=""; for i in $(seq 0 $((n-1))); do fl="$fl[$i:v]scale=$w:-1[v$i];"; done
ins=""; for i in $(seq 0 $((n-1))); do ins="$ins[v$i]"; done
ffmpeg -hide_banner -loglevel error -y "${args[@]}" -filter_complex "${fl}${ins}xstack=inputs=$n:grid=${c}x$(( (n+c-1)/c )):fill=black" -frames:v 1 $o
