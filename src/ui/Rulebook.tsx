/**
 * El reglamento maquetado de la versión de producción, página a página, dentro de la aplicación. Las páginas
 * (public/reglas/) y los datos de rulebook.json los genera imprenta/reglamento/reglamento.py.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import pdfEn from '../../imprenta/reglamento/pdf/TOGRA-rulebook-screen.pdf?url';
import pdfEs from '../../imprenta/reglamento/pdf/TOGRA-reglamento-pantalla.pdf?url';
import { tr, useLang, type Lang } from './i18n.ts';
import data from './rulebook.json';

interface PageLink {
  /** Página en la que está el enlace y a la que lleva. */
  page: number;
  to: number;
  /** Caja, en fracciones de la página. */
  box: number[];
}

interface Book {
  pages: number;
  index: { title: string; page: number }[];
  links: PageLink[];
}

const BOOKS = data as Record<Lang, Book>;
const PDF: Record<Lang, { url: string; name: string }> = {
  es: { url: pdfEs, name: 'TOGRA-reglamento.pdf' },
  en: { url: pdfEn, name: 'TOGRA-rulebook.pdf' },
};

function pageSrc(lang: Lang, page: number): string {
  return `${import.meta.env?.BASE_URL ?? '/'}reglas/${lang}/${String(page).padStart(2, '0')}.webp`;
}

/** Páginas que se ven a la vez: la portada y la contraportada, solas; las demás, de dos en dos, como en el libro. */
export function spread(page: number, pages: number, double: boolean): number[] {
  if (!double || page <= 1) return [Math.max(1, page)];
  const left = page - (page % 2);
  return [left, left + 1].filter((p) => p <= pages);
}

function useWide(query: string): boolean {
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const onChange = (): void => setWide(m.matches);
    onChange();
    m.addEventListener('change', onChange);
    return () => m.removeEventListener('change', onChange);
  }, [query]);
  return wide;
}

export function Rulebook() {
  const lang = useLang();
  const book = BOOKS[lang];
  const [page, setPage] = useState(1);
  const [large, setLarge] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const double = useWide('(min-width: 860px) and (min-aspect-ratio: 1/1)');
  const shown = spread(page, book.pages, double);
  const last = shown[shown.length - 1];

  const go = useCallback((p: number) => setPage(Math.min(book.pages, Math.max(1, p))), [book.pages]);
  const prev = useCallback(() => go(shown[0] - 1), [go, shown[0]]);
  const next = useCallback(() => go(last + 1), [go, last]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLSelectElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') next();
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  // En grande, cada página se empieza a leer por arriba.
  useEffect(() => {
    root.current?.closest('.modal-body')?.scrollTo({ top: 0 });
  }, [page, large]);

  // Las páginas de al lado se cargan antes de llegar a ellas.
  useEffect(() => {
    for (const p of [last + 1, last + 2, shown[0] - 1, shown[0] - 2]) {
      if (p >= 1 && p <= book.pages) new Image().src = pageSrc(lang, p);
    }
  }, [lang, last, shown[0], book.pages]);

  const section = [...book.index].reverse().find((s) => s.page <= last);
  return (
    <div className={`book ${large ? 'is-large' : ''}`} ref={root}>
      <div className="book-bar">
        <label className="book-index">
          <span className="sr-only">{tr('Ir a', 'Go to')}</span>
          <select value={section?.page ?? shown[0]} onChange={(e) => go(Number(e.target.value))}>
            <option value={1}>{tr('Portada', 'Cover')}</option>
            <option value={2}>{tr('Índice', 'Contents')} · 2</option>
            {book.index.map((s) => (
              <option key={s.page} value={s.page}>
                {s.title} · {s.page}
              </option>
            ))}
          </select>
        </label>
        <span className="book-count" aria-live="polite">
          {shown.join('–')} / {book.pages}
        </span>
        <button className="btn btn-small" onClick={() => setLarge(!large)} aria-pressed={large}>
          {large ? tr('Reducir', 'Smaller') : tr('Ampliar', 'Larger')}
        </button>
        <a className="btn btn-small" href={PDF[lang].url} target="_blank" rel="noreferrer">
          {tr('Abrir en PDF', 'Open as PDF')}
        </a>
        <a className="btn btn-small" href={PDF[lang].url} download={PDF[lang].name}>
          {tr('Descargar', 'Download')}
        </a>
      </div>
      <div className="book-stage">
        <button className="book-turn" onClick={prev} disabled={shown[0] <= 1} aria-label={tr('Página anterior', 'Previous page')}>
          ‹
        </button>
        <div className={`book-pages ${shown.length > 1 ? 'is-double' : ''}`}>
          {shown.map((p) => (
            <div key={`${lang}-${p}`} className="book-page">
              <img src={pageSrc(lang, p)} alt={tr(`Página ${p} del reglamento`, `Rulebook page ${p}`)} draggable={false} onClick={() => setLarge(!large)} />
              {book.links
                .filter((l) => l.page === p)
                .map((l, i) => (
                  <button
                    key={i}
                    className="book-link"
                    style={{ left: `${l.box[0] * 100}%`, top: `${l.box[1] * 100}%`, width: `${l.box[2] * 100}%`, height: `${l.box[3] * 100}%` }}
                    onClick={() => go(l.to)}
                    aria-label={tr(`Ir a la página ${l.to}`, `Go to page ${l.to}`)}
                  />
                ))}
            </div>
          ))}
        </div>
        <button className="book-turn" onClick={next} disabled={last >= book.pages} aria-label={tr('Página siguiente', 'Next page')}>
          ›
        </button>
      </div>
    </div>
  );
}
