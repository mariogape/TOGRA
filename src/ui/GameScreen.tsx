/**
 * Mesa de juego.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { DIFFICULTY } from '../ai/index.ts';
import { ABILITY_LABEL, CARD_TYPES, CITY_LABEL, TERRITORIES } from '../cards/catalog.ts';
import { BONUS_LABEL, BONUS_LETTER, FACE_DOWN_FLAT, pileTypes, scoreTypes, standing, teamExchanged, teamPoints, teamTerritories, withdrawGain } from '../engine/index.ts';
import type { Action, GameState, PileScore, Slot } from '../engine/index.ts';
import { pileTargets, targetAction, type PileTargets } from './targets.ts';
import { CardDetail, DiscardModal, GameOverModal, ResolutionModal, RulesModal, ScoutModal, TerritoryDetail } from './Modals.tsx';
import { AbilityIcon, CardBack, CardFace, Pips, Shield, TerritoryFace, playerStyle } from './parts.tsx';
import type { GameSettings } from './settings.ts';
import { cardKnown, challengeStatus, describeEvent, exportLog, territoryName } from './text.ts';
import { useGame, type GameController } from './useGame.ts';

type Focus = { kind: 'card'; type: number } | { kind: 'territory'; territory: number } | null;

interface Preview {
  score: PileScore;
  /** La pila tiene cartas tapadas que ni su dueño puede mirar: su fuerza real es mayor. */
  unseen: boolean;
  /** Aviso sobre el desafío que provocaría la jugada. */
  note: string | null;
}

const TEAM_NAME = ['Toledo', 'Granada'];

const TARGET_VERB: Record<string, string> = { steal: 'Descartar', move: 'Mover', flip: 'Dar la vuelta a', exile: 'Desterrar' };

export function GameScreen({ settings, onExit }: { settings: GameSettings; onExit: () => void }) {
  const game = useGame(settings);
  const { state: st, names, options } = game;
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
        note = total >= cap && slot.challenge < 0 ? 'Tapada. Proclama el desafío' : 'Tapada: no activa su habilidad';
      } else if (total >= cap && slot.challenge < 0) {
        const isLock = CARD_TYPES[type].ability === 'lock';
        const mode = cfg.challenge.lockAsFourth;
        if (isLock && cfg.abilities.mandatory && mode === 'none') note = 'Bloquea, sin desafío';
        else if (isLock && cfg.abilities.mandatory && mode === 'onExpiry') note = 'Bloquea; desafío al terminar el bloqueo';
        else if (CARD_TYPES[type].ability === 'herald' && st.setup.numPlayers > 2) note = 'Desafío rápido: solo responde el siguiente';
        else note = cfg.challenge.automatic ? 'Proclama el desafío' : 'Puedes proclamar el desafío';
      }
      map.set(i, { score, note, unseen: known.length < mine.length });
    }
    return map;
  }, [selected, playSlots, st, ct, cfg, tapada, game.canSee]);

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
    const blob = new Blob([`TOGRA · semilla ${game.seed} · reglas: ${cfg.name}\n\n${exportLog(st, names)}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `togra-partida-${game.seed}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingScout = st.pending?.kind === 'scout' && options.length > 0;
  const handVisible = game.canSee(handPlayer);
  const hand = st.hands[handPlayer] ?? [];
  const order = Array.from({ length: n }, (_, i) => (i + Math.max(0, game.viewer)) % n);

  return (
    <div className="game" style={{ '--cols': st.slots.length } as CSSProperties}>
      <main className="board">
        <PlayersBar game={game} />

        <section className="table" aria-label="Territorios en juego">
          {st.slots.map((slot, i) =>
            slot ? (
              <TerritoryColumn
                key={`${i}-${slot.territory}`}
                game={game}
                slot={slot}
                slotIdx={i}
                order={order}
                legal={playSlots.has(i) || relocateSlots.has(i)}
                legalLabel={relocateSlots.has(i) ? 'Llevar aquí' : 'Jugar aquí'}
                preview={previews.get(i)}
                targets={targets}
                recent={recent}
                onPlay={() => onTerritory(i)}
                onFocus={setFocus}
              />
            ) : (
              <div key={i} className="terr terr-empty">
                <div className="terr-box">
                  <span>No quedan territorios</span>
                </div>
              </div>
            ),
          )}
        </section>

        <Prompt game={game} selected={selected} onCancel={() => setSelected(null)} tapada={tapada} onTapada={canHide ? () => setTapada(!tapada) : null} />

        <section className="hand-area" aria-label="Mano">
          <div className="hand-meta">
            <span className="hand-owner" style={playerStyle(handPlayer)}>
              <Shield player={handPlayer} /> {game.viewer >= 0 && settings.seats.filter((x) => x.kind === 'human').length === 1 ? 'Tu mano' : `Mano de ${names[handPlayer]}`}
            </span>
          </div>
          <div className="hand">
            {hand.map((c) => {
              const type = ct[c];
              if (!handVisible) return <div key={c} className="hand-card is-hidden"><CardBack /></div>;
              const playable = canPlayNow && st.current === handPlayer && playableTypes.has(type);
              return (
                <button
                  key={c}
                  className={`hand-card ${selected === c ? 'is-selected' : ''} ${playable ? 'is-playable' : ''}`}
                  disabled={!playable}
                  onClick={() => setSelected(selected === c ? null : c)}
                  onMouseEnter={() => setFocus({ kind: 'card', type })}
                  onFocus={() => setFocus({ kind: 'card', type })}
                  aria-pressed={selected === c}
                  aria-label={`${CARD_TYPES[type].name}${playable ? '' : ' (no se puede jugar ahora)'}`}
                >
                  <CardFace type={type} />
                </button>
              );
            })}
            {hand.length === 0 && <p className="muted hand-empty">Sin cartas en la mano.</p>}
          </div>
          <div className="stock">
            <div className="stock-pile" title="Mazo de influencia">
              {st.deck.length > 0 ? <CardBack /> : <div className="stock-empty" />}
              <span>Mazo · {st.deck.length}</span>
            </div>
            <button className="stock-pile" onClick={() => setShowDiscard(true)} title="Ver los descartes">
              {st.discard.length > 0 ? <CardFace type={ct[st.discard[st.discard.length - 1]]} /> : <div className="stock-empty" />}
              <span>Descartes · {st.discard.length}</span>
            </button>
          </div>
        </section>
      </main>

      <aside className="side">
        <div className="side-top">
          <h1 className="wordmark">TOGRA</h1>
          <div className="side-buttons">
            <button className="btn btn-small" onClick={() => setShowRules(true)}>
              Reglas
            </button>
            {spectating && !over && (
              <button className="btn btn-small" onClick={() => game.setPaused(!game.paused)}>
                {game.paused ? 'Reanudar' : 'Pausar'}
              </button>
            )}
            <button className="btn btn-small" onClick={downloadLog}>
              Guardar historial
            </button>
            <button className="btn btn-small" onClick={onExit}>
              Salir
            </button>
          </div>
        </div>

        <div className="inspector">
          {focus?.kind === 'card' && <CardDetail type={focus.type} config={cfg} />}
          {focus?.kind === 'territory' && <TerritoryDetail territory={focus.territory} />}
          {!focus && <p className="muted">Pasa el cursor por una carta o un territorio para verlo en detalle.</p>}
        </div>

        <Log game={game} />
        <p className="seed muted">
          Semilla {game.seed} · {cfg.name}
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
            <h2>{game.decider === st.current ? `Turno de ${names[game.decider]}` : `${names[game.decider]} debe mover una carta`}</h2>
            <p>Pasa el dispositivo. Las manos están ocultas hasta que continúes.</p>
            <button className="btn btn-primary" autoFocus onClick={game.confirmHandoff}>
              Soy {names[game.decider]}, mostrar mi mano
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
          onSetup={onExit}
          onExport={downloadLog}
          onReview={() => setReviewing(true)}
        />
      )}
      {over && reviewing && (
        <button className="btn btn-primary review-back" onClick={() => setReviewing(false)}>
          Volver al resultado
        </button>
      )}
      {game.error && (
        <div className="error-bar" role="alert">
          La IA ha fallado: {game.error}
          <button className="btn btn-small" onClick={game.restart}>
            Empezar otra partida
          </button>
        </div>
      )}
    </div>
  );
}

/** Marcador de los jugadores. (Exportado, como la columna de territorio y el aviso, para poder probarlo.) */
export function PlayersBar({ game }: { game: GameController }) {
  const { state: st, names, settings } = game;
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
              <span className="muted">
                {seat.kind === 'ai' ? `IA ${DIFFICULTY[seat.level]?.label ?? ''}` : 'Humano'} · {st.hands[p].length} {st.hands[p].length === 1 ? 'carta' : 'cartas'}
              </span>
            </div>
            <div className="player-terrs" title={`${teamTerritories(st, p) + teamExchanged(st, p)} de ${toWin} territorios`}>
              {Array.from({ length: Math.max(toWin, st.conquered[p].length + st.exchanged[p]) }, (_, i) => {
                const t = st.conquered[p][i];
                if (t === undefined && i < st.conquered[p].length + st.exchanged[p]) {
                  // Canjeado: si cogió una carta del mazo de territorios se enseña esa carta; si no, la ficha del canje.
                  const taken = st.exchangeCards[p][i - st.conquered[p].length];
                  return taken === undefined ? (
                    <span key={i} className="terr-slot is-won is-exchanged" title={`Territorio canjeado por ${victory.exchange} puntos`}>
                      {victory.exchange}
                    </span>
                  ) : (
                    <span key={i} className="terr-slot is-won" title={`${TERRITORIES[taken].name} (canjeado por ${victory.exchange} puntos)`}>
                      <TerritoryFace territory={taken} />
                    </span>
                  );
                }
                return t === undefined ? (
                  <span key={i} className="terr-slot" />
                ) : (
                  <span key={i} className="terr-slot is-won" title={TERRITORIES[t].name}>
                    <TerritoryFace territory={t} />
                  </span>
                );
              })}
            </div>
            {mode !== 'territories' && (
              <span className="player-points" title={inTurn ? `Puntos sin canjear: en su turno puede cambiar ${victory.exchange} por un territorio` : 'Puntos de victoria'}>
                {inTurn ? st.points[p] : teamPoints(st, p)}
                <small>{mode === 'points' ? `de ${victory.points}` : inTurn ? `de ${victory.exchange}` : 'puntos'}</small>
              </span>
            )}
            {active && <span className="turn-flag">{game.thinking ? 'Pensando…' : 'Su turno'}</span>}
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
    <div className={`terr city-${terr.city} ${inChallenge ? 'in-challenge' : ''} ${locked ? 'is-locked' : ''} ${legal ? 'is-legal' : ''}`}>
      <button
        className="terr-box"
        onClick={onPlay}
        disabled={!legal}
        onMouseEnter={() => onFocus({ kind: 'territory', territory: slot.territory })}
        onFocus={() => onFocus({ kind: 'territory', territory: slot.territory })}
        aria-label={`${terr.name}, territorio de ${CITY_LABEL[terr.city]}${legal ? `. ${legalLabel}` : ''}`}
      >
        <TerritoryFace territory={slot.territory} className="terr-card" />
        {locked && (
          <span className="lock-badge" aria-hidden="true">
            🔒
          </span>
        )}
        {legal && (
          <span className="play-here">
            {legalLabel}
            {preview && (
              <span className="play-preview">
                Tu pila: {preview.score.total}
                {preview.unseen && '+?'}
                {preview.score.bonusKind && ` (${preview.score.base}+${preview.score.bonus} ${BONUS_LETTER[preview.score.bonusKind]})`}
                {preview.note && <em>{preview.note}</em>}
              </span>
            )}
          </span>
        )}
      </button>

      <div className="terr-status">
        <strong className="terr-name">{terr.name}</strong>
        {inChallenge && <p className="status status-challenge">{challengeStatus(st, slot, names)}</p>}
        {locked && (
          <p className="status status-lock">
            {slot.lockUntil >= 0
              ? `Bloqueado hasta el final del turno de ${names[slot.lockUntil]}.`
              : `Bloqueado por ${names[slot.lockOwner]} hasta que un Ladrón o un Mensajero se lleve su Candado.`}
            {slot.deferred >= 0 && ` Después se proclama el desafío de ${names[slot.deferred]}.`}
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
                      title={sc.bonusKind ? `${sc.base} de base + ${sc.bonus} por ${BONUS_LABEL[sc.bonusKind]}` : `${sc.base} de base, sin bono`}
                    >
                      {sc.bonusKind && (
                        <span className="pile-bonus">
                          {sc.base}+{sc.bonus}
                          <b>{BONUS_LETTER[sc.bonusKind]}</b>
                        </span>
                      )}
                      <span className="pile-total">
                        {sc.total}
                        {unseen[p] > 0 && <span title="Tiene cartas tapadas: su fuerza real es mayor">+?</span>}
                      </span>
                    </span>
                  ) : unseen[p] > 0 ? (
                    <span className="pile-score" title="Solo tiene cartas tapadas">
                      <span className="pile-total">?</span>
                    </span>
                  ) : (
                    <span className="pile-score muted" title="No llega al mínimo de cartas para puntuar">
                      no puntúa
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
                    const cardLabel = secret ? 'carta tapada' : CARD_TYPES[type].name;
                    const focusCard = (): void => {
                      if (!secret) onFocus({ kind: 'card', type });
                    };
                    const body = secret ? (
                      <>
                        <span className="strip-art">
                          <CardBack />
                        </span>
                        <span className="strip-name">Tapada</span>
                        {flatHidden ? (
                          <span className="pips" role="img" aria-label={`${cfg.hidden.flatPoints} flexible`}>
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
                        <span className="strip-name" title={CARD_TYPES[type].name}>
                          Boca abajo
                        </span>
                        <span className="pips" role="img" aria-label={`${cfg.abilities.flip.faceDownPoints} flexible`}>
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
                        <span className="strip-name">{CARD_TYPES[type].name}</span>
                        {covered ? <span className="strip-tag">{flatHidden ? `tapada · vale ${cfg.hidden.flatPoints}` : 'tapada'}</span> : <AbilityIcon type={type} />}
                        {covered && flatHidden ? null : <Pips type={type} />}
                      </>
                    );
                    return (
                      <li key={c}>
                        {action ? (
                          <button
                            className={cls}
                            onClick={() => game.act(action)}
                            onMouseEnter={focusCard}
                            onFocus={focusCard}
                            aria-label={`${TARGET_VERB[action.type] ?? 'Elegir'} ${cardLabel} de ${names[p]}`}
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
                      ? 'Retirarme y recoger las cartas'
                      : `Retirarme (+${withdrawGain(st, slot, p)} ${withdrawGain(st, slot, p) === 1 ? 'punto' : 'puntos'})`}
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
}: {
  game: GameController;
  selected: number | null;
  onCancel: () => void;
  tapada: boolean;
  /** Cambia entre jugar la carta a la vista o tapada; null si no se puede jugar tapada. */
  onTapada: (() => void) | null;
}) {
  const { state: st, names, options } = game;
  const ct = st.setup.cardType;
  const pend = st.pending;
  let text: string;
  let buttons: { label: string; action: Action; primary?: boolean }[] = [];
  let tone = 'wait';

  if (st.phase === 'over') {
    text = 'Partida terminada.';
  } else if (game.paused) {
    text = 'Partida en pausa.';
  } else if (!options.length) {
    text = game.thinking ? `${names[game.decider]} está pensando…` : `Turno de ${names[st.current]}.`;
  } else {
    tone = 'act';
    const who = game.settings.seats.filter((s) => s.kind === 'human').length > 1 ? `${names[game.decider]}: ` : '';
    if (!pend) {
      const canSwap = options.some((a) => a.type === 'exchange');
      const canPlay = options.some((a) => a.type === 'play');
      if (canSwap) {
        buttons = [{ label: `Canjear ${st.setup.config.victory.exchange} puntos por un territorio`, action: { type: 'exchange' }, primary: true }];
        // Canjear es voluntario: sin carta que jugar, también se puede pasar y robar.
        if (options.some((a) => a.type === 'pass')) buttons.push({ label: 'Pasar sin canjear', action: { type: 'pass' } });
      }
      text =
        canSwap && !canPlay
          ? `${who}no puedes jugar ninguna carta. Puedes canjear tus puntos o pasar sin canjear.`
          : selected === null
          ? `${who}elige una carta de tu mano${options.some((a) => a.type === 'withdraw') ? ', o retírate de un territorio' : ''}${canSwap ? '. Antes puedes canjear tus puntos' : ''}.`
          : `${who}elige el territorio donde jugar ${CARD_TYPES[ct[selected]].name}${tapada ? (st.setup.config.hidden.worth === 'flat' ? ` tapada (sin enseñarla, sin habilidad y valiendo ${st.setup.config.hidden.flatPoints})` : ' tapada (sin enseñarla y sin usar su habilidad)') : ''}.`;
    } else if (pend.kind === 'extraPlay') {
      const where = territoryName(st.slots[pend.slot]!.territory);
      text =
        selected === null
          ? `${who}respondes a un desafío: puedes jugar otra carta en ${where}.`
          : `${who}pulsa ${where} para jugar ${CARD_TYPES[ct[selected]].name}${tapada ? ' tapada' : ''}.`;
      buttons = [{ label: 'No jugar otra carta', action: { type: 'skip' } }];
    } else if (pend.kind === 'messenger') {
      const rule = st.setup.config.abilities.messenger;
      const limits = [rule.uncoveredOnly ? 'la última de cada pila' : '', rule.maxValue < 3 ? `valor ${rule.maxValue === 1 ? '1' : `${rule.maxValue} o menos`}` : '']
        .filter(Boolean)
        .join(', ');
      text =
        rule.destination === 'any'
          ? `${who}Mensajero. Elige la carta${rule.ownOnly ? ' tuya' : ''} que quieres mover${limits ? ` (${limits})` : ''}; después elegirás a qué territorio va.`
          : `${who}Mensajero. Elige la carta que quieres traer a ${territoryName(st.slots[pend.slot]!.territory)}${limits ? ` (${limits})` : ''}.`;
    } else if (pend.kind === 'thief') {
      text = `${who}Ladrón. Elige la carta que quieres descartar${st.setup.config.abilities.thief.uncoveredOnly ? ' (la última de cada pila)' : ''}.`;
    } else if (pend.kind === 'flip') {
      text = `${who}Volteador. Elige la carta a la que quieres dar la vuelta.`;
    } else if (pend.kind === 'exile') {
      text = `${who}Alguacil. Elige la carta de un rival que debe abandonar su territorio.`;
    } else if (pend.kind === 'relocate' && pend.by === 'messenger') {
      const what = cardKnown(st, pend.card, pend.player, game.canSee) ? CARD_TYPES[ct[pend.card]].name : 'la carta tapada';
      text = `${who}Mensajero. Elige a qué territorio llevas ${what} desde ${territoryName(st.slots[pend.from]!.territory)}.`;
    } else if (pend.kind === 'relocate') {
      const what = cardKnown(st, pend.card, pend.player, game.canSee) ? CARD_TYPES[ct[pend.card]].name : 'carta tapada';
      text = `${who}${names[st.current]} destierra tu ${what} de ${territoryName(st.slots[pend.from]!.territory)}. Elige a qué territorio la llevas.`;
    } else if (pend.kind === 'scout') {
      text = `${who}Ojeador. Elige con qué carta te quedas.`;
    } else if (pend.kind === 'useAbility') {
      text = `${who}¿quieres usar ${ABILITY_LABEL[pend.ability]}?`;
      buttons = [
        { label: `Usar ${ABILITY_LABEL[pend.ability]}`, action: { type: 'use', use: true }, primary: true },
        { label: 'No usarla', action: { type: 'use', use: false } },
      ];
    } else {
      text = `${who}tienes el máximo de cartas en ${territoryName(st.slots[pend.slot]!.territory)}. ¿Proclamas el desafío?`;
      buttons = [
        { label: 'Proclamar el desafío', action: { type: 'declare', declare: true }, primary: true },
        { label: 'Ahora no', action: { type: 'declare', declare: false } },
      ];
    }
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Resumen de lo último que ha pasado en la mesa (lo que acaba de hacer un rival).
  let last: string | null = null;
  const events = st.events ?? [];
  for (let i = events.length - 1; i >= 0 && !last; i--) {
    const ev = events[i];
    if (ev.e === 'play' || ev.e === 'move' || ev.e === 'steal' || ev.e === 'lock' || ev.e === 'conquer' || ev.e === 'pass' || ev.e === 'exchange') {
      last = describeEvent(st, ev, names, game.canSee)?.text ?? null;
    }
  }

  return (
    <div className={`prompt prompt-${tone}`} role="status" aria-live="polite">
      <p>
        {text}
        {last && <span className="prompt-last">{last}</span>}
        {st.closing >= 0 && st.phase !== 'over' && (
          <span className="prompt-last prompt-closing">
            Recta final: {names[st.closing]} ya ha alcanzado la meta. La partida termina cuando se resuelvan los desafíos que estaban abiertos.
          </span>
        )}
      </p>
      <div className="prompt-actions">
        {buttons.map((b) => (
          <button key={b.label} className={`btn ${b.primary ? 'btn-primary' : ''}`} onClick={() => game.act(b.action)}>
            {b.label}
          </button>
        ))}
        {selected !== null && (!pend || pend.kind === 'extraPlay') && onTapada && (
          <button className={`btn ${tapada ? 'btn-primary' : ''}`} onClick={onTapada} aria-pressed={tapada}>
            {tapada ? 'Jugarla a la vista' : 'Jugarla tapada'}
          </button>
        )}
        {selected !== null && (!pend || pend.kind === 'extraPlay') && (
          <button className="btn" onClick={onCancel}>
            Elegir otra carta
          </button>
        )}
      </div>
    </div>
  );
}

function Log({ game }: { game: GameController }) {
  const { state: st, names } = game;
  const ref = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => buildLog(st, names, game.canSee), [st, names, game.canSee]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [groups]);

  return (
    <div className="log" ref={ref} aria-label="Historial de la partida" tabIndex={0}>
      <h2>Historial</h2>
      {groups.map((g) => (
        <section key={g.turn} className="log-turn">
          <h3 style={g.player >= 0 ? playerStyle(g.player) : undefined}>
            Turno {g.turn + 1}
            {g.player >= 0 && <span className="log-who"> · {names[g.player]}</span>}
          </h3>
          <ul>
            {g.lines.map((l, i) => (
              <li key={i} className={`log-line tone-${l.tone}`}>
                {l.text}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface LogGroup {
  turn: number;
  player: number;
  lines: { tone: string; text: string }[];
}

function buildLog(st: GameState, names: readonly string[], canSee: (p: number) => boolean): LogGroup[] {
  const groups: LogGroup[] = [];
  for (const ev of st.events ?? []) {
    const line = describeEvent(st, ev, names, canSee);
    if (!line) continue;
    let g = groups[groups.length - 1];
    if (!g || g.turn !== ev.turn) {
      g = { turn: ev.turn, player: -1, lines: [] };
      groups.push(g);
    }
    if (g.player < 0 && (ev.e === 'play' || ev.e === 'pass')) g.player = ev.player;
    g.lines.push(line);
  }
  return groups;
}
