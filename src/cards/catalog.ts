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
  { key: 'tagus-lookout', name: 'Tagus Lookout', orange: 1, blue: 0, flex: 0, ability: 'scout', copies: 4 },
  { key: 'mirador-lookout', name: 'Mirador Lookout', orange: 0, blue: 1, flex: 0, ability: 'scout', copies: 4 },
  { key: 'toledo-emissary', name: 'Toledo Emissary', orange: 1, blue: 0, flex: 0, ability: 'messenger', copies: 4 },
  { key: 'sacromonte-guide', name: 'Sacromonte Guide', orange: 0, blue: 1, flex: 0, ability: 'messenger', copies: 4 },
  { key: 'alcazar-sentinel', name: 'Alcázar Sentinel', orange: 1, blue: 0, flex: 0, ability: 'lock', copies: 4 },
  { key: 'alhambra-gatekeeper', name: 'Alhambra Gatekeeper', orange: 0, blue: 1, flex: 0, ability: 'lock', copies: 4 },
  { key: 'toledo-cutpurse', name: 'Toledo Cutpurse', orange: 1, blue: 0, flex: 0, ability: 'thief', copies: 4 },
  { key: 'albayzin-shadow', name: 'Albayzín Shadow', orange: 0, blue: 1, flex: 0, ability: 'thief', copies: 4 },
  { key: 'royal-interpreter', name: 'Royal Interpreter', orange: 0, blue: 0, flex: 1, ability: null, copies: 4 },
  { key: 'damascene-forge', name: 'Damascene Forge', orange: 2, blue: 0, flex: 0, ability: null, copies: 4 },
  { key: 'silk-guild', name: 'Albaicín Silk Guild', orange: 0, blue: 2, flex: 0, ability: null, copies: 4 },
  { key: 'cartographer', name: 'Cartographer', orange: 1, blue: 1, flex: 0, ability: null, copies: 4 },
  { key: 'road-alliance', name: 'Road Alliance', orange: 0, blue: 0, flex: 2, ability: null, copies: 4 },
  { key: 'courts-of-the-tagus', name: 'Courts of the Tagus', orange: 2, blue: 1, flex: 0, ability: null, copies: 3 },
  { key: 'capitulations', name: 'Capitulations', orange: 1, blue: 2, flex: 0, ability: null, copies: 3 },
  { key: 'toledo-steelmaster', name: 'Toledo Steelmaster', orange: 3, blue: 0, flex: 0, ability: null, copies: 2 },
  { key: 'warden-of-the-alhambra', name: 'Warden of the Alhambra', orange: 0, blue: 3, flex: 0, ability: null, copies: 2 },
  // Cartas experimentales (FEEDBACK del reglamento). No están en el mazo salvo que una variante las añada.
  { key: 'toledo-trickster', name: 'Toledo Trickster', orange: 1, blue: 0, flex: 0, ability: 'flip', copies: 0, experimental: true },
  { key: 'albayzin-trickster', name: 'Albayzín Trickster', orange: 0, blue: 1, flex: 0, ability: 'flip', copies: 0, experimental: true },
  { key: 'toledo-bailiff', name: 'Toledo Bailiff', orange: 1, blue: 0, flex: 0, ability: 'exile', copies: 0, experimental: true },
  { key: 'alhambra-bailiff', name: 'Alhambra Bailiff', orange: 0, blue: 1, flex: 0, ability: 'exile', copies: 0, experimental: true },
  { key: 'toledo-herald', name: 'Toledo Herald', orange: 1, blue: 0, flex: 0, ability: 'herald', copies: 0, experimental: true },
  { key: 'nasrid-herald', name: 'Nasrid Herald', orange: 0, blue: 1, flex: 0, ability: 'herald', copies: 0, experimental: true },
];

export const TERRITORIES: readonly Territory[] = [
  { key: 't-toledo-cathedral', name: 'Toledo Cathedral', city: 'toledo', blurb: 'Obra maestra del gótico y una de las mayores catedrales del mundo.' },
  { key: 't-puente-san-martin', name: 'Puente de San Martín', city: 'toledo', blurb: 'Puente medieval sobre el Tajo, con cinco arcos y torres fortificadas.' },
  { key: 't-la-juderia', name: 'La Judería', city: 'toledo', blurb: 'El barrio judío histórico: un laberinto de callejas y sinagogas ocultas.' },
  { key: 't-toledo-alcazar', name: 'Toledo Alcázar', city: 'toledo', blurb: 'Fortaleza de piedra en la colina más alta, símbolo de resistencia.' },
  { key: 't-vega-del-tajo', name: 'Vega del Tajo', city: 'toledo', blurb: 'Ribera fértil del Tajo, con sendas y vistas a la ciudad.' },
  { key: 't-sacromonte', name: 'Sacromonte', city: 'granada', blurb: 'Barrio de cuevas, cuna del flamenco y de vistas inolvidables.' },
  { key: 't-catedral-granada', name: 'Catedral de Granada', city: 'granada', blurb: 'Joya del Renacimiento y el Barroco español.' },
  { key: 't-cahorros-monachil', name: 'Cahorros de Monachil', city: 'granada', blurb: 'Desfiladero de puentes colgantes junto al río Monachil.' },
  { key: 't-alhambra', name: 'The Alhambra', city: 'granada', blurb: 'Ciudad palatina sobre Granada, cumbre de la arquitectura nazarí.' },
  { key: 't-albaycin', name: 'El Albaycín', city: 'granada', blurb: 'Barrio morisco de calles sinuosas y casas encaladas frente a la Alhambra.' },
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
