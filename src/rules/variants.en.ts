/**
 * Textos en inglés de las variantes de reglas (config.ts): nombre y descripción de cada una, grupos, opciones
 * abiertas de la versión de producción y juegos completos. Un test comprueba que no falta ninguna.
 */
export const VARIANT_EN: Readonly<Record<string, { label: string; description: string }>> = {
  'word-literal': {
    label: 'Original document, word for word',
    description:
      'The original document without the author’s clarifications: only players with 4 cards score, challenges are optional, an opponent’s Messenger never forces a challenge, the Lock always locks, the Thief and the Messenger can choose any card, and the discard pile is not reshuffled.',
  },
  'solo-4-puntuan': { label: 'Only 4 cards score', description: 'You need 4 cards on the territory to score in a challenge (original document, 9.1).' },
  'desafio-opcional': { label: 'Optional challenge', description: 'When you reach 4 cards, you decide whether to declare the challenge.' },
  'candado-4-sin-desafio': {
    label: '4th card a Lock: no challenge',
    description: 'If your 4th card is a Lock, it locks the territory and never declares a challenge; only another player reaching 4 cards there will.',
  },
  'candado-4-inmediato': {
    label: '4th card a Lock: shielded challenge',
    description:
      'Production version: if the card that takes you to the limit (the 4th, or the 5th when challenges need 5) is a Lock that locks, the challenge is declared at once, the territory stays locked during the response round, and the challenge is resolved just before your next turn.',
  },
  'desafio-forzado-ronda': {
    label: 'Forced challenge: one round from whoever caused it',
    description:
      'Production version: if another player’s card (their Bailiff or their Messenger) leaves you at the card limit, the challenge is yours (it counts for tiebreaks), but the response round is counted from the player of that card: it is resolved just before their next turn, not before yours.',
  },
  'compensar-inicio': { label: 'Compensate later starters', description: 'Test: every player except the first starts with one extra card.' },
  'mano-5': { label: 'Hand of 5', description: 'Feedback: deal 5 cards instead of 4.' },
  'desafio-5': { label: 'Challenge at 5 cards', description: 'Feedback: you need 5 cards on a territory to declare a challenge (which is also the limit per player).' },
  '5j-3-territorios': { label: '5 players, 3 territories', description: 'Feedback: 5-player games use 3 territories on the table.' },
  'candado-libre': { label: 'Lock with no condition', description: 'Original document: the Lock always locks, even if you do not have fewer cards on that territory.' },
  'candado-perdiendo': {
    label: 'Lock: if you are losing',
    description: 'Test: the Lock locks if you are not winning that territory (your pile, including the Lock, is weaker than some opponent’s).',
  },
  'candado-igualdad': { label: 'Lock: fewer cards or tied', description: 'Test: the Lock also locks if you have as many cards on the territory as your opponents (not more).' },
  'candado-menos-que-alguno': { label: 'Lock: fewer cards than some opponent', description: 'Test: it is enough to have fewer cards on the territory than one of the opponents there.' },
  'candado-no-delante': {
    label: 'Lock: whenever you are not ahead',
    description:
      'Production version: the Lock locks unless you are ahead in the territory (you have cards there, and more than each of the other players). It also locks if you are second or if nobody has cards there.',
  },
  'candado-inferioridad-estricta': {
    label: 'Lock: fewer cards, counting the Lock',
    description: 'The Lock only locks if, counting the Lock itself, you still have fewer cards there than each opponent present.',
  },
  'cualquier-carta': { label: 'Thief and Messenger on any card', description: 'Original document: the Thief and the Messenger can choose any card in a pile, not just the top one.' },
  'mensajero-cualquier-valor': { label: 'Messenger moves any value', description: 'Test: the Messenger can move cards worth 1, 2 or 3.' },
  'mensajero-libre': {
    label: 'Messenger: your own card, to any territory',
    description:
      'Production version: the Messenger moves the top card of one of your piles, whatever its value, to any other territory that is not locked (it does not have to be the territory where you played it). It does not move opponents’ cards.',
  },
  'ojeador-sin-carta-extra': { label: 'Scout: no extra card', description: 'Author’s clarification: the card you keep is your draw for that turn, so you do not draw another and your hand does not grow.' },
  'candado-jugable-en-superioridad': {
    label: 'Lock playable when ahead',
    description: 'You can play the Lock even if you have more cards than anyone on that territory (it does not lock: it is just a 1-point card).',
  },
  'mensajero-propio': { label: 'Messenger: own cards only', description: 'Printed text: the Messenger only moves your own cards (worth 1).' },
  'ojeador-fondo': { label: 'Scout to the bottom', description: 'Printed text: the card you do not choose goes to the bottom of the deck instead of being discarded.' },
  'candado-permanente': {
    label: 'Lock until removed',
    description: 'Test: the Lock keeps the territory locked until a Thief discards it or a Messenger moves it to another territory (the only cards that can touch it).',
  },
  'candado-1-turno': { label: '1-turn Lock', description: 'Printed text: the Lock only lasts for the next player’s turn.' },
  'habilidades-opcionales': { label: 'Optional abilities', description: 'Whoever plays a card decides whether to use its ability.' },
  'sin-rebarajar': { label: 'No reshuffle', description: 'When the deck runs out, the discard pile is not reshuffled.' },
  'ganar-3': { label: 'Win with 3 territories', description: 'Feedback: the game is won with 3 territories.' },
  'ganar-4': {
    label: 'Win with 4 territories',
    description: 'Production version (open decision): the game is won with 4 territories instead of 3. With the exchange, exchanged points still count.',
  },
  'territorios-jugadores': { label: 'One territory per player', description: 'Test: there are as many territories on the table as players (one fewer than in the original rules).' },
  'tres-territorios': { label: 'Always 3 territories', description: 'Test (feedback): there are always 3 territories on the table, whatever the number of players.' },
  'territorios-max-3': { label: 'Territories: one per player, up to 3', description: 'Test: there are as many territories on the table as players, up to 3 (2 in a two-player game).' },
  'territorios-dobles': {
    label: '20 territory cards, and exchanging takes one',
    description:
      'Production version: the territory deck has two cards of each of the 10 territories (20 in all), so two of the same can be on the table. When you exchange points on your turn, you take the top card of the territory deck and keep it; if none are left, the exchange still counts.',
  },
  'desafio-3': { label: 'Challenge at 3 cards', description: 'Test: 3 cards on a territory are enough to declare a challenge (which is also the limit per player).' },
  'consuelo-roba': { label: 'Consolation: losers draw', description: 'Test: each player who loses a challenge in which they had cards draws 1 card.' },
  'respuesta-doble': { label: 'Two response turns', description: 'Test: each opponent has 2 turns to respond to a challenge instead of 1.' },
  'dos-bonos': { label: 'Only two bonuses', description: 'Test: only perfect balance (+5) and all local color (+3) remain; off-color and local majority are gone.' },
  'bonos-color-altos': { label: 'Higher color bonuses', description: 'Test: all local color is worth +4 and off-color +3 (balance is still +5).' },
  'bono-desde-2-cartas': { label: 'Bonuses from 2 cards', description: 'A single-card pile gets no bonus.' },
  'victoria-puntos': {
    label: 'Win at 40 points',
    description: 'Feedback: the first player to 40 points wins. When a challenge is resolved, each player scores the strength of their pile, and the winner 3 more.',
  },
  'victoria-canje': { label: '3 territories with exchange', description: 'Feedback: the first player to 3 territories wins; every 15 points count as a territory.' },
  'canje-todos-suman': {
    label: 'Exchange: everyone scores their pile',
    description:
      'Author’s proposal: you win with 3 territories and every 15 points count as one. In each challenge, everyone with cards scores the strength of their pile; the winner also takes the territory (with no extra points).',
  },
  'canje-rivales-suman': {
    label: 'Exchange: only the losers score',
    description:
      'Production version: you win with 3 territories and every 15 points count as one. In each challenge, the winner takes the territory and scores no points; everyone else with cards there scores the strength of their pile.',
  },
  'canje-en-turno': {
    label: 'Exchange: done on your turn',
    description:
      'Production version: points do not count by themselves. On your turn, besides playing your card, you may exchange the required points for a territory (if that takes you to the goal, you win right away). Only matters when the exchange is in play.',
  },
  'final-desafios-abiertos': {
    label: 'Ending: open challenges are resolved',
    description:
      'Production version: if someone reaches the goal while other challenges are declared, the game goes on until they are resolved. Then the player with the most territories wins; if tied, the most unexchanged points, and if still tied, whoever reached the goal first.',
  },
  'canje-final-automatico': {
    label: 'Ending: automatic exchange',
    description:
      'Production version (on trial): when the game ends, anyone with enough unexchanged points exchanges them automatically for territories. Then the player with the most territories wins; if tied, the most points, and if still tied, whoever reached the goal first. Only matters when exchanging on your turn.',
  },
  'final-recuento': {
    label: 'Ending: final scoring of the table',
    description:
      'Production version: as soon as someone reaches the goal (by winning a challenge or exchanging points), the game ends with a final scoring. Open challenges are resolved on the spot, with their bonuses; in territories without a challenge nobody conquers and each player scores the value of their cards, with no bonus; and anyone who reaches the exchange points this way exchanges them for a territory. The player with the most territories wins; if tied, the most points, and if still tied, whoever reached the goal first. If the game ends another way (deadlock or turn limit) there is no final scoring. It replaces the other two ending rules.',
  },
  'canje-a-20': {
    label: 'Exchange at 20 points',
    description: 'With the exchange: 20 points (instead of 15) count as a territory. Meant for challenges at 5 cards, where piles are worth more.',
  },
  'retirada-mano': {
    label: 'Withdrawal: take your cards back',
    description: 'Test: instead of playing a card, you may withdraw from a territory where you have 2 or more cards and return them to your hand.',
  },
  'retirada-canje': {
    label: 'Withdrawal: tokens worth a territory',
    description:
      'Test: instead of playing a card, you may withdraw from a territory where you have 2 or more cards; you discard them and score 1 point per card. Every 6 points count as a territory.',
  },
  'retirada-todo-o-nada': {
    label: 'Points: all or nothing, with withdrawal',
    description:
      'Test: play to 30 points. When a challenge is resolved, only the winner scores (their strength + 3). Before that, anyone with 2 or more cards may withdraw and take half the strength of their pile.',
  },
  'retirada-canje-fuerza': {
    label: 'Exchange with withdrawal',
    description:
      'Test: 3 territories to win, and every 15 points count as one. Only the winner of each challenge scores; anyone who withdraws in time (2 or more cards) takes half the strength of their pile.',
  },
  'dos-jugadores-desafio-5': {
    label: 'With 2 players, challenge at 5 cards',
    description:
      'Adjustment: in 2-player games you need 5 cards to declare a challenge. It makes up for the challenger facing a single opponent who has the whole response to themselves.',
  },
  'dos-jugadores-una-carta': {
    label: 'With 2 players, one-card response',
    description: 'Adjustment: the two-card response is not used in 2-player games; the opponent responds with a single card.',
  },
  'respuesta-dos-cartas': {
    label: 'Two-card response',
    description: 'Test: a player responding to an opponent’s challenge may play two cards on their turn instead of one, both in the challenged territory. They draw two. No need to keep track of turns.',
  },
  'carta-tapada': {
    label: 'Hidden card',
    description:
      'Test: you may play a card face down without showing it (one per territory). Its ability is not used and it is revealed when the challenge is resolved, where it scores normally. The Thief and the Messenger can take it blind.',
  },
  'carta-tapada-vale-1': {
    label: 'Hidden card worth 1 point',
    description:
      'Author’s proposal: you may play any card face down (one per territory). Its ability is not used and it is always worth 1 wild point, whatever the card. The Thief and the Messenger can take it blind.',
  },
  'tapadas-sin-limite': {
    label: 'Unlimited hidden cards',
    description: 'Production version: you may play as many hidden cards as you like in the same territory, not just one. Only matters when hidden cards are in play.',
  },
  'tapadas-sin-mirar': {
    label: 'Hidden cards: nobody looks',
    description:
      'Production version: once a hidden card is played nobody may look at it, not even its owner, who has to remember what it is. The app shows its owner the back, like everyone else, until the card is revealed or leaves the table. Only matters when hidden cards are in play.',
  },
  'carta-tapada-protegida': { label: 'Hidden and protected card', description: 'Test: like “Hidden card”, but a hidden card cannot be the target of any ability.' },
  'segundo-puntua': {
    label: 'Second place also gets something',
    description: 'Test: 3 territories to win, and every 12 points count as one. The winner of a challenge scores no points (they already take the territory); second place scores 4.',
  },
  'carta-volteador': {
    label: 'New card: Trickster',
    description: 'Feedback: adds 4 Tricksters. They turn the top card of another pile face down (or face up): face down it is worth 1 wild point and has no ability.',
  },
  'carta-alguacil': {
    label: 'New card: Bailiff',
    description: 'Feedback: adds 4 Bailiffs. Choose the top card of an opponent’s pile, worth 1: they must move it to another legal territory; if they cannot, it is discarded.',
  },
  'carta-heraldo': {
    label: 'New card: Herald',
    description: 'Feedback: adds 4 Heralds. If it takes you to 4 cards, the challenge is resolved at the end of the next player’s turn.',
  },
  'mazo-12-interaccion': {
    label: 'Deck: 12 Thieves and 12 Messengers',
    description: 'Test: 6 copies of each Thief and each Messenger instead of 4 (8 more cards; 70-card deck).',
  },
  'mazo-sin-treses': { label: 'Deck: no single-color 3s', description: 'Test: Toledo Swordsmith and Warden of the Alhambra are removed (4 fewer cards).' },
  'mazo-menos-fuertes': {
    label: 'Deck: fewer strong cards',
    description: 'Test: without the single-color 3-point cards, and with 2 copies (instead of 4) of Mudéjar Workshop and Alcaicería Silk Merchants (8 fewer cards; 54-card deck).',
  },
  'mazo-produccion': {
    label: 'Production version deck',
    description:
      'The author’s deck for the production version (applied on top of “12 Thieves and 12 Messengers” and “fewer strong cards”): 5 Scouts from each city, 5 Thieves from each city, 6 Messengers from each city, 2 Mudéjar Workshop, 2 Alcaicería Silk Merchants, 1 Toledo Swordsmith and 1 Warden of the Alhambra, and no Royal Interpreter (68 cards with Tricksters and Bailiffs: the same as the printed deck).',
  },
  'volteador-vale-0': {
    label: 'Trickster: a flipped card is worth 0',
    description: 'Test: a card turned face down by a Trickster is worth no points (instead of 1 wild point). Only matters with Tricksters in the deck.',
  },
  'volteador-cualquier-carta': { label: 'Trickster: any card in the pile', description: 'Test: the Trickster can flip any card in a pile, not just the top one.' },
  'alguacil-cualquier-valor': {
    label: 'Bailiff: a card of any value',
    description: 'Production version: the Bailiff can banish the top card of an opponent’s pile whatever its value, not just cards worth 1.',
  },
  'bonos-por-cartas': { label: 'Bonuses by cards', description: 'B, C and D are judged by the dominant color of each card instead of by points.' },
};

/** Grupos de variantes, opciones y juegos completos: la clave es el texto en español de config.ts. */
export const RULES_LABEL_EN: Readonly<Record<string, string>> = {
  'Mesa y mano': 'Table and hand',
  'Formas de ganar': 'Ways to win',
  Retirada: 'Withdrawal',
  Faroles: 'Bluffing',
  'Cartas nuevas': 'New cards',
  'Composición del mazo': 'Deck composition',
  'Desafíos y puntuación': 'Challenges and scoring',
  Habilidades: 'Abilities',
  'Reglamento sin aclaraciones': 'Original rules, unclarified',
  Otras: 'Other',
  'Cartas en la mano': 'Cards in hand',
  'Territorios para ganar': 'Territories to win',
  'Alternativa A · Faroles': 'Option A · Bluffing',
  'Alternativa B · La del autor, afinada': 'Option B · The author’s, refined',
  'Alternativa C · Equilibrada con canje': 'Option C · Balanced, with exchange',
  'Desafío a 4, dos turnos de respuesta, carta tapada. Se gana con 2 territorios.': 'Challenge at 4, two response turns, hidden card. Won with 2 territories.',
  'Desafío a 5, un turno de respuesta con dos cartas, canje a 20, carta tapada, Volteador y Alguacil.':
    'Challenge at 5, one response turn with two cards, exchange at 20, hidden card, Trickster and Bailiff.',
  'Desafío a 4, dos turnos de respuesta, canje a 15, todo a la vista.': 'Challenge at 4, two response turns, exchange at 15, everything in the open.',
};
