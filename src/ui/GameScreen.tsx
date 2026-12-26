/**
 * Mesa de juego.
 */
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { CARD_TYPES, CITY_LABEL, TERRITORIES } from '../cards/catalog.ts';
import { AbilitySeal } from './abilityIcons.tsx';
import { BONUS_LETTER, FACE_DOWN_FLAT, pileTypes, scoreTypes, standing, teamExchanged, teamPoints, teamTerritories, withdrawGain } from '../engine/index.ts';
import type { Action, PileScore, Slot } from '../engine/index.ts';
import { pileTargets, targetAction, type PileTargets } from './targets.ts';
import { CardDetail, DiscardModal, GameOverModal, ResolutionModal, RulesModal, ScoutModal, TerritoryDetail } from './Modals.tsx';
import { count, tr, useLang } from './i18n.ts';
import { abilityName, bonusName, difficultyText, typeName } from './labels.ts';
import { AbilityIcon, CardBack, CardFace, LangToggle, Pips, Shield, TerritoryFace, playerStyle } from './parts.tsx';
import type { GameSettings } from './settings.ts';
import { cardKnown, challengeStatus, exportLog, pointsText, rulesSummary, territoryName, variantList } from './text.ts';
import { TimelinePanel } from './TimelinePanel.tsx';
import { useGame, type GameController } from './useGame.ts';
import { LeaveModal, RoomModal } from './RoomParts.tsx';
import { ZoomLayer, cardRule, isTouch, useZoom, zoomCard, zoomTerritory } from './Zoom.tsx';

type Focus = { kind: 'card'; type: number } | { kind: 'territory'; territory: number } | null;

interface Preview {
  score: PileScore;
  /** La pila tiene cartas tapadas que ni su dueño puede mirar: su fuerza real es mayor. */
  unseen: boolean;
  /** Aviso sobre el desafío que provocaría la jugada. */
  note: string | null;
}

const TEAM_NAME = ['Toledo', 'Granada'];

/** «Descartar Cartógrafo de Ana»: lo que hace pulsar una carta de la mesa. */
function targetLabel(action: Action['type'], card: string, owner: string): string {
  switch (action) {
    case 'steal':
      return tr(`Descartar ${card} de ${owner}`, `Discard ${owner}’s ${card}`);
    case 'move':
      return tr(`Mover ${card} de ${owner}`, `Move ${owner}’s ${card}`);
    case 'flip':
      return tr(`Dar la vuelta a ${card} de ${owner}`, `Flip ${owner}’s ${card}`);
    case 'exile':
      return tr(`Desterrar ${card} de ${owner}`, `Banish ${owner}’s ${card}`);
    default:
      return tr(`Elegir ${card} de ${owner}`, `Choose ${owner}’s ${card}`);
  }
}

/** Partida en este dispositivo: contra la IA o pasándolo de mano en mano. */
export function LocalGame({ settings, onExit }: { settings: GameSettings; onExit: () => void }) {
  return <GameScreen game={useGame(settings)} onExit={onExit} />;
}

export function GameScreen({ game, onExit }: { game: GameController; onExit: () => void }) {
  const { state: st, names, options, settings, room } = game;
  const ct = st.setup.cardType;
  const n = st.setup.numPlayers;
  const cfg = st.setup.config;
  const over = st.phase === 'over';

  const [selected, setSelected] = useState<number | null>(null);
  /** Variante «carta tapada»: la carta elegida se jugará boca abajo. */
  const [tapada, setTapada] = useState(false);
  const [focus, setFocus] = useState<Focus>(null);
  const [showDiscard, setShowDiscard] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [showRoom, setShowRoom] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { zoom, handlers } = useZoom();
  // Los textos de las vistas previas se rehacen al cambiar de idioma.
  const lang = useLang();

  // La selección solo vale mientras la carta siga en la mano y sea el momento de jugarla.
  const handPlayer = game.viewer >= 0 ? game.viewer : st.current;
  // Se elige carta al empezar el turno y también en la segunda carta de una respuesta con dos cartas.
  const canPlayNow = options.length > 0 && (!st.pending || st.pending.kind === 'extraPlay');
  useEffect(() => {
    if (selected !== null && (!canPlayNow || !st.hands[st.current].includes(selected))) setSelected(null);
  }, [selected, canPlayNow, st]);
  useEffect(() => {
    if (selected === null) setTapada(false);
  }, [selected]);

  const playSlots = useMemo(() => {
    const slots = new Set<number>();
    if (selected === null) return slots;
    for (const a of options) if (a.type === 'play' && ct[a.card] === ct[selected] && !!a.hidden === tapada) slots.add(a.slot);
    return slots;
  }, [options, selected, ct, tapada]);

  // ¿Se puede jugar tapada la carta elegida en algún territorio?
  const canHide = useMemo(
    () => selected !== null && options.some((a) => a.type === 'play' && a.hidden === true && ct[a.card] === ct[selected]),
    [options, selected, ct],
  );

  // Vista previa: fuerza que tendría tu pila en cada territorio legal al jugar la carta elegida.
  const previews = useMemo(() => {
    const map = new Map<number, Preview>();
    if (selected === null) return map;
    const type = ct[selected];
    const cap = cfg.cardsPerTerritory;
    for (const i of playSlots) {
      const slot = st.slots[i]!;
      // Las tapadas que su dueño no puede mirar no entran en la cuenta (si valen un número fijo, ese valor es público).
      const mine = slot.piles[st.current];
      const flat = cfg.hidden.worth === 'flat';
      const known = pileTypes(st, slot, st.current).filter((_, k) => flat || cardKnown(st, mine[k], st.current, game.canSee));
      // Tapada con valor fijo: en la pila cuenta como una carta de ese valor, no como la carta que es.
      const types = [...known, tapada && flat ? FACE_DOWN_FLAT : type];
      const total = mine.length + 1;
      const score = scoreTypes(cfg, types, TERRITORIES[slot.territory].city, st.current);
      let note: string | null = null;
      if (tapada) {
        note = total >= cap && slot.challenge < 0 ? tr('Tapada. Proclama el desafío', 'Hidden. Declares the challenge') : tr('Tapada: no activa su habilidad', 'Hidden: its ability is not used');
      } else if (total >= cap && slot.challenge < 0) {
        const isLock = CARD_TYPES[type].ability === 'lock';
        const mode = cfg.challenge.lockAsFourth;
        if (isLock && cfg.abilities.mandatory && mode === 'none') note = tr('Bloquea, sin desafío', 'Locks, no challenge');
        else if (isLock && cfg.abilities.mandatory && mode === 'onExpiry') note = tr('Bloquea; desafío al terminar el bloqueo', 'Locks; challenge when the lock ends');
        else if (CARD_TYPES[type].ability === 'herald' && st.setup.numPlayers > 2) note = tr('Desafío rápido: solo responde el siguiente', 'Quick challenge: only the next player responds');
        else note = cfg.challenge.automatic ? tr('Proclama el desafío', 'Declares the challenge') : tr('Puedes proclamar el desafío', 'You may declare the challenge');
      }
      map.set(i, { score, note, unseen: known.length < mine.length });
    }
    return map;
  }, [selected, playSlots, st, ct, cfg, tapada, game.canSee, lang]);

  const playableTypes = useMemo(() => {
    const types = new Set<number>();
    for (const a of options) if (a.type === 'play') types.add(ct[a.card]);
    return types;
  }, [options, ct]);

  const targets = useMemo(() => pileTargets(st, options), [options, st]);

  // Últimas cartas jugadas o movidas, para resaltarlas.
  const recent = useMemo(() => {
    const cards = new Set<number>();
    const events = st.events ?? [];
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (ev.e === 'move') cards.add(ev.card);
      if (ev.e === 'play') {
        cards.add(ev.card);
        break;
      }
    }
    return cards;
  }, [st]);

  // Como espectador (sin humanos), las resoluciones avanzan solas salvo que se pause.
  const spectating = settings.seats.every((x) => x.kind === 'ai');
  const { resolution, dismissResolution, paused } = game;
  useEffect(() => {
    if (!spectating || !resolution || paused) return;
    const timer = setTimeout(dismissResolution, Math.max(2200, settings.pace * 3));
    return () => clearTimeout(timer);
  }, [spectating, resolution, paused, dismissResolution, settings.pace]);

  const relocateSlots = useMemo(() => {
    const slots = new Set<number>();
    for (const a of options) if (a.type === 'relocate') slots.add(a.to);
    return slots;
  }, [options]);

  const onTerritory = (slotIdx: number): void => {
    if (relocateSlots.has(slotIdx)) {
      game.act({ type: 'relocate', to: slotIdx });
    } else if (selected !== null && playSlots.has(slotIdx)) {
      game.act(tapada ? { type: 'play', card: selected, slot: slotIdx, hidden: true } : { type: 'play', card: selected, slot: slotIdx });
      setSelected(null);
    }
  };

  const downloadLog = (): void => {
    const which = room ? `${tr('sala', 'room')} ${room.code}` : `${tr('semilla', 'seed')} ${game.seed}`;
    const blob = new Blob([`TOGRA · ${which} · ${tr('reglas', 'rules')}: ${cfg.name}\n\n${exportLog(st, names)}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `togra-${tr('partida', 'game')}-${room?.code ?? game.seed}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingScout = st.pending?.kind === 'scout' && options.length > 0;
  const handVisible = game.canSee(handPlayer);
  const hand = st.hands[handPlayer] ?? [];
  /** Un único humano en este dispositivo: la mano que se ve es siempre la suya. */
  const ownHand = game.viewer >= 0 && (!!room || settings.seats.filter((x) => x.kind === 'human').length === 1);
  const order = Array.from({ length: n }, (_, i) => (i + Math.max(0, game.viewer)) % n);

  return (
    <div className="game" style={{ '--cols': st.slots.length } as CSSProperties} {...handlers}>
      <main className="board">
        <PlayersBar game={game} />

        <section className="table" aria-label={tr('Territorios en juego', 'Territories in play')}>
          {st.slots.map((slot, i) =>
            slot ? (
              <TerritoryColumn
                key={`${i}-${slot.territory}`}
                game={game}
                slot={slot}
                slotIdx={i}
                order={order}
                legal={playSlots.has(i) || relocateSlots.has(i)}
                legalLabel={relocateSlots.has(i) ? tr('Llevar aquí', 'Move here') : tr('Jugar aquí', 'Play here')}
                preview={previews.get(i)}
                targets={targets}
                recent={recent}
                onPlay={() => onTerritory(i)}
                onFocus={setFocus}
              />
            ) : (
              <div key={i} className="terr terr-empty">
                <div className="terr-box">
                  <span>{tr('No quedan territorios', 'No territories left')}</span>
                </div>
              </div>
            ),
          )}
        </section>

        <Prompt game={game} selected={selected} onCancel={() => setSelected(null)} tapada={tapada} onTapada={canHide ? () => setTapada(!tapada) : null}>
          <span className={`hand-owner ${ownHand ? 'is-own' : ''}`} style={playerStyle(handPlayer)}>
            <Shield player={handPlayer} /> <span>{ownHand ? tr('Tu mano', 'Your hand') : tr(`Mano de ${names[handPlayer]}`, `${names[handPlayer]}’s hand`)}</span>
          </span>
        </Prompt>

        <section className="hand-area" aria-label={tr('Mano', 'Hand')}>
          <div className="hand">
            {hand.map((c) => {
              const type = ct[c];
              if (!handVisible) {
                return (
                  <div key={c} className="hand-slot">
                    <span className="hand-visual">
                      <CardBack />
                    </span>
                  </div>
                );
              }
              const playable = canPlayNow && st.current === handPlayer && playableTypes.has(type);
              const see = (): void => setFocus({ kind: 'card', type });
              // La casilla recibe el cursor y la carta crece por encima de ella sin tapar la casilla de al lado.
              return (
                <div key={c} className={`hand-slot can-zoom ${selected === c ? 'is-selected' : ''} ${playable ? 'is-playable' : ''}`} onMouseEnter={see} data-zoom={isTouch() ? zoomCard(type) : undefined}>
                  <button
                    className="hand-card"
                    disabled={!playable}
                    onClick={() => setSelected(selected === c ? null : c)}
                    onFocus={see}
                    aria-pressed={selected === c}
                    aria-label={`${typeName(type)}${playable ? '' : tr(' (no se puede jugar ahora)', ' (cannot be played now)')}`}
                  />
                  <span className="hand-visual">
                    <CardFace type={type} />
                  </span>
                </div>
              );
            })}
            {hand.length === 0 && <p className="muted hand-empty">{tr('Sin cartas en la mano.', 'No cards in hand.')}</p>}
          </div>
          <div className="stock">
            <div className="stock-pile" title={tr('Mazo de influencia', 'Influence deck')}>
              {st.deck.length > 0 ? <CardBack /> : <div className="stock-empty" />}
              <span>{tr('Mazo', 'Deck')} · {st.deck.length}</span>
            </div>
            <button
              className="stock-pile"
              onClick={() => setShowDiscard(true)}
              title={tr('Ver los descartes', 'See the discard pile')}
              data-zoom={st.discard.length ? zoomCard(ct[st.discard[st.discard.length - 1]]) : undefined}
            >
              {st.discard.length > 0 ? <CardFace type={ct[st.discard[st.discard.length - 1]]} /> : <div className="stock-empty" />}
              <span>{tr('Descartes', 'Discards')} · {st.discard.length}</span>
            </button>
          </div>
        </section>
      </main>

      <aside className="side">
        <div className="side-top">
          <h1 className="wordmark">TOGRA</h1>
          <div className="side-buttons">
            <button className="btn btn-small" onClick={() => setShowRules(true)}>
              {tr('Reglas', 'Rules')}
            </button>
            {spectating && !over && (
              <button className="btn btn-small" onClick={() => game.setPaused(!game.paused)}>
                {game.paused ? tr('Reanudar', 'Resume') : tr('Pausar', 'Pause')}
              </button>
            )}
            {room && (
              <button className="btn btn-small" onClick={() => setShowRoom(true)}>
                {tr('Sala', 'Room')}
              </button>
            )}
            <button className="btn btn-small" onClick={room ? () => setLeaving(true) : onExit}>
              {tr('Salir', 'Exit')}
            </button>
            <LangToggle />
          </div>
        </div>

        <div className="inspector">
          {focus?.kind === 'card' && <CardDetail type={focus.type} config={cfg} />}
          {focus?.kind === 'territory' && <TerritoryDetail territory={focus.territory} />}
          {!focus && <p className="muted">{tr('Pasa el cursor por una carta o un territorio para verlo en detalle.', 'Hover over a card or a territory to see its details.')}</p>}
        </div>

        <TimelinePanel game={game} onDownload={downloadLog} />
        <p className="seed muted" title={variantList(cfg) || undefined}>
          {room ? `${tr('Sala', 'Room')} ${room.code}` : `${tr('Semilla', 'Seed')} ${game.seed}`} · {rulesSummary(cfg)}
        </p>
      </aside>

      {game.resolution && (
        <ResolutionModal state={st} ev={game.resolution} names={names} onContinue={game.dismissResolution} />
      )}
      {pendingScout && !game.resolution && <ScoutModal state={st} options={options} onPick={game.act} />}
      {showDiscard && <DiscardModal state={st} onClose={() => setShowDiscard(false)} />}
      {showRules && <RulesModal config={cfg} numPlayers={n} onClose={() => setShowRules(false)} />}
      {game.handoff && (
        <div className="modal-veil veil-solid">
          <div className="modal handoff" role="dialog" aria-modal="true">
            <Shield player={game.decider} size={40} />
            <h2>{game.decider === st.current
                ? tr(`Turno de ${names[game.decider]}`, `${names[game.decider]}’s turn`)
                : tr(`${names[game.decider]} debe mover una carta`, `${names[game.decider]} must move a card`)}</h2>
            <p>{tr('Pasa el dispositivo. Las manos están ocultas hasta que continúes.', 'Pass the device. Hands stay hidden until you continue.')}</p>
            <button className="btn btn-primary" autoFocus onClick={game.confirmHandoff}>
              {tr(`Soy ${names[game.decider]}, mostrar mi mano`, `I am ${names[game.decider]}, show my hand`)}
            </button>
          </div>
        </div>
      )}
      {over && !game.resolution && !reviewing && (
        <GameOverModal
          state={st}
          names={names}
          onAgain={() => {
            setReviewing(false);
            game.restart();
          }}
          onSetup={room ? (room.isHost ? room.toLobby : () => setLeaving(true)) : onExit}
          room={room}
          onExport={downloadLog}
          onReview={() => setReviewing(true)}
        />
      )}
      {over && reviewing && (
        <button className="btn btn-primary review-back" onClick={() => setReviewing(false)}>
          {tr('Volver al resultado', 'Back to the result')}
        </button>
      )}
      {game.error && (
        <div className="error-bar" role="alert">
          {tr('La IA ha fallado', 'The AI has failed')}: {game.error}
          <button className="btn btn-small" onClick={game.restart}>
            {tr('Empezar otra partida', 'Start another game')}
          </button>
        </div>
      )}
      {room?.trouble && (
        <div className="error-bar" role="status">
          {room.trouble}
        </div>
      )}
      {room && showRoom && <RoomModal game={game} room={room} onClose={() => setShowRoom(false)} />}
      {room && leaving && <LeaveModal room={room} onStay={() => setLeaving(false)} onLeave={onExit} />}
      <ZoomLayer zoom={zoom} config={cfg} />
    </div>
  );
}

/** Marcador de los jugadores. (Exportado, como la columna de territorio y el aviso, para poder probarlo.) */
export function PlayersBar({ game }: { game: GameController }) {
  const { state: st, names, settings, room } = game;
  const mode = st.setup.config.victory.mode;
  // Con victoria por puntos no hay un número fijo de territorios que conseguir.
  const toWin = mode === 'points' ? Math.max(1, ...st.conquered.map((c) => c.length)) : st.setup.config.territoriesToWin;
  const victory = st.setup.config.victory;
  const inTurn = mode === 'hybrid' && victory.exchangeTiming === 'turn';
  return (
    <header className="players">
      {names.map((name, p) => {
        const seat = settings.seats[p];
        const active = st.phase !== 'over' && st.current === p;
        const team = st.setup.config.teams ? st.setup.teamOf[p] : -1;
        return (
          <div key={p} className={`player ${active ? 'is-active' : ''}`} style={playerStyle(p)}>
            <Shield player={p} size={22} />
            <div className="player-id">
              <strong>
                {name}
                {team >= 0 && <span className={`team-chip team-${team}`}>{TEAM_NAME[team]}</span>}
              </strong>
              <span className="player-sub">
                {room && !room.online[p] && !room.auto[p] ? (
                  <span className="offline-flag">{tr('Sin conexión', 'Offline')}</span>
                ) : active ? (
                  <span className="turn-flag">{game.thinking ? tr('Pensando…', 'Thinking…') : p === game.viewer ? tr('Tu turno', 'Your turn') : tr('Su turno', 'Their turn')}</span>
                ) : seat.kind === 'ai' ? (
                  <>
                    {tr('IA', 'AI')}
                    <span className="level"> {difficultyText(seat.level).label}</span>
                  </>
                ) : room?.auto[p] ? (
                  tr('Juega la IA', 'AI playing')
                ) : room ? (
                  tr('En línea', 'Online')
                ) : (
                  tr('Humano', 'Human')
                )}{' '}
                · {count(st.hands[p].length, ['carta', 'cartas'], ['card', 'cards'])}
              </span>
            </div>
            <div className="player-terrs" title={tr(
                `${teamTerritories(st, p) + teamExchanged(st, p)} de ${toWin} territorios`,
                `${teamTerritories(st, p) + teamExchanged(st, p)} of ${toWin} territories`,
              )}>
              {Array.from({ length: Math.max(toWin, st.conquered[p].length + st.exchanged[p]) }, (_, i) => {
                const t = st.conquered[p][i];
                if (t === undefined && i < st.conquered[p].length + st.exchanged[p]) {
                  // Canjeado: si cogió una carta del mazo de territorios se enseña esa carta; si no, la ficha del canje.
                  const taken = st.exchangeCards[p][i - st.conquered[p].length];
                  return taken === undefined ? (
                    <span key={i} className="terr-slot is-won is-exchanged" title={tr(`Territorio canjeado por ${victory.exchange} puntos`, `Territory exchanged for ${victory.exchange} points`)}>
                      {victory.exchange}
                    </span>
                  ) : (
                    <span
                      key={i}
                      className="terr-slot is-won"
                      data-zoom={zoomTerritory(taken)}
                      title={tr(`${territoryName(taken)} (canjeado por ${victory.exchange} puntos)`, `${territoryName(taken)} (exchanged for ${victory.exchange} points)`)}
                    >
                      <TerritoryFace territory={taken} />
                    </span>
                  );
                }
                return t === undefined ? (
                  <span key={i} className="terr-slot" />
                ) : (
                  <span key={i} className="terr-slot is-won" data-zoom={zoomTerritory(t)} title={territoryName(t)}>
                    <TerritoryFace territory={t} />
                  </span>
                );
              })}
            </div>
            {mode !== 'territories' && (
              <span className="player-points" title={
                  inTurn
                    ? tr(`Puntos sin canjear: en su turno puede cambiar ${victory.exchange} por un territorio`, `Unexchanged points: on their turn they may trade ${victory.exchange} for a territory`)
                    : tr('Puntos de victoria', 'Victory points')
                }>
                {inTurn ? st.points[p] : teamPoints(st, p)}
                <small>{mode === 'points' ? `${tr('de', 'of')} ${victory.points}` : inTurn ? `${tr('de', 'of')} ${victory.exchange}` : tr('puntos', 'points')}</small>
              </span>
            )}
          </div>
        );
      })}
    </header>
  );
}

export function TerritoryColumn({
  game,
  slot,
  slotIdx,
  order,
  legal,
  legalLabel,
  preview,
  targets,
  recent,
  onPlay,
  onFocus,
}: {
  game: GameController;
  slot: Slot;
  slotIdx: number;
  order: number[];
  legal: boolean;
  legalLabel: string;
  preview?: Preview;
  targets: PileTargets;
  recent: Set<number>;
  onPlay: () => void;
  onFocus: (f: Focus) => void;
}) {
  const { state: st, names } = game;
  const cfg = st.setup.config;
  const terr = TERRITORIES[slot.territory];
  const name = territoryName(slot.territory);
  const inChallenge = slot.challenge >= 0;
  const locked = slot.lockOwner >= 0;
  // Una carta tapada solo la ve su dueño (y ni él, si la regla no le deja mirarla) hasta que se descubre:
  // no cuenta en lo que se muestra.
  const seesCard = (owner: number, c: number): boolean => cardKnown(st, c, owner, game.canSee);
  // Si las tapadas valen un número fijo, su valor es público aunque no se sepa qué carta son.
  const flatHidden = cfg.hidden.worth === 'flat';
  const shown: Slot = { ...slot, piles: slot.piles.map((pile, p) => pile.filter((c) => flatHidden || seesCard(p, c))) };
  const unseen = slot.piles.map((pile, p) => pile.length - shown.piles[p].length);
  const res = standing(st, shown, inChallenge ? slot.challenge : st.current);
  const scoreOf = new Map<number, PileScore>(res.scores.map((sc) => [sc.player, sc]));
  const contenders = res.scores.length;

  return (
    <div
      onMouseEnter={() => onFocus({ kind: 'territory', territory: slot.territory })}
      className={`terr city-${terr.city} ${inChallenge ? 'in-challenge' : ''} ${locked ? 'is-locked' : ''} ${legal ? 'is-legal' : ''}`}
    >
      {/* Al elegir dónde jugar no se amplía: taparía el territorio de al lado. */}
      <div className="terr-zoom" data-zoom={legal ? undefined : zoomTerritory(slot.territory)}>
      <button
        className="terr-box"
        onClick={onPlay}
        disabled={!legal}
        onFocus={() => onFocus({ kind: 'territory', territory: slot.territory })}
        aria-label={`${tr(`${name}, territorio de ${CITY_LABEL[terr.city]}`, `${name}, ${CITY_LABEL[terr.city]} territory`)}${legal ? `. ${legalLabel}` : ''}`}
      >
        <TerritoryFace territory={slot.territory} className="terr-card" />
        {locked && (
          <span className="lock-badge" aria-hidden="true">
            <AbilitySeal ability="lock" />
          </span>
        )}
        {legal && (
          <span className="play-here">
            {legalLabel}
            {preview && (
              <span className="play-preview">
                {tr('Tu pila', 'Your pile')}: {preview.score.total}
                {preview.unseen && '+?'}
                {preview.score.bonusKind && tr(` (${preview.score.base}+${preview.score.bonus} de bono)`, ` (${preview.score.base}+${preview.score.bonus} bonus)`)}
                {preview.note && <em>{preview.note}</em>}
              </span>
            )}
          </span>
        )}
      </button>
      </div>

      <div className="terr-status">
        <strong className="terr-name">{name}</strong>
        {inChallenge && <p className="status status-challenge">{challengeStatus(st, slot, names)}</p>}
        {locked && (
          <p className="status status-lock">
            {slot.lockUntil >= 0
              ? tr(`Bloqueado hasta el final del turno de ${names[slot.lockUntil]}.`, `Locked until the end of ${names[slot.lockUntil]}’s turn.`)
              : tr(
                  `Bloqueado por ${names[slot.lockOwner]} hasta que un Ladrón o un Mensajero se lleve su Candado.`,
                  `Locked by ${names[slot.lockOwner]} until a Thief or a Messenger takes their Lock away.`,
                )}
            {slot.deferred >= 0 && tr(` Después se proclama el desafío de ${names[slot.deferred]}.`, ` Then ${names[slot.deferred]}’s challenge is declared.`)}
          </p>
        )}
      </div>

      <div className="piles">
        {order
          .filter((p) => slot.piles[p].length > 0)
          .map((p) => {
            const sc = scoreOf.get(p);
            const leading = res.winner === p && contenders > 0;
            return (
              <div key={p} className={`pile ${leading ? 'is-leading' : ''}`} style={playerStyle(p)}>
                <div className="pile-head">
                  <Shield player={p} size={14} />
                  <span className="pile-name">{names[p]}</span>
                  {sc ? (
                    <span
                      className="pile-score"
                      title={
                        sc.bonusKind
                          ? tr(`${sc.base} de base + ${sc.bonus} por ${bonusName(sc.bonusKind)}`, `${sc.base} base + ${sc.bonus} for ${bonusName(sc.bonusKind)}`)
                          : tr(`${sc.base} de base, sin bono`, `${sc.base} base, no bonus`)
                      }
                    >
                      {sc.bonusKind && (
                        <span className="pile-bonus">
                          {sc.base}+{sc.bonus}
                          <b>{BONUS_LETTER[sc.bonusKind]}</b>
                        </span>
                      )}
                      <span className="pile-total">
                        {sc.total}
                        {unseen[p] > 0 && <span title={tr('Tiene cartas tapadas: su fuerza real es mayor', 'Has hidden cards: its real strength is higher')}>+?</span>}
                      </span>
                    </span>
                  ) : unseen[p] > 0 ? (
                    <span className="pile-score" title={tr('Solo tiene cartas tapadas', 'Only has hidden cards')}>
                      <span className="pile-total">?</span>
                    </span>
                  ) : (
                    <span className="pile-score muted" title={tr('No llega al mínimo de cartas para puntuar', 'Below the minimum number of cards to score')}>
                      {tr('no puntúa', 'no score')}
                    </span>
                  )}
                </div>
                <ul className="pile-cards">
                  {slot.piles[p].map((c) => {
                    const type = st.setup.cardType[c];
                    const down = st.faceDown[c] === 1;
                    const covered = st.hidden[c] === 1;
                    const secret = covered && !seesCard(p, c);
                    const action = targetAction(st, targets, slotIdx, p, c);
                    const cls = `strip ${recent.has(c) ? 'is-recent' : ''} ${action ? 'is-target' : ''} ${down || secret ? 'is-down' : ''} ${covered ? 'is-covered' : ''}`;
                    const cardLabel = secret ? tr('carta tapada', 'hidden card') : typeName(type);
                    const zoomOf = secret ? undefined : zoomCard(type);
                    const focusCard = (): void => {
                      if (!secret) onFocus({ kind: 'card', type });
                    };
                    const body = secret ? (
                      <>
                        <span className="strip-art">
                          <CardBack />
                        </span>
                        <span className="strip-name">{tr('Tapada', 'Hidden')}</span>
                        {flatHidden ? (
                          <span className="pips" role="img" aria-label={tr(`${cfg.hidden.flatPoints} flexible`, `${cfg.hidden.flatPoints} wild`)}>
                            {Array.from({ length: cfg.hidden.flatPoints }, (_, k) => (
                              <i key={k} className="pip pip-flex" />
                            ))}
                          </span>
                        ) : (
                          <span className="strip-tag">?</span>
                        )}
                      </>
                    ) : down ? (
                      <>
                        <span className="strip-art">
                          <CardBack />
                        </span>
                        <span className="strip-name" title={typeName(type)}>
                          {tr('Boca abajo', 'Face down')}
                        </span>
                        <span className="pips" role="img" aria-label={tr(`${cfg.abilities.flip.faceDownPoints} flexible`, `${cfg.abilities.flip.faceDownPoints} wild`)}>
                          {Array.from({ length: cfg.abilities.flip.faceDownPoints }, (_, k) => (
                            <i key={k} className="pip pip-flex" />
                          ))}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="strip-art">
                          <CardFace type={type} />
                        </span>
                        <span className="strip-name">{typeName(type)}</span>
                        {covered ? <span className="strip-tag">{flatHidden ? tr(`tapada · vale ${cfg.hidden.flatPoints}`, `hidden · worth ${cfg.hidden.flatPoints}`) : tr('tapada', 'hidden')}</span> : <AbilityIcon type={type} />}
                        {covered && flatHidden ? null : <Pips type={type} />}
                      </>
                    );
                    return (
                      <li key={c} data-zoom={zoomOf}>
                        {action ? (
                          <button
                            className={cls}
                            onClick={() => game.act(action)}
                            onMouseEnter={focusCard}
                            onFocus={focusCard}
                            aria-label={targetLabel(action.type, cardLabel, names[p])}
                          >
                            {body}
                          </button>
                        ) : (
                          <div className={cls} onMouseEnter={focusCard}>
                            {body}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {p === game.decider && game.options.some((a) => a.type === 'withdraw' && a.slot === slotIdx) && (
                  <button className="btn btn-small withdraw-btn" onClick={() => game.act({ type: 'withdraw', slot: slotIdx })}>
                    {cfg.withdraw.mode === 'hand'
                      ? tr('Retirarme y recoger las cartas', 'Withdraw and take the cards back')
                      : `${tr('Retirarme', 'Withdraw')} (+${pointsText(withdrawGain(st, slot, p))})`}
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

export function Prompt({
  game,
  selected,
  onCancel,
  tapada,
  onTapada,
  children,
}: {
  game: GameController;
  selected: number | null;
  onCancel: () => void;
  tapada: boolean;
  /** Cambia entre jugar la carta a la vista o tapada; null si no se puede jugar tapada. */
  onTapada: (() => void) | null;
  /** Lo que va delante del aviso, en la misma franja: de quién es la mano que se ve. */
  children?: ReactNode;
}) {
  const { state: st, names, options, room } = game;
  const ct = st.setup.cardType;
  const cfg = st.setup.config;
  const pend = st.pending;
  let text: string;
  let buttons: { label: string; action?: Action; run?: () => void; primary?: boolean }[] = [];
  let tone = 'wait';
  const inSlot = (i: number): string => territoryName(st.slots[i]!.territory);

  if (st.phase === 'over') {
    text = tr('Partida terminada.', 'Game over.');
  } else if (game.paused) {
    text = tr('Partida en pausa.', 'Game paused.');
  } else if (room?.sending) {
    text = tr('Enviando tu jugada…', 'Sending your move…');
  } else if (!options.length && room && !room.online[game.decider] && !room.auto[game.decider]) {
    const who = names[game.decider];
    text = tr(`Le toca a ${who}, que no tiene conexión.`, `It’s ${who}’s turn, but they are offline.`);
    if (room.isHost) buttons = [{ label: tr('Que juegue la IA', 'Let the AI play'), run: () => room.setAuto(game.decider, true) }];
  } else if (!options.length) {
    text = game.thinking
      ? tr(`${names[game.decider]} está pensando…`, `${names[game.decider]} is thinking…`)
      : tr(`Turno de ${names[st.current]}.`, `${names[st.current]}’s turn.`);
  } else {
    tone = 'act';
    if (!pend) {
      const canSwap = options.some((a) => a.type === 'exchange');
      const canPlay = options.some((a) => a.type === 'play');
      const exchange = cfg.victory.exchange;
      if (canSwap) {
        buttons = [{ label: tr(`Canjear ${exchange} puntos por un territorio`, `Exchange ${exchange} points for a territory`), action: { type: 'exchange' }, primary: true }];
        // Canjear es voluntario: sin carta que jugar, también se puede pasar y robar.
        if (options.some((a) => a.type === 'pass')) buttons.push({ label: tr('Pasar sin canjear', 'Pass without exchanging'), action: { type: 'pass' } });
      }
      if (canSwap && !canPlay) {
        text = tr(
          'no puedes jugar ninguna carta. Puedes canjear tus puntos o pasar sin canjear.',
          'you cannot play any card. You may exchange your points or pass without exchanging.',
        );
      } else if (selected === null) {
        const withdraw = options.some((a) => a.type === 'withdraw') ? tr(', o retírate de un territorio', ', or withdraw from a territory') : '';
        const swap = canSwap ? tr('. Antes puedes canjear tus puntos', '. You may exchange your points first') : '';
        text = `${tr('elige una carta de tu mano', 'choose a card from your hand')}${withdraw}${swap}.`;
      } else {
        const card = typeName(ct[selected]);
        const worth = cfg.hidden.worth === 'flat' ? tr(` vale ${cfg.hidden.flatPoints} y`, ` worth ${cfg.hidden.flatPoints},`) : '';
        text = tapada
          ? tr(`elige un territorio para ${card}, tapada:${worth} no usa su habilidad.`, `choose a territory for ${card}, face down:${worth} no ability.`)
          : tr(`elige un territorio para ${card}.`, `choose a territory for ${card}.`);
      }
    } else if (pend.kind === 'extraPlay') {
      const where = inSlot(pend.slot);
      const down = tapada ? tr(' tapada', ' face down') : '';
      text =
        selected === null
          ? tr(`respondes a un desafío: puedes jugar otra carta en ${where}.`, `you are responding to a challenge: you may play another card on ${where}.`)
          : tr(`pulsa ${where} para jugar ${typeName(ct[selected])}${down}.`, `click ${where} to play ${typeName(ct[selected])}${down}.`);
      buttons = [{ label: tr('No jugar otra carta', 'Do not play another card'), action: { type: 'skip' } }];
    } else if (pend.kind === 'messenger') {
      const rule = cfg.abilities.messenger;
      const limits = [
        rule.uncoveredOnly ? tr('la última de una pila', 'the top card of a pile') : '',
        rule.maxValue < 3 ? tr(`valor ${rule.maxValue === 1 ? '1' : `${rule.maxValue} o menos`}`, `worth ${rule.maxValue === 1 ? '1' : `${rule.maxValue} or less`}`) : '',
      ]
        .filter(Boolean)
        .join(', ');
      const only = limits ? ` (${limits})` : '';
      text =
        rule.destination === 'any'
          ? tr(
              `Mensajero. Elige qué carta${rule.ownOnly ? ' tuya' : ''} mueves${only}.`,
              `Messenger. Choose which ${rule.ownOnly ? 'of your cards' : 'card'} to move${only}.`,
            )
          : tr(`Mensajero. Elige qué carta traes a ${inSlot(pend.slot)}${only}.`, `Messenger. Choose which card to bring to ${inSlot(pend.slot)}${only}.`);
    } else if (pend.kind === 'thief') {
      const top = cfg.abilities.thief.uncoveredOnly;
      text = tr(`Ladrón. Elige qué carta descartas${top ? ' (la última de una pila)' : ''}.`, `Thief. Choose which card to discard${top ? ' (the top card of a pile)' : ''}.`);
    } else if (pend.kind === 'flip') {
      text = tr('Volteador. Elige a qué carta das la vuelta.', 'Trickster. Choose which card to flip.');
    } else if (pend.kind === 'exile') {
      text = tr('Alguacil. Elige la carta de un rival que debe abandonar su territorio.', 'Bailiff. Choose the opponent’s card that must leave its territory.');
    } else if (pend.kind === 'relocate') {
      const known = cardKnown(st, pend.card, pend.player, game.canSee);
      const from = inSlot(pend.from);
      if (pend.by === 'messenger') {
        text = tr(
          `Mensajero. Elige a qué territorio va ${known ? typeName(ct[pend.card]) : 'la carta tapada'}, desde ${from}.`,
          `Messenger. Choose where ${known ? typeName(ct[pend.card]) : 'the hidden card'} goes, from ${from}.`,
        );
      } else {
        text = tr(
          `${names[st.current]} destierra tu ${known ? typeName(ct[pend.card]) : 'carta tapada'} de ${from}. Elige a qué territorio va.`,
          `${names[st.current]} banishes your ${known ? typeName(ct[pend.card]) : 'hidden card'} from ${from}. Choose where it goes.`,
        );
      }
    } else if (pend.kind === 'scout') {
      text = tr('Ojeador. Elige con qué carta te quedas.', 'Scout. Choose which card you keep.');
    } else if (pend.kind === 'useAbility') {
      const ability = abilityName(pend.ability);
      text = tr(`¿quieres usar ${ability}?`, `do you want to use the ${ability}?`);
      buttons = [
        { label: tr(`Usar ${ability}`, `Use the ${ability}`), action: { type: 'use', use: true }, primary: true },
        { label: tr('No usarla', 'Do not use it'), action: { type: 'use', use: false } },
      ];
    } else {
      text = tr(`tienes el máximo de cartas en ${inSlot(pend.slot)}. ¿Proclamas el desafío?`, `you are at the card limit in ${inSlot(pend.slot)}. Do you declare the challenge?`);
      buttons = [
        { label: tr('Proclamar el desafío', 'Declare the challenge'), action: { type: 'declare', declare: true }, primary: true },
        { label: tr('Ahora no', 'Not now'), action: { type: 'declare', declare: false } },
      ];
    }
    // Con mayúscula tras «¿», si la frase es una pregunta.
    text = text.replace(/^¿?./u, (c) => c.toUpperCase());
  }

  const choosing = selected !== null && (!pend || pend.kind === 'extraPlay');
  return (
    <div className={`prompt prompt-${tone}`} role="status" aria-live="polite">
      {children}
      <p>
        {text}
        {st.closing >= 0 && st.phase !== 'over' && (
          <span className="prompt-closing">
            {' '}
            {tr(
              `Recta final: ${names[st.closing]} ya ha alcanzado la meta; la partida acaba al resolverse los desafíos abiertos.`,
              `Final stretch: ${names[st.closing]} has reached the goal; the game ends once the open challenges are resolved.`,
            )}
          </span>
        )}
      </p>
      {/* En el móvil no hay panel de detalle a la vista: lo que hace la carta elegida se lee aquí. */}
      {choosing && !tapada && cardRule(ct[selected!], cfg) && <small className="prompt-rule">{cardRule(ct[selected!], cfg)}</small>}
      {(buttons.length > 0 || choosing) && (
        <div className="prompt-actions">
          {buttons.map((b) => (
            <button key={b.label} className={`btn btn-small ${b.primary ? 'btn-primary' : ''}`} onClick={() => (b.run ? b.run() : game.act(b.action!))}>
              {b.label}
            </button>
          ))}
          {choosing && onTapada && (
            <button className={`btn btn-small ${tapada ? 'btn-primary' : ''}`} onClick={onTapada} aria-pressed={tapada}>
              {tapada ? tr('Jugarla a la vista', 'Play it face up') : tr('Jugarla tapada', 'Play it face down')}
            </button>
          )}
          {choosing && (
            <button className="btn btn-small" onClick={onCancel}>
              {tr('Elegir otra carta', 'Choose another card')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
