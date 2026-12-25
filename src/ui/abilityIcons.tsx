/**
 * Iconos de las habilidades: los mismos que llevan las cartas impresas en el sello oscuro
 * (ICONO, en imprenta/plantillas/render.py).
 */
import type { ReactNode } from 'react';
import type { Ability } from '../cards/catalog.ts';
import { abilityName } from './labels.ts';

const PATHS: Record<Ability, ReactNode> = {
  scout: (
    <>
      <path d="M2 12s3.8-6.6 10-6.6S22 12 22 12s-3.8 6.6-10 6.6S2 12 2 12z" />
      <circle cx="12" cy="12" r="3.3" fill="currentColor" />
    </>
  ),
  messenger: (
    <>
      <path d="M3 6.5h18v11.5H3z" />
      <path d="M3 6.5l9 6.5 9-6.5" />
      <circle cx="12" cy="15.6" r="2.1" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10.5" rx="1.8" />
      <path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9" />
      <circle cx="12" cy="15" r="1.4" fill="currentColor" />
      <path d="M12 15.5v2.6" />
    </>
  ),
  thief: (
    <>
      <path d="M8 9.5c-3 3-3.4 8.4-.6 11h9.2c2.8-2.6 2.4-8-.6-11z" />
      <path d="M8.5 9.5L7 5.6h10l-1.5 3.9" />
      <path d="M3 22L21 2" strokeDasharray="2.2 1.6" />
    </>
  ),
  flip: (
    <>
      <rect x="3.5" y="4" width="9" height="13" rx="1.2" />
      <rect x="11.5" y="9" width="9" height="12.5" rx="1.2" fill="currentColor" fillOpacity=".35" />
      <path d="M15 3.2c3 .4 5 2.6 5 5.2" />
      <path d="M18 7.2l2 1.6 1.4-2.2" />
    </>
  ),
  exile: (
    <>
      <path d="M4 3h9v18H4z" />
      <circle cx="10.6" cy="12.4" r=".9" fill="currentColor" />
      <path d="M11 12h10.5" />
      <path d="M17.5 8l4 4-4 4" />
    </>
  ),
  // El Heraldo es una carta de prueba, sin ilustración ni sello en la baraja impresa: una corneta.
  herald: (
    <>
      <path d="M3 10v4l3 .6V9.4z" />
      <path d="M6 9.4L20 5v14L6 14.6" />
      <path d="M8 15l1.4 5h2.8l-1.2-4" />
    </>
  ),
};

/** Sello oscuro con el icono de la habilidad. */
export function AbilitySeal({ ability, className = '' }: { ability: Ability; className?: string }) {
  const name = abilityName(ability);
  return (
    <span className={`ability-icon ${className}`} role="img" aria-label={name} title={name}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {PATHS[ability]}
      </svg>
    </span>
  );
}
