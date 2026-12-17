/**
 * Ficha de un juego concreto: todas sus reglas y la lista de cartas con sus copias.
 *
 *   node scripts/ficha.ts "territorios-max-3+respuesta-doble+…"
 *
 * Sirve para escribir un reglamento cerrado a partir de una configuración.
 */
import { ABILITY_LABEL, CARD_TYPES } from '../src/cards/catalog.ts';
import { parseConfig } from '../src/sim/cli.ts';

const spec = process.argv[2] ?? 'oficial';
const cfg = parseConfig(spec, false);

const rows = CARD_TYPES.map((t) => ({ t, copies: cfg.deck.copies[t.key] ?? t.copies })).filter((r) => r.copies > 0);
const total = rows.reduce((a, r) => a + r.copies, 0);
const points = (t: (typeof CARD_TYPES)[number]): string =>
  [t.orange ? `${t.orange} naranja` : '', t.blue ? `${t.blue} azul` : '', t.flex ? `${t.flex} flexible` : ''].filter(Boolean).join(' + ');

console.log(`## ${spec}\n`);
console.log('| Carta | Puntos | Habilidad | Copias | Original |');
console.log('|---|---|---|---|---|');
for (const { t, copies } of rows) {
  console.log(`| ${t.name} | ${points(t)} | ${t.ability ? ABILITY_LABEL[t.ability] : '—'} | ${copies} | ${t.copies === copies ? '=' : t.copies} |`);
}
for (const t of CARD_TYPES) {
  const copies = cfg.deck.copies[t.key] ?? t.copies;
  if (copies === 0 && t.copies > 0) console.log(`| ~~${t.name}~~ | ${points(t)} | ${t.ability ? ABILITY_LABEL[t.ability] : '—'} | 0 | ${t.copies} |`);
}
console.log(`\nTotal: ${total} cartas de influencia.\n`);

const byAbility = new Map<string, number>();
for (const { t, copies } of rows) byAbility.set(t.ability ? ABILITY_LABEL[t.ability] : 'Sin habilidad', (byAbility.get(t.ability ? ABILITY_LABEL[t.ability] : 'Sin habilidad') ?? 0) + copies);
console.log('Por tipo: ' + [...byAbility].map(([k, v]) => `${k} ${v}`).join(' · ') + '\n');

console.log('Reglas:');
console.log(JSON.stringify(
  {
    mano: cfg.handSize,
    compensacionInicio: cfg.startCompensation,
    cartasParaDesafio: cfg.cardsPerTerritory,
    territoriosEnMesa: cfg.territoriesOnTable,
    territoriosParaGanar: cfg.territoriesToWin,
    victoria: cfg.victory,
    puntos: cfg.points,
    desafio: cfg.challenge,
    bonos: cfg.scoring.bonus,
    candado: cfg.abilities.lock,
    mensajero: cfg.abilities.messenger,
    ladron: cfg.abilities.thief,
    ojeador: cfg.abilities.scout,
    volteador: cfg.abilities.flip,
    alguacil: cfg.abilities.exile,
    cartaTapada: cfg.hidden,
  },
  null,
  1,
));
