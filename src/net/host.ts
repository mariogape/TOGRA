/**
 * El anfitrión de una sala: asientos, partida y turnos de la IA. No sabe nada de redes ni de pantallas; recibe
 * mensajes, envía mensajes y se mueve con `tick`, de modo que se puede probar entero sin navegador.
 */
import { DIFFICULTY } from '../ai/index.ts';
import { actionKey, applyAction, cloneState, createGame, legalActions, toMove } from '../engine/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { RuleConfig } from '../rules/config.ts';
import type { Address } from './channel.ts';
import type { Random } from './code.ts';
import { HELLO_EVERY, OFFLINE_AFTER, PROTOCOL, cleanName, readGuest, type HostMessage, type Refusal, type RoomSeat, type RoomView } from './protocol.ts';
import { look, renewIds, secretIds, viewFor, type Seen } from './view.ts';

export const MIN_SEATS = 2;
export const MAX_SEATS = 5;

/** Tras resolverse un desafío la IA espera, para que dé tiempo a leer el resultado. */
const RESULT_PAUSE = 5000;

interface HostSeat extends RoomSeat {
  /** Dispositivo que lo ocupa; null si está libre o es de la IA. */
  id: string | null;
}

interface HostGame {
  id: number;
  step: number;
  state: GameState;
  seen: Seen;
}

export interface RoomSettings {
  /** Reglas de la partida para ese número de jugadores. */
  rules: RuleConfig;
  first: 'random' | number;
  /** Pausa entre jugadas de la IA, en ms. */
  pace: number;
}

export interface HostDeps {
  now: () => number;
  random: Random;
  send: (to: Address, message: HostMessage) => void;
  /** Jugada de la IA para el estado real (la IA solo mira lo que vería una persona, ver engine/observe.ts). */
  think: (state: GameState, level: string) => Promise<Action>;
  /** Guarda la sala, para seguir si se recarga la página; null al cerrarla. */
  save: (room: SavedRoom | null) => void;
  onChange: () => void;
}

/** Una sala guardada. Los conjuntos de cartas vistas van como listas. */
export interface SavedRoom {
  v: number;
  at: number;
  code: string;
  rev: number;
  seats: HostSeat[];
  settings: RoomSettings;
  game: (Omit<HostGame, 'seen'> & { seen: number[][] }) | null;
}

export type NewSeat = { name: string; kind: 'human' | 'ai' | 'open'; level: string };

export class HostRoom {
  readonly code: string;
  rev = 1;
  seats: HostSeat[];
  settings: RoomSettings;
  /** Quién tiene conexión ahora. El anfitrión y la IA, siempre. */
  online: boolean[] = [];
  private readonly deps: HostDeps;
  private game: HostGame | null = null;
  /** Última señal de cada dispositivo. */
  private readonly heard = new Map<string, number>();
  private readonly kicked = new Set<string>();
  private beatAt = 0;
  private thinking = -1;
  private move: { step: number; action: Action } | null = null;
  private playAt = 0;
  private closed = false;

  /** `seats[0]` es el anfitrión. */
  constructor(deps: HostDeps, code: string, settings: RoomSettings, seats: readonly NewSeat[]) {
    this.deps = deps;
    this.code = code;
    this.settings = settings;
    this.seats = seats.map((s, i) => ({ name: cleanName(s.name), kind: i === 0 ? 'human' : s.kind === 'human' ? 'open' : s.kind, level: s.level, auto: false, id: null }));
    this.refreshOnline();
  }

  static restore(deps: HostDeps, saved: SavedRoom): HostRoom {
    const room = new HostRoom(deps, saved.code, saved.settings, []);
    room.seats = saved.seats;
    // Por si lo último que se envió no llegó a guardarse: la versión nueva tiene que ser mayor que cualquiera.
    room.rev = saved.rev + 1000;
    if (saved.game) room.game = { ...saved.game, seen: saved.game.seen.map((list) => new Set(list)) };
    room.refreshOnline();
    return room;
  }

  // ─────────────── Lo que ve cada uno ───────────────

  view(seat: number): RoomView {
    const g = this.game;
    return {
      code: this.code,
      rev: this.rev,
      seat,
      seats: this.seats.map(({ name, kind, level, auto }) => ({ name, kind, level, auto })),
      rules: this.settings.rules,
      game: g && {
        id: g.id,
        step: g.step,
        state: viewFor(g.state, g.seen[seat], this.deps.random),
        options: g.state.phase !== 'over' && toMove(g.state) === seat && !this.seats[seat].auto ? legalActions(g.state) : [],
      },
    };
  }

  private sendView(seat: number): void {
    const id = this.seats[seat].id;
    if (id) this.deps.send({ guest: id }, { t: 'view', view: this.view(seat), online: this.online });
  }

  /** Algo ha cambiado: versión nueva para todos. */
  private changed(): void {
    this.rev++;
    this.refreshOnline();
    this.save();
    this.seats.forEach((_, i) => this.sendView(i));
    this.deps.onChange();
  }

  /** Guarda la sala tal como está. */
  save(): void {
    const g = this.game;
    this.deps.save({
      v: PROTOCOL,
      at: this.deps.now(),
      code: this.code,
      rev: this.rev,
      seats: this.seats,
      settings: this.settings,
      game: g && { ...g, seen: g.seen.map((s) => [...s]) },
    });
  }

  private present(id: string | null): boolean {
    return id !== null && this.deps.now() - (this.heard.get(id) ?? -Infinity) < OFFLINE_AFTER;
  }

  private refreshOnline(): boolean {
    const next = this.seats.map((s, i) => i === 0 || s.kind === 'ai' || this.present(s.id));
    const same = next.length === this.online.length && next.every((x, i) => x === this.online[i]);
    if (!same) this.online = next;
    return !same;
  }

  // ─────────────── Mensajes de los invitados ───────────────

  receive(raw: unknown): void {
    const m = readGuest(raw);
    if (!m || this.closed) return;
    const seat = this.seats.findIndex((s) => s.id === m.id);
    if (m.t === 'hi') {
      if (m.v !== PROTOCOL) return this.refuse(m.id, 'version');
      if (this.kicked.has(m.id)) return this.refuse(m.id, 'kicked');
      this.heard.set(m.id, this.deps.now());
      if (seat < 0) return this.admit(m.id, m.name, m.claim);
      const s = this.seats[seat];
      if (s.auto) {
        // Ha vuelto: recupera su sitio.
        s.auto = false;
        return this.changed();
      }
      if (this.refreshOnline()) this.announce();
      if (m.rev !== this.rev) this.sendView(seat);
      return;
    }
    if (seat < 0) return;
    if (m.t === 'bye') {
      this.heard.delete(m.id);
      if (!this.game) this.release(seat);
      this.changed();
      return;
    }
    this.heard.set(m.id, this.deps.now());
    if (!this.game || m.game !== this.game.id || m.step !== this.game.step || !this.play(seat, m.action)) this.sendView(seat);
  }

  private refuse(id: string, why: Refusal): void {
    const vacant = why === 'started' ? this.seats.flatMap((s, seat) => (this.vacant(seat) ? [{ seat, name: s.name }] : [])) : [];
    this.deps.send({ guest: id }, { t: 'no', why, vacant });
  }

  /** ¿Puede ocuparlo alguien nuevo? */
  private vacant(seat: number): boolean {
    const s = this.seats[seat];
    return seat > 0 && s !== undefined && s.kind !== 'ai' && !this.present(s.id);
  }

  private admit(id: string, name: string, claim?: number): void {
    if (this.game) {
      if (claim === undefined || !this.vacant(claim)) return this.refuse(id, 'started');
      const s = this.seats[claim];
      // Un asiento que nadie había ocupado toma el nombre de quien llega; el de alguien que se fue conserva el suyo.
      if (s.id === null) s.name = this.freeName(name, claim);
      Object.assign(s, { id, auto: false, kind: 'human' });
      return this.changed();
    }
    // Primero los asientos libres; si no quedan, el de alguien que se ha ido (quizá quien vuelve con otro navegador).
    let seat = this.seats.findIndex((s) => s.kind === 'open');
    if (seat < 0) seat = this.seats.findIndex((_, i) => this.vacant(i));
    if (seat < 0) return this.refuse(id, 'full');
    this.seats[seat] = { ...this.seats[seat], id, kind: 'human', name: this.freeName(name, seat), auto: false };
    this.changed();
  }

  /** El nombre, con un número detrás si ya hay alguien que se llama igual. */
  private freeName(name: string, seat: number): string {
    const base = cleanName(name) || `${seat + 1}`;
    const taken = new Set(this.seats.filter((s, i) => i !== seat && s.kind !== 'open').map((s) => s.name.toLowerCase()));
    let out = base;
    for (let k = 2; taken.has(out.toLowerCase()); k++) out = `${base.slice(0, 13)} ${k}`;
    return out;
  }

  private release(seat: number): void {
    this.seats[seat] = { ...this.seats[seat], id: null, kind: 'open', name: '' };
  }

  private announce(): void {
    this.beatAt = this.deps.now();
    this.deps.send('all', { t: 'beat', rev: this.rev, online: this.online });
    this.deps.onChange();
  }

  // ─────────────── Lo que decide el anfitrión ───────────────

  /** Antes de empezar: dejar un asiento abierto o dárselo a la IA. Si había alguien, sale de la sala. */
  setSeat(seat: number, kind: 'open' | 'ai', level = this.seats[seat]?.level ?? 'normal', name = ''): void {
    if (this.game || seat < 1 || !this.seats[seat]) return;
    this.kick(seat);
    this.seats[seat] = { id: null, kind, level, auto: false, name: kind === 'ai' ? this.freeName(name, seat) : '' };
    this.changed();
  }

  addSeat(): void {
    if (this.game || this.seats.length >= MAX_SEATS) return;
    this.seats.push({ id: null, kind: 'open', level: 'normal', auto: false, name: '' });
    this.changed();
  }

  removeSeat(seat: number): void {
    if (this.game || seat < 1 || this.seats.length <= MIN_SEATS || !this.seats[seat]) return;
    this.kick(seat);
    this.seats.splice(seat, 1);
    this.changed();
  }

  private kick(seat: number): void {
    const id = this.seats[seat].id;
    if (!id) return;
    this.kicked.add(id);
    this.refuse(id, 'kicked');
  }

  /** Reglas nuevas: dependen del número de jugadores (los equipos, por ejemplo). */
  setRules(rules: RuleConfig): void {
    if (this.game) return;
    this.settings = { ...this.settings, rules };
    this.changed();
  }

  /** Empieza una partida. En los asientos que siguen libres juega la IA, con los nombres de `spare`, hasta que alguien los ocupe. */
  start(spare: readonly string[]): void {
    this.seats.forEach((s, i) => {
      if (s.kind === 'open') Object.assign(s, { kind: 'human', auto: true, name: this.freeName(spare[i] ?? '', i) });
    });
    const { rules, first } = this.settings;
    const numPlayers = this.seats.length;
    const state = secretIds(
      createGame({
        numPlayers,
        config: rules,
        seed: Math.floor(this.deps.random() * 0xffffffff),
        firstPlayer: first === 'random' || first >= numPlayers ? undefined : first,
        record: true,
      }),
      this.deps.random,
    );
    const seen: Seen = this.seats.map(() => new Set<number>());
    look(state, seen);
    this.game = { id: Math.floor(this.deps.random() * 1e9), step: 0, state, seen };
    this.playAt = this.deps.now() + this.settings.pace;
    this.move = null;
    this.changed();
  }

  /** Vuelve a la sala de espera, para cambiar de jugadores. */
  toLobby(): void {
    if (!this.game) return;
    this.game = null;
    this.seats.forEach((s, i) => {
      if (i > 0 && s.kind === 'human' && s.id === null) this.release(i);
      else s.auto = false;
    });
    this.changed();
  }

  act(action: Action): void {
    this.play(0, action);
  }

  /** Que la IA juegue por alguien que no está, o deje de hacerlo. */
  setAuto(seat: number, auto: boolean): void {
    const s = this.seats[seat];
    if (!s || seat < 1 || s.kind !== 'human' || s.auto === auto) return;
    s.auto = auto;
    this.playAt = this.deps.now() + this.settings.pace;
    this.changed();
  }

  close(): void {
    this.closed = true;
    this.deps.send('all', { t: 'closed' });
    this.deps.save(null);
  }

  // ─────────────── La partida ───────────────

  private play(seat: number, action: Action): boolean {
    const g = this.game;
    if (!g || g.state.phase === 'over' || toMove(g.state) !== seat) return false;
    // Se hace la jugada legal que equivale a la pedida, nunca la pedida: puede venir de fuera y traer cualquier cosa.
    let legal: Action | undefined;
    try {
      const key = actionKey(g.state, action);
      const same = legalActions(g.state).filter((a) => actionKey(g.state, a) === key);
      legal = same.find((a) => 'card' in a && 'card' in action && a.card === action.card) ?? same[0];
    } catch {
      legal = undefined;
    }
    if (!legal) return false;

    const before = g.state.events!.length;
    const next = cloneState(g.state, true);
    applyAction(next, legal);
    const { state, retired } = renewIds(next, before, this.deps.random);
    look(state, g.seen, retired);
    const resolved = state.events!.slice(before).some((e) => e.e === 'resolve' || e.e === 'failed');
    this.game = { ...g, state, step: g.step + 1 };
    this.move = null;
    this.playAt = this.deps.now() + (resolved ? Math.max(RESULT_PAUSE, this.settings.pace) : this.settings.pace);
    this.changed();
    return true;
  }

  tick(): void {
    if (this.closed) return;
    const now = this.deps.now();
    if (this.refreshOnline() || now - this.beatAt >= HELLO_EVERY) this.announce();

    const g = this.game;
    if (!g || g.state.phase === 'over') return;
    const seat = toMove(g.state);
    const s = this.seats[seat];
    if (s.kind !== 'ai' && !s.auto) return;
    if (this.move && this.move.step === g.step) {
      if (now >= this.playAt) this.play(seat, this.move.action);
      return;
    }
    if (this.thinking === g.step) return;
    this.thinking = g.step;
    const level = s.kind === 'ai' && s.level in DIFFICULTY ? s.level : 'normal';
    const { id, step, state } = g;
    const done = (action: Action): void => {
      if (this.thinking === step) this.thinking = -1;
      if (this.game?.id === id && this.game.step === step) this.move = { step, action };
    };
    // Si la IA fallara, la partida no se para: hace la primera jugada legal.
    this.deps.think(state, level).then(done, () => done(legalActions(state)[0]));
  }
}
