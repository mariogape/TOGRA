/**
 * Pantalla de preparación: jugadores, modo y variantes de reglas.
 */
import { useEffect, useState } from 'react';
import { DIFFICULTY } from '../ai/index.ts';
import { CARD_TYPES, type CardType } from '../cards/catalog.ts';
import { AUTHOR_GAME, FINALS, PRODUCTION, PRODUCTION_OPEN, PROPOSAL, PROPOSAL_BLUFF, VARIANTS, VARIANT_GROUPS, isProduction } from '../rules/config.ts';
import { count, tr, useLang } from './i18n.ts';
import { abilityName, cardSrc, difficultyText, rulesLabel, seatName, typeName, variantText } from './labels.ts';
import { onlineSupported } from '../net/code.ts';
import { RulesModal } from './Modals.tsx';
import { unsupportedText } from './Online.tsx';
import { LangToggle, Shield, playerStyle } from './parts.tsx';
import { MAX_COPIES, buildConfig, defaultSeat, deckCopies, settingsProblems, variantCopies, type GameSettings, type Seat } from './settings.ts';

const PACES = [300, 900, 1800];
const paceLabel = (ms: number): string => (ms <= 300 ? tr('Rápido', 'Fast') : ms >= 1800 ? tr('Pausado', 'Slow') : 'Normal');

/** «2 naranja + 1 azul · Ladrón»: lo que vale una carta y su habilidad. */
function cardSummary(t: CardType): string {
  const parts: string[] = [];
  if (t.orange) parts.push(tr(`${t.orange} naranja`, `${t.orange} orange`));
  if (t.blue) parts.push(tr(`${t.blue} azul`, `${t.blue} blue`));
  if (t.flex) parts.push(tr(`${t.flex} flexible`, `${t.flex} wild`));
  return parts.join(' + ') + (t.ability ? ` · ${abilityName(t.ability)}` : '');
}

export interface SetupProps {
  initial: GameSettings;
  onStart: (s: GameSettings) => void;
  /** Entrar en la sala de otra persona. */
  onJoin?: () => void;
  /** Sala que se quedó abierta en este navegador. */
  left?: { code: string; resume: () => void; forget: () => void } | null;
  /** Se está abriendo una sala. */
  busy?: boolean;
}

export function SetupScreen({ initial, onStart, onJoin, left, busy = false }: SetupProps) {
  const [s, setS] = useState<GameSettings>(initial);
  const [showRules, setShowRules] = useState(false);
  // El nombre de fábrica del primer jugador («Jugador») sigue al idioma. Uno en blanco se deja: hay que escribirlo.
  const lang = useLang();
  useEffect(() => {
    setS((prev) => ({ ...prev, seats: prev.seats.map((seat) => (seat.name.trim() ? { ...seat, name: seatName(seat.name) } : seat)) }));
  }, [lang]);
  const n = s.seats.length;
  const problems = settingsProblems(s);
  const canTeams = n === 4;
  /** Sitio para alguien que juega desde otro dispositivo. */
  const remote = (i: number): boolean => s.online && i > 0;

  const setCount = (count: number): void => {
    const seats = Array.from({ length: count }, (_, i) => s.seats[i] ?? (s.online ? { ...defaultSeat(i), kind: 'human' as const } : defaultSeat(i)));
    setS({ ...s, seats, teams: count === 4 ? s.teams : false, first: s.first !== 'random' && s.first >= count ? 'random' : s.first });
  };
  const setSeat = (i: number, patch: Partial<Seat>): void => {
    setS({ ...s, seats: s.seats.map((seat, k) => (k === i ? { ...seat, ...patch } : seat)) });
  };
  /** Al pasar a jugar en línea los demás sitios esperan a personas; al volver, los ocupa la IA. */
  const setOnline = (online: boolean): void => {
    if (online === s.online) return;
    setS({ ...s, online, seats: s.seats.map((seat, i) => ({ ...seat, kind: i === 0 || online ? 'human' : 'ai' })) });
  };
  const toggleVariant = (key: string): void => {
    setS({ ...s, variants: s.variants.includes(key) ? s.variants.filter((k) => k !== key) : [...s.variants, key] });
  };
  /** Un juego completo: sustituye las variantes y deshace los cambios hechos a mano en la baraja. */
  const preset = (variants: readonly string[]): void => setS({ ...s, variants: [...variants], deck: {} });
  const production = isProduction(s.variants);

  const fromVariants = variantCopies(s);
  const copies = deckCopies(s);
  const total = Object.values(copies).reduce((a, b) => a + b, 0);
  const edited = Object.keys(s.deck).length;
  const setCopies = (key: string, value: number): void => {
    const deck = { ...s.deck };
    if (value === fromVariants[key]) delete deck[key];
    else deck[key] = value;
    setS({ ...s, deck });
  };

  return (
    <div className="setup">
      <div className="setup-art">
        <img src={cardSrc('box-front')} alt={tr('Reverso de las cartas de TOGRA', 'Back of the TOGRA cards')} />
      </div>

      <form
        className="setup-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!problems.length) onStart(s);
        }}
      >
        <header>
          <div className="setup-bar">
            <LangToggle />
            <button type="button" className="btn btn-small" onClick={() => setShowRules(true)}>
              {tr('Reglas', 'Rules')}
            </button>
          </div>
          <h1 className="wordmark wordmark-big">TOGRA</h1>
          <p className="setup-tag">{tr('Toledo y Granada. Disputa los territorios y reúne más que nadie.', 'Toledo and Granada. Fight over the territories and gather more than anyone else.')}</p>
        </header>

        {left && (
          <div className="left-room" role="status">
            <span>{tr(`Tienes una sala abierta: ${left.code}`, `You have an open room: ${left.code}`)}</span>
            <button type="button" className="btn btn-small btn-primary" disabled={busy} onClick={left.resume}>
              {tr('Volver', 'Return')}
            </button>
            <button type="button" className="btn btn-small" disabled={busy} onClick={left.forget}>
              {tr('Olvidarla', 'Discard')}
            </button>
          </div>
        )}

        <fieldset>
          <legend>{tr('Jugadores', 'Players')}</legend>
          <div className="mode-row">
            <div className="segmented" role="radiogroup" aria-label={tr('Dónde se juega', 'Where to play')}>
              <button type="button" role="radio" aria-checked={!s.online} className={s.online ? '' : 'is-on'} onClick={() => setOnline(false)}>
                {tr('En este dispositivo', 'On this device')}
              </button>
              <button type="button" role="radio" aria-checked={s.online} className={s.online ? 'is-on' : ''} onClick={() => setOnline(true)}>
                {tr('Cada uno en el suyo', 'Each on their own')}
              </button>
            </div>
            {onJoin && (
              <button type="button" className="btn btn-small" onClick={onJoin}>
                {tr('Entrar con una clave', 'Join with a code')}
              </button>
            )}
          </div>
          <div className="segmented" role="radiogroup" aria-label={tr('Número de jugadores', 'Number of players')}>
            {[2, 3, 4, 5].map((c) => (
              <button key={c} type="button" role="radio" aria-checked={n === c} className={n === c ? 'is-on' : ''} onClick={() => setCount(c)}>
                {c}
              </button>
            ))}
          </div>

          <ul className="seats">
            {s.seats.map((seat, i) => (
              <li key={i} style={playerStyle(i)}>
                <Shield player={i} size={22} />
                {remote(i) && seat.kind === 'human' ? (
                  <span className="muted seat-open">{tr('Entra con la clave', 'Joins with the code')}</span>
                ) : (
                  <input
                    value={seat.name}
                    onChange={(e) => setSeat(i, { name: e.target.value })}
                    aria-label={tr(`Nombre del jugador ${i + 1}`, `Name of player ${i + 1}`)}
                    maxLength={16}
                  />
                )}
                {s.online && i === 0 ? (
                  <span className="muted seat-open">{tr('Tú', 'You')}</span>
                ) : (
                  <select value={seat.kind} onChange={(e) => setSeat(i, { kind: e.target.value as Seat['kind'] })} aria-label={tr(`Tipo del jugador ${i + 1}`, `Type of player ${i + 1}`)}>
                    <option value="human">{s.online ? tr('Persona', 'Person') : tr('Humano', 'Human')}</option>
                    <option value="ai">{tr('IA', 'AI')}</option>
                  </select>
                )}
                <select
                  value={seat.level}
                  disabled={seat.kind !== 'ai'}
                  onChange={(e) => setSeat(i, { level: e.target.value })}
                  aria-label={tr(`Nivel de la IA del jugador ${i + 1}`, `AI level of player ${i + 1}`)}
                  title={difficultyText(seat.level).description}
                >
                  {Object.keys(DIFFICULTY).map((key) => (
                    <option key={key} value={key}>
                      {difficultyText(key).label}
                    </option>
                  ))}
                </select>
                {s.teams && canTeams && <span className={`team-chip team-${i % 2}`}>{i % 2 === 0 ? 'Toledo' : 'Granada'}</span>}
              </li>
            ))}
          </ul>
          {s.online && (
            <p className="hint">
              {onlineSupported()
                ? tr(
                    'Al crear la sala verás una clave, un enlace y un código QR para los demás. Este dispositivo lleva la partida: déjalo abierto.',
                    'When you create the room you will get a code, a link and a QR code for the others. This device runs the game: keep it open.',
                  )
                : unsupportedText()}
            </p>
          )}
          {!s.online && s.seats.filter((x) => x.kind === 'human').length > 1 && (
            <p className="hint">{tr('Varios humanos comparten pantalla: las manos se ocultan al cambiar de turno.', 'Several humans share the screen: hands are hidden between turns.')}</p>
          )}
          {s.seats.every((x) => x.kind === 'ai') && <p className="hint">{tr('Sin humanos, verás la partida como espectador con todas las manos a la vista.', 'With no humans, you will watch the game as a spectator with every hand visible.')}</p>}
        </fieldset>

        <fieldset>
          <legend>{tr('Partida', 'Game')}</legend>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={s.teams && canTeams} disabled={!canTeams} onChange={(e) => setS({ ...s, teams: e.target.checked })} />
              <span>
                {tr('Duelo por equipos', 'Team duel')}
                <small>{canTeams ? tr('Toledo contra Granada, asientos alternos.', 'Toledo against Granada, alternating seats.') : tr('Disponible con 4 jugadores.', 'Available with 4 players.')}</small>
              </span>
            </label>
          </div>
          <div className="row row-split">
            <label>
              {tr('Empieza', 'First player')}
              <select value={String(s.first)} onChange={(e) => setS({ ...s, first: e.target.value === 'random' ? 'random' : Number(e.target.value) })}>
                <option value="random">{tr('Al azar', 'Random')}</option>
                {s.seats.map((seat, i) => (
                  <option key={i} value={i}>
                    {seat.name || tr(`Jugador ${i + 1}`, `Player ${i + 1}`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr('Ritmo de la IA', 'AI pace')}
              <select value={s.pace} onChange={(e) => setS({ ...s, pace: Number(e.target.value) })}>
                {PACES.map((p) => (
                  <option key={p} value={p}>
                    {paceLabel(p)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr('Semilla', 'Seed')}
              <input value={s.online ? '' : s.seed} disabled={s.online} onChange={(e) => setS({ ...s, seed: e.target.value })} placeholder={tr('Aleatoria', 'Random')} inputMode="numeric" />
            </label>
          </div>
        </fieldset>

        <details className="variants" open={s.variants.length > 0}>
          <summary>
            {tr('Variantes de reglas', 'Rule variants')}
            <span className="muted">{s.variants.length ? count(s.variants.length, ['activa', 'activas'], ['active', 'active']) : tr('reglamento oficial', 'original rules')}</span>
          </summary>
          <div className="variant-presets">
            <button
              type="button"
              className="btn btn-small btn-primary"
              title={tr(
                'Desafío a 5 cartas y un turno de respuesta. Se gana con 3 territorios; canje de 20 puntos en tu turno, cogiendo una carta del mazo de territorios (20 cartas: dos de cada uno). El ganador de un desafío no suma puntos. Cartas tapadas que valen 1 y que nadie vuelve a mirar. Volteador, Alguacil, Mensajero de carta propia, Ojeador sin carta extra y Candado de una ronda entera, que bloquea siempre que no vayas por delante. Al llegar alguien a la meta, recuento final de la mesa.',
                'Challenge at 5 cards and one response turn. Won with 3 territories; exchange 20 points on your turn, taking a card from the territory deck (20 cards: two of each). The winner of a challenge scores no points. Hidden cards are worth 1 and nobody looks at them again. Trickster, Bailiff, Messenger for your own cards, Scout with no extra card, and a Lock that lasts a full round and locks whenever you are not ahead. When someone reaches the goal, final scoring of the table.',
              )}
              onClick={() => preset(PRODUCTION)}
            >
              {tr('Versión de producción', 'Production version')}
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset([])}>
              {tr('Reglamento oficial', 'Original rules')}
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset(PROPOSAL)}>
              {tr('Combinación recomendada', 'Recommended combination')}
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset(PROPOSAL_BLUFF)}>
              {tr('Recomendada con carta tapada', 'Recommended, with hidden card')}
            </button>
            <button
              type="button"
              className="btn btn-small"
              title={tr(
                'Como la versión de producción, pero el ganador de un desafío también suma los puntos de su pila.',
                'Like the production version, but the winner of a challenge also scores the points of their pile.',
              )}
              onClick={() => preset(AUTHOR_GAME)}
            >
              {tr('Juego del autor', 'Author’s game')}
            </button>
            {FINALS.map((f) => (
              <button key={f.key} type="button" className="btn btn-small" title={rulesLabel(f.summary)} onClick={() => preset(f.variants)}>
                {rulesLabel(f.label)}
              </button>
            ))}
          </div>
          {production && (
            <div className="open-choices">
              <p className="hint">{tr('Versión de producción activa. Opciones para probar:', 'Production version active. Options to try:')}</p>
              {PRODUCTION_OPEN.map((o) => {
                const on = s.variants.includes(o.variant);
                return (
                  <label key={o.variant}>
                    {rulesLabel(o.label)}
                    <span className="segmented" role="radiogroup" aria-label={rulesLabel(o.label)}>
                      <button type="button" role="radio" aria-checked={!on} className={on ? '' : 'is-on'} onClick={() => on && toggleVariant(o.variant)}>
                        {o.off}
                      </button>
                      <button type="button" role="radio" aria-checked={on} className={on ? 'is-on' : ''} onClick={() => !on && toggleVariant(o.variant)}>
                        {o.on}
                      </button>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          {[...VARIANT_GROUPS, { label: 'Otras', keys: VARIANTS.map((v) => v.key).filter((k) => !VARIANT_GROUPS.some((g) => g.keys.includes(k))) }]
            .filter((g) => g.keys.length > 0)
            .map((g) => (
              <section key={g.label} className="variant-group">
                <h3>{rulesLabel(g.label)}</h3>
                <ul>
                  {g.keys.map((key) => {
                    const v = VARIANTS.find((x) => x.key === key);
                    if (!v) return null;
                    const text = variantText(v);
                    return (
                      <li key={v.key}>
                        <label className="check">
                          <input type="checkbox" checked={s.variants.includes(v.key)} onChange={() => toggleVariant(v.key)} />
                          <span>
                            {text.label}
                            <small>{text.description}</small>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
        </details>

        <details className="variants deck-editor">
          <summary>
            {tr('Baraja', 'Deck')}
            <span className="muted">
              {count(total, ['carta', 'cartas'], ['card', 'cards'])}
              {edited ? ` · ${count(edited, ['cambiada a mano', 'cambiadas a mano'], ['changed by hand', 'changed by hand'])}` : ''}
            </span>
          </summary>
          <div className="variant-presets">
            <p className="hint">{tr('Copias de cada carta en el mazo. Parten de las variantes activas; lo que cambies aquí manda sobre ellas.', 'Copies of each card in the deck. They start from the active variants; whatever you change here overrides them.')}</p>
            <button type="button" className="btn btn-small" disabled={!edited} onClick={() => setS({ ...s, deck: {} })}>
              {tr('Deshacer mis cambios', 'Undo my changes')}
            </button>
          </div>
          <ul>
            {CARD_TYPES.map((t, i) => (
              <li key={t.key} className={`deck-row${t.key in s.deck ? ' is-edited' : ''}${copies[t.key] === 0 ? ' is-out' : ''}`}>
                <label>
                  <span>
                    {typeName(i)}
                    <small>
                      {cardSummary(t)}
                      {t.key in s.deck ? ` · ${tr('antes', 'was')} ${fromVariants[t.key]}` : ''}
                    </small>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={MAX_COPIES}
                    step={1}
                    value={copies[t.key]}
                    onChange={(e) => {
                      const v = Math.round(Number(e.target.value));
                      if (Number.isFinite(v)) setCopies(t.key, Math.max(0, Math.min(MAX_COPIES, v)));
                    }}
                    aria-label={tr(`Copias de ${typeName(i)}`, `Copies of ${typeName(i)}`)}
                  />
                </label>
              </li>
            ))}
          </ul>
        </details>

        {problems.length > 0 && (
          <ul className="problems" role="alert">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

        <button type="submit" className="btn btn-primary btn-big" disabled={problems.length > 0 || busy || (s.online && !onlineSupported())}>
          {!s.online ? tr('Empezar la partida', 'Start the game') : busy ? tr('Creando la sala…', 'Creating the room…') : tr('Crear la sala', 'Create the room')}
        </button>
      </form>
      {showRules && <RulesModal config={buildConfig(s)} numPlayers={n} onClose={() => setShowRules(false)} />}
    </div>
  );
}
