/**
 * Una sala abierta en este navegador: une la lógica de la sala (host.ts, guest.ts) con la red, el reloj, el hilo
 * de la IA y lo que se guarda para poder volver tras recargar la página.
 */
import { DIFFICULTY } from '../ai/index.ts';
import type { Action, GameState } from '../engine/index.ts';
import type { AiRequest, AiResponse } from '../ui/aiWorker.ts';
import { openChannel, type Address, type Channel } from './channel.ts';
import { startClock } from './clock.ts';
import { cleanCode, isCode, newCode, secureRandom } from './code.ts';
import { GuestRoom } from './guest.ts';
import { HostRoom, type HostDeps, type NewSeat, type RoomSettings, type SavedRoom } from './host.ts';
import { PROTOCOL, type GuestMessage, type HostMessage, type RoomView } from './protocol.ts';

/** Dirección pública del juego: la de los enlaces de invitación cuando la partida se abre desde el propio equipo. */
export const PUBLISHED_URL = 'https://mariogape.github.io/TOGRA/';

const SAVED = 'togra.room';
const DEVICE = 'togra.device';
const JOINED = 'togra.joined';
const NAME = 'togra.name';
/** Una sala de hace más tiempo ya no se ofrece. */
const FORGET_AFTER = 24 * 60 * 60 * 1000;

interface Common {
  readonly code: string;
  subscribe: (listener: () => void) => () => void;
  /** Cambia cada vez que hay algo nuevo que pintar. */
  version: () => number;
  view: () => RoomView | null;
  online: () => readonly boolean[];
  /** Hay conexión con algún servidor de mensajes. */
  connected: () => boolean;
  act: (action: Action) => void;
  leave: () => void;
}

export interface HostSession extends Common {
  readonly kind: 'host';
  readonly room: HostRoom;
}

export interface GuestSession extends Common {
  readonly kind: 'guest';
  readonly room: GuestRoom;
}

export type RoomSession = HostSession | GuestSession;

// ─────────────── Memoria del navegador ───────────────

function read(store: 'local' | 'session', key: string): string | null {
  try {
    return (store === 'local' ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function write(store: 'local' | 'session', key: string, value: string | null): void {
  try {
    const s = store === 'local' ? localStorage : sessionStorage;
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    // Sin almacenamiento disponible: si se recarga la página habrá que volver a entrar.
  }
}

/** El nombre con el que se jugó en línea la última vez. */
export const rememberedName = (): string => read('local', NAME) ?? '';

export function savedRoom(): SavedRoom | null {
  try {
    const saved = JSON.parse(read('local', SAVED) ?? 'null') as SavedRoom | null;
    return saved && saved.v === PROTOCOL && isCode(saved.code) && Date.now() - saved.at < FORGET_AFTER ? saved : null;
  } catch {
    return null;
  }
}

export const forgetRoom = (): void => write('local', SAVED, null);

/** ¿Estaba esta pestaña en esa sala antes de recargarse? */
export const wasIn = (code: string): boolean => read('session', JOINED) === code;

// ─────────────── La clave en la dirección ───────────────

/** Clave que trae el enlace (…#sala=KXMRTP), o null. Va tras la almohadilla para que no salga del navegador. */
export function codeInUrl(): string | null {
  const m = /[#&](?:sala|room)=([^&]+)/i.exec(location.hash);
  const code = m ? cleanCode(decodeURIComponent(m[1])) : '';
  return isCode(code) ? code : null;
}

function showInUrl(code: string | null): void {
  history.replaceState(null, '', `${location.pathname}${location.search}${code ? `#sala=${code}` : ''}`);
}

export function inviteLink(code: string): string {
  const local = /^(localhost|127\.|\[::1\])/.test(location.hostname);
  return `${local ? PUBLISHED_URL : `${location.origin}${location.pathname}`}#sala=${code}`;
}

// ─────────────── Una sola pestaña por jugador ───────────────

/** Reserva un nombre entre las pestañas de este navegador; null si ya lo tiene otra. */
function reserve(name: string): Promise<(() => void) | null> {
  if (!navigator.locks) return Promise.resolve(() => {});
  return new Promise((done) => {
    void navigator.locks.request(name, { ifAvailable: true }, (lock) => {
      if (!lock) {
        done(null);
        return undefined;
      }
      return new Promise<void>((release) => done(release));
    });
  });
}

/** Al recargar, la página anterior puede tardar un momento en soltar su reserva. */
async function reserveSoon(name: string): Promise<(() => void) | null> {
  for (let i = 0; i < 4; i++) {
    const release = await reserve(name);
    if (release) return release;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
}

/** Identificador de este jugador. Otra pestaña del mismo navegador es otro jugador. */
async function deviceId(): Promise<{ id: string; release: () => void }> {
  for (const id of new Set([read('session', DEVICE), read('local', DEVICE)])) {
    const release = id && (await reserveSoon(`${DEVICE}.${id}`));
    if (id && release) {
      write('session', DEVICE, id);
      return { id, release };
    }
  }
  const id = crypto.randomUUID();
  write('session', DEVICE, id);
  if (!read('local', DEVICE)) write('local', DEVICE, id);
  return { id, release: (await reserve(`${DEVICE}.${id}`)) ?? (() => {}) };
}

// ─────────────── Lo común a anfitrión e invitado ───────────────

interface Plumbing {
  send: (to: Address, message: HostMessage | GuestMessage) => void;
  changed: () => void;
  common: Pick<Common, 'subscribe' | 'version' | 'connected'>;
  /** Pone la sala en marcha cuando ya existe quien atiende los mensajes. */
  start: (receive: (message: unknown) => void, tick: () => void) => void;
  stop: () => void;
}

async function plumb(code: string, listen: readonly Address[]): Promise<Plumbing> {
  const listeners = new Set<() => void>();
  let version = 0;
  const changed = (): void => {
    version++;
    for (const l of listeners) l();
  };
  let receive: (message: unknown) => void = () => {};
  const channel: Channel = await openChannel(code, listen, (m) => receive(m), changed);
  let stopClock = (): void => {};

  // La pantalla no se apaga mientras se espera el turno.
  let screen: WakeLockSentinel | null = null;
  const keepAwake = (): void => {
    if (document.visibilityState !== 'visible') return;
    navigator.wakeLock?.request('screen').then(
      (lock) => (screen = lock),
      () => {},
    );
  };
  const wake = (): void => {
    if (document.visibilityState !== 'visible') return;
    channel.wake(Date.now());
    keepAwake();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', wake);

  return {
    send: (to, message) => channel.send(to, message),
    changed,
    common: {
      subscribe: (l) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
      version: () => version,
      connected: () => channel.open,
    },
    start(onMessage, tick) {
      receive = onMessage;
      channel.tick(Date.now());
      stopClock = startClock(() => {
        channel.tick(Date.now());
        tick();
      });
      keepAwake();
    },
    stop() {
      stopClock();
      channel.close();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('pageshow', wake);
      void screen?.release();
      write('session', JOINED, null);
      showInUrl(null);
    },
  };
}

/** Jugadas de la IA en un hilo aparte. */
function thinker(): { think: HostDeps['think']; stop: () => void } {
  let worker: Worker | null = null;
  let last = 0;
  return {
    think(state: GameState, level: string) {
      worker ??= new Worker(new URL('../ui/aiWorker.ts', import.meta.url), { type: 'module' });
      const w = worker;
      const id = ++last;
      return new Promise((done, fail) => {
        const answer = (msg: MessageEvent<AiResponse>): void => {
          if (msg.data.id !== id) return;
          w.removeEventListener('message', answer);
          if (msg.data.action) done(msg.data.action);
          else fail(new Error(msg.data.error));
        };
        w.addEventListener('message', answer);
        w.addEventListener('error', () => fail(new Error('La IA ha fallado.')), { once: true });
        const spec = (DIFFICULTY[level] ?? DIFFICULTY.normal).spec;
        w.postMessage({ id, state: { ...state, events: null }, spec, seed: Math.floor(secureRandom() * 0xffffffff) } satisfies AiRequest);
      });
    },
    stop() {
      worker?.terminate();
      worker = null;
    },
  };
}

// ─────────────── Abrir y entrar ───────────────

async function host(code: string, make: (deps: HostDeps) => HostRoom, release: () => void): Promise<HostSession> {
  const pipe = await plumb(code, ['host']);
  const ai = thinker();
  const room = make({
    now: () => Date.now(),
    random: secureRandom,
    send: pipe.send,
    think: ai.think,
    save: (saved) => write('local', SAVED, saved && JSON.stringify(saved)),
    onChange: pipe.changed,
  });
  room.save();
  // La vista se rehace solo cuando cambia la sala: la mesa compara estados para saber qué repintar.
  let view: RoomView | null = null;
  pipe.start(
    (m) => room.receive(m),
    () => room.tick(),
  );
  showInUrl(code);
  return {
    kind: 'host',
    code,
    room,
    ...pipe.common,
    view: () => (view?.rev === room.rev ? view : (view = room.view(0))),
    online: () => room.online,
    act: (a) => room.act(a),
    leave() {
      room.close();
      ai.stop();
      pipe.stop();
      release();
    },
  };
}

export async function createRoom(settings: RoomSettings, seats: readonly NewSeat[]): Promise<HostSession> {
  const code = newCode();
  write('local', NAME, seats[0].name);
  const release = (await reserve(`${SAVED}.${code}`)) ?? ((): void => {});
  return host(code, (deps) => new HostRoom(deps, code, settings, seats), release);
}

/** Vuelve a la sala guardada en este navegador. Devuelve null si ya está abierta en otra pestaña. */
export async function resumeRoom(saved: SavedRoom): Promise<HostSession | null> {
  const release = await reserveSoon(`${SAVED}.${saved.code}`);
  if (!release) return null;
  return host(saved.code, (deps) => HostRoom.restore(deps, saved), release);
}

export async function joinRoom(code: string, name: string): Promise<GuestSession> {
  const { id, release } = await deviceId();
  write('local', NAME, name);
  write('session', JOINED, code);
  const pipe = await plumb(code, ['all', { guest: id }]);
  const room = new GuestRoom({ now: () => Date.now(), send: pipe.send, onChange: pipe.changed }, code, id, name);
  // Mientras nadie contesta no hay cambios que avisen: el aviso de «no responde nadie» tiene que salir solo.
  let warned = false;
  pipe.start(
    (m) => room.receive(m),
    () => {
      room.tick();
      if (room.unanswered !== warned) {
        warned = room.unanswered;
        pipe.changed();
      }
    },
  );
  showInUrl(code);
  return {
    kind: 'guest',
    code,
    room,
    ...pipe.common,
    view: () => room.view,
    online: () => room.online,
    act: (a) => room.act(a),
    leave() {
      room.leave();
      pipe.stop();
      release();
    },
  };
}
