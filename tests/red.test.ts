/**
 * Partidas en línea: mensajería, cifrado, qué se envía a cada jugador y el protocolo de la sala, con una red de
 * mentira que pierde, repite y desordena mensajes.
 */
import { describe, expect, it } from 'vitest';
import { botAction, makeBot } from '../src/ai/index.ts';
import { applyAction, cloneState, createGame, legalActions, makeRng, rngInt, rngNext, toMove } from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/index.ts';
import type { Address } from '../src/net/channel.ts';
import { cleanCode, isCode, newCode, roomKeys, seal, sealId, unseal } from '../src/net/code.ts';
import { GuestRoom } from '../src/net/guest.ts';
import { HostRoom, type HostDeps, type NewSeat, type SavedRoom } from '../src/net/host.ts';
import { MqttClient, packet, unpack, type Socket } from '../src/net/mqtt.ts';
import { OFFLINE_AFTER, PROTOCOL, readGuest } from '../src/net/protocol.ts';
import { look, renewIds, secretIds, viewFor, type Seen } from '../src/net/view.ts';
import { AUTHOR_GAME, FINALS, OFFICIAL, PRODUCTION, PROPOSAL_BLUFF, configFromVariants } from '../src/rules/config.ts';
import { exportLog } from '../src/ui/text.ts';
import { buildTimeline } from '../src/ui/timeline.ts';

const production = configFromVariants(PRODUCTION);
const NAMES = ['Ana', 'Beto', 'Carla', 'Dani', 'Eva'];

describe('mensajería (MQTT)', () => {
  it('parte y recompone paquetes de cualquier tamaño, aunque lleguen a trozos', () => {
    const bodies = [0, 1, 127, 128, 16_383, 16_384, 70_000].map((n) => new Uint8Array(n).fill(n % 251));
    const all = bodies.map((b, i) => packet(0x30 + i, b));
    const joined = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of all) {
      joined.set(p, at);
      at += p.length;
    }
    let rest: Uint8Array = new Uint8Array(0);
    const got: { header: number; body: Uint8Array }[] = [];
    for (let i = 0; i < joined.length; i += 997) {
      const chunk = joined.subarray(i, i + 997);
      const buffer = new Uint8Array(rest.length + chunk.length);
      buffer.set(rest);
      buffer.set(chunk, rest.length);
      const r = unpack(buffer);
      got.push(...r.packets);
      rest = r.rest;
    }
    expect(rest.length).toBe(0);
    expect(got.map((g) => g.header)).toEqual(bodies.map((_, i) => 0x30 + i));
    expect(got.map((g) => g.body.length)).toEqual(bodies.map((b) => b.length));
    expect(got[5].body.every((x) => x === 16_384 % 251)).toBe(true);
  });

  it('se conecta, se suscribe, recibe, y vuelve a conectarse sola cuando se corta', () => {
    const sockets: (Socket & { sent: Uint8Array[]; reply: (b: Uint8Array) => void })[] = [];
    const got: string[] = [];
    const client = new MqttClient({
      url: 'wss://prueba',
      topics: ['x/uno', 'x/dos'],
      onMessage: (t, p) => got.push(`${t}:${p.join(',')}`),
      onStatus: () => {},
      socket: () => {
        const s = {
          binaryType: '',
          onopen: null,
          onclose: null,
          onerror: null,
          onmessage: null as Socket['onmessage'],
          sent: [] as Uint8Array[],
          send(d: Uint8Array) {
            s.sent.push(d);
          },
          close() {},
          reply(b: Uint8Array) {
            s.onmessage?.({ data: b.slice().buffer });
          },
        };
        sockets.push(s);
        return s;
      },
    });
    const t0 = Date.now();
    const accept = (s: (typeof sockets)[number]): void => {
      s.onopen?.(null as never);
      expect(s.sent[0][0]).toBe(0x10);
      s.reply(packet(0x20, Uint8Array.of(0, 0)));
      expect(s.sent[1][0]).toBe(0x82);
      s.reply(packet(0x90, Uint8Array.of(0, 1, 0, 0)));
    };
    client.tick(t0);
    expect(client.publish('x/uno', Uint8Array.of(1))).toBe(false);
    accept(sockets[0]);
    expect(client.open).toBe(true);
    expect(client.publish('x/uno', Uint8Array.of(7, 8))).toBe(true);
    // El servidor devuelve lo mismo que se publicó.
    sockets[0].reply(sockets[0].sent[2]);
    expect(got).toEqual(['x/uno:7,8']);

    sockets[0].onclose?.(null as never);
    expect(client.open).toBe(false);
    client.tick(Date.now());
    expect(sockets.length).toBe(1);
    client.tick(Date.now() + 1100);
    accept(sockets[1]);
    expect(client.open).toBe(true);
    // Un servidor mudo se da por caído: primero se le pregunta y luego se corta.
    client.tick(Date.now() + 31_000);
    expect(sockets[1].sent.at(-1)![0]).toBe(0xc0);
    client.tick(Date.now() + 50_000);
    expect(client.open).toBe(false);
    client.close();
  });
});

describe('clave de la sala', () => {
  it('se dicta y se escribe de cualquier manera', () => {
    for (let i = 0; i < 200; i++) expect(isCode(newCode())).toBe(true);
    expect(cleanCode(' kxm-rtp ')).toBe('KXMRTP');
    expect(cleanCode('kxm rtp y más')).toBe('KXMRTP');
    expect(isCode('KXMRT')).toBe(false);
    expect(isCode('AEIOUA')).toBe(false);
  });

  it('cifra: solo lee los mensajes quien tiene la clave', async () => {
    const [a, b, other] = await Promise.all([roomKeys('KXMRTP'), roomKeys('KXMRTP'), roomKeys('KXMRTQ')]);
    expect(a.topic).toBe(b.topic);
    expect(a.topic).not.toBe(other.topic);
    expect(a.topic).not.toContain('KXMRTP');
    const message = { t: 'hi', name: 'Íñigo', list: Array.from({ length: 500 }, (_, i) => i % 7) };
    const sealed = await seal(a.key, message);
    expect(await unseal(b.key, sealed)).toEqual(message);
    expect(await unseal(other.key, sealed)).toBeNull();
    expect(await unseal(b.key, sealed.slice(0, 20))).toBeNull();
    expect(sealId(sealed)).not.toBe(sealId(await seal(a.key, message)));
    // Comprimido: la partida entera viaja en unos pocos KB.
    expect(sealed.length).toBeLessThan(JSON.stringify(message).length / 3);
  });
});

/** Partidas al azar paso a paso, como las lleva el anfitrión. */
function walk(variants: readonly string[], players: number, seed: number, visit: (s: GameState, seen: Seen, step: number) => void): GameState {
  const rng = makeRng(seed);
  const random = (): number => rngNext(rng);
  let s = secretIds(createGame({ numPlayers: players, seed, config: configFromVariants(variants), record: true }), random);
  const seen: Seen = Array.from({ length: players }, () => new Set<number>());
  look(s, seen);
  visit(s, seen, 0);
  for (let step = 1; s.phase !== 'over' && step < 900; step++) {
    const before = s.events!.length;
    const next = cloneState(s, true);
    const options = legalActions(next);
    applyAction(next, options[rngInt(rng, options.length)]);
    const r = renewIds(next, before, random);
    s = r.state;
    look(s, seen, r.retired);
    visit(s, seen, step);
  }
  return s;
}

const SETS: readonly (readonly string[])[] = [PRODUCTION, [], PROPOSAL_BLUFF, AUTHOR_GAME, ...FINALS.map((f) => f.variants)];

describe('qué se envía a cada jugador', () => {
  it('sus cartas y las que están a la vista son las de verdad, y la mesa se cuenta igual', () => {
    let reshuffles = 0;
    SETS.forEach((variants, k) => {
      for (let seed = 1; seed <= 4; seed++) {
        const n = 2 + ((seed + k) % 4);
        const rng = makeRng(seed * 77);
        const end = walk(variants, n, seed + k * 10, (s, seen, step) => {
          if (step % 5 && s.phase !== 'over') return;
          for (let p = 0; p < n; p++) {
            const v = viewFor(s, seen[p], () => rngNext(rng));
            const ct = s.setup.cardType;
            const real = (cards: readonly number[]): void => expect(cards.map((c) => v.setup.cardType[c])).toEqual(cards.map((c) => ct[c]));
            real(s.hands[p]);
            real(s.discard);
            for (const slot of s.slots) if (slot) for (const pile of slot.piles) real(pile.filter((c) => !s.hidden[c]));
            // Mismas cartas en total: lo desconocido solo cambia de sitio.
            expect([...v.setup.cardType].sort()).toEqual([...ct].sort());
            // El historial que lee ese jugador es, palabra por palabra, el que leería con la partida de verdad delante.
            const canSee = (q: number): boolean => s.phase === 'over' || q === p;
            const text = (x: GameState): string => buildTimeline(x, NAMES, canSee).map((r) => r.text).join('\n');
            expect(text(v)).toBe(text(s));
          }
        });
        reshuffles += end.reshuffles;
        expect(exportLog(viewFor(end, new Set(), Math.random), NAMES)).toBe(exportLog(end, NAMES));
      }
    });
    // La comprobación vale de poco si no se ha barajado nunca.
    expect(reshuffles).toBeGreaterThan(5);
  });

  it('cambiar dos cartas que no ha visto no cambia nada de lo que recibe', () => {
    for (const [k, variants] of SETS.entries()) {
      walk(variants, 3, 40 + k, (s, seen, step) => {
        if (step % 7 || s.phase === 'over') return;
        for (let p = 0; p < 3; p++) {
          const spots = [...s.deck, ...s.hands.flat(), ...s.slots.flatMap((x) => (x ? x.piles.flat() : []))].filter((c) => !seen[p].has(c));
          const a = spots[step % spots.length];
          const b = spots.find((c) => s.setup.cardType[c] !== s.setup.cardType[a]);
          if (b === undefined) continue;
          const cardType = s.setup.cardType.slice();
          [cardType[a], cardType[b]] = [cardType[b], cardType[a]];
          const other: GameState = { ...s, setup: { ...s.setup, cardType }, territoryDeck: s.territoryDeck.slice().reverse(), rng: s.rng + 1 };
          const [r1, r2] = [makeRng(step), makeRng(step)];
          expect(JSON.stringify(viewFor(other, seen[p], () => rngNext(r1)))).toBe(JSON.stringify(viewFor(s, seen[p], () => rngNext(r2))));
        }
      });
    }
  });

  it('las cartas ocultas nunca llevan un número que haya estado a la vista', () => {
    for (let seed = 1; seed <= 6; seed++) {
      walk(PRODUCTION, 2 + (seed % 4), seed, (s, seen) => {
        if (s.phase === 'over') return;
        s.hands.forEach((_, p) => {
          for (const c of s.deck) expect(seen[p].has(c)).toBe(false);
          s.hands.forEach((hand, q) => q !== p && hand.forEach((c) => expect(seen[p].has(c)).toBe(false)));
        });
      });
    }
  });
});

/** Varios dispositivos y una red con retardos, pérdidas y repeticiones. */
class World {
  now = 1_000_000;
  saved: SavedRoom | null = null;
  host!: HostRoom;
  guests = new Map<string, GuestRoom>();
  /** Dispositivos apagados: ni envían ni reciben. */
  off = new Set<string>();
  private readonly queue: { at: number; run: () => void }[] = [];
  private readonly rng;
  private readonly loss: number;

  constructor(seed: number, loss: number) {
    this.rng = makeRng(seed);
    this.loss = loss;
  }

  random = (): number => rngNext(this.rng);

  private deliver(message: unknown, run: (copy: unknown) => void): void {
    const copy = JSON.stringify(message);
    // Cada mensaje sale por dos servidores y cada uno puede perderlo.
    for (let k = 0; k < 2; k++) if (this.random() >= this.loss) this.queue.push({ at: this.now + 20 + this.random() * 700, run: () => run(JSON.parse(copy)) });
  }

  deps(): HostDeps {
    return {
      now: () => this.now,
      random: this.random,
      send: (to: Address, m) => {
        if (this.off.has('host')) return;
        for (const [id, g] of this.guests) if (to === 'all' || (typeof to === 'object' && to.guest === id)) this.deliver(m, (x) => !this.off.has(id) && this.guests.get(id) === g && g.receive(x));
      },
      think: (state) => Promise.resolve(botAction(makeBot('greedy'), state, makeRng(state.turn))),
      save: (room) => (this.saved = room && (JSON.parse(JSON.stringify(room)) as SavedRoom)),
      onChange: () => {},
    };
  }

  open(seats: NewSeat[], rules = production): HostRoom {
    this.host = new HostRoom(this.deps(), 'KXMRTP', { rules, first: 'random', pace: 300 }, seats);
    return this.host;
  }

  /** Se recarga la página del anfitrión. */
  reload(): void {
    this.host = HostRoom.restore(this.deps(), this.saved!);
  }

  join(id: string, name: string): GuestRoom {
    const g = new GuestRoom(
      {
        now: () => this.now,
        send: (_, m) => !this.off.has(id) && this.deliver(m, (x) => !this.off.has('host') && this.host.receive(x)),
        onChange: () => {},
      },
      'KXMRTP',
      id,
      name,
    );
    this.guests.set(id, g);
    return g;
  }

  async run(ms: number, each: () => void = () => {}): Promise<void> {
    for (const end = this.now + ms; this.now < end; ) {
      this.now += 250;
      if (!this.off.has('host')) this.host.tick();
      for (const [id, g] of this.guests) if (!this.off.has(id)) g.tick();
      const due = this.queue.filter((q) => q.at <= this.now);
      for (const q of due) this.queue.splice(this.queue.indexOf(q), 1);
      due.sort((a, b) => a.at - b.at).forEach((q) => q.run());
      each();
      await Promise.resolve();
      await Promise.resolve();
    }
  }

  /** Cada persona hace una jugada cualquiera de las que se le ofrecen. */
  people = (): void => {
    const pick = (options: Action[]): Action => options[Math.floor(this.random() * options.length)];
    const mine = this.off.has('host') ? [] : (this.host.view(0).game?.options ?? []);
    if (mine.length && this.random() < 0.4) this.host.act(pick(mine));
    for (const [id, g] of this.guests) {
      const options = g.view?.game?.options ?? [];
      if (!this.off.has(id) && options.length && !g.sending && this.random() < 0.4) g.act(pick(options));
    }
  };

  get state(): GameState | undefined {
    return this.host.view(0).game?.state;
  }

  async untilOver(minutes = 90): Promise<void> {
    for (let i = 0; i < minutes * 6 && this.state?.phase !== 'over'; i++) await this.run(10_000, this.people);
    expect(this.state?.phase).toBe('over');
    await this.run(20_000);
  }
}

const human = (name: string): NewSeat => ({ name, kind: 'human', level: 'normal' });
const open: NewSeat = { name: '', kind: 'open', level: 'normal' };
const ai = (name: string): NewSeat => ({ name, kind: 'ai', level: 'facil' });

describe('una sala', () => {
  it('se juega entera aunque la red pierda, repita y desordene mensajes', async () => {
    for (const [seed, loss] of [[1, 0], [2, 0.3], [3, 0.55]] as const) {
      const w = new World(seed, loss);
      w.open([human('Ana'), open, ai('Isabel'), open]);
      const beto = w.join('dispositivo-b', 'Beto');
      const carla = w.join('dispositivo-c', 'Carla');
      await w.run(25_000);
      expect([beto.status, carla.status]).toEqual(['in', 'in']);
      expect(w.host.seats.map((s) => s.kind)).toEqual(['human', 'human', 'ai', 'human']);
      w.host.start([]);
      await w.untilOver();
      for (const g of [beto, carla]) {
        expect(g.view!.game!.step).toBe(w.host.view(0).game!.step);
        expect(g.view!.game!.state.winners).toEqual(w.state!.winners);
        expect(g.view!.game!.state.events!.length).toBe(w.state!.events!.length);
      }
      // Otra partida con los mismos.
      const first = beto.view!.game!.id;
      w.host.start([]);
      await w.run(25_000);
      expect(beto.view!.game!.id).not.toBe(first);
      expect(beto.view!.game!.id).toBe(w.host.view(0).game!.id);
    }
  });

  it('a cada invitado solo le llegan jugadas en su turno, y de las cartas ajenas no sabe nada', async () => {
    const w = new World(4, 0.1);
    w.open([human('Ana'), open]);
    const beto = w.join('dispositivo-b', 'Beto');
    await w.run(10_000);
    w.host.start([]);
    let turns = 0;
    await w.run(240_000, () => {
      const g = beto.view?.game;
      if (g && g.state.phase !== 'over') {
        if (g.options.length) {
          expect(toMove(g.state)).toBe(1);
          turns++;
        }
        expect(g.state.rng).toBe(0);
      }
      w.people();
    });
    expect(turns).toBeGreaterThan(5);
    // Lo que recibe el invitado no trae semilla ni nada con lo que rehacer la partida.
    expect(JSON.stringify(beto.view)).not.toContain('seed');
  });

  it('el anfitrión recarga la página a media partida y todo sigue', async () => {
    const w = new World(5, 0.2);
    w.open([human('Ana'), open, ai('Isabel')]);
    const beto = w.join('dispositivo-b', 'Beto');
    await w.run(10_000);
    w.host.start([]);
    await w.run(60_000, w.people);
    const step = w.host.view(0).game!.step;
    expect(step).toBeGreaterThan(5);
    w.off.add('host');
    await w.run(OFFLINE_AFTER + 3000);
    expect(beto.hostOnline).toBe(false);
    w.off.delete('host');
    w.reload();
    expect(w.host.view(0).game!.step).toBe(step);
    await w.run(12_000);
    expect(beto.hostOnline).toBe(true);
    await w.untilOver();
    expect(beto.view!.game!.state.winners).toEqual(w.state!.winners);
  });

  it('si alguien se va, la IA puede jugar por él; al volver recupera su sitio', async () => {
    const w = new World(6, 0.1);
    w.open([human('Ana'), open]);
    const beto = w.join('dispositivo-b', 'Beto');
    await w.run(8000);
    w.host.start([]);
    await w.run(20_000, w.people);
    w.off.add('dispositivo-b');
    await w.run(90_000, w.people);
    expect(w.host.online[1]).toBe(false);
    // Le toca a quien no está: la partida espera.
    expect(toMove(w.state!)).toBe(1);
    const stuck = w.host.view(0).game!.step;
    w.host.setAuto(1, true);
    await w.run(30_000, w.people);
    expect(w.host.view(0).game!.step).toBeGreaterThan(stuck + 1);
    w.off.delete('dispositivo-b');
    await w.run(12_000);
    expect(w.host.seats[1].auto).toBe(false);
    expect(w.host.online[1]).toBe(true);
    await w.untilOver();
    expect(beto.view!.game!.state.phase).toBe('over');
  });

  it('con la partida empezada se puede ocupar el sitio de quien falta, desde otro dispositivo', async () => {
    const w = new World(7, 0);
    w.open([human('Ana'), open, open]);
    w.join('dispositivo-b', 'Beto');
    await w.run(6000);
    // El tercer asiento no lo ha ocupado nadie: empieza jugando la IA.
    w.host.start(['', 'Isabel', 'Boabdil']);
    expect(w.host.seats[2]).toMatchObject({ name: 'Boabdil', auto: true });
    await w.run(10_000, w.people);
    const late = w.join('dispositivo-c', 'Carla');
    await w.run(4000);
    expect(late.status).toBe('refused');
    expect(late.vacant).toEqual([{ seat: 2, name: 'Boabdil' }]);
    late.claim(2);
    await w.run(4000);
    expect(late.status).toBe('in');
    expect(late.view!.seat).toBe(2);
    expect(w.host.seats[2]).toMatchObject({ name: 'Carla', auto: false });
    // Con Beto conectado, su sitio no se puede ocupar.
    const thief = w.join('dispositivo-d', 'Dani');
    thief.claim(1);
    await w.run(4000);
    expect(thief.status).toBe('refused');
    expect(thief.vacant).toEqual([]);
  });

  it('la sala de espera: llena, nombres repetidos, expulsar, cambiar asientos y cerrar', async () => {
    const w = new World(8, 0);
    w.open([human('Ana'), open]);
    const other = w.join('dispositivo-b', 'ana');
    await w.run(4000);
    expect(w.host.seats[1].name).toBe('ana 2');
    const extra = w.join('dispositivo-c', 'Carla');
    await w.run(4000);
    expect([extra.status, extra.why]).toEqual(['refused', 'full']);
    // Al añadir un asiento entra sola.
    w.host.addSeat();
    await w.run(6000);
    expect(extra.status).toBe('in');
    w.host.setSeat(1, 'ai', 'facil', 'Isabel');
    await w.run(6000);
    expect([other.status, other.why]).toEqual(['closed', 'kicked']);
    expect(w.host.seats.map((s) => s.name)).toEqual(['Ana', 'Isabel', 'Carla']);
    w.host.removeSeat(1);
    expect(w.host.seats.length).toBe(2);
    await w.run(3000);
    expect(extra.view!.seat).toBe(1);
    extra.leave();
    await w.run(3000);
    expect(w.host.seats[1].kind).toBe('open');
    const last = w.join('dispositivo-e', 'Eva');
    await w.run(4000);
    w.host.close();
    await w.run(2000);
    expect(last.status).toBe('closed');
    expect(w.saved).toBeNull();
  });

  it('no se fía de lo que llega de fuera', async () => {
    const w = new World(9, 0);
    w.open([human('Ana'), open]);
    const beto = w.join('dispositivo-b', 'Beto');
    await w.run(4000);
    w.host.start([]);
    const g = (): NonNullable<ReturnType<HostRoom['view']>['game']> => w.host.view(0).game!;
    await w.run(60_000, () => {
      if (toMove(g().state) === 0) w.people();
    });
    expect(toMove(g().state)).toBe(1);
    const { id: game, step } = g();
    const mine = g().state.hands[0][0];
    const bad: unknown[] = [
      null,
      7,
      'hola',
      {},
      { t: 'act', id: 'dispositivo-b', game, step, action: { type: 'play' } },
      { t: 'act', id: 'dispositivo-b', game, step, action: { type: 'inventada', card: 1 } },
      { t: 'act', id: 'dispositivo-b', game, step, action: { type: 'play', card: 1e9, slot: 99 } },
      { t: 'act', id: 'dispositivo-b', game, step: step - 1, action: beto.view!.game!.options[0] },
      { t: 'act', id: 'dispositivo-x', game, step, action: beto.view!.game!.options[0] },
      { t: 'hi', v: PROTOCOL, id: '<script>', name: 'x', rev: 0 },
    ];
    for (const m of bad) w.host.receive(m);
    expect(g().step).toBe(step);
    // Una carta que no tiene en la mano: o no vale, o se juega la suya del mismo tipo. Nunca la ajena.
    w.host.receive({ t: 'act', id: 'dispositivo-b', game, step, action: { type: 'play', card: mine, slot: 0 } });
    expect(g().state.hands[0]).toContain(mine);
    expect(readGuest({ t: 'hi', v: 1, id: 'dispositivo-b', name: `  Un   nombre ${'largo'.repeat(9)}`, rev: 0 })).toMatchObject({ name: 'Un nombre largol' });

    const answers: unknown[] = [];
    w.guests.set('dispositivo-v', { receive: (m: unknown) => answers.push(m), tick: () => {} } as never);
    w.host.receive({ t: 'hi', v: PROTOCOL + 1, id: 'dispositivo-v', name: 'Vieja', rev: 0 });
    await w.run(1000);
    expect(answers.find((m) => (m as { t: string }).t === 'no')).toEqual({ t: 'no', why: 'version', vacant: [] });
    const lost = new GuestRoom({ now: () => w.now, send: () => {}, onChange: () => {} }, 'BCDFGH', 'dispositivo-z', 'Zoe');
    expect(lost.unanswered).toBe(false);
    w.now += 10_000;
    expect(lost.unanswered).toBe(true);
  });

  it('vale con cualquier juego de reglas', async () => {
    for (const [i, rules] of [OFFICIAL, configFromVariants(PROPOSAL_BLUFF), configFromVariants(['desafio-opcional', 'habilidades-opcionales', 'respuesta-dos-cartas'])].entries()) {
      const w = new World(20 + i, 0.1);
      w.open([human('Ana'), open, open], rules);
      w.join('dispositivo-b', 'Beto');
      w.join('dispositivo-c', 'Carla');
      await w.run(8000);
      w.host.start([]);
      await w.untilOver();
    }
  });
});
