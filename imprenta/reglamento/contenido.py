"""
Texto y figuras del reglamento de TOGRA (versión de producción), página a página.

Reglas: PRODUCTION en src/rules/config.ts, con las decisiones del autor del 17-12-2026. La baraja es la
física: imprenta/diseno.json (nombres) e imprenta/plantillas/copias.json (copias).

Cada página se registra con @pag(id, sección, título para el índice). `r(id)` da la referencia «pág. N».
"""
import json

from maqueta import (A, G, GRIS, N, NARANJA, PAPEL, RAIZ, ROJO, TERR, TIRA_TERR, UTIL, alto_tira, caja, carta, formula, h1, h2, icono,
                     ilustracion, lista, num, pasos, pila, sello_texto, territorio, tira, tira_territorio)

AUTOR = 'mariopeces'
LICENCIA = 'CC BY-NC-ND 4.0'
EDICION = 'diciembre de 2026'

PAGINAS = []  # (id, sección, título en el índice o None, función)


def pag(ident: str, seccion: str, indice: str = None):
    def registrar(f):
        PAGINAS.append((ident, seccion, indice, f))
        return f
    return registrar


DISENO = json.loads((RAIZ / 'diseno.json').read_text(encoding='utf-8'))
COPIAS = json.loads((RAIZ / 'plantillas' / 'copias.json').read_text(encoding='utf-8'))
PUNTOS = json.loads((RAIZ / 'plantillas' / 'puntos.json').read_text(encoding='utf-8'))
NOMBRE = {c['key']: c['name'] for c in DISENO['mano'] + DISENO['territorios']}
BARAJA = {k: v for k, v in COPIAS.items() if not k.startswith('t-') and v}
TOTAL = sum(BARAJA.values())
COPIAS_TERRITORIO = 2  # decisión del autor (17-12-2026): dos cartas de cada territorio
TERRITORIOS = COPIAS_TERRITORIO * len(DISENO['territorios'])


def n(clave: str) -> str:
    return NOMBRE[clave]


def puntos_de(clave: str) -> str:
    q = PUNTOS[clave]
    return N * q['orange'] + A * q['blue'] + G * q['flex']


# ───────────────────────────── figuras ─────────────────────────────
def marca(numero: int, x: float, y: float) -> str:
    """Sello numerado sobre una figura, en porcentajes de su caja."""
    return f'<div style="position:absolute;left:{x}%;top:{y}%;transform:translate(-50%,-50%);line-height:0">{num(numero, 5.4, llamada=True)}</div>'


def leyenda(items: list) -> str:
    return '<ol class="pasos" style="margin:0">' + ''.join(f'<li>{num(i + 1, llamada=True)}<span>{t}</span></li>' for i, t in enumerate(items)) + '</ol>'


def banda(clave: str, recorte: tuple, alto: float) -> str:
    """Ilustración a todo el ancho de la caja."""
    return f'<div class="carta" style="height:{alto}mm;border-radius:1.2mm;background:url(\'{ilustracion(clave, recorte)}\') center/cover"></div>'


def traslado(cols: list, desde: int, hasta: int, w: float = 20.0) -> str:
    """Varias pilas, cada una bajo su territorio, y una flecha de la carta que sale a la que llega.
    cols: [{quien, terr, claves, hueco, marcas}]. La carta sale del hueco de la columna `desde` y es la última de `hasta`."""
    margen = .6  # a la derecha se deja sitio para los sellos numerados
    sep = (UTIL - margen - 6.2 - len(cols) * w) / (len(cols) - 1)
    ht = w * TERR[1] / TERR[0] * TIRA_TERR
    hs = alto_tira(w)
    y0 = 4.6 + ht + 1.2

    def centro(j: int) -> float:
        return y0 + j * (hs + .25) + hs / 2

    filas = max(len(c['claves']) + (1 if c.get('hueco') else 0) for c in cols)
    alto = y0 + filas * (hs + .25)
    out = ''
    for i, c in enumerate(cols):
        out += (f'<div style="position:absolute;left:{margen + i * (w + sep):.2f}mm;top:0;width:{w}mm"><div class="col-quien">{c["quien"]}</div>'
                f'{tira_territorio(c["terr"], w)}<div style="height:1.2mm"></div>'
                f'{pila(c["claves"], w, compacta=True, hueco=c.get("hueco", False), marcas=c.get("marcas"))}</div>')
    d = 1 if hasta > desde else -1
    x1 = margen + desde * (w + sep) + (w + .7 if d > 0 else -.7)
    x2 = margen + hasta * (w + sep) + (-.9 if d > 0 else w + .9)
    y1, y2 = centro(len(cols[desde]['claves'])), centro(len(cols[hasta]['claves']) - 1)
    k = abs(x2 - x1) * .5
    curva = f'M{x1:.2f} {y1:.2f} C{x1 + d * k:.2f} {y1:.2f} {x2 - d * k:.2f} {y2:.2f} {x2 - d * 1.8:.2f} {y2:.2f}'
    punta = f'{x2:.2f},{y2:.2f} {x2 - d * 2.6:.2f},{y2 - 1.5:.2f} {x2 - d * 2.6:.2f},{y2 + 1.5:.2f}'
    flecha = (f'<svg viewBox="0 0 {UTIL} {alto:.2f}" style="position:absolute;left:0;top:0;width:{UTIL}mm;height:{alto:.2f}mm;z-index:30;overflow:visible">'
              f'<path d="{curva}" fill="none" stroke="{PAPEL}" stroke-width="1.7" stroke-linecap="round"/>'
              f'<polygon points="{punta}" fill="{PAPEL}" stroke="{PAPEL}" stroke-width=".9" stroke-linejoin="round"/>'
              f'<path d="{curva}" fill="none" stroke="{ROJO}" stroke-width=".75" stroke-linecap="round"/><polygon points="{punta}" fill="{ROJO}"/></svg>')
    return f'<div style="position:relative;height:{alto:.2f}mm;margin:2.4mm 0 2.2mm">{out}{flecha}</div>'


def escena(terr: str, girado: bool, pie: str, jugadores: list, w: float = 18.5, ancho_terr: float = 22.0) -> str:
    """Un territorio y, a su derecha, la pila de cada jugador con su cuenta. jugadores: [(nombre, claves, cuenta, girada)]."""
    img = territorio(terr, ancho_terr * TERR[0] / TERR[1], girado=True) if girado else territorio(terr, 11.5)
    out = (f'<div style="width:{ancho_terr}mm;flex:none;text-align:center;padding-top:4.6mm"><div style="display:flex;justify-content:center">{img}</div>'
           f'<div class="pie" style="margin-top:1.2mm">{pie}</div></div>')
    for nombre, claves, cuenta, *resto in jugadores:
        out += (f'<div style="width:{w}mm;flex:none"><div class="col-quien">{nombre}</div>'
                f'{pila(claves, w, compacta=True, girada=bool(resto and resto[0]))}<div class="cuenta-pie">{cuenta}</div></div>')
    return f'<div style="display:flex;gap:2.5mm;align-items:flex-start;margin:1.6mm 0 2mm">{out}</div>'


def hab(ab: str, nombre: str, claves: tuple, resumen: str, detalles: str) -> str:
    """Una habilidad: sello, nombre, las dos cartas que la tienen (una de cada ciudad), qué hace y sus reglas."""
    c1, c2 = claves
    return (f'<div class="bloque-hab"><div style="display:flex;gap:3mm;align-items:flex-start;margin-bottom:1.6mm"><div style="flex:1">'
            f'<div class="hab">{icono(ab, 9.2)}<div><div class="hab-nombre">{nombre}</div><div class="hab-cartas">{n(c1)}<br>{n(c2)}</div></div></div>'
            f'<p class="hab-resumen" style="margin:0">{resumen}</p></div>'
            f'<div style="display:flex;flex:none;gap:1.4mm">{carta(c1, 16.4)}{carta(c2, 16.4)}</div></div>{detalles}</div>')


def paso_titulo(numero: int, titulo: str) -> str:
    return f'<div class="hab" style="margin-bottom:1mm">{num(numero, 6.4)}<div class="hab-nombre" style="font-size:12pt">{titulo}</div></div>'


# ───────────────────────────── presentación ─────────────────────────────
@pag('intro', 'TOGRA')
def intro(r, indice):
    filas = ''.join(f'<tr><td>{t}</td><td class="n">{k}</td></tr>' for t, k in indice)
    return f"""
{h1('Toledo y Granada')}
{banda('road-alliance', (0, .37, 1, .62), 20)}
<p style="margin-top:2.6mm">Hacia 1365, Pedro I reina en Castilla y Muhammad V en el reino nazarí de Granada. Son aliados, pero sus dos grandes ciudades se miden plaza a plaza: una catedral en obras, un puente fortificado, un barrio, una vega.</p>
<p>En TOGRA jugáis cartas de influencia sobre esos territorios y os los disputáis en desafíos. Este reglamento explica cómo.</p>
{h2('Índice')}
<table class="indice">{filas}</table>"""


@pag('componentes', 'Componentes', 'Componentes')
def componentes(r, indice):
    abanico = ''.join(
        f'<div style="margin-left:{-9 if i else 0}mm;transform:rotate({g}deg) translateY({y}mm);position:relative;z-index:{i}">{carta(k, 21)}</div>'
        for i, (k, g, y) in enumerate([('tagus-lookout', -9, 1.6), ('cartographer', -3, .2), ('warden-of-the-alhambra', 3, .2), ('reverso', 9, 1.6)]))
    terr = (f'<div style="position:relative;z-index:1;transform:rotate(-4deg)">{territorio("t-toledo-cathedral", 19)}</div>'
            f'<div style="margin-left:-7mm;position:relative;z-index:2;transform:rotate(5deg) translateY(1mm)">{territorio("t-alhambra", 19)}</div>')
    return f"""
{h1('Componentes')}
<div class="fig" style="margin:4mm 0 5mm;justify-content:flex-start;padding-left:9mm">{abanico}</div>
<p><b>{TOTAL} cartas de influencia.</b> Son las que tendréis en la mano y jugaréis sobre los territorios. En este reglamento, «carta» a secas es siempre una carta de influencia.</p>
<div style="display:flex;gap:4mm;align-items:center;margin-top:3mm">
<div style="display:flex;flex:none;padding:1.5mm 1mm 2mm 2mm">{terr}</div>
<div><p><b>{TERRITORIOS} cartas de territorio.</b> Diez lugares de Toledo y Granada, con dos cartas de cada uno. En este reglamento se llaman «territorios».</p></div></div>
<p style="margin-top:3mm"><b>Además necesitáis</b> papel y lápiz para anotar los puntos de canje ({r('tras')}).</p>"""


@pag('carta', 'Componentes')
def la_carta(r, indice):
    fig = (f'<div style="position:relative;flex:none;line-height:0">{carta("alcazar-sentinel", 37)}'
           f'{marca(1, 28, 10.5)}{marca(2, 72, 10.5)}{marca(3, 7.6, 20.6)}{marca(4, 8, 83.4)}</div>')
    ley = leyenda([
        '<b>Puntos.</b> Cada sello de color es 1 punto. Una carta tiene 1, 2 o 3.',
        f'<b>Habilidad.</b> El sello oscuro. Lo tienen todas las cartas de 1 punto, y solo ellas ({r("habilidades")}).',
        '<b>Nombre</b> de la carta.',
        '<b>Texto.</b> El nombre de la habilidad y un recordatorio breve. La regla completa es la de este reglamento. Si la carta no tiene habilidad, lo dice.',
    ])
    return f"""
{h1('Las cartas')}
<div style="display:flex;gap:3.6mm;align-items:flex-start">{fig}<div>{ley}</div></div>
{h2('Los tres colores de los puntos')}
<table><tr><td style="width:6mm">{N}</td><td><b>Naranja:</b> puntos de Toledo.</td></tr>
<tr><td>{A}</td><td><b>Azul:</b> puntos de Granada.</td></tr>
<tr><td>{G}</td><td><b>Gris:</b> puntos comodín ({r('quien-gana')}).</td></tr></table>
<p style="margin-top:1.2mm">Una carta puede tener puntos de dos colores.</p>
<div style="display:flex;gap:3.6mm;align-items:center;margin-top:2.2mm"><div style="flex:none">{carta('reverso', 13.5)}</div>
<p style="margin:0"><b>El reverso</b> es igual en todas las cartas. Lleva un sello gris porque una carta boca abajo vale 1 punto gris ({r('boca-abajo')}).</p></div>"""


@pag('territorio', 'Componentes')
def el_territorio(r, indice):
    fig = (f'<div style="position:relative;flex:none;line-height:0">{territorio("t-puente-san-martin", 30)}'
           f'{marca(1, 50, 27.2)}{marca(2, 15, 8.5)}{marca(2, 85, 8.5)}{marca(2, 15, 91.5)}{marca(2, 85, 91.5)}</div>')
    ley = leyenda([
        f'<b>Nombre y ciudad.</b> Los territorios de Toledo son naranjas {N} y los de Granada, azules {A}. Ese es el <b>color del territorio</b>, que cuenta al resolver un desafío ({r("quien-gana")}).',
        f'<b>Esquinas.</b> Junto a cada una coloca su pila un jugador ({r("jugar")}).',
    ])
    tol = '<br>'.join(n(k) for k in ['t-toledo-cathedral', 't-puente-san-martin', 't-la-juderia', 't-toledo-alcazar', 't-vega-del-tajo'])
    gra = '<br>'.join(n(k) for k in ['t-alhambra', 't-albaycin', 't-sacromonte', 't-catedral-granada', 't-cahorros-monachil'])
    return f"""
{h1('Los territorios')}
<div style="display:flex;gap:3.6mm;align-items:flex-start">{fig}<div>{ley}</div></div>
<table style="margin-top:3.4mm"><tr><th>{N} Toledo</th><th>{A} Granada</th></tr>
<tr><td style="padding-top:1mm">{tol}</td><td style="padding-top:1mm">{gra}</td></tr></table>
<p style="margin-top:2.4mm">Hay dos cartas de cada territorio. Si coinciden las dos en la mesa, son dos territorios distintos.</p>"""


# ───────────────────────────── preparación ─────────────────────────────
@pag('preparacion', 'Preparación', 'Preparación')
def preparacion(r, indice):
    return f"""
{h1('Preparación')}
{pasos([
    f'Barajad los {TERRITORIOS} territorios y dejadlos en un montón boca abajo, a un lado de la mesa: es el <b>mazo de territorios</b>.',
    'Poned boca arriba, en fila a partir de ese mazo, <b>2 territorios</b> si sois 2 jugadores, o <b>3 territorios</b> si sois 3, 4 o 5.',
    f'Barajad las {TOTAL} cartas y repartid <b>4 a cada jugador</b>. Cada uno mira las suyas sin enseñarlas: son su <b>mano</b>.',
    'Dejad el resto en un montón boca abajo: es el <b>mazo</b>. A su lado irán los <b>descartes</b>, siempre boca arriba.',
    'Anotad en un papel el nombre de cada jugador. Ahí se apuntarán sus puntos de canje; todos empiezan con 0.',
    'Empieza quien haya estado más recientemente en la Alhambra o en la Catedral de Toledo. Si hay duda, sorteadlo.',
])}
<p>Después se juega por turnos, en el sentido de las agujas del reloj.</p>
<div style="margin-top:3.2mm">{banda('t-toledo-cathedral', (0, .22, 1, .60), 38)}</div>"""


@pag('mesa', 'Preparación')
def mesa(r, indice):
    def mano(nombre: str) -> str:
        cartas = ''.join(f'<div style="margin-left:{-6.5 if i else 0}mm;position:relative;z-index:{i}">{carta("reverso", 9.5)}</div>' for i in range(4))
        return f'<div style="text-align:center"><div style="display:flex;justify-content:center">{cartas}</div><div class="pie" style="margin-top:.8mm">{nombre}</div></div>'

    def monton(clave: str, rotulo: str, terr: bool = False) -> str:
        img = territorio(clave, 12.5) if terr else carta(clave, 12.5)
        return f'<div style="text-align:center;width:17mm"><div style="display:flex;justify-content:center">{img}</div><div class="pie" style="margin-top:.8mm">{rotulo}</div></div>'

    vacio = '<div class="hueco" style="width:12.5mm;height:17.46mm;margin:0 auto"></div>'
    centro = ''.join(f'<div>{territorio(k, 15)}</div>' for k in ['t-la-juderia', 't-alhambra', 't-vega-del-tajo'])
    return f"""
{h1('La mesa')}
<p>Así queda la mesa preparada para 3 jugadores:</p>
<div style="display:flex;justify-content:space-around;margin-top:2mm">{mano('Mano de Bruno')}{mano('Mano de Carla')}</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:4mm">
{monton('reverso-territorio', 'Mazo de territorios', True)}
<div style="display:flex;gap:2.2mm">{centro}</div>
<div style="width:17mm">{monton('reverso', 'Mazo')}<div style="text-align:center;margin-top:1.6mm">{vacio}<div class="pie" style="margin-top:.8mm">Descartes</div></div></div>
</div>
<div style="display:flex;justify-content:center;margin-top:4mm">{mano('Mano de Ana')}</div>
<p style="margin-top:3.4mm">Dejad sitio alrededor de cada territorio: ahí pondréis las cartas que juguéis en él.</p>"""


# ───────────────────────────── la partida ─────────────────────────────
@pag('ganar', 'La partida', 'Cómo se gana')
def ganar(r, indice):
    return f"""
{h1('Cómo se gana')}
<p>La partida termina en cuanto un jugador reúne <b>3 territorios</b>. En ese momento se hace el recuento final ({r('final')}) y gana quien tenga más territorios.</p>
<p>Hay dos formas de conseguir un territorio:</p>
{lista([
    f'<b>Conquistarlo:</b> ganar el desafío de un territorio de la mesa ({r("desafio")}).',
    f'<b>Canjearlo:</b> cambiar 20 puntos de canje por un territorio del mazo de territorios ({r("canje")}).',
])}
<p>Deja tus territorios delante de ti, boca arriba, a la vista de todos. Valen lo mismo los conquistados que los canjeados.</p>
<div style="margin-top:3.5mm">{banda('t-alhambra', (0, .30, 1, .62), 40)}</div>"""


@pag('turno', 'La partida', 'Tu turno')
def turno(r, indice):
    return f"""
{h1('Tu turno')}
<p>Haz estos pasos, en este orden:</p>
{pasos([
    f'<b>Resuelve los desafíos</b> que se proclamaron durante tu turno anterior ({r("resolver")}).',
    f'<b>Canjea</b>, si quieres y tienes 20 puntos de canje ({r("canje")}).',
    f'<b>Juega 1 carta</b> de tu mano en un territorio ({r("jugar")}).',
    f'<b>Aplica su habilidad</b>, si la carta tiene y la has jugado boca arriba ({r("habilidades")}).',
    f'<b>Comprueba si hay desafío:</b> lo hay si alguien ha llegado a 5 cartas en un territorio ({r("desafio")}).',
    '<b>Roba 1 carta</b> del mazo.',
])}
<p>Después le toca al jugador de tu izquierda.</p>
<p>Jugar una carta es obligatorio: si puedes jugar alguna, tienes que hacerlo. No hay límite de cartas en la mano.</p>
{h2('Si no puedes jugar ninguna carta')}
<p>Sáltate los pasos 3, 4 y 5. Robas igualmente: tendrás una carta más en la mano.</p>
{h2('Si se acaba el mazo')}
<p>Cuando alguien tenga que coger una carta del mazo y no quede ninguna, barajad los descartes: son el nuevo mazo. Si tampoco hay descartes, no se roba.</p>"""


@pag('jugar', 'La partida', 'Jugar una carta')
def jugar(r, indice):
    fig = (f'<div style="flex:none;text-align:center">{pila(["damascene-forge", "tagus-lookout", "reverso", "courts-of-the-tagus"], 23)}'
           f'<div class="pie" style="margin-top:1.4mm;width:23mm">Una pila de 4 cartas. La última es Cortes de Toledo.</div></div>')
    return f"""
{h1('Jugar una carta')}
<p>Elige una carta de tu mano y un territorio de la mesa, y pon la carta en tu pila de ese territorio.</p>
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
{h2('Tu pila')}
<p>Tu <b>pila</b> son las cartas que tienes en un territorio. Cada jugador coloca la suya junto a una esquina de ese territorio.</p>
<p>Pon cada carta nueva encima de la anterior y un poco más abajo, para que se vean los puntos y el nombre de todas.</p>
<p>La <b>última carta</b> de una pila es la que llegó más tarde: la única que se ve entera.</p>
</div>{fig}</div>
{h2('Dónde puedes jugar')}
<p>En cualquier territorio de la mesa, también si está en desafío, salvo en estos casos:</p>
{lista([
    f'El territorio está bloqueado ({r("bloqueado")}).',
    'Ya tienes 5 cartas en él.',
    'No tienes cartas en él y ya las tienen otros 4 jugadores.',
])}"""


@pag('boca-abajo', 'La partida')
def boca_abajo(r, indice):
    return f"""
{h1('Boca arriba o boca abajo')}
<p>Cada vez que juegas una carta, eliges cómo la pones:</p>
<div style="display:flex;gap:3.6mm;align-items:flex-start;margin:2.6mm 0 3mm"><div style="flex:none">{carta('toledo-emissary', 19)}</div>
<div><p><b>Boca arriba.</b> La carta vale los puntos que muestra. Si tiene una habilidad, la aplicas ahora ({r('habilidades')}).</p></div></div>
<div style="display:flex;gap:3.6mm;align-items:flex-start;margin:0 0 3mm"><div style="flex:none">{carta('reverso', 19)}</div>
<div><p><b>Boca abajo.</b> No la enseñes. La carta vale <b>1 punto gris</b> {G}, sea la que sea, y su habilidad no se aplica.</p>
<p>Cuenta como una carta más de tu pila.</p></div></div>
{lista([
    'Puedes jugar boca abajo cualquier carta, y tantas como quieras en un mismo territorio.',
    'Una vez jugada boca abajo, nadie puede mirarla. Tampoco tú: tendrás que acordarte de cuál es.',
    f'Una carta boca abajo sigue así hasta que se descarta o hasta que un Volteador la voltea ({r("ladron")}).',
])}"""


# ───────────────────────────── habilidades ─────────────────────────────
@pag('habilidades', 'Las habilidades', 'Las habilidades')
def habilidades(r, indice):
    ojeador = hab('scout', 'Ojeador', ('tagus-lookout', 'mirador-lookout'),
                  'Mira 2 cartas del mazo y quédate 1.',
                  lista([
                      'Coge las 2 cartas de arriba del mazo y míralas sin enseñarlas.',
                      'Quédate 1 en la mano y pon la otra en los descartes.',
                      '<b>Este turno no robas:</b> la carta que te quedas es tu robo.',
                      'Si en el mazo solo queda 1 carta, quédatela: no hay descarte. Si no queda ninguna, barajad antes los descartes; si tampoco hay, no pasa nada.',
                  ]))
    return f"""
{h1('Las habilidades')}
<p>Hay seis habilidades. Cada una la tienen dos cartas distintas de 1 punto, una de Toledo y otra de Granada, con varias copias de cada una ({r('cartas')}).</p>
<p>En este reglamento, «un Ladrón» es cualquier carta con la habilidad Ladrón, se llame como se llame. Lo mismo con las demás. El sello oscuro y el texto de la carta dicen qué habilidad tiene.</p>
{lista([
    'La habilidad se aplica justo después de jugar la carta <b>boca arriba desde tu mano</b>. No se aplica en ningún otro momento: tampoco si más tarde la carta se mueve o se voltea.',
    '<b>Es obligatoria.</b> Si puedes aplicarla, tienes que hacerlo, te convenga o no. Si no puedes, no pasa nada y sigues con tu turno.',
    f'Ninguna habilidad afecta a las cartas de un territorio bloqueado ({r("bloqueado")}).',
])}
<div class="sep"></div>
{ojeador}"""


@pag('mensajero', 'Las habilidades')
def mensajero(r, indice):
    bloque = hab('messenger', 'Mensajero', ('toledo-emissary', 'sacromonte-guide'),
                 'Mueve la última carta de otra pila tuya a otro territorio.',
                 lista([
                     'Coge la última carta de otra pila tuya: no vale la pila del Mensajero.',
                     f'Llévala a otro territorio en el que puedas jugar ({r("jugar")}). Vale el del Mensajero.',
                     'Allí es la última carta de tu pila, boca arriba o boca abajo, como estaba.',
                     f'Si así llegas a 5 cartas en un territorio, se proclama un desafío en él ({r("desafio")}).',
                     'Si no tienes otra pila, o la carta no puede ir a ningún territorio, no pasa nada.',
                 ]))
    fig = traslado([
        {'quien': 'Pila de Ana', 'terr': 't-la-juderia', 'claves': ['damascene-forge', 'toledo-emissary'], 'marcas': {1: 1}},
        {'quien': 'Pila de Ana', 'terr': 't-vega-del-tajo', 'claves': ['cartographer'], 'hueco': True},
        {'quien': 'Pila de Ana', 'terr': 't-alhambra', 'claves': ['silk-guild', 'mirador-lookout', 'reverso', 'capitulations', 'warden-of-the-alhambra'], 'marcas': {4: 2}},
    ], 1, 2, w=18)
    return f"""
{bloque}
{fig}
<p class="pie" style="text-align:left">{num(1, 3.5, llamada=True)} Ana juega el {n('toledo-emissary')} en La Judería. {num(2, 3.5, llamada=True)} Coge la última carta de su pila de la Vega del Tajo, el {n('warden-of-the-alhambra')}, y la lleva a La Alhambra: ya tiene 5 cartas allí y se proclama un desafío.</p>"""


@pag('candado', 'Las habilidades')
def candado(r, indice):
    bloque = hab('lock', 'Candado', ('alcazar-sentinel', 'alhambra-gatekeeper'),
                 'Puede bloquear durante una ronda el territorio donde lo juegas.', '')

    def caso(tu: int, bruno: int, carla: int, que: str) -> str:
        return f'<tr><td class="n">{tu}</td><td class="n">{bruno}</td><td class="n">{carla}</td><td style="padding-left:2.4mm">{que}</td></tr>'
    casos = ('<table style="margin-top:.2mm"><tr><th class="n" style="width:8mm">Tú</th><th class="n" style="width:11mm">Bruno</th>'
             '<th class="n" style="width:10mm">Carla</th><th style="padding-left:2.4mm">Tu Candado, boca arriba…</th></tr>'
             + caso(1, 1, 0, '<b>Bloquea.</b> Carla no tiene cartas: no cuenta.')
             + caso(0, 2, 0, '<b>Bloquea.</b>')
             + caso(2, 3, 1, '<b>No bloquea:</b> Carla tiene menos que tú.')
             + caso(0, 0, 0, '<b>No bloquea:</b> ningún rival tiene cartas.')
             + caso(2, 1, 0, '<b>No puedes jugarlo:</b> vas por delante.')
             + '</table>')
    return f"""
{bloque}
<p>En toda esta página, <b>tus cartas</b> son las que tenías en ese territorio antes de poner el Candado.</p>
{h2('Dónde puedes jugarlo')}
<p>Boca arriba, no puedes jugarlo en un territorio donde <b>vas por delante</b>: donde tienes más cartas que cada uno de los demás jugadores. También vas por delante si solo tú tienes cartas allí.</p>
<p>Boca abajo puedes jugarlo donde quieras, como cualquier carta.</p>
{h2('Cuándo bloquea')}
<p>Compárate solo con los rivales que tienen cartas en ese territorio:</p>
{lista([
    'Si cada uno de ellos tiene tantas cartas como tú o más, el territorio queda <b>bloqueado</b>.',
    'Si alguno tiene menos que tú, o si ningún rival tiene cartas allí, el Candado no bloquea: es una carta más de tu pila.',
])}
<p style="margin:1.5mm 0 0">Ejemplos, según las cartas de cada uno en el territorio:</p>
{casos}"""


@pag('bloqueado', 'Las habilidades')
def bloqueado(r, indice):
    fig = (f'<div style="flex:none;text-align:center;width:29mm"><div style="display:flex;justify-content:center">'
           f'{pila(["damascene-forge", "cartographer", "alcazar-sentinel"], 19.5, girada=True)}</div>'
           f'<div class="pie" style="margin-top:1.6mm">Ana tenía 2 cartas en La Judería y Bruno, 3. Su Candado bloquea: lo deja girado.</div></div>')
    return f"""
{h1('Territorio bloqueado')}
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
<p>Si tu Candado bloquea el territorio, déjalo <b>girado 90°</b> en tu pila. Así se ve qué territorio está bloqueado y quién lo bloqueó.</p>
<p>El bloqueo dura <b>una ronda</b>: termina justo antes de tu siguiente turno. En ese momento, endereza el Candado, que sigue en tu pila.</p>
</div>{fig}</div>
{h2('Mientras dura el bloqueo')}
{lista([
    'Nadie puede jugar cartas en ese territorio.',
    'Ninguna habilidad puede descartar, mover ni voltear sus cartas, ni llevar cartas a él.',
    f'Si el territorio está en desafío, el desafío sigue adelante y se resuelve cuando toca ({r("resolver")}). Si se resuelve antes de que acabe la ronda, el bloqueo termina ahí: el territorio nuevo no está bloqueado.',
])}
{h2('Si el Candado es tu quinta carta')}
<p>Se proclama el desafío ({r('desafio')}), y el Candado bloquea o no según la regla de siempre. Si bloquea, nadie puede jugar en ese territorio durante la ronda; el desafío se resuelve al empezar tu siguiente turno, justo cuando termina el bloqueo.</p>"""


@pag('ladron', 'Las habilidades')
def ladron(r, indice):
    lad = hab('thief', 'Ladrón', ('toledo-cutpurse', 'albayzin-shadow'),
              'Descarta la última carta de una pila.',
              lista([
                  'Elige la pila de cualquier jugador, en cualquier territorio. También vale una pila tuya.',
                  'Puedes elegir el propio Ladrón, que es la última carta de tu pila. Si no hay otra carta que descartar, tienes que elegirlo.',
                  'Si la carta está boca abajo, se descarta igual: va boca arriba a los descartes.',
              ]))
    def cara(clave: str, pie: str) -> str:
        return f'<div style="width:31mm;flex:none"><div style="display:flex;justify-content:center">{tira(clave, 25)}</div><div class="pie" style="margin-top:1mm">{pie}</div></div>'
    cambio = (f'<div style="display:flex;gap:1mm;align-items:flex-start;justify-content:center;margin-top:2.4mm">{cara("courts-of-the-tagus", "Boca arriba: 3 puntos")}'
              f'<div style="font-family:Fell;font-size:13pt;color:{ROJO};width:5mm;text-align:center;line-height:9mm">⇄</div>{cara("reverso", "Boca abajo: 1 punto gris")}</div>')
    vol = hab('flip', 'Volteador', ('toledo-trickster', 'albayzin-trickster'),
              'Voltea la última carta de cualquier pila, menos la del propio Volteador.',
              lista([
                  'Elige la pila de cualquier jugador, en cualquier territorio: la de un rival, aunque esté en el territorio del Volteador, u otra pila tuya. No vale la pila donde acabas de poner el Volteador.',
                  f'<b>Voltear</b> una carta es darle la vuelta. Si estaba boca arriba, queda boca abajo ({r("boca-abajo")}). Si estaba boca abajo, queda boca arriba y vale los puntos que muestra; su habilidad no se aplica.',
              ]))
    return f"""
{lad}
<div class="sep"></div>
{vol}
{cambio}"""


@pag('alguacil', 'Las habilidades')
def alguacil(r, indice):
    bloque = hab('exile', 'Alguacil', ('toledo-bailiff', 'alhambra-bailiff'),
                 'Obliga a un rival a mover la última carta de una pila suya.',
                 lista([
                     'Elige la última carta de la pila de un rival, en cualquier territorio.',
                     f'Ese rival tiene que llevarla a otro territorio, el que quiera, en el que pueda jugar ({r("jugar")}).',
                     'Allí pasa a ser la última carta de su pila. Sigue boca arriba o boca abajo, como estaba.',
                     'Si no puede llevarla a ningún territorio, la carta se descarta.',
                     f'Si con esa carta el rival llega a 5 cartas en un territorio, se proclama un desafío en él ({r("desafio")}).',
                 ]))
    fig = traslado([
        {'quien': 'Pila de Ana', 'terr': 't-albaycin', 'claves': ['silk-guild', 'alhambra-bailiff'], 'marcas': {1: 1}},
        {'quien': 'Pila de Bruno', 'terr': 't-catedral-granada', 'claves': ['capitulations', 'tagus-lookout'], 'hueco': True},
        {'quien': 'Pila de Bruno', 'terr': 't-puente-san-martin', 'claves': ['damascene-forge', 'toledo-cutpurse', 'toledo-steelmaster'], 'marcas': {2: 2}},
    ], 1, 2)
    return f"""
{bloque}
{fig}
<p class="pie" style="text-align:left">{num(1, 3.5, llamada=True)} Ana juega el {n('alhambra-bailiff')} en El Albaicín y elige la última carta de Bruno en la Mezquita Mayor: el {n('toledo-steelmaster')}. {num(2, 3.5, llamada=True)} Bruno tiene que moverlo y decide llevarlo al Puente de San Martín.</p>"""


# ───────────────────────────── el desafío ─────────────────────────────
@pag('desafio', 'El desafío', 'El desafío')
def desafio(r, indice):
    fig = (f'<div style="flex:none;width:25mm;text-align:center"><div style="display:flex;justify-content:center">{territorio("t-albaycin", 14, girado=True)}</div>'
           f'<div style="display:flex;justify-content:center;margin-top:2mm">'
           f'{pila(["silk-guild", "sacromonte-guide", "reverso", "cartographer", "albayzin-shadow"], 19, compacta=True)}</div>'
           f'<div class="pie" style="margin-top:1.4mm">Ana tiene 5 cartas en El Albaicín: desafío.</div></div>')
    return f"""
{h1('El desafío')}
<p>Un desafío decide quién conquista un territorio. Primero se proclama; después pasa una ronda para responder, y entonces se resuelve.</p>
{h2('Proclamar')}
<div style="display:flex;gap:4mm;align-items:flex-start"><div>
<p>En el paso 5 de tu turno, si tienes <b>5 cartas</b> en un territorio, se proclama un desafío en él. No puedes evitarlo.</p>
<p>Se comprueba después de aplicar la habilidad. Si tu quinta carta es un Ladrón y con él descartas el propio Ladrón, te quedas con 4: no hay desafío.</p>
<p>Gira el territorio 90° para marcarlo.</p>
<p><b>Quien proclama</b> el desafío es el jugador que tiene las 5 cartas. Solo cuenta para desempatar ({r('quien-gana')}).</p>
{lista([
    f'Si tu Alguacil deja a un rival con 5 cartas en un territorio, quien proclama es ese rival ({r("alguacil")}). Si tú también tienes 5 allí, proclamas tú.',
    'Si alguien llega a 5 cartas en un territorio que ya está en desafío, no se proclama otro.',
    'Puede haber varios desafíos a la vez.',
])}
</div>{fig}</div>
{h2('Responder')}
<p>Antes de que el desafío se resuelva pasa una ronda: juegan un turno normal todos los jugadores menos aquel en cuyo turno se proclamó. Cada uno puede jugar su carta en el territorio en desafío, para disputarlo, o en cualquier otro.</p>"""


@pag('resolver', 'El desafío')
def resolver(r, indice):
    def paso(quien: str, que: str, tono: str) -> str:
        return (f'<div style="flex:1;background:{tono};padding:1.4mm 1mm 1.6mm;text-align:center;box-shadow:.4mm .6mm 0 rgba(40,20,5,.3)">'
                f'<div style="font-family:Fell;font-size:9.4pt;line-height:4mm">{quien}</div><div style="font-size:8pt;line-height:3.2mm">{que}</div></div>')
    flecha = f'<div style="flex:none;align-self:center;font-family:Fell;font-size:10pt;color:{ROJO}">›</div>'
    linea = (f'<div style="display:flex;gap:.8mm;margin:2.6mm 0 3mm">{paso("Ana", "juega su 5.ª carta: desafío", NARANJA)}{flecha}'
             f'{paso("Bruno", "juega su turno", GRIS)}{flecha}{paso("Carla", "juega su turno", GRIS)}{flecha}{paso("Ana", "lo primero, se resuelve", NARANJA)}</div>')
    linea2 = (f'<div style="display:flex;gap:.8mm;margin:2.6mm 0 3mm">{paso("Ana", "su Alguacil deja a Bruno con 5 cartas", NARANJA)}{flecha}'
              f'{paso("Bruno", "juega su turno", GRIS)}{flecha}{paso("Carla", "juega su turno", GRIS)}{flecha}{paso("Ana", "lo primero, se resuelve", NARANJA)}</div>')
    return f"""
{h1('Resolver el desafío')}
<p>El desafío se resuelve <b>una ronda después</b>: al empezar el siguiente turno del jugador en cuyo turno se proclamó (paso 1 del turno).</p>
{linea}
<p>Casi siempre, ese jugador es quien lo proclamó. La excepción es el Alguacil ({r('alguacil')}): si el Alguacil de Ana deja a Bruno con 5 cartas en un territorio, quien proclama es Bruno, pero el desafío se resuelve al empezar el siguiente turno de Ana.</p>
{linea2}""" + f"""
{lista([
    'Se resuelve con las cartas que haya en el territorio en ese momento, aunque quien lo proclamó ya no tenga 5.',
    'Si en ese momento nadie tiene cartas en el territorio, el desafío se anula: endereza el territorio, que sigue en la mesa.',
    'Si en tu turno toca resolver más de un desafío, empieza por el territorio más cercano al mazo de territorios.',
])}
<p>Para resolverlo, mirad quién gana el territorio ({r('quien-gana')}) y haced después lo que toca con el territorio, los puntos y las cartas ({r('tras')}).</p>"""


@pag('quien-gana', 'El desafío')
def quien_gana(r, indice):
    return f"""
{h1('Quién gana el territorio')}
<p>Cuando un desafío se resuelve, cada jugador que tenga al menos una carta en ese territorio calcula la <b>fuerza</b> de su pila.</p>
{formula('Fuerza = puntos de la pila + un bono')}
<p><b>Puntos.</b> Cuenta los sellos {N}{A}{G} de tus cartas boca arriba y suma 1 punto gris {G} por cada carta boca abajo.</p>
<p><b>Bono.</b> Solo uno: el mayor de los dos que cumplas. No es opcional.</p>
<div class="bono">{sello_texto('+5', 8.6, cuerpo=4.6, seed=41)}<p><span class="nombre">Equilibrio</span>Tu pila tiene los mismos puntos naranjas {N} que azules {A}.</p></div>
<div class="bono">{sello_texto('+3', 8.6, cuerpo=4.6, seed=42)}<p><span class="nombre">Todo local</span>Tu pila no tiene ningún punto del color de la otra ciudad: ningún {A} en un territorio de Toledo, ningún {N} en uno de Granada.</p></div>
<p class="nota">Para los bonos, tú decides si cada punto gris {G} cuenta como naranja o como azul; puedes repartirlos. No puedes dejar ninguno sin contar.</p>
{h2('Gana quien tenga más fuerza')}
<p>Si hay empate, gana de entre los empatados:</p>
{pasos([
    'Quien tenga más puntos en su pila, sin contar el bono.',
    'Si siguen empatados, quien tenga más puntos del color del territorio. Aquí todos los grises cuentan como de ese color.',
    'Si siguen empatados, quien proclamó el desafío. Si no está entre ellos, el primero de ellos en el orden de turno, contando desde quien lo proclamó.',
])}"""


@pag('ejemplo', 'El desafío')
def ejemplo(r, indice):
    def jugador(nombre: str, nota: str, claves: list, filas: list, total: int, extra: str = '') -> str:
        cuenta = ''.join(f'<div><span>{a}</span><span>{b}</span></div>' for a, b in filas)
        return (f'<div class="jugador" style="width:23mm"><div class="quien">{nombre}<small>{nota}</small></div>{pila(claves, 23)}'
                f'<div class="cuenta">{cuenta}<div class="total"><span>Fuerza</span><span>{total}</span></div></div>{extra}</div>')

    ana = jugador('Ana', 'proclamó el desafío', ['warden-of-the-alhambra', 'silk-guild', 'mirador-lookout', 'alhambra-gatekeeper', 'reverso'],
                  [(f'7 {A} + 1 {G}', '8'), ('Todo local', '+3')], 11)
    bruno = jugador('Bruno', '4 cartas', ['capitulations', 'cartographer', 'toledo-emissary', 'road-alliance'],
                    [(f'3{N}+ 3{A}+ 2{G}', '8'), ('Equilibrio', '+5')], 13)
    lugar = (f'<div style="margin-top:4.5mm">{territorio("t-alhambra", 12.6, girado=True)}'
             f'<div class="pie" style="margin-top:1.2mm">La Alhambra, en desafío</div></div>')
    carla = jugador('Carla', '2 cartas', ['toledo-steelmaster', 'toledo-trickster'],
                    [(f'4 {N}', '4'), ('Sin bono', '+0')], 4, lugar)
    return f"""
{h1('Ejemplo')}
<p>Se resuelve el desafío de <b>La Alhambra</b>, un territorio de Granada: su color es el azul {A}.</p>
<div class="pilas">{ana}{bruno}{carla}</div>
<div class="recuadro granada abajo"><b class="rot">Gana Bruno</b> con 4 cartas: reparte los 2 grises de sus Mercaderes, uno a cada color, y queda con 4 {N} y 4 {A}. Ana no tiene ningún {N}: todo local. Carla no cumple ningún bono.</div>"""


@pag('tras', 'El desafío')
def tras(r, indice):
    return f"""
{h1('Después del desafío')}
<p>Cuando ya se sabe quién gana el territorio, haced esto en orden:</p>
{pasos([
    'Quien ha ganado se queda la carta de territorio: lo ha <b>conquistado</b>. No anota puntos.',
    'Cada uno de los demás jugadores con cartas en ese territorio anota la fuerza de su pila, con su bono, como <b>puntos de canje</b>.',
    'Todas las cartas jugadas en ese territorio van a los descartes.',
    'Poned en su sitio, boca arriba, el territorio de arriba del mazo de territorios.',
])}
{caja('En el ejemplo anterior:', 'Bruno se queda La Alhambra y no anota nada. Ana anota 11 puntos de canje y Carla, 4. Las 11 cartas van a los descartes y sale un territorio nuevo.', 'granada')}
{h2('Puntos de canje')}
<p>Los puntos de canje se apuntan en el papel y se acumulan durante toda la partida. Solo sirven para canjearlos por territorios ({r('canje')}).</p>
<p>No los confundáis con los puntos de las cartas, que solo cuentan mientras la carta está en la mesa.</p>
<div style="margin-top:3mm">{banda('capitulations', (0, .36, 1, .64), 24)}</div>"""


@pag('canje', 'El canje', 'El canje')
def canje(r, indice):
    nota = ('<div class="nota-papel" style="width:38mm;flex:none"><table>'
            '<tr><td>Ana</td><td class="n"><s>11</s>&nbsp; <s>24</s>&nbsp; 4</td></tr>'
            '<tr><td>Bruno</td><td class="n">0</td></tr>'
            '<tr><td>Carla</td><td class="n">4</td></tr></table></div>')
    fig = (f'<div style="display:flex;gap:5mm;align-items:center;justify-content:center;margin:3mm 0 2.4mm">{nota}'
           f'<div style="font-family:Fell;font-size:13pt;color:{ROJO}">→</div>'
           f'<div style="flex:none">{territorio("t-cahorros-monachil", 15)}</div></div>')
    return f"""
{h1('El canje')}
<p>Al empezar tu turno (paso 2), si tienes <b>20 puntos de canje</b> o más, puedes canjearlos:</p>
{pasos([
    'Resta 20 de tus puntos de canje.',
    'Coge el territorio de arriba del mazo de territorios y déjalo delante de ti, con tus otros territorios.',
])}
{lista([
    'Canjear es voluntario.',
    'Si te quedan 20 puntos o más, puedes volver a canjear en el mismo turno.',
    'Solo se canjea en ese momento: al empezar tu turno, antes de jugar tu carta.',
    f'Si al canjear reúnes 3 territorios, la partida termina ahí ({r("final")}).',
])}
{fig}
<p class="pie" style="text-align:left">Ana tenía 11 puntos de canje. Pierde un desafío con una pila de fuerza 13 y los anota: ya tiene 24. Al empezar su siguiente turno canjea: resta 20, se queda con 4 y coge el territorio de arriba del mazo de territorios, los Cahorros de Monachil.</p>"""


# ───────────────────────────── el final ─────────────────────────────
@pag('final', 'El final', 'El final de la partida')
def final(r, indice):
    return f"""
{h1('El final de la partida')}
<p>En cuanto un jugador reúne 3 territorios, entre conquistados y canjeados, la partida se detiene. Si los reunió ganando un desafío, ese desafío se termina de resolver como siempre ({r('tras')}). Después se hace el <b>recuento final</b>:</p>
{pasos([
    f'<b>Territorios en desafío.</b> Se resuelven todos ahora, como cualquier desafío ({r("quien-gana")}): quien gana se queda el territorio y los demás anotan la fuerza de su pila ({r("tras")}).',
    '<b>Resto de territorios de la mesa.</b> Nadie los conquista. Cada jugador anota los puntos de las cartas que tiene en ellos, <b>sin bono</b>.',
    '<b>Canje.</b> Cada jugador coge un territorio del mazo de territorios por cada 20 puntos de canje que tenga, y los resta. Aquí el canje no es voluntario.',
])}
<p>Las cartas de la mano no cuentan.</p>
{h2('Quién gana')}
<p>Gana quien tenga más territorios. Si hay empate, gana de entre los empatados:</p>
{pasos([
    'Quien conserve más puntos de canje.',
    'Si siguen empatados, quien reunió primero los 3 territorios. Si no está entre ellos, comparten la victoria.',
])}"""


@pag('recuento-1', 'El final')
def recuento_1(r, indice):
    def fila(nombre: str, terrs: list, puntos: int) -> str:
        cartas = ''.join(f'<div style="margin-left:{-3.2 if i else 0}mm;position:relative;z-index:{i}">{territorio(k, 9.6)}</div>' for i, k in enumerate(terrs))
        return (f'<tr><td style="vertical-align:middle;font-family:Fell;font-size:10pt;color:{ROJO};width:15mm">{nombre}</td>'
                f'<td style="vertical-align:middle"><div style="display:flex;padding:.8mm 0">{cartas}</div></td>'
                f'<td class="n" style="vertical-align:middle">{len(terrs)} {"territorio" if len(terrs) == 1 else "territorios"}<br>{puntos} puntos de canje</td></tr>')
    marcador = (f'<table style="margin:2mm 0 2.6mm">{fila("Ana", ["t-la-juderia", "t-albaycin"], 16)}'
                f'{fila("Bruno", ["t-alhambra", "t-toledo-cathedral", "t-puente-san-martin"], 3)}{fila("Carla", ["t-toledo-alcazar"], 9)}</table>')
    return f"""
{h1('Ejemplo de recuento')}
<p>Ana, Bruno y Carla llevan un rato jugando. Al empezar su turno, Bruno gana el desafío del Puente de San Martín: es su <b>tercer territorio</b> y la partida se detiene.</p>
<p>Anotados los puntos de ese desafío, así están los tres:</p>
{marcador}
<p>En la mesa quedan cartas en dos territorios:</p>
{lista([
    'La <b>Mezquita Mayor</b>, que está en desafío: lo proclamó Ana en su último turno.',
    'La <b>Vega del Tajo</b>, que no está en desafío.',
])}
<p>En las dos páginas siguientes se hace el recuento final, paso a paso.</p>"""


@pag('recuento-2', 'El final')
def recuento_2(r, indice):
    uno = escena('t-catedral-granada', True, 'Mezquita Mayor', [
        ('Ana', ['silk-guild', 'mirador-lookout', 'alhambra-gatekeeper', 'sacromonte-guide', 'albayzin-shadow'], f'6 {A} + 3 = <b>9</b>'),
        ('Carla', ['cartographer', 'reverso'], '3 + 0 = <b>3</b>'),
    ])
    dos = escena('t-vega-del-tajo', False, 'Vega del Tajo', [
        ('Ana', ['toledo-steelmaster', 'reverso'], '<b>4</b>'),
        ('Bruno', ['damascene-forge', 'toledo-cutpurse'], '<b>3</b>'),
        ('Carla', ['road-alliance'], '<b>2</b>'),
    ])
    return f"""
{paso_titulo(1, 'Territorios en desafío')}
<p>La Mezquita Mayor es de Granada. Ana no tiene ningún punto naranja: todo local, +3. Carla tiene 1 {N}, 1 {A} y 1 {G}: no cumple ningún bono.</p>
{uno}
<p><b>Ana gana la Mezquita Mayor:</b> ya tiene 3 territorios. Carla anota 3 puntos de canje.</p>
<div class="sep" style="margin:2mm 0 2.4mm"></div>
{paso_titulo(2, 'Resto de territorios')}
<p>En la Vega del Tajo nadie conquista. Cada uno anota los puntos de sus cartas, sin bono.</p>
{dos}"""


@pag('recuento-3', 'El final')
def recuento_3(r, indice):
    tabla = ('<table style="margin-top:1.2mm"><tr><th>Territorios</th><th class="n">Ana</th><th class="n">Bruno</th><th class="n">Carla</th></tr>'
             '<tr><td>Al detenerse la partida</td><td class="n">2</td><td class="n">3</td><td class="n">1</td></tr>'
             '<tr><td>1. Mezquita Mayor</td><td class="n">+1</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr><td>3. Canje</td><td class="n">+1</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr class="suma"><td>Total</td><td class="n">4</td><td class="n">3</td><td class="n">1</td></tr></table>'
             '<table style="margin-top:3.4mm"><tr><th>Puntos de canje</th><th class="n">Ana</th><th class="n">Bruno</th><th class="n">Carla</th></tr>'
             '<tr><td>Al detenerse la partida</td><td class="n">16</td><td class="n">3</td><td class="n">9</td></tr>'
             '<tr><td>1. Mezquita Mayor</td><td class="n">—</td><td class="n">—</td><td class="n">+3</td></tr>'
             '<tr><td>2. Vega del Tajo</td><td class="n">+4</td><td class="n">+3</td><td class="n">+2</td></tr>'
             '<tr><td>3. Canje</td><td class="n">−20</td><td class="n">—</td><td class="n">—</td></tr>'
             '<tr class="suma"><td>Total</td><td class="n">0</td><td class="n">6</td><td class="n">14</td></tr></table>')
    return f"""
{paso_titulo(3, 'Canje')}
<p>Con los 4 puntos de la Vega del Tajo, Ana llega a 20 puntos de canje: los resta y coge un territorio del mazo de territorios. Bruno tiene 6 puntos y Carla, 14: no les alcanza.</p>
{h2('El resultado')}
{tabla}
<div class="recuadro toledo" style="margin-top:3.6mm"><b class="rot">Gana Ana</b> con 4 territorios. Bruno fue quien detuvo la partida al reunir 3, pero el recuento final le ha dado a Ana dos más.</div>"""


# ───────────────────────────── referencia ─────────────────────────────
@pag('cartas', 'Las cartas', 'Las cartas, una a una')
def cartas(r, indice):
    def fila(ab: str, nombre: str, c1: str, c2: str, donde: str) -> str:
        return (f'<div style="display:flex;gap:2mm;align-items:center;margin-bottom:2.1mm">{icono(ab, 8)}'
                f'<div style="width:21.5mm;flex:none"><div style="font-family:Fell;font-size:10pt;color:{ROJO};line-height:4mm">{nombre}</div>'
                f'<div style="font-size:8.2pt;line-height:3.4mm">{COPIAS[c1] if COPIAS[c1] == COPIAS[c2] else 1 / 0} de cada una<br>{donde}</div></div>'
                f'{tira(c1, 26.3)}{tira(c2, 26.3)}</div>')
    filas = (fila('scout', 'Ojeador', 'tagus-lookout', 'mirador-lookout', r('habilidades'))
             + fila('messenger', 'Mensajero', 'toledo-emissary', 'sacromonte-guide', r('mensajero'))
             + fila('lock', 'Candado', 'alcazar-sentinel', 'alhambra-gatekeeper', r('candado'))
             + fila('thief', 'Ladrón', 'toledo-cutpurse', 'albayzin-shadow', r('ladron'))
             + fila('flip', 'Volteador', 'toledo-trickster', 'albayzin-trickster', r('ladron'))
             + fila('exile', 'Alguacil', 'toledo-bailiff', 'alhambra-bailiff', r('alguacil')))
    con = sum(v for k, v in BARAJA.items() if PUNTOS[k].get('ability'))
    return f"""
{h1('Las cartas, una a una')}
{h2(f'Con habilidad: {con} cartas')}
<p>Todas valen 1 punto: naranja {N} la de Toledo y azul {A} la de Granada. De cada habilidad hay dos cartas distintas; se indica cuántas copias hay de cada una.</p>
<div style="margin-top:2.6mm">{filas}</div>"""


@pag('cartas-2', 'Las cartas')
def cartas_2(r, indice):
    claves = [k for k in BARAJA if not PUNTOS[k].get('ability')]
    filas = ''.join(
        f'<div style="display:flex;gap:2.6mm;align-items:center;margin-bottom:1.75mm">{tira(k, 26.3)}'
        f'<div style="flex:1"><b>{n(k)}</b><br>{puntos_de(k)}</div>'
        f'<div style="font-weight:700;color:{ROJO};white-space:nowrap">{BARAJA[k]} {"carta" if BARAJA[k] == 1 else "cartas"}</div></div>'
        for k in claves)
    sin = sum(BARAJA[k] for k in claves)
    return f"""
{h2(f'Sin habilidad: {sin} cartas')}
<div style="margin-top:2.4mm">{filas}</div>
<p style="margin-top:2.6mm">En total, la baraja tiene <b>{TOTAL} cartas</b>: {TOTAL - sin} con habilidad y {sin} sin ella.</p>"""


TERMINOS = [
    ('Bloqueado', 'Territorio en el que, por un Candado y durante una ronda, nadie puede jugar cartas y ninguna habilidad afecta a las que hay.', 'bloqueado'),
    ('Boca abajo', 'Carta que no enseña su cara. Vale 1 punto gris y no tiene habilidad.', 'boca-abajo'),
    ('Bono', 'Puntos extra que una pila suma a su fuerza: +5 por equilibrio o +3 por todo local.', 'quien-gana'),
    ('Canjear', 'Cambiar 20 puntos de canje por un territorio del mazo de territorios.', 'canje'),
    ('Carta', f'Carta de influencia: una de las {TOTAL} que se juegan desde la mano.', 'componentes'),
    ('Color del territorio', 'Naranja en los territorios de Toledo y azul en los de Granada.', 'territorio'),
    ('Conquistar', 'Quedarse un territorio de la mesa por ganar su desafío.', 'tras'),
    ('Desafío', 'Disputa por un territorio. Se proclama cuando un jugador tiene 5 cartas en él y se resuelve una ronda después.', 'desafio'),
    ('Descartes', 'Montón boca arriba de las cartas descartadas. Se barajan cuando se acaba el mazo.', 'turno'),
    ('Fuerza', 'Puntos de una pila más su bono. Decide quién gana un desafío.', 'quien-gana'),
    ('Habilidad', 'Efecto de las cartas de 1 punto. Se aplica al jugarlas boca arriba desde la mano.', 'habilidades'),
    ('Mano', 'Cartas que un jugador tiene sin jugar. Solo las ve él.', 'preparacion'),
    ('Mazo', 'Montón boca abajo del que se roban las cartas.', 'preparacion'),
    ('Mazo de territorios', 'Montón boca abajo de los territorios que aún no han salido.', 'preparacion'),
    ('Pila', 'Cartas de un jugador en un territorio.', 'jugar'),
    ('Proclamar', 'Empezar un desafío. Lo proclama el jugador que tiene 5 cartas en el territorio.', 'desafio'),
    ('Puntos', 'Sellos de las cartas: naranjas, azules o grises. Cuentan mientras la carta está en la mesa.', 'carta'),
    ('Puntos de canje', 'Puntos que se apuntan en el papel al perder un desafío y en el recuento final.', 'tras'),
    ('Recuento final', 'Cuenta que se hace cuando alguien reúne 3 territorios, para saber quién gana.', 'final'),
    ('Rival', 'Cualquier jugador que no seas tú.', None),
    ('Robar', 'Coger la carta de arriba del mazo y ponerla en tu mano.', 'turno'),
    ('Ronda', 'Un turno de cada jugador. Una ronda que empieza en tu turno termina justo antes de tu siguiente turno.', 'resolver'),
    ('Territorio', 'Carta de territorio. Está en la mesa, en el mazo de territorios o delante del jugador que la ha conseguido.', 'territorio'),
    ('Última carta', 'La carta de una pila que llegó más tarde: la única que se ve entera.', 'jugar'),
    ('Voltear', 'Dar la vuelta a una carta de la mesa: de boca arriba a boca abajo, o al revés.', 'ladron'),
]


def glosario_html(r, terminos: list) -> str:
    return '<dl>' + ''.join(f'<dd><b style="font-family:Fell;font-weight:400;color:{ROJO};letter-spacing:.03em">{t}.</b> {d}'
                            f'{" (" + r(ref) + ")" if ref else ""}</dd>' for t, d, ref in terminos) + '</dl>'


CORTE_GLOSARIO = 13


@pag('glosario', 'Glosario', 'Glosario')
def glosario(r, indice):
    return f"{h1('Glosario')}{glosario_html(r, TERMINOS[:CORTE_GLOSARIO])}"


@pag('glosario-2', 'Glosario')
def glosario_2(r, indice):
    return f"""
{glosario_html(r, TERMINOS[CORTE_GLOSARIO:])}
<div class="abajo creditos"><div class="sep" style="margin:0 0 2mm"></div>
<p><b>TOGRA · Toledo y Granada.</b> Un juego de {AUTOR}.</p>
<p>Ilustraciones generadas con Gemini a partir de las indicaciones del autor. Tipografías IM Fell y EB Garamond, con licencia SIL Open Font License.</p>
<p>Reglamento de la versión de producción, {EDICION}. © 2026 {AUTOR}. Reglamento, cartas e ilustraciones con licencia {LICENCIA}.</p></div>"""


@pag('resumen', 'Resumen', 'Resumen')
def resumen(r, indice):
    def linea(ab: str, nombre: str, texto: str) -> str:
        return (f'<div style="display:flex;gap:1.8mm;align-items:flex-start;margin-bottom:.9mm">{icono(ab, 5.2)}'
                f'<div><b>{nombre}.</b> {texto}</div></div>')
    return f"""
{h1('Resumen')}
<div class="compacto">
{h2('Tu turno')}
{pasos([
    'Resuelve los desafíos de tu turno anterior.',
    'Canjea si quieres: 20 puntos de canje, 1 territorio.',
    'Juega 1 carta, boca arriba o boca abajo.',
    'Aplica su habilidad si la jugaste boca arriba.',
    '¿Alguien llega a 5 cartas en un territorio? Desafío.',
    'Roba 1 carta.',
])}</div>
{h2('Habilidades')}
{linea('scout', 'Ojeador', 'Mira 2 del mazo, quédate 1 y no robes.')}
{linea('messenger', 'Mensajero', 'Mueve la última carta de otra pila tuya.')}
{linea('lock', 'Candado', f'Puede bloquear el territorio una ronda ({r("candado")}).')}
{linea('thief', 'Ladrón', 'Descarta la última carta de una pila.')}
{linea('flip', 'Volteador', 'Voltea la última carta de otra pila.')}
{linea('exile', 'Alguacil', 'Elige la última carta de un rival: tiene que moverla.')}
{h2('Fuerza de una pila')}
<p>Puntos + un bono: <b>+5</b> si tienes tantos {N} como {A}; <b>+3</b> si no tienes ninguno del otro color. Boca abajo: 1 {G}.</p>
{h2('Final')}
<p>Alguien reúne 3 territorios: se resuelven los desafíos, las demás cartas dan sus puntos sin bono y se canjea. Gana quien tenga más territorios.</p>"""
