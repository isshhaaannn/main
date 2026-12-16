// Which live model stands in each category's title. Built by 3d/build_specimens.py.
const LABELS = {
  sansevieria: 'A snake plant in a terracotta pot',
  anthurium: 'A flowering anthurium in a terracotta pot',
  calathea: 'A calathea in a glazed pot',
  fern: 'A fern in a stone-coloured pot',
  monstera: 'A monstera climbing a moss pole',
  trailing: 'A pothos trailing from a tall stand',
  cactus: 'A cactus in flower',
  echeveria: 'Three echeverias in a low bowl',
  aloe: 'An aloe vera in a terracotta pot',
  airplant: 'An air plant on a stone',
  bonsai: 'A bonsai ficus in a glazed tray',
  lotus: 'A lotus in a bowl of water',
  winter: 'Dahlias in a pot',
  citrus: 'A small orange tree in fruit',
  kokedama: 'A calathea growing from a ball of moss',
  terrarium: 'A planted glass terrarium',
  mosswall: 'A framed panel of moss',
  pebbles: 'A bowl of river pebbles',
  terracotta: 'Three terracotta pots',
  ceramic: 'Two glazed ceramic planters',
  nursery: 'A stack of nursery pots',
  coir: 'Two coir pots, one planted with a fern',
  'watering-can': 'A brass watering can',
  sprayer: 'An amber bottle of neem oil with a brass mister',
  tools: 'A hand trowel and fork in a clay pot',
  sack: 'An open jute sack of potting mix',
  stand: 'A wooden plant stand',
  'seed-packet': 'Two seed packets',
  bulbs: 'Flower bulbs starting to shoot',
  microgreens: 'A tray of microgreens',
  brushes: 'Bamboo toothbrushes, a neem comb and a soap',
};

const CATEGORY = {
  plants: ['sansevieria', 'Checked leaf by leaf at our nursery in Dungra before it is packed.'],
  seeds: ['seed-packet', 'Seeds for herbs, flowers, vegetables and microgreens.'],
  planters: ['ceramic', 'Clay, ceramic and plastic pots, sized for the plants we sell.'],
  'plant-care': ['watering-can', 'Soil, feed and tools for keeping a plant well after it arrives.'],
  decor: ['kokedama', 'Stands, hangers and pieces for the corner the plant lives in.'],
  accessories: ['brushes', 'The small things a shelf of plants needs.'],
};

// first match wins, so the narrower names come first
const SUBCATEGORY = [
  [/terrarium|recycled/, 'terrarium'], [/medicinal/, 'aloe'], [/succulent/, 'echeveria'], [/cactus|cacti/, 'cactus'], [/bonsai/, 'bonsai'],
  [/air-plant/, 'airplant'], [/aquatic/, 'lotus'], [/winter/, 'winter'], [/flowering-plant/, 'anthurium'], [/fruiting-plant/, 'citrus'],
  [/creeper|climber/, 'monstera'], [/hanging/, 'trailing'], [/outdoor/, 'fern'], [/foliage/, 'calathea'], [/indoor/, 'sansevieria'],
  [/microgreen/, 'microgreens'], [/bulb/, 'bulbs'], [/seedling|growbag|plastic/, 'nursery'], [/seed/, 'seed-packet'],
  [/ter+acot+a/, 'terracotta'], [/ceramic/, 'ceramic'], [/^eco|coir/, 'coir'],
  [/watering/, 'watering-can'], [/potting|fertili/, 'sack'], [/tool/, 'tools'], [/pest/, 'sprayer'], [/stand/, 'stand'],
  [/moss/, 'mosswall'], [/kokedama/, 'kokedama'], [/garden-decor/, 'pebbles'],
];

export function categoryModel(category, subcategory) {
  const own = CATEGORY[category];
  if (!own) return null;
  const name = (subcategory && SUBCATEGORY.find(([re]) => re.test(subcategory))?.[1]) || own[0];
  return { name, label: LABELS[name], line: own[1] };
}
