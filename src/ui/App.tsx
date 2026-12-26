import { useEffect, useRef, useState } from 'react';
import { codeInUrl, createRoom, forgetRoom, joinRoom, rememberedName, resumeRoom, savedRoom, wasIn, type RoomSession } from '../net/session.ts';
import { onlineSupported } from '../net/code.ts';
import type { SavedRoom } from '../net/host.ts';
import { LocalGame } from './GameScreen.tsx';
import { tr, useLang } from './i18n.ts';
import { JoinScreen, RoomScreen } from './Online.tsx';
import { SetupScreen } from './SetupScreen.tsx';
import { buildConfig, loadSettings, saveSettings, type GameSettings } from './settings.ts';

type Screen = { at: 'setup' } | { at: 'game' } | { at: 'join'; code: string } | { at: 'room'; session: RoomSession };

export function App() {
  // Al cambiar de idioma se vuelve a pintar todo desde aquí.
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = tr('TOGRA · Toledo y Granada', 'TOGRA · Toledo and Granada');
  }, [lang]);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [screen, setScreen] = useState<Screen>(() => {
    const code = codeInUrl();
    return code ? { at: 'join', code } : { at: 'setup' };
  });
  /** Se está abriendo o entrando en una sala. */
  const [busy, setBusy] = useState(false);
  /** Sala que se quedó abierta en este navegador. */
  const [left, setLeft] = useState<SavedRoom | null>(savedRoom);
  // Cada partida nueva desde los ajustes monta una mesa nueva.
  const [gameId, setGameId] = useState(0);

  const enter = async (open: Promise<RoomSession | null>, otherwise: Screen): Promise<void> => {
    setBusy(true);
    const session = await open.catch(() => null);
    setBusy(false);
    setScreen(session ? { at: 'room', session } : otherwise);
  };

  // Al recargar la página, vuelve sola a la sala en la que estaba; con un enlace nuevo, pregunta el nombre.
  const started = useRef(false);
  useEffect(() => {
    const follow = (): void => {
      const code = codeInUrl();
      if (!code || !onlineSupported()) return;
      const mine = savedRoom();
      const join: Screen = { at: 'join', code };
      if (mine?.code === code) void enter(resumeRoom(mine), join);
      else if (wasIn(code) && rememberedName()) void enter(joinRoom(code, rememberedName()), join);
      else setScreen(join);
    };
    if (!started.current) {
      started.current = true;
      follow();
    }
    // Pegar un enlace de invitación en la misma pestaña.
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, []);

  const home = (): void => {
    setLeft(savedRoom());
    setScreen({ at: 'setup' });
  };

  switch (screen.at) {
    case 'room':
      return <RoomScreen session={screen.session} settings={settings} onExit={home} />;
    case 'join':
      return (
        <JoinScreen
          key={screen.code}
          code={screen.code}
          busy={busy}
          onJoin={(code, name) => void enter(joinRoom(code, name), { at: 'join', code })}
          onBack={() => {
            history.replaceState(null, '', location.pathname + location.search);
            home();
          }}
        />
      );
    case 'game':
      return <LocalGame key={gameId} settings={settings} onExit={() => setScreen({ at: 'setup' })} />;
    case 'setup':
      return (
        <SetupScreen
          initial={settings}
          busy={busy}
          onJoin={() => setScreen({ at: 'join', code: '' })}
          left={left && { code: left.code, resume: () => void enter(resumeRoom(left), { at: 'join', code: left.code }), forget: () => (forgetRoom(), setLeft(null)) }}
          onStart={(s) => {
            saveSettings(s);
            setSettings(s);
            if (s.online) {
              const seats = s.seats.map((seat, i) => ({ name: seat.name, kind: i === 0 ? ('human' as const) : seat.kind === 'ai' ? ('ai' as const) : ('open' as const), level: seat.level }));
              void enter(createRoom({ rules: buildConfig(s), first: s.first, pace: s.pace }, seats), { at: 'setup' });
              return;
            }
            setGameId((id) => id + 1);
            setScreen({ at: 'game' });
          }}
        />
      );
  }
}
