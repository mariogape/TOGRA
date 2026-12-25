/**
 * Piezas visuales compartidas: carta, puntos, escudo de jugador.
 */
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { CARD_BACK, CARD_TYPES, TERRITORIES } from '../cards/catalog.ts';
import { AbilitySeal } from './abilityIcons.tsx';
import { LANGS, setLang, tr, useLang } from './i18n.ts';
import { abilityName, cardSrc, territoryName, typeName } from './labels.ts';
import { PLAYER_COLORS } from './settings.ts';

/** Botones ES / EN: cambian el idioma de toda la aplicación, cartas incluidas. */
export function LangToggle() {
  const lang = useLang();
  return (
    <span className="segmented lang-toggle" role="radiogroup" aria-label={tr('Idioma', 'Language')}>
      {LANGS.map((l) => (
        <button key={l.key} type="button" role="radio" aria-checked={lang === l.key} aria-label={l.label} title={l.label} lang={l.key} className={lang === l.key ? 'is-on' : ''} onClick={() => setLang(l.key)}>
          {l.short}
        </button>
      ))}
    </span>
  );
}

export function CardFace({ type, className = '' }: { type: number; className?: string }) {
  const t = CARD_TYPES[type];
  if (t.experimental) {
    // Carta propuesta en el feedback: aún no tiene ilustración, se dibuja con el esquema de las originales.
    const city = t.orange >= t.blue ? 'toledo' : 'granada';
    return (
      <span className={`card-img proto proto-${city} ${className}`} role="img" aria-label={typeName(type)}>
        <span className="proto-art">{t.ability && <AbilitySeal ability={t.ability} />}</span>
        <span className="proto-name">{typeName(type)}</span>
        <span className="proto-points">
          <Pips type={type} />
        </span>
        <span className="proto-text">{t.ability ? abilityName(t.ability) : ''} · {tr('carta de prueba', 'test card')}</span>
      </span>
    );
  }
  return <img className={`card-img ${className}`} src={cardSrc(t.key)} alt={typeName(type)} draggable={false} />;
}

export function CardBack({ className = '' }: { className?: string }) {
  return <img className={`card-img ${className}`} src={cardSrc(CARD_BACK)} alt={tr('Carta boca abajo', 'Face-down card')} draggable={false} />;
}

export function TerritoryFace({ territory, className = '' }: { territory: number; className?: string }) {
  return <img className={`card-img ${className}`} src={cardSrc(TERRITORIES[territory].key)} alt={territoryName(territory)} draggable={false} />;
}

/** Puntos de una carta como en el original: círculos naranjas, azules y grises. */
export function Pips({ type }: { type: number }) {
  const t = CARD_TYPES[type];
  const dots: ReactNode[] = [];
  for (let i = 0; i < t.orange; i++) dots.push(<i key={`o${i}`} className="pip pip-toledo" />);
  for (let i = 0; i < t.blue; i++) dots.push(<i key={`b${i}`} className="pip pip-granada" />);
  for (let i = 0; i < t.flex; i++) dots.push(<i key={`f${i}`} className="pip pip-flex" />);
  const label = [
    t.orange ? tr(`${t.orange} de Toledo`, `${t.orange} Toledo`) : '',
    t.blue ? tr(`${t.blue} de Granada`, `${t.blue} Granada`) : '',
    t.flex ? tr(`${t.flex} flexible${t.flex > 1 ? 's' : ''}`, `${t.flex} wild`) : '',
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
  return a ? <AbilitySeal ability={a} /> : null;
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
  head,
  children,
  onClose,
  wide = false,
  className = '',
  actions,
}: {
  title: string;
  /** Lo que se ve en la cabecera en lugar del título. */
  head?: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  className?: string;
  actions?: ReactNode;
}) {
  // Las ventanas que se pueden cerrar, se cierran también con Escape.
  useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="modal-veil"
      onMouseDown={(e) => {
        if (onClose && e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal ${wide ? 'modal-wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="modal-head">
          {head ?? <h2>{title}</h2>}
          {onClose && (
            <button className="icon-btn" onClick={onClose} aria-label={tr('Cerrar', 'Close')}>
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
