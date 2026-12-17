/**
 * Piezas visuales compartidas: carta, puntos, escudo de jugador.
 */
import type { CSSProperties, ReactNode } from 'react';
import { ABILITY_ICON, ABILITY_LABEL, CARD_BACK, CARD_TYPES, TERRITORIES, cardImage } from '../cards/catalog.ts';
import { PLAYER_COLORS } from './settings.ts';

export function CardFace({ type, className = '' }: { type: number; className?: string }) {
  const t = CARD_TYPES[type];
  if (t.experimental) {
    // Carta propuesta en el feedback: aún no tiene ilustración, se dibuja con el esquema de las originales.
    const city = t.orange >= t.blue ? 'toledo' : 'granada';
    return (
      <span className={`card-img proto proto-${city} ${className}`} role="img" aria-label={t.name}>
        <span className="proto-art">{t.ability ? ABILITY_ICON[t.ability] : ''}</span>
        <span className="proto-name">{t.name}</span>
        <span className="proto-points">
          <Pips type={type} />
        </span>
        <span className="proto-text">{t.ability ? ABILITY_LABEL[t.ability] : ''} · carta de prueba</span>
      </span>
    );
  }
  return <img className={`card-img ${className}`} src={cardImage(t.key)} alt={t.name} draggable={false} />;
}

export function CardBack({ className = '' }: { className?: string }) {
  return <img className={`card-img ${className}`} src={cardImage(CARD_BACK)} alt="Carta boca abajo" draggable={false} />;
}

export function TerritoryFace({ territory, className = '' }: { territory: number; className?: string }) {
  const t = TERRITORIES[territory];
  return <img className={`card-img ${className}`} src={cardImage(t.key)} alt={t.name} draggable={false} />;
}

/** Puntos de una carta como en el original: círculos naranjas, azules y grises. */
export function Pips({ type }: { type: number }) {
  const t = CARD_TYPES[type];
  const dots: ReactNode[] = [];
  for (let i = 0; i < t.orange; i++) dots.push(<i key={`o${i}`} className="pip pip-toledo" />);
  for (let i = 0; i < t.blue; i++) dots.push(<i key={`b${i}`} className="pip pip-granada" />);
  for (let i = 0; i < t.flex; i++) dots.push(<i key={`f${i}`} className="pip pip-flex" />);
  const label = [
    t.orange ? `${t.orange} de Toledo` : '',
    t.blue ? `${t.blue} de Granada` : '',
    t.flex ? `${t.flex} flexible${t.flex > 1 ? 's' : ''}` : '',
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <span className="pips" role="img" aria-label={label}>
      {dots}
    </span>
  );
}

export function AbilityIcon({ type }: { type: number }) {
  const a = CARD_TYPES[type].ability;
  if (!a) return null;
  return (
    <span className="ability-icon" role="img" aria-label={ABILITY_LABEL[a]} title={ABILITY_LABEL[a]}>
      {ABILITY_ICON[a]}
    </span>
  );
}

/** Escudo del color del jugador. */
export function Shield({ player, size = 18 }: { player: number; size?: number }) {
  const c = PLAYER_COLORS[player % PLAYER_COLORS.length];
  return (
    <svg className="shield" width={size} height={size * 1.15} viewBox="0 0 20 23" aria-hidden="true">
      <path d="M1 1h18v10.5c0 5.2-3.9 8.6-9 10.5-5.1-1.9-9-5.3-9-10.5z" fill={c.fill} stroke="#f1e3c4" strokeWidth="1.4" />
    </svg>
  );
}

export function playerStyle(player: number): CSSProperties {
  const c = PLAYER_COLORS[player % PLAYER_COLORS.length];
  return { '--pc': c.fill, '--pc-ink': c.ink } as CSSProperties;
}

export function Modal({
  title,
  children,
  onClose,
  wide = false,
  actions,
}: {
  title: string;
  children: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  actions?: ReactNode;
}) {
  return (
    <div
      className="modal-veil"
      onMouseDown={(e) => {
        if (onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          <h2>{title}</h2>
          {onClose && (
            <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
              ✕
            </button>
          )}
        </header>
        <div className="modal-body">{children}</div>
        {actions && <footer className="modal-actions">{actions}</footer>}
      </div>
    </div>
  );
}
