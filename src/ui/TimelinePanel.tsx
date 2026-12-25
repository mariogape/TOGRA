/**
 * Historial de la partida en imágenes: una fila por jugada, la última arriba. Al pasar el cursor por una fila
 * se lee lo que pasó, y por una carta o un territorio, se amplía.
 */
import { useMemo } from 'react';
import { playerStyle, CardFace, Shield, TerritoryFace } from './parts.tsx';
import { TERRITORIES } from '../cards/catalog.ts';
import { AbilitySeal } from './abilityIcons.tsx';
import { tr, useLang } from './i18n.ts';
import { buildTimeline, type Chip } from './timeline.ts';
import type { GameController } from './useGame.ts';
import { zoomCard, zoomTerritory } from './Zoom.tsx';

export function TimelinePanel({ game, onDownload }: { game: GameController; onDownload: () => void }) {
  const { state: st, names, canSee } = game;
  const lang = useLang();
  const rows = useMemo(() => buildTimeline(st, names, canSee).reverse(), [st, names, canSee, lang]);
  return (
    <section className="log" aria-label={tr('Historial de la partida', 'Game history')}>
      <header className="log-head">
        <h2>{tr('Historial', 'History')}</h2>
        <button className="btn btn-small" onClick={onDownload} title={tr('Descarga el historial entero, jugada a jugada, en un archivo de texto', 'Download the full history, move by move, as a text file')}>
          {tr('Descargar', 'Download')}
        </button>
      </header>
      <ol className="timeline" tabIndex={0}>
        {rows.map((r, i) => (
          <li key={rows.length - i} className={`move move-${r.tone}`} style={r.player >= 0 ? playerStyle(r.player) : undefined} data-tip={r.text}>
            <span className="move-turn" aria-hidden="true">
              {rows[i - 1]?.turn === r.turn ? '' : r.turn + 1}
            </span>
            <span className="move-who" aria-hidden="true">
              {r.player >= 0 && <Shield player={r.player} size={15} />}
            </span>
            <span className="move-chips" aria-hidden="true">
              {r.chips.map((c, k) => (
                <ChipView key={k} chip={c} actor={r.player} />
              ))}
            </span>
            <span className="sr-only">
              {tr('Turno', 'Turn')} {r.turn + 1}. {r.text}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li className="muted">{tr('Aún no se ha jugado ninguna carta.', 'No cards have been played yet.')}</li>}
      </ol>
    </section>
  );
}

function ChipView({ chip, actor }: { chip: Chip; actor: number }) {
  switch (chip.kind) {
    case 'card': {
      // Las cartas de otro jugador llevan el borde de su color.
      const foreign = chip.owner >= 0 && chip.owner !== actor;
      return (
        <span
          className={`thumb ${chip.type === null ? 'is-hidden' : ''} ${chip.state ? `is-${chip.state}` : ''} ${foreign ? 'is-foreign' : ''}`}
          style={foreign ? playerStyle(chip.owner) : undefined}
          data-zoom={chip.type === null ? undefined : zoomCard(chip.type)}
        >
          {/* Tapada: el fondo del reverso y su punto gris. */}
          {chip.type === null || chip.state === 'hidden' ? <i className="pip pip-flex" /> : <CardFace type={chip.type} />}
        </span>
      );
    }
    case 'territory':
      return (
        <span className={`thumb thumb-terr city-${TERRITORIES[chip.territory].city}`} data-zoom={zoomTerritory(chip.territory)}>
          <TerritoryFace territory={chip.territory} />
        </span>
      );
    case 'ability':
      return <AbilitySeal ability={chip.ability} className={chip.idle ? 'is-idle' : ''} />;
    case 'arrow':
      return <span className="move-arrow">›</span>;
    case 'score':
      return (
        <span className={`move-score ${chip.winner ? 'is-winner' : ''}`} style={playerStyle(chip.player)}>
          <Shield player={chip.player} size={11} />
          {chip.points}
        </span>
      );
    case 'challenge':
      return (
        <span className="move-challenge" style={playerStyle(chip.player)}>
          {tr('Desafío', 'Challenge')}
        </span>
      );
    case 'text':
      return <span className="move-text">{chip.text}</span>;
  }
}
