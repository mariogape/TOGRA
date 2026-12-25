/**
 * Historial resumido: los sucesos de la partida convertidos en filas de imágenes (quién, qué carta, en qué
 * territorio y qué pasó). Lógica pura, sin interfaz, para poder probarla. El relato completo, frase a frase,
 * sigue saliendo de `describeEvent` y es lo que se descarga.
 */
import type { Ability } from '../cards/catalog.ts';
import type { GameEvent, GameState } from '../engine/index.ts';
import { tr } from './i18n.ts';
import { cardKnown, describeEvent } from './text.ts';

export type CardState = 'gone' | 'down' | 'hidden';

export type Chip =
  /**
   * Una carta; `type` es null si quien mira no puede saber cuál es. `hidden`: se jugó tapada; `down`: un
   * Volteador la puso boca abajo; `gone`: se descartó.
   */
  | { kind: 'card'; type: number | null; owner: number; state?: CardState }
  | { kind: 'territory'; territory: number }
  | { kind: 'ability'; ability: Ability; idle?: boolean }
  | { kind: 'arrow' }
  | { kind: 'score'; player: number; points: number; winner: boolean }
  | { kind: 'challenge'; player: number }
  | { kind: 'text'; text: string };

export interface TimelineRow {
  turn: number;
  /** Jugador protagonista (para el color), o -1. */
  player: number;
  tone: 'play' | 'resolve' | 'conquer' | 'over';
  chips: Chip[];
  /** Las frases completas de todo lo que resume la fila. */
  text: string;
}

/** Sucesos que abren una fila propia; los demás completan la fila de su turno. */
const OPENS: ReadonlySet<GameEvent['e']> = new Set(['play', 'pass', 'withdraw', 'exchange', 'resolve', 'failed', 'tally', 'closing', 'over']);

export function buildTimeline(s: GameState, names: readonly string[], canSee: (p: number) => boolean): TimelineRow[] {
  const rows: TimelineRow[] = [];
  /** Frases de un turno que aún no tiene fila (p. ej., un bloqueo que termina al empezar): se leen en la siguiente. */
  let waiting: string[] = [];

  for (const ev of s.events ?? []) {
    if (ev.e === 'start') continue;
    const text = describeEvent(s, ev, names, canSee)?.text ?? '';
    let row = rows[rows.length - 1];
    // Un desafío que se proclama al terminar un bloqueo llega antes de la jugada del turno: abre su fila.
    if (OPENS.has(ev.e) || (ev.e === 'challenge' && row?.turn !== ev.turn)) {
      row = { turn: ev.turn, player: -1, tone: 'play', chips: [], text: [...waiting, text].join('\n') };
      waiting = [];
      rows.push(row);
    } else if (!row || row.turn !== ev.turn) {
      waiting.push(text);
      continue;
    } else {
      row.text += `\n${text}`;
    }
    const add = (...chips: Chip[]): void => void row.chips.push(...chips);
    const card = (c: number, owner: number, state?: CardState): Chip => ({
      kind: 'card',
      type: cardKnown(s, c, owner, canSee) ? s.setup.cardType[c] : null,
      owner,
      ...(state && { state }),
    });

    switch (ev.e) {
      case 'play':
        row.player = ev.player;
        // Una carta jugada tapada se enseña como estaba al jugarla, aunque después ya se sepa cuál era.
        add(card(ev.card, ev.player, ev.hidden ? 'hidden' : undefined), { kind: 'arrow' }, { kind: 'territory', territory: ev.territory });
        break;
      case 'pass':
        row.player = ev.player;
        add({ kind: 'text', text: tr('Pasa', 'Passes') });
        break;
      case 'withdraw':
        row.player = ev.player;
        add({ kind: 'territory', territory: ev.territory }, { kind: 'arrow' }, { kind: 'text', text: ev.toHand ? tr('a la mano', 'to hand') : `+${ev.gain}` });
        break;
      case 'lock':
        add({ kind: 'ability', ability: 'lock' });
        break;
      case 'move':
        add({ kind: 'ability', ability: 'messenger' }, card(ev.card, ev.owner), { kind: 'arrow' }, { kind: 'territory', territory: ev.toTerritory });
        break;
      case 'steal':
        add({ kind: 'ability', ability: 'thief' }, card(ev.card, ev.owner, 'gone'));
        break;
      case 'scout':
        add({ kind: 'ability', ability: 'scout' });
        // La carta que se queda solo la conoce él; la descartada es pública.
        if (ev.restTo === 'discard') for (const c of ev.rest) add({ kind: 'card', type: s.setup.cardType[c], owner: -1, state: 'gone' });
        break;
      case 'flip':
        add({ kind: 'ability', ability: 'flip' }, { kind: 'card', type: s.setup.cardType[ev.card], owner: ev.owner, ...(ev.faceDown && { state: 'down' as const }) });
        break;
      case 'exile':
        if (ev.to >= 0) add({ kind: 'ability', ability: 'exile' }, card(ev.card, ev.owner), { kind: 'arrow' }, { kind: 'territory', territory: ev.toTerritory });
        else add({ kind: 'ability', ability: 'exile' }, card(ev.card, ev.owner, 'gone'));
        break;
      case 'noEffect':
      case 'skipAbility':
        add({ kind: 'ability', ability: ev.ability, idle: true });
        break;
      case 'challenge':
        if (row.player < 0) row.player = ev.initiator;
        // El territorio solo se repite si no es el último que enseña la fila.
        if (lastTerritory(row) !== ev.territory) add({ kind: 'territory', territory: ev.territory });
        add({ kind: 'challenge', player: ev.initiator });
        break;
      case 'resolve':
        row.player = ev.winner;
        row.tone = 'resolve';
        add({ kind: 'territory', territory: ev.territory });
        for (const sc of ev.scores) add({ kind: 'score', player: sc.player, points: sc.total, winner: sc.player === ev.winner });
        break;
      case 'failed':
        row.tone = 'resolve';
        add({ kind: 'territory', territory: ev.territory }, { kind: 'text', text: tr('Sin ganador', 'No winner') });
        break;
      case 'exchange':
        row.player = ev.player;
        row.tone = 'conquer';
        add({ kind: 'text', text: tr(`${ev.spent} puntos`, `${ev.spent} points`) }, { kind: 'arrow' });
        if (ev.territory !== undefined) add({ kind: 'territory', territory: ev.territory });
        else add({ kind: 'text', text: tr('1 territorio', '1 territory') });
        break;
      case 'tally':
        row.tone = 'resolve';
        add({ kind: 'territory', territory: ev.territory });
        ev.gains.forEach((g, p) => g > 0 && add({ kind: 'score', player: p, points: g, winner: false }));
        break;
      case 'closing':
        row.player = ev.player;
        row.tone = 'conquer';
        add({ kind: 'text', text: ev.settle ? tr('Recuento final', 'Final scoring') : tr('Recta final', 'Final stretch') });
        break;
      case 'over': {
        row.player = ev.winners.length === 1 ? ev.winners[0] : -1;
        row.tone = 'over';
        add({ kind: 'text', text: text.split('. ')[0].replace(/\.$/, '') });
        break;
      }
    }
  }
  return rows;
}

function lastTerritory(row: TimelineRow): number {
  for (let i = row.chips.length - 1; i >= 0; i--) {
    const c = row.chips[i];
    if (c.kind === 'territory') return c.territory;
  }
  return -1;
}
