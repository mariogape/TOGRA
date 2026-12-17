import { describe, expect, it } from 'vitest';
import { applyAction, createGame, legalActions, outcome, rewards } from '../src/engine/index.ts';
import { AUTHOR_GAME, FINALS, OFFICIAL, PRODUCTION, PRODUCTION_OPEN, PROPOSAL, PROPOSAL_BLUFF, VARIANTS, configForPlayers, VARIANT_GROUPS, configFromVariants, setPath, validateConfig, withRules } from '../src/rules/config.ts';
import { blankGame, canPlay, eventsOf, give, keep, pileKeys, place, play, rules, stackDeck, typeKey } from './helpers.ts';

describe('configuración de reglas', () => {
  it('la configuración oficial recoge el Word y las aclaraciones del autor', () => {
    expect(OFFICIAL.handSize).toBe(4);
    expect(OFFICIAL.cardsPerTerritory).toBe(4);
    expect(OFFICIAL.maxPlayersPerTerritory).toBe(4);
    expect(OFFICIAL.territoriesToWin).toBe(2);
    expect(OFFICIAL.territoriesOnTable).toEqual({ 2: 3, 3: 4, 4: 5, 5: 6 });
    expect(OFFICIAL.scoring.bonus).toEqual({ balance: 5, allLocal: 3, monoOther: 2, localMajority: 1 });
    expect(OFFICIAL.scoring.minCardsToScore).toBe(1);
    expect(OFFICIAL.challenge.automatic).toBe(true);
    expect(OFFICIAL.challenge.onForeignMove).toBe(true);
    expect(OFFICIAL.abilities.mandatory).toBe(true);
    expect(OFFICIAL.abilities.lock.onlyWhenBehind).toBe(true);
    expect(OFFICIAL.abilities.lock.playableWhenAhead).toBe(false);
    expect(OFFICIAL.abilities.messenger.maxValue).toBe(1);
    expect(OFFICIAL.victory.mode).toBe('territories');
    expect(OFFICIAL.deck.reshuffleDiscard).toBe(true);
    // Las reglas de la versión de producción entran como parámetros que el reglamento oficial deja como estaban.
    expect(OFFICIAL.challenge.foreignResolve).toBe('owner');
    expect(OFFICIAL.challenge.lockAsFourth).toBe('onExpiry');
    expect(OFFICIAL.territoryCopies).toBe(1);
    expect(OFFICIAL.victory.exchangeTakesTerritory).toBe(false);
    expect(OFFICIAL.hidden.ownerCanLook).toBe(true);
  });

  it('withRules no modifica la configuración base', () => {
    const cfg = withRules(OFFICIAL, { handSize: 5, scoring: { bonus: { balance: 3 } } });
    expect(cfg.handSize).toBe(5);
    expect(cfg.scoring.bonus).toEqual({ balance: 3, allLocal: 3, monoOther: 2, localMajority: 1 });
    expect(OFFICIAL.handSize).toBe(4);
    expect(OFFICIAL.scoring.bonus.balance).toBe(5);
  });

  it('las variantes se combinan por clave', () => {
    const cfg = configFromVariants(['mano-5', 'cualquier-carta']);
    expect(cfg.handSize).toBe(5);
    expect(cfg.abilities.thief.uncoveredOnly).toBe(false);
    expect(cfg.name).toBe('mano-5+cualquier-carta');
    expect(() => configFromVariants(['no-existe'])).toThrow();
  });

  it('setPath cambia un valor por ruta y valida tipo y existencia', () => {
    const cfg = withRules(OFFICIAL);
    setPath(cfg, 'scoring.bonus.balance', '3');
    setPath(cfg, 'abilities.mandatory', 'false');
    setPath(cfg, 'deck.copies.toledo-cutpurse', '2');
    expect(cfg.scoring.bonus.balance).toBe(3);
    expect(cfg.abilities.mandatory).toBe(false);
    expect(cfg.deck.copies['toledo-cutpurse']).toBe(2);
    expect(() => setPath(cfg, 'scoring.noExiste', '1')).toThrow();
    expect(() => setPath(cfg, 'handSize', 'true')).toThrow();
  });

  it('cada variante tiene clave única y aparece en un solo grupo de la interfaz', () => {
    const keys = VARIANTS.map((v) => v.key);
    expect(new Set(keys).size).toBe(keys.length);
    const grouped = VARIANT_GROUPS.flatMap((g) => g.keys);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect(grouped.slice().sort()).toEqual(keys.slice().sort());
  });

  it('las combinaciones recomendadas son variantes existentes y jugables', () => {
    const cfg = configFromVariants(PROPOSAL);
    expect(cfg.territoriesOnTable).toEqual({ 2: 2, 3: 3, 4: 3, 5: 3 });
    expect(cfg.challenge.responseRounds).toBe(2);
    expect(cfg.abilities.messenger.maxValue).toBeGreaterThanOrEqual(3);
    expect(cfg.scoring.bonus).toMatchObject({ balance: 5, allLocal: 3, monoOther: 0, localMajority: 0 });
    expect(cfg.hidden.enabled).toBe(false);
    const bluff = configFromVariants(PROPOSAL_BLUFF);
    expect(bluff.hidden).toMatchObject({ enabled: true, protected: true });
    for (const n of [2, 3, 4, 5]) {
      expect(validateConfig(cfg, n)).toEqual([]);
      expect(validateConfig(bluff, n)).toEqual([]);
    }
  });

  it('las tres alternativas finales son juegos completos y jugables con 2 a 5 jugadores', () => {
    expect(FINALS.map((f) => f.key)).toEqual(['A', 'B', 'C']);
    for (const f of FINALS) {
      const cfg = configFromVariants(f.variants);
      for (const n of [2, 3, 4, 5]) expect(validateConfig(cfg, n)).toEqual([]);
      // Lo común a las tres.
      expect(cfg.territoriesOnTable).toEqual({ 2: 2, 3: 3, 4: 3, 5: 3 });
      expect(cfg.abilities.messenger.maxValue).toBeGreaterThanOrEqual(3);
      expect(cfg.abilities.lock.allowTie).toBe(true);
      expect(cfg.scoring.bonus).toMatchObject({ balance: 5, allLocal: 3, monoOther: 0, localMajority: 0 });
      expect(cfg.deck.copies['toledo-cutpurse']).toBe(6);
      expect(cfg.deck.copies['toledo-trickster']).toBe(2);
      expect(cfg.abilities.flip.faceDownPoints).toBe(0);
    }
    const [a, b, c] = FINALS.map((f) => configFromVariants(f.variants));
    expect(a).toMatchObject({ cardsPerTerritory: 4, territoriesToWin: 2, hidden: { enabled: true }, challenge: { responseRounds: 2, responseCards: 1 } });
    expect(b).toMatchObject({ cardsPerTerritory: 5, territoriesToWin: 3, hidden: { enabled: true }, challenge: { responseRounds: 1, responseCards: 2 } });
    expect(b.victory).toMatchObject({ mode: 'hybrid', exchange: 20 });
    expect(b.points).toMatchObject({ strength: 'all', winnerBonus: 0 });
    expect(c).toMatchObject({ cardsPerTerritory: 4, territoriesToWin: 3, hidden: { enabled: false }, challenge: { responseRounds: 2, responseCards: 1 } });
    expect(c.victory).toMatchObject({ mode: 'hybrid', exchange: 15 });
  });

  it('el juego del autor recoge todas sus decisiones', () => {
    const cfg = configFromVariants(AUTHOR_GAME);
    for (const n of [2, 3, 4, 5]) expect(validateConfig(cfg, n)).toEqual([]);
    expect(cfg).toMatchObject({ cardsPerTerritory: 5, territoriesToWin: 3 });
    expect(cfg.victory).toMatchObject({ mode: 'hybrid', exchange: 20 });
    expect(cfg.challenge).toMatchObject({ responseRounds: 1, responseCards: 1, lockAsFourth: 'onExpiry' });
    expect(cfg.hidden).toMatchObject({ enabled: true, worth: 'flat', flatPoints: 1 });
    expect(cfg.abilities.flip.faceDownPoints).toBe(1);
    expect(cfg.abilities.lock).toMatchObject({ allowTie: true, duration: 'nextTurn' });
    expect(cfg.deck.copies['toledo-trickster']).toBe(2);
    expect(cfg.deck.copies['toledo-bailiff']).toBe(2);
  });

  it('la versión de producción recoge todas las decisiones del autor', () => {
    const cfg = configFromVariants(PRODUCTION);
    for (const n of [2, 3, 4, 5]) expect(validateConfig(cfg, n)).toEqual([]);
    expect(cfg).toMatchObject({ handSize: 4, cardsPerTerritory: 5, territoriesToWin: 3 });
    expect(cfg.territoriesOnTable).toEqual({ 2: 2, 3: 3, 4: 3, 5: 3 });
    expect(cfg.victory).toMatchObject({ mode: 'hybrid', exchange: 20, exchangeTiming: 'turn' });
    // El ganador del territorio no suma puntos; los demás suman su pila.
    expect(cfg.points).toEqual({ strength: 'losers', winnerBonus: 0, secondBonus: 0 });
    expect(cfg.challenge).toMatchObject({ responseRounds: 1, responseCards: 1 });
    // Decisiones del 17-12-2026. El Candado que llega al tope proclama el desafío al momento; el desafío que
    // provoca el Alguacil de otro jugador se resuelve una ronda después; el mazo de territorios lleva dos cartas
    // de cada uno y al canjear se coge una; y las cartas tapadas no las vuelve a mirar nadie.
    expect(cfg.challenge).toMatchObject({ lockAsFourth: 'immediate', onForeignMove: true, foreignResolve: 'round' });
    expect(cfg.territoryCopies).toBe(2);
    expect(cfg.victory.exchangeTakesTerritory).toBe(true);
    expect(cfg.hidden.ownerCanLook).toBe(false);
    expect(cfg.hidden).toMatchObject({ enabled: true, worth: 'flat', flatPoints: 1 });
    expect(cfg.scoring.bonus).toEqual({ balance: 5, allLocal: 3, monoOther: 0, localMajority: 0 });
    // Candado: bloquea siempre que no vayas por delante, no se juega boca arriba en superioridad, y dura una ronda entera.
    expect(cfg.abilities.lock).toMatchObject({ onlyWhenBehind: true, behindVs: 'notAhead', behindCount: 'before', playableWhenAhead: false, duration: 'round' });
    // Mensajero: una carta propia, de cualquier valor, a cualquier territorio.
    expect(cfg.abilities.messenger).toEqual({ maxValue: 3, ownOnly: true, uncoveredOnly: true, destination: 'any' });
    // Ojeador: la carta elegida es el robo del turno.
    expect(cfg.abilities.scout.replacesDraw).toBe(true);
    // Alguacil: la última carta de una pila rival, valga lo que valga.
    expect(cfg.abilities.exile).toEqual({ maxValue: 3, uncoveredOnly: true });
    expect(cfg.deck.copies['toledo-trickster']).toBe(2);
    expect(cfg.deck.copies['toledo-bailiff']).toBe(2);
    // Cartas tapadas: tantas como se quiera en un mismo territorio.
    expect(cfg.hidden).toMatchObject({ enabled: true, worth: 'flat', flatPoints: 1 });
    expect(cfg.hidden.maxPerPile).toBeGreaterThan(cfg.handSize);
    // Baraja del autor: un Ojeador más y un Ladrón menos de cada ciudad, y una carta de 3 de cada color.
    expect(cfg.deck.copies).toMatchObject({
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
      'royal-interpreter': 0,
    });
    expect(createGame({ numPlayers: 3, config: cfg, seed: 1 }).setup.cardType.length).toBe(68);
    // Lo demás coincide con el «Juego del autor».
    const author = configFromVariants(AUTHOR_GAME);
    expect(author.victory.exchangeTiming).toBe('auto');
    const rest = (c: typeof cfg) => ({ ...c, name: '', points: null, victory: null, abilities: null, hidden: null, deck: null, challenge: null, territoryCopies: null });
    expect(rest(cfg)).toEqual(rest(author));
    // De los desafíos solo cambian las dos decisiones del 17-12-2026; el juego del autor sigue como estaba.
    const challenge = (c: typeof cfg) => ({ ...c.challenge, lockAsFourth: null, foreignResolve: null });
    expect(challenge(cfg)).toEqual(challenge(author));
    expect(author.challenge).toMatchObject({ lockAsFourth: 'onExpiry', foreignResolve: 'owner' });
    expect(author).toMatchObject({ territoryCopies: 1, victory: { exchangeTakesTerritory: false }, hidden: { ownerCanLook: true } });
    expect({ ...cfg.abilities, lock: null, messenger: null, scout: null, exile: null }).toEqual({ ...author.abilities, lock: null, messenger: null, scout: null, exile: null });
  });

  it('las opciones de la versión de producción incluyen mano de 5 y ganar con 4', () => {
    const cfg = configFromVariants([...PRODUCTION, ...PRODUCTION_OPEN.map((o) => o.variant)]);
    for (const n of [2, 3, 4, 5]) expect(validateConfig(cfg, n)).toEqual([]);
    expect(cfg).toMatchObject({ handSize: 5, territoriesToWin: 4 });
    expect(cfg.victory).toMatchObject({ mode: 'hybrid', exchange: 20 });
  });

  it('los ajustes para 2 jugadores solo rigen en partidas de 2', () => {
    const [a, b, c] = FINALS.map((f) => configFromVariants(f.variants));
    // A y C: con 2 jugadores el desafío es a 5 cartas; con más, a 4.
    for (const cfg of [a, c]) {
      expect(createGame({ numPlayers: 2, config: cfg, seed: 1 }).setup.config.cardsPerTerritory).toBe(5);
      expect(createGame({ numPlayers: 3, config: cfg, seed: 1 }).setup.config.cardsPerTerritory).toBe(4);
      expect(createGame({ numPlayers: 2, config: cfg, seed: 1 }).setup.config.challenge.responseRounds).toBe(2);
    }
    // B: con 2 jugadores se responde con una sola carta; con más, con dos.
    expect(createGame({ numPlayers: 2, config: b, seed: 1 }).setup.config.challenge.responseCards).toBe(1);
    expect(createGame({ numPlayers: 4, config: b, seed: 1 }).setup.config.challenge.responseCards).toBe(2);
    expect(createGame({ numPlayers: 2, config: b, seed: 1 }).setup.config.cardsPerTerritory).toBe(5);
    // Sin ajustes, la configuración no cambia con el número de jugadores.
    expect(configForPlayers(OFFICIAL, 2)).toBe(OFFICIAL);
    expect(configForPlayers(a, 4)).toBe(a);
  });

  it('todas las variantes con nombre producen una configuración jugable', () => {
    for (const v of VARIANTS) {
      const cfg = withRules(OFFICIAL, v.patch);
      for (const n of [2, 3, 4, 5]) expect(validateConfig(cfg, n)).toEqual([]);
    }
  });
});

describe('variantes del Word literal', () => {
  it('desafío opcional: al llegar a 4 cartas el jugador decide', () => {
    const cfg = rules({ challenge: { automatic: false } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    expect(s.pending).toMatchObject({ kind: 'declare', slot: 0 });
    expect(s.current).toBe(0);
    applyAction(s, { type: 'declare', declare: false });
    expect(s.slots[0]!.challenge).toBe(-1);
    expect(eventsOf(s, 'decline').length).toBe(1);
    expect(s.current).toBe(1);

    const t = blankGame(2, cfg);
    place(t, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(t, 0, 'road-alliance');
    give(t, 1, 'cartographer');
    play(t, 'road-alliance', 0);
    applyAction(t, { type: 'declare', declare: true });
    expect(t.slots[0]!.challenge).toBe(0);
  });

  it('solo puntúan 4 cartas: si nadie las tiene el desafío falla y todo se queda en mesa', () => {
    const cfg = rules({ scoring: { minCardsToScore: 4 } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'road-alliance', 0);
    play(s, 'toledo-cutpurse', 1);
    applyAction(s, legalActions(s).find((a) => a.type === 'steal' && a.slot === 0 && typeKey(s, a.card) === 'road-alliance')!);
    expect(eventsOf(s, 'failed')).toMatchObject([{ slot: 0, initiator: 0, cleared: false }]);
    expect(s.slots[0]!.challenge).toBe(-1);
    expect(pileKeys(s, 0, 0).length).toBe(3);
    expect(s.conquered[0].length).toBe(0);
    expect(s.current).toBe(0);
    give(s, 0, 'royal-interpreter');
    expect(canPlay(s, 'royal-interpreter', 0)).toBe(true); // puede volver a llegar a 4
  });

  it('nadie puntúa + "gana el iniciador"', () => {
    const cfg = rules({ scoring: { minCardsToScore: 4, noScorer: 'initiator' } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'road-alliance', 0);
    play(s, 'toledo-cutpurse', 1);
    applyAction(s, legalActions(s).find((a) => a.type === 'steal' && a.slot === 0)!);
    expect(s.conquered[0].length).toBe(1);
  });

  it('nadie puntúa + "se limpian las cartas"', () => {
    const cfg = rules({ scoring: { minCardsToScore: 4, noScorer: 'clear' } });
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance');
    give(s, 1, 'toledo-cutpurse');
    const territory = s.slots[0]!.territory;
    play(s, 'road-alliance', 0);
    play(s, 'toledo-cutpurse', 1);
    applyAction(s, legalActions(s).find((a) => a.type === 'steal' && a.slot === 0)!);
    expect(eventsOf(s, 'failed')).toMatchObject([{ cleared: true }]);
    expect(s.slots[0]!.territory).toBe(territory);
    expect(s.slots[0]!.piles.every((p) => p.length === 0)).toBe(true);
    expect(s.discard.length).toBe(4);
  });

  it('sin desafío forzado: un Mensajero rival que te deja en 4 no proclama nada', () => {
    const s = blankGame(2, rules({ challenge: { onForeignMove: false } }));
    place(s, 0, 1, 'silk-guild', 'mirador-lookout', 'albayzin-shadow');
    place(s, 1, 1, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    applyAction(s, legalActions(s)[0]);
    expect(s.slots[0]!.piles[1].length).toBe(4);
    expect(s.slots[0]!.challenge).toBe(-1);
  });
});

describe('Candado como 4.ª carta (variantes)', () => {
  it('sin desafío: el Candado bloquea y el desafío solo lo abre el siguiente que llegue a 4', () => {
    const s = blankGame(2, rules({ challenge: { lockAsFourth: 'none' }, abilities: { lock: { onlyWhenBehind: false } } }));
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    place(s, 0, 1, 'tagus-lookout', 'mirador-lookout', 'toledo-cutpurse');
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'cartographer', 'royal-interpreter');
    play(s, 'alcazar-sentinel', 0); // J0: 4 cartas, bloqueado, sin desafío
    play(s, 'cartographer', 1); // J1 no puede jugar en el hueco 0
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(s.slots[0]!.challenge).toBe(-1); // al expirar no se proclama nada
    play(s, 'royal-interpreter', 1);
    expect(s.slots[0]!.challenge).toBe(-1);
    play(s, 'royal-interpreter', 0); // J1 llega a 4: desafío suyo
    expect(s.slots[0]!.challenge).toBe(1);
    expect(eventsOf(s, 'challenge')).toMatchObject([{ initiator: 1, by: 'play' }]);
  });

  it('Candado de 1 turno como 4.ª carta: el desafío espera al turno del iniciador y da una ronda de respuesta', () => {
    const s = blankGame(3, rules({ abilities: { lock: { duration: 'nextTurn', onlyWhenBehind: false } } }));
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'alcazar-sentinel', 'royal-interpreter');
    give(s, 1, 'road-alliance', 'road-alliance');
    give(s, 2, 'capitulations', 'capitulations');
    play(s, 'alcazar-sentinel', 0); // turno 0
    play(s, 'road-alliance', 1); // turno 1: al terminar expira el bloqueo y se proclama
    expect(s.slots[0]!.challenge).toBe(0);
    play(s, 'capitulations', 1); // turno 2 (J2)
    play(s, 'royal-interpreter', 2); // turno 3 (J0): aún sin resolver
    expect(eventsOf(s, 'resolve').length).toBe(0);
    play(s, 'road-alliance', 0); // turno 4 (J1)
    play(s, 'capitulations', 0); // turno 5 (J2)
    expect(eventsOf(s, 'resolve')).toMatchObject([{ turn: 6 }]);
  });

  it('desafío inmediato: se proclama con el territorio bloqueado toda la respuesta', () => {
    const s = blankGame(2, rules({ challenge: { lockAsFourth: 'immediate' }, abilities: { lock: { onlyWhenBehind: false } } }));
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'toledo-cutpurse');
    play(s, 'alcazar-sentinel', 0);
    expect(s.slots[0]!.challenge).toBe(0);
    expect(s.slots[0]!.lockOwner).toBe(0);
    play(s, 'toledo-cutpurse', 1);
    // El Ladrón no puede tocar el territorio bloqueado.
    expect(legalActions(s).every((a) => a.type === 'steal' && a.slot !== 0)).toBe(true);
    applyAction(s, legalActions(s)[0]);
    expect(s.conquered[0].length).toBe(1);
  });
});

describe('variantes del feedback', () => {
  it('mano de 5', () => {
    const s = createGame({ numPlayers: 3, seed: 2, config: rules({ handSize: 5 }) });
    for (const hand of s.hands) expect(hand.length).toBe(5);
    expect(s.deck.length).toBe(62 - 15);
  });

  it('compensar al que no empieza: los demás jugadores reciben una carta más', () => {
    const s = createGame({ numPlayers: 3, seed: 2, firstPlayer: 1, config: configFromVariants(['compensar-inicio']) });
    expect(s.hands.map((h) => h.length)).toEqual([5, 4, 5]);
    expect(s.deck.length).toBe(62 - 14);
  });

  it('desafío a 5 cartas: el tope por territorio pasa a 5', () => {
    const s = blankGame(2, rules({ cardsPerTerritory: 5 }));
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'cartographer', 'cartographer');
    play(s, 'road-alliance', 0);
    expect(s.slots[0]!.challenge).toBe(-1);
    play(s, 'cartographer', 1);
    play(s, 'royal-interpreter', 0);
    expect(s.slots[0]!.piles[0].length).toBe(5);
    expect(s.slots[0]!.challenge).toBe(0);
  });

  it('5 jugadores con 3 territorios', () => {
    const cfg = configFromVariants(['5j-3-territorios']);
    expect(createGame({ numPlayers: 5, seed: 1, config: cfg }).slots.length).toBe(3);
    expect(createGame({ numPlayers: 4, seed: 1, config: cfg }).slots.length).toBe(5);
  });

  it('regla oficial: Ladrón y Mensajero solo afectan a la última carta de cada pila', () => {
    const cfg = OFFICIAL;
    expect(cfg.abilities.thief.uncoveredOnly).toBe(true);
    expect(cfg.abilities.messenger.uncoveredOnly).toBe(true);
    const s = blankGame(2, cfg);
    place(s, 1, 1, 'toledo-steelmaster', 'mirador-lookout');
    place(s, 2, 1, 'tagus-lookout', 'silk-guild');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    const targets = legalActions(s).map((a) => (a.type === 'steal' ? typeKey(s, a.card) : ''));
    expect(targets.sort()).toEqual(['mirador-lookout', 'silk-guild', 'toledo-cutpurse']);

    const t = blankGame(2, cfg);
    place(t, 1, 1, 'toledo-steelmaster', 'mirador-lookout');
    place(t, 2, 1, 'tagus-lookout', 'silk-guild'); // la de valor 1 está tapada
    give(t, 0, 'toledo-emissary');
    give(t, 1, 'cartographer');
    play(t, 'toledo-emissary', 0);
    const moves = legalActions(t).map((a) => (a.type === 'move' ? typeKey(t, a.card) : ''));
    expect(moves).toEqual(['mirador-lookout']);
  });

  it('ganar con 3 territorios', () => {
    const s = blankGame(2, rules({ territoriesToWin: 3 }), ['toledo']);
    s.conquered[0].push(s.territoryDeck.pop()!);
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance', 'royal-interpreter');
    give(s, 1, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    expect(s.conquered[0].length).toBe(2);
    expect(s.phase).toBe('play');
  });
});

describe('variantes del texto impreso en las cartas', () => {
  it('Mensajero solo mueve cartas propias', () => {
    const s = blankGame(2, rules({ abilities: { messenger: { ownOnly: true } } }));
    place(s, 1, 1, 'mirador-lookout');
    place(s, 1, 0, 'royal-interpreter');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    const moves = legalActions(s);
    expect(moves.length).toBe(1);
    expect(moves[0]).toMatchObject({ type: 'move', owner: 0 });
  });

  it('Mensajero con valor máximo configurable', () => {
    const s = blankGame(2, rules({ abilities: { messenger: { maxValue: 3 } } }));
    place(s, 1, 0, 'toledo-steelmaster');
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    expect(legalActions(s)).toMatchObject([{ type: 'move', from: 1, owner: 0 }]);
  });

  it('Ojeador: la carta no elegida va al fondo del mazo', () => {
    const s = blankGame(2, rules({ abilities: { scout: { rest: 'bottom' } } }));
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster', 'royal-interpreter');
    play(s, 'tagus-lookout', 0);
    keep(s, 'toledo-steelmaster');
    expect(s.discard.length).toBe(0);
    expect(typeKey(s, s.deck[0])).toBe('royal-interpreter');
  });

  it('Ojeador que mira 3 cartas', () => {
    const s = blankGame(2, rules({ abilities: { scout: { look: 3 } } }));
    give(s, 0, 'tagus-lookout');
    give(s, 1, 'cartographer');
    stackDeck(s, 'toledo-steelmaster', 'royal-interpreter', 'silk-guild');
    play(s, 'tagus-lookout', 0);
    expect(legalActions(s).length).toBe(3);
    keep(s, 'silk-guild');
    expect(s.discard.length).toBe(2);
  });

  it('Candado de 1 turno: con 3 jugadores solo bloquea al jugador siguiente', () => {
    const s = blankGame(3, rules({ abilities: { lock: { duration: 'nextTurn', onlyWhenBehind: false } } }));
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    give(s, 2, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(canPlay(s, 'cartographer', 0)).toBe(false);
    play(s, 'cartographer', 1);
    expect(s.current).toBe(2);
    expect(canPlay(s, 'cartographer', 0)).toBe(true);
  });
});

describe('habilidades opcionales (variante)', () => {
  const cfg = rules({ abilities: { mandatory: false, lock: { onlyWhenBehind: false } } });

  it('se puede jugar un Candado como 4.ª carta sin bloquear y proclamar el desafío', () => {
    const s = blankGame(2, cfg);
    place(s, 0, 0, 'damascene-forge', 'silk-guild', 'cartographer');
    give(s, 0, 'alcazar-sentinel');
    give(s, 1, 'cartographer');
    play(s, 'alcazar-sentinel', 0);
    expect(s.pending).toMatchObject({ kind: 'useAbility', ability: 'lock' });
    applyAction(s, { type: 'use', use: false });
    expect(s.slots[0]!.lockOwner).toBe(-1);
    expect(s.slots[0]!.challenge).toBe(0);
    expect(eventsOf(s, 'skipAbility').length).toBe(1);
  });

  it('usar la habilidad lleva a la elección de objetivo', () => {
    const s = blankGame(2, cfg);
    place(s, 1, 1, 'toledo-steelmaster');
    give(s, 0, 'toledo-cutpurse');
    give(s, 1, 'cartographer');
    play(s, 'toledo-cutpurse', 0);
    applyAction(s, { type: 'use', use: true });
    expect(s.pending).toMatchObject({ kind: 'thief' });
  });

  it('no pregunta si la habilidad no tendría efecto', () => {
    const s = blankGame(2, cfg);
    give(s, 0, 'toledo-emissary');
    give(s, 1, 'cartographer');
    play(s, 'toledo-emissary', 0);
    expect(s.current).toBe(1);
    expect(eventsOf(s, 'noEffect').length).toBe(1);
  });
});

describe('composición del mazo configurable', () => {
  it('permite cambiar el número de copias de una carta', () => {
    const cfg = rules({ deck: { copies: { 'toledo-cutpurse': 0, 'albayzin-shadow': 0, 'royal-interpreter': 6 } } });
    const s = createGame({ numPlayers: 2, seed: 1, config: cfg });
    expect(s.setup.cardType.length).toBe(62 - 8 + 2);
    const all = [...s.deck, ...s.hands.flat()].map((c) => typeKey(s, c));
    expect(all.includes('toledo-cutpurse')).toBe(false);
    expect(all.filter((k) => k === 'royal-interpreter').length).toBe(6);
  });
});

describe('duelo por equipos', () => {
  const cfg = rules({ teams: true });

  it('forma dos equipos alternos con 4 jugadores', () => {
    const s = createGame({ numPlayers: 4, seed: 1, config: cfg });
    expect(s.setup.teamOf).toEqual([0, 1, 0, 1]);
  });

  it('el equipo gana cuando suma 2 territorios entre sus miembros', () => {
    const s = blankGame(4, cfg, ['toledo']);
    s.conquered[2].push(s.territoryDeck.pop()!); // el compañero de J0 ya tiene uno
    place(s, 0, 0, 'damascene-forge', 'damascene-forge', 'toledo-steelmaster');
    give(s, 0, 'road-alliance');
    for (const p of [1, 2, 3]) give(s, p, 'cartographer');
    play(s, 'road-alliance', 0);
    play(s, 'cartographer', 1);
    play(s, 'cartographer', 1);
    play(s, 'cartographer', 1);
    expect(s.phase).toBe('over');
    expect(s.conquered[0].length).toBe(1); // lo conquista el jugador, cuenta para el equipo
    expect(outcome(s)).toMatchObject({ winners: [0, 2], draw: false, reason: 'conquest' });
    expect(rewards(s)).toEqual([1, 0, 1, 0]);
  });

  it('los compañeros no suman sus cartas: cada uno puntúa por separado', () => {
    const s = blankGame(4, cfg, ['toledo']);
    place(s, 0, 0, 'tagus-lookout', 'toledo-cutpurse', 'toledo-emissary'); // J0 (equipo 0)
    place(s, 0, 2, 'damascene-forge'); // J2 (equipo 0)
    place(s, 0, 1, 'toledo-steelmaster', 'damascene-forge', 'damascene-forge'); // J1 (equipo 1): 7 + 3
    give(s, 0, 'royal-interpreter');
    for (const p of [1, 2, 3]) give(s, p, 'cartographer');
    play(s, 'royal-interpreter', 0);
    for (let i = 0; i < 3; i++) play(s, 'cartographer', 1);
    const res = eventsOf(s, 'resolve')[0];
    // J0 tiene 7 y su compañero J2 tiene 5; no se combinan, así que gana J1 con 10.
    expect(res.winner).toBe(1);
    expect(s.conquered[1].length).toBe(1);
  });

  it('sin equipos cada jugador es su propio equipo', () => {
    const s = createGame({ numPlayers: 4, seed: 1 });
    expect(s.setup.teamOf).toEqual([0, 1, 2, 3]);
  });
});
