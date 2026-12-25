/**
 * Textos de la interfaz: descripción de eventos para el historial y reglas vigentes de cada carta, en español o
 * en inglés (ver i18n.ts).
 */
import type { Ability } from '../cards/catalog.ts';
import { BONUS_LETTER, challengeResolver, challengeResponders } from '../engine/index.ts';
import type { GameEvent, GameState, PileScore, Slot } from '../engine/index.ts';
import { AUTHOR_GAME, FINALS, PRODUCTION, PRODUCTION_OPEN, PROPOSAL, PROPOSAL_BLUFF, VARIANTS, configFromVariants, isProduction, type RuleConfig } from '../rules/config.ts';
import { count, listAnd, ordinal, tr } from './i18n.ts';
import { abilityName, bonusName, rulesLabel, territoryName, typeName, variantText } from './labels.ts';

export { territoryName };

export function cardName(s: GameState, card: number): string {
  return typeName(s.setup.cardType[card]);
}

/** «1 punto», «3 puntos». */
export function pointsText(n: number): string {
  return count(n, ['punto', 'puntos'], ['point', 'points']);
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
  const who = names[slot.challenge];
  const head = tr(`En desafío, iniciado por ${who}.`, `Challenged by ${who}.`);
  if (s.phase === 'over') return head;
  const responders = challengeResponders(s, slot).map((p) => names[p]);
  const replies = responders.length
    ? tr(`Aún responden: ${responders.join(', ')}.`, `Still to respond: ${responders.join(', ')}.`)
    : slot.lockOwner >= 0
      ? tr('Nadie puede responder: sigue bloqueado.', 'Nobody can respond: it is still locked.')
      : tr('Ya no responde nadie.', 'Nobody is left to respond.');
  const resolver = names[challengeResolver(s, slot)];
  return `${head} ${replies} ${tr(`Se resuelve antes del turno de ${resolver}.`, `Resolved before ${resolver}’s turn.`)}`;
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
  const cap = cfg.cardsPerTerritory;
  switch (ability) {
    case 'lock': {
      const until =
        a.lock.duration === 'untilRemoved'
          ? tr('hasta que un Ladrón descarte este Candado o un Mensajero lo mueva', 'until a Thief discards this Lock or a Messenger moves it')
          : a.lock.duration === 'round'
            ? tr('hasta tu siguiente turno', 'until your next turn')
            : tr('durante el turno del jugador siguiente', 'during the next player’s turn');
      // Si no se puede jugar yendo por delante, bloquea siempre que se juega: basta con decir dónde no se puede.
      const behind = !a.lock.onlyWhenBehind || (a.lock.behindVs === 'notAhead' && !a.lock.playableWhenAhead)
        ? ''
        : a.lock.behindBy === 'strength'
          ? tr(' Solo bloquea si no vas ganando este territorio.', ' It only locks if you are not winning this territory.')
          : a.lock.behindVs === 'notAhead'
            ? tr(
                ' Bloquea siempre que no vayas por delante aquí, también si vas segundo o si nadie tiene cartas.',
                ' It locks whenever you are not ahead here, even if you are second or nobody has cards.',
              )
            : a.lock.behindVs === 'any'
              ? tr(' Solo bloquea si tienes menos cartas aquí que algún rival.', ' It only locks if you have fewer cards here than some opponent.')
              : a.lock.allowTie
                ? tr(' Solo bloquea si no tienes más cartas aquí que ningún rival presente.', ' It only locks if you do not have more cards here than any opponent present.')
                : tr(
                    ' Solo bloquea si estás en inferioridad: menos cartas aquí que cada rival presente.',
                    ' It only locks if you are outnumbered: fewer cards here than each opponent present.',
                  );
      const ahead = !a.lock.onlyWhenBehind || a.lock.playableWhenAhead
        ? ''
        : a.lock.behindVs === 'notAhead'
          ? tr(
              ` No se puede jugar${cfg.hidden.enabled ? ' boca arriba' : ''} donde vas por delante (más cartas que cada uno de los demás).`,
              ` You cannot play it${cfg.hidden.enabled ? ' face up' : ''} where you are ahead (more cards than each of the other players).`,
            )
          : tr(' No se puede jugar donde tienes más cartas que nadie.', ' You cannot play it where you have more cards than anyone.');
      // Solo se explica aquí la regla del desafío inmediato; las otras dos están en la ventana de reglas.
      const asLast =
        cfg.challenge.lockAsFourth === 'immediate'
          ? tr(
              ` Si es tu ${cap}.ª carta aquí, tu desafío se proclama igualmente: pasa la ronda con el territorio bloqueado y se resuelve.`,
              ` If it is your ${ordinal(cap)} card here, your challenge is still declared: the round goes by with the territory locked, and then it is resolved.`,
            )
          : '';
      return (
        tr(
          `Bloquea este territorio ${until}: nadie puede jugar cartas en él, no le afectan habilidades y no puede proclamarse un desafío.`,
          `Locks this territory ${until}: nobody can play cards on it, abilities do not affect it, and no challenge can be declared.`,
        ) +
        behind +
        ahead +
        asLast
      );
    }
    case 'messenger': {
      const own = a.messenger.ownOnly;
      const max = a.messenger.maxValue;
      const valueEs = max >= 3 ? '' : max === 1 ? ' de valor 1' : ` de valor ${max} o menos`;
      const valueEn = max >= 3 ? '' : max === 1 ? ' worth 1' : ` worth ${max} or less`;
      const whichEs = `${a.messenger.uncoveredOnly ? 'la última carta de una pila' : 'una carta'} ${own ? 'tuya' : 'de cualquier jugador'}${valueEs}`;
      const whichEn = `${
        a.messenger.uncoveredOnly ? `the top card of ${own ? 'one of your piles' : 'any player’s pile'}` : own ? 'one of your cards' : 'any player’s card'
      }${valueEn}`;
      const keeps = tr(' La carta sigue siendo de su dueño.', ' The card still belongs to its owner.');
      if (a.messenger.destination === 'any') {
        return (
          tr(
            `Mueve ${whichEs} a cualquier otro territorio que no esté bloqueado; no tiene por qué ser este.`,
            `Move ${whichEn} to any other territory that is not locked; it does not have to be this one.`,
          ) + (own ? '' : keeps)
        );
      }
      return tr(`Mueve a este territorio ${whichEs} que esté en otro territorio.`, `Move ${whichEn} from another territory to this one.`) + keeps;
    }
    case 'thief':
      return a.thief.uncoveredOnly
        ? tr('Descarta la última carta de la pila de cualquier jugador en cualquier territorio.', 'Discard the top card of any player’s pile on any territory.')
        : tr('Descarta una carta de influencia de cualquier jugador en cualquier territorio.', 'Discard an influence card of any player on any territory.');
    case 'scout':
      return (
        (a.scout.rest === 'discard'
          ? tr(
              `Mira las ${a.scout.look} primeras cartas del mazo, quédate 1 y descarta el resto.`,
              `Look at the top ${a.scout.look} cards of the deck, keep 1 and discard the rest.`,
            )
          : tr(
              `Mira las ${a.scout.look} primeras cartas del mazo, quédate 1 y devuelve el resto al fondo del mazo.`,
              `Look at the top ${a.scout.look} cards of the deck, keep 1 and put the rest on the bottom of the deck.`,
            )) + (a.scout.replacesDraw ? tr(' Esa carta es tu robo de este turno: no robas otra.', ' That card is your draw this turn: you do not draw another.') : '')
      );
    case 'flip': {
      const pts = a.flip.faceDownPoints;
      const which = a.flip.uncoveredOnly ? tr('la última carta de otra pila', 'the top card of another pile') : tr('cualquier otra carta', 'any other card');
      const worth =
        pts === 0
          ? tr('no vale ningún punto', 'it is worth no points')
          : tr(`vale ${pts} ${pts === 1 ? 'punto flexible' : 'puntos flexibles'}`, `it is worth ${pts} wild ${pts === 1 ? 'point' : 'points'}`);
      const hidden = !cfg.hidden.enabled
        ? ''
        : cfg.hidden.worth === 'flat'
          ? tr(
              ' También puede dar la vuelta a una carta tapada: queda boca arriba y vuelve a valer lo suyo.',
              ' It can also flip a hidden card: it is turned face up and is worth its own points again.',
            )
          : tr(' No puede elegir una carta tapada.', ' It cannot choose a hidden card.');
      return (
        tr(
          `Da la vuelta a ${which}, en cualquier territorio. Boca abajo ${worth} y no tiene color ni habilidad; si ya estaba boca abajo, vuelve a su cara normal.`,
          `Flip ${which}, on any territory. Face down, ${worth} and has no color or ability; if it was already face down, it is turned face up again.`,
        ) + hidden
      );
    }
    case 'exile': {
      const max = a.exile.maxValue;
      const forced = !cfg.challenge.onForeignMove
        ? ''
        : cfg.challenge.foreignResolve === 'round'
          ? tr(
              ` Si con ella llega a ${cap} cartas en el destino, se proclama su desafío, pero la respuesta se cuenta desde ti: se resuelve antes de tu turno.`,
              ` If that takes them to ${cap} cards there, their challenge is declared, but the response is counted from you: it is resolved before your turn.`,
            )
          : tr(
              ` Si con ella llega a ${cap} cartas en el destino, se proclama su desafío, que se resuelve antes de su turno.`,
              ` If that takes them to ${cap} cards there, their challenge is declared and resolved before their turn.`,
            );
      return (
        tr(
          `Elige ${a.exile.uncoveredOnly ? 'la última carta de la pila' : 'una carta'} de un rival${max >= 3 ? '' : max === 1 ? ', de valor 1' : `, de valor ${max} o menos`}. Ese rival debe moverla a otro territorio legal; si no puede, se descarta.`,
          `Choose ${a.exile.uncoveredOnly ? 'the top card of an opponent’s pile' : 'an opponent’s card'}${max >= 3 ? '' : max === 1 ? ', worth 1' : `, worth ${max} or less`}. That opponent must move it to another legal territory; if they cannot, it is discarded.`,
        ) + forced
      );
    }
    case 'herald': {
      const t = a.herald.turns;
      return tr(
        `Si con esta carta llegas a ${cap} cartas aquí, el desafío se resuelve al final del turno del ${t === 1 ? 'jugador siguiente' : `${t}.º jugador siguiente`}, sin esperar la vuelta completa.`,
        `If this card takes you to ${cap} cards here, the challenge is resolved at the end of ${t === 1 ? 'the next player’s turn' : `the turn of the player ${t} places after you`}, without waiting for the full round.`,
      );
    }
  }
}

export function scoreLine(sc: PileScore): string {
  if (!sc.bonusKind) return `${sc.total}`;
  return `${sc.base} + ${sc.bonus} = ${sc.total}`;
}

export function bonusText(sc: PileScore): string {
  return sc.bonusKind ? `${BONUS_LETTER[sc.bonusKind]}) ${bonusName(sc.bonusKind)} +${sc.bonus}` : tr('Sin bono', 'No bonus');
}

export function tiebreakText(kind: string | null): string | null {
  switch (kind) {
    case 'base':
      return tr('Empate a fuerza total: decide la mayor fuerza base.', 'Tied on total strength: highest base strength decides.');
    case 'local':
      return tr('Empate a fuerza total y base: decide el mayor peso del color del territorio.', 'Tied on total and base strength: the most points of the territory’s color decide.');
    case 'initiator':
      return tr('Empate completo: gana quien inició el desafío.', 'Complete tie: whoever started the challenge wins.');
    case 'order':
      return tr(
        'Empate completo sin el iniciador: gana el más próximo a él en el orden de turno.',
        'Complete tie without the challenger: the player closest after them in turn order wins.',
      );
    default:
      return null;
  }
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
  const line = (tone: LogTone, player: number, es: string, en: string): LogLine => ({ tone, player, text: tr(es, en) });
  switch (ev.e) {
    case 'start':
      return line('minor', ev.first, `Empieza ${names[ev.first]}.`, `${names[ev.first]} goes first.`);
    case 'play': {
      const who = names[ev.player];
      const where = territoryName(ev.territory);
      if (ev.hidden) {
        // Mientras siga tapada solo la conoce su dueño (o nadie, si no puede mirarla); después ya se puede decir cuál era.
        const known = cardKnown(s, ev.card, ev.player, canSee) ? ` (${card(ev.card)})` : '';
        return line('play', ev.player, `${who} juega una carta tapada${known} en ${where}.`, `${who} plays a hidden card${known} on ${where}.`);
      }
      return line('play', ev.player, `${who} juega ${card(ev.card)} en ${where}.`, `${who} plays ${card(ev.card)} on ${where}.`);
    }
    case 'lock': {
      const where = territoryName(ev.territory);
      return ev.until >= 0
        ? line(
            'ability',
            ev.player,
            `Candado: ${where} queda bloqueado hasta el final del turno de ${names[ev.until]}.`,
            `Lock: ${where} is locked until the end of ${names[ev.until]}’s turn.`,
          )
        : line(
            'ability',
            ev.player,
            `Candado: ${where} queda bloqueado hasta que un Ladrón o un Mensajero se lleve ese Candado.`,
            `Lock: ${where} is locked until a Thief or a Messenger takes that Lock away.`,
          );
    }
    case 'unlock':
      return line('minor', -1, `${territoryName(ev.territory)} deja de estar bloqueado.`, `${territoryName(ev.territory)} is no longer locked.`);
    case 'move': {
      const secret = !cardKnown(s, ev.card, ev.owner, canSee);
      const own = ev.owner === ev.player;
      const from = territoryName(ev.fromTerritory);
      const to = territoryName(ev.toTerritory);
      const es = own ? `su ${secret ? 'carta tapada' : card(ev.card)}` : `la carta${secret ? ' tapada' : ''} de ${names[ev.owner]}${secret ? '' : ` (${card(ev.card)})`}`;
      const en = own ? `their ${secret ? 'hidden card' : card(ev.card)}` : `${names[ev.owner]}’s ${secret ? 'hidden card' : `card (${card(ev.card)})`}`;
      return line(
        'ability',
        ev.player,
        `Mensajero: ${names[ev.player]} mueve ${es} de ${from} a ${to}.`,
        `Messenger: ${names[ev.player]} moves ${en} from ${from} to ${to}.`,
      );
    }
    case 'steal': {
      const own = ev.owner === ev.player;
      const where = territoryName(ev.territory);
      return line(
        'ability',
        ev.player,
        `Ladrón: ${names[ev.player]} descarta ${card(ev.card)} ${own ? 'propia' : `de ${names[ev.owner]}`} en ${where}.`,
        `Thief: ${names[ev.player]} discards ${own ? 'their own' : `${names[ev.owner]}’s`} ${card(ev.card)} in ${where}.`,
      );
    }
    case 'scout': {
      const who = names[ev.player];
      const sees = canSee(ev.player);
      const kept = sees ? card(ev.kept) : tr('una carta', 'a card');
      if (!ev.rest.length) {
        return line('ability', ev.player, `Ojeador: ${who} roba ${kept}; no quedaba otra en el mazo.`, `Scout: ${who} draws ${kept}; there was no other card in the deck.`);
      }
      const rest = ev.rest.map(card).join(', ');
      return ev.restTo === 'discard'
        ? line('ability', ev.player, `Ojeador: ${who} se queda ${kept} y descarta ${rest}.`, `Scout: ${who} keeps ${kept} and discards ${rest}.`)
        : line(
            'ability',
            ev.player,
            `Ojeador: ${who} se queda ${kept} y devuelve ${sees ? rest : 'el resto'} al fondo del mazo.`,
            `Scout: ${who} keeps ${kept} and puts ${sees ? rest : 'the rest'} on the bottom of the deck.`,
          );
    }
    case 'flip': {
      const own = ev.owner === ev.player;
      const where = territoryName(ev.territory);
      return line(
        'ability',
        ev.player,
        `Volteador: ${names[ev.player]} pone ${ev.faceDown ? 'boca abajo' : 'boca arriba'} ${card(ev.card)} de ${own ? 'su pila' : names[ev.owner]} en ${where}.`,
        `Trickster: ${names[ev.player]} turns ${own ? 'their own' : `${names[ev.owner]}’s`} ${card(ev.card)} face ${ev.faceDown ? 'down' : 'up'} in ${where}.`,
      );
    }
    case 'exile': {
      // Una carta tapada sigue tapada al cambiar de territorio: no se dice cuál es. Si se descarta, ya es pública.
      const known = cardKnown(s, ev.card, ev.owner, canSee);
      const who = names[ev.player];
      const owner = names[ev.owner];
      const from = territoryName(ev.fromTerritory);
      const es = `Alguacil: ${who} destierra ${known ? card(ev.card) : 'una carta tapada'} de ${owner}`;
      const en = `Bailiff: ${who} banishes ${owner}’s ${known ? card(ev.card) : 'hidden card'}`;
      return ev.to >= 0
        ? line(
            'ability',
            ev.player,
            `${es}, que la lleva de ${from} a ${territoryName(ev.toTerritory)}.`,
            `${en}; ${owner} moves it from ${from} to ${territoryName(ev.toTerritory)}.`,
          )
        : line('ability', ev.player, `${es} en ${from}; no tiene adónde ir y se descarta.`, `${en} in ${from}; it has nowhere to go and is discarded.`);
    }
    case 'withdraw': {
      const who = names[ev.player];
      const where = territoryName(ev.territory);
      const k = ev.cards.length;
      return ev.toHand
        ? line('ability', ev.player, `${who} se retira de ${where} y recoge sus ${k} cartas.`, `${who} withdraws from ${where} and takes back their ${k} cards.`)
        : line(
            'ability',
            ev.player,
            `${who} se retira de ${where}: descarta ${k} cartas y gana ${pointsText(ev.gain)}.`,
            `${who} withdraws from ${where}: discards ${k} cards and scores ${pointsText(ev.gain)}.`,
          );
    }
    case 'noEffect':
      return line('minor', ev.player, `${abilityName(ev.ability)}: no tiene efecto.`, `${abilityName(ev.ability)}: no effect.`);
    case 'skipAbility':
      return line('minor', ev.player, `${names[ev.player]} decide no usar ${abilityName(ev.ability)}.`, `${names[ev.player]} chooses not to use the ${abilityName(ev.ability)}.`);
    case 'challenge': {
      // Quien tenía el turno al proclamarse es `actor`: de ahí y de `resolveAt` sale en el turno de quién se resuelve.
      const resolver = (ev.actor + Math.max(0, ev.resolveAt - ev.turn)) % s.setup.numPlayers;
      const who = names[ev.initiator];
      const how =
        ev.by === 'move'
          ? ev.actor === ev.initiator
            ? tr(' Su Mensajero le deja con el máximo de cartas allí.', ' Their Messenger takes them to the card limit there.')
            : tr(
                ` El ${abilityName(forcingAbility(s, ev))} de ${names[ev.actor]} deja a ${who} con el máximo de cartas.`,
                ` ${names[ev.actor]}’s ${abilityName(forcingAbility(s, ev))} takes ${who} to the card limit.`,
              ) +
              (resolver === ev.initiator
                ? ''
                : tr(
                    ` La respuesta se cuenta desde ${names[resolver]}: se resuelve antes de su turno.`,
                    ` The response is counted from ${names[resolver]}: it is resolved before their turn.`,
                  ))
          : ev.by === 'lockExpiry'
            ? tr(' Se proclama al terminar el bloqueo.', ' It is declared as the lock ends.')
            : ev.by === 'herald'
              ? tr(' Con el Heraldo se resuelve sin esperar la vuelta completa.', ' With the Herald, it is resolved without waiting for the full round.')
              : '';
      return line(
        'challenge',
        ev.initiator,
        `Desafío en ${territoryName(ev.territory)}, iniciado por ${who}.${how}`,
        `Challenge in ${territoryName(ev.territory)}, started by ${who}.${how}`,
      );
    }
    case 'decline':
      return line(
        'minor',
        ev.player,
        `${names[ev.player]} no proclama el desafío en ${territoryName(ev.territory)}.`,
        `${names[ev.player]} does not declare a challenge in ${territoryName(ev.territory)}.`,
      );
    case 'resolve': {
      const parts = ev.scores.map((sc) => `${names[sc.player]} ${scoreLine(sc)}`).join(' · ');
      const usesPoints = s.setup.config.victory.mode !== 'territories';
      const won = ev.gains.map((g, p) => (g > 0 ? `${names[p]} +${g}` : '')).filter(Boolean);
      const gains = usesPoints && won.length ? tr(` Puntos: ${won.join(', ')}.`, ` Points: ${won.join(', ')}.`) : '';
      return line('challenge', ev.winner, `Se resuelve ${territoryName(ev.territory)}: ${parts}.${gains}`, `${territoryName(ev.territory)} is resolved: ${parts}.${gains}`);
    }
    case 'failed':
      return line(
        'challenge',
        -1,
        `El desafío en ${territoryName(ev.territory)} queda sin ganador${ev.cleared ? ' y se descartan sus cartas' : ''}.`,
        `The challenge in ${territoryName(ev.territory)} has no winner${ev.cleared ? ' and its cards are discarded' : ''}.`,
      );
    case 'conquer':
      return line('conquer', ev.player, `${names[ev.player]} conquista ${territoryName(ev.territory)}.`, `${names[ev.player]} conquers ${territoryName(ev.territory)}.`);
    case 'refill':
      return line('minor', -1, `Entra en juego ${territoryName(ev.territory)}.`, `${territoryName(ev.territory)} comes into play.`);
    case 'draw':
      return canSee(ev.player)
        ? line('minor', ev.player, `${names[ev.player]} roba ${card(ev.card)}.`, `${names[ev.player]} draws ${card(ev.card)}.`)
        : line('minor', ev.player, `${names[ev.player]} roba 1 carta.`, `${names[ev.player]} draws 1 card.`);
    case 'reshuffle':
      return line(
        'minor',
        -1,
        `Mazo agotado: se barajan los descartes (${ev.count} cartas).`,
        `The deck has run out: the discard pile is reshuffled (${ev.count} cards).`,
      );
    case 'pass':
      return line('minor', ev.player, `${names[ev.player]} no puede jugar y pasa.`, `${names[ev.player]} cannot play and passes.`);
    case 'exchange': {
      const who = names[ev.player];
      const took = ev.territory === undefined ? null : territoryName(ev.territory);
      return line(
        'conquer',
        ev.player,
        `${ev.auto ? 'Fin de la partida: ' : ''}${who} canjea ${ev.spent} puntos por un territorio${took ? `: coge ${took} del mazo de territorios` : ''} (le ${
          ev.left === 1 ? 'queda 1 punto' : `quedan ${ev.left} puntos`
        }).`,
        `${ev.auto ? 'End of the game: ' : ''}${who} exchanges ${ev.spent} points for a territory${took ? `: takes ${took} from the territory deck` : ''} (${pointsText(ev.left)} left).`,
      );
    }
    case 'tally': {
      const parts = ev.gains.map((g, p) => (g > 0 ? tr(`${names[p]} suma ${pointsText(g)}`, `${names[p]} scores ${pointsText(g)}`) : '')).filter(Boolean);
      return line(
        'challenge',
        -1,
        `Recuento de ${territoryName(ev.territory)}: nadie lo conquista. ${parts.join(', ')} por sus cartas, sin bonos.`,
        `Final scoring of ${territoryName(ev.territory)}: nobody conquers it. ${parts.join(', ')} for their cards, with no bonus.`,
      );
    }
    case 'closing': {
      const one = ev.territories.length === 1;
      const where = listAnd(ev.territories.map(territoryName));
      if (ev.settle) {
        const es = ev.player >= 0 ? `${names[ev.player]} alcanza la meta: recuento final.` : 'La partida se acaba: recuento final.';
        const en = ev.player >= 0 ? `${names[ev.player]} reaches the goal: final scoring.` : 'The game is over: final scoring.';
        return ev.territories.length
          ? line(
              'challenge',
              ev.player,
              `${es} Se ${one ? 'resuelve ya el desafío abierto' : 'resuelven ya los desafíos abiertos'} en ${where} y en los territorios sin desafío cada jugador suma el valor de sus cartas.`,
              `${en} The open ${one ? 'challenge' : 'challenges'} in ${where} ${one ? 'is' : 'are'} resolved now, and in territories without a challenge each player scores the value of their cards.`,
            )
          : line(
              'challenge',
              ev.player,
              `${es} En los territorios sin desafío cada jugador suma el valor de sus cartas.`,
              `${en} In territories without a challenge, each player scores the value of their cards.`,
            );
      }
      return line(
        'challenge',
        ev.player,
        `${names[ev.player]} alcanza la meta, pero ${one ? 'queda un desafío abierto' : 'quedan desafíos abiertos'} en ${where}: la partida termina cuando se ${one ? 'resuelva' : 'resuelvan'}.`,
        `${names[ev.player]} reaches the goal, but ${one ? 'a challenge is' : 'challenges are'} still open in ${where}: the game ends once ${one ? 'it is' : 'they are'} resolved.`,
      );
    }
    case 'over': {
      const teams = new Set(ev.winners.map((p) => s.setup.teamOf[p]));
      const who = listAnd(ev.winners.map((p) => names[p]));
      const why =
        ev.reason === 'conquest' || ev.reason === 'points'
          ? ''
          : ev.reason === 'stalemate'
            ? tr(' Nadie puede jugar: gana quien va por delante.', ' Nobody can play: whoever is ahead wins.')
            : ev.reason === 'territoriesExhausted'
              ? tr(' No quedan territorios: gana quien va por delante.', ' No territories are left: whoever is ahead wins.')
              : tr(' Se alcanzó el tope de turnos: gana quien va por delante.', ' The turn limit was reached: whoever is ahead wins.');
      const text = teams.size === 1 ? winText(who, ev.winners.length) : tr(`Empate entre ${who}`, `Tie between ${who}`);
      return { tone: 'over', player: ev.winners[0] ?? -1, text: `${text}.${why}` };
    }
  }
}

/** «Ana gana la partida» / "Ana wins the game". */
export function winText(who: string, winners: number): string {
  return tr(`${who} ${winners > 1 ? 'ganan' : 'gana'} la partida`, `${who} ${winners > 1 ? 'win' : 'wins'} the game`);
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
      lines.push(`\n— ${tr('Turno', 'Turn')} ${turn + 1} —`);
    }
    lines.push(line.text);
  }
  return lines.join('\n').trim() + '\n';
}

// ───────── Reglas de la partida en pocas palabras ─────────

/** Variantes activas de una configuración (su nombre es la lista de claves, separadas por «+»). */
export function activeVariants(config: RuleConfig): string[] {
  return config.name.split('+').filter((k) => VARIANTS.some((v) => v.key === k));
}

const sameKeys = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((k) => b.includes(k));

/** Copias de cada carta distintas de las que fijan las variantes activas: la baraja se ha cambiado a mano. */
function deckEdited(config: RuleConfig): boolean {
  const base = configFromVariants(activeVariants(config)).deck.copies;
  return Object.entries(config.deck.copies).some(([k, n]) => base[k] !== n);
}

/** ¿Se juega exactamente con las reglas del reglamento impreso (la versión de producción, sin cambiar nada)? */
export function followsRulebook(config: RuleConfig): boolean {
  return sameKeys(activeVariants(config), PRODUCTION) && !config.teams && !deckEdited(config);
}

/** Las reglas de la partida en una línea: el nombre del juego completo y lo que se le haya cambiado. */
export function rulesSummary(config: RuleConfig): string {
  const active = activeVariants(config);
  const extras: string[] = [];
  let name: string;
  const preset = FINALS.find((f) => sameKeys(active, f.variants));
  if (isProduction(active)) {
    name = tr('Versión de producción', 'Production version');
    for (const o of PRODUCTION_OPEN) if (active.includes(o.variant)) extras.push(`${rulesLabel(o.label).toLowerCase()}: ${o.on}`);
    const more = active.filter((k) => !PRODUCTION.includes(k) && !PRODUCTION_OPEN.some((o) => o.variant === k)).length;
    if (more) extras.push(count(more, ['variante más', 'variantes más'], ['more variant', 'more variants']));
  } else if (!active.length) name = tr('Reglamento oficial', 'Original rules');
  else if (sameKeys(active, AUTHOR_GAME)) name = tr('Juego del autor', 'Author’s game');
  else if (sameKeys(active, PROPOSAL)) name = tr('Combinación recomendada', 'Recommended combination');
  else if (sameKeys(active, PROPOSAL_BLUFF)) name = tr('Recomendada con carta tapada', 'Recommended, with hidden card');
  else if (preset) name = rulesLabel(preset.label);
  else name = count(active.length, ['variante', 'variantes'], ['variant', 'variants']);
  if (config.teams) extras.push(tr('por equipos', 'teams'));
  if (deckEdited(config)) extras.push(tr('baraja a medida', 'custom deck'));
  return [name, ...extras].join(' · ');
}

/** Las variantes activas, una por línea, para la etiqueta emergente. */
export function variantList(config: RuleConfig): string {
  return activeVariants(config)
    .map((k) => variantText(VARIANTS.find((v) => v.key === k)!).label)
    .join('\n');
}
