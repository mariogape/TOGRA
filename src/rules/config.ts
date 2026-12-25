/**
 * Configuración de reglas de TOGRA.
 *
 * Todo lo que el reglamento fija (o deja abierto) vive aquí como dato, no como código,
 * para poder comparar variantes en el simulador sin tocar el motor.
 *
 * `OFFICIAL` = Word + aclaraciones del autor. Ver docs/reglamento-interpretacion.md.
 */
import { TERRITORIES } from '../cards/catalog.ts';

export interface RuleConfig {
  /** Nombre descriptivo de la configuración. */
  name: string;
  /** Cartas de influencia repartidas a cada jugador. */
  handSize: number;
  /** Cartas extra con las que empiezan todos los jugadores menos el inicial (compensa salir primero). */
  startCompensation: number;
  /** Máximo de cartas por jugador en un territorio; al alcanzarlo se proclama el desafío. */
  cardsPerTerritory: number;
  /** Máximo de jugadores con cartas en un mismo territorio. */
  maxPlayersPerTerritory: number;
  /** Territorios en mesa según el número de jugadores. */
  territoriesOnTable: Record<number, number>;
  /**
   * Copias de cada territorio en el mazo de territorios (hay 10 territorios distintos). Con 2, el mazo
   * tiene 20 cartas y pueden coincidir en la mesa, o en manos de un mismo jugador, dos territorios iguales.
   */
  territoryCopies: number;
  /** Territorios conquistados necesarios para ganar (por jugador o por equipo). */
  territoriesToWin: number;

  victory: {
    /**
     * - territories: gana quien conquiste `territoriesToWin` territorios.
     * - points: gana quien llegue a `points` puntos.
     * - hybrid: como territories, pero cada `exchange` puntos cuentan como un territorio.
     */
    mode: 'territories' | 'points' | 'hybrid';
    points: number;
    exchange: number;
    /**
     * Cuándo se canjean los puntos (solo en modo hybrid).
     * - auto: cada `exchange` puntos cuentan como un territorio en cuanto se tienen.
     * - turn: el jugador los canjea en su turno, además de jugar su carta; hasta entonces no cuentan.
     */
    exchangeTiming: 'auto' | 'turn';
    /**
     * true (solo con el canje en el turno): quien canjea coge la carta de arriba del mazo de territorios y
     * se la queda. Si el mazo está agotado, el canje cuenta igual, sin carta. La carta no cambia el
     * recuento: un territorio canjeado vale lo mismo con carta que sin ella.
     */
    exchangeTakesTerritory: boolean;
    /**
     * true: si alguien alcanza la meta mientras hay otros desafíos proclamados, la partida no termina
     * todavía: sigue hasta que se resuelvan esos desafíos y entonces gana quien vaya por delante.
     */
    finishOpenChallenges: boolean;
    /**
     * true (solo con el canje en el turno): al terminar la partida, quien tenga puntos suficientes sin
     * canjear los canjea automáticamente por territorios antes de decidir quién gana.
     */
    finalExchange: boolean;
    /**
     * true: recuento final. En cuanto alguien alcanza la meta la partida termina, pero antes se cuenta la mesa:
     * los desafíos abiertos se resuelven en el acto, en los territorios sin desafío cada jugador suma el valor
     * de sus cartas (sin bonos) y los puntos que alcancen para un canje se canjean solos. Gana quien tenga más
     * territorios y, a igualdad, más puntos. Tiene prioridad sobre `finishOpenChallenges` y `finalExchange`.
     */
    settleTable: boolean;
  };

  /** Retirada: en lugar de jugar una carta, un jugador puede abandonar un territorio. */
  withdraw: {
    /** off: no existe. points: descarta su pila y gana puntos. hand: recoge su pila a la mano. */
    mode: 'off' | 'points' | 'hand';
    /** Cartas mínimas que debe tener en el territorio para poder retirarse. */
    minCards: number;
    /** Puntos que da (modo points): 1 por carta, la mitad de la fuerza de la pila o la fuerza entera. */
    points: 'cards' | 'half' | 'strength';
    /** ¿Puede retirarse de un territorio que ya está en desafío? */
    inChallenge: boolean;
  };

  /**
   * Carta tapada: al jugar una carta, el jugador puede ponerla boca abajo sin enseñarla.
   * No activa su habilidad y se descubre cuando se resuelve el desafío, donde puntúa con normalidad.
   */
  hidden: {
    enabled: boolean;
    /** Máximo de cartas tapadas por jugador en un mismo territorio. */
    maxPerPile: number;
    /** true: una carta tapada no puede ser objetivo de Ladrón ni Mensajero. false: sí, a ciegas. */
    protected: boolean;
    /**
     * Cuánto puntúa una carta tapada. real: lo que valga la carta, al descubrirse en el desafío.
     * flat: siempre `flatPoints` puntos flexibles, sea la carta que sea (no tiene color ni habilidad).
     */
    worth: 'real' | 'flat';
    flatPoints: number;
    /**
     * true: el dueño de una carta tapada puede mirarla cuando quiera (la interfaz se la enseña).
     * false: una vez jugada, nadie la mira, tampoco su dueño: tiene que acordarse de cuál es. No cambia
     * el motor ni lo que sabe la IA (que recuerda sus cartas); solo lo que enseña la interfaz.
     */
    ownerCanLook: boolean;
  };

  /** Puntos de victoria que da cada desafío resuelto (solo importan en los modos points e hybrid). */
  points: {
    /** Quién suma la fuerza total de su pila: nadie, solo el ganador, todos los que puntúan o todos menos el ganador. */
    strength: 'none' | 'winner' | 'all' | 'losers';
    /** Puntos extra para quien gana el territorio. */
    winnerBonus: number;
    /** Puntos extra para el segundo. */
    secondBonus: number;
  };
  /** Duelo por equipos (solo con número par de jugadores; equipos alternos). */
  teams: boolean;

  challenge: {
    /** true: el desafío se proclama solo al llegar al tope. false: el jugador decide (Word: "puedes"). */
    automatic: boolean;
    /** Un Mensajero rival que te deja en el tope de cartas proclama el desafío contigo como iniciador. */
    onForeignMove: boolean;
    /**
     * Cuándo se resuelve el desafío que provoca la carta de otro jugador (su Mensajero o su Alguacil te deja
     * en el tope de cartas). El iniciador eres tú en los dos casos, y cuenta para el desempate.
     * - owner: antes de tu siguiente turno; solo responden los jugadores sentados entre quien jugó la carta y tú.
     * - round: una ronda completa después, justo antes del siguiente turno de quien jugó la carta, como
     *   cualquier otro desafío proclamado en ese turno.
     */
    foreignResolve: 'owner' | 'round';
    /**
     * Qué pasa si la carta con la que alcanzas el tope es un Candado:
     * - onExpiry: el desafío se proclama cuando expira el bloqueo (un territorio bloqueado no admite
     *   desafío, pero el desafío es automático al llegar al tope).
     * - none: bloquea y no hay desafío nunca; solo lo abrirá otro jugador que llegue al tope.
     * - immediate: se proclama ya, con el territorio bloqueado durante toda la respuesta.
     */
    lockAsFourth: 'none' | 'onExpiry' | 'immediate';
    /** Turnos de respuesta de cada rival antes de resolverse el desafío (Word: 1). */
    responseRounds: number;
    /**
     * Cartas que puede jugar en su turno quien responde a un desafío rival, todas en el territorio
     * desafiado (1 = una, como siempre). Con 2, tras jugar una carta allí puede jugar otra; roba tantas
     * como haya jugado.
     */
    responseCards: number;
    /** Cartas que roba cada jugador que pierde un desafío en el que tenía cartas. */
    loserDraws: number;
  };

  scoring: {
    /** Cartas mínimas en el territorio para puntuar en un desafío (Word literal: 4). */
    minCardsToScore: number;
    /** Cartas mínimas en la pila para tener derecho a bono. */
    bonusMinCards: number;
    /** Cómo se evalúan los bonos B, C y D: por puntos o por color dominante de cada carta. */
    colorMode: 'points' | 'cards';
    bonus: {
      /** A) Equilibrio perfecto. */
      balance: number;
      /** B) Todo del color del territorio. */
      allLocal: number;
      /** C) Monocolor no local. */
      monoOther: number;
      /** D) Mayoría local. */
      localMajority: number;
    };
    /** Si nadie puede puntuar: el desafío falla, gana el iniciador o se limpian las cartas. */
    noScorer: 'fail' | 'initiator' | 'clear';
  };

  abilities: {
    /** true: las habilidades se aplican siempre que tengan objetivo legal. */
    mandatory: boolean;
    lock: {
      /** round: hasta el final del turno del jugador anterior a quien lo jugó. nextTurn: solo el turno siguiente. */
      /**
       * round: hasta el final del turno del jugador anterior (una ronda). nextTurn: solo el turno del
       * jugador siguiente. untilRemoved: hasta que un Ladrón descarte ese Candado o un Mensajero lo mueva.
       */
      duration: 'round' | 'nextTurn' | 'untilRemoved';
      /** Solo bloquea si quien lo juega está en inferioridad: menos cartas allí que cada rival presente. */
      onlyWhenBehind: boolean;
      /** La inferioridad se mide antes de poner el Candado (before) o contándolo (after). */
      behindCount: 'before' | 'after';
      /**
       * Qué significa ir por detrás:
       * - cards: tener menos cartas en el territorio.
       * - strength: ir perdiendo el territorio (menos fuerza total que el mejor rival, contando el Candado).
       */
      behindBy: 'cards' | 'strength';
      /**
       * Con 'cards': con quién te comparas.
       * - every: hay que tener menos cartas que cada rival presente.
       * - any: basta con tener menos que alguno de los rivales presentes.
       * - notAhead: bloquea siempre que no vayas por delante, es decir, salvo que tengas cartas allí y más que
       *   cada uno de los demás jugadores. Cuentan también los que no tienen cartas: con el territorio vacío, bloquea.
       */
      behindVs: 'every' | 'any' | 'notAhead';
      /** Con 'cards': también vale tener las mismas cartas que el rival (inferioridad o igualdad). */
      allowTie: boolean;
      /** false: no se puede jugar un Candado en un territorio donde tienes más cartas que cualquier otro jugador. */
      playableWhenAhead: boolean;
    };
    messenger: {
      /** Valor máximo de la carta que puede mover. */
      maxValue: number;
      /** Variante (texto impreso): solo mueve cartas propias. */
      ownOnly: boolean;
      /** Solo cartas no tapadas (la última de cada pila). */
      uncoveredOnly: boolean;
      /**
       * Adónde va la carta movida. here: al territorio donde se jugó el Mensajero (Word).
       * any: a cualquier otro territorio que no esté bloqueado, a elección de quien lo juega.
       */
      destination: 'here' | 'any';
    };
    thief: {
      /** Solo cartas no tapadas (la última de cada pila). */
      uncoveredOnly: boolean;
      /** El Ladrón puede descartarse a sí mismo. */
      canTargetSelf: boolean;
    };
    scout: {
      /** Cartas que mira. */
      look: number;
      /** Destino de las no elegidas: descarte (Word) o fondo del mazo (texto impreso). */
      rest: 'discard' | 'bottom';
      /** true: la carta que te quedas es tu robo de ese turno (no robas otra); la mano no crece. */
      replacesDraw: boolean;
    };
    /** Volteador (experimental): pone boca abajo, o boca arriba, otra carta de la mesa. */
    flip: {
      /** Solo cartas no tapadas. */
      uncoveredOnly: boolean;
      /** Puntos flexibles que vale una carta boca abajo (no tiene color ni habilidad). */
      faceDownPoints: number;
    };
    /** Alguacil (experimental): obliga a un rival a mover una carta suya a otro territorio. */
    exile: {
      maxValue: number;
      uncoveredOnly: boolean;
    };
    /** Heraldo (experimental): si con él llegas al tope, el desafío se resuelve tras este número de turnos rivales. */
    herald: {
      turns: number;
    };
  };

  deck: {
    /** Al agotarse el mazo se barajan los descartes para formar uno nuevo. */
    reshuffleDiscard: boolean;
    /** Copias por carta (clave del catálogo) que sustituyen a las originales. */
    copies: Record<string, number>;
  };

  /**
   * Ajustes que solo se aplican en partidas de 2 jugadores (null = igual que con más jugadores).
   * Con 2 jugadores hay un único rival respondiendo, y el equilibrio entre proclamar y responder cambia.
   */
  twoPlayers: {
    /** Cartas para proclamar el desafío. */
    cardsPerTerritory: number | null;
    /** Cartas que puede jugar quien responde a un desafío. */
    responseCards: number | null;
  };

  /** Tope de seguridad de turnos; al alcanzarlo la partida acaba por mayoría de territorios. */
  maxTurns: number;
}

/** La configuración que rige de verdad una partida con ese número de jugadores. */
export function configForPlayers(cfg: RuleConfig, numPlayers: number): RuleConfig {
  if (numPlayers !== 2) return cfg;
  const two = cfg.twoPlayers;
  if (two.cardsPerTerritory === null && two.responseCards === null) return cfg;
  return {
    ...cfg,
    cardsPerTerritory: two.cardsPerTerritory ?? cfg.cardsPerTerritory,
    challenge: { ...cfg.challenge, responseCards: two.responseCards ?? cfg.challenge.responseCards },
  };
}

export const OFFICIAL: RuleConfig = {
  name: 'Oficial',
  handSize: 4,
  startCompensation: 0,
  cardsPerTerritory: 4,
  maxPlayersPerTerritory: 4,
  territoriesOnTable: { 2: 3, 3: 4, 4: 5, 5: 6 },
  territoryCopies: 1,
  territoriesToWin: 2,
  victory: {
    mode: 'territories',
    points: 40,
    exchange: 15,
    exchangeTiming: 'auto',
    exchangeTakesTerritory: false,
    finishOpenChallenges: false,
    finalExchange: false,
    settleTable: false,
  },
  withdraw: { mode: 'off', minCards: 2, points: 'half', inChallenge: true },
  hidden: { enabled: false, maxPerPile: 1, protected: false, worth: 'real', flatPoints: 1, ownerCanLook: true },
  points: { strength: 'all', winnerBonus: 3, secondBonus: 0 },
  teams: false,
  challenge: { automatic: true, onForeignMove: true, foreignResolve: 'owner', lockAsFourth: 'onExpiry', responseRounds: 1, responseCards: 1, loserDraws: 0 },
  scoring: {
    minCardsToScore: 1,
    bonusMinCards: 1,
    colorMode: 'points',
    bonus: { balance: 5, allLocal: 3, monoOther: 2, localMajority: 1 },
    noScorer: 'fail',
  },
  abilities: {
    mandatory: true,
    lock: { duration: 'round', onlyWhenBehind: true, behindCount: 'before', behindBy: 'cards', behindVs: 'every', allowTie: false, playableWhenAhead: false },
    messenger: { maxValue: 1, ownOnly: false, uncoveredOnly: true, destination: 'here' },
    thief: { uncoveredOnly: true, canTargetSelf: true },
    scout: { look: 2, rest: 'discard', replacesDraw: false },
    flip: { uncoveredOnly: true, faceDownPoints: 1 },
    exile: { maxValue: 1, uncoveredOnly: true },
    herald: { turns: 1 },
  },
  deck: { reshuffleDiscard: true, copies: {} },
  twoPlayers: { cardsPerTerritory: null, responseCards: null },
  maxTurns: 600,
};

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };
export type RulePatch = DeepPartial<RuleConfig>;

export interface Variant {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly patch: RulePatch;
}

/**
 * Variantes con nombre. Se pueden combinar: cada una es un parche sobre la configuración base.
 * Proceden del texto literal del Word, del texto impreso en las cartas y del apartado FEEDBACK.
 */
export const VARIANTS: readonly Variant[] = [
  {
    key: 'word-literal',
    label: 'Word literal',
    description: 'El Word sin las aclaraciones del autor: solo puntúa quien tiene 4 cartas, el desafío es opcional, un Mensajero rival no fuerza desafío, el Candado bloquea siempre, Ladrón y Mensajero eligen cualquier carta y el mazo no se rebaraja.',
    patch: {
      challenge: { automatic: false, onForeignMove: false },
      scoring: { minCardsToScore: 4 },
      abilities: { lock: { onlyWhenBehind: false }, messenger: { uncoveredOnly: false }, thief: { uncoveredOnly: false } },
      deck: { reshuffleDiscard: false },
    },
  },
  {
    key: 'solo-4-puntuan',
    label: 'Solo puntúan 4 cartas',
    description: 'Para puntuar en un desafío hacen falta 4 cartas en el territorio (Word 9.1).',
    patch: { scoring: { minCardsToScore: 4 } },
  },
  {
    key: 'desafio-opcional',
    label: 'Desafío opcional',
    description: 'Al llegar a 4 cartas el jugador decide si proclama el desafío.',
    patch: { challenge: { automatic: false } },
  },
  {
    key: 'candado-4-sin-desafio',
    label: 'Candado 4.ª: sin desafío',
    description: 'Si tu 4.ª carta es un Candado, bloquea y nunca proclama desafío; solo lo abrirá otro jugador que llegue a 4 cartas allí.',
    patch: { challenge: { lockAsFourth: 'none' } },
  },
  {
    key: 'candado-4-inmediato',
    label: 'Candado 4.ª: desafío blindado',
    description: 'Versión de producción: si la carta con la que llegas al tope (la 4.ª, o la 5.ª con el desafío a 5) es un Candado que bloquea, el desafío se proclama al momento, el territorio queda bloqueado durante la ronda de respuesta y se resuelve justo antes de tu siguiente turno.',
    patch: { challenge: { lockAsFourth: 'immediate' } },
  },
  {
    key: 'desafio-forzado-ronda',
    label: 'Desafío forzado: una ronda desde quien lo provoca',
    description: 'Versión de producción: si la carta de otro jugador (su Alguacil o su Mensajero) te deja con el tope de cartas, el desafío es tuyo (cuenta para el desempate), pero la ronda de respuesta se cuenta desde quien jugó esa carta: se resuelve justo antes de su siguiente turno, y no antes del tuyo.',
    patch: { challenge: { foreignResolve: 'round' } },
  },
  {
    key: 'compensar-inicio',
    label: 'Compensar al que no empieza',
    description: 'Prueba: todos los jugadores menos el inicial empiezan con una carta más.',
    patch: { startCompensation: 1 },
  },
  {
    key: 'mano-5',
    label: 'Mano de 5',
    description: 'Feedback: repartir 5 cartas en vez de 4.',
    patch: { handSize: 5 },
  },
  {
    key: 'desafio-5',
    label: 'Desafío a 5 cartas',
    description: 'Feedback: hacen falta 5 cartas en un territorio para proclamar el desafío (y es el tope por jugador).',
    patch: { cardsPerTerritory: 5 },
  },
  {
    key: '5j-3-territorios',
    label: '5 jugadores, 3 territorios',
    description: 'Feedback: con 5 jugadores se juega con 3 territorios en mesa.',
    patch: { territoriesOnTable: { 5: 3 } },
  },
  {
    key: 'candado-libre',
    label: 'Candado sin condición',
    description: 'Word: el Candado bloquea siempre, aunque no estés en inferioridad en ese territorio.',
    patch: { abilities: { lock: { onlyWhenBehind: false } } },
  },
  {
    key: 'candado-perdiendo',
    label: 'Candado: si vas perdiendo',
    description: 'Prueba: el Candado bloquea si no vas ganando ese territorio (tu pila, con el Candado, tiene menos fuerza que la de algún rival).',
    patch: { abilities: { lock: { behindBy: 'strength' } } },
  },
  {
    key: 'candado-igualdad',
    label: 'Candado: inferioridad o igualdad',
    description: 'Prueba: el Candado también bloquea si tienes las mismas cartas en el territorio que tus rivales (no más).',
    patch: { abilities: { lock: { allowTie: true } } },
  },
  {
    key: 'candado-menos-que-alguno',
    label: 'Candado: menos cartas que algún rival',
    description: 'Prueba: basta con tener menos cartas en el territorio que uno de los rivales presentes.',
    patch: { abilities: { lock: { behindVs: 'any' } } },
  },
  {
    key: 'candado-no-delante',
    label: 'Candado: siempre que no vayas por delante',
    description:
      'Versión de producción: el Candado bloquea salvo que vayas por delante en el territorio (tienes cartas allí y más que cada uno de los demás). Bloquea también si vas segundo o si nadie tiene cartas.',
    patch: { abilities: { lock: { behindVs: 'notAhead' } } },
  },
  {
    key: 'candado-inferioridad-estricta',
    label: 'Candado: inferioridad contando el Candado',
    description: 'El Candado solo bloquea si, contándolo a él, sigues teniendo menos cartas allí que cada rival presente.',
    patch: { abilities: { lock: { behindCount: 'after' } } },
  },
  {
    key: 'cualquier-carta',
    label: 'Ladrón y Mensajero sobre cualquier carta',
    description: 'Word: el Ladrón y el Mensajero pueden elegir cualquier carta de una pila, no solo la última.',
    patch: { abilities: { messenger: { uncoveredOnly: false }, thief: { uncoveredOnly: false } } },
  },
  {
    key: 'mensajero-cualquier-valor',
    label: 'Mensajero mueve cualquier valor',
    description: 'Prueba: el Mensajero puede mover cartas de valor 1, 2 o 3.',
    patch: { abilities: { messenger: { maxValue: 3 } } },
  },
  {
    key: 'mensajero-libre',
    label: 'Mensajero: carta tuya a cualquier territorio',
    description: 'Versión de producción: el Mensajero mueve la última carta de una pila tuya, valga lo que valga, a cualquier otro territorio que no esté bloqueado (no tiene por qué ser el territorio donde lo jugaste). No mueve cartas de rivales.',
    patch: { abilities: { messenger: { ownOnly: true, maxValue: 3, destination: 'any' } } },
  },
  {
    key: 'ojeador-sin-carta-extra',
    label: 'Ojeador: sin carta extra',
    description: 'Aclaración del autor: la carta con la que te quedas es tu robo de ese turno, así que no robas otra y tu mano no crece.',
    patch: { abilities: { scout: { replacesDraw: true } } },
  },
  {
    key: 'candado-jugable-en-superioridad',
    label: 'Candado jugable en superioridad',
    description: 'El Candado se puede jugar aunque tengas más cartas que nadie en ese territorio (no bloquea: queda como carta de 1 punto).',
    patch: { abilities: { lock: { playableWhenAhead: true } } },
  },
  {
    key: 'mensajero-propio',
    label: 'Mensajero solo propias',
    description: 'Texto impreso: el Mensajero solo mueve cartas tuyas (de valor 1).',
    patch: { abilities: { messenger: { ownOnly: true } } },
  },
  {
    key: 'ojeador-fondo',
    label: 'Ojeador al fondo',
    description: 'Texto impreso: la carta no elegida va al fondo del mazo en lugar de descartarse.',
    patch: { abilities: { scout: { rest: 'bottom' } } },
  },
  {
    key: 'candado-permanente',
    label: 'Candado hasta que lo quiten',
    description: 'Prueba: el Candado bloquea el territorio hasta que un Ladrón lo descarte o un Mensajero lo mueva a otro territorio (son las únicas cartas que pueden tocarlo).',
    patch: { abilities: { lock: { duration: 'untilRemoved' } } },
  },
  {
    key: 'candado-1-turno',
    label: 'Candado de 1 turno',
    description: 'Texto impreso: el Candado bloquea solo durante el turno del jugador siguiente.',
    patch: { abilities: { lock: { duration: 'nextTurn' } } },
  },
  {
    key: 'habilidades-opcionales',
    label: 'Habilidades opcionales',
    description: 'Quien juega la carta decide si aplica su habilidad.',
    patch: { abilities: { mandatory: false } },
  },
  {
    key: 'sin-rebarajar',
    label: 'Sin rebarajar',
    description: 'Al agotarse el mazo no se rebarajan los descartes.',
    patch: { deck: { reshuffleDiscard: false } },
  },
  {
    key: 'ganar-3',
    label: 'Ganar con 3 territorios',
    description: 'Feedback: la partida se gana con 3 territorios.',
    patch: { territoriesToWin: 3 },
  },
  {
    key: 'ganar-4',
    label: 'Ganar con 4 territorios',
    description: 'Versión de producción (decisión abierta): la partida se gana con 4 territorios en lugar de 3. Con canje, los puntos canjeados cuentan igual.',
    patch: { territoriesToWin: 4 },
  },
  {
    key: 'territorios-jugadores',
    label: 'Un territorio por jugador',
    description: 'Prueba: en mesa hay tantos territorios como jugadores (uno menos que en el reglamento).',
    patch: { territoriesOnTable: { 2: 2, 3: 3, 4: 4, 5: 5 } },
  },
  {
    key: 'tres-territorios',
    label: 'Siempre 3 territorios',
    description: 'Prueba (feedback): en mesa hay siempre 3 territorios, sea cual sea el número de jugadores.',
    patch: { territoriesOnTable: { 2: 3, 3: 3, 4: 3, 5: 3 } },
  },
  {
    key: 'territorios-max-3',
    label: 'Territorios: uno por jugador, máximo 3',
    description: 'Prueba: en mesa hay tantos territorios como jugadores, con un máximo de 3 (2 con dos jugadores).',
    patch: { territoriesOnTable: { 2: 2, 3: 3, 4: 3, 5: 3 } },
  },
  {
    key: 'territorios-dobles',
    label: '20 cartas de territorio y canje con carta',
    description: 'Versión de producción: el mazo de territorios lleva dos cartas de cada uno de los 10 territorios (20 en total), así que pueden coincidir dos iguales. Con el canje en el turno, quien canjea sus puntos coge la carta de arriba del mazo de territorios y se la queda; si no quedan cartas, el canje cuenta igual.',
    patch: { territoryCopies: 2, victory: { exchangeTakesTerritory: true } },
  },
  {
    key: 'desafio-3',
    label: 'Desafío a 3 cartas',
    description: 'Prueba: bastan 3 cartas en un territorio para proclamar el desafío (y es el tope por jugador).',
    patch: { cardsPerTerritory: 3 },
  },
  {
    key: 'consuelo-roba',
    label: 'Consuelo: el que pierde roba',
    description: 'Prueba: cada jugador que pierde un desafío en el que tenía cartas roba 1 carta.',
    patch: { challenge: { loserDraws: 1 } },
  },
  {
    key: 'respuesta-doble',
    label: 'Dos turnos de respuesta',
    description: 'Prueba: cada rival tiene 2 turnos para responder a un desafío en vez de 1.',
    patch: { challenge: { responseRounds: 2 } },
  },
  {
    key: 'dos-bonos',
    label: 'Solo dos bonos',
    description: 'Prueba: solo quedan el equilibrio perfecto (+5) y todo del color del territorio (+3); desaparecen monocolor no local y mayoría local.',
    patch: { scoring: { bonus: { monoOther: 0, localMajority: 0 } } },
  },
  {
    key: 'bonos-color-altos',
    label: 'Bonos de color más altos',
    description: 'Prueba: todo del color del territorio vale +4 y monocolor no local +3 (el equilibrio sigue en +5).',
    patch: { scoring: { bonus: { allLocal: 4, monoOther: 3 } } },
  },
  {
    key: 'bono-desde-2-cartas',
    label: 'Bonos desde 2 cartas',
    description: 'Una pila de una sola carta no tiene bono.',
    patch: { scoring: { bonusMinCards: 2 } },
  },
  {
    key: 'victoria-puntos',
    label: 'Victoria a 40 puntos',
    description: 'Feedback: gana quien llegue a 40 puntos. Al resolverse un desafío cada jugador suma la fuerza de su pila, y el ganador 3 más.',
    patch: { victory: { mode: 'points', points: 40 } },
  },
  {
    key: 'victoria-canje',
    label: '3 territorios con canje',
    description: 'Feedback: gana quien llegue a 3 territorios; cada 15 puntos acumulados cuentan como un territorio.',
    patch: { territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 15 } },
  },
  {
    key: 'canje-todos-suman',
    label: 'Canje: todos suman su pila',
    description: 'Propuesta del autor: se gana con 3 territorios y cada 15 puntos cuentan como uno. En cada desafío todos los que tienen cartas suman la fuerza de su pila; el ganador, además, se lleva el territorio (sin puntos extra).',
    patch: { territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 15 }, points: { strength: 'all', winnerBonus: 0, secondBonus: 0 } },
  },
  {
    key: 'canje-rivales-suman',
    label: 'Canje: suman los que no ganan',
    description: 'Versión de producción: se gana con 3 territorios y cada 15 puntos cuentan como uno. En cada desafío el ganador se lleva el territorio y no suma puntos; todos los demás con cartas allí suman la fuerza de su pila.',
    patch: { territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 15 }, points: { strength: 'losers', winnerBonus: 0, secondBonus: 0 } },
  },
  {
    key: 'canje-en-turno',
    label: 'Canje: se hace en tu turno',
    description: 'Versión de producción: los puntos no cuentan solos. En tu turno, además de jugar tu carta, puedes canjear los puntos del canje por un territorio (si llegas a la meta, ganas en ese momento). Solo tiene efecto con el canje activo.',
    patch: { victory: { exchangeTiming: 'turn' } },
  },
  {
    key: 'final-desafios-abiertos',
    label: 'Final: se resuelven los desafíos abiertos',
    description: 'Versión de producción: si alguien llega a la meta mientras hay otros desafíos proclamados, la partida sigue hasta que se resuelvan. Entonces gana quien tenga más territorios; a igualdad, quien tenga más puntos sin canjear, y si sigue el empate, quien llegó primero a la meta.',
    patch: { victory: { finishOpenChallenges: true } },
  },
  {
    key: 'canje-final-automatico',
    label: 'Final: canje automático de puntos',
    description: 'Versión de producción (a prueba): cuando la partida termina, quien tenga puntos suficientes sin canjear los canjea automáticamente por territorios. Después gana quien tenga más territorios; a igualdad, quien tenga más puntos, y si sigue el empate, quien llegó primero a la meta. Solo tiene efecto con el canje en el turno.',
    patch: { victory: { finalExchange: true } },
  },
  {
    key: 'final-recuento',
    label: 'Final: recuento de la mesa',
    description: 'Versión de producción: en cuanto alguien llega a la meta (ganando un desafío o canjeando puntos) la partida termina con un recuento. Los desafíos abiertos se resuelven en el acto, con sus bonos; en los territorios sin desafío nadie conquista y cada jugador suma el valor de sus cartas, sin bonos; y quien llegue así a los puntos del canje los canjea solo por un territorio. Gana quien tenga más territorios; a igualdad, quien tenga más puntos, y si sigue el empate, quien llegó primero a la meta. Si la partida acaba de otro modo (bloqueo o límite de turnos) no hay recuento. Sustituye a las otras dos reglas del final.',
    patch: { victory: { settleTable: true } },
  },
  {
    key: 'canje-a-20',
    label: 'Canje a 20 puntos',
    description: 'Con el canje: hacen falta 20 puntos (en lugar de 15) para que cuenten como un territorio. Pensado para el desafío a 5 cartas, donde las pilas valen más.',
    patch: { victory: { exchange: 20 } },
  },
  {
    key: 'retirada-mano',
    label: 'Retirada: recoger las cartas',
    description: 'Prueba: en lugar de jugar una carta puedes retirarte de un territorio donde tengas 2 o más cartas y recogerlas a tu mano.',
    patch: { withdraw: { mode: 'hand', minCards: 2 } },
  },
  {
    key: 'retirada-canje',
    label: 'Retirada: fichas que valen un territorio',
    description: 'Prueba: en lugar de jugar una carta puedes retirarte de un territorio donde tengas 2 o más cartas; las descartas y ganas 1 punto por carta. Cada 6 puntos cuentan como un territorio.',
    patch: { withdraw: { mode: 'points', minCards: 2, points: 'cards' }, victory: { mode: 'hybrid', exchange: 6 }, points: { strength: 'none', winnerBonus: 0 } },
  },
  {
    key: 'retirada-todo-o-nada',
    label: 'Puntos: todo o nada, con retirada',
    description: 'Prueba: se juega a 30 puntos. Al resolverse un desafío solo puntúa el ganador (su fuerza + 3). Antes de eso, quien tenga 2 o más cartas puede retirarse y llevarse la mitad de la fuerza de su pila.',
    patch: { withdraw: { mode: 'points', minCards: 2, points: 'half' }, victory: { mode: 'points', points: 30 }, points: { strength: 'winner', winnerBonus: 3 } },
  },
  {
    key: 'retirada-canje-fuerza',
    label: 'Canje con retirada',
    description: 'Prueba: 3 territorios para ganar y cada 15 puntos cuentan como uno. Solo puntúa el ganador de cada desafío; quien se retira a tiempo (2 o más cartas) se lleva la mitad de la fuerza de su pila.',
    patch: {
      territoriesToWin: 3,
      withdraw: { mode: 'points', minCards: 2, points: 'half' },
      victory: { mode: 'hybrid', exchange: 15 },
      points: { strength: 'winner', winnerBonus: 3 },
    },
  },
  {
    key: 'dos-jugadores-desafio-5',
    label: 'Con 2 jugadores, desafío a 5 cartas',
    description: 'Ajuste: en partidas de 2 jugadores hacen falta 5 cartas para proclamar el desafío. Compensa que quien proclama tiene enfrente a un único rival con toda la respuesta para él.',
    patch: { twoPlayers: { cardsPerTerritory: 5 } },
  },
  {
    key: 'dos-jugadores-una-carta',
    label: 'Con 2 jugadores, respuesta con una carta',
    description: 'Ajuste: en partidas de 2 jugadores no se aplica la respuesta con dos cartas; el rival responde con una sola.',
    patch: { twoPlayers: { responseCards: 1 } },
  },
  {
    key: 'respuesta-dos-cartas',
    label: 'Respuesta con dos cartas',
    description: 'Prueba: quien responde a un desafío rival puede jugar en su turno dos cartas en lugar de una, las dos en el territorio desafiado. Roba dos. No hace falta llevar la cuenta de turnos.',
    patch: { challenge: { responseCards: 2 } },
  },
  {
    key: 'carta-tapada',
    label: 'Carta tapada',
    description: 'Prueba: puedes jugar una carta boca abajo sin enseñarla (una por territorio). No activa su habilidad y se descubre al resolver el desafío, donde puntúa con normalidad. Ladrón y Mensajero pueden llevársela a ciegas.',
    patch: { hidden: { enabled: true, maxPerPile: 1, protected: false } },
  },
  {
    key: 'carta-tapada-vale-1',
    label: 'Carta tapada que vale 1 punto',
    description: 'Propuesta del autor: puedes jugar cualquier carta boca abajo (una por territorio). No activa su habilidad y vale siempre 1 punto flexible, sea la carta que sea. Ladrón y Mensajero pueden llevársela a ciegas.',
    patch: { hidden: { enabled: true, maxPerPile: 1, protected: false, worth: 'flat', flatPoints: 1 } },
  },
  {
    key: 'tapadas-sin-limite',
    label: 'Cartas tapadas sin límite',
    description: 'Versión de producción: puedes jugar tantas cartas tapadas como quieras en un mismo territorio, no solo una. Solo tiene efecto con las cartas tapadas activas.',
    patch: { hidden: { maxPerPile: 99 } },
  },
  {
    key: 'tapadas-sin-mirar',
    label: 'Cartas tapadas: nadie las mira',
    description: 'Versión de producción: una vez jugada una carta tapada, nadie puede mirarla, tampoco su dueño, que tiene que acordarse de cuál es. La interfaz le enseña el reverso, como a los demás, hasta que la carta se descubre o sale de la mesa. Solo tiene efecto con las cartas tapadas activas.',
    patch: { hidden: { ownerCanLook: false } },
  },
  {
    key: 'carta-tapada-protegida',
    label: 'Carta tapada y protegida',
    description: 'Prueba: como «Carta tapada», pero una carta tapada no puede ser objetivo de ninguna habilidad.',
    patch: { hidden: { enabled: true, maxPerPile: 1, protected: true } },
  },
  {
    key: 'segundo-puntua',
    label: 'El segundo también gana algo',
    description: 'Prueba: 3 territorios para ganar y cada 12 puntos cuentan como uno. El ganador de un desafío no suma puntos (ya se lleva el territorio); el segundo suma 4.',
    patch: { territoriesToWin: 3, victory: { mode: 'hybrid', exchange: 12 }, points: { strength: 'none', winnerBonus: 0, secondBonus: 4 } },
  },
  {
    key: 'carta-volteador',
    label: 'Carta nueva: Volteador',
    description: 'Feedback: añade 4 Volteadores. Pone boca abajo (o boca arriba) la última carta de otra pila: boca abajo vale 1 punto flexible y no tiene habilidad.',
    patch: { deck: { copies: { 'toledo-trickster': 2, 'albayzin-trickster': 2 } } },
  },
  {
    key: 'carta-alguacil',
    label: 'Carta nueva: Alguacil',
    description: 'Feedback: añade 4 Alguaciles. Elige la última carta de la pila de un rival, de valor 1: ese rival debe moverla a otro territorio legal; si no puede, se descarta.',
    patch: { deck: { copies: { 'toledo-bailiff': 2, 'alhambra-bailiff': 2 } } },
  },
  {
    key: 'carta-heraldo',
    label: 'Carta nueva: Heraldo',
    description: 'Feedback: añade 4 Heraldos. Si con él llegas a 4 cartas, el desafío se resuelve al final del turno del jugador siguiente.',
    patch: { deck: { copies: { 'toledo-herald': 2, 'nasrid-herald': 2 } } },
  },
  {
    key: 'mazo-12-interaccion',
    label: 'Mazo: 12 Ladrones y 12 Mensajeros',
    description: 'Prueba: 6 copias de cada Ladrón y de cada Mensajero en lugar de 4 (8 cartas más; mazo de 70).',
    patch: { deck: { copies: { 'toledo-cutpurse': 6, 'albayzin-shadow': 6, 'toledo-emissary': 6, 'sacromonte-guide': 6 } } },
  },
  {
    key: 'mazo-sin-treses',
    label: 'Mazo: sin cartas de 3 puntos puras',
    description: 'Prueba: se retiran Toledo Steelmaster y Warden of the Alhambra (4 cartas menos).',
    patch: { deck: { copies: { 'toledo-steelmaster': 0, 'warden-of-the-alhambra': 0 } } },
  },
  {
    key: 'mazo-menos-fuertes',
    label: 'Mazo: menos cartas fuertes',
    description: 'Prueba: sin las cartas de 3 puntos puras y con 2 copias (en vez de 4) de Damascene Forge y de Albaicín Silk Guild (8 cartas menos; mazo de 54).',
    patch: { deck: { copies: { 'toledo-steelmaster': 0, 'warden-of-the-alhambra': 0, 'damascene-forge': 2, 'silk-guild': 2 } } },
  },
  {
    key: 'mazo-produccion',
    label: 'Mazo de la versión de producción',
    description: 'Baraja del autor para la versión de producción (se aplica sobre «12 Ladrones y 12 Mensajeros» y «menos cartas fuertes»): 5 Ojeadores de cada ciudad, 5 Ladrones de cada ciudad, 6 Mensajeros de cada ciudad, 2 Damascene Forge, 2 Albaicín Silk Guild, 1 Toledo Steelmaster y 1 Warden of the Alhambra, y sin el Royal Interpreter (mazo de 68 con Volteadores y Alguaciles: el mismo que la baraja impresa).',
    patch: {
      deck: {
        copies: {
          'tagus-lookout': 5,
          'mirador-lookout': 5,
          'toledo-cutpurse': 5,
          'albayzin-shadow': 5,
          'toledo-emissary': 6,
          'sacromonte-guide': 6,
          'damascene-forge': 2,
          'silk-guild': 2,
          'toledo-steelmaster': 1,
          'warden-of-the-alhambra': 1,
          'royal-interpreter': 0, // retirado por el autor (17-12-2026): tampoco está en la baraja impresa
        },
      },
    },
  },
  {
    key: 'volteador-vale-0',
    label: 'Volteador: la carta volteada vale 0',
    description: 'Prueba: una carta puesta boca abajo por un Volteador no vale ningún punto (en lugar de 1 flexible). Solo tiene efecto con los Volteadores en el mazo.',
    patch: { abilities: { flip: { faceDownPoints: 0 } } },
  },
  {
    key: 'volteador-cualquier-carta',
    label: 'Volteador: cualquier carta de la pila',
    description: 'Prueba: el Volteador puede dar la vuelta a cualquier carta de una pila, no solo a la última.',
    patch: { abilities: { flip: { uncoveredOnly: false } } },
  },
  {
    key: 'alguacil-cualquier-valor',
    label: 'Alguacil: carta de cualquier valor',
    description: 'Versión de producción: el Alguacil puede desterrar la última carta de una pila rival valga lo que valga, no solo las de valor 1.',
    patch: { abilities: { exile: { maxValue: 3 } } },
  },
  {
    key: 'bonos-por-cartas',
    label: 'Bonos por cartas',
    description: 'B, C y D se evalúan por el color dominante de cada carta en lugar de por puntos.',
    patch: { scoring: { colorMode: 'cards' } },
  },
];

/**
 * Combinación recomendada en docs/matriz-final.md: un territorio por jugador (máximo 3), dos turnos de
 * respuesta, Mensajero de cualquier valor y solo dos bonos.
 */
export const PROPOSAL: readonly string[] = ['territorios-max-3', 'respuesta-doble', 'mensajero-cualquier-valor', 'dos-bonos'];

/** La misma con la carta tapada y protegida: la que más lucha da, a cambio de una mecánica nueva. */
export const PROPOSAL_BLUFF: readonly string[] = [...PROPOSAL, 'carta-tapada-protegida'];

/** Reglas comunes a las tres alternativas finales de docs/alternativas-finales.md. */
const FINAL_BASE: readonly string[] = ['territorios-max-3', 'mensajero-cualquier-valor', 'dos-bonos', 'candado-igualdad'];

/**
 * El juego tal como lo describió el autor el 16-12-2026: desafío a 5, un turno de respuesta, canje a 20,
 * carta tapada que vale 1 flexible, Volteador (la volteada vale 1 flexible), Alguacil, y Candado en
 * igualdad y de un solo turno. Con el mazo de las alternativas finales.
 */
export const AUTHOR_GAME: readonly string[] = [
  ...FINAL_BASE,
  'candado-1-turno',
  'desafio-5',
  'canje-todos-suman',
  'canje-a-20',
  'carta-tapada-vale-1',
  'carta-volteador',
  'carta-alguacil',
  'mazo-12-interaccion',
  'mazo-menos-fuertes',
];

/**
 * Versión de producción, tal como la fijó el autor el 16-12-2026 y la cerró el 17-12-2026 para el reglamento
 * impreso. Es su juego con un cambio: en cada desafío el ganador no suma puntos (ya se lleva el territorio);
 * solo suman los demás. Y el canje no es automático: se hace en el turno propio, además de jugar carta, y quien
 * canjea coge una carta del mazo de territorios, que lleva 20 cartas: dos de cada territorio
 * (`territorios-dobles`).
 *
 * El Candado bloquea siempre que quien lo juega no vaya por delante en ese territorio, también si va segundo o
 * si nadie tiene cartas allí (`candado-no-delante`, corrección del autor del 17-12-2026); yendo por delante no se
 * puede jugar boca arriba. Dura una ronda entera (hasta que vuelve a tocarle a quien lo jugó); si es la carta con la que se
 * llega al tope, el desafío se proclama al momento y la ronda de respuesta se juega con el territorio bloqueado
 * (`candado-4-inmediato`). El Mensajero mueve una carta propia a cualquier territorio, el Ojeador no da carta
 * extra y el Alguacil destierra la última carta de una pila rival valga lo que valga; si con ella ese rival
 * llega al tope, el desafío es suyo pero se resuelve una ronda después, antes del siguiente turno de quien jugó
 * el Alguacil (`desafio-forzado-ronda`).
 *
 * Se pueden jugar varias cartas tapadas en un mismo territorio y, una vez jugadas, nadie las mira, tampoco su
 * dueño (`tapadas-sin-mirar`). Si alguien llega a la meta, la partida termina con un recuento de la mesa
 * (`final-recuento`). La baraja es la del autor (`mazo-produccion`, 68 cartas, sin el Royal Interpreter).
 * Las decisiones aún abiertas están en `PRODUCTION_OPEN`.
 */
const PRODUCTION_CORE: readonly string[] = [
  ...FINAL_BASE,
  'mensajero-libre',
  'ojeador-sin-carta-extra',
  'desafio-5',
  'canje-rivales-suman',
  'canje-a-20',
  'canje-en-turno',
  'carta-tapada-vale-1',
  'tapadas-sin-limite',
  'tapadas-sin-mirar',
  'carta-volteador',
  'carta-alguacil',
  'alguacil-cualquier-valor',
  'candado-4-inmediato',
  'candado-no-delante',
  'desafio-forzado-ronda',
  'territorios-dobles',
  'mazo-12-interaccion',
  'mazo-menos-fuertes',
  'mazo-produccion',
  // El final de la partida (autor, 16-12-2026; fijo desde el 18-12-2026): al llegar alguien a la meta, recuento
  // de la mesa. Las otras dos reglas del final quedan por debajo del recuento, que manda.
  'final-recuento',
  'final-desafios-abiertos',
  'canje-final-automatico',
];

/**
 * Decisiones que la versión de producción deja abiertas: cada una se activa con una variante.
 * Las marcadas `byDefault` vienen activadas al cargar la versión de producción.
 */
export const PRODUCTION_OPEN: readonly { label: string; variant: string; off: string; on: string; byDefault?: boolean }[] = [
  { label: 'Cartas en la mano', variant: 'mano-5', off: '4', on: '5' },
  { label: 'Territorios para ganar', variant: 'ganar-4', off: '3', on: '4' },
];

/** Lo que carga el botón «Versión de producción»: las reglas fijas y las opciones que vienen activadas. */
export const PRODUCTION: readonly string[] = [...PRODUCTION_CORE, ...PRODUCTION_OPEN.filter((o) => o.byDefault).map((o) => o.variant)];

/** ¿Estas variantes son la versión de producción (con cualquier combinación de sus opciones)? */
export function isProduction(variants: readonly string[]): boolean {
  return PRODUCTION_CORE.every((k) => variants.includes(k));
}

/** Las tres alternativas finales: juegos completos, con reglas y mazo cerrados, para probar en mesa. */
export const FINALS: readonly { key: string; label: string; summary: string; variants: readonly string[] }[] = [
  {
    key: 'A',
    label: 'Alternativa A · Faroles',
    summary: 'Desafío a 4, dos turnos de respuesta, carta tapada. Se gana con 2 territorios.',
    variants: [...FINAL_BASE, 'respuesta-doble', 'dos-jugadores-desafio-5', 'carta-tapada', 'carta-volteador', 'volteador-vale-0', 'mazo-12-interaccion', 'mazo-menos-fuertes'],
  },
  {
    key: 'B',
    label: 'Alternativa B · La del autor, afinada',
    summary: 'Desafío a 5, un turno de respuesta con dos cartas, canje a 20, carta tapada, Volteador y Alguacil.',
    variants: [
      ...FINAL_BASE,
      'desafio-5',
      'respuesta-dos-cartas',
      'dos-jugadores-una-carta',
      'canje-todos-suman',
      'canje-a-20',
      'carta-tapada',
      'carta-volteador',
      'volteador-vale-0',
      'carta-alguacil',
      'mazo-12-interaccion',
      'mazo-menos-fuertes',
    ],
  },
  {
    key: 'C',
    label: 'Alternativa C · Equilibrada con canje',
    summary: 'Desafío a 4, dos turnos de respuesta, canje a 15, todo a la vista.',
    variants: [...FINAL_BASE, 'respuesta-doble', 'dos-jugadores-desafio-5', 'canje-todos-suman', 'carta-volteador', 'volteador-vale-0', 'mazo-12-interaccion', 'mazo-menos-fuertes'],
  },
];

/** Agrupación de las variantes para mostrarlas en la interfaz. */
export const VARIANT_GROUPS: readonly { label: string; keys: readonly string[] }[] = [
  { label: 'Mesa y mano', keys: ['tres-territorios', 'territorios-max-3', 'territorios-jugadores', '5j-3-territorios', 'territorios-dobles', 'mano-5', 'compensar-inicio', 'desafio-3', 'desafio-5', 'ganar-3', 'ganar-4'] },
  { label: 'Formas de ganar', keys: ['victoria-puntos', 'victoria-canje', 'canje-todos-suman', 'canje-rivales-suman', 'canje-a-20', 'canje-en-turno', 'final-desafios-abiertos', 'canje-final-automatico', 'final-recuento', 'segundo-puntua'] },
  { label: 'Retirada', keys: ['retirada-mano', 'retirada-canje', 'retirada-todo-o-nada', 'retirada-canje-fuerza'] },
  { label: 'Faroles', keys: ['carta-tapada', 'carta-tapada-vale-1', 'tapadas-sin-limite', 'tapadas-sin-mirar', 'carta-tapada-protegida'] },
  { label: 'Cartas nuevas', keys: ['carta-volteador', 'volteador-vale-0', 'volteador-cualquier-carta', 'carta-alguacil', 'alguacil-cualquier-valor', 'carta-heraldo'] },
  { label: 'Composición del mazo', keys: ['mazo-12-interaccion', 'mazo-sin-treses', 'mazo-menos-fuertes', 'mazo-produccion'] },
  { label: 'Desafíos y puntuación', keys: ['consuelo-roba', 'respuesta-doble', 'respuesta-dos-cartas', 'desafio-forzado-ronda', 'dos-jugadores-desafio-5', 'dos-jugadores-una-carta', 'dos-bonos', 'bonos-color-altos', 'bono-desde-2-cartas', 'bonos-por-cartas', 'solo-4-puntuan', 'desafio-opcional'] },
  {
    label: 'Habilidades',
    keys: [
      'cualquier-carta',
      'mensajero-cualquier-valor',
      'mensajero-propio',
      'mensajero-libre',
      'ojeador-sin-carta-extra',
      'ojeador-fondo',
      'habilidades-opcionales',
      'candado-libre',
      'candado-jugable-en-superioridad',
      'candado-igualdad',
      'candado-perdiendo',
      'candado-menos-que-alguno',
      'candado-no-delante',
      'candado-inferioridad-estricta',
      'candado-1-turno',
      'candado-permanente',
      'candado-4-sin-desafio',
      'candado-4-inmediato',
    ],
  },
  { label: 'Reglamento sin aclaraciones', keys: ['word-literal', 'sin-rebarajar'] },
];

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, patch: unknown): T {
  if (!isObject(base) || !isObject(patch)) return (patch === undefined ? base : patch) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    out[k] = isObject(v) && isObject(out[k]) ? deepMerge(out[k], v) : v;
  }
  return out as T;
}

/** Aplica uno o varios parches sobre una configuración (no la modifica). */
export function withRules(base: RuleConfig, ...patches: RulePatch[]): RuleConfig {
  let cfg = structuredClone(base);
  for (const p of patches) cfg = deepMerge(cfg, p);
  return cfg;
}

export function variantByKey(key: string): Variant {
  const v = VARIANTS.find((x) => x.key === key);
  if (!v) throw new Error(`Variante desconocida: ${key}. Disponibles: ${VARIANTS.map((x) => x.key).join(', ')}`);
  return v;
}

/** Construye una configuración a partir de claves de variante: "mano-5+solo-destapadas". */
export function configFromVariants(keys: readonly string[], base: RuleConfig = OFFICIAL): RuleConfig {
  const active = keys.filter((k) => k && k !== 'oficial');
  const cfg = withRules(base, ...active.map((k) => variantByKey(k).patch));
  cfg.name = active.length ? active.join('+') : base.name;
  return cfg;
}

/** Fija un valor por ruta: setPath(cfg, "scoring.bonus.balance", 3). */
export function setPath(cfg: RuleConfig, path: string, raw: string): void {
  const parts = path.split('.');
  let obj: Record<string, unknown> = cfg as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i++) {
    const next = obj[parts[i]];
    if (!isObject(next)) throw new Error(`Ruta de regla inexistente: ${path}`);
    obj = next;
  }
  const leaf = parts[parts.length - 1];
  const current = obj[leaf];
  if (current === undefined && !/^(deck\.copies|territoriesOnTable)\./.test(path)) {
    throw new Error(`Ruta de regla inexistente: ${path}`);
  }
  let value: unknown = raw;
  if (raw === 'true') value = true;
  else if (raw === 'false') value = false;
  else if (raw !== '' && !Number.isNaN(Number(raw))) value = Number(raw);
  if (current !== undefined && typeof current !== typeof value) {
    throw new Error(`Tipo incorrecto para ${path}: se esperaba ${typeof current}`);
  }
  obj[leaf] = value;
}

/**
 * Comprueba que la configuración es jugable. Devuelve la lista de problemas (vacía si es válida), en español salvo
 * que se pase otra forma de elegir el texto (la interfaz, según su idioma).
 */
export function validateConfig(cfg: RuleConfig, numPlayers: number, tr: (es: string, en: string) => string = (es) => es): string[] {
  const errs: string[] = [];
  if (numPlayers < 2 || numPlayers > 5) errs.push(tr('El número de jugadores debe estar entre 2 y 5.', 'The number of players must be between 2 and 5.'));
  if (cfg.teams && numPlayers % 2 !== 0) errs.push(tr('El duelo por equipos exige un número par de jugadores.', 'Team play needs an even number of players.'));
  if (cfg.handSize < 1) errs.push(tr('La mano inicial debe tener al menos 1 carta.', 'The starting hand must have at least 1 card.'));
  if (cfg.cardsPerTerritory < 1) errs.push(tr('cardsPerTerritory debe ser al menos 1.', 'cardsPerTerritory must be at least 1.'));
  if (cfg.maxPlayersPerTerritory < 1) errs.push(tr('maxPlayersPerTerritory debe ser al menos 1.', 'maxPlayersPerTerritory must be at least 1.'));
  if (cfg.territoriesToWin < 1) errs.push(tr('territoriesToWin debe ser al menos 1.', 'territoriesToWin must be at least 1.'));
  if (!Number.isInteger(cfg.territoryCopies) || cfg.territoryCopies < 1) errs.push(tr('territoryCopies debe ser un entero positivo.', 'territoryCopies must be a positive whole number.'));
  // En mesa no caben más territorios que cartas tiene el mazo de territorios: 10 por cada copia.
  const onTable = cfg.territoriesOnTable[numPlayers];
  if (!onTable || onTable < 1 || onTable > TERRITORIES.length * Math.max(1, cfg.territoryCopies)) errs.push(tr(`Territorios en mesa no válidos para ${numPlayers} jugadores.`, `Invalid number of territories on the table for ${numPlayers} players.`));
  if (cfg.abilities.scout.look < 1) errs.push(tr('El Ojeador debe mirar al menos 1 carta.', 'The Scout must look at 1 card or more.'));
  if (cfg.victory.mode !== 'territories' && cfg.victory.points < 1) errs.push(tr('La meta de puntos debe ser positiva.', 'The points goal must be positive.'));
  if (cfg.victory.mode === 'hybrid' && cfg.victory.exchange < 1) errs.push(tr('El canje de puntos debe ser positivo.', 'The points exchange must be positive.'));
  if (Object.values(cfg.deck.copies).some((c) => !Number.isInteger(c) || c < 0)) errs.push(tr('El número de copias de cada carta debe ser un entero no negativo.', 'The number of copies of each card must be a non-negative whole number.'));
  return errs;
}
