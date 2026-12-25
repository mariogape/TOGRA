/**
 * Ampliación al pasar el cursor: cualquier elemento con `data-zoom` (una carta o un territorio) se enseña en
 * grande a su lado, y con `data-tip` se acompaña de un texto. Un solo escuchador en la mesa vale para todo.
 */
import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { CardFace, TerritoryFace } from './parts.tsx';

export const zoomCard = (type: number): string => `card:${type}`;
export const zoomTerritory = (territory: number): string => `terr:${territory}`;

interface ZoomState {
  image: string | null;
  tip: string | null;
  /** Elemento junto al que se coloca. */
  anchor: Element;
}

export function useZoom() {
  const [zoom, setZoom] = useState<ZoomState | null>(null);
  // Con mousemove y no con mouseover: si es la mesa la que cambia bajo el cursor quieto (se cierra una ventana, la IA
  // juega), no salta ninguna carta.
  const onMouseMove = useCallback((e: MouseEvent) => {
    const at = e.target instanceof Element ? e.target : null;
    const img = at?.closest('[data-zoom]') ?? null;
    const tip = at?.closest('[data-tip]') ?? null;
    const anchor = tip ?? img;
    setZoom((prev) => {
      if (!anchor) return null;
      const image = img?.getAttribute('data-zoom') ?? null;
      const same = prev && prev.anchor === anchor && prev.image === image;
      return same ? prev : { image, tip: tip?.getAttribute('data-tip') ?? null, anchor };
    });
  }, []);
  const clear = useCallback(() => setZoom(null), []);
  return { zoom, clear, handlers: { onMouseMove, onMouseLeave: clear, onClickCapture: clear } };
}

export function ZoomLayer({ zoom }: { zoom: ZoomState | null }) {
  const ref = useRef<HTMLElement>(null);
  // Al lado del elemento, sin salirse de la ventana: a la derecha si cabe y, si no, a la izquierda.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !zoom) return;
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
  return (
    <figure ref={ref} className={`zoom ${kind === 'terr' ? 'zoom-terr' : ''}`} aria-hidden="true">
      {kind === 'card' && <CardFace type={Number(id)} />}
      {kind === 'terr' && <TerritoryFace territory={Number(id)} />}
      {zoom.tip && <figcaption>{zoom.tip}</figcaption>}
    </figure>
  );
}
