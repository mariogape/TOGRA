/**
 * Ventanas de la partida: resolución de desafío, Ojeador, descartes, reglas y fin de partida.
 */
import { ABILITY_ICON, ABILITY_LABEL, CARD_TYPES, CITY_LABEL, TERRITORIES, type Ability } from '../cards/catalog.ts';
import { BONUS_LABEL, BONUS_LETTER, ranking, type BonusKind } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';
import { VARIANTS } from '../rules/config.ts';
import { AbilityIcon, CardBack, CardFace, Modal, Pips, Shield, TerritoryFace, playerStyle } from './parts.tsx';
import { abilityRule, bonusText, tiebreakText } from './text.ts';
import type { ResolutionEvent } from './useGame.ts';

export function ResolutionModal({
  state,
  ev,
  names,
  onContinue,
}: {
  state: GameState;
  ev: ResolutionEvent;
  names: readonly string[];
  onContinue: () => void;
}) {
  const terr = TERRITORIES[ev.territory];
  if (ev.e === 'failed') {
    return (
      <Modal title={`Desafío sin ganador en ${terr.name}`} actions={<button className="btn btn-primary" autoFocus onClick={onContinue}>Continuar</button>}>
        <p>
          Nadie cumple el mínimo de cartas para puntuar. {ev.cleared ? 'Se descartan las cartas del territorio.' : 'El territorio y sus cartas siguen en la mesa.'}
        </p>
      </Modal>
    );
  }
  const ct = state.setup.cardType;
  const tb = tiebreakText(ev.tiebreak);
  const usesPoints = state.setup.config.victory.mode !== 'territories';
  return (
    <Modal
      wide
      title={`Desafío resuelto en ${terr.name}`}
      actions={
        <button className="btn btn-primary" autoFocus onClick={onContinue}>
          Continuar
        </button>
      }
    >
      <div className="resolve">
        <div className="resolve-terr">
          <TerritoryFace territory={ev.territory} />
          <p className={`city-tag city-${terr.city}`}>Territorio de {CITY_LABEL[terr.city]}</p>
          <p className="muted">Iniciado por {names[ev.initiator]}</p>
        </div>
        <ol className="resolve-rows">
          {ev.scores.map((sc) => {
            const won = sc.player === ev.winner;
            return (
              <li key={sc.player} className={`resolve-row ${won ? 'is-winner' : ''}`} style={playerStyle(sc.player)}>
                <div className="resolve-who">
                  <Shield player={sc.player} />
                  <strong>{names[sc.player]}</strong>
                  {won && <span className="win-tag">Conquista el territorio</span>}
                </div>
                <div className="resolve-cards">
                  {ev.piles[sc.player].map((c) => (
                    <span key={c} className="mini-card" title={ev.faceDown.includes(c) ? `Boca abajo (${CARD_TYPES[ct[c]].name})` : CARD_TYPES[ct[c]].name}>
                      {ev.faceDown.includes(c) ? <CardBack /> : <CardFace type={ct[c]} />}
                    </span>
                  ))}
                </div>
                <div className="resolve-math">
                  <span className="math-base">
                    <b>{sc.base}</b> base
                  </span>
                  <span className="math-bonus">{bonusText(sc)}</span>
                  <span className="math-total">{sc.total}</span>
                  {usesPoints && ev.gains[sc.player] > 0 && <span className="math-gain">+{ev.gains[sc.player]} puntos</span>}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {tb && <p className="resolve-note">{tb}</p>}
    </Modal>
  );
}

export function ScoutModal({
  state,
  options,
  onPick,
}: {
  state: GameState;
  options: Action[];
  onPick: (a: Action) => void;
}) {
  const cfg = state.setup.config.abilities.scout;
  const revealed = state.pending?.kind === 'scout' ? state.pending.revealed : [];
  const ct = state.setup.cardType;
  return (
    <Modal title="Ojeador: quédate con una carta">
      <p className="muted">
        {cfg.rest === 'discard' ? 'La otra se descarta.' : 'La otra vuelve al fondo del mazo.'}
      </p>
      <div className="scout-choices">
        {revealed.map((c) => {
          const action = options.find((a) => a.type === 'keep' && ct[a.card] === ct[c]);
          return (
            <button key={c} className="scout-card" disabled={!action} onClick={() => action && onPick({ type: 'keep', card: c })}>
              <CardFace type={ct[c]} />
              <span>Quedarme {CARD_TYPES[ct[c]].name}</span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export function DiscardModal({ state, onClose }: { state: GameState; onClose: () => void }) {
  const ct = state.setup.cardType;
  const counts = new Map<number, number>();
  for (const c of state.discard) counts.set(ct[c], (counts.get(ct[c]) ?? 0) + 1);
  const rows = [...counts.entries()].sort((a, b) => a[0] - b[0]);
  return (
    <Modal title={`Descartes (${state.discard.length})`} onClose={onClose} wide>
      {rows.length === 0 ? (
        <p className="muted">Todavía no se ha descartado ninguna carta.</p>
      ) : (
        <ul className="discard-grid">
          {rows.map(([type, n]) => (
            <li key={type}>
              <CardFace type={type} />
              <span className="count-tag">×{n}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

const BONUS_RULE: Record<BonusKind, string> = {
  balance: 'Puedes igualar tus puntos naranjas y azules (los grises cuentan como el color que convenga).',
  allLocal: 'No tienes ningún punto del color contrario al territorio.',
  monoOther: 'No tienes ningún punto del color del territorio.',
  localMajority: 'Tienes más puntos del color del territorio (contando los grises) que del otro.',
};

export function RulesModal({ config, numPlayers, onClose }: { config: RuleConfig; numPlayers: number; onClose: () => void }) {
  const active = VARIANTS.filter((v) => config.name.split('+').includes(v.key));
  const bonus = config.scoring.bonus;
  const cap = config.cardsPerTerritory;
  const abilitiesInDeck = new Set(
    CARD_TYPES.filter((t) => t.ability && (config.deck.copies[t.key] ?? t.copies) > 0).map((t) => t.ability as Ability),
  );
  return (
    <Modal title="Reglas de esta partida" onClose={onClose} wide>
      <div className="rules">
        <section>
          <h3>Objetivo</h3>
          <p>
            {config.victory.mode === 'points'
              ? `Gana quien llegue a ${config.victory.points} puntos`
              : `Gana quien conquiste ${config.territoriesToWin} territorios`}
            {config.teams ? ' entre los dos miembros de su equipo' : ''}.
            {config.victory.mode === 'hybrid' &&
              (config.victory.exchangeTiming === 'turn'
                ? ` En tu turno, además de jugar tu carta, puedes canjear ${config.victory.exchange} puntos por un territorio (los puntos sin canjear no cuentan).${
                    config.victory.exchangeTakesTerritory ? ' Al canjear coges la carta de arriba del mazo de territorios; si no quedan, el canje cuenta igual.' : ''
                  }`
                : ` Cada ${config.victory.exchange} puntos cuentan como un territorio.`)}{' '}
            {config.victory.settleTable &&
              `En cuanto alguien llega a la meta se hace el recuento final: los desafíos abiertos se resuelven en el acto; en los territorios sin desafío nadie conquista y cada jugador suma el valor de sus cartas, sin bonos${
                config.victory.mode === 'hybrid' && config.victory.exchangeTiming === 'turn' ? `; y quien tenga ${config.victory.exchange} puntos o más los canjea solo por territorios` : ''
              }. Gana quien tenga más territorios (a igualdad, más puntos; si no, quien llegó primero). `}
            {!config.victory.settleTable &&
              config.victory.finishOpenChallenges &&
              'Si alguien llega a la meta con otros desafíos abiertos, la partida sigue hasta que se resuelvan; entonces gana quien tenga más territorios (a igualdad, más puntos; si no, quien llegó primero). '}
            {!config.victory.settleTable &&
              config.victory.finalExchange &&
              config.victory.exchangeTiming === 'turn' &&
              `Al acabar la partida, quien tenga ${config.victory.exchange} puntos o más sin canjear los canjea automáticamente; gana quien tenga más territorios y, a igualdad, más puntos. `}
            En mesa hay{' '}
            {config.territoriesOnTable[numPlayers]} territorios.
            {config.territoryCopies > 1 &&
              ` El mazo de territorios lleva ${config.territoryCopies} cartas de cada territorio: pueden coincidir en la mesa dos iguales, y cada carta cuenta como un territorio.`}
          </p>
          {config.victory.mode !== 'territories' && (
            <p>
              Puntos: al resolverse un desafío,{' '}
              {config.points.strength === 'all'
                ? 'cada jugador suma la fuerza de su pila'
                : config.points.strength === 'losers'
                  ? 'el ganador se lleva el territorio y no suma puntos; los demás suman la fuerza de su pila'
                  : config.points.strength === 'winner'
                  ? 'el ganador suma la fuerza de su pila'
                  : 'nadie suma la fuerza de su pila'}
              {config.points.winnerBonus > 0 && `; el ganador, ${config.points.winnerBonus} más`}
              {config.points.secondBonus > 0 && `; el segundo, ${config.points.secondBonus}`}.
            </p>
          )}
          <h3>Tu turno</h3>
          <ol>
            <li>Juega 1 carta en un territorio (máximo {cap} tuyas por territorio y {config.maxPlayersPerTerritory} jugadores en cada uno).</li>
            <li>Resuelve su habilidad, si la tiene{config.abilities.mandatory ? ' (es obligatoria si tiene objetivo)' : ' (puedes no usarla)'}.</li>
            <li>
              Si llegas a {cap} cartas en ese territorio, {config.challenge.automatic ? 'se proclama un desafío' : 'puedes proclamar un desafío'}.
            </li>
            <li>Roba 1 carta.</li>
          </ol>
          <h3>Desafío</h3>
          <p>
            {config.challenge.responseRounds > 1
              ? `Cada rival tiene ${config.challenge.responseRounds} turnos para reaccionar (quien lo inició juega el suyo entre medias). `
              : 'Cada rival tiene un turno para reaccionar. '}
            {config.challenge.responseCards > 1 &&
              `Quien responde jugando en el territorio desafiado puede jugar ahí ${config.challenge.responseCards} cartas en ese turno, y roba otras tantas. `}
            {config.challenge.responseRounds > 1
              ? `La ${config.challenge.responseRounds === 2 ? 'segunda' : 'última'} vez que el turno vuelve a quien lo inició, antes de que juegue,`
              : 'Justo antes del siguiente turno de quien lo inició,'}{' '}
            gana el territorio la mayor fuerza total (puntos + un bono).{' '}
            {config.scoring.minCardsToScore > 1
              ? `Solo puntúan los jugadores con ${config.scoring.minCardsToScore} cartas allí.`
              : 'Puntúa cualquiera con cartas allí, aunque tenga menos de ' + cap + '.'}
          </p>
          <p>Desempates: mayor fuerza base, después más peso del color del territorio, después quien inició el desafío.</p>
          {config.challenge.onForeignMove && (
            <p>
              Si la carta de un rival ({config.abilities.messenger.ownOnly ? 'su Alguacil' : 'su Mensajero o su Alguacil'}) te deja con {cap} cartas, el desafío es tuyo
              {config.challenge.foreignResolve === 'round'
                ? ' (cuenta para el desempate), pero la respuesta se cuenta desde quien jugó esa carta: se resuelve justo antes de su siguiente turno, no del tuyo.'
                : ' y se resuelve antes de tu siguiente turno.'}
            </p>
          )}
          <p>
            Si tu carta número {cap} es un Candado:{' '}
            {config.challenge.lockAsFourth === 'onExpiry'
              ? 'el desafío se proclama cuando termina el bloqueo.'
              : config.challenge.lockAsFourth === 'none'
                ? 'bloquea y no se proclama desafío.'
                : 'el desafío se proclama al momento, los rivales tienen su turno con el territorio bloqueado y se resuelve justo antes de tu siguiente turno.'}
          </p>
        </section>
        <section>
          <h3>Bonos (solo se aplica el mayor)</h3>
          <ul className="rules-list">
            {(Object.keys(BONUS_RULE) as BonusKind[])
              .filter((k) => bonus[k] > 0)
              .map((k) => (
              <li key={k}>
                <b>
                  {BONUS_LETTER[k]}) {BONUS_LABEL[k]} +{bonus[k]}
                </b>
                <span>{BONUS_RULE[k]}</span>
              </li>
            ))}
          </ul>
          <h3>Habilidades</h3>
          <ul className="rules-list">
            {(Object.keys(ABILITY_LABEL) as Ability[])
              .filter((a) => abilitiesInDeck.has(a))
              .map((a) => (
              <li key={a}>
                <b>
                  {ABILITY_ICON[a]} {ABILITY_LABEL[a]}
                </b>
                <span>{abilityRule(a, config)}</span>
              </li>
            ))}
          </ul>
          {active.length > 0 && (
            <>
              <h3>Variantes activas</h3>
              <ul className="rules-list">
                {active.map((v) => (
                  <li key={v.key}>
                    <b>{v.label}</b>
                    <span>{v.description}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </Modal>
  );
}

export function GameOverModal({
  state,
  names,
  onAgain,
  onSetup,
  onExport,
  onReview,
}: {
  state: GameState;
  names: readonly string[];
  onAgain: () => void;
  onSetup: () => void;
  onExport: () => void;
  onReview: () => void;
}) {
  const teams = new Set(state.winners.map((p) => state.setup.teamOf[p]));
  const draw = teams.size !== 1;
  const who = state.winners.map((p) => names[p]).join(' y ');
  const reason =
    state.reason === 'conquest' || state.reason === 'points'
      ? null
      : state.reason === 'stalemate'
        ? 'Nadie podía jugar ni robar.'
        : state.reason === 'territoriesExhausted'
          ? 'Se acabaron los territorios.'
          : 'Se alcanzó el tope de turnos.';
  const challenges = (state.events ?? []).filter((e) => e.e === 'resolve').length;
  const usesPoints = state.setup.config.victory.mode !== 'territories';
  return (
    <Modal
      title={draw ? `Empate entre ${who}` : `${who} gana la partida`}
      wide
      actions={
        <>
          <button className="btn" onClick={onReview}>
            Ver la mesa
          </button>
          <button className="btn" onClick={onExport}>
            Guardar historial
          </button>
          <button className="btn" onClick={onSetup}>
            Cambiar ajustes
          </button>
          <button className="btn btn-primary" autoFocus onClick={onAgain}>
            Jugar otra
          </button>
        </>
      }
    >
      {reason && <p className="muted">{reason} Gana quien va por delante.</p>}
      <ol className="final-board">
        {ranking(state).map(({ player: p, place, territories, points }) => (
          <li key={p} className={state.winners.includes(p) ? 'is-winner' : ''} style={playerStyle(p)}>
            <div className="final-who">
              <span className="final-place">{place}.º</span>
              <Shield player={p} />
              <strong>{names[p]}</strong>
              <span className="final-score">
                {territories} {territories === 1 ? 'territorio' : 'territorios'}
                {usesPoints && ` · ${points} ${points === 1 ? 'punto' : 'puntos'}`}
              </span>
              {state.exchanged[p] > 0 && (
                <span className="muted">({state.exchanged[p]} {state.exchanged[p] === 1 ? 'canjeado' : 'canjeados'})</span>
              )}
            </div>
            <div className="final-terrs">
              {state.conquered[p].length === 0 && state.exchanged[p] === 0 && <span className="muted">Sin territorios</span>}
              {/* Con el mazo doble un jugador puede tener dos cartas del mismo territorio: la clave no puede ser el territorio. */}
              {state.conquered[p].map((t, i) => (
                <span key={`c${i}`} className="mini-terr" title={TERRITORIES[t].name}>
                  <TerritoryFace territory={t} />
                </span>
              ))}
              {state.exchangeCards[p].map((t, i) => (
                <span key={`x${i}`} className="mini-terr" title={`${TERRITORIES[t].name} (canjeado)`}>
                  <TerritoryFace territory={t} />
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <p className="muted">
        {state.turn} turnos · {challenges} desafíos resueltos
      </p>
    </Modal>
  );
}

/** Tarjeta de detalle de una carta de influencia, con la regla vigente. */
export function CardDetail({ type, config }: { type: number; config: RuleConfig }) {
  const t = CARD_TYPES[type];
  return (
    <div className="detail">
      <CardFace type={type} />
      <div className="detail-text">
        <h3>{t.name}</h3>
        {t.experimental && <p className="muted">Carta de prueba, propuesta en el feedback.</p>}
        <p className="detail-points">
          <Pips type={type} /> <AbilityIcon type={type} />
        </p>
        {t.ability ? (
          <p>
            <b>{ABILITY_LABEL[t.ability]}.</b> {abilityRule(t.ability, config)}
          </p>
        ) : (
          <p className="muted">Sin habilidad.</p>
        )}
      </div>
    </div>
  );
}

export function TerritoryDetail({ territory }: { territory: number }) {
  const t = TERRITORIES[territory];
  return (
    <div className="detail">
      <TerritoryFace territory={territory} />
      <div className="detail-text">
        <h3>{t.name}</h3>
        <p className={`city-tag city-${t.city}`}>Territorio de {CITY_LABEL[t.city]}</p>
        <p>{t.blurb}</p>
      </div>
    </div>
  );
}
