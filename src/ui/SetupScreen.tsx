/**
 * Pantalla de preparación: jugadores, modo y variantes de reglas.
 */
import { useState } from 'react';
import { DIFFICULTY } from '../ai/index.ts';
import { ABILITY_LABEL, CARD_TYPES, cardImage, type CardType } from '../cards/catalog.ts';
import { AUTHOR_GAME, FINALS, PRODUCTION, PRODUCTION_OPEN, PROPOSAL, PROPOSAL_BLUFF, VARIANTS, VARIANT_GROUPS, isProduction } from '../rules/config.ts';
import { Shield, playerStyle } from './parts.tsx';
import { MAX_COPIES, defaultSeat, deckCopies, settingsProblems, variantCopies, type GameSettings, type Seat } from './settings.ts';

const PACES = [
  { value: 300, label: 'Rápido' },
  { value: 900, label: 'Normal' },
  { value: 1800, label: 'Pausado' },
];

/** «2 naranja + 1 azul · Ladrón»: lo que vale una carta y su habilidad. */
function cardSummary(t: CardType): string {
  const parts: string[] = [];
  if (t.orange) parts.push(`${t.orange} naranja`);
  if (t.blue) parts.push(`${t.blue} azul`);
  if (t.flex) parts.push(`${t.flex} flexible`);
  return parts.join(' + ') + (t.ability ? ` · ${ABILITY_LABEL[t.ability]}` : '');
}

export function SetupScreen({ initial, onStart }: { initial: GameSettings; onStart: (s: GameSettings) => void }) {
  const [s, setS] = useState<GameSettings>(initial);
  const n = s.seats.length;
  const problems = settingsProblems(s);
  const canTeams = n === 4;

  const setCount = (count: number): void => {
    const seats = Array.from({ length: count }, (_, i) => s.seats[i] ?? defaultSeat(i));
    setS({ ...s, seats, teams: count === 4 ? s.teams : false, first: s.first !== 'random' && s.first >= count ? 'random' : s.first });
  };
  const setSeat = (i: number, patch: Partial<Seat>): void => {
    setS({ ...s, seats: s.seats.map((seat, k) => (k === i ? { ...seat, ...patch } : seat)) });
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
        <img src={cardImage('box-front')} alt="Caja de Toledo & Granada" />
      </div>

      <form
        className="setup-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!problems.length) onStart(s);
        }}
      >
        <header>
          <h1 className="wordmark wordmark-big">TOGRA</h1>
          <p className="setup-tag">Toledo y Granada. Disputa los territorios y reúne más que nadie.</p>
        </header>

        <fieldset>
          <legend>Jugadores</legend>
          <div className="segmented" role="radiogroup" aria-label="Número de jugadores">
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
                <input
                  value={seat.name}
                  onChange={(e) => setSeat(i, { name: e.target.value })}
                  aria-label={`Nombre del jugador ${i + 1}`}
                  maxLength={16}
                />
                <select value={seat.kind} onChange={(e) => setSeat(i, { kind: e.target.value as Seat['kind'] })} aria-label={`Tipo del jugador ${i + 1}`}>
                  <option value="human">Humano</option>
                  <option value="ai">IA</option>
                </select>
                <select
                  value={seat.level}
                  disabled={seat.kind !== 'ai'}
                  onChange={(e) => setSeat(i, { level: e.target.value })}
                  aria-label={`Nivel de la IA del jugador ${i + 1}`}
                  title={DIFFICULTY[seat.level]?.description}
                >
                  {Object.entries(DIFFICULTY).map(([key, d]) => (
                    <option key={key} value={key}>
                      {d.label}
                    </option>
                  ))}
                </select>
                {s.teams && canTeams && <span className={`team-chip team-${i % 2}`}>{i % 2 === 0 ? 'Toledo' : 'Granada'}</span>}
              </li>
            ))}
          </ul>
          {s.seats.filter((x) => x.kind === 'human').length > 1 && (
            <p className="hint">Varios humanos comparten pantalla: las manos se ocultan al cambiar de turno.</p>
          )}
          {s.seats.every((x) => x.kind === 'ai') && <p className="hint">Sin humanos, verás la partida como espectador con todas las manos a la vista.</p>}
        </fieldset>

        <fieldset>
          <legend>Partida</legend>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={s.teams && canTeams} disabled={!canTeams} onChange={(e) => setS({ ...s, teams: e.target.checked })} />
              <span>
                Duelo por equipos
                <small>{canTeams ? 'Toledo contra Granada, asientos alternos.' : 'Disponible con 4 jugadores.'}</small>
              </span>
            </label>
          </div>
          <div className="row row-split">
            <label>
              Empieza
              <select value={String(s.first)} onChange={(e) => setS({ ...s, first: e.target.value === 'random' ? 'random' : Number(e.target.value) })}>
                <option value="random">Al azar</option>
                {s.seats.map((seat, i) => (
                  <option key={i} value={i}>
                    {seat.name || `Jugador ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Ritmo de la IA
              <select value={s.pace} onChange={(e) => setS({ ...s, pace: Number(e.target.value) })}>
                {PACES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Semilla
              <input value={s.seed} onChange={(e) => setS({ ...s, seed: e.target.value })} placeholder="Aleatoria" inputMode="numeric" />
            </label>
          </div>
        </fieldset>

        <details className="variants" open={s.variants.length > 0}>
          <summary>
            Variantes de reglas
            <span className="muted">{s.variants.length ? `${s.variants.length} ${s.variants.length === 1 ? 'activa' : 'activas'}` : 'reglamento oficial'}</span>
          </summary>
          <div className="variant-presets">
            <button
              type="button"
              className="btn btn-small btn-primary"
              title="Desafío a 5 cartas y un turno de respuesta. Se gana con 3 territorios; canje de 20 puntos en tu turno, cogiendo una carta del mazo de territorios (20 cartas: dos de cada uno). El ganador de un desafío no suma puntos. Cartas tapadas que valen 1 y que nadie vuelve a mirar. Volteador, Alguacil, Mensajero de carta propia, Ojeador sin carta extra y Candado de una ronda entera, que bloquea siempre que no vayas por delante. Al llegar alguien a la meta, recuento final de la mesa."
              onClick={() => preset(PRODUCTION)}
            >
              Versión de producción
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset([])}>
              Reglamento oficial
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset(PROPOSAL)}>
              Combinación recomendada
            </button>
            <button type="button" className="btn btn-small" onClick={() => preset(PROPOSAL_BLUFF)}>
              Recomendada con carta tapada
            </button>
            <button
              type="button"
              className="btn btn-small"
              title="Como la versión de producción, pero el ganador de un desafío también suma los puntos de su pila."
              onClick={() => preset(AUTHOR_GAME)}
            >
              Juego del autor
            </button>
            {FINALS.map((f) => (
              <button key={f.key} type="button" className="btn btn-small" title={f.summary} onClick={() => preset(f.variants)}>
                {f.label}
              </button>
            ))}
          </div>
          {production && (
            <div className="open-choices">
              <p className="hint">Versión de producción activa. Opciones para probar:</p>
              {PRODUCTION_OPEN.filter((o) => !o.unless || !s.variants.includes(o.unless)).map((o) => {
                const on = s.variants.includes(o.variant);
                return (
                  <label key={o.variant}>
                    {o.label}
                    <span className="segmented" role="radiogroup" aria-label={o.label}>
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
                <h3>{g.label}</h3>
                <ul>
                  {g.keys.map((key) => {
                    const v = VARIANTS.find((x) => x.key === key);
                    if (!v) return null;
                    return (
                      <li key={v.key}>
                        <label className="check">
                          <input type="checkbox" checked={s.variants.includes(v.key)} onChange={() => toggleVariant(v.key)} />
                          <span>
                            {v.label}
                            <small>{v.description}</small>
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
            Baraja
            <span className="muted">
              {total} cartas{edited ? ` · ${edited} ${edited === 1 ? 'cambiada' : 'cambiadas'} a mano` : ''}
            </span>
          </summary>
          <div className="variant-presets">
            <p className="hint">Copias de cada carta en el mazo. Parten de las variantes activas; lo que cambies aquí manda sobre ellas.</p>
            <button type="button" className="btn btn-small" disabled={!edited} onClick={() => setS({ ...s, deck: {} })}>
              Deshacer mis cambios
            </button>
          </div>
          <ul>
            {CARD_TYPES.map((t) => (
              <li key={t.key} className={`deck-row${t.key in s.deck ? ' is-edited' : ''}${copies[t.key] === 0 ? ' is-out' : ''}`}>
                <label>
                  <span>
                    {t.name}
                    <small>
                      {cardSummary(t)}
                      {t.key in s.deck ? ` · antes ${fromVariants[t.key]}` : ''}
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
                    aria-label={`Copias de ${t.name}`}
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

        <button type="submit" className="btn btn-primary btn-big" disabled={problems.length > 0}>
          Empezar la partida
        </button>
      </form>
    </div>
  );
}
