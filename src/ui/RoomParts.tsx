/**
 * Piezas de una sala que usan tanto la sala de espera como la mesa: la invitación, los jugadores y la salida.
 */
import { useEffect, useMemo, useState } from 'react';
import { renderSVG } from 'uqr';
import { inviteLink } from '../net/session.ts';
import { tr } from './i18n.ts';
import { difficultyText } from './labels.ts';
import { Modal, Shield, playerStyle } from './parts.tsx';
import type { GameController, RoomControls } from './useGame.ts';

/** La clave, el enlace y su código QR. */
export function Invite({ code }: { code: string }) {
  const link = inviteLink(code);
  const qr = useMemo(() => `data:image/svg+xml,${encodeURIComponent(renderSVG(link, { border: 2, whiteColor: '#f3e6c8', blackColor: '#1c120b' }))}`, [link]);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = (): void => {
    navigator.clipboard?.writeText(link).then(
      () => setCopied(true),
      () => {},
    );
  };
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  return (
    <div className="invite">
      <img className="invite-qr" src={qr} alt={tr('Código QR para entrar en la sala', 'QR code to join the room')} />
      <div>
        <p className="muted">{tr('Clave de la sala', 'Room code')}</p>
        <p className="room-code" aria-label={[...code].join(' ')}>
          {code}
        </p>
        <div className="invite-actions">
          <button type="button" className="btn btn-small btn-primary" onClick={copy}>
            {copied ? tr('Enlace copiado', 'Link copied') : tr('Copiar enlace', 'Copy link')}
          </button>
          {canShare && (
            <button type="button" className="btn btn-small" onClick={() => void navigator.share({ title: 'TOGRA', text: tr(`Juega a TOGRA conmigo. Clave: ${code}`, `Play TOGRA with me. Code: ${code}`), url: link }).catch(() => {})}>
              {tr('Compartir', 'Share')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Ventana «Sala» de la mesa: cómo entrar y quién está. */
export function RoomModal({ game, room, onClose }: { game: GameController; room: RoomControls; onClose: () => void }) {
  return (
    <Modal title={tr('Sala', 'Room')} onClose={onClose}>
      <Invite code={room.code} />
      <ul className="room-seats">
        {game.names.map((name, p) => {
          const seat = game.settings.seats[p];
          return (
            <li key={p} style={playerStyle(p)}>
              <Shield player={p} />
              <strong>{name}</strong>
              <span className="muted">
                {seat.kind === 'ai'
                  ? `${tr('IA', 'AI')} · ${difficultyText(seat.level).label}`
                  : room.auto[p]
                    ? tr('Ausente: juega la IA', 'Away: the AI is playing')
                    : room.online[p]
                      ? tr('En línea', 'Online')
                      : tr('Sin conexión', 'Offline')}
              </span>
              {room.isHost && p > 0 && seat.kind !== 'ai' && !room.online[p] && (
                <button type="button" className="btn btn-small" onClick={() => room.setAuto(p, !room.auto[p])}>
                  {room.auto[p] ? tr('Esperar a que vuelva', 'Wait for them') : tr('Que juegue la IA', 'Let the AI play')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="hint">
        {tr(
          'Quien pierda la conexión puede volver con el mismo enlace y sigue donde estaba.',
          'Anyone who loses the connection can come back with the same link and carry on where they were.',
        )}
      </p>
    </Modal>
  );
}

export function LeaveModal({ room, onStay, onLeave }: { room: Pick<RoomControls, 'isHost'>; onStay: () => void; onLeave: () => void }) {
  return (
    <Modal
      title={room.isHost ? tr('¿Cerrar la sala?', 'Close the room?') : tr('¿Salir de la sala?', 'Leave the room?')}
      onClose={onStay}
      actions={
        <>
          <button className="btn" onClick={onStay}>
            {tr('Seguir jugando', 'Keep playing')}
          </button>
          <button className="btn btn-primary" onClick={onLeave}>
            {room.isHost ? tr('Cerrar la sala', 'Close the room') : tr('Salir', 'Leave')}
          </button>
        </>
      }
    >
      <p>
        {room.isHost
          ? tr('La partida se lleva desde este dispositivo: si la cierras, se acaba para todos.', 'This device runs the game: if you close it, it ends for everyone.')
          : tr('Los demás pueden seguir. Con la misma clave puedes volver a tu sitio.', 'The others can go on. You can return to your seat with the same code.')}
      </p>
    </Modal>
  );
}
