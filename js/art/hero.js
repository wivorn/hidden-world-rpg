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
  hairStyle: {
    short: 'Short',
    long: 'Long',
    braids: 'Braids',
    ponytail: 'Ponytail',
    bun: 'Bun',
    pigtails: 'Pigtails',
    curly: 'Curly',
    afro: 'Afro',
    spiky: 'Spiky',
    shaggy: 'Shaggy',
    sweep: 'Side sweep',
    sidecut: 'Side cut',
    mohawk: 'Mohawk',
    bald: 'Bald',
  },
  eyes: { round: 'Round', wide: 'Wide', narrow: 'Narrow', lashes: 'Lashes' },
  facial: { none: 'None', stubble: 'Stubble', moustache: 'Moustache', short: 'Short beard', full: 'Full beard' },
  mark: { none: 'None', scar: 'Scar', woad: 'Blue paint', ochre: 'Red paint', soot: 'Black paint' },
  headwear: {
    none: 'None',
    horned: 'Horned helmet',
    helmet: 'Helmet',
    hood: 'Hood',
    kerchief: 'Kerchief',
    headband: 'Headband',
  },
};
const PAINT = { woad: '#3a6aa8', ochre: '#b8302a', soot: '#2a2226' };
// headwear in cloth, which takes the hat colour
export const CLOTH_HATS = ['hood', 'kerchief', 'headband'];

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
    facial: 'none',
    freckles: false,
    cheeks: false,
    mark: 'none',
    headwear: 'none',
    hat: '#c9ae84',
    tunic: '#3e6c99',
    pants: '#55402c',
    collar: '#c9ae84',
  },
  female: {
    sex: 'female',
    build: 'regular',
    skin: PAL.skin,
    hairStyle: 'braids',
    hair: '#b5541f',
    eyes: 'round',
    eyeColour: EYE,
    facial: 'none',
    freckles: false,
    cheeks: false,
    mark: 'none',
    headwear: 'none',
    hat: '#c9ae84',
    tunic: '#7a4a8c',
    pants: '#55402c',
    collar: '#c9ae84',
  },
};

// Which list each colour choice comes from.
export const HERO_COLOURS = {
  skin: SKIN_TONES,
  hair: HAIR_COLOURS,
  eyeColour: EYE_COLOURS,
  hat: CLOTH_COLOURS,
  tunic: CLOTH_COLOURS,
  pants: CLOTH_COLOURS,
  collar: CLOTH_COLOURS,
};

// Choices as saved, made safe: anything missing or unknown (an older save, a choice since taken out) becomes the
// male hero's.
export function heroParts(saved) {
  const base = HERO_PRESETS[saved?.sex] || HERO_PRESETS.male;
  const out = { ...base };
  for (const k of Object.keys(base)) {
    const v = saved?.[k];
    if (HERO_PARTS[k] ? v in HERO_PARTS[k] : HERO_COLOURS[k] ? HERO_COLOURS[k].includes(v) : typeof v === 'boolean')
      out[k] = v;
  }
  return out;
}

// Big or tall hair is cut down to a plain crop under a helmet or a hood, which would otherwise sit on top of it.
const UNDER_HAT = { bun: 'short', spiky: 'short', mohawk: 'short', afro: 'curly' };
// The diving and swimming poses (js/world/underwater.js) draw four hair shapes; each style is drawn as the nearest.
const DIVE_HAIR = { ponytail: 'long', pigtails: 'braids', bald: 'bald', long: 'long', braids: 'braids' };

// The look drawCharacter draws, from the choices: villagers' looks have the same fields, less the player's own.
export function heroLook(parts) {
  const p = heroParts(parts);
  const hatted = ['horned', 'helmet', 'hood'].includes(p.headwear);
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
    beard: p.facial === 'full' ? p.hair : undefined,
    whiskers: ['stubble', 'moustache', 'short'].includes(p.facial) ? p.facial : undefined,
    freckles: p.freckles,
    cheeks: p.cheeks,
    scar: p.mark === 'scar',
    paint: PAINT[p.mark],
    helmet: p.headwear === 'horned' ? 'horned' : p.headwear === 'helmet' ? 'plain' : undefined,
    hood: p.headwear === 'hood' ? cloth : undefined,
    kerchief: p.headwear === 'kerchief' ? cloth : undefined,
    headband: p.headwear === 'headband' ? cloth : undefined,
    tunic: p.tunic,
    pants: p.pants,
    collar: p.collar,
    diveHair: DIVE_HAIR[style] || 'short',
  };
}

// A hero picked at random: any choice of each part, of the given sex if there is one.
export function randomHero(pick, sex) {
  const any = (list) => list[Math.floor(pick() * list.length)];
  const p = {};
  for (const [k, names] of Object.entries(HERO_PARTS)) p[k] = any(Object.keys(names));
  if (sex) p.sex = sex;
  for (const [k, list] of Object.entries(HERO_COLOURS)) p[k] = any(list);
  p.freckles = pick() < 0.3;
  p.cheeks = pick() < 0.3;
  // most people have neither a beard nor face paint
  if (p.sex === 'female' || pick() < 0.5) p.facial = 'none';
  if (pick() < 0.6) p.mark = 'none';
  if (pick() < 0.5) p.headwear = 'none';
  return heroParts(p);
}
