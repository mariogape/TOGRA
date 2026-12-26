/**
 * Cliente MQTT 3.1.1 sobre WebSocket, con lo justo para una sala: conectarse, suscribirse, publicar sin acuse
 * (QoS 0) y volver a conectarse solo. Lo que se pierda por el camino lo repite el protocolo de la sala
 * (host.ts y guest.ts), así que aquí no hace falta más.
 *
 * No usa temporizadores propios: quien lo crea llama a `tick` varias veces por segundo (ver clock.ts).
 */

const CONNECT = 0x10;
const CONNACK = 2;
const PUBLISH = 0x30;
const SUBSCRIBE = 0x82;
const SUBACK = 9;
const PINGREQ = 0xc0;

/** Segundos sin noticias tras los que el servidor da por muerta la conexión. Holgado: los móviles duermen. */
const KEEP_ALIVE = 120;
const PING_EVERY = 30_000;
/** Un servidor que no contesta en este tiempo se da por caído. */
const SILENCE = 45_000;
const CONNECT_TIMEOUT = 15_000;
const RETRY = [1000, 2000, 4000, 8000, 15_000];

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function text(s: string): Uint8Array {
  const body = encoder.encode(s);
  const out = new Uint8Array(body.length + 2);
  out[0] = body.length >> 8;
  out[1] = body.length & 255;
  out.set(body, 2);
  return out;
}

/** Un paquete: cabecera, longitud (de 7 en 7 bits) y cuerpo. */
export function packet(header: number, ...parts: readonly Uint8Array[]): Uint8Array {
  let length = 0;
  for (const p of parts) length += p.length;
  const size: number[] = [];
  let n = length;
  do {
    const low = n % 128;
    n = Math.floor(n / 128);
    size.push(n ? low | 128 : low);
  } while (n);
  const out = new Uint8Array(1 + size.length + length);
  out[0] = header;
  out.set(size, 1);
  let at = 1 + size.length;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Saca los paquetes completos que haya en `buffer`; `rest` es lo que falta por completar. */
export function unpack(buffer: Uint8Array): { packets: { header: number; body: Uint8Array }[]; rest: Uint8Array } {
  const packets: { header: number; body: Uint8Array }[] = [];
  let start = 0;
  for (;;) {
    let at = start + 1;
    let length = 0;
    let scale = 1;
    let complete = false;
    while (at < buffer.length) {
      const b = buffer[at++];
      length += (b & 127) * scale;
      scale *= 128;
      if (!(b & 128)) {
        complete = true;
        break;
      }
    }
    if (!complete || buffer.length < at + length) return { packets, rest: buffer.slice(start) };
    packets.push({ header: buffer[start], body: buffer.slice(at, at + length) });
    start = at + length;
  }
}

/** Lo que se usa de un WebSocket; en las pruebas se pasa uno de mentira. */
export interface Socket {
  binaryType: string;
  onopen: ((ev: never) => void) | null;
  onclose: ((ev: never) => void) | null;
  onerror: ((ev: never) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  send(data: Uint8Array): void;
  close(): void;
}

export interface MqttOptions {
  url: string;
  topics: readonly string[];
  onMessage: (topic: string, payload: Uint8Array) => void;
  onStatus: () => void;
  socket?: (url: string) => Socket;
}

export class MqttClient {
  /** Conectado y suscrito: lo que se publique ahora sale. */
  open = false;
  private readonly options: MqttOptions;
  private socket: Socket | null = null;
  private buffer: Uint8Array = new Uint8Array(0);
  private failures = 0;
  private retryAt = 0;
  private startedAt = 0;
  private heardAt = 0;
  private pingAt = 0;
  private closed = false;

  constructor(options: MqttOptions) {
    this.options = options;
  }

  tick(now: number): void {
    if (this.closed) return;
    if (!this.socket) {
      if (now >= this.retryAt) this.connect(now);
      return;
    }
    if (!this.open) {
      if (now - this.startedAt > CONNECT_TIMEOUT) this.drop(now);
      return;
    }
    if (this.heardAt === 0) this.heardAt = now;
    if (now - this.heardAt > SILENCE) this.drop(now);
    else if (now - this.pingAt > PING_EVERY) {
      this.pingAt = now;
      this.write(packet(PINGREQ));
    }
  }

  /** El dispositivo ha vuelto a la vida (pantalla encendida, red recuperada): no esperar al siguiente intento. */
  wake(now: number): void {
    if (this.closed) return;
    this.retryAt = 0;
    this.failures = 0;
    // Un móvil dormido deja conexiones que parecen abiertas y no lo están: si lleva rato callada, se rehace.
    if (this.open && now - this.heardAt > 10_000) this.drop(now);
    this.tick(now);
  }

  publish(topic: string, payload: Uint8Array): boolean {
    return this.open && this.write(packet(PUBLISH, text(topic), payload));
  }

  close(): void {
    this.closed = true;
    this.discard();
  }

  private connect(now: number): void {
    this.startedAt = now;
    this.buffer = new Uint8Array(0);
    let socket: Socket;
    try {
      socket = this.options.socket ? this.options.socket(this.options.url) : (new WebSocket(this.options.url, 'mqtt') as unknown as Socket);
    } catch {
      this.failed(now);
      return;
    }
    this.socket = socket;
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => {
      const id = `togra${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 8)}`;
      // Versión 4 (3.1.1), sesión limpia.
      this.write(packet(CONNECT, text('MQTT'), Uint8Array.of(4, 2, KEEP_ALIVE >> 8, KEEP_ALIVE & 255), text(id)));
    };
    socket.onmessage = (ev) => this.read(new Uint8Array(ev.data as ArrayBuffer));
    const lost = (): void => {
      if (this.socket === socket) this.drop(Date.now());
    };
    socket.onclose = lost;
    socket.onerror = lost;
  }

  private read(chunk: Uint8Array): void {
    this.heardAt = Date.now();
    const joined = new Uint8Array(this.buffer.length + chunk.length);
    joined.set(this.buffer);
    joined.set(chunk, this.buffer.length);
    const { packets, rest } = unpack(joined);
    this.buffer = rest;
    for (const { header, body } of packets) {
      const type = header >> 4;
      if (type === CONNACK) {
        if (body[1] !== 0) return this.drop(Date.now());
        const list = this.options.topics.flatMap((t) => [text(t), Uint8Array.of(0)]);
        this.write(packet(SUBSCRIBE, Uint8Array.of(0, 1), ...list));
      } else if (type === SUBACK) {
        this.failures = 0;
        this.pingAt = Date.now();
        this.open = true;
        this.options.onStatus();
      } else if (type === PUBLISH >> 4) {
        const size = (body[0] << 8) | body[1];
        this.options.onMessage(decoder.decode(body.subarray(2, 2 + size)), body.slice(2 + size));
      }
    }
  }

  private write(bytes: Uint8Array): boolean {
    try {
      this.socket?.send(bytes);
      return this.socket !== null;
    } catch {
      return false;
    }
  }

  private drop(now: number): void {
    this.discard();
    this.failed(now);
  }

  private failed(now: number): void {
    this.retryAt = now + RETRY[Math.min(this.failures, RETRY.length - 1)];
    this.failures++;
  }

  private discard(): void {
    const socket = this.socket;
    this.socket = null;
    this.heardAt = 0;
    if (socket) {
      socket.onopen = socket.onclose = socket.onerror = socket.onmessage = null;
      try {
        socket.close();
      } catch {
        // Ya estaba cerrado.
      }
    }
    if (this.open) {
      this.open = false;
      this.options.onStatus();
    }
  }
}
