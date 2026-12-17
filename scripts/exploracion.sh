#!/usr/bin/env bash
# Exploración de variantes con el evaluador (ver docs/sistema-evaluacion.md).
# Uso: bash scripts/exploracion.sh sueltas|cartas|combos|extra|autor|candado|final1|final2|final3|finalistas
# Lo ya medido no se repite: si se corta, basta con volver a lanzarlo.
set -u
cd "$(dirname "$0")/.."
mkdir -p results
W="${WORKERS:-12}"
case "${1:-}" in
  sueltas|cartas|combos|extra|autor|candado|final1|final2|final3)
    node src/sim/evaluate.ts run --file "scripts/listas/variantes-$1.txt" --games 300 --skill 300 --tag base --workers "$W" > "results/$1.md" 2> "results/$1.log"
    ;;
  finalistas)
    # Muestra grande, otras partidas (otra semilla) y también 5 jugadores, para confirmar a los mejores.
    node src/sim/evaluate.ts run --file scripts/listas/variantes-finalistas.txt --players 2,3,4,5 --games 1000 --skill 600 --seed 4242 --tag final --workers "$W" > results/finalistas.md 2> results/finalistas.log
    ;;
  *)
    echo "Uso: bash scripts/exploracion.sh sueltas|cartas|combos|extra|autor|candado|final1|final2|final3|finalistas" >&2
    exit 1
    ;;
esac
echo "exploración: ${1} terminado"
