/**
 * Nombres y etiquetas de los datos del juego (cartas, territorios, habilidades, bonos, niveles y variantes)
 * en el idioma de la interfaz. Los datos viven en español en su módulo; aquí se elige la versión.
 */
import { DIFFICULTY } from '../ai/index.ts';
import { ABILITY_LABEL_EN, CARD_NAME_EN, TERRITORY_EN } from '../cards/catalog.en.ts';
import { ABILITY_LABEL, CARD_BACK, CARD_TYPES, TERRITORIES, cardImage, type Ability } from '../cards/catalog.ts';
import { BONUS_LABEL, type BonusKind } from '../engine/index.ts';
import type { Variant } from '../rules/config.ts';
import { RULES_LABEL_EN, VARIANT_EN } from '../rules/variants.en.ts';
import { getLang, tr } from './i18n.ts';

export function typeName(type: number): string {
  const t = CARD_TYPES[type];
  return tr(t.name, CARD_NAME_EN[t.key] ?? t.name);
}

export function territoryName(t: number): string {
  const terr = TERRITORIES[t];
  return tr(terr.name, TERRITORY_EN[terr.key]?.name ?? terr.name);
}

export function territoryBlurb(t: number): string {
  const terr = TERRITORIES[t];
  return tr(terr.blurb, TERRITORY_EN[terr.key]?.blurb ?? terr.blurb);
}

export function abilityName(a: Ability): string {
  return tr(ABILITY_LABEL[a], ABILITY_LABEL_EN[a]);
}

const BONUS_EN: Record<BonusKind, string> = {
  balance: 'Balance',
  allLocal: 'All local',
  monoOther: 'All the other color',
  localMajority: 'Local majority',
};

export function bonusName(k: BonusKind): string {
  return tr(BONUS_LABEL[k], BONUS_EN[k]);
}

const DIFFICULTY_EN: Record<string, { label: string; description: string }> = {
  facil: { label: 'Easy', description: 'Heuristic: plays sensibly but does not look ahead.' },
  normal: { label: 'Normal', description: 'ISMCTS with 600 simulations per move.' },
  dificil: { label: 'Hard', description: 'ISMCTS with 5000 simulations per move.' },
  experto: { label: 'Expert', description: 'ISMCTS with 3 seconds of thinking per move.' },
};

export function difficultyText(level: string): { label: string; description: string } {
  const es = DIFFICULTY[level] ?? { label: '', description: '' };
  const en = DIFFICULTY_EN[level] ?? es;
  return { label: tr(es.label, en.label), description: tr(es.description, en.description) };
}

export function variantText(v: Pick<Variant, 'key' | 'label' | 'description'>): { label: string; description: string } {
  return getLang() === 'en' ? (VARIANT_EN[v.key] ?? v) : v;
}

/** Grupos de variantes, opciones de la versión de producción y juegos completos. */
export function rulesLabel(es: string): string {
  return tr(es, RULES_LABEL_EN[es] ?? es);
}

/** Imagen de una carta. Las que llevan texto tienen edición en inglés; el reverso es el mismo. */
export function cardSrc(key: string): string {
  return cardImage(getLang() === 'en' && key !== CARD_BACK && key !== 'box-front' ? `en/${key}` : key);
}

const DEFAULT_NAME = { es: 'Jugador', en: 'Player' };

/** El nombre que trae de fábrica el primer jugador cambia con el idioma; los que escriba el usuario, no. */
export function seatName(name: string): string {
  const clean = name.trim();
  return !clean || clean === DEFAULT_NAME.es || clean === DEFAULT_NAME.en ? tr(DEFAULT_NAME.es, DEFAULT_NAME.en) : clean;
}
