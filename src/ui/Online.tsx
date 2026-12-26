/**
 * Jugar cada uno en su dispositivo: entrar con una clave, sala de espera y mesa.
 */
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import { DIFFICULTY } from '../ai/index.ts';
import { CODE_LENGTH, cleanCode, isCode, onlineSupported } from '../net/code.ts';
import { MAX_SEATS, MIN_SEATS } from '../net/host.ts';
import { NAME_LENGTH, cleanName, type RoomView } from '../net/protocol.ts';
import { rememberedName, type GuestSession, type HostSession, type RoomSession } from '../net/session.ts';
import { GameScreen } from './GameScreen.tsx';
import { tr } from './i18n.ts';
import { cardSrc, difficultyText, seatName } from './labels.ts';
import { RulesModal } from './Modals.tsx';
import { LangToggle, Shield, playerStyle } from './parts.tsx';
import { Invite, LeaveModal } from './RoomParts.tsx';
import { buildConfig, defaultSeat, settingsProblems, type GameSettings } from './settings.ts';
import { rulesSummary } from './text.ts';
import { roomTrouble, useRoomGame } from './useRoomGame.ts';

/** Marco común: la portada a un lado y el contenido al otro. */
function Frame({ children, bar }: { children: ReactNode; bar?: ReactNode }) {
  return (
    <div className="setup setup-room">
      <div className="setup-art">
        <img src={cardSrc('box-front')} alt="" />
      </div>
      <div className="setup-form">
        <header>
          <div className="setup-bar">
            <LangToggle />
            {bar}
          </div>
          <h1 className="wordmark wordmark-big">TOGRA</h1>
        </header>
        {children}
      </div>
    </div>
  );
}

/** Aviso para los navegadores en los que no se puede jugar en línea. */
export function unsupportedText(): string {
  return tr(
    'Este navegador no puede jugar en línea aquí. Abre el juego en una página segura (https) con un navegador al día.',
    'This browser cannot play online here. Open the game on a secure page (https) with an up-to-date browser.',
  );
}

/** Entrar en una sala: la clave y el nombre. Con un enlace, la clave ya viene puesta. */
export function JoinScreen({ code: given, busy, onJoin, onBack }: { code: string; busy: boolean; onJoin: (code: string, name: string) => void; onBack: () => void }) {
  const [code, setCode] = useState(given);
  const [name, setName] = useState(rememberedName);
  const ready = isCode(code) && cleanName(name) !== '';
  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (ready && !busy) onJoin(code, cleanName(name));
  };
  return (
    <Frame>
      <form className="join" onSubmit={submit}>
        <h2>{tr('Entrar en una sala', 'Join a room')}</h2>
        {!onlineSupported() && <p className="problems">{unsupportedText()}</p>}
        <label>
          {tr('Clave de la sala', 'Room code')}
          <input
            className="code-input"
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            placeholder={'·'.repeat(CODE_LENGTH)}
            autoFocus={!given}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
        </label>
        <label>
          {tr('Tu nombre', 'Your name')}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_LENGTH} autoFocus={!!given} autoComplete="nickname" />
        </label>
        <div className="join-actions">
          <button type="submit" className="btn btn-primary btn-big" disabled={!ready || busy || !onlineSupported()}>
            {busy ? tr('Entrando…', 'Joining…') : tr('Entrar', 'Join')}
          </button>
          <button type="button" className="btn" onClick={onBack}>
            {tr('Volver', 'Back')}
          </button>
        </div>
      </form>
    </Frame>
  );
}

/** Una sala abierta: la de espera o la mesa, según haya empezado o no la partida. */
export function RoomScreen({ session, settings, onExit }: { session: RoomSession; settings: GameSettings; onExit: () => void }) {
  useSyncExternalStore(session.subscribe, session.version, session.version);
  const view = session.view();
  const leave = (): void => {
    session.leave();
    onExit();
  };
  if (session.kind === 'guest') {
    const { status } = session.room;
    if (status === 'closed') return <Ended session={session} onExit={onExit} />;
    if (status !== 'in' || !view) return <Waiting session={session} onLeave={leave} />;
  }
  if (!view) return null;
  if (view.game) return <RoomTable key={view.game.id} session={session} view={view} onExit={leave} />;
  return <Lobby session={session} view={view} settings={settings} onLeave={leave} />;
}

function RoomTable({ session, view, onExit }: { session: RoomSession; view: RoomView; onExit: () => void }) {
  return <GameScreen game={useRoomGame(session, view)} onExit={onExit} />;
}

/** El invitado llama y todavía no ha entrado. */
function Waiting({ session, onLeave }: { session: GuestSession; onLeave: () => void }) {
  const { room } = session;
  const { why, vacant } = room;
  return (
    <Frame>
      <div className="join" role="status">
        <h2>
          {tr('Sala', 'Room')} {session.code}
        </h2>
        {why === null && !room.unanswered && <p>{tr('Entrando en la sala…', 'Joining the room…')}</p>}
        {why === null && room.unanswered && (
          <p>
            {session.connected()
              ? tr(
                  'No contesta nadie. Comprueba la clave y que quien creó la sala la tenga abierta; en cuanto conteste, entrarás.',
                  'Nobody is answering. Check the code, and that whoever created the room has it open; you will join as soon as they answer.',
                )
              : tr('No se ha podido conectar. Comprueba tu conexión a internet.', 'Could not connect. Check your internet connection.')}
          </p>
        )}
        {why === 'full' && <p>{tr('La sala está llena. Si se libera un sitio, entrarás.', 'The room is full. If a seat becomes free, you will join.')}</p>}
        {why === 'version' && (
          <p>
            {tr('Tu página y la de quien creó la sala son de versiones distintas. Recargadlas las dos.', 'Your page and the one of whoever created the room are different versions. Reload both.')}
          </p>
        )}
        {why === 'started' && (
          <>
            <p>
              {vacant.length
                ? tr('La partida ya ha empezado. Puedes ocupar un sitio que está libre:', 'The game has already started. You can take a free seat:')
                : tr('La partida ya ha empezado y no hay ningún sitio libre.', 'The game has already started and there are no free seats.')}
            </p>
            <div className="join-actions">
              {vacant.map((v) => (
                <button key={v.seat} className="btn btn-primary" style={playerStyle(v.seat)} onClick={() => room.claim(v.seat)}>
                  {tr(`El de ${v.name}`, `${v.name}’s`)}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="join-actions">
          <button className="btn" onClick={onLeave}>
            {tr('Volver al inicio', 'Back to start')}
          </button>
        </div>
      </div>
    </Frame>
  );
}

function Ended({ session, onExit }: { session: GuestSession; onExit: () => void }) {
  return (
    <Frame>
      <div className="join" role="status">
        <h2>{session.room.why === 'kicked' ? tr('Has salido de la sala', 'You have left the room') : tr('La sala se ha cerrado', 'The room has been closed')}</h2>
        <p>
          {session.room.why === 'kicked'
            ? tr('Quien creó la sala ha dado tu sitio a otro jugador.', 'Whoever created the room has given your seat to another player.')
            : tr('Quien la creó ha terminado la partida.', 'Whoever created it has ended the game.')}
        </p>
        <div className="join-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              session.leave();
              onExit();
            }}
          >
            {tr('Volver al inicio', 'Back to start')}
          </button>
        </div>
      </div>
    </Frame>
  );
}

function Lobby({ session, view, settings, onLeave }: { session: RoomSession; view: RoomView; settings: GameSettings; onLeave: () => void }) {
  const [showRules, setShowRules] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const online = session.online();
  const n = view.seats.length;
  const missing = view.seats.filter((s) => s.kind === 'open').length;
  const hostName = seatName(view.seats[0].name);
  const trouble = roomTrouble(session, hostName);
  return (
    <Frame
      bar={
        <>
          <button type="button" className="btn btn-small" onClick={() => setShowRules(true)}>
            {tr('Reglas', 'Rules')}
          </button>
          <button type="button" className="btn btn-small" onClick={() => setLeaving(true)}>
            {tr('Salir', 'Exit')}
          </button>
        </>
      }
    >
      <Invite code={session.code} />
      <fieldset>
        <legend>
          {tr('Jugadores', 'Players')} · {n - missing}/{n}
        </legend>
        <ul className="room-seats">
          {view.seats.map((s, i) => (
            <li key={i} style={playerStyle(i)} className={s.kind === 'open' ? 'is-open' : ''}>
              <Shield player={i} size={22} />
              <strong>{s.kind === 'open' ? tr('Esperando a alguien…', 'Waiting for someone…') : seatName(s.name)}</strong>
              <span className="muted">
                {i === view.seat
                  ? tr('Tú', 'You')
                  : s.kind === 'ai'
                    ? `${tr('IA', 'AI')} · ${difficultyText(s.level).label}`
                    : s.kind === 'open'
                      ? ''
                      : online[i]
                        ? tr('En línea', 'Online')
                        : tr('Sin conexión', 'Offline')}
              </span>
              {session.kind === 'host' && i > 0 && <SeatControls session={session} seat={i} view={view} settings={settings} />}
            </li>
          ))}
        </ul>
        {session.kind === 'host' && n < MAX_SEATS && (
          <button
            type="button"
            className="btn btn-small"
            onClick={() => {
              session.room.addSeat();
              matchRules(session, settings);
            }}
          >
            {tr('Añadir jugador', 'Add a player')}
          </button>
        )}
        <p className="hint">{rulesSummary(view.rules)}</p>
      </fieldset>
      {session.kind === 'host' ? (
        <StartButton session={session} settings={settings} missing={missing} seats={n} />
      ) : (
        <p role="status">{tr(`Ya estás dentro. ${hostName} empieza la partida.`, `You are in. ${hostName} will start the game.`)}</p>
      )}
      {trouble && (
        <p className="problems" role="status">
          {trouble}
        </p>
      )}
      {showRules && <RulesModal config={view.rules} numPlayers={n} onClose={() => setShowRules(false)} />}
      {leaving && <LeaveModal room={{ isHost: session.kind === 'host' }} onStay={() => setLeaving(false)} onLeave={onLeave} />}
    </Frame>
  );
}

/** Los ajustes con tantos asientos como tiene la sala. */
function sized(settings: GameSettings, seats: number): GameSettings {
  return { ...settings, seats: Array.from({ length: seats }, (_, i) => settings.seats[i] ?? defaultSeat(i)), teams: settings.teams && seats === 4 };
}

/** Las reglas dependen del número de jugadores: el duelo por equipos, por ejemplo, solo es para cuatro. */
function matchRules(session: HostSession, settings: GameSettings): void {
  session.room.setRules(buildConfig(sized(settings, session.room.seats.length)));
}

function SeatControls({ session, seat, view, settings }: { session: HostSession; seat: number; view: RoomView; settings: GameSettings }) {
  const s = view.seats[seat];
  const value = s.kind === 'ai' ? s.level : 'open';
  return (
    <span className="seat-controls">
      <select
        value={value}
        aria-label={tr(`Quién juega en el sitio ${seat + 1}`, `Who plays in seat ${seat + 1}`)}
        onChange={(e) => (e.target.value === 'open' ? session.room.setSeat(seat, 'open') : session.room.setSeat(seat, 'ai', e.target.value, defaultSeat(seat).name))}
      >
        <option value="open">{tr('Persona', 'Person')}</option>
        {Object.keys(DIFFICULTY).map((key) => (
          <option key={key} value={key}>
            {tr('IA', 'AI')} · {difficultyText(key).label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="icon-btn"
        disabled={view.seats.length <= MIN_SEATS}
        title={tr('Quitar este sitio', 'Remove this seat')}
        aria-label={tr(`Quitar el sitio ${seat + 1}`, `Remove seat ${seat + 1}`)}
        onClick={() => {
          session.room.removeSeat(seat);
          matchRules(session, settings);
        }}
      >
        ✕
      </button>
    </span>
  );
}

function StartButton({ session, settings, missing, seats }: { session: HostSession; settings: GameSettings; missing: number; seats: number }) {
  const problems = settingsProblems(sized(settings, seats));
  return (
    <div>
      {problems.length > 0 && (
        <ul className="problems" role="alert">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn-primary btn-big" disabled={problems.length > 0} onClick={() => session.room.start(Array.from({ length: seats }, (_, i) => defaultSeat(i).name))}>
        {tr('Empezar la partida', 'Start the game')}
      </button>
      {missing > 0 && (
        <p className="hint">
          {missing === 1
            ? tr('Falta un jugador. Si empiezas ya, la IA juega en su sitio hasta que entre.', 'One player is missing. If you start now, the AI plays in their seat until they join.')
            : tr(`Faltan ${missing} jugadores. Si empiezas ya, la IA juega en sus sitios hasta que entren.`, `${missing} players are missing. If you start now, the AI plays in their seats until they join.`)}
        </p>
      )}
    </div>
  );
}
