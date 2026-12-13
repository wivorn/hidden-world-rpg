// Furniture and what's kept indoors (beds, the hearth, tables, stools, benches, food on the table), pixmap for
// hand-drawn pieces, and gear: bags and packs, diving mask, fins and helmet, the glow lantern, pearls.

import {
  BONE,
  EMBLEM,
  METAL_D,
  PAL,
  ellipse,
  glyph,
  poly,
  px,
  rect,
  scaledPen,
  shade,
  sprite,
  stoneBlocks,
} from '../game.js';

export function buildBed(blanket) {
  return sprite(26, 36, (g) => {
    rect(g, 2, 1, 22, 8, PAL.woodDark);
    rect(g, 2, 1, 22, 1, PAL.wood);
    for (const x of [2, 22]) rect(g, x, 1, 2, 34, PAL.woodDark);
    rect(g, 4, 8, 18, 25, PAL.cream);
    rect(g, 6, 9, 14, 5, '#fbf6ea');
    rect(g, 6, 13, 14, 1, '#d8ccb0');
    rect(g, 4, 16, 18, 17, blanket);
    rect(g, 4, 16, 18, 2, shade(blanket, 0.25));
    for (let y = 21; y < 33; y += 5) rect(g, 4, y, 18, 1, shade(blanket, -0.25));
    rect(g, 2, 32, 22, 3, PAL.woodDark);
    rect(g, 2, 32, 22, 1, PAL.wood);
  });
}

function buildHearth(f, lit = true) {
  return sprite(34, 34, (g) => {
    stoneBlocks(g, 2, 6, 30, 27, 61);
    rect(g, 1, 3, 32, 4, PAL.woodDark);
    rect(g, 1, 3, 32, 1, PAL.woodLight);
    ellipse(g, 17, 22, 9, 9, '#1c0f08');
    rect(g, 8, 22, 19, 10, '#1c0f08');
    rect(g, 9, 29, 17, 2, lit ? PAL.woodDeep : '#2b2420');
    if (lit) {
      const flick = [0, 1, -1][f];
      poly(
        g,
        [
          [10, 30],
          [13, 21 + flick],
          [16, 25],
          [18, 18 - flick],
          [21, 24],
          [23, 21 + flick],
          [25, 30],
        ],
        '#e2591f',
      );
      poly(
        g,
        [
          [13, 30],
          [15, 25 - flick],
          [18, 22 + flick],
          [20, 26],
          [22, 30],
        ],
        '#ffb23a',
      );
      rect(g, 16, 27, 3, 3, '#fff0a0');
    } else {
      rect(g, 11, 28, 13, 2, '#3a3430');
      rect(g, 14, 27, 7, 1, '#554f4b');
    }
    rect(g, 16, 9, 2, 6, '#2a2a2e');
    ellipse(g, 17, 17, 5, 3, '#2f2f34');
    rect(g, 13, 14, 9, 1, '#4a4a52');
  });
}

export function buildHearthFrames() {
  return [0, 1, 2].map((f) => buildHearth(f, true));
}

export function buildHearthUnlit() {
  return buildHearth(0, false);
}

export function buildTable(w, food) {
  return sprite(w, 22, (g) => {
    for (const x of [3, w - 6]) rect(g, x, 13, 3, 8, PAL.woodDark);
    rect(g, 1, 3, w - 2, 11, PAL.wood);
    for (let y = 6; y < 14; y += 3) rect(g, 1, y, w - 2, 1, PAL.woodDark);
    rect(g, 1, 3, w - 2, 1, PAL.woodLight);
    rect(g, 1, 13, w - 2, 1, PAL.woodDeep);
    food(g, w);
  });
}

export const homeFood = (g) => {
  ellipse(g, 9, 7, 4, 2, '#d8ccb0');
  ellipse(g, 9, 7, 2, 1, '#c8553a');
  ellipse(g, 20, 6, 5, 2, '#c8853a');
  rect(g, 17, 5, 6, 1, '#e8b06a');
  rect(g, 26, 5, 3, 4, '#8a6a4a');
};

export const feastFood = (g, w) => {
  for (let x = 8; x < w - 6; x += 12) {
    ellipse(g, x, 8, 4, 2, '#d8ccb0');
    rect(g, x + 5, 5, 3, 4, '#8a6a4a');
  }
  ellipse(g, w / 2, 7, 7, 3, '#8a4a24');
  ellipse(g, w / 2 - 1, 6, 5, 2, '#b8643a');
  rect(g, w / 2 + 5, 4, 2, 3, BONE);
};

export function buildStool() {
  return sprite(12, 12, (g) => {
    for (const x of [3, 7]) rect(g, x, 5, 2, 6, PAL.woodDark);
    ellipse(g, 6, 4, 4, 2, PAL.wood);
    rect(g, 3, 3, 6, 1, PAL.woodLight);
  });
}

export function buildBench() {
  return sprite(36, 10, (g) => {
    for (const x of [3, 30]) rect(g, x, 5, 3, 4, PAL.woodDark);
    rect(g, 1, 2, 34, 4, PAL.wood);
    rect(g, 1, 2, 34, 1, PAL.woodLight);
  });
}

// Icons for the buttons in the top right corner. Each letter in a row is one pixel of that colour.
export function pixmap(rows, colors) {
  return sprite(rows[0].length, rows.length, (g) =>
    rows.forEach((row, y) => [...row].forEach((ch, x) => colors[ch] && px(g, x, y, colors[ch]))),
  );
}

export function buildHide(fur = '#b07a48', mark = '#7a4e2a') {
  return pixmap(
    [
      '..H......H..',
      '.HHH....HHH.',
      '..HHHHHHHH..',
      '..HhHHHHHH..',
      '.HHHHHHhHHH.',
      '.HHhHHHHHHH.',
      '..HHHHHhHH..',
      '..HHHHHHHH..',
      '.HHH....HHH.',
      '..H......H..',
    ],
    { H: fur, h: mark },
  );
}

export function buildSatchel() {
  return pixmap(
    [
      '...SSSSSS...',
      '..S......S..',
      '.S........S.',
      '.BBBBBBBBBB.',
      '.BFFFFFFFFB.',
      '.BFFFFFFFFB.',
      '.BBBBGGBBBB.',
      '.BBBBGGBBBB.',
      '.BBBBBBBBBB.',
      '.BBBBBBBBBB.',
      '.DDDDDDDDDD.',
    ],
    { S: '#5a3418', B: '#9a6a3a', F: '#b88450', G: '#ffd36b', D: '#6a4422' },
  );
}

export function buildPouch() {
  return pixmap(
    [
      '....SSS...',
      '...S...S..',
      '...TTTTT..',
      '....PPP...',
      '..PPPPPPP.',
      '.PPPpPPPPP',
      '.PPPPPPpPP',
      '.PPpPPPPPP',
      '..PPPPPPP.',
      '...PPPPP..',
    ],
    { S: '#d8c8a0', T: '#5a3418', P: '#b07a48', p: '#7a4e2a' },
  );
}

// The weaver's woollen haversack: cream wool banded in her teal, a rope drawstring at the neck.
export function buildHaversack() {
  return pixmap(
    [
      '....RRRR....',
      '...R....R...',
      '...CCCCCC...',
      '..CCCCCCCC..',
      '.CCCCCCCCCC.',
      '.TTTTTTTTTT.',
      '.CCCCCCCCCC.',
      '.CCCCCCCCCC.',
      '.TTTTTTTTTT.',
      '.CCCCCCCCCC.',
      '..DDDDDDDD..',
    ],
    { R: '#c8a878', C: '#e8dcc0', T: '#3d7d78', D: '#b8a888' },
  );
}

// The seamstress's vest, four patch pockets on it.
export function buildPocketVest() {
  return pixmap(
    [
      '..VV....VV..',
      '.VVVV..VVVV.',
      '.VVVVVVVVVV.',
      '.VPPVVVVPPV.',
      '.VPPVVVVPPV.',
      '.VVVVVVVVVV.',
      '.VPPVVVVPPV.',
      '.VPPVVVVPPV.',
      '.VVVVVVVVVV.',
      '.VVVV..VVVV.',
      '.DDD....DDD.',
    ],
    { V: '#d86a9a', P: '#a84a78', D: '#7a3458' },
  );
}

// The tanner's kit bag: a long leather bag with two buckled straps.
export function buildKitBag() {
  return pixmap(
    [
      '...SSSSSS...',
      '..S......S..',
      '.BBBBBBBBBB.',
      'BBGBBBBBBGBB',
      'BBLBBBBBBLBB',
      'BBLBBBBBBLBB',
      'BBLBBBBBBLBB',
      'BBGBBBBBBGBB',
      '.BBBBBBBBBB.',
      '..DDDDDDDD..',
    ],
    { S: '#5a3418', B: '#7a4a26', L: '#5a3418', G: '#ffd36b', D: '#4a2c16' },
  );
}

// The gardener's wicker harvest basket, greens and carrots peeping over the rim.
export function buildHarvestBasket() {
  return pixmap(
    [
      '....HHHH....',
      '...H....H...',
      '..H......H..',
      '.GOGGOGGOGG.',
      '.WwWwWwWwWW.',
      '.wWwWwWwWwW.',
      '.WwWwWwWwWW.',
      '..wWwWwWwW..',
      '..WwWwWwWw..',
      '...DDDDDD...',
    ],
    { H: '#9a6a3a', G: '#5aa83a', O: '#ee8a2a', W: '#d8b070', w: '#a8783a', D: '#7a5230' },
  );
}

// Ottar's explorer's frame pack: an ash frame, a blanket rolled across the top and the pack laced below.
export function buildFramePack() {
  return pixmap(
    [
      '.F........F.',
      '.FRRRRRRRRF.',
      '.FRrrrrrrRF.',
      '.FRRRRRRRRF.',
      '.FBBBBBBBBF.',
      '.FBGBBBBGBF.',
      '.FBBBBBBBBF.',
      '.FBBBBBBBBF.',
      '.FBBBBBBBBF.',
      '.FDDDDDDDDF.',
      '.F........F.',
    ],
    { F: '#c49a62', R: '#3d6a8a', r: '#5a8aaa', B: '#9a6a3a', G: '#ffd36b', D: '#6a4422' },
  );
}

// Ottar's diving gear, the diving bell he fits to a longship, and what turns up on the seabed.
export function buildDivingMask() {
  return pixmap(
    [
      '..........RR',
      '..........R.',
      '.SSSSSSSSSR.',
      'SGGGGSSGGGGS',
      'SGgGGSSGgGGS',
      'SGGGGSSGGGGS',
      'SGGGSSSSGGGS',
      '.SSS....SSS.',
    ],
    { S: '#3a3f48', G: '#7ad0f0', g: '#e8faff', R: '#e8a43a' },
  );
}

export function buildSwimFins() {
  return pixmap(
    [
      '.DD.....DD..',
      '.DD.....DD..',
      '.FF.....FF..',
      'FFFF...FFFF.',
      'FfFF...FfFF.',
      'FFFF...FFFF.',
      'FFFFF.FFFFF.',
      'FfFfF.FfFfF.',
      'FFFFF.FFFFF.',
    ],
    { F: '#2f8a6a', f: '#56b890', D: '#1e5a46' },
  );
}

export function buildDivingHelmet() {
  return pixmap(
    [
      '....BBBB....',
      '..BBbbbbBB..',
      '.BbbBBBBbbB.',
      '.BBGGGGGGBB.',
      'BBGGgGGGGGBB',
      'BBGgGGGGGGBB',
      'BBGGGGGGGGBB',
      '.BBGGGGGGBB.',
      '.BBBBBBBBBB.',
      'BDDDDDDDDDDB',
      'BDdDDdDDdDDB',
      '.BBBBBBBBBB.',
    ],
    { B: '#c98a2e', b: '#f2c46a', G: '#3a6a8a', g: '#bfe8ff', D: '#8a5a1e', d: '#f2c46a' },
  );
}

export function buildGlowLantern() {
  return pixmap(
    [
      '...KKKK...',
      '...K..K...',
      '..KKKKKK..',
      '..GGGGGG..',
      '.KGgCCGGK.',
      '.KGCCCCGK.',
      '.KGCCCCGK.',
      '.KGGCCGGK.',
      '..GGGGGG..',
      '..KKKKKK..',
      '...KKKK...',
    ],
    { K: '#4a5560', G: '#9fe8f0', g: '#ffffff', C: '#5ff0d8' },
  );
}

export function buildDivingBellIcon() {
  return pixmap(
    [
      '.....RR.....',
      '.....RR.....',
      '....BBBB....',
      '...BbbBBB...',
      '..BbBBBBBB..',
      '..BbBGGBBB..',
      '..BbBGGBBB..',
      '.BBbBBBBBBB.',
      '.BbBBBBBBBB.',
      'BBBBBBBBBBBB',
      'DDDDDDDDDDDD',
      '.D.D....D.D.',
    ],
    { R: '#c4a46a', B: '#b87a2a', b: '#f0c060', G: '#ffe68a', D: '#6a4418' },
  );
}

export function buildPearl(colors) {
  return pixmap(['..PPPP..', '.PPwwPP.', 'PPwPPPPp', 'PPPPPPPp', 'PPPPPPpp', '.PPPPpp.', '..pppp..'], colors);
}

export function buildSeashell() {
  return pixmap(
    [
      '....SS....',
      '..SSsSSS..',
      '.SsSSsSSS.',
      'SsSSsSSsSS',
      'SSsSSsSSsS',
      '.SSsSSsSS.',
      '..SSSSSS..',
      '...DDDD...',
      '....DD....',
    ],
    { S: '#f4b8a0', s: '#d8846a', D: '#c06a50' },
  );
}

// A leather strap with a brass buckle and two tool loops.
// What the seamstress's coats look like on the hero (see drawCharacter): the fur coat for the frozen isle, the
// fire eel skin jacket for the volcano, a plain wool cloak, and the veilfish skin cloak (drawn see-through as well).
// The fur cloaks join them from FURS in craft.js.
export const COATS = {
  furCoat: { id: 'fur', body: '#8a6440', dark: '#5e4228', trim: '#e8dcc0', fur: true },
  fireJacket: { id: 'fire', body: '#b8401e', dark: '#7a2412', trim: '#ffc040', scales: '#e0702a' },
  woolCloak: { id: 'wool', body: '#4e6e4a', dark: '#34502f', trim: '#d8c49a' },
  veilCloak: { id: 'veil', body: '#b4c6e6', dark: '#8294c4', trim: '#f0f6ff', scales: '#dce8ff' },
};

// Laced leather boots, toe to the left.
export function buildBootsIcon() {
  return pixmap(
    ['..LLL...LLL.', '..BsB...BsB.', '..BBB...BBB.', '..BsB...BsB.', '..BBB...BBB.', 'BBBBB.BBBBB.', 'DDDDD.DDDDD.'],
    { B: '#8a5a30', s: '#e8d4a0', L: '#5a3418', D: '#3a2414' },
  );
}

// A torn scrap of map with a red X on it.
export function buildMapPieceIcon() {
  return pixmap(
    ['..PPPPPP.', '.PPpPPPPP', 'PPPPPXPXP', 'PpPPPPXPP', 'PPPPPXPXP', 'PPPpPPPP.', '.PPPPpPP.', '..PPPP...'],
    { P: '#e2cf9a', p: '#b89a64', X: '#c8322a' },
  );
}

// A folded scrap of paper, written on in ink.
export function buildNoteIcon() {
  return pixmap(['PPPPPPPP', 'PiiPiiPP', 'PPPPPPPd', 'PiPiiiPd', 'PPPPPPPd', 'PiiiPiPd', 'PPPPPPPd', '.ddddddd'], {
    P: '#f2e6c4',
    i: '#3a2414',
    d: '#b89a64',
  });
}

// A coat laid flat: sleeves out, collar and hem in its trim.
export function buildCoatIcon(c) {
  return pixmap(
    [
      '...TTTTTT...',
      '.BBTBBBBTBB.',
      'BBBBBdBBBBBB',
      'BBdBBdBBBdBB',
      'BB.BBdBBB.BB',
      'TT.BSdBSB.TT',
      '...BBdBBB...',
      '...LLLLLL...',
      '...BSdBBB...',
      '...BBdBSB...',
      '...TTTTTT...',
    ],
    { T: c.trim, B: c.body, d: c.dark, S: c.scales || c.body, L: '#5a3a1e' },
  );
}

// The hero's own tunic, in `colour`.
export function buildTunicIcon(colour) {
  return pixmap(
    [
      '...CCCCCC...',
      '.TTTTddTTTT.',
      'TTTTTddTTTTT',
      'TT.TTddTT.TT',
      'TT.TTddTT.TT',
      '...TTTTTT...',
      '...LLLLLL...',
      '...TTTTTT...',
    ],
    { C: '#c9ae84', T: colour, d: shade(colour, -0.25), L: '#5a3a1e' },
  );
}

// A horse saddle seen from the side: the horn up front, the cantle behind, the skirt over a red blanket, and the
// fender hanging down to its stirrup.
export function buildSaddleIcon() {
  return pixmap(
    [
      '..........KKK.',
      '..........KhK.',
      '..KKK......K..',
      '.KhhSK....KSK.',
      '.KhSSSKKKKSSK.',
      '..KSShhhhhSSK.',
      'KKDDDDDDDDDDDK',
      'KDDDDDDKFFKDK.',
      'RKDDDDDKFFKDK.',
      'RRKKKKKKFFKK..',
      'rrrrrrrKFFK...',
      '......KK..KK..',
      '......KhhhhK..',
    ],
    { K: '#3a2210', h: '#d09a5e', S: '#9a5e2c', D: '#7a4620', F: '#5a3418', R: '#b83a2a', r: '#7e2218' },
  );
}

export function buildToolBelt() {
  return pixmap(
    [
      '..LL.....GGGG.LL',
      'DDLLDDDDDGDDGDLL',
      'BBLLBBBBBGBBGBLL',
      'BBLLBBBBBGBBGBLL',
      'DDLLDDDDDGDDGDLL',
      '..LL.....GGGG.LL',
    ],
    { B: '#9a6a3a', D: '#6a4422', L: '#5a3418', G: '#ffd36b' },
  );
}

export function buildUiIcons() {
  const ink = { '#': '#e8f4ff' };
  const speaker = ['.....#', '....##', '...###', '######', '######', '######', '...###', '....##', '.....#'];
  const withSide = (side) => ['............', ...speaker.map((r, i) => r + side[i]), '............', '............'];
  return {
    hints: pixmap(
      [
        '...######...',
        '..########..',
        '.###....###.',
        '.###....###.',
        '.......###..',
        '......###...',
        '.....###....',
        '.....###....',
        '............',
        '.....###....',
        '.....###....',
        '............',
      ],
      { '#': '#ffd36b' },
    ),
    // a hand grabbing a gem between finger and thumb
    autoPick: pixmap(
      [
        'CC..........',
        'CCCS........',
        '.CSSSS......',
        '..SSSSSS....',
        '..SSSSSSSs..',
        '...SSSSSSSs.',
        '...SSs..SSs.',
        '...SS....Ss.',
        '...S.AAA.S..',
        '....AAAAA...',
        '.....aAa....',
        '......a.....',
      ],
      { C: '#e8f4ff', S: '#f2c79a', s: '#c98f62', A: '#ffd36b', a: '#c8902a' },
    ),
    soundOn: pixmap(
      withSide(['....#.', '..#..#', '...#.#', '.#.#.#', '.#.#.#', '.#.#.#', '...#.#', '..#..#', '....#.']),
      ink,
    ),
    soundOff: pixmap(
      withSide(['......', '......', '.#...#', '..#.#.', '...#..', '..#.#.', '.#...#', '......', '......']),
      ink,
    ),
    journal: pixmap(
      [
        '............',
        '.SCCCCCCCC..',
        '.SCCCCCCCCP.',
        '.SCCGGGGCCP.',
        '.SCCCCCCCCP.',
        '.SCCGGGGCCP.',
        '.SCCCCCCCCP.',
        '.SCCCCCCCCP.',
        '.SCCCCCCCCP.',
        '.SCCCCCCCCP.',
        '.SPPPPPPPPP.',
        '............',
      ],
      { S: '#5a3418', C: '#9a5a2a', G: '#ffd36b', P: '#f6e7c1' },
    ),
    map: pixmap(
      [
        '............',
        '.PPP....PPP.',
        '.PPPLLLLXPX.',
        '.PPPLLLLPXP.',
        '.PPPLLLLXPX.',
        '.PPPLLdLPPP.',
        '.PPPLdLLPPP.',
        '.PPdLLLLPPP.',
        '.PdPLLLLPPP.',
        '.PPPLLLLPPP.',
        '....LLLL....',
        '............',
      ],
      { P: '#f2dca8', L: '#cfae6e', X: '#d0342c', d: '#7a4a22' },
    ),
    // a tunic with its belt, for what's worn and carried
    equip: pixmap(
      [
        '............',
        '..TTT..TTT..',
        '.TTTTddTTTT.',
        'TTTTTddTTTTT',
        'TTTTTddTTTTT',
        'TT.TTddTT.TT',
        '...TTddTT...',
        '...LLGGLL...',
        '...TTddTT...',
        '...TTddTT...',
        '...TTTTTT...',
        '............',
      ],
      { T: '#4a78b8', d: '#2f5288', L: '#5a3418', G: '#ffd36b' },
    ),
    fishLog: pixmap(
      [
        '............',
        '............',
        '.....BBB....',
        '#..BBBBBBB..',
        '##BBBBBBBWB.',
        '.#BBBBBBBBBB',
        '.#bbbbbbbbb.',
        '##bbbbbbbb..',
        '#..bbbbbb...',
        '.....bb.....',
        '............',
        '............',
      ],
      { B: '#6aa8d8', b: '#d8e8f0', '#': '#4a7aa8', W: '#1d3263' },
    ),
    dragonLog: pixmap(
      [
        '............',
        '.H..H.......',
        '.HH.HH......',
        '..DDDDD.....',
        '.DDDDDDD....',
        '.DDEDDDDDDD.',
        '.DDDDDDDDDDD',
        '..DDDddddd..',
        '..DDDd......',
        '..DDDd.F....',
        '...DDDd.F...',
        '....DD......',
      ],
      { D: '#4fa86a', d: '#2f6a44', H: '#f0e4b0', E: '#ffd23a', F: '#ff8a2a' },
    ),
    menu: pixmap(
      [
        '............',
        '............',
        '.##########.',
        '.##########.',
        '............',
        '.##########.',
        '.##########.',
        '............',
        '.##########.',
        '.##########.',
        '............',
        '............',
      ],
      ink,
    ),
    chat: pixmap(
      [
        '............',
        '............',
        '..########..',
        '.##########.',
        '.#oo#oo#oo#.',
        '.##########.',
        '..########..',
        '..###.......',
        '..##........',
        '..#.........',
        '............',
        '............',
      ],
      { '#': '#e8f4ff', o: '#1d3263' },
    ),
    stick: pixmap(
      [
        '....RRRR....',
        '...RRRRRR...',
        '...RRRRRR...',
        '....RRRR....',
        '.....##.....',
        '.....##.....',
        '.....##.....',
        '..########..',
        '.##########.',
        '.##########.',
        '..########..',
        '............',
      ],
      { '#': '#e8f4ff', R: '#e05a4a' },
    ),
    // points down; turned over while what it folds is open
    fold: pixmap(['#........#', '##......##', '.##....##.', '..##..##..', '...####...', '....##....'], ink),
  };
}

export function buildChest(open = false) {
  return sprite(20, 16, (g) => {
    if (open) {
      // The lid tipped back against the wall, its underside showing, over the dark inside.
      rect(g, 2, 1, 16, 5, PAL.woodDark);
      rect(g, 2, 1, 16, 1, PAL.woodLight);
      rect(g, 2, 7, 16, 8, PAL.wood);
      rect(g, 3, 6, 14, 3, PAL.woodDeep);
      for (const x of [4, 14]) rect(g, x, 9, 2, 6, METAL_D);
      rect(g, 9, 9, 3, 2, PAL.gold);
      return;
    }
    rect(g, 2, 6, 16, 9, PAL.wood);
    rect(g, 2, 2, 16, 5, PAL.woodLight);
    rect(g, 2, 6, 16, 1, PAL.woodDeep);
    for (const x of [4, 14]) rect(g, x, 2, 2, 13, METAL_D);
    rect(g, 9, 6, 3, 3, PAL.gold);
  });
}

export function buildThrone() {
  return sprite(28, 36, (g) => {
    rect(g, 4, 3, 20, 26, PAL.woodDark);
    rect(g, 6, 5, 16, 20, PAL.red);
    rect(g, 6, 5, 16, 2, '#d44a44');
    glyph(g, EMBLEM, 10, 9, PAL.gold);
    for (const x of [3, 23]) {
      rect(g, x, 1, 2, 4, PAL.woodDark);
      px(g, x, 0, PAL.gold);
    }
    rect(g, 2, 22, 24, 6, PAL.woodDark);
    rect(g, 5, 23, 18, 4, '#d44a44');
    rect(g, 2, 22, 4, 13, PAL.wood);
    rect(g, 22, 22, 4, 13, PAL.wood);
    rect(g, 6, 28, 16, 6, PAL.woodDeep);
  });
}

export function buildBackpack(s = 1) {
  const { rect, px } = scaledPen(s);
  return sprite(14 * s, 15 * s, (g) => {
    rect(g, 2, 3, 10, 11, '#8a5530');
    rect(g, 3, 6, 8, 7, '#a8693d');
    rect(g, 2, 2, 10, 5, '#6e4024');
    rect(g, 2, 2, 10, 1, '#a8693d');
    rect(g, 6, 6, 2, 2, PAL.gold);
    rect(g, 5, 0, 4, 2, '#6e4024');
    rect(g, 4, 9, 6, 1, '#6e4024');
    px(g, 3, 13, '#5a3418');
    px(g, 10, 13, '#5a3418');
  });
}
