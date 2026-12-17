#!/usr/bin/env bash
# Baterías de experimentos de equilibrio. Cada batería compara varias configuraciones de reglas
# con las mismas semillas y deja una ficha en docs/historico/experimentos/.
#
#   bash scripts/experimentos.sh [batería...]      p. ej.  bash scripts/experimentos.sh mano cartas
#
# Variables: GAMES (partidas por configuración), BOT, WORKERS.
set -euo pipefail
cd "$(dirname "$0")/.."

GAMES="${GAMES:-1000}"
BOT="${BOT:-ismcts:300}"
WORKERS="${WORKERS:-12}"
OUT=docs/historico/experimentos
mkdir -p "$OUT"

# run <nombre> <jugadores> <configs> [semilla]
run() {
  local name="$1" players="$2" configs="$3" seed="${4:-101}"
  echo ">> $name ($players jugadores)" >&2
  node src/sim/cli.ts --players "$players" --games "$GAMES" --bots "$BOT" --workers "$WORKERS" \
    --seed "$seed" --configs "$configs" --brief --out "$OUT/$name" > /dev/null
  # La ficha en Markdown es lo que se guarda; el JSON completo ocupa demasiado.
  rm -f "$OUT/$name.json"
}

battery() {
  case "$1" in
    candado)
      run 01-candado 2,3,4 "oficial,candado-libre,candado-inferioridad-estricta" ;;
    mano)
      run 02-mano 2,3,4 "oficial,handSize:3,handSize:5,handSize:6" ;;
    cartas)
      run 03-cartas-por-territorio 2,3,4 "oficial,cardsPerTerritory:3,cardsPerTerritory:5" ;;
    territorios)
      run 04-territorios-2j 2 "oficial,territoriesOnTable.2:2,territoriesOnTable.2:4"
      run 04-territorios-3j 3 "oficial,territoriesOnTable.3:3,territoriesOnTable.3:5"
      run 04-territorios-4j 4 "oficial,territoriesOnTable.4:3,territoriesOnTable.4:4,territoriesOnTable.4:6"
      run 04-territorios-5j 5 "oficial,territoriesOnTable.5:3,territoriesOnTable.5:4,territoriesOnTable.5:5" ;;
    puntuar)
      run 05-puntuar 2,3,4 "oficial,scoring.minCardsToScore:2,scoring.minCardsToScore:3,scoring.minCardsToScore:4,bono-desde-2-cartas,scoring.bonusMinCards:3" ;;
    bonos)
      run 06-bonos 2,3,4 "oficial,scoring.bonus.balance:4,scoring.bonus.balance:3,scoring.bonus.balance:2,scoring.bonus.allLocal:4+scoring.bonus.balance:4,scoring.bonus.balance:3+scoring.bonus.allLocal:3+scoring.bonus.monoOther:2+scoring.bonus.localMajority:2" ;;
    habilidades)
      run 07-habilidades 2,3,4 "oficial,cualquier-carta,mensajero-propio,abilities.messenger.maxValue:2,mensajero-cualquier-valor,ojeador-fondo,abilities.scout.look:3" ;;
    victoria)
      run 08-victoria 2,3,4 "oficial,ganar-3,victoria-puntos,victory.mode:points+victory.points:30,victory.mode:points+victory.points:30+points.strength:winner,victory.mode:points+victory.points:25+points.strength:winner+points.secondBonus:3,victoria-canje,territoriesToWin:3+victory.mode:hybrid+victory.exchange:20,territoriesToWin:3+victory.mode:hybrid+victory.exchange:12" ;;
    nuevas)
      run 09-cartas-nuevas 2,3,4 "oficial,carta-volteador,carta-volteador+abilities.flip.faceDownPoints:0,carta-alguacil,carta-heraldo,carta-volteador+carta-alguacil+carta-heraldo" ;;
    lucha)
      run 10-lucha 2,3,4 "oficial,tres-territorios,territorios-jugadores,desafio-3,desafio-3+ganar-3,tres-territorios+ganar-3,consuelo-roba,challenge.loserDraws:2,respuesta-doble" 202 ;;
    lucha5)
      run 10-lucha-5j 5 "oficial,tres-territorios,territorios-jugadores,tres-territorios+ganar-3,5j-3-territorios+consuelo-roba" 203 ;;
    bonos2)
      run 11-bonos-altos 2,3,4 "oficial,scoring.bonus.allLocal:4,scoring.bonus.allLocal:4+scoring.bonus.monoOther:3,scoring.bonus.allLocal:5+scoring.bonus.monoOther:3+scoring.bonus.localMajority:2,scoring.bonus.balance:6,scoring.bonus.localMajority:2" 204 ;;
    combos)
      run 12-combinaciones 2,3,4 "oficial,tres-territorios,territorios-max-3,tres-territorios+desafio-3,tres-territorios+desafio-3+ganar-3,tres-territorios+respuesta-doble,tres-territorios+scoring.bonus.allLocal:4+scoring.bonus.monoOther:3,tres-territorios+carta-volteador+abilities.flip.faceDownPoints:0,tres-territorios+victoria-canje" 301 ;;
    combos5)
      GAMES=600 run 12-combinaciones-5j 5 "oficial,tres-territorios,tres-territorios+desafio-3,tres-territorios+respuesta-doble,tres-territorios+scoring.bonus.allLocal:4+scoring.bonus.monoOther:3" 302 ;;
    robusto)
      # Las mismas comparaciones con una IA más simple y con una más fuerte: ¿se mantienen las conclusiones?
      GAMES=3000 BOT=greedy run 13-robustez-heuristico 2,3,4 "oficial,tres-territorios,territorios-max-3,tres-territorios+desafio-3,tres-territorios+respuesta-doble" 303
      GAMES=400 BOT=ismcts:1200 run 13-robustez-ia-fuerte 3,4 "oficial,tres-territorios,tres-territorios+desafio-3,tres-territorios+respuesta-doble" 304 ;;
    candado2)
      run 14-candado-alternativas 2,3,4 "tres-territorios,tres-territorios+candado-perdiendo,tres-territorios+candado-menos-que-alguno,tres-territorios+candado-libre" 305 ;;
    simplificar)
      run 15-simplificar-bonos 3,4 "tres-territorios,tres-territorios+scoring.bonus.monoOther:0,tres-territorios+scoring.bonus.localMajority:0,tres-territorios+scoring.bonus.monoOther:0+scoring.bonus.localMajority:0" 306 ;;
    dos)
      GAMES=3000 run 16-dos-jugadores 2 "oficial,territorios-max-3,ganar-3,territorios-max-3+ganar-3,desafio-3+ganar-3" 307 ;;
    final)
      # Validación de las propuestas con más partidas.
      GAMES=2000 BOT=ismcts:400 run 17-final 2,3,4 "oficial,tres-territorios,tres-territorios+dos-bonos,tres-territorios+dos-bonos+scoring.bonus.allLocal:4,tres-territorios+bonos-color-altos,tres-territorios+candado-igualdad" 501
      GAMES=1000 BOT=ismcts:400 run 17-final-5j 5 "oficial,tres-territorios,tres-territorios+dos-bonos,tres-territorios+candado-igualdad" 502 ;;
    parejas)
      run 18-cartas-parejas 2,3,4 "oficial,tres-territorios,carta-volteador+carta-alguacil,carta-volteador+carta-heraldo,carta-alguacil+carta-heraldo" ;;
    corregidas)
      # Tras fijar el autor que Ladrón y Mensajero solo afectan a la última carta y que el Candado no se juega en superioridad.
      run 19-reglas-corregidas 2,3,4 "oficial,cualquier-carta,candado-jugable-en-superioridad,mensajero-cualquier-valor,tres-territorios,tres-territorios+mensajero-cualquier-valor" 701 ;;
    *)
      echo "Batería desconocida: $1" >&2
      exit 1 ;;
  esac
}

if [ "$#" -eq 0 ]; then
  set -- candado mano cartas territorios puntuar bonos habilidades victoria nuevas lucha lucha5 bonos2 combos combos5 robusto candado2 simplificar dos final parejas corregidas
fi
for b in "$@"; do battery "$b"; done
echo "Fichas en $OUT/" >&2
