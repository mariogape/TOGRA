/**
 * Ampliación de cartas y territorios: cualquier elemento con `data-zoom` se enseña en grande, y con `data-tip` se
 * acompaña de un texto. Un solo escuchador en la mesa vale para todo.
 *
 * Con ratón sale al lado al pasar el cursor. En una pantalla táctil sale en el centro: al tocar una carta con la
 * que no se puede hacer nada en ese momento, o al mantener pulsada cualquiera; con otro toque se quita.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { CARD_TYPES } from '../cards/catalog.ts';
import type { RuleConfig } from '../rules/config.ts';
import { abilityName, territoryBlurb, typeName } from './labels.ts';
import { CardFace, TerritoryFace } from './parts.tsx';
import { abilityRule } from './text.ts';

export const zoomCard = (type: number): string => `card:${type}`;
export const zoomTerritory = (territory: number): string => `terr:${territory}`;

/** Pantalla táctil, sin cursor que pasar por encima de las cosas. */
export const isTouch = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: none)').matches;

const HOLD = 380;

interface ZoomState {
  image: string | null;
  tip: string | null;
  /** Elemento junto al que se coloca. */
  anchor: Element;
  touch: boolean;
}

function zoomAt(target: EventTarget, touch: boolean): ZoomState | null {
  const at = target instanceof Element ? target : null;
  const img = at?.closest('[data-zoom]') ?? null;
  const tip = at?.closest('[data-tip]') ?? null;
  const anchor = tip ?? img;
  return anchor && { image: img?.getAttribute('data-zoom') ?? null, tip: tip?.getAttribute('data-tip') ?? null, anchor, touch };
}

export function useZoom() {
  const [zoom, setZoom] = useState<ZoomState | null>(null);
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  /** Se acaba de ampliar manteniendo pulsado: al levantar el dedo no hay que jugar la carta. */
  const held = useRef(false);

  const letGo = useCallback(() => {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  }, []);
  useEffect(() => letGo, [letGo]);

  // Con mousemove y no con mouseover: si es la mesa la que cambia bajo el cursor quieto (se cierra una ventana, la IA
  // juega), no salta ninguna carta.
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (isTouch()) return;
    const next = zoomAt(e.target, false);
    setZoom((prev) => (prev && next && prev.anchor === next.anchor && prev.image === next.image ? prev : next));
  }, []);
  const onMouseLeave = useCallback(() => {
    if (!isTouch()) setZoom(null);
  }, []);
  const onPointerDown = useCallback(
    (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      letGo();
      held.current = false;
      const next = zoomAt(e.target, true);
      if (!next) return;
      const timer = setTimeout(() => {
        held.current = true;
        setZoom(next);
      }, HOLD);
      hold.current = { timer, x: e.clientX, y: e.clientY };
    },
    [letGo],
  );
  const onPointerMove = useCallback(
    (e: PointerEvent) => {
      if (hold.current && Math.hypot(e.clientX - hold.current.x, e.clientY - hold.current.y) > 10) letGo();
    },
    [letGo],
  );
  const onClickCapture = useCallback((e: MouseEvent) => {
    if (held.current) {
      held.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const at = e.target instanceof Element ? e.target : null;
    const useful = at?.closest('button:not(:disabled), a, select, input');
    const next = isTouch() && !useful ? zoomAt(e.target, true) : null;
    setZoom((prev) => (prev?.touch && isTouch() ? null : next));
  }, []);
  // Al mantener pulsado, el móvil sacaría su menú de «guardar imagen».
  const onContextMenu = useCallback((e: MouseEvent) => {
    if (isTouch() && zoomAt(e.target, true)) e.preventDefault();
  }, []);

  return {
    zoom,
    clear: useCallback(() => setZoom(null), []),
    handlers: { onMouseMove, onMouseLeave, onPointerDown, onPointerMove, onPointerUp: letGo, onPointerCancel: letGo, onClickCapture, onContextMenu },
  };
}

/** Lo que hace una carta, en una frase. */
export function cardRule(type: number, config: RuleConfig): string | null {
  const { ability } = CARD_TYPES[type];
  return ability && `${abilityName(ability)}. ${abilityRule(ability, config)}`;
}

export function ZoomLayer({ zoom, config }: { zoom: ZoomState | null; config: RuleConfig }) {
  const ref = useRef<HTMLElement>(null);
  // Al lado del elemento, sin salirse de la ventana: a la derecha si cabe y, si no, a la izquierda.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !zoom || zoom.touch) return;
    const a = zoom.anchor.getBoundingClientRect();
    const gap = 12;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const right = a.right + gap + w <= window.innerWidth - 8;
    const left = right ? a.right + gap : Math.max(8, a.left - gap - w);
    const top = Math.min(Math.max(8, a.top + a.height / 2 - h / 2), Math.max(8, window.innerHeight - h - 8));
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }, [zoom]);

  if (!zoom || (!zoom.image && !zoom.tip)) return null;
  const [kind, id] = zoom.image?.split(':') ?? [];
  // En el móvil no hay panel de detalle a la vista: la regla va bajo la carta.
  const about = !zoom.touch ? null : kind === 'card' ? (cardRule(Number(id), config) ?? typeName(Number(id))) : kind === 'terr' ? territoryBlurb(Number(id)) : null;
  const text = [zoom.tip, about].filter(Boolean).join('\n\n');
  return (
    <figure ref={ref} className={`zoom ${kind === 'terr' ? 'zoom-terr' : ''} ${zoom.touch ? 'zoom-touch' : ''}`} aria-hidden="true">
      {kind === 'card' && <CardFace type={Number(id)} />}
      {kind === 'terr' && <TerritoryFace territory={Number(id)} />}
      {text && <figcaption>{text}</figcaption>}
    </figure>
  );
}
