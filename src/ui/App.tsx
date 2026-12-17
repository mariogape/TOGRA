import { useState } from 'react';
import { GameScreen } from './GameScreen.tsx';
import { SetupScreen } from './SetupScreen.tsx';
import { loadSettings, saveSettings, type GameSettings } from './settings.ts';

export function App() {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [playing, setPlaying] = useState(false);
  // Cada partida nueva desde los ajustes monta una mesa nueva.
  const [gameId, setGameId] = useState(0);

  if (!playing) {
    return (
      <SetupScreen
        initial={settings}
        onStart={(s) => {
          saveSettings(s);
          setSettings(s);
          setGameId((id) => id + 1);
          setPlaying(true);
        }}
      />
    );
  }
  return <GameScreen key={gameId} settings={settings} onExit={() => setPlaying(false)} />;
}
