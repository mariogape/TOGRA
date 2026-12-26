/**
 * Ventanas de la partida: resolución de desafío, Ojeador, descartes, reglas y fin de partida.
 */
import { useState } from 'react';
import { ABILITY_LABEL, CARD_TYPES, CITY_LABEL, TERRITORIES, type Ability } from '../cards/catalog.ts';
import { AbilitySeal } from './abilityIcons.tsx';
import { BONUS_LETTER, ranking, type BonusKind } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';
import { VARIANTS } from '../rules/config.ts';
import { count, listAnd, ordinal, tr } from './i18n.ts';
import { abilityName, bonusName, territoryBlurb, territoryName, typeName, variantText } from './labels.ts';
import { AbilityIcon, CardBack, CardFace, Modal, Pips, Shield, TerritoryFace, playerStyle } from './parts.tsx';
import { Rulebook } from './Rulebook.tsx';
import { abilityRule, activeVariants, bonusText, followsRulebook, pointsText, tiebreakText, winText } from './text.ts';
import type { ResolutionEvent, RoomControls } from './useGame.ts';
import { zoomCard, zoomTerritory } from './Zoom.tsx';

const cityTag = (city: 'toledo' | 'granada'): string => tr(`Territorio de ${CITY_LABEL[city]}`, `${CITY_LABEL[city]} territory`);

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
  const where = territoryName(ev.territory);
  if (ev.e === 'failed') {
    return (
      <Modal
        title={tr(`Desafío sin ganador en ${where}`, `Challenge with no winner in ${where}`)}
        actions={
          <button className="btn btn-primary" autoFocus onClick={onContinue}>
            {tr('Continuar', 'Continue')}
          </button>
        }
      >
        <p>
          {tr('Nadie cumple el mínimo de cartas para puntuar.', 'Nobody has the minimum number of cards to score.')}{' '}
          {ev.cleared
            ? tr('Se descartan las cartas del territorio.', 'The cards on the territory are discarded.')
            : tr('El territorio y sus cartas siguen en la mesa.', 'The territory and its cards stay on the table.')}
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
      title={tr(`Desafío resuelto en ${where}`, `Challenge resolved in ${where}`)}
      actions={
        <button className="btn btn-primary" autoFocus onClick={onContinue}>
          {tr('Continuar', 'Continue')}
        </button>
      }
    >
      <div className="resolve">
        <div className="resolve-terr">
          <TerritoryFace territory={ev.territory} />
          <p className={`city-tag city-${terr.city}`}>{cityTag(terr.city)}</p>
          <p className="muted">{tr(`Iniciado por ${names[ev.initiator]}`, `Started by ${names[ev.initiator]}`)}</p>
        </div>
        <ol className="resolve-rows">
          {ev.scores.map((sc) => {
            const won = sc.player === ev.winner;
            return (
              <li key={sc.player} className={`resolve-row ${won ? 'is-winner' : ''}`} style={playerStyle(sc.player)}>
                <div className="resolve-who">
                  <Shield player={sc.player} />
                  <strong>{names[sc.player]}</strong>
                  {won && <span className="win-tag">{tr('Conquista el territorio', 'Conquers the territory')}</span>}
                </div>
                <div className="resolve-cards">
                  {ev.piles[sc.player].map((c) => (
                    <span
                      key={c}
                      className="mini-card"
                      data-zoom={zoomCard(ct[c])}
                      title={ev.faceDown.includes(c) ? tr(`Boca abajo (${typeName(ct[c])})`, `Face down (${typeName(ct[c])})`) : typeName(ct[c])}
                    >
                      {ev.faceDown.includes(c) ? <CardBack /> : <CardFace type={ct[c]} />}
                    </span>
                  ))}
                </div>
                <div className="resolve-math">
                  <span className="math-base">
                    <b>{sc.base}</b> {tr('base', 'base')}
                  </span>
                  <span className="math-bonus">{bonusText(sc)}</span>
                  <span className="math-total">{sc.total}</span>
                  {usesPoints && ev.gains[sc.player] > 0 && <span className="math-gain">+{pointsText(ev.gains[sc.player])}</span>}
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
    <Modal title={tr('Ojeador: quédate con una carta', 'Scout: keep one card')}>
      <p className="muted">
        {cfg.rest === 'discard' ? tr('La otra se descarta.', 'The other is discarded.') : tr('La otra vuelve al fondo del mazo.', 'The other goes to the bottom of the deck.')}
      </p>
      <div className="scout-choices">
        {revealed.map((c) => {
          const action = options.find((a) => a.type === 'keep' && ct[a.card] === ct[c]);
          return (
            <button key={c} className="scout-card" disabled={!action} onClick={() => action && onPick({ type: 'keep', card: c })}>
              <CardFace type={ct[c]} />
              <span>{tr(`Quedarme ${typeName(ct[c])}`, `Keep ${typeName(ct[c])}`)}</span>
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
    <Modal title={tr(`Descartes (${state.discard.length})`, `Discard pile (${state.discard.length})`)} onClose={onClose} wide>
      {rows.length === 0 ? (
        <p className="muted">{tr('Todavía no se ha descartado ninguna carta.', 'No cards have been discarded yet.')}</p>
      ) : (
        <ul className="discard-grid">
          {rows.map(([type, n]) => (
            <li key={type} data-zoom={zoomCard(type)}>
              <CardFace type={type} />
              <span className="count-tag">×{n}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

const bonusRule = (k: BonusKind): string => {
  switch (k) {
    case 'balance':
      return tr(
        'Puedes igualar tus puntos naranjas y azules (los grises cuentan como el color que convenga).',
        'You can make your orange and blue points equal (gray points count as whichever color you need).',
      );
    case 'allLocal':
      return tr('No tienes ningún punto del color contrario al territorio.', 'You have no points of the color opposite to the territory.');
    case 'monoOther':
      return tr('No tienes ningún punto del color del territorio.', 'You have no points of the territory’s color.');
    case 'localMajority':
      return tr(
        'Tienes más puntos del color del territorio (contando los grises) que del otro.',
        'You have more points of the territory’s color (counting gray points) than of the other.',
      );
  }
};

const BONUSES: readonly BonusKind[] = ['balance', 'allLocal', 'monoOther', 'localMajority'];

/**
 * El botón «Reglas»: el reglamento maquetado de la versión de producción y, en otra pestaña, las reglas exactas
 * de la partida. Si la partida usa otras reglas, se abre por estas.
 */
export function RulesModal({ config, numPlayers, onClose }: { config: RuleConfig; numPlayers: number; onClose: () => void }) {
  const exact = followsRulebook(config);
  const [tab, setTab] = useState<'book' | 'game'>(exact ? 'book' : 'game');
  return (
    <Modal
      title={tr('Reglas', 'Rules')}
      onClose={onClose}
      wide
      className="modal-rules"
      head={
        <div className="tabs" role="tablist" aria-label={tr('Reglas', 'Rules')}>
          <button role="tab" aria-selected={tab === 'book'} className={tab === 'book' ? 'is-on' : ''} onClick={() => setTab('book')}>
            {tr('Reglamento', 'Rulebook')}
          </button>
          <button role="tab" aria-selected={tab === 'game'} className={tab === 'game' ? 'is-on' : ''} onClick={() => setTab('game')}>
            {tr('Reglas de esta partida', 'Rules of this game')}
          </button>
        </div>
      }
    >
      {!exact && (
        <p className="muted">
          {tr(
            'Esta partida cambia reglas del reglamento, que explica la versión de producción.',
            'This game changes some rules of the rulebook, which explains the production version.',
          )}
        </p>
      )}
      {tab === 'book' ? <Rulebook /> : <GameRules config={config} numPlayers={numPlayers} />}
    </Modal>
  );
}

/** Las reglas exactas de una partida, según su configuración. */
export function GameRules({ config, numPlayers }: { config: RuleConfig; numPlayers: number }) {
  const active = activeVariants(config).map((k) => VARIANTS.find((v) => v.key === k)!);
  const bonus = config.scoring.bonus;
  const cap = config.cardsPerTerritory;
  const { victory, points, challenge, abilities } = config;
  const onTurn = victory.mode === 'hybrid' && victory.exchangeTiming === 'turn';
  const abilitiesInDeck = new Set(
    CARD_TYPES.filter((t) => t.ability && (config.deck.copies[t.key] ?? t.copies) > 0).map((t) => t.ability as Ability),
  );
  const strength = {
    all: tr('cada jugador suma la fuerza de su pila', 'each player scores the strength of their pile'),
    losers: tr(
      'el ganador se lleva el territorio y no suma puntos; los demás suman la fuerza de su pila',
      'the winner takes the territory and scores no points; the others score the strength of their pile',
    ),
    winner: tr('el ganador suma la fuerza de su pila', 'the winner scores the strength of their pile'),
    none: tr('nadie suma la fuerza de su pila', 'nobody scores the strength of their pile'),
  }[points.strength];
  return (
    <div className="rules">
      <section>
        <h3>{tr('Objetivo', 'Goal')}</h3>
        <p>
          {victory.mode === 'points'
            ? tr(`Gana quien llegue a ${victory.points} puntos`, `The first player to reach ${victory.points} points wins`)
            : victory.settleTable
              ? tr(`La partida termina en cuanto alguien reúne ${config.territoriesToWin} territorios`, `The game ends as soon as someone has ${config.territoriesToWin} territories`)
              : tr(`Gana quien conquiste ${config.territoriesToWin} territorios`, `The first player to conquer ${config.territoriesToWin} territories wins`)}
          {config.teams ? tr(' entre los dos miembros de su equipo', ', counting both members of their team') : ''}.
          {victory.mode === 'hybrid' &&
            (onTurn
              ? tr(
                  ` En tu turno, además de jugar tu carta, puedes canjear ${victory.exchange} puntos por un territorio${victory.settleTable ? '' : ' (los puntos sin canjear no cuentan)'}.`,
                  ` On your turn, besides playing your card, you may exchange ${victory.exchange} points for a territory${victory.settleTable ? '' : ' (unexchanged points do not count)'}.`,
                ) +
                (victory.exchangeTakesTerritory
                  ? tr(
                      ' Al canjear coges la carta de arriba del mazo de territorios; si no quedan, el canje cuenta igual.',
                      ' When you exchange, you take the top card of the territory deck; if none are left, the exchange still counts.',
                    )
                  : '')
              : tr(` Cada ${victory.exchange} puntos cuentan como un territorio.`, ` Every ${victory.exchange} points count as a territory.`))}{' '}
          {victory.settleTable &&
            tr(
              `En cuanto alguien llega a la meta se hace el recuento final: los desafíos abiertos se resuelven en el acto; en los territorios sin desafío nadie conquista y cada jugador suma el valor de sus cartas, sin bonos${
                onTurn ? `; y quien tenga ${victory.exchange} puntos o más los canjea solo por territorios` : ''
              }. Gana quien tenga más territorios (a igualdad, más puntos; si no, quien llegó primero). `,
              `As soon as someone reaches the goal, the final scoring takes place: open challenges are resolved on the spot; on territories without a challenge nobody conquers and each player scores the value of their cards, with no bonus${
                onTurn ? `; and anyone with ${victory.exchange} points or more exchanges them automatically for territories` : ''
              }. The player with the most territories wins (if tied, the most points; otherwise, whoever got there first). `,
            )}
          {!victory.settleTable &&
            victory.finishOpenChallenges &&
            tr(
              'Si alguien llega a la meta con otros desafíos abiertos, la partida sigue hasta que se resuelvan; entonces gana quien tenga más territorios (a igualdad, más puntos; si no, quien llegó primero). ',
              'If someone reaches the goal while other challenges are open, the game goes on until they are resolved; then the player with the most territories wins (if tied, the most points; otherwise, whoever got there first). ',
            )}
          {!victory.settleTable &&
            victory.finalExchange &&
            victory.exchangeTiming === 'turn' &&
            tr(
              `Al acabar la partida, quien tenga ${victory.exchange} puntos o más sin canjear los canjea automáticamente; gana quien tenga más territorios y, a igualdad, más puntos. `,
              `When the game ends, anyone with ${victory.exchange} or more unexchanged points exchanges them automatically; the player with the most territories wins and, if tied, the most points. `,
            )}
          {tr(`En mesa hay ${config.territoriesOnTable[numPlayers]} territorios.`, `There are ${config.territoriesOnTable[numPlayers]} territories on the table.`)}
          {config.territoryCopies > 1 &&
            tr(
              ` El mazo de territorios lleva ${config.territoryCopies} cartas de cada territorio: pueden coincidir en la mesa dos iguales, y cada carta cuenta como un territorio.`,
              ` The territory deck has ${config.territoryCopies} cards of each territory: two of the same can be on the table, and each card counts as one territory.`,
            )}
        </p>
        {victory.mode !== 'territories' && (
          <p>
            {tr('Puntos: al resolverse un desafío, ', 'Points: when a challenge is resolved, ')}
            {strength}
            {points.winnerBonus > 0 && tr(`; el ganador, ${points.winnerBonus} más`, `; the winner, ${points.winnerBonus} more`)}
            {points.secondBonus > 0 && tr(`; el segundo, ${points.secondBonus}`, `; second place, ${points.secondBonus}`)}.
          </p>
        )}
        <h3>{tr('Tu turno', 'Your turn')}</h3>
        <ol>
          <li>
            {tr(
              `Juega 1 carta en un territorio (máximo ${cap} tuyas por territorio y ${config.maxPlayersPerTerritory} jugadores en cada uno).`,
              `Play 1 card on a territory (at most ${cap} of your cards per territory, and ${config.maxPlayersPerTerritory} players in each).`,
            )}
          </li>
          <li>
            {tr('Resuelve su habilidad, si la tiene', 'Resolve its ability, if it has one')}
            {abilities.mandatory ? tr(' (es obligatoria si tiene objetivo)', ' (mandatory if it has a target)') : tr(' (puedes no usarla)', ' (you may choose not to)')}.
          </li>
          <li>
            {tr(`Si llegas a ${cap} cartas en ese territorio, `, `If you reach ${cap} cards on that territory, `)}
            {challenge.automatic ? tr('se proclama un desafío', 'a challenge is declared') : tr('puedes proclamar un desafío', 'you may declare a challenge')}.
          </li>
          <li>{tr('Roba 1 carta.', 'Draw 1 card.')}</li>
        </ol>
        <h3>{tr('Desafío', 'Challenge')}</h3>
        <p>
          {challenge.responseRounds > 1
            ? tr(
                `Cada rival tiene ${challenge.responseRounds} turnos para reaccionar (quien lo inició juega el suyo entre medias). `,
                `Each opponent has ${challenge.responseRounds} turns to respond (the challenger plays theirs in between). `,
              )
            : tr('Cada rival tiene un turno para reaccionar. ', 'Each opponent has one turn to respond. ')}
          {challenge.responseCards > 1 &&
            tr(
              `Quien responde jugando en el territorio desafiado puede jugar ahí ${challenge.responseCards} cartas en ese turno, y roba otras tantas. `,
              `A player who responds in the challenged territory may play ${challenge.responseCards} cards there on that turn, and draws as many. `,
            )}
          {challenge.responseRounds > 1
            ? tr(
                `La ${challenge.responseRounds === 2 ? 'segunda' : 'última'} vez que el turno vuelve a quien lo inició, antes de que juegue, `,
                `The ${challenge.responseRounds === 2 ? 'second' : 'last'} time the turn comes back to the challenger, before they play, `,
              )
            : tr('Justo antes del siguiente turno de quien lo inició, ', 'Just before the challenger’s next turn, ')}
          {tr('gana el territorio la mayor fuerza total (puntos + un bono). ', 'the highest total strength (points + one bonus) wins the territory. ')}
          {config.scoring.minCardsToScore > 1
            ? tr(`Solo puntúan los jugadores con ${config.scoring.minCardsToScore} cartas allí.`, `Only players with ${config.scoring.minCardsToScore} cards there score.`)
            : tr(`Puntúa cualquiera con cartas allí, aunque tenga menos de ${cap}.`, `Anyone with cards there scores, even with fewer than ${cap}.`)}
        </p>
        <p>
          {tr(
            'Desempates: mayor fuerza base, después más peso del color del territorio, después quien inició el desafío.',
            'Ties: highest base strength, then most points of the territory’s color, then whoever started the challenge.',
          )}
        </p>
        {challenge.onForeignMove && (
          <p>
            {tr(
              `Si la carta de un rival (${abilities.messenger.ownOnly ? 'su Alguacil' : 'su Mensajero o su Alguacil'}) te deja con ${cap} cartas, el desafío es tuyo`,
              `If an opponent’s card (their ${abilities.messenger.ownOnly ? 'Bailiff' : 'Messenger or Bailiff'}) takes you to ${cap} cards, the challenge is yours`,
            )}
            {challenge.foreignResolve === 'round'
              ? tr(
                  ' (cuenta para el desempate), pero la respuesta se cuenta desde quien jugó esa carta: se resuelve justo antes de su siguiente turno, no del tuyo.',
                  ' (it counts for tiebreaks), but the response is counted from whoever played that card: it is resolved just before their next turn, not yours.',
                )
              : tr(' y se resuelve antes de tu siguiente turno.', ' and is resolved before your next turn.')}
          </p>
        )}
        <p>
          {tr(`Si tu carta número ${cap} es un Candado: `, `If your card number ${cap} is a Lock: `)}
          {challenge.lockAsFourth === 'onExpiry'
            ? tr('el desafío se proclama cuando termina el bloqueo.', 'the challenge is declared when the lock ends.')
            : challenge.lockAsFourth === 'none'
              ? tr('bloquea y no se proclama desafío.', 'it locks the territory and no challenge is declared.')
              : tr(
                  'el desafío se proclama al momento, los rivales tienen su turno con el territorio bloqueado y se resuelve justo antes de tu siguiente turno.',
                  'the challenge is declared at once, your opponents take their turn with the territory locked, and it is resolved just before your next turn.',
                )}
        </p>
      </section>
      <section>
        <h3>{tr('Bonos (solo se aplica el mayor)', 'Bonuses (only the highest applies)')}</h3>
        <ul className="rules-list">
          {BONUSES.filter((k) => bonus[k] > 0).map((k) => (
            <li key={k}>
              <b>
                {BONUS_LETTER[k]}) {bonusName(k)} +{bonus[k]}
              </b>
              <span>{bonusRule(k)}</span>
            </li>
          ))}
        </ul>
        <h3>{tr('Habilidades', 'Abilities')}</h3>
        <ul className="rules-list">
          {(Object.keys(ABILITY_LABEL) as Ability[])
            .filter((a) => abilitiesInDeck.has(a))
            .map((a) => (
              <li key={a}>
                <b>
                  <AbilitySeal ability={a} /> {abilityName(a)}
                </b>
                <span>{abilityRule(a, config)}</span>
              </li>
            ))}
        </ul>
        {active.length > 0 && (
          <details className="rules-variants">
            <summary>
              {tr('Variantes activas', 'Active variants')} ({active.length})
            </summary>
            <ul className="rules-list">
              {active.map((v) => {
                const text = variantText(v);
                return (
                  <li key={v.key}>
                    <b>{text.label}</b>
                    <span>{text.description}</span>
                  </li>
                );
              })}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}

export function GameOverModal({
  state,
  names,
  onAgain,
  onSetup,
  onExport,
  onReview,
  room,
}: {
  state: GameState;
  names: readonly string[];
  onAgain: () => void;
  onSetup: () => void;
  onExport: () => void;
  onReview: () => void;
  room?: RoomControls;
}) {
  const teams = new Set(state.winners.map((p) => state.setup.teamOf[p]));
  const draw = teams.size !== 1;
  const who = listAnd(state.winners.map((p) => names[p]));
  const reason =
    state.reason === 'conquest' || state.reason === 'points'
      ? null
      : state.reason === 'stalemate'
        ? tr('Nadie podía jugar ni robar.', 'Nobody could play or draw.')
        : state.reason === 'territoriesExhausted'
          ? tr('Se acabaron los territorios.', 'There were no territories left.')
          : tr('Se alcanzó el tope de turnos.', 'The turn limit was reached.');
  const challenges = (state.events ?? []).filter((e) => e.e === 'resolve').length;
  const usesPoints = state.setup.config.victory.mode !== 'territories';
  return (
    <Modal
      title={draw ? tr(`Empate entre ${who}`, `Tie between ${who}`) : winText(who, state.winners.length)}
      wide
      actions={
        <>
          <button className="btn" onClick={onReview}>
            {tr('Ver la mesa', 'See the table')}
          </button>
          <button className="btn" onClick={onExport}>
            {tr('Descargar historial', 'Download history')}
          </button>
          <button className="btn" onClick={onSetup}>
            {!room ? tr('Cambiar ajustes', 'Change settings') : room.isHost ? tr('Cambiar jugadores', 'Change players') : tr('Salir de la sala', 'Leave the room')}
          </button>
          {(!room || room.isHost) && (
            <button className="btn btn-primary" autoFocus onClick={onAgain}>
              {tr('Jugar otra', 'Play again')}
            </button>
          )}
        </>
      }
    >
      {reason && <p className="muted">{reason} {tr('Gana quien va por delante.', 'Whoever is ahead wins.')}</p>}
      <ol className="final-board">
        {ranking(state).map(({ player: p, place, territories, points }) => (
          <li key={p} className={state.winners.includes(p) ? 'is-winner' : ''} style={playerStyle(p)}>
            <div className="final-who">
              <span className="final-place">{ordinal(place)}</span>
              <Shield player={p} />
              <strong>{names[p]}</strong>
              <span className="final-score">
                {count(territories, ['territorio', 'territorios'], ['territory', 'territories'])}
                {usesPoints && ` · ${pointsText(points)}`}
              </span>
              {state.exchanged[p] > 0 && (
                <span className="muted">({count(state.exchanged[p], ['canjeado', 'canjeados'], ['exchanged', 'exchanged'])})</span>
              )}
            </div>
            <div className="final-terrs">
              {state.conquered[p].length === 0 && state.exchanged[p] === 0 && <span className="muted">{tr('Sin territorios', 'No territories')}</span>}
              {/* Con el mazo doble un jugador puede tener dos cartas del mismo territorio: la clave no puede ser el territorio. */}
              {state.conquered[p].map((t, i) => (
                <span key={`c${i}`} className="mini-terr" data-zoom={zoomTerritory(t)} title={territoryName(t)}>
                  <TerritoryFace territory={t} />
                </span>
              ))}
              {state.exchangeCards[p].map((t, i) => (
                <span key={`x${i}`} className="mini-terr" data-zoom={zoomTerritory(t)} title={tr(`${territoryName(t)} (canjeado)`, `${territoryName(t)} (exchanged)`)}>
                  <TerritoryFace territory={t} />
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <p className="muted">
        {count(state.turn, ['turno', 'turnos'], ['turn', 'turns'])} · {count(challenges, ['desafío resuelto', 'desafíos resueltos'], ['challenge resolved', 'challenges resolved'])}
        {room && !room.isHost && ` · ${tr(`Si ${room.hostName} empieza otra partida, entrarás directamente.`, `If ${room.hostName} starts another game, you will join it automatically.`)}`}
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
        <h3>
          {typeName(type)} <Pips type={type} /> <AbilityIcon type={type} />
        </h3>
        {t.experimental && <p className="muted">{tr('Carta de prueba, propuesta en el feedback.', 'Test card, proposed in the feedback.')}</p>}
        {t.ability ? (
          <p>
            <b>{abilityName(t.ability)}.</b> {abilityRule(t.ability, config)}
          </p>
        ) : (
          <p className="muted">{tr('Sin habilidad.', 'No ability.')}</p>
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
        <h3>{territoryName(territory)}</h3>
        <p className={`city-tag city-${t.city}`}>{cityTag(t.city)}</p>
        <p>{territoryBlurb(territory)}</p>
      </div>
    </div>
  );
}
