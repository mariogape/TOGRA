/**
 * Catálogo de las 72 cartas originales de TOGRA (10 territorios + 62 de influencia).
 * Valores, habilidades y cantidades extraídos del PDF de cartas.
 * Este módulo solo contiene datos: no conoce el motor ni la interfaz.
 */

export type City = 'toledo' | 'granada';
export type Ability = 'scout' | 'messenger' | 'lock' | 'thief' | 'flip' | 'exile' | 'herald';

export interface CardType {
  /** Clave estable; coincide con el nombre del archivo de imagen. */
  readonly key: string;
  readonly name: string;
  /** Puntos de Toledo. */
  readonly orange: number;
  /** Puntos de Granada. */
  readonly blue: number;
  /** Puntos flexibles (comodín). */
  readonly flex: number;
  readonly ability: Ability | null;
  /** Copias en el mazo original (0 en las cartas experimentales). */
  readonly copies: number;
  /** Carta experimental propuesta en el FEEDBACK: no tiene ilustración original. */
  readonly experimental?: boolean;
}

export interface Territory {
  readonly key: string;
  readonly name: string;
  readonly city: City;
  readonly blurb: string;
}

export const CARD_TYPES: readonly CardType[] = [
  { key: 'tagus-lookout', name: 'Vigía del Tajo', orange: 1, blue: 0, flex: 0, ability: 'scout', copies: 4 },
  { key: 'mirador-lookout', name: 'Vigía de la Vela', orange: 0, blue: 1, flex: 0, ability: 'scout', copies: 4 },
  { key: 'toledo-emissary', name: 'Emisario de Toledo', orange: 1, blue: 0, flex: 0, ability: 'messenger', copies: 4 },
  { key: 'sacromonte-guide', name: 'Correo Nazarí', orange: 0, blue: 1, flex: 0, ability: 'messenger', copies: 4 },
  { key: 'alcazar-sentinel', name: 'Centinela del Alcázar', orange: 1, blue: 0, flex: 0, ability: 'lock', copies: 4 },
  { key: 'alhambra-gatekeeper', name: 'Portero de la Alhambra', orange: 0, blue: 1, flex: 0, ability: 'lock', copies: 4 },
  { key: 'toledo-cutpurse', name: 'Cortabolsas de Toledo', orange: 1, blue: 0, flex: 0, ability: 'thief', copies: 4 },
  { key: 'albayzin-shadow', name: 'Sombra del Albaicín', orange: 0, blue: 1, flex: 0, ability: 'thief', copies: 4 },
  { key: 'royal-interpreter', name: 'Trujamán del Rey', orange: 0, blue: 0, flex: 1, ability: null, copies: 4 },
  { key: 'damascene-forge', name: 'Taller Mudéjar', orange: 2, blue: 0, flex: 0, ability: null, copies: 4 },
  { key: 'silk-guild', name: 'Sederos de la Alcaicería', orange: 0, blue: 2, flex: 0, ability: null, copies: 4 },
  { key: 'cartographer', name: 'Cartógrafo', orange: 1, blue: 1, flex: 0, ability: null, copies: 4 },
  { key: 'road-alliance', name: 'Mercaderes de la Frontera', orange: 0, blue: 0, flex: 2, ability: null, copies: 4 },
  { key: 'courts-of-the-tagus', name: 'Cortes de Toledo', orange: 2, blue: 1, flex: 0, ability: null, copies: 3 },
  { key: 'capitulations', name: 'Tributo de Parias', orange: 1, blue: 2, flex: 0, ability: null, copies: 3 },
  { key: 'toledo-steelmaster', name: 'Espadero de Toledo', orange: 3, blue: 0, flex: 0, ability: null, copies: 2 },
  { key: 'warden-of-the-alhambra', name: 'Alcaide de la Alhambra', orange: 0, blue: 3, flex: 0, ability: null, copies: 2 },
  // Cartas añadidas después (FEEDBACK del reglamento). No están en el mazo salvo que una variante las añada.
  // El Volteador y el Alguacil ya tienen carta impresa; el Heraldo sigue siendo experimental.
  { key: 'toledo-trickster', name: 'Juglar de Toledo', orange: 1, blue: 0, flex: 0, ability: 'flip', copies: 0 },
  { key: 'albayzin-trickster', name: 'Embaucador de Bibarrambla', orange: 0, blue: 1, flex: 0, ability: 'flip', copies: 0 },
  { key: 'toledo-bailiff', name: 'Alguacil de Toledo', orange: 1, blue: 0, flex: 0, ability: 'exile', copies: 0 },
  { key: 'alhambra-bailiff', name: 'Zalmedina de Granada', orange: 0, blue: 1, flex: 0, ability: 'exile', copies: 0 },
  { key: 'toledo-herald', name: 'Toledo Herald', orange: 1, blue: 0, flex: 0, ability: 'herald', copies: 0, experimental: true },
  { key: 'nasrid-herald', name: 'Nasrid Herald', orange: 0, blue: 1, flex: 0, ability: 'herald', copies: 0, experimental: true },
];

export const TERRITORIES: readonly Territory[] = [
  { key: 't-toledo-cathedral', name: 'Catedral de Toledo', city: 'toledo', blurb: 'Catedral gótica en obras desde 1226, sobre la antigua mezquita mayor.' },
  { key: 't-puente-san-martin', name: 'Puente de San Martín', city: 'toledo', blurb: 'Puente fortificado sobre el Tajo que guarda la entrada de poniente.' },
  { key: 't-la-juderia', name: 'La Judería', city: 'toledo', blurb: 'Barrio judío de Toledo; la sinagoga de Samuel ha-Leví se acabó en 1357.' },
  { key: 't-toledo-alcazar', name: 'Alcázar de Toledo', city: 'toledo', blurb: 'Fortaleza real en lo más alto de la ciudad.' },
  { key: 't-vega-del-tajo', name: 'Vega del Tajo', city: 'toledo', blurb: 'Ribera fértil regada por grandes norias sobre el Tajo.' },
  { key: 't-sacromonte', name: 'Cerro de Valparaíso', city: 'granada', blurb: 'Cerro de huertas y olivos frente a la Alhambra, sobre el valle del Darro.' },
  { key: 't-catedral-granada', name: 'Mezquita Mayor', city: 'granada', blurb: 'Gran mezquita de Granada, corazón de la ciudad nazarí.' },
  { key: 't-cahorros-monachil', name: 'Cahorros de Monachil', city: 'granada', blurb: 'Desfiladero del río Monachil en la falda de Sierra Nevada.' },
  { key: 't-alhambra', name: 'La Alhambra', city: 'granada', blurb: 'Ciudad palatina nazarí; Muhammad V levanta el Palacio de los Leones.' },
  { key: 't-albaycin', name: 'El Albaicín', city: 'granada', blurb: 'Barrio musulmán de mezquitas, aljibes y callejas empinadas.' },
];

export const CARD_BACK = 'back';

/** Valor total de una carta (suma de sus puntos). */
export function cardValue(t: CardType): number {
  return t.orange + t.blue + t.flex;
}

export const ABILITY_LABEL: Record<Ability, string> = {
  scout: 'Ojeador',
  messenger: 'Mensajero',
  lock: 'Candado',
  thief: 'Ladrón',
  flip: 'Volteador',
  exile: 'Alguacil',
  herald: 'Heraldo',
};

export const ABILITY_ICON: Record<Ability, string> = {
  scout: '👁️',
  messenger: '💬',
  lock: '🔒',
  thief: '🕵️',
  flip: '🔄',
  exile: '🚪',
  herald: '⚡',
};

export const CITY_LABEL: Record<City, string> = { toledo: 'Toledo', granada: 'Granada' };

export function cardImage(key: string): string {
  return `${import.meta.env?.BASE_URL ?? '/'}cards/${key}.webp`;
}

/** Índice de tipo de carta por clave. */
export const TYPE_INDEX: Readonly<Record<string, number>> = Object.fromEntries(
  CARD_TYPES.map((t, i) => [t.key, i]),
);
