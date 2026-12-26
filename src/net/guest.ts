/**
 * Un invitado en una sala: pide sitio, recibe su vista de la partida y manda sus jugadas, repitiéndolas hasta
 * que sabe que han llegado. Como el anfitrión, no sabe nada de redes ni de pantallas.
 */
import type { Action } from '../engine/index.ts';
import type { Address } from './channel.ts';
import { HELLO_EVERY, OFFLINE_AFTER, PROTOCOL, type GuestMessage, type HostMessage, type Refusal, type RoomView, type Vacancy } from './protocol.ts';

const ASK_EVERY = 1500;
const REPEAT_ACTION = 1500;

export type GuestStatus = 'joining' | 'in' | 'refused' | 'closed';

export interface GuestDeps {
  now: () => number;
  send: (to: Address, message: GuestMessage) => void;
  onChange: () => void;
}

export class GuestRoom {
  readonly code: string;
  readonly id: string;
  status: GuestStatus = 'joining';
  why: Refusal | null = null;
  vacant: Vacancy[] = [];
  view: RoomView | null = null;
  online: boolean[] = [];
  /** El anfitrión da señales de vida. */
  hostOnline = false;
  /** Jugada enviada de la que aún no hay noticias. */
  sending: { game: number; step: number; action: Action } | null = null;
  private readonly deps: GuestDeps;
  private readonly name: string;
  private readonly since: number;
  private claiming: number | undefined;
  private heardAt = -Infinity;
  private helloAt = -Infinity;
  private actAt = -Infinity;

  constructor(deps: GuestDeps, code: string, id: string, name: string) {
    this.deps = deps;
    this.code = code;
    this.id = id;
    this.name = name;
    this.since = deps.now();
  }

  /** Lleva un rato llamando y no contesta nadie: la clave está mal o la sala no está abierta. */
  get unanswered(): boolean {
    return this.status === 'joining' && this.deps.now() - this.since > 9000;
  }

  receive(raw: unknown): void {
    const m = raw as HostMessage | null;
    if (!m || typeof m !== 'object' || this.status === 'closed') return;
    this.heardAt = this.deps.now();
    this.hostOnline = true;
    switch (m.t) {
      case 'view':
        // Llegan por dos caminos y pueden adelantarse: una vista anterior a la que hay no sirve.
        if (this.view && m.view.rev < this.view.rev) return;
        this.view = m.view;
        this.online = m.online;
        this.status = 'in';
        this.why = null;
        this.claiming = undefined;
        if (this.sending && (m.view.game?.id !== this.sending.game || m.view.game.step !== this.sending.step)) this.sending = null;
        break;
      case 'beat':
        this.online = m.online;
        // Se ha perdido una vista: pedirla ya, sin esperar al saludo siguiente.
        if (this.view && m.rev > this.view.rev) this.hello(1000);
        break;
      case 'no':
        this.status = m.why === 'kicked' ? 'closed' : 'refused';
        this.why = m.why;
        this.vacant = m.vacant;
        break;
      case 'closed':
        this.status = 'closed';
        this.why = null;
        break;
      default:
        return;
    }
    this.deps.onChange();
  }

  tick(): void {
    if (this.status === 'closed') return;
    const now = this.deps.now();
    this.hello(this.status === 'joining' ? ASK_EVERY : HELLO_EVERY);
    if (this.sending && now - this.actAt >= REPEAT_ACTION) this.sendAction();
    const hostOnline = now - this.heardAt < OFFLINE_AFTER;
    if (hostOnline !== this.hostOnline) {
      this.hostOnline = hostOnline;
      this.deps.onChange();
    }
  }

  private hello(every: number): void {
    const now = this.deps.now();
    if (now - this.helloAt < every) return;
    this.helloAt = now;
    this.deps.send('host', { t: 'hi', v: PROTOCOL, id: this.id, name: this.name, rev: this.view?.rev ?? 0, ...(this.claiming === undefined ? {} : { claim: this.claiming }) });
  }

  private sendAction(): void {
    if (!this.sending) return;
    this.actAt = this.deps.now();
    this.deps.send('host', { t: 'act', id: this.id, ...this.sending });
  }

  act(action: Action): void {
    const g = this.view?.game;
    if (!g || this.sending || !g.options.length) return;
    this.sending = { game: g.id, step: g.step, action };
    this.sendAction();
    this.deps.onChange();
  }

  /** Ocupar el asiento de alguien que no está, en una partida empezada. */
  claim(seat: number): void {
    this.claiming = seat;
    this.hello(0);
  }

  leave(): void {
    this.deps.send('host', { t: 'bye', id: this.id });
    this.status = 'closed';
  }
}
