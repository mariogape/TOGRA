/**
 * Textos de la interfaz: descripción de eventos para el historial y reglas vigentes de cada carta.
 */
import { ABILITY_LABEL, CARD_TYPES, TERRITORIES, type Ability } from '../cards/catalog.ts';
import { BONUS_LABEL, BONUS_LETTER, challengeResolver, challengeResponders } from '../engine/index.ts';
import type { GameEvent, GameState, PileScore, Slot } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';

export function cardName(s: GameState, card: number): string {
  return CARD_TYPES[s.setup.cardType[card]].name;
}

export function territoryName(t: number): string {
  return TERRITORIES[t].name;
}

/**
 * ¿Sabe quien mira cuál es esta carta de la mesa? `canSee(p)` indica si ve las cartas ocultas del jugador p.
 * Una carta tapada solo la conoce su dueño, y ni él puede volver a mirarla si la regla lo impide
 * (`hidden.ownerCanLook`): entonces nadie la ve hasta que se descubre, sale de la mesa o acaba la partida.
 */
export function cardKnown(s: GameState, card: number, owner: number, canSee: (player: number) => boolean): boolean {
  if (!s.hidden[card] || s.phase === 'over') return true;
  return s.setup.config.hidden.ownerCanLook && canSee(owner);
}

/**
 * Estado de un territorio en desafío: quién lo inició, quién puede responder todavía y antes del turno de
 * quién se resuelve. Todo sale de `resolveAt`: el desafío no siempre se resuelve en el turno de su iniciador.
 */
export function challengeStatus(s: GameState, slot: Slot, names: readonly string[]): string {
  const head = `En desafío, iniciado por ${names[slot.challenge]}.`;
  if (s.phase === 'over') return head;
  const responders = challengeResponders(s, slot);
  const replies = responders.length
    ? `Aún responden: ${responders.map((p) => names[p]).join(', ')}.`
    : slot.lockOwner >= 0
      ? 'Nadie puede responder: sigue bloqueado.'
      : 'Ya no responde nadie.';
  return `${head} ${replies} Se resuelve antes del turno de ${names[challengeResolver(s, slot)]}.`;
}

/** Carta del jugador en turno que ha dejado a otro con el tope de cartas: su Mensajero o su Alguacil. */
function forcingAbility(s: GameState, ev: GameEvent): Ability {
  const events = s.events ?? [];
  for (let i = events.lastIndexOf(ev) - 1; i >= 0 && events[i].turn === ev.turn; i--) {
    if (events[i].e === 'exile') return 'exile';
    if (events[i].e === 'move') return 'messenger';
  }
  return 'messenger';
}

/** Texto de la habilidad según las reglas activas (el texto impreso en la carta puede diferir). */
export function abilityRule(ability: Ability, cfg: RuleConfig): string {
  const a = cfg.abilities;
  switch (ability) {
    case 'lock': {
      const until =
        a.lock.duration === 'untilRemoved'
          ? 'hasta que un Ladrón descarte este Candado o un Mensajero lo mueva'
          : a.lock.duration === 'round'
            ? 'hasta que termine el turno del jugador anterior a ti'
            : 'durante el turno del jugador siguiente';
      const behind = !a.lock.onlyWhenBehind
        ? ''
        : a.lock.behindBy === 'strength'
          ? ' Solo bloquea si no vas ganando este territorio.'
          : a.lock.behindVs === 'notAhead'
            ? ' Bloquea siempre que no vayas por delante aquí, también si vas segundo o si nadie tiene cartas.'
            : a.lock.behindVs === 'any'
              ? ' Solo bloquea si tienes menos cartas aquí que algún rival.'
              : a.lock.allowTie
                ? ' Solo bloquea si no tienes más cartas aquí que ningún rival presente.'
                : ' Solo bloquea si estás en inferioridad: menos cartas aquí que cada rival presente.';
      const ahead = !a.lock.onlyWhenBehind || a.lock.playableWhenAhead
        ? ''
        : a.lock.behindVs === 'notAhead'
          ? ` No se puede jugar${cfg.hidden.enabled ? ' boca arriba' : ''} donde vas por delante: donde tienes más cartas que cada uno de los demás.`
          : ' No se puede jugar donde tienes más cartas que nadie.';
      // Solo se explica aquí la regla del desafío inmediato; las otras dos están en la ventana de reglas.
      const asLast =
        cfg.challenge.lockAsFourth === 'immediate'
          ? ` Si con él llegas a ${cfg.cardsPerTerritory} cartas aquí, tu desafío se proclama igualmente: los demás tienen su turno con el territorio bloqueado y después se resuelve.`
          : '';
      return `Bloquea este territorio ${until}: nadie puede jugar cartas en él, no le afectan habilidades y no puede proclamarse un desafío.${behind}${ahead}${asLast}`;
    }
    case 'messenger': {
      const whose = a.messenger.ownOnly ? 'tuya' : 'de cualquier jugador';
      const value = a.messenger.maxValue >= 3 ? '' : a.messenger.maxValue === 1 ? ' de valor 1' : ` de valor ${a.messenger.maxValue} o menos`;
      const which = a.messenger.uncoveredOnly ? 'la última carta de una pila' : 'una carta';
      if (a.messenger.destination === 'any') {
        return `Mueve ${which} ${whose}${value} a cualquier otro territorio que no esté bloqueado; no tiene por qué ser este.${a.messenger.ownOnly ? '' : ' La carta sigue siendo de su dueño.'}`;
      }
      return `Mueve a este territorio ${which} ${whose}${value} que esté en otro territorio. La carta sigue siendo de su dueño.`;
    }
    case 'thief': {
      const which = a.thief.uncoveredOnly ? 'la última carta de la pila' : 'una carta de influencia';
      return `Descarta ${which} de cualquier jugador en cualquier territorio.`;
    }
    case 'scout': {
      const rest = a.scout.rest === 'discard' ? 'descarta el resto' : 'devuelve el resto al fondo del mazo';
      return `Mira las ${a.scout.look} primeras cartas del mazo, quédate 1 y ${rest}.${a.scout.replacesDraw ? ' Esa carta es tu robo de este turno: no robas otra.' : ''}`;
    }
    case 'flip': {
      const which = a.flip.uncoveredOnly ? 'la última carta de otra pila' : 'cualquier otra carta';
      const worth =
        a.flip.faceDownPoints === 0 ? 'no vale ningún punto' : a.flip.faceDownPoints === 1 ? 'vale 1 punto flexible' : `vale ${a.flip.faceDownPoints} puntos flexibles`;
      const hidden = !cfg.hidden.enabled
        ? ''
        : cfg.hidden.worth === 'flat'
          ? ' También puede dar la vuelta a una carta tapada: queda boca arriba y vuelve a valer lo suyo.'
          : ' No puede elegir una carta tapada.';
      return `Da la vuelta a ${which}, en cualquier territorio. Boca abajo ${worth} y no tiene color ni habilidad; si ya estaba boca abajo, vuelve a su cara normal.${hidden}`;
    }
    case 'exile': {
      const which = a.exile.uncoveredOnly ? 'la última carta de la pila' : 'una carta';
      const value = a.exile.maxValue >= 3 ? '' : a.exile.maxValue === 1 ? ', de valor 1' : `, de valor ${a.exile.maxValue} o menos`;
      const forced = !cfg.challenge.onForeignMove
        ? ''
        : cfg.challenge.foreignResolve === 'round'
          ? ` Si con ella llega a ${cfg.cardsPerTerritory} cartas en el destino, se proclama su desafío, pero la respuesta se cuenta desde ti: se resuelve antes de tu turno.`
          : ` Si con ella llega a ${cfg.cardsPerTerritory} cartas en el destino, se proclama su desafío, que se resuelve antes de su turno.`;
      return `Elige ${which} de un rival${value}. Ese rival debe moverla a otro territorio legal; si no puede, se descarta.${forced}`;
    }
    case 'herald':
      return `Si con esta carta llegas a ${cfg.cardsPerTerritory} cartas aquí, el desafío se resuelve al final del turno del ${a.herald.turns === 1 ? 'jugador siguiente' : `${a.herald.turns}.º jugador siguiente`}, sin esperar la vuelta completa.`;
  }
}

export function scoreLine(sc: PileScore): string {
  if (!sc.bonusKind) return `${sc.total}`;
  return `${sc.base} + ${sc.bonus} = ${sc.total}`;
}

export function bonusText(sc: PileScore): string {
  return sc.bonusKind ? `${BONUS_LETTER[sc.bonusKind]}) ${BONUS_LABEL[sc.bonusKind]} +${sc.bonus}` : 'Sin bono';
}

const TIEBREAK_TEXT: Record<string, string> = {
  base: 'Empate a fuerza total: decide la mayor fuerza base.',
  local: 'Empate a fuerza total y base: decide el mayor peso del color del territorio.',
  initiator: 'Empate completo: gana quien inició el desafío.',
  order: 'Empate completo sin el iniciador: gana el más próximo a él en el orden de turno.',
};

export function tiebreakText(kind: string | null): string | null {
  return kind ? TIEBREAK_TEXT[kind] : null;
}

export type LogTone = 'play' | 'ability' | 'challenge' | 'conquer' | 'minor' | 'over';

export interface LogLine {
  tone: LogTone;
  text: string;
  /** Jugador protagonista (para el color), o -1. */
  player: number;
}

/**
 * Describe un evento para el historial. `canSee(p)` indica si el espectador puede ver las cartas
 * ocultas del jugador p (su mano, lo que roba, lo que elige con el Ojeador).
 */
export function describeEvent(
  s: GameState,
  ev: GameEvent,
  names: readonly string[],
  canSee: (player: number) => boolean,
): LogLine | null {
  const card = (c: number): string => cardName(s, c);
  switch (ev.e) {
    case 'start':
      return { tone: 'minor', player: ev.first, text: `Empieza ${names[ev.first]}.` };
    case 'play':
      if (ev.hidden) {
        // Mientras siga tapada solo la conoce su dueño (o nadie, si no puede mirarla); después ya se puede decir cuál era.
        const known = cardKnown(s, ev.card, ev.player, canSee);
        return {
          tone: 'play',
          player: ev.player,
          text: `${names[ev.player]} juega una carta tapada${known ? ` (${card(ev.card)})` : ''} en ${territoryName(ev.territory)}.`,
        };
      }
      return { tone: 'play', player: ev.player, text: `${names[ev.player]} juega ${card(ev.card)} en ${territoryName(ev.territory)}.` };
    case 'lock':
      return {
        tone: 'ability',
        player: ev.player,
        text:
          ev.until >= 0
            ? `Candado: ${territoryName(ev.territory)} queda bloqueado hasta el final del turno de ${names[ev.until]}.`
            : `Candado: ${territoryName(ev.territory)} queda bloqueado hasta que un Ladrón o un Mensajero se lleve ese Candado.`,
      };
    case 'unlock':
      return { tone: 'minor', player: -1, text: `${territoryName(ev.territory)} deja de estar bloqueado.` };
    case 'move': {
      const secret = !cardKnown(s, ev.card, ev.owner, canSee);
      const whose = ev.owner === ev.player ? 'su' : `la carta${secret ? ' tapada' : ''} de ${names[ev.owner]}`;
      const what = secret ? (ev.owner === ev.player ? ' carta tapada' : '') : ev.owner === ev.player ? ` ${card(ev.card)}` : ` (${card(ev.card)})`;
      return {
        tone: 'ability',
        player: ev.player,
        text: `Mensajero: ${names[ev.player]} mueve ${whose}${what} de ${territoryName(ev.fromTerritory)} a ${territoryName(ev.toTerritory)}.`,
      };
    }
    case 'steal': {
      const whose = ev.owner === ev.player ? 'propia' : `de ${names[ev.owner]}`;
      return {
        tone: 'ability',
        player: ev.player,
        text: `Ladrón: ${names[ev.player]} descarta ${card(ev.card)} ${whose} en ${territoryName(ev.territory)}.`,
      };
    }
    case 'scout': {
      const kept = canSee(ev.player) ? card(ev.kept) : 'una carta';
      if (!ev.rest.length) return { tone: 'ability', player: ev.player, text: `Ojeador: ${names[ev.player]} roba ${kept}; no quedaba otra en el mazo.` };
      const rest =
        ev.restTo === 'discard'
          ? `descarta ${ev.rest.map(card).join(', ')}`
          : `devuelve ${canSee(ev.player) ? ev.rest.map(card).join(', ') : 'el resto'} al fondo del mazo`;
      return { tone: 'ability', player: ev.player, text: `Ojeador: ${names[ev.player]} se queda ${kept} y ${rest}.` };
    }
    case 'flip':
      return {
        tone: 'ability',
        player: ev.player,
        text: `Volteador: ${names[ev.player]} pone ${ev.faceDown ? 'boca abajo' : 'boca arriba'} ${card(ev.card)} de ${ev.owner === ev.player ? 'su pila' : names[ev.owner]} en ${territoryName(ev.territory)}.`,
      };
    case 'exile': {
      // Una carta tapada sigue tapada al cambiar de territorio: no se dice cuál es. Si se descarta, ya es pública.
      const what = cardKnown(s, ev.card, ev.owner, canSee) ? card(ev.card) : 'una carta tapada';
      return {
        tone: 'ability',
        player: ev.player,
        text:
          ev.to >= 0
            ? `Alguacil: ${names[ev.player]} destierra ${what} de ${names[ev.owner]}, que la lleva de ${territoryName(ev.fromTerritory)} a ${territoryName(ev.toTerritory)}.`
            : `Alguacil: ${names[ev.player]} destierra ${what} de ${names[ev.owner]} en ${territoryName(ev.fromTerritory)}; no tiene adónde ir y se descarta.`,
      };
    }
    case 'withdraw':
      return {
        tone: 'ability',
        player: ev.player,
        text: ev.toHand
          ? `${names[ev.player]} se retira de ${territoryName(ev.territory)} y recoge sus ${ev.cards.length} cartas.`
          : `${names[ev.player]} se retira de ${territoryName(ev.territory)}: descarta ${ev.cards.length} cartas y gana ${ev.gain} ${ev.gain === 1 ? 'punto' : 'puntos'}.`,
      };
    case 'noEffect':
      return { tone: 'minor', player: ev.player, text: `${ABILITY_LABEL[ev.ability]}: no tiene efecto.` };
    case 'skipAbility':
      return { tone: 'minor', player: ev.player, text: `${names[ev.player]} decide no usar ${ABILITY_LABEL[ev.ability]}.` };
    case 'challenge': {
      // Quien tenía el turno al proclamarse es `actor`: de ahí y de `resolveAt` sale en el turno de quién se resuelve.
      const resolver = (ev.actor + Math.max(0, ev.resolveAt - ev.turn)) % s.setup.numPlayers;
      const how =
        ev.by === 'move'
          ? ev.actor === ev.initiator
            ? ' Su Mensajero le deja con el máximo de cartas allí.'
            : ` El ${ABILITY_LABEL[forcingAbility(s, ev)]} de ${names[ev.actor]} deja a ${names[ev.initiator]} con el máximo de cartas.${
                resolver === ev.initiator ? '' : ` La respuesta se cuenta desde ${names[resolver]}: se resuelve antes de su turno.`
              }`
          : ev.by === 'lockExpiry'
            ? ' Se proclama al terminar el bloqueo.'
            : ev.by === 'herald'
              ? ' Con el Heraldo se resuelve sin esperar la vuelta completa.'
              : '';
      return {
        tone: 'challenge',
        player: ev.initiator,
        text: `Desafío en ${territoryName(ev.territory)}, iniciado por ${names[ev.initiator]}.${how}`,
      };
    }
    case 'decline':
      return { tone: 'minor', player: ev.player, text: `${names[ev.player]} no proclama el desafío en ${territoryName(ev.territory)}.` };
    case 'resolve': {
      const parts = ev.scores.map((sc) => `${names[sc.player]} ${scoreLine(sc)}`).join(' · ');
      const usesPoints = s.setup.config.victory.mode !== 'territories';
      const gains = usesPoints
        ? ' Puntos: ' + ev.gains.map((g, p) => (g > 0 ? `${names[p]} +${g}` : '')).filter(Boolean).join(', ') + '.'
        : '';
      return { tone: 'challenge', player: ev.winner, text: `Se resuelve ${territoryName(ev.territory)}: ${parts}.${gains}` };
    }
    case 'failed':
      return {
        tone: 'challenge',
        player: -1,
        text: `El desafío en ${territoryName(ev.territory)} queda sin ganador${ev.cleared ? ' y se descartan sus cartas' : ''}.`,
      };
    case 'conquer':
      return { tone: 'conquer', player: ev.player, text: `${names[ev.player]} conquista ${territoryName(ev.territory)}.` };
    case 'refill':
      return { tone: 'minor', player: -1, text: `Entra en juego ${territoryName(ev.territory)}.` };
    case 'draw':
      return {
        tone: 'minor',
        player: ev.player,
        text: canSee(ev.player) ? `${names[ev.player]} roba ${card(ev.card)}.` : `${names[ev.player]} roba 1 carta.`,
      };
    case 'reshuffle':
      return { tone: 'minor', player: -1, text: `Mazo agotado: se barajan los descartes (${ev.count} cartas).` };
    case 'pass':
      return { tone: 'minor', player: ev.player, text: `${names[ev.player]} no puede jugar y pasa.` };
    case 'exchange':
      return {
        tone: 'conquer',
        player: ev.player,
        text: `${ev.auto ? 'Fin de la partida: ' : ''}${names[ev.player]} canjea ${ev.spent} puntos por un territorio${
          ev.territory === undefined ? '' : `: coge ${territoryName(ev.territory)} del mazo de territorios`
        } (le ${ev.left === 1 ? 'queda 1 punto' : `quedan ${ev.left} puntos`}).`,
      };
    case 'tally': {
      const parts = ev.gains.map((g, p) => (g > 0 ? `${names[p]} suma ${g} ${g === 1 ? 'punto' : 'puntos'}` : '')).filter(Boolean);
      return {
        tone: 'challenge',
        player: -1,
        text: `Recuento de ${territoryName(ev.territory)}: nadie lo conquista. ${parts.join(', ')} por sus cartas, sin bonos.`,
      };
    }
    case 'closing':
      if (ev.settle) {
        const who = ev.player >= 0 ? `${names[ev.player]} alcanza la meta: recuento final.` : 'La partida se acaba: recuento final.';
        const open = ev.territories.length
          ? ` Se ${ev.territories.length === 1 ? 'resuelve ya el desafío abierto' : 'resuelven ya los desafíos abiertos'} en ${ev.territories.map(territoryName).join(' y ')} y en`
          : ' En';
        return { tone: 'challenge', player: ev.player, text: `${who}${open} los territorios sin desafío cada jugador suma el valor de sus cartas.` };
      }
      return {
        tone: 'challenge',
        player: ev.player,
        text: `${names[ev.player]} alcanza la meta, pero ${ev.territories.length === 1 ? 'queda un desafío abierto' : 'quedan desafíos abiertos'} en ${ev.territories.map(territoryName).join(' y ')}: la partida termina cuando se ${ev.territories.length === 1 ? 'resuelva' : 'resuelvan'}.`,
      };
    case 'over': {
      const teams = new Set(ev.winners.map((p) => s.setup.teamOf[p]));
      const who = ev.winners.map((p) => names[p]).join(' y ');
      const why =
        ev.reason === 'conquest' || ev.reason === 'points'
          ? ''
          : ev.reason === 'stalemate'
            ? ' Nadie puede jugar: gana quien va por delante.'
            : ev.reason === 'territoriesExhausted'
              ? ' No quedan territorios: gana quien va por delante.'
              : ' Se alcanzó el tope de turnos: gana quien va por delante.';
      return { tone: 'over', player: ev.winners[0] ?? -1, text: teams.size === 1 ? `${who} gana la partida.${why}` : `Empate entre ${who}.${why}` };
    }
  }
}

/** Historial completo en texto plano, para exportar. */
export function exportLog(s: GameState, names: readonly string[]): string {
  const lines: string[] = [];
  let turn = -1;
  for (const ev of s.events ?? []) {
    const line = describeEvent(s, ev, names, () => true);
    if (!line) continue;
    if (ev.turn !== turn) {
      turn = ev.turn;
      lines.push(`\n— Turno ${turn + 1} —`);
    }
    lines.push(line.text);
  }
  return lines.join('\n').trim() + '\n';
}
