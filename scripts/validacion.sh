#!/usr/bin/env bash
# Mediciones para validar la nota de diversión (ver docs/sistema-evaluacion.md).
# Uso: bash scripts/validacion.sh [anclas|repeticion|voraz|fuerte|todo]
set -u
cd "$(dirname "$0")/.."
mkdir -p results
paso="${1:-todo}"
W="${WORKERS:-12}"

# 1. Variantes de control con la IA de referencia.
if [ "$paso" = anclas ] || [ "$paso" = todo ]; then
  node src/sim/evaluate.ts run --file scripts/listas/anclas.txt --games 300 --skill 300 --tag anclas --workers "$W" > results/anclas.md 2> results/anclas.log
fi
# 2. Las mismas, con otras partidas (otra semilla): fiabilidad.
if [ "$paso" = repeticion ] || [ "$paso" = todo ]; then
  node src/sim/evaluate.ts run --file scripts/listas/anclas.txt --games 300 --skill 300 --seed 9917 --tag anclas-b --workers "$W" > results/anclas-b.md 2> results/anclas-b.log
fi
# 3. Las mismas, con una IA que no anticipa y con una IA que piensa cuatro veces más.
if [ "$paso" = voraz ] || [ "$paso" = todo ]; then
  node src/sim/evaluate.ts run --file scripts/listas/anclas.txt --games 300 --skill 0 --bot greedy --tag nivel-voraz --workers "$W" > results/nivel-voraz.md 2> results/nivel-voraz.log
fi
if [ "$paso" = fuerte ] || [ "$paso" = todo ]; then
  node src/sim/evaluate.ts run --file scripts/listas/anclas.txt --games 150 --skill 0 --bot ismcts:1200 --tag nivel-1200 --workers "$W" > results/nivel-1200.md 2> results/nivel-1200.log
fi
echo "validación: $paso terminado"
