/**
 * Nombres en inglés de las cartas, los territorios y las habilidades: los de la edición en inglés de la baraja
 * (campo «en» de imprenta/diseno.json). Los valores y las cantidades son los de catalog.ts.
 */
import type { Ability } from './catalog.ts';

export const CARD_NAME_EN: Readonly<Record<string, string>> = {
  'tagus-lookout': 'Tagus Lookout',
  'mirador-lookout': 'Vela Tower Lookout',
  'toledo-emissary': 'Emissary of Toledo',
  'sacromonte-guide': 'Nasrid Courier',
  'alcazar-sentinel': 'Alcázar Sentinel',
  'alhambra-gatekeeper': 'Alhambra Gatekeeper',
  'toledo-cutpurse': 'Toledo Cutpurse',
  'albayzin-shadow': 'Shadow of the Albaicín',
  'royal-interpreter': 'Royal Interpreter',
  'damascene-forge': 'Mudéjar Workshop',
  'silk-guild': 'Alcaicería Silk Merchants',
  cartographer: 'Cartographer',
  'road-alliance': 'Frontier Merchants',
  'courts-of-the-tagus': 'Cortes of Toledo',
  capitulations: 'Tribute of Parias',
  'toledo-steelmaster': 'Toledo Swordsmith',
  'warden-of-the-alhambra': 'Warden of the Alhambra',
  'toledo-trickster': 'Toledo Minstrel',
  'albayzin-trickster': 'Bibarrambla Trickster',
  'toledo-bailiff': 'Toledo Bailiff',
  'alhambra-bailiff': 'Zalmedina of Granada',
  'toledo-herald': 'Toledo Herald',
  'nasrid-herald': 'Nasrid Herald',
};

export const TERRITORY_EN: Readonly<Record<string, { name: string; blurb: string }>> = {
  't-toledo-cathedral': { name: 'Toledo Cathedral', blurb: 'Gothic cathedral under construction since 1226, on the site of the old great mosque.' },
  't-puente-san-martin': { name: 'San Martín Bridge', blurb: 'Fortified bridge over the Tagus, guarding the western entrance.' },
  't-la-juderia': { name: 'The Jewish Quarter', blurb: "Toledo's Jewish quarter; Samuel ha-Levi's synagogue was completed in 1357." },
  't-toledo-alcazar': { name: 'Alcázar of Toledo', blurb: 'Royal fortress at the highest point of the city.' },
  't-vega-del-tajo': { name: 'Tagus Meadows', blurb: 'Fertile riverside watered by great waterwheels on the Tagus.' },
  't-sacromonte': { name: 'Valparaíso Hill', blurb: 'Hill of orchards and olive groves facing the Alhambra, above the Darro valley.' },
  't-catedral-granada': { name: 'Great Mosque', blurb: "Granada's great mosque, at the heart of the Nasrid city." },
  't-cahorros-monachil': { name: 'Monachil Gorge', blurb: 'Gorge of the Monachil River, on the slopes of the Sierra Nevada.' },
  't-alhambra': { name: 'The Alhambra', blurb: 'Nasrid palace city; Muhammad V is building the Palace of the Lions.' },
  't-albaycin': { name: 'The Albaicín', blurb: 'Muslim quarter of mosques, cisterns and steep lanes.' },
};

export const ABILITY_LABEL_EN: Readonly<Record<Ability, string>> = {
  scout: 'Scout',
  messenger: 'Messenger',
  lock: 'Lock',
  thief: 'Thief',
  flip: 'Trickster',
  exile: 'Bailiff',
  herald: 'Herald',
};
