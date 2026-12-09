// The player's own look: what can be chosen for it (the customiser in js/ui/customise.js steps through these), the two
// heroes a new game starts from, and heroLook(), which turns the choices saved with the game into the look
// drawCharacter draws (js/art/characters.js). Villagers keep the looks in LOOKS.

import { EYE, PAL } from '../game.js';

// Colours, each picked to shade well in the pixel art (drawCharacter darkens them for shadows).
export const SKIN_TONES = ['#f6d2b0', PAL.skin, '#e0a878', '#c98d5e', '#a86f45', '#8a5634', '#6b3f24', '#4e2c18'];
const HAIR_COLOURS = [
  '#1e1410',
  '#3d2414',
  '#6b3e1e',
  '#8a5a2e',
  '#b5541f',
  '#c46a2a',
  '#d8a13c',
  '#f2d064',
  '#e9e5dc',
  '#8a7b6a',
  '#3c5a9c',
  '#a04a8a',
];
const EYE_COLOURS = [EYE, '#5a3418', '#3a6aa8', '#4a8a4a', '#7a8088', '#b07a2a'];
const CLOTH_COLOURS = [
  '#3e6c99',
  '#3a4f8a',
  '#3b5c6c',
  '#3f7a4a',
  '#6e6a3a',
  '#d8a83a',
  '#8f3b2e',
  '#b04a6e',
  '#7a4a8c',
  '#8a5530',
  '#55402c',
  '#2f2a2e',
  '#c9ae84',
  '#e9dcc0',
];

// Every choice, in the order the customiser shows them. `name` is what it says for each.
export const HERO_PARTS = {
  sex: { male: 'Male', female: 'Female' },
  build: { slim: 'Slim', regular: 'Regular', broad: 'Broad' },
  // every style; each hero chooses from their own list (HAIR_BY_SEX)
  hairStyle: {
    short: 'Short',
    buzz: 'Buzz cut',
    sweep: 'Side sweep',
    quiff: 'Quiff',
    slick: 'Slicked back',
    spiky: 'Spiky',
    shaggy: 'Shaggy',
    sidecut: 'Side cut',
    mohawk: 'Mohawk',
    curly: 'Curly',
    afro: 'Afro',
    topknot: 'Top knot',
    long: 'Long',
    ponytail: 'Ponytail',
    warrior: 'Warrior braid',
    braids: 'Braids',
    bun: 'Bun',
    pigtails: 'Pigtails',
    bob: 'Bob',
    sidebraid: 'Side braid',
    crown: 'Crown braid',
    wavy: 'Long waves',
    bangs: 'Long with fringe',
    spacebuns: 'Twin buns',
    shieldmaiden: 'Shieldmaiden',
  },
  eyes: { round: 'Round', wide: 'Wide', narrow: 'Narrow', lashes: 'Lashes' },
  headwear: {
    none: 'None',
    horned: 'Horned helmet',
    helmet: 'Helmet',
    spectacle: 'Spectacle helmet',
    conical: 'Conical helmet',
    winged: 'Winged helmet',
    mail: 'Mail helmet',
    kerchief: 'Kerchief',
    headband: 'Headband',
  },
};
// What a helmet can be made of, light to dark: its plates, their shadow, and its mail. Iron is the helmet as it has
// always been (the guards' too).
const METALS = {
  '#8f9098': ['#8f9098', '#66676e', '#7d8088'],
  '#b8c0c8': ['#b8c0c8', '#848c96', '#a0a8b0'],
  '#5c5e66': ['#5c5e66', '#3e4046', '#4e5058'],
  '#b07a3a': ['#b07a3a', '#7a5226', '#946632'],
  '#c06a3e': ['#c06a3e', '#86452a', '#a45a36'],
  '#e1b23c': ['#e1b23c', '#a8801e', '#c89a30'],
};
export const METAL_COLOURS = Object.keys(METALS);

// headwear in cloth, which takes the hat colour
export const CLOTH_HATS = ['kerchief', 'headband'];

// The two heroes there were before the customiser, as choices: a new game starts from one of them, and saves from
// before it are given the one they had.
export const HERO_PRESETS = {
  male: {
    sex: 'male',
    build: 'regular',
    skin: PAL.skin,
    hairStyle: 'short',
    hair: '#6b3e1e',
    eyes: 'round',
    eyeColour: EYE,
    headwear: 'none',
    hat: '#c9ae84',
    metal: '#8f9098',
    tunic: '#3e6c99',
    pants: '#55402c',
  },
  female: {
    sex: 'female',
    build: 'regular',
    skin: PAL.skin,
    hairStyle: 'braids',
    hair: '#b5541f',
    eyes: 'round',
    eyeColour: EYE,
    headwear: 'none',
    hat: '#c9ae84',
    metal: '#8f9098',
    tunic: '#7a4a8c',
    pants: '#55402c',
  },
};

// Which list each colour choice comes from.
export const HERO_COLOURS = {
  skin: SKIN_TONES,
  hair: HAIR_COLOURS,
  eyeColour: EYE_COLOURS,
  hat: CLOTH_COLOURS,
  metal: METAL_COLOURS,
  tunic: CLOTH_COLOURS,
  pants: CLOTH_COLOURS,
};

// The hair styles each hero chooses from, 15 each; the plainer ones are in both.
export const HAIR_BY_SEX = {
  male: [
    'short',
    'buzz',
    'sweep',
    'quiff',
    'slick',
    'spiky',
    'shaggy',
    'sidecut',
    'mohawk',
    'curly',
    'afro',
    'topknot',
    'long',
    'ponytail',
    'warrior',
  ],
  female: [
    'long',
    'braids',
    'ponytail',
    'bun',
    'pigtails',
    'curly',
    'afro',
    'shaggy',
    'bob',
    'sidebraid',
    'crown',
    'wavy',
    'bangs',
    'spacebuns',
    'shieldmaiden',
  ],
};

// The choices for a part, for a hero with these `parts` (their hair depends on whether they're male or female).
export const choicesOf = (k, parts) =>
  k === 'hairStyle' ? HAIR_BY_SEX[parts.sex] : HERO_PARTS[k] ? Object.keys(HERO_PARTS[k]) : HERO_COLOURS[k];

// Choices as saved, made safe: anything missing or unknown (an older save, a choice since taken out) becomes the
// male hero's.
export function heroParts(saved) {
  const base = HERO_PRESETS[saved?.sex] || HERO_PRESETS.male;
  const out = { ...base };
  for (const k of Object.keys(base)) {
    const v = saved?.[k];
    // (sex comes first, so the hair is checked against the right list)
    if (choicesOf(k, out).includes(v)) out[k] = v;
  }
  return out;
}

// Each helmet choice, as drawCharacter knows it (js/art/characters.js).
export const isHelmet = (headwear) => headwear in HELMETS;
const HELMETS = {
  horned: 'horned',
  helmet: 'plain',
  spectacle: 'spectacle',
  conical: 'conical',
  winged: 'winged',
  mail: 'mail',
};
// Big or tall hair is cut down to a plain crop under a helmet, which would otherwise sit on top of it.
const UNDER_HAT = {
  bun: 'short',
  spiky: 'short',
  mohawk: 'short',
  quiff: 'short',
  topknot: 'short',
  afro: 'curly',
  spacebuns: 'bob',
  crown: 'bob',
};
// The diving and swimming poses (js/world/underwater.js) draw four hair shapes; each style is drawn as the nearest.
const DIVE_HAIR = {
  long: 'long',
  ponytail: 'long',
  wavy: 'long',
  bangs: 'long',
  shieldmaiden: 'long',
  braids: 'braids',
  pigtails: 'braids',
  sidebraid: 'braids',
  warrior: 'braids',
  buzz: 'bald',
};

// The look drawCharacter draws, from the choices: villagers' looks have the same fields, less the player's own.
export function heroLook(parts) {
  const p = heroParts(parts);
  const hatted = p.headwear in HELMETS;
  const style = (hatted && UNDER_HAT[p.hairStyle]) || p.hairStyle;
  const cloth = CLOTH_HATS.includes(p.headwear) ? p.hat : null;
  return {
    id: 'hero',
    // what the sprites are kept under (js/art/characters.js): every choice
    key: `hero:${Object.values(p).join(',')}`,
    parts: p,
    sex: p.sex,
    build: p.build,
    skin: p.skin,
    hair: p.hair,
    hairStyle: style,
    eyes: p.eyes,
    eyeColour: p.eyeColour,
    helmet: HELMETS[p.headwear],
    metal: METALS[p.metal],
    kerchief: p.headwear === 'kerchief' ? cloth : undefined,
    headband: p.headwear === 'headband' ? cloth : undefined,
    tunic: p.tunic,
    pants: p.pants,
    // every hero's collar is the plain linen one
    collar: '#c9ae84',
    diveHair: DIVE_HAIR[style] || 'short',
  };
}

// A hero picked at random: any choice of each part, of the given sex if there is one.
export function randomHero(pick, sex) {
  const any = (list) => list[Math.floor(pick() * list.length)];
  const p = { sex: sex || any(Object.keys(HERO_PARTS.sex)) };
  for (const k of [...Object.keys(HERO_PARTS), ...Object.keys(HERO_COLOURS)])
    if (k !== 'sex') p[k] = any(choicesOf(k, p));
  if (pick() < 0.5) p.headwear = 'none';
  return heroParts(p);
}
