/**
 * El canal de una sala: lo que se envía sale por todos los servidores a la vez y lo que llega repetido se atiende
 * una sola vez. Así basta con que funcione uno de ellos.
 */
import { roomKeys, seal, sealId, unseal } from './code.ts';
import { MqttClient } from './mqtt.ts';

/**
 * Servidores MQTT públicos y gratuitos, sin cuenta. No dan ninguna garantía de servicio: para algo más que partidas
 * entre amigos, conviene poner aquí uno propio (cualquiera que hable MQTT 3.1.1 sobre WebSocket sirve).
 */
export const SERVERS: readonly string[] = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];

/** Destinatario: quien creó la sala, todos los demás, o un invitado por su identificador. */
export type Address = 'host' | 'all' | { guest: string };

export interface Channel {
  readonly open: boolean;
  send(to: Address, message: unknown): void;
  tick(now: number): void;
  wake(now: number): void;
  close(): void;
}

const path = (to: Address): string => (to === 'host' ? 'h' : to === 'all' ? 'a' : `g/${to.guest}`);

export async function openChannel(code: string, listen: readonly Address[], onMessage: (message: unknown) => void, onStatus: () => void, servers = SERVERS): Promise<Channel> {
  const { topic, key } = await roomKeys(code);
  const seen = new Set<string>();
  // Los mensajes se descifran en segundo plano: en cadena, para entregarlos en el orden en que llegan.
  let inbox: Promise<void> = Promise.resolve();
  let outbox: Promise<void> = Promise.resolve();
  let closed = false;
  const receive = (_: string, payload: Uint8Array): void => {
    const id = sealId(payload);
    if (closed || seen.has(id)) return;
    seen.add(id);
    if (seen.size > 500) seen.delete(seen.values().next().value!);
    inbox = inbox.then(async () => {
      const message = await unseal(key, payload);
      if (message !== null && !closed) onMessage(message);
    });
  };
  const clients = servers.map((url) => new MqttClient({ url, topics: listen.map((to) => `${topic}/${path(to)}`), onMessage: receive, onStatus }));
  return {
    get open() {
      return clients.some((c) => c.open);
    },
    send(to, message) {
      // Se copia ya: el estado puede cambiar mientras se cifra.
      const copy = JSON.parse(JSON.stringify(message)) as unknown;
      outbox = outbox.then(async () => {
        const bytes = await seal(key, copy);
        for (const c of clients) c.publish(`${topic}/${path(to)}`, bytes);
      });
    },
    tick(now) {
      for (const c of clients) c.tick(now);
    },
    wake(now) {
      for (const c of clients) c.wake(now);
    },
    close() {
      closed = true;
      // Lo último que se envió (una despedida) sale antes de cortar.
      void outbox.then(() => setTimeout(() => clients.forEach((c) => c.close()), 300));
    },
  };
}
