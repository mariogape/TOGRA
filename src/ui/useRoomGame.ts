/**
 * Controlador de una partida en línea: el mismo que usa la mesa para jugar en un solo dispositivo, pero con el
 * estado que llega de la sala.
 */
import { useCallback, useMemo, useState } from 'react';
import type { RoomSession } from '../net/session.ts';
import type { RoomView } from '../net/protocol.ts';
import { toMove } from '../engine/index.ts';
import { tr, useLang } from './i18n.ts';
import { seatName } from './labels.ts';
import { DEFAULT_SETTINGS, type GameSettings } from './settings.ts';
import type { GameController, ResolutionEvent } from './useGame.ts';

const nothing = (): void => {};

/** Lo que le pasa a la conexión, si le pasa algo. */
export function roomTrouble(session: RoomSession, hostName: string): string | null {
  if (!session.connected()) return tr('Sin conexión. Volviendo a conectar…', 'No connection. Reconnecting…');
  if (session.kind === 'guest' && session.room.view && !session.room.hostOnline) {
    return tr(
      `${hostName} no responde. La partida sigue en cuanto vuelva a abrir la sala.`,
      `${hostName} is not responding. The game goes on as soon as they reopen the room.`,
    );
  }
  return null;
}

/** `view.game` no puede ser null. Se monta una mesa por partida. */
export function useRoomGame(session: RoomSession, view: RoomView): GameController {
  const { state, options } = view.game!;
  const me = view.seat;
  const lang = useLang();
  const names = useMemo(() => view.seats.map((s) => seatName(s.name)), [view, lang]);
  const settings = useMemo<GameSettings>(
    () => ({ ...DEFAULT_SETTINGS, online: true, seats: view.seats.map((s) => ({ name: s.name, kind: s.kind === 'ai' ? 'ai' : 'human', level: s.level })) }),
    [view],
  );

  // Cada uno cierra sus avisos de desafío resuelto. Quien llega a media partida no ve los anteriores.
  const resolutions = useMemo(() => (state.events ?? []).filter((ev): ev is ResolutionEvent => ev.e === 'resolve' || ev.e === 'failed'), [state]);
  const [dismissed, setDismissed] = useState(resolutions.length);
  const resolution = resolutions[dismissed] ?? null;

  const over = state.phase === 'over';
  const decider = toMove(state);
  const sending = session.kind === 'guest' && session.room.sending !== null;
  const auto = view.seats.map((s) => s.auto);
  const canSee = useCallback((p: number): boolean => over || p === me, [over, me]);
  const available = useMemo(() => (resolution || sending ? [] : options), [resolution, sending, options]);

  return {
    state,
    settings,
    names,
    seed: 0,
    viewer: me,
    canSee,
    resolution,
    handoff: false,
    thinking: !over && (view.seats[decider].kind === 'ai' || auto[decider]),
    options: available,
    decider,
    paused: false,
    error: null,
    act: session.act,
    dismissResolution: () => setDismissed((n) => n + 1),
    confirmHandoff: nothing,
    setPaused: nothing,
    restart: () => {
      if (session.kind === 'host') session.room.start([]);
    },
    room: {
      code: session.code,
      isHost: session.kind === 'host',
      hostName: names[0],
      online: session.online(),
      auto,
      sending,
      trouble: roomTrouble(session, names[0]),
      setAuto: (p, on) => session.kind === 'host' && session.room.setAuto(p, on),
      toLobby: () => session.kind === 'host' && session.room.toLobby(),
    },
  };
}
