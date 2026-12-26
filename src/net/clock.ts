/**
 * El pulso de una sala: llama a `tick` cuatro veces por segundo. Late en un hilo aparte porque el navegador frena
 * los temporizadores de las pestañas que no se ven hasta uno por minuto, y con eso la partida se pararía.
 */
const BEAT = 250;

export function startClock(tick: () => void): () => void {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${BEAT})`], { type: 'text/javascript' }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = tick;
    return () => worker.terminate();
  } catch {
    const timer = setInterval(tick, BEAT);
    return () => clearInterval(timer);
  }
}
