import { CARD_TYPES, cardValue, type Ability, type City } from '../cards/catalog.ts';
import type { RuleConfig } from '../rules/config.ts';

/** Tablas por tipo de carta, para acceso rápido en el motor y la IA. */
export const T_ORANGE: readonly number[] = CARD_TYPES.map((t) => t.orange);
export const T_BLUE: readonly number[] = CARD_TYPES.map((t) => t.blue);
export const T_FLEX: readonly number[] = CARD_TYPES.map((t) => t.flex);
export const T_VALUE: readonly number[] = CARD_TYPES.map((t) => cardValue(t));
export const T_ABILITY: readonly (Ability | null)[] = CARD_TYPES.map((t) => t.ability);

/** Tipo virtual de una carta boca abajo: sin color ni habilidad; su valor lo fija la configuración. */
export const FACE_DOWN = CARD_TYPES.length;
/** Tipo virtual de una carta jugada tapada cuando las tapadas valen un número fijo de puntos. */
export const FACE_DOWN_FLAT = CARD_TYPES.length + 1;

export type BonusKind = 'balance' | 'allLocal' | 'monoOther' | 'localMajority';

export const BONUS_LABEL: Record<BonusKind, string> = {
  balance: 'Equilibrio perfecto',
  allLocal: 'Todo del color del territorio',
  monoOther: 'Monocolor no local',
  localMajority: 'Mayoría local',
};

export const BONUS_LETTER: Record<BonusKind, string> = {
  balance: 'A',
  allLocal: 'B',
  monoOther: 'C',
  localMajority: 'D',
};

export interface PileScore {
  player: number;
  cards: number;
  orange: number;
  blue: number;
  flex: number;
  /** Fuerza base: suma de todos los puntos. */
  base: number;
  bonus: number;
  bonusKind: BonusKind | null;
  /** Fuerza total = base + bono. */
  total: number;
  /** Peso del color del territorio contando los flexibles (segundo desempate). */
  localWeight: number;
}

/**
 * Puntúa la pila de un jugador en un territorio de la ciudad dada.
 * `types` son índices de tipo de carta (FACE_DOWN para las cartas boca abajo).
 * Aplica un único bono: el mayor que se cumpla.
 */
export function scoreTypes(config: RuleConfig, types: readonly number[], city: City, player = -1): PileScore {
  let orange = 0;
  let blue = 0;
  let flex = 0;
  // Recuento por cartas (solo para colorMode 'cards').
  let localCards = 0;
  let otherCards = 0;
  let wildCards = 0;
  const localIsOrange = city === 'toledo';
  for (const t of types) {
    if (t === FACE_DOWN) {
      flex += config.abilities.flip.faceDownPoints;
      wildCards++;
      continue;
    }
    if (t === FACE_DOWN_FLAT) {
      flex += config.hidden.flatPoints;
      wildCards++;
      continue;
    }
    const o = T_ORANGE[t];
    const b = T_BLUE[t];
    orange += o;
    blue += b;
    flex += T_FLEX[t];
    if (o === b) {
      if (o === 0) wildCards++;
    } else if (o > b === localIsOrange) localCards++;
    else otherCards++;
  }
  const base = orange + blue + flex;
  const local = localIsOrange ? orange : blue;
  const other = localIsOrange ? blue : orange;
  const n = types.length;
  const { bonus: values, colorMode, bonusMinCards } = config.scoring;

  let bonus = 0;
  let bonusKind: BonusKind | null = null;
  const consider = (ok: boolean, value: number, kind: BonusKind): void => {
    if (ok && value > bonus) {
      bonus = value;
      bonusKind = kind;
    }
  };

  if (n > 0 && n >= bonusMinCards) {
    // A) Equilibrio: los flexibles se reparten punto a punto hasta igualar ambos colores.
    consider(base > 0 && Math.abs(orange - blue) <= flex && base % 2 === 0, values.balance, 'balance');
    if (colorMode === 'points') {
      consider(other === 0, values.allLocal, 'allLocal');
      consider(local === 0, values.monoOther, 'monoOther');
      consider(local + flex > other, values.localMajority, 'localMajority');
    } else {
      consider(localCards + wildCards === n, values.allLocal, 'allLocal');
      consider(otherCards + wildCards === n, values.monoOther, 'monoOther');
      consider((localCards + wildCards) * 2 > n, values.localMajority, 'localMajority');
    }
  }

  return {
    player,
    cards: n,
    orange,
    blue,
    flex,
    base,
    bonus,
    bonusKind,
    total: base + bonus,
    localWeight: local + flex,
  };
}

/** Orden de un desafío: mayor total, luego mayor base, luego mayor peso local. 0 si siguen empatados. */
export function compareScores(a: PileScore, b: PileScore): number {
  return b.total - a.total || b.base - a.base || b.localWeight - a.localWeight;
}
