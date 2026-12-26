/**
 * Controlador de una partida en la interfaz: estado del motor, turnos de la IA en un hilo
 * aparte, cola de resoluciones de desafío y paso de dispositivo entre jugadores humanos.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTY } from '../ai/index.ts';
import { applyAction, cloneState, createGame, isLegal, legalActions, toMove } from '../engine/index.ts';
import type { Action, GameEvent, GameState } from '../engine/index.ts';
import type { AiRequest, AiResponse } from './aiWorker.ts';
import { useLang } from './i18n.ts';
import { seatName } from './labels.ts';
import { buildConfig, type GameSettings } from './settings.ts';

export type ResolutionEvent = Extract<GameEvent, { e: 'resolve' | 'failed' }>;

export interface GameController {
  state: GameState;
  settings: GameSettings;
  names: string[];
  seed: number;
  /** Jugador cuya mano se muestra; -1 en modo espectador. */
  viewer: number;
  /** ¿Puede verse la mano del jugador p? */
  canSee: (p: number) => boolean;
  /** Resolución de desafío pendiente de mostrar. */
  resolution: ResolutionEvent | null;
  /** Hay que pasar el dispositivo al jugador humano en turno. */
  handoff: boolean;
  /** La IA está calculando su jugada. */
  thinking: boolean;
  /** Jugadas disponibles para el humano en este momento (vacío si no le toca decidir). */
  options: Action[];
  /** Jugador que debe decidir ahora (el del turno, o el dueño de una carta desterrada). */
  decider: number;
  paused: boolean;
  error: string | null;
  act: (a: Action) => void;
  dismissResolution: () => void;
  confirmHandoff: () => void;
  setPaused: (p: boolean) => void;
  restart: () => void;
  /** Partida en línea, con cada jugador en su dispositivo; sin esto, todos juegan en este. */
  room?: RoomControls;
}

export interface RoomControls {
  code: string;
  /** Este dispositivo es el que creó la sala y lleva la partida. */
  isHost: boolean;
  hostName: string;
  /** Por jugador: tiene conexión. */
  online: readonly boolean[];
  /** Por jugador: la IA juega por él mientras no está. */
  auto: readonly boolean[];
  /** La jugada se ha enviado y aún no se ha confirmado. */
  sending: boolean;
  /** Problema de conexión que hay que contar, o null. */
  trouble: string | null;
  setAuto: (player: number, auto: boolean) => void;
  /** Volver a la sala de espera con los mismos jugadores (solo quien la creó). */
  toLobby: () => void;
}

function newSeed(settings: GameSettings): number {
  const fixed = settings.seed.trim();
  return fixed ? Number(fixed) >>> 0 : Math.floor(Math.random() * 0xffffffff) >>> 0;
}

function startGame(settings: GameSettings, seed: number): GameState {
  return createGame({
    numPlayers: settings.seats.length,
    config: buildConfig(settings),
    seed,
    firstPlayer: settings.first === 'random' ? undefined : settings.first,
    record: true,
  });
}

export function useGame(settings: GameSettings): GameController {
  const [seed, setSeed] = useState(() => newSeed(settings));
  const [state, setState] = useState<GameState>(() => startGame(settings, seed));
  const [dismissed, setDismissed] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const humans = useMemo(() => settings.seats.map((s, i) => (s.kind === 'human' ? i : -1)).filter((i) => i >= 0), [settings]);
  const [activeHuman, setActiveHuman] = useState(() => (humans.length === 1 ? humans[0] : -1));

  const workerRef = useRef<Worker | null>(null);
  const requestId = useRef(0);

  const lang = useLang();
  const names = useMemo(() => settings.seats.map((s) => seatName(s.name)), [settings, lang]);

  // Resoluciones de desafío: se muestran una a una, en orden.
  const resolutions = useMemo(
    () => (state.events ?? []).filter((ev): ev is ResolutionEvent => ev.e === 'resolve' || ev.e === 'failed'),
    [state],
  );
  const resolution = resolutions[dismissed] ?? null;

  const over = state.phase === 'over';
  const decider = toMove(state);
  const currentIsHuman = !over && settings.seats[decider].kind === 'human';
  const handoff = humans.length > 1 && currentIsHuman && !resolution && activeHuman !== decider;
  const viewer = humans.length === 0 ? -1 : humans.length === 1 ? humans[0] : activeHuman;

  const canSee = useCallback(
    (p: number): boolean => {
      if (humans.length === 0) return true; // espectador: todo a la vista
      if (over) return true;
      if (humans.length === 1) return p === humans[0];
      return p === activeHuman && decider === activeHuman && !handoff;
    },
    [humans, activeHuman, decider, handoff, over],
  );

  const options = useMemo(
    () => (currentIsHuman && !resolution && !handoff ? legalActions(state) : []),
    [state, currentIsHuman, resolution, handoff],
  );

  const act = useCallback((a: Action) => {
    setState((prev) => {
      if (prev.phase === 'over' || !isLegal(prev, a)) return prev;
      const next = cloneState(prev, true);
      applyAction(next, a);
      return next;
    });
  }, []);

  // Turnos de la IA.
  useEffect(() => {
    if (over || resolution || paused || error) return;
    const seat = settings.seats[toMove(state)];
    if (seat.kind !== 'ai') return;

    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./aiWorker.ts', import.meta.url), { type: 'module' });
    }
    const worker = workerRef.current;
    const id = ++requestId.current;
    const started = performance.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setThinking(true);

    const onMessage = (msg: MessageEvent<AiResponse>): void => {
      if (msg.data.id !== id) return;
      worker.removeEventListener('message', onMessage);
      if (msg.data.error || !msg.data.action) {
        setThinking(false);
        setError(msg.data.error ?? 'La IA no devolvió ninguna jugada.');
        return;
      }
      const action = msg.data.action;
      // Ritmo de juego: que las jugadas de la IA se puedan seguir.
      const wait = Math.max(0, settings.pace - (performance.now() - started));
      timer = setTimeout(() => {
        setThinking(false);
        act(action);
      }, wait);
    };
    worker.addEventListener('message', onMessage);
    const spec = DIFFICULTY[seat.level]?.spec ?? DIFFICULTY.normal.spec;
    const req: AiRequest = {
      id,
      state: { ...state, events: null },
      spec,
      seed: (seed ^ Math.imul(state.turn + 1, 0x9e3779b1) ^ ((state.events?.length ?? 0) << 8)) >>> 0,
    };
    worker.postMessage(req);

    return () => {
      worker.removeEventListener('message', onMessage);
      if (timer !== undefined) clearTimeout(timer);
      requestId.current++;
      setThinking(false);
    };
  }, [state, over, resolution, paused, error, settings, seed, act]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  const dismissResolution = useCallback(() => setDismissed((n) => n + 1), []);

  const restart = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    const s = newSeed(settings);
    setSeed(s);
    setState(startGame(settings, s));
    setDismissed(0);
    setThinking(false);
    setError(null);
    setPaused(false);
    setActiveHuman(humans.length === 1 ? humans[0] : -1);
  }, [settings, humans]);

  return {
    state,
    settings,
    names,
    seed,
    viewer,
    canSee,
    resolution,
    handoff,
    thinking,
    options,
    decider,
    paused,
    error,
    act,
    dismissResolution,
    confirmHandoff: () => setActiveHuman(decider),
    setPaused,
    restart,
  };
}
