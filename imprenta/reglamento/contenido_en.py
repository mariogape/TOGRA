"""
Edición en inglés del reglamento de TOGRA (versión de producción), página a página.

Lleva las mismas páginas, figuras y reglas que contenido.py, que es la edición de referencia: si cambias una página
allí, cámbiala aquí. Las palabras de las reglas (challenge, top card, exchange points…) son las de las cartas en
inglés (campo «en» de imprenta/diseno.json) y las de la aplicación.
"""
from figuras import (AUTOR, BARAJA, COPIAS, LICENCIA, PUNTOS, TERRITORIOS, TOTAL, abanico, banda, escena, glosario_html, hab, indice_html,
                     jugador, leyenda, linea_turnos, marca, marcador, mesa_figura, n, paso_titulo, puntos_de, registro, traslado)
from maqueta import (A, G, GRIS, N, NARANJA, ROJO, caja, carta, formula, h1, h2, icono, lista, num, pasos, pila, sello_texto,
                     territorio, tira)

EDICION = 'December 2026'
PAGINAS, pag = registro()


# ───────────────────────────── presentación ─────────────────────────────
@pag('intro', 'TOGRA')
def intro(r, indice):
    return f"""
{h1('Toledo and Granada')}
{banda('road-alliance', (0, .37, 1, .62), 20)}
<p style="margin-top:2.6mm">It is around 1365. Pedro I rules Castile and Muhammad V rules the Nasrid kingdom of Granada. They are allies, but their two great cities compete place by place: a cathedral under construction, a fortified bridge, a neighborhood, a riverside meadow.</p>
<p>In TOGRA you play influence cards to fight over those places.</p>
{h2('Contents')}
{indice_html(indice)}"""


@pag('componentes', 'Components', 'Components')
def componentes(r, indice):
    terr = (f'<div style="position:relative;z-index:1;transform:rotate(-4deg)">{territorio("t-toledo-cathedral", 19)}</div>'
            f'<div style="margin-left:-7mm;position:relative;z-index:2;transform:rotate(5deg) translateY(1mm)">{territorio("t-alhambra", 19)}</div>')
    return f"""
{h1('Components')}
{abanico()}
<p><b>{TOTAL} influence cards.</b> These are the cards you hold in your hand and play on the territories. In this rulebook, “card” on its own always means an influence card.</p>
<div style="display:flex;gap:4mm;align-items:center;margin-top:3mm">
<div style="display:flex;flex:none;padding:1.5mm 1mm 2mm 2mm">{terr}</div>
<div><p><b>{TERRITORIOS} territory cards.</b> Ten places in Toledo and Granada, with two cards of each. This rulebook calls them “territories.”</p></div></div>
<p style="margin-top:3mm"><b>You also need</b> paper and a pencil to keep track of exchange points ({r('tras')}).</p>"""


@pag('carta', 'Components')
def la_carta(r, indice):
    fig = (f'<div style="position:relative;flex:none;line-height:0">{carta("alcazar-sentinel", 37)}'
           f'{marca(1, 28, 10.5)}{marca(2, 72, 10.5)}{marca(3, 7.6, 20.6)}{marca(4, 8, 83.4)}</div>')
    ley = leyenda([
        '<b>Points.</b> Each colored seal is 1 point. A card has 1, 2 or 3.',
        f'<b>Ability.</b> The dark seal. Every 1-point card has one, and no other card does ({r("habilidades")}).',
        '<b>Name</b> of the card.',
        '<b>Text.</b> The name of the ability and a short reminder. The full rule is the one in this rulebook. If the card has no ability, it says so.',
    ])
    return f"""
{h1('The cards')}
<div style="display:flex;gap:3.6mm;align-items:flex-start">{fig}<div>{ley}</div></div>
{h2('The three colors of points')}
<table><tr><td style="width:6mm">{N}</td><td><b>Orange:</b> Toledo points.</td></tr>
<tr><td>{A}</td><td><b>Blue:</b> Granada points.</td></tr>
<tr><td>{G}</td><td><b>Gray:</b> wild points ({r('quien-gana')}).</td></tr></table>
<p style="margin-top:1.2mm">A card can have points of two colors.</p>
<div style="display:flex;gap:3.6mm;align-items:center;margin-top:2.2mm"><div style="flex:none">{carta('reverso', 13.5)}</div>
<p style="margin:0"><b>The back</b> is the same on every card. It shows a gray seal because a face-down card is worth 1 gray point ({r('boca-abajo')}).</p></div>"""


@pag('territorio', 'Components')
def el_territorio(r, indice):
    fig = (f'<div style="position:relative;flex:none;line-height:0">{territorio("t-puente-san-martin", 30)}'
           f'{marca(1, 50, 27.2)}{marca(2, 15, 8.5)}{marca(2, 85, 8.5)}{marca(2, 15, 91.5)}{marca(2, 85, 91.5)}</div>')
    ley = leyenda([
        f'<b>Name and city.</b> The territories of Toledo are orange {N} and those of Granada are blue {A}. That is the <b>color of the territory</b>, which matters when a challenge is resolved ({r("quien-gana")}).',
        f'<b>Corners.</b> Each player places their pile next to a different one ({r("jugar")}).',
    ])
    tol = '<br>'.join(n(k) for k in ['t-toledo-cathedral', 't-puente-san-martin', 't-la-juderia', 't-toledo-alcazar', 't-vega-del-tajo'])
    gra = '<br>'.join(n(k) for k in ['t-alhambra', 't-albaycin', 't-sacromonte', 't-catedral-granada', 't-cahorros-monachil'])
    return f"""
{h1('The territories')}
<div style="display:flex;gap:3.6mm;align-items:flex-start">{fig}<div>{ley}</div></div>
<table style="margin-top:3.4mm"><tr><th>{N} Toledo</th><th>{A} Granada</th></tr>
<tr><td style="padding-top:1mm">{tol}</td><td style="padding-top:1mm">{gra}</td></tr></table>
<p style="margin-top:2.4mm">There are two cards of each territory. If both are on the table at once, they are two different territories.</p>"""


# ───────────────────────────── preparación ─────────────────────────────
@pag('preparacion', 'Setup', 'Setup')
def preparacion(r, indice):
    return f"""
{h1('Setup')}
{pasos([
    f'Shuffle the {TERRITORIOS} territories and place them in a face-down stack at one side of the table: this is the <b>territory deck</b>.',
    'Starting from that deck, lay out a row of face-up territories: <b>2 territories</b> with 2 players, or <b>3 territories</b> with 3, 4 or 5.',
    f'Shuffle the {TOTAL} cards and deal <b>4 to each player</b>. Look at yours without showing them: they are your <b>hand</b>.',
    'Place the rest in a face-down stack: this is the <b>deck</b>. The <b>discard pile</b> goes next to it, always face up.',
    'Write each player’s name on a sheet of paper. You will record exchange points there; everyone starts with 0.',
    'The player who has most recently been to the Alhambra or to Toledo Cathedral goes first. If in doubt, choose at random.',
])}
<p>From then on, take turns clockwise.</p>
<div style="margin-top:3.2mm">{banda('t-toledo-cathedral', (0, .22, 1, .60), 38)}</div>"""


@pag('mesa', 'Setup')
def mesa(r, indice):
    return f"""
{h1('The table')}
<p>This is the table set up for 3 players:</p>
{mesa_figura(('Bruno’s hand', 'Carla’s hand', 'Ana’s hand'), 'Territory deck', 'Deck', 'Discard pile')}
<p style="margin-top:3.4mm">Leave room around each territory: that is where you will place the cards you play on it.</p>"""


# ───────────────────────────── la partida ─────────────────────────────
@pag('ganar', 'The game', 'How to win')
def ganar(r, indice):
    return f"""
{h1('How to win')}
<p>The game ends as soon as a player has <b>3 territories</b>. At that point you do the final scoring ({r('final')}), and whoever has the most territories wins.</p>
<p>There are two ways to get a territory:</p>
{lista([
    f'<b>Conquer it:</b> win the challenge for a territory on the table ({r("desafio")}).',
    f'<b>Exchange for it:</b> trade 20 exchange points for a territory from the territory deck ({r("canje")}).',
])}
<p>Keep your territories in front of you, face up, where everyone can see them. They all count the same, however you got them.</p>
<div style="margin-top:3.5mm">{banda('t-alhambra', (0, .30, 1, .62), 40)}</div>"""


@pag('turno', 'The game', 'Your turn')
def turno(r, indice):
    return f"""
{h1('Your turn')}
<p>Follow these steps, in this order:</p>
{pasos([
    f'<b>Resolve the challenges</b> that were declared during your previous turn ({r("resolver")}).',
    f'<b>Exchange</b>, if you want to and you have 20 exchange points ({r("canje")}).',
    f'<b>Play 1 card</b> from your hand on a territory ({r("jugar")}).',
    f'<b>Use its ability</b>, if the card has one and you played it face up ({r("habilidades")}).',
    f'<b>Check for a challenge:</b> there is one if someone has reached 5 cards on a territory ({r("desafio")}).',
    '<b>Draw 1 card</b> from the deck.',
])}
<p>Then it is the turn of the player to your left.</p>
<p>Playing a card is mandatory: if you can play one, you must. There is no hand limit.</p>
{h2('If you can’t play any card')}
<p>Skip steps 3, 4 and 5. You still draw, so you will have one more card in your hand.</p>
{h2('If the deck runs out')}
<p>When someone has to take a card from the deck and there are none left, shuffle the discard pile: it is the new deck. If the discard pile is empty too, skip the draw.</p>"""


@pag('jugar', 'The game', 'Playing a card')
def jugar(r, indice):
    fig = (f'<div style="flex:none;text-align:center">{pila(["damascene-forge", "tagus-lookout", "reverso", "courts-of-the-tagus"], 23)}'
           f'<div class="pie" style="margin-top:1.4mm;width:23mm">A pile of 4 cards. The top card is Cortes of Toledo.</div></div>')
    return f"""
{h1('Playing a card')}
<p>Choose a card from your hand and a territory on the table, and put the card on your pile for that territory.</p>
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
{h2('Your pile')}
<p>Your <b>pile</b> is the set of cards you have on a territory. Each player places theirs next to a different corner. The discard pile is not one of these piles.</p>
<p>Put each new card on top of the previous one, slid down a little, so that the points and the name of every card stay visible.</p>
<p>The <b>top card</b> of a pile is the one that arrived last: the only one you can see in full.</p>
</div>{fig}</div>
{h2('Where you can play')}
<p>On any territory on the table, even one that is being challenged, except in these cases:</p>
{lista([
    f'The territory is locked ({r("bloqueado")}).',
    'You already have 5 cards on it.',
    'You have no cards on it and 4 other players already do.',
])}"""


@pag('boca-abajo', 'The game')
def boca_abajo(r, indice):
    return f"""
{h1('Face up or face down')}
<p>Every time you play a card, you choose how to place it:</p>
<div style="display:flex;gap:3.6mm;align-items:flex-start;margin:2.6mm 0 3mm"><div style="flex:none">{carta('toledo-emissary', 19)}</div>
<div><p><b>Face up.</b> The card is worth the points it shows. If it has an ability, you use it now ({r('habilidades')}).</p></div></div>
<div style="display:flex;gap:3.6mm;align-items:flex-start;margin:0 0 3mm"><div style="flex:none">{carta('reverso', 19)}</div>
<div><p><b>Face down.</b> Don’t show it. The card is worth <b>1 gray point</b> {G}, whatever it is, and its ability is not used.</p>
<p>It counts as one more card in your pile.</p></div></div>
{lista([
    'You can play any card face down, and as many as you like on the same territory.',
    'Once a card has been played face down, no one can look at it. Not even you: you will have to remember which one it is.',
    f'A face-down card stays that way until it is discarded or until a Trickster flips it ({r("ladron")}).',
])}"""


# ───────────────────────────── habilidades ─────────────────────────────
@pag('habilidades', 'Abilities', 'Abilities')
def habilidades(r, indice):
    ojeador = hab('scout', 'Scout', ('tagus-lookout', 'mirador-lookout'),
                  'Look at 2 cards from the deck and keep 1.',
                  lista([
                      'Take the top 2 cards of the deck and look at them without showing them.',
                      'Keep 1 in your hand and put the other on the discard pile.',
                      '<b>You don’t draw this turn:</b> the card you keep is your draw.',
                      'If there is only 1 card left in the deck, keep it and discard nothing. If there are none, shuffle the discard pile first; if that is empty too, nothing happens.',
                  ]))
    return f"""
{h1('Abilities')}
<p>There are six abilities. Each one appears on two different 1-point cards, one from Toledo and one from Granada, with several copies of each ({r('cartas')}).</p>
<p>In this rulebook, “a Thief” is any card with the Thief ability, whatever the card is called. The same goes for the others. The dark seal and the text on the card tell you which ability it has.</p>
{lista([
    'You use the ability right after playing the card <b>face up from your hand</b>. It is never used at any other time, not even if the card is moved or flipped later.',
    '<b>It is mandatory.</b> If you can use it, you must, whether it suits you or not. If you can’t, nothing happens and you go on with your turn.',
    f'No ability affects the cards on a locked territory ({r("bloqueado")}).',
])}
<div class="sep"></div>
{ojeador}"""


@pag('mensajero', 'Abilities')
def mensajero(r, indice):
    bloque = hab('messenger', 'Messenger', ('toledo-emissary', 'sacromonte-guide'),
                 'Move the top card of another of your piles to another territory.',
                 lista([
                     'Take the top card of a pile of yours, but not the Messenger’s.',
                     f'Take it to another territory where you can play ({r("jugar")}). It can be the Messenger’s territory.',
                     'There it is the top card of your pile, face up or face down as it was.',
                     f'If that gives you 5 cards there, a challenge is declared ({r("desafio")}).',
                     'If you have no other pile, or the card can’t go to any territory, nothing happens.',
                 ]))
    fig = traslado([
        {'quien': 'Ana’s pile', 'terr': 't-la-juderia', 'claves': ['damascene-forge', 'toledo-emissary'], 'marcas': {1: 1}},
        {'quien': 'Ana’s pile', 'terr': 't-vega-del-tajo', 'claves': ['cartographer'], 'hueco': True},
        {'quien': 'Ana’s pile', 'terr': 't-alhambra', 'claves': ['silk-guild', 'mirador-lookout', 'reverso', 'capitulations', 'warden-of-the-alhambra'], 'marcas': {4: 2}},
    ], 1, 2, w=18)
    return f"""
{bloque}
{fig}
<p class="pie" style="text-align:left">{num(1, 3.5, llamada=True)} Ana plays the {n('toledo-emissary')} on the Jewish Quarter. {num(2, 3.5, llamada=True)} She takes the top card of her pile on the Tagus Meadows, the {n('warden-of-the-alhambra')}, and moves it to the Alhambra: she now has 5 cards there and a challenge is declared.</p>"""


@pag('candado', 'Abilities')
def candado(r, indice):
    bloque = hab('lock', 'Lock', ('alcazar-sentinel', 'alhambra-gatekeeper'),
                 'Locks its territory for one round.', '')

    def caso(tu: int, bruno: int, carla: int, que: str) -> str:
        return f'<tr><td class="n">{tu}</td><td class="n">{bruno}</td><td class="n">{carla}</td><td style="padding-left:2.4mm">{que}</td></tr>'
    casos = ('<table style="margin-top:.2mm"><tr><th class="n" style="width:8mm">You</th><th class="n" style="width:11mm">Bruno</th>'
             '<th class="n" style="width:10mm">Carla</th><th style="padding-left:2.4mm">Your Lock, face up…</th></tr>'
             + caso(0, 0, 0, '<b>Locks.</b> No one is ahead.')
             + caso(1, 1, 0, '<b>Locks.</b> You are tied with Bruno.')
             + caso(2, 3, 1, '<b>Locks.</b> You are second.')
             + caso(3, 3, 1, '<b>Locks.</b> You are tied for first with Bruno.')
             + caso(2, 1, 0, '<b>Can’t be played:</b> you are ahead.')
             + caso(1, 0, 0, '<b>Can’t be played:</b> you are ahead.')
             + '</table>')
    return f"""
{bloque}
<p>On this page, <b>your cards</b> are the ones you had on that territory before placing the Lock.</p>
{h2('Where you can play it')}
<p>You can’t play it face up on a territory where <b>you are ahead</b>: where you have more cards than each of the other players. You are also ahead if you are the only player with cards there.</p>
<p>You are not ahead if another player has as many cards as you or more, or if no one has cards on that territory.</p>
<p>You can play it face down wherever you like, just as with any other card.</p>
{h2('When it locks')}
<p>Whenever you play it face up: the territory becomes <b>locked</b> ({r('bloqueado')}). Face down, it doesn’t lock ({r('boca-abajo')}).</p>
<p style="margin:1.5mm 0 0">Examples, by the number of cards each player has on the territory:</p>
{casos}"""


@pag('bloqueado', 'Abilities')
def bloqueado(r, indice):
    fig = (f'<div style="flex:none;text-align:center;width:29mm"><div style="display:flex;justify-content:center">'
           f'{pila(["damascene-forge", "cartographer", "alcazar-sentinel"], 19.5, girada=True)}</div>'
           f'<div class="pie" style="margin-top:1.6mm">Ana had 2 cards on the Jewish Quarter and Bruno had 3. She plays a Lock and leaves it turned sideways.</div></div>')
    return f"""
{h1('Locked territory')}
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
<p>When you play your Lock face up, leave it <b>turned 90°</b> on your pile. That shows which territory is locked and who locked it.</p>
<p>It stays locked for <b>one round</b>, until just before your next turn. Then turn the Lock upright again; it stays in your pile.</p>
</div>{fig}</div>
{h2('While the territory is locked')}
{lista([
    'No one can play cards on it.',
    'No ability can discard, move or flip its cards, or bring cards to it.',
    f'If the territory is being challenged, the challenge goes on and is resolved when it is due ({r("resolver")}). If it is resolved before the round ends, the new territory is not locked.',
])}
{h2('If the Lock is your fifth card')}
<p>The challenge is declared as usual ({r('desafio')}). If you played the Lock face up, the territory is also locked: no one can play on it during the round. The challenge is resolved at the start of your next turn, right when the territory unlocks.</p>"""


@pag('ladron', 'Abilities')
def ladron(r, indice):
    lad = hab('thief', 'Thief', ('toledo-cutpurse', 'albayzin-shadow'),
              'Discard the top card of a pile.',
              lista([
                  'Choose any player’s pile, on any territory. One of your own piles is allowed too.',
                  'You can choose the Thief itself, which is the top card of your pile. If there is no other card to discard, you must choose it.',
                  'A face-down card is discarded all the same: it goes face up on the discard pile.',
              ]))

    def cara(clave: str, pie: str) -> str:
        return f'<div style="width:31mm;flex:none"><div style="display:flex;justify-content:center">{tira(clave, 25)}</div><div class="pie" style="margin-top:1mm">{pie}</div></div>'
    cambio = (f'<div style="display:flex;gap:1mm;align-items:flex-start;justify-content:center;margin-top:2.4mm">{cara("courts-of-the-tagus", "Face up: 3 points")}'
              f'<div style="font-family:Fell;font-size:13pt;color:{ROJO};width:5mm;text-align:center;line-height:9mm">⇄</div>{cara("reverso", "Face down: 1 gray point")}</div>')
    vol = hab('flip', 'Trickster', ('toledo-trickster', 'albayzin-trickster'),
              'Flip the top card of any pile except the Trickster’s own.',
              lista([
                  'Choose any player’s pile, on any territory: an opponent’s, even on the Trickster’s territory, or another of your own. The pile where you have just placed the Trickster is not allowed.',
                  f'To <b>flip</b> a card is to turn it over. If it was face up, it is now face down ({r("boca-abajo")}). If it was face down, it is now face up and worth the points it shows; its ability is not used.',
              ]))
    return f"""
{lad}
<div class="sep"></div>
{vol}
{cambio}"""


@pag('alguacil', 'Abilities')
def alguacil(r, indice):
    bloque = hab('exile', 'Bailiff', ('toledo-bailiff', 'alhambra-bailiff'),
                 'Force an opponent to move the top card of one of their piles.',
                 lista([
                     'Choose the top card of an opponent’s pile, on any territory.',
                     f'That opponent must move it to another territory of their choice where they can play ({r("jugar")}).',
                     'There it becomes the top card of their pile. It stays face up or face down, just as it was.',
                     'If they can’t move it to any territory, the card is discarded.',
                     f'If that card gives the opponent 5 cards on a territory, a challenge is declared there ({r("desafio")}).',
                 ]))
    fig = traslado([
        {'quien': 'Ana’s pile', 'terr': 't-albaycin', 'claves': ['silk-guild', 'alhambra-bailiff'], 'marcas': {1: 1}},
        {'quien': 'Bruno’s pile', 'terr': 't-catedral-granada', 'claves': ['capitulations', 'tagus-lookout'], 'hueco': True},
        {'quien': 'Bruno’s pile', 'terr': 't-puente-san-martin', 'claves': ['damascene-forge', 'toledo-cutpurse', 'toledo-steelmaster'], 'marcas': {2: 2}},
    ], 1, 2)
    return f"""
{bloque}
{fig}
<p class="pie" style="text-align:left">{num(1, 3.5, llamada=True)} Ana plays the {n('alhambra-bailiff')} on the Albaicín and chooses Bruno’s top card on the Great Mosque: the {n('toledo-steelmaster')}. {num(2, 3.5, llamada=True)} Bruno has to move it and decides to take it to the San Martín Bridge.</p>"""


# ───────────────────────────── el desafío ─────────────────────────────
@pag('desafio', 'The challenge', 'The challenge')
def desafio(r, indice):
    fig = (f'<div style="flex:none;width:25mm;text-align:center"><div style="display:flex;justify-content:center">{territorio("t-albaycin", 14, girado=True)}</div>'
           f'<div style="display:flex;justify-content:center;margin-top:2mm">'
           f'{pila(["silk-guild", "sacromonte-guide", "reverso", "cartographer", "albayzin-shadow"], 19, compacta=True)}</div>'
           f'<div class="pie" style="margin-top:1.4mm">Ana has 5 cards on the Albaicín: a challenge.</div></div>')
    return f"""
{h1('The challenge')}
<p>A challenge decides who conquers a territory. First it is declared; then there is one round to respond, and then it is resolved.</p>
{h2('Declaring')}
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
<p>In step 5 of your turn, if you have <b>5 cards</b> on a territory, a challenge is declared there automatically.</p>
<p>Check this after using the ability. If your fifth card is a Thief and you use it to discard the Thief itself, you are left with 4: there is no challenge.</p>
<p>Turn the territory 90° to mark it.</p>
<p>The player who <b>declares</b> the challenge is the one with the 5 cards. This only matters for breaking ties ({r('quien-gana')}).</p>
{lista([
    f'If your Bailiff brings an opponent to 5 cards on a territory, that opponent is the one who declares ({r("alguacil")}). If you also have 5 there, you are the one who declares.',
    'If someone reaches 5 cards on a territory that is already being challenged, no new challenge is declared.',
    'There can be several challenges at once.',
])}
</div>{fig}</div>
{h2('Responding')}
<p>One round goes by before the challenge is resolved: every player takes a normal turn except the one on whose turn it was declared. Each can play their card on the challenged territory, to fight for it, or on any other.</p>"""


@pag('resolver', 'The challenge')
def resolver(r, indice):
    ronda = [('Bruno', 'takes a turn', GRIS), ('Carla', 'takes a turn', GRIS), ('Ana', 'first thing: it is resolved', NARANJA)]
    linea = linea_turnos([('Ana', 'plays her 5th card: challenge', NARANJA), *ronda])
    linea2 = linea_turnos([('Ana', 'her Bailiff brings Bruno to 5', NARANJA), *ronda])
    return f"""
{h1('Resolving the challenge')}
<p>The challenge is resolved <b>one round later</b>: at the start of the next turn of the player on whose turn it was declared (step 1 of the turn).</p>
{linea}
<p>That player is almost always the one who declared it. The exception is the Bailiff ({r('alguacil')}): if Ana’s Bailiff brings Bruno to 5 cards on a territory, Bruno is the one who declares, but the challenge is resolved at the start of Ana’s next turn.</p>
{linea2}
{lista([
    'It is resolved with whatever cards are on the territory at that moment, even if the player who declared it no longer has 5.',
    'If no one has cards on the territory at that moment, the challenge is canceled: turn the territory upright; it stays on the table.',
    'If you have to resolve more than one challenge on your turn, start with the territory closest to the territory deck.',
])}
<p>To resolve it, see who wins the territory ({r('quien-gana')}) and then handle the territory, the points and the cards ({r('tras')}).</p>"""


@pag('quien-gana', 'The challenge')
def quien_gana(r, indice):
    return f"""
{h1('Who wins the territory')}
<p>When a challenge is resolved, each player with at least one card on that territory calculates the <b>strength</b> of their pile.</p>
{formula('Strength = points in the pile + a bonus')}
<p><b>Points.</b> Count the seals {N}{A}{G} on your face-up cards and add 1 gray point {G} for each face-down card.</p>
<p><b>Bonus.</b> Only one: the highest you qualify for. It is not optional.</p>
<div class="bono">{sello_texto('+5', 8.6, cuerpo=4.6, seed=41)}<p><span class="nombre">Balance</span>Your pile has the same number of orange {N} and blue {A} points.</p></div>
<div class="bono">{sello_texto('+3', 8.6, cuerpo=4.6, seed=42)}<p><span class="nombre">All local</span>Your pile has no points of the other city’s color: no {A} on a territory of Toledo, no {N} on one of Granada.</p></div>
<p class="nota">For the bonuses, you decide whether each gray point {G} counts as orange or as blue; you can split them. You can’t leave any of them out.</p>
{h2('The strongest pile wins')}
<p>If there is a tie, the winner among the tied players is:</p>
{pasos([
    'The one with the most points in their pile, not counting the bonus.',
    'If they are still tied, the one with the most points of the territory’s color. Here every gray point counts as that color.',
    'If they are still tied, the one who declared the challenge. If that player is not among them, the first of them in turn order, counting from the player who declared it.',
])}"""


@pag('ejemplo', 'The challenge')
def ejemplo(r, indice):
    ana = jugador('Ana', 'declared the challenge', ['warden-of-the-alhambra', 'silk-guild', 'mirador-lookout', 'alhambra-gatekeeper', 'reverso'],
                  [(f'7 {A} + 1 {G}', '8'), ('All local', '+3')], 'Strength', 11)
    bruno = jugador('Bruno', '4 cards', ['capitulations', 'cartographer', 'toledo-emissary', 'road-alliance'],
                    [(f'3{N}+ 3{A}+ 2{G}', '8'), ('Balance', '+5')], 'Strength', 13)
    lugar = (f'<div style="margin-top:4.5mm">{territorio("t-alhambra", 12.6, girado=True)}'
             f'<div class="pie" style="margin-top:1.2mm">The Alhambra, being challenged</div></div>')
    carla = jugador('Carla', '2 cards', ['toledo-steelmaster', 'toledo-trickster'],
                    [(f'4 {N}', '4'), ('No bonus', '+0')], 'Strength', 4, lugar)
    return f"""
{h1('Example')}
<p>The challenge for <b>the Alhambra</b> is resolved. It is a territory of Granada, so its color is blue {A}.</p>
<div class="pilas">{ana}{bruno}{carla}</div>
<div class="recuadro granada abajo"><b class="rot">Bruno wins</b> with 4 cards: he splits the 2 gray points of his Frontier Merchants, one to each color, and has 4 {N} and 4 {A}. Ana has no {N}: all local. Carla doesn’t qualify for any bonus.</div>"""


@pag('tras', 'The challenge')
def tras(r, indice):
    return f"""
{h1('After the challenge')}
<p>Once you know who wins the territory, do this in order:</p>
{pasos([
    'The winner takes the territory card: they have <b>conquered</b> it. They don’t record any points.',
    'Every other player with cards on that territory records the strength of their pile, including its bonus, as <b>exchange points</b>.',
    'All the cards on that territory go to the discard pile.',
    'Put the top territory of the territory deck in its place, face up.',
])}
{caja('In the previous example:', 'Bruno takes the Alhambra and records nothing. Ana records 11 exchange points and Carla records 4. The 11 cards go to the discard pile and a new territory comes out.', 'granada')}
{h2('Exchange points')}
<p>Exchange points are written down on the paper and add up over the whole game. You can exchange them for territories ({r('canje')}), and they break ties at the end ({r('final')}).</p>
<p>Don’t confuse them with the points on the cards, which only count while the card is on the table.</p>
<div style="margin-top:3mm">{banda('capitulations', (0, .36, 1, .64), 24)}</div>"""


@pag('canje', 'The exchange', 'The exchange')
def canje(r, indice):
    nota = ('<div class="nota-papel" style="width:38mm;flex:none"><table>'
            '<tr><td>Ana</td><td class="n"><s>11</s>&nbsp; <s>24</s>&nbsp; 4</td></tr>'
            '<tr><td>Bruno</td><td class="n">0</td></tr>'
            '<tr><td>Carla</td><td class="n">4</td></tr></table></div>')
    fig = (f'<div style="display:flex;gap:5mm;align-items:center;justify-content:center;margin:3mm 0 2.4mm">{nota}'
           f'<div style="font-family:Fell;font-size:13pt;color:{ROJO}">→</div>'
           f'<div style="flex:none">{territorio("t-cahorros-monachil", 15)}</div></div>')
    return f"""
{h1('The exchange')}
<p>At the start of your turn (step 2), if you have <b>20 exchange points</b> or more, you can exchange them:</p>
{pasos([
    'Subtract 20 from your exchange points.',
    'Take the top territory of the territory deck and place it in front of you, with your other territories.',
])}
{lista([
    'Exchanging is optional.',
    'If you still have 20 points or more, you can exchange again on the same turn.',
    'This is the only time you can exchange: at the start of your turn, before playing your card.',
    f'If exchanging gives you 3 territories, the game ends right there ({r("final")}).',
])}
{fig}
<p class="pie" style="text-align:left">Ana had 11 exchange points. She loses a challenge with a pile of strength 13 and records 13 more: she now has 24. At the start of her next turn she exchanges: she subtracts 20, is left with 4 and takes the top territory of the territory deck, Monachil Gorge.</p>"""


# ───────────────────────────── el final ─────────────────────────────
@pag('final', 'The end', 'The end of the game')
def final(r, indice):
    return f"""
{h1('The end of the game')}
<p>As soon as a player has 3 territories, however they got them, the game stops. If they got the third by winning a challenge, finish resolving that challenge as usual ({r('tras')}). Then do the <b>final scoring</b>:</p>
{pasos([
    f'<b>Challenged territories.</b> Resolve all of them now, like any other challenge ({r("quien-gana")}): the winner takes the territory and the others record the strength of their pile ({r("tras")}).',
    '<b>The other territories on the table.</b> No one conquers them. Each player records the points of the cards they have there as exchange points, <b>with no bonus</b>.',
    '<b>Exchange.</b> Each player takes one territory from the territory deck for every 20 exchange points they have, and subtracts them. Here the exchange is not optional.',
])}
<p>Cards in your hand don’t count.</p>
{h2('Who wins')}
<p>The player with the most territories wins. If there is a tie, the winner among the tied players is:</p>
{pasos([
    'The one with the most exchange points left.',
    'If they are still tied, the one who got 3 territories first. If that player is not among them, the victory is shared.',
])}"""


@pag('recuento-1', 'The end')
def recuento_1(r, indice):
    tabla = marcador([
        ('Ana', ['t-la-juderia', 't-albaycin'], '2 territories<br>16 exchange points'),
        ('Bruno', ['t-alhambra', 't-toledo-cathedral', 't-puente-san-martin'], '3 territories<br>3 exchange points'),
        ('Carla', ['t-toledo-alcazar'], '1 territory<br>9 exchange points'),
    ])
    return f"""
{h1('Scoring example')}
<p>Ana, Bruno and Carla have been playing for a while. At the start of his turn, Bruno wins the challenge for the San Martín Bridge: it is his <b>third territory</b> and the game stops.</p>
<p>Once the points from that challenge have been recorded, this is where they stand:</p>
{tabla}
<p>There are still cards on two territories on the table:</p>
{lista([
    'The <b>Great Mosque</b>, which is being challenged: Ana declared the challenge on her previous turn.',
    'The <b>Tagus Meadows</b>, which is not being challenged.',
])}
<p>The next two pages go through the final scoring step by step.</p>"""


@pag('recuento-2', 'The end')
def recuento_2(r, indice):
    uno = escena('t-catedral-granada', True, 'Great Mosque', [
        ('Ana', ['silk-guild', 'mirador-lookout', 'alhambra-gatekeeper', 'sacromonte-guide', 'albayzin-shadow'], f'6 {A} + 3 = <b>9</b>'),
        ('Carla', ['cartographer', 'reverso'], '3 + 0 = <b>3</b>'),
    ])
    dos = escena('t-vega-del-tajo', False, 'Tagus Meadows', [
        ('Ana', ['toledo-steelmaster', 'reverso'], '<b>4</b>'),
        ('Bruno', ['damascene-forge', 'toledo-cutpurse'], '<b>3</b>'),
        ('Carla', ['road-alliance'], '<b>2</b>'),
    ])
    return f"""
{paso_titulo(1, 'Challenged territories')}
<p>The Great Mosque belongs to Granada. Ana has no orange points: all local, +3. Carla has 1 {N}, 1 {A} and 1 {G}: no bonus.</p>
{uno}
<p><b>Ana wins the Great Mosque:</b> she now has 3 territories. Carla records 3 exchange points.</p>
<div class="sep" style="margin:2mm 0 2.4mm"></div>
{paso_titulo(2, 'The other territories')}
<p>No one conquers the Tagus Meadows. Each player records the points of their cards, with no bonus.</p>
{dos}"""


@pag('recuento-3', 'The end')
def recuento_3(r, indice):
    tabla = ('<table style="margin-top:1.2mm"><tr><th>Territories</th><th class="n">Ana</th><th class="n">Bruno</th><th class="n">Carla</th></tr>'
             '<tr><td>When the game stops</td><td class="n">2</td><td class="n">3</td><td class="n">1</td></tr>'
             '<tr><td>1. Great Mosque</td><td class="n">+1</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr><td>3. Exchange</td><td class="n">+1</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr class="suma"><td>Total</td><td class="n">4</td><td class="n">3</td><td class="n">1</td></tr></table>'
             '<table style="margin-top:3.4mm"><tr><th>Exchange points</th><th class="n">Ana</th><th class="n">Bruno</th><th class="n">Carla</th></tr>'
             '<tr><td>When the game stops</td><td class="n">16</td><td class="n">3</td><td class="n">9</td></tr>'
             '<tr><td>1. Great Mosque</td><td class="n">—</td><td class="n">—</td><td class="n">+3</td></tr>'
             '<tr><td>2. Tagus Meadows</td><td class="n">+4</td><td class="n">+3</td><td class="n">+2</td></tr>'
             '<tr><td>3. Exchange</td><td class="n">−20</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr class="suma"><td>Total</td><td class="n">0</td><td class="n">6</td><td class="n">14</td></tr></table>')
    return f"""
{paso_titulo(3, 'Exchange')}
<p>With the 4 points from the Tagus Meadows, Ana reaches 20 exchange points: she subtracts them and takes a territory from the territory deck. Bruno has 6 points and Carla has 14: not enough.</p>
{h2('The result')}
{tabla}
<div class="recuadro toledo" style="margin-top:3.6mm"><b class="rot">Ana wins</b> with 4 territories. Bruno was the one who stopped the game by getting 3, but the final scoring gave Ana two more.</div>"""


# ───────────────────────────── referencia ─────────────────────────────
@pag('cartas', 'The cards', 'The cards, one by one')
def cartas(r, indice):
    def fila(ab: str, nombre: str, c1: str, c2: str, donde: str) -> str:
        return (f'<div style="display:flex;gap:2mm;align-items:center;margin-bottom:2.1mm">{icono(ab, 8)}'
                f'<div style="width:21.5mm;flex:none"><div style="font-family:Fell;font-size:10pt;color:{ROJO};line-height:4mm">{nombre}</div>'
                f'<div style="font-size:8.2pt;line-height:3.4mm">{COPIAS[c1] if COPIAS[c1] == COPIAS[c2] else 1 / 0} of each<br>{donde}</div></div>'
                f'{tira(c1, 26.3)}{tira(c2, 26.3)}</div>')
    filas = (fila('scout', 'Scout', 'tagus-lookout', 'mirador-lookout', r('habilidades'))
             + fila('messenger', 'Messenger', 'toledo-emissary', 'sacromonte-guide', r('mensajero'))
             + fila('lock', 'Lock', 'alcazar-sentinel', 'alhambra-gatekeeper', r('candado'))
             + fila('thief', 'Thief', 'toledo-cutpurse', 'albayzin-shadow', r('ladron'))
             + fila('flip', 'Trickster', 'toledo-trickster', 'albayzin-trickster', r('ladron'))
             + fila('exile', 'Bailiff', 'toledo-bailiff', 'alhambra-bailiff', r('alguacil')))
    con = sum(v for k, v in BARAJA.items() if PUNTOS[k].get('ability'))
    return f"""
{h1('The cards, one by one')}
{h2(f'With an ability: {con} cards')}
<p>They are all worth 1 point: orange {N} for Toledo and blue {A} for Granada. There are two different cards for each ability, with the number of copies shown.</p>
<div style="margin-top:2.6mm">{filas}</div>"""


@pag('cartas-2', 'The cards')
def cartas_2(r, indice):
    claves = [k for k in BARAJA if not PUNTOS[k].get('ability')]
    filas = ''.join(
        f'<div style="display:flex;gap:2.6mm;align-items:center;margin-bottom:1.75mm">{tira(k, 26.3)}'
        f'<div style="flex:1"><b>{n(k)}</b><br>{puntos_de(k)}</div>'
        f'<div style="font-weight:700;color:{ROJO};white-space:nowrap">{BARAJA[k]} {"card" if BARAJA[k] == 1 else "cards"}</div></div>'
        for k in claves)
    sin = sum(BARAJA[k] for k in claves)
    return f"""
{h2(f'With no ability: {sin} cards')}
<div style="margin-top:2.4mm">{filas}</div>
<p style="margin-top:2.6mm">The deck has <b>{TOTAL} cards</b> in all: {TOTAL - sin} with an ability and {sin} without one.</p>"""


# En orden alfabético, como en la edición en español.
TERMINOS = [
    ('Ability', 'Effect of the 1-point cards. It is used when you play them face up from your hand.', 'habilidades'),
    ('Bonus', 'Extra points that a pile adds to its strength: +5 for balance or +3 for all local.', 'quien-gana'),
    ('Card', f'Influence card: one of the {TOTAL} that are played from the hand.', 'componentes'),
    ('Challenge', 'Fight over a territory. It is declared when a player has 5 cards on it and resolved one round later.', 'desafio'),
    ('Color of the territory', 'Orange for the territories of Toledo and blue for those of Granada.', 'territorio'),
    ('Conquer', 'Take a territory from the table by winning its challenge.', 'tras'),
    ('Deck', 'Face-down stack from which cards are drawn.', 'preparacion'),
    ('Declare', 'Start a challenge. The player with 5 cards on the territory declares it.', 'desafio'),
    ('Discard pile', 'Face-up stack of discarded cards. It is shuffled when the deck runs out.', 'turno'),
    ('Draw', 'Take the top card of the deck and put it in your hand.', 'turno'),
    ('Exchange', 'Trade 20 exchange points for a territory from the territory deck.', 'canje'),
    ('Exchange points', 'Points written down on paper when you lose a challenge and in the final scoring.', 'tras'),
    ('Face down', 'A card that doesn’t show its face. It is worth 1 gray point and has no ability.', 'boca-abajo'),
    ('Final scoring', 'Count made when someone gets 3 territories, to find out who wins.', 'final'),
    ('Flip', 'Turn over a card on the table: from face up to face down, or vice versa.', 'ladron'),
    ('Hand', 'Cards a player holds and has not played. Only that player sees them.', 'preparacion'),
    ('Locked', 'A territory where, because of a Lock and for one round, no one can play cards and no ability affects the cards there.', 'bloqueado'),
    ('Opponent', 'Any player other than you.', None),
    ('Pile', 'A player’s cards on a territory. The discard pile is not one.', 'jugar'),
    ('Points', 'Seals on the cards: orange, blue or gray. They count while the card is on the table.', 'carta'),
    ('Round', 'One turn for each player. A round that starts on your turn ends just before your next turn.', 'resolver'),
    ('Strength', 'Points in a pile plus its bonus. It decides who wins a challenge.', 'quien-gana'),
    ('Territory', 'Territory card. It is on the table, in the territory deck or in front of the player who got it.', 'territorio'),
    ('Territory deck', 'Face-down stack of the territories that have not come out yet.', 'preparacion'),
    ('Top card', 'The card of a pile that arrived last: the only one you can see in full.', 'jugar'),
]
CORTE_GLOSARIO = 13


@pag('glosario', 'Glossary', 'Glossary')
def glosario(r, indice):
    return f"{h1('Glossary')}{glosario_html(r, TERMINOS[:CORTE_GLOSARIO])}"


@pag('glosario-2', 'Glossary')
def glosario_2(r, indice):
    return f"""
{glosario_html(r, TERMINOS[CORTE_GLOSARIO:])}
<div class="abajo creditos"><div class="sep" style="margin:0 0 2mm"></div>
<p><b>TOGRA · Toledo and Granada.</b> A game by {AUTOR}.</p>
<p>Illustrations generated with Gemini from the author’s directions. IM Fell and EB Garamond typefaces, under the SIL Open Font License.</p>
<p>Rulebook of the production version, {EDICION}. © 2026 {AUTOR}. Rulebook, cards and illustrations licensed under {LICENCIA}.</p></div>"""


@pag('resumen', 'Summary', 'Summary')
def resumen(r, indice):
    def linea(ab: str, nombre: str, texto: str) -> str:
        return (f'<div style="display:flex;gap:1.8mm;align-items:flex-start;margin-bottom:.9mm">{icono(ab, 5.2)}'
                f'<div><b>{nombre}.</b> {texto}</div></div>')
    return f"""
{h1('Summary')}
<div class="compacto">
{h2('Your turn')}
{pasos([
    'Resolve the challenges from your previous turn.',
    'Exchange if you want: 20 exchange points, 1 territory.',
    'Play 1 card, face up or face down.',
    'Use its ability if you played it face up.',
    'Has anyone reached 5 cards on a territory? Challenge.',
    'Draw 1 card.',
])}</div>
{h2('Abilities')}
{linea('scout', 'Scout', 'Look at 2 from the deck, keep 1 and don’t draw.')}
{linea('messenger', 'Messenger', 'Move the top card of another of your piles.')}
{linea('lock', 'Lock', f'Locks the territory for one round ({r("candado")}).')}
{linea('thief', 'Thief', 'Discard the top card of a pile.')}
{linea('flip', 'Trickster', 'Flip the top card of another pile.')}
{linea('exile', 'Bailiff', 'Choose an opponent’s top card: they must move it.')}
{h2('Strength of a pile')}
<p>Points + a bonus: <b>+5</b> if {N} and {A} are equal; <b>+3</b> if you have none of the other color. Face down: 1 {G}.</p>
{h2('The end')}
<p>Someone gets 3 territories: resolve the challenges, score the other cards with no bonus, and exchange. Most territories wins.</p>"""
