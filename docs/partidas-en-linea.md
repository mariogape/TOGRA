# Partidas en línea

Cada jugador en su dispositivo, con una clave de sala. No hace falta cuenta ni instalar nada, y el proyecto no
tiene servidor propio.

## Cómo se juega

1. Una persona abre el juego, elige **Cada uno en el suyo**, el número de jugadores y las reglas, y pulsa **Crear la
   sala**. En los sitios que sobren puede jugar la IA.
2. Aparece una **clave de seis letras**, un enlace y un código QR. Los demás entran con el enlace o el QR, o abren el
   juego y pulsan **Entrar con una clave**.
3. Quien creó la sala pulsa **Empezar la partida**. Si falta alguien, la IA juega en su sitio hasta que entre.

El dispositivo que crea la sala **lleva la partida**: tiene que seguir con la página abierta. Si la recarga o la
cierra sin querer, al volver a abrirla la partida sigue donde estaba (se guarda en ese navegador durante 24 horas).

Quien pierde la conexión vuelve a su sitio al abrir el mismo enlace. Mientras no está, quien creó la sala puede
pulsar **Que juegue la IA** para no esperar. Desde otro dispositivo también se puede ocupar un sitio que se haya
quedado libre.

## Cómo funciona

- El anfitrión tiene la partida entera, juega por la IA y manda a cada jugador **su vista**: las cartas que no puede
  ver no viajan. Las cartas ocultas llevan un tipo al azar y los números de carta se barajan en secreto, de modo que
  mirar los datos que llegan al navegador no sirve para hacer trampas. Quien crea la sala sí podría hacerlas, porque
  la partida está en su dispositivo.
- Los mensajes pasan por **dos servidores públicos de mensajería** (MQTT sobre WebSocket) a la vez; basta con que uno
  funcione. Van **cifrados** con una clave que sale de la clave de la sala: los servidores ven que hay mensajes y desde
  qué dirección IP, pero no los nombres ni las jugadas. Es suficiente para una partida, no para guardar secretos.
- Quien tenga la clave puede entrar en la sala, así que solo hay que dársela a quien vaya a jugar.
- Los mensajes se pueden perder o repetir sin que pase nada: cada jugada se repite hasta que se confirma y lleva su
  número para no contarla dos veces.

## Límites

- Los servidores son **gratuitos, de otros y sin garantía**: están pensados para pruebas y pueden dejar de funcionar.
  Para poner otros, basta con cambiar la lista `SERVERS` de [`src/net/channel.ts`](../src/net/channel.ts). Sirve
  cualquier servidor MQTT con WebSocket seguro (`wss://`), también uno propio.
- El navegador tiene que permitir el cifrado, así que la página debe abrirse por `https://` o desde `localhost`.
- Todos tienen que usar la misma versión de la página. Si no coinciden, el juego avisa y pide recargar.

## Código

| Archivo | Qué hace |
|---|---|
| [`src/net/mqtt.ts`](../src/net/mqtt.ts), [`channel.ts`](../src/net/channel.ts) | Conexión con los servidores de mensajería |
| [`src/net/code.ts`](../src/net/code.ts) | Clave de la sala y cifrado |
| [`src/net/view.ts`](../src/net/view.ts) | Qué puede ver cada jugador |
| [`src/net/protocol.ts`](../src/net/protocol.ts) | Mensajes. Si cambian, hay que subir `PROTOCOL` |
| [`src/net/host.ts`](../src/net/host.ts), [`guest.ts`](../src/net/guest.ts) | La sala, vista por quien la crea y por quien entra |
| [`src/net/session.ts`](../src/net/session.ts) | Une lo anterior con el navegador: enlaces, recargas y pestañas |
| [`src/ui/Online.tsx`](../src/ui/Online.tsx), [`RoomParts.tsx`](../src/ui/RoomParts.tsx) | Pantallas |

`tests/red.test.ts` juega partidas enteras con una red de mentira que pierde, repite y desordena mensajes, y comprueba
que la vista de cada jugador no contenga lo que no puede saber.
