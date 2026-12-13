// The registry: building every sprite into SPR (buildSprites), and how each is drawn and collides.

import {
  COATS,
  CROPS,
  DRAGON_SPECIES,
  DYES,
  FRUIT_LOOK,
  FURS,
  PAL,
  SHIP_MIRRORS,
  SHIP_TURNS,
  SHOP_DOOR,
  SHOP_STALL,
  SHOP_W,
  SPR,
  STRINGS,
  TILE,
  breadGoods,
  buildAltar,
  buildAnglerfish,
  buildAnvil,
  buildApple,
  buildArrowIcon,
  buildAxe,
  buildAxeFront,
  buildBackpack,
  buildBadger,
  buildBanana,
  buildBananaPlant,
  buildBannerFrames,
  buildBarrel,
  buildBarrelCactus,
  buildBat,
  buildBed,
  buildBench,
  buildBerries,
  buildBoar,
  buildBonfireFrames,
  buildBonfireUnlit,
  buildBootsIcon,
  buildBoulder,
  buildBow,
  buildBramble,
  buildBrazier,
  buildBread,
  buildBridgeKit,
  buildBrokenFence,
  buildBush,
  buildBushCut,
  buildCabbage,
  buildCairn,
  buildCampfireKit,
  buildCarrot,
  buildCaveMouth,
  buildCherries,
  buildChest,
  buildCinnamonBun,
  buildCloud,
  buildCoatIcon,
  buildCoconut,
  buildCoin,
  buildCoinPile,
  buildColumn,
  buildCooked,
  buildCreamPuff,
  buildCrocodilian,
  buildCropStages,
  buildCrown,
  buildDais,
  buildDeadTree,
  buildDeer,
  buildDivingBellIcon,
  buildDivingHelmet,
  buildDivingMask,
  buildDog,
  buildDogHeld,
  buildDragonPool,
  buildDressForm,
  buildFallenLog,
  buildFeather,
  buildFence,
  buildFern,
  buildFish,
  buildFishKind,
  buildFishPlate,
  buildFishShack,
  buildForge,
  buildFox,
  buildFramePack,
  buildFrog,
  buildFruitSeeds,
  buildFruitTree,
  buildGem,
  buildGlassStreak,
  buildGlowLantern,
  buildGlowcapIcon,
  buildGlowcaps,
  buildGoat,
  buildGoblet,
  buildGoldHeap,
  buildGoldNugget,
  buildGoldStatue,
  buildGrapple,
  buildHarvestBasket,
  buildHaversack,
  buildHearthFrames,
  buildHearthUnlit,
  buildHedgehog,
  buildHeldTorch,
  buildHeldWateringCan,
  buildHen,
  buildHide,
  buildHideFrame,
  buildHoardChest,
  buildHoneyCake,
  buildIceCrystal,
  buildIceCube,
  buildIceWall,
  buildIron,
  buildJavelina,
  buildJungleTree,
  buildKitBag,
  buildLadder,
  buildLadderIcon,
  buildLemon,
  buildLilyPad,
  buildLog,
  buildLogPile,
  buildLookout,
  buildLoomFrames,
  buildLooseRock,
  buildLure,
  buildLureKind,
  buildMangrove,
  buildMapPieceIcon,
  buildMeat,
  buildMenhir,
  buildMirror,
  buildNest,
  buildNoteIcon,
  buildNursery,
  buildOak,
  buildOrange,
  buildOre,
  buildOven,
  buildOwl,
  buildPalm,
  buildPeach,
  buildPear,
  buildPearl,
  buildPebble,
  buildPenguin,
  buildPickaxe,
  buildPickaxeFront,
  buildPie,
  buildPillar,
  buildPine,
  buildPineapple,
  buildPlank,
  buildPlanter,
  buildPlum,
  buildPlumCake,
  buildPocketVest,
  buildPost,
  buildPotato,
  buildPouch,
  buildPufferfish,
  buildRabbit,
  buildReeds,
  buildReefRock,
  buildRock,
  buildRod,
  buildRodIcon,
  buildRodSet,
  buildRodSocket,
  buildRoost,
  buildRope,
  buildRuinWall,
  buildSaddleIcon,
  buildSaguaro,
  buildSailIcon,
  buildSandCave,
  buildSandPillar,
  buildSatchel,
  buildScarecrow,
  buildScorpion,
  buildSeashell,
  buildSeedPacket,
  buildSheep,
  buildShield,
  buildShieldFront,
  buildShieldSide,
  buildShip,
  buildShipVertical,
  buildShipView,
  buildShopHouse,
  buildShopSign,
  buildShovel,
  buildSnake,
  buildSoil,
  buildSpear,
  buildSpecies,
  buildSphinx,
  buildSplitTree,
  buildStake,
  buildStalagmite,
  buildStall,
  buildStew,
  buildStoneCache,
  buildStool,
  buildString,
  buildStump,
  buildSwimFins,
  buildTable,
  buildTarget,
  buildTart,
  buildTent,
  buildTentIcon,
  buildThrone,
  buildTinkerIcon,
  buildToolBelt,
  buildTorMound,
  buildTorchFrames,
  buildTorchIcon,
  buildTorchUnlit,
  buildTurnip,
  buildUiIcons,
  buildUrn,
  buildVat,
  buildVineTree,
  buildVolcano,
  buildWallMap,
  buildWateringCan,
  buildWheat,
  buildWolf,
  buildWool,
  buildWorkbench,
  buildYarnBasket,
  clothGoods,
  drawBlaze,
  drawCraterEgg,
  drawJollyRoger,
  drawLonghouse,
  drawPlateFish,
  drawPoolEgg,
  drawPoolRipples,
  drawSignEmblem,
  drawSphinxEyes,
  drawStoneRune,
  drawWallCarving,
  ellipse,
  feastFood,
  garmentGoods,
  homeFood,
  leatherGoods,
  mirror,
  onAxis,
  px,
  rect,
  seedGoods,
  seedOf,
  shipAngle,
  sprite,
  woodGoods,
} from '../game.js';

export function def(key, o) {
  const img = o.img || o.frames[0];
  SPR[key] = { ox: Math.floor(img.width / 2), oy: img.height - 1, ...o };
}

export function buildSprites() {
  const house = sprite(80, 78, (g) => drawLonghouse(g, 80, 78, { axes: true, shield: true }));
  const houseB = sprite(80, 78, (g) => drawLonghouse(g, 80, 78, { shieldL: true }));
  const withRoof = ([roof, roofLight, roofDark, roofDeep], fn) => {
    const keep = { roof: PAL.roof, roofLight: PAL.roofLight, roofDark: PAL.roofDark, roofDeep: PAL.roofDeep };
    Object.assign(PAL, { roof, roofLight, roofDark, roofDeep });
    const c = fn();
    Object.assign(PAL, keep);
    return c;
  };
  const houseC = withRoof(['#c79a4a', '#e3bd6a', '#9a7232', '#6e4f22'], () =>
    sprite(80, 78, (g) => drawLonghouse(g, 80, 78, {})),
  );
  const houseD = withRoof(['#a8452f', '#cc6448', '#7f3020', '#5a2016'], () =>
    sprite(80, 78, (g) => drawLonghouse(g, 80, 78, { shield: true })),
  );
  const hall = sprite(144, 110, (g) =>
    drawLonghouse(g, 144, 110, {
      gableW: 76,
      doorW: 22,
      doorH: 28,
      openDoor: true,
      banner: true,
      windows: [16, 38, 96, 118],
      windowY: 74,
    }),
  );
  def('house', { img: house, foot: { w: 66, h: 14 }, door: { dx: 0, w: 12 } });
  def('houseB', { img: houseB, foot: { w: 66, h: 14 }, door: { dx: 0, w: 12 } });
  def('houseC', { img: houseC, foot: { w: 66, h: 14 }, door: { dx: 0, w: 12 } });
  def('houseD', { img: houseD, foot: { w: 66, h: 14 }, door: { dx: 0, w: 12 } });
  def('hall', { img: hall, foot: { w: 130, h: 20 }, door: { dx: 0, w: 22 } });
  def('forge', {
    img: buildForge(),
    foot: { w: 96, h: 14 },
    door: { dx: 18, w: 10 },
    light: { dx: -27, dy: -12, r: 34, color: '#ff8a2a' },
    after: (g, x, y, t) => {
      g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 13) * Math.sin(t * 7.3);
      rect(g, x - 50 + 16, y - 79 + 63, 15, 11, '#ffb23a');
      rect(g, x - 50 + 19, y - 79 + 67, 9, 6, '#fff0a0');
      g.globalAlpha = 1;
    },
  });
  def('stall', { img: buildStall(PAL.red, breadGoods), foot: { w: 64, h: 14 } });
  def('stallWeaver', { img: buildStall('#3d7d78', clothGoods), foot: { w: 64, h: 14 } });
  def('stallSeamstress', { img: buildStall('#d86a9a', garmentGoods), foot: { w: 64, h: 14 } });
  def('stallTanner', { img: buildStall('#7a4a26', leatherGoods), foot: { w: 64, h: 14 } });
  def('planter', { img: buildPlanter(), foot: { w: 26, h: 6 }, shadow: { rx: 14, ry: 2 } });
  // `stall` is how far the counter's middle sits from the sprite's
  const shop = (stripe, goods, left, roof) => {
    const img = roof ? withRoof(roof, () => buildShopHouse(stripe, goods, left)) : buildShopHouse(stripe, goods, left);
    return {
      img,
      foot: { w: SHOP_W - 6, h: 14 },
      door: { dx: left ? -SHOP_DOOR : SHOP_DOOR, w: 10 },
      stall: left ? SHOP_STALL : -SHOP_STALL,
    };
  };
  def('shopBaker', shop(PAL.red, breadGoods, false, ['#c79a4a', '#e3bd6a', '#9a7232', '#6e4f22']));
  def('shopWeaver', shop('#3d7d78', clothGoods, true));
  def('shopSeamstress', shop('#d86a9a', garmentGoods, false, ['#a8452f', '#cc6448', '#7f3020', '#5a2016']));
  def('shopTanner', shop('#7a4a26', leatherGoods, true, ['#c79a4a', '#e3bd6a', '#9a7232', '#6e4f22']));
  def('shopCarpenter', shop('#5a7a3a', woodGoods, false));
  def('shopGardener', shop('#5a8a32', seedGoods, false, ['#6a9a4a', '#8ab85e', '#4e7a36', '#36562a']));
  def('workbench', { img: buildWorkbench(), foot: { w: 26, h: 4 }, shadow: { rx: 14, ry: 2 } });
  def('oven', {
    img: buildOven(),
    foot: { w: 26, h: 7 },
    shadow: { rx: 14, ry: 3 },
    light: { dx: 0, dy: -8, r: 22, color: '#ff8a2a' },
  });
  const loom = buildLoomFrames();
  def('loom', {
    frames: loom,
    foot: { w: 24, h: 4 },
    pick: (t, o) => (o.active ? loom[Math.floor(t * 5) % 4] : loom[0]),
  });
  def('yarnBasket', { img: buildYarnBasket(), foot: { w: 14, h: 4 } });
  def('dressForm', { img: buildDressForm(), foot: { w: 10, h: 3 }, shadow: { rx: 6, ry: 2 } });
  def('hideFrame', { img: buildHideFrame(), foot: { w: 24, h: 4 } });
  def('vat', { img: buildVat(), foot: { w: 18, h: 5 }, shadow: { rx: 9, ry: 2 } });
  def('pine', { img: buildPine(false), foot: { w: 8, h: 5 }, shadow: { rx: 10, ry: 3 } });
  def('pine2', { img: buildPine(true), foot: { w: 8, h: 5 }, shadow: { rx: 10, ry: 3 } });
  def('oak', { img: buildOak(), foot: { w: 10, h: 5 }, shadow: { rx: 13, ry: 4 } });
  def('stump', { img: buildStump(6), foot: { w: 8, h: 4 }, shadow: { rx: 6, ry: 2 } });
  def('stumpOak', { img: buildStump(8), foot: { w: 10, h: 4 }, shadow: { rx: 7, ry: 2 } });
  def('stumpPalm', { img: buildStump(4), foot: { w: 6, h: 4 }, shadow: { rx: 5, ry: 2 } });
  SPR.axe = buildAxe();
  SPR.icon = {
    backpack: buildBackpack(),
    axe: SPR.axe,
    wood: buildLog(),
    apple: buildApple(),
    pear: buildPear(),
    banana: buildBanana(),
    pineapple: buildPineapple(),
    cherries: buildCherries(),
    plum: buildPlum(),
    peach: buildPeach(),
    orange: buildOrange(),
    lemon: buildLemon(),
    berries: buildBerries(),
    coconut: buildCoconut(),
    stone: buildPebble(),
    iceCube: buildIceCube(),
    wool: buildWool(),
    bow: buildBow(),
    shield: buildShield(),
    rod: buildRod(),
    fish: buildFish(),
    pickaxe: buildPickaxe(),
    iron: buildIron(),
    string: buildString(),
    cod: buildFishKind({
      body: '#9a8a56',
      belly: '#e4dcc0',
      fin: '#6e6238',
      len: 6,
      tall: 3,
      spots: [
        [6, 2],
        [9, 3],
        [11, 2],
        [8, 5],
      ],
    }),
    trout: buildFishKind({
      body: '#7a8a4a',
      belly: '#e8d8c0',
      fin: '#4e5a2e',
      len: 5,
      tall: 2.5,
      stripe: '#e07a8a',
      spots: [
        [5, 2],
        [8, 2],
        [10, 3],
      ],
    }),
    eel: buildFishKind({
      body: '#d8502a',
      belly: '#ffc040',
      fin: '#8a2a14',
      len: 8,
      tall: 1.6,
      spots: [
        [6, 1],
        [10, 1],
        [14, 1],
      ],
    }),
    cavefish: buildFishKind({ body: '#e8d4d4', belly: '#fff4f4', fin: '#c8a8b0', len: 4, tall: 2.5, eye: false }),
    goldenFish: buildFishKind({ body: '#f2c03a', belly: '#fff0a0', fin: '#c88a1a', len: 5, tall: 3, shine: '#ffffff' }),
    mackerel: buildFishKind({
      body: '#3e7a8a',
      belly: '#d8e8e8',
      fin: '#24505e',
      len: 6,
      tall: 2.5,
      spots: [
        [5, 1],
        [7, 2],
        [9, 1],
        [11, 2],
      ],
    }),
    pufferfish: buildPufferfish(),
    salmon: buildFishKind({
      body: '#a8a0a4',
      belly: '#f4a890',
      fin: '#6a6268',
      len: 7,
      tall: 3,
      spots: [
        [6, 2],
        [9, 2],
        [12, 3],
      ],
    }),
    anglerfish: buildAnglerfish(),
    emberKoi: buildFishKind({
      body: '#ff7a2a',
      belly: '#ffe0a0',
      fin: '#c83a14',
      len: 5,
      tall: 3,
      spots: [
        [5, 2],
        [8, 3],
        [10, 2],
      ],
      shine: '#fff0c0',
    }),
    crystalFish: buildFishKind({
      body: '#bfe8f4',
      belly: '#f4ffff',
      fin: '#7ac8e0',
      len: 5,
      tall: 2.5,
      shine: '#ffffff',
    }),
    arcticChar: buildFishKind({
      body: '#4e6470',
      belly: '#f0844e',
      fin: '#e85a3a',
      len: 6,
      tall: 2.5,
      spots: [
        [5, 2],
        [7, 3],
        [9, 2],
        [11, 3],
      ],
      spotColor: '#f4d8c8',
    }),
    frostPike: buildFishKind({
      body: '#7aa6bc',
      belly: '#eef8fc',
      fin: '#3e6a84',
      len: 9,
      tall: 2,
      spots: [
        [6, 2],
        [9, 2],
        [12, 2],
        [15, 2],
      ],
      spotColor: '#e0f4ff',
      shine: '#ffffff',
    }),
    glacierSturgeon: buildFishKind({
      body: '#4a6a82',
      belly: '#cfe2ee',
      fin: '#233a4c',
      len: 9,
      tall: 3,
      spots: [
        [4, 2],
        [7, 1],
        [10, 1],
        [13, 1],
        [16, 2],
        [6, 4],
        [11, 4],
      ],
      spotColor: '#e9f8ff',
      shine: '#bfe2f2',
    }),
    runeCarp: buildFishKind({
      body: '#8a7a4a',
      belly: '#d8c890',
      fin: '#5a5030',
      len: 6,
      tall: 3,
      spots: [
        [5, 2],
        [6, 3],
        [8, 2],
        [9, 3],
        [11, 2],
      ],
      spotColor: '#9fd2fa',
    }),
    veilfish: buildFishKind({
      body: '#c6d4f0',
      belly: '#f4f8ff',
      fin: '#a2b4e0',
      len: 6,
      tall: 2.5,
      spots: [
        [6, 2],
        [9, 3],
        [11, 2],
      ],
      spotColor: '#ffffff',
      shine: '#ffffff',
    }),
    featherLure: buildLureKind('feather'),
    spinner: buildLureKind('spinner'),
    glowLure: buildLureKind('glow'),
    goldenLure: buildLure(),
    bread: buildBread(),
    honeyCake: buildHoneyCake(),
    stew: buildStew(),
    applePie: buildPie(),
    berryPie: buildPie('#6a2f8a', true),
    plumCake: buildPlumCake(),
    cinnamonBun: buildCinnamonBun(),
    creamPuff: buildCreamPuff(),
    cherryTart: buildTart('#b01c34', '#ff8a9a', (g) => {
      for (const x of [4, 7]) px(g, x, 4, '#6a0a1a');
    }),
    lemonTart: buildTart('#f0d23a', '#fff8c0', (g) => ellipse(g, 5.5, 3, 1.4, 1, '#fff8ec')),
    arrow: buildArrowIcon(),
    feather: buildFeather(),
    torch: buildTorchIcon(),
    gold: buildGoldNugget(),
    mushroom: buildGlowcapIcon(),
    lure: buildLure(),
    sail: buildSailIcon(),
    silver: buildCoin(),
    goldCoin: buildCoin(['#b07a1e', '#f2c94a', '#fff6c8']),
    copper: buildCoin(['#7a3e1c', '#c97a42', '#f4c8a0']),
    meat: buildMeat(false),
    roast: buildMeat(true),
    hide: buildHide(),
    satchel: buildSatchel(),
    pouch: buildPouch(),
    toolBelt: buildToolBelt(),
    saddle: buildSaddleIcon(),
    haversack: buildHaversack(),
    pocketVest: buildPocketVest(),
    kitbag: buildKitBag(),
    harvestBasket: buildHarvestBasket(),
    framePack: buildFramePack(),
    divingMask: buildDivingMask(),
    swimFins: buildSwimFins(),
    divingHelmet: buildDivingHelmet(),
    glowLantern: buildGlowLantern(),
    divingBell: buildDivingBellIcon(),
    pearl: buildPearl({ P: '#f4eee4', w: '#ffffff', p: '#cfc4d8' }),
    deepPearl: buildPearl({ P: '#9fc0ff', w: '#ffffff', p: '#6a78d0' }),
    seashell: buildSeashell(),
    ruby: buildGem('#d8322a', '#ff7a6a', '#8a1a14'),
    emerald: buildGem('#2fae5a', '#7ae89a', '#1a6a34'),
    goblet: buildGoblet(),
    crown: buildCrown(),
    plank: buildPlank(),
    rope: buildRope(),
    ladder: buildLadderIcon(),
    bridge: buildBridgeKit(),
    lightningRod: buildRodIcon(),
    campfire: buildCampfireKit(),
    tent: buildTentIcon(),
    grapple: buildGrapple(),
    mapPiece: buildMapPieceIcon(),
    runeNote: buildNoteIcon(),
    furCoat: buildCoatIcon(COATS.furCoat),
    fireJacket: buildCoatIcon(COATS.fireJacket),
    woolCloak: buildCoatIcon(COATS.woolCloak),
    veilCloak: buildCoatIcon(COATS.veilCloak),
    boots: buildBootsIcon(),
    ...Object.fromEntries(
      Object.values(FURS).flatMap((f) => [
        [f.pelt, buildHide(f.body, f.mark)],
        [f.cloak, buildCoatIcon(COATS[f.cloak])],
      ]),
    ),
    ...Object.fromEntries(STRINGS.slice(1).map((id) => [id, buildString(DYES[id].yarn)])),
  };
  SPR.ui = { ...buildUiIcons(), tinker: buildTinkerIcon() };
  SPR.icon.grilledFish = buildCooked(SPR.icon.fish, 'rgba(214,140,50,0.45)', true);
  SPR.icon.bakedApple = buildCooked(SPR.icon.apple, 'rgba(110,40,10,0.45)', false);
  Object.assign(SPR.icon, {
    shovel: buildShovel(),
    wateringCan: buildWateringCan(),
    carrot: buildCarrot(),
    potato: buildPotato(),
    turnip: buildTurnip(),
    cabbage: buildCabbage(),
    wheat: buildWheat(),
    ...Object.fromEntries(
      Object.entries(CROPS).map(([id, c]) => [
        seedOf(id),
        c.fruit ? buildFruitSeeds(c.color, c.pip) : buildSeedPacket(c),
      ]),
    ),
  });
  SPR.soil = [false, true].map((wet) => Array.from({ length: 16 }, (_, open) => buildSoil(wet, open)));
  SPR.crop = Object.fromEntries(Object.entries(CROPS).map(([id, c]) => [id, buildCropStages(c)]));
  SPR.held = {
    axe: SPR.axe,
    torch: [buildHeldTorch(0), buildHeldTorch(1)],
    wateringCan: [buildHeldWateringCan(0), buildHeldWateringCan(1), buildHeldWateringCan(2)],
  };
  def('ore', { img: buildOre(false), foot: { w: 18, h: 6 }, shadow: { rx: 11, ry: 3 } });
  def('oreSpent', { img: buildOre(true) });
  def('goldOre', {
    img: buildOre(false, 'gold'),
    foot: { w: 18, h: 6 },
    shadow: { rx: 11, ry: 3 },
    light: { dx: 0, dy: -8, r: 10, color: '#f2c94a' },
  });
  def('goldOreSpent', { img: buildOre(true, 'gold') });
  def('caveMouth', { img: buildCaveMouth(), foot: { w: 52, h: 10 }, door: { dx: 0, w: 14 } });
  def('sandCave', { img: buildSandCave(), foot: { w: 120, h: 16 }, door: { dx: 0, w: 14 } });
  def('sphinx', {
    img: buildSphinx(),
    foot: { w: 48, h: 16 },
    shadow: { rx: 26, ry: 4 },
    after: (g, x, y, t, o) => drawSphinxEyes(g, x, y, t, o),
  });
  const brazier = [0, 1, 2].map((f) => buildBrazier(f));
  const brazierOut = buildBrazier(0, false);
  def('brazier', {
    frames: brazier,
    pick: (t, o) => (o.out ? brazierOut : brazier[Math.floor(t * 8 + o.phase) % brazier.length]),
    fps: 8,
    foot: { w: 8, h: 4 },
    shadow: { rx: 5, ry: 2 },
    light: { dx: 0, dy: -14, r: 40, color: '#ffb040' },
  });
  def('sandPillar', { img: buildSandPillar(), foot: { w: 12, h: 6 }, shadow: { rx: 9, ry: 3 } });
  for (let v = 0; v < 2; v++) def(`urn-${v}`, { img: buildUrn(v), foot: { w: 8, h: 4 }, shadow: { rx: 5, ry: 2 } });
  def('coinPile', { img: buildCoinPile(), light: { dx: 0, dy: -4, r: 10, color: '#dfe6f0' } });
  def('goldHeap', { img: buildGoldHeap(), light: { dx: 0, dy: -6, r: 16, color: '#f2c94a' } });
  def('hoardChest', { img: buildHoardChest(false), foot: { w: 18, h: 6 }, shadow: { rx: 10, ry: 2 } });
  def('hoardChestOpen', { img: buildHoardChest(true), foot: { w: 18, h: 6 }, shadow: { rx: 10, ry: 2 } });
  def('goldStatue', {
    img: buildGoldStatue(),
    foot: { w: 16, h: 6 },
    shadow: { rx: 9, ry: 2 },
    light: { dx: 0, dy: -16, r: 18, color: '#ffd76a' },
  });
  const dais = buildDais();
  def('dais', { img: dais, oy: dais.height - 4 });
  def('bramble', { img: buildBramble(), foot: { w: 20, h: 9 }, shadow: { rx: 10, ry: 3 } });
  def('brambleCut', { img: buildBramble('cut') });
  def('brambleBurnt', { img: buildBramble('burnt') });
  def('fallenLog', { img: buildFallenLog(), foot: { w: 14, h: 36 }, oy: 41 });
  def('looseRock', { img: buildLooseRock(), foot: { w: 20, h: 8 }, shadow: { rx: 12, ry: 3 } });
  def('stoneCache', { img: buildStoneCache(false), foot: { w: 44, h: 12 } });
  def('stoneCacheEmpty', { img: buildStoneCache(true), foot: { w: 44, h: 12 } });
  for (const n of [1, 2]) def(`ladder${n}`, { img: buildLadder(n * TILE) });
  def('glowcaps', { img: buildGlowcaps(false), light: { dx: 0, dy: -6, r: 20, color: '#5affd8' } });
  def('glowcapsPicked', { img: buildGlowcaps(true) });
  for (let v = 0; v < 3; v++)
    def(`stalagmite-${v}`, { img: buildStalagmite(v + 1), foot: { w: 8, h: 4 }, shadow: { rx: 6, ry: 2 } });
  SPR.hen = buildHen();
  SPR.wild = {
    deer: buildDeer(false),
    stag: buildDeer(true),
    boar: buildBoar(),
    rabbit: buildRabbit(),
    goat: buildGoat(),
    frog: buildFrog(),
    snake: buildSnake(),
    fox: buildFox({ fur: '#d8642a', light: '#f4e6d0', legs: '#3a2414' }),
    arcticFox: buildFox({ fur: '#f4f4f8', light: '#ffffff', legs: '#9aa4b8' }),
    hedgehog: buildHedgehog(),
    badger: buildBadger(),
    wolf: buildWolf(),
    owl: buildOwl(),
    bat: buildBat(),
    penguin: buildPenguin(),
    scorpion: buildScorpion(),
    javelina: buildJavelina(),
    crocodile: buildCrocodilian({
      len: 40,
      thick: 3,
      snout: 9,
      slim: 1,
      skin: '#6f7d3c',
      dark: '#454f24',
      belly: '#cfc48e',
      light: '#8f9a52',
    }),
    saltie: buildCrocodilian({
      len: 50,
      thick: 4,
      snout: 11,
      slim: 1,
      skin: '#59633f',
      dark: '#353d26',
      belly: '#ddd3a8',
      light: '#79855a',
    }),
    dwarfCroc: buildCrocodilian({
      len: 26,
      thick: 2,
      snout: 4,
      slim: 1,
      skin: '#3f3b2e',
      dark: '#24221a',
      belly: '#c8b070',
      light: '#5c5844',
      eye: '#c88a3a',
    }),
    gharial: buildCrocodilian({
      len: 46,
      thick: 3,
      snout: 15,
      slim: 0,
      abrupt: true,
      knob: true,
      skin: '#7d8a6e',
      dark: '#535e48',
      belly: '#d8dcc0',
      light: '#a0ac90',
    }),
  };
  SPR.heldFront = {
    axe: buildAxeFront(),
    pickaxe: buildPickaxeFront(),
    shield: buildShieldFront(),
    spear: buildSpear(),
  };
  SPR.heldSide = { shield: buildShieldSide() };
  def('bushCut', { img: buildBushCut() });
  def('fenceHBroken', { img: buildBrokenFence(false) });
  def('fenceVBroken', { img: buildBrokenFence(true) });
  def('bed', { img: buildBed('#3d6ca3'), foot: { w: 22, h: 27 } });
  const hearth = buildHearthFrames();
  const hearthOut = buildHearthUnlit();
  def('hearth', {
    frames: hearth,
    pick: (t, o) => (o.out ? hearthOut : hearth[Math.floor(t * 7 + o.phase) % hearth.length]),
    fps: 7,
    foot: { w: 32, h: 6 },
    light: { dx: 0, dy: -8, r: 52, color: '#ff9a3a' },
  });
  def('table', { img: buildTable(32, homeFood), foot: { w: 28, h: 9 }, shadow: { rx: 15, ry: 3 } });
  // the player's own table, cleared for Mom's stew
  def('bareTable', { img: buildTable(32, () => {}), foot: { w: 28, h: 9 }, shadow: { rx: 15, ry: 3 } });
  def('longTable', { img: buildTable(66, feastFood), foot: { w: 62, h: 9 }, shadow: { rx: 31, ry: 3 } });
  def('stool', { img: buildStool(), foot: { w: 8, h: 3 } });
  def('bench', { img: buildBench(), foot: { w: 32, h: 3 } });
  def('chest', { img: buildChest(), foot: { w: 16, h: 6 } });
  def('chestOpen', { img: buildChest(true), foot: { w: 16, h: 6 } });
  def('throne', { img: buildThrone(), foot: { w: 22, h: 8 } });
  def('backpack', { img: SPR.icon.backpack, shadow: { rx: 5, ry: 2 } });
  def('toolBelt', { img: SPR.icon.toolBelt, shadow: { rx: 7, ry: 2 } });
  const wallMap = buildWallMap();
  def('wallMap', { img: wallMap, oy: wallMap.height + 3 });
  const glass = buildMirror();
  def('mirror', { img: glass, oy: glass.height + 3 });
  def('bushPink', { img: buildBush('#f25c9a'), foot: { w: 12, h: 4 } });
  def('bushYellow', { img: buildBush('#f7d046'), foot: { w: 12, h: 4 } });
  def('rock', { img: buildRock(true) });
  def('stone', { img: buildRock(false), foot: { w: 10, h: 4 } });
  def('barrel', { img: buildBarrel(), foot: { w: 12, h: 6 }, shadow: { rx: 6, ry: 2 } });
  def('shopSign', {
    img: buildShopSign(),
    foot: { w: 20, h: 3 },
    shadow: { rx: 10, ry: 2 },
    after: (g, x, y, t, o) => drawSignEmblem(g, x, y, o),
  });
  def('fishShack', {
    img: buildFishShack(),
    foot: { w: 46, h: 12 },
    shadow: { rx: 26, ry: 4 },
    door: { dx: 10, w: 10 },
  });
  def('fenceH', { img: buildFence(false), foot: { w: 16, h: 4 } });
  def('fenceV', { img: buildFence(true), foot: { w: 4, h: 16 } });
  def('post', { img: buildPost(), foot: { w: 4, h: 4 } });
  def('anvil', { img: buildAnvil(), foot: { w: 14, h: 5 } });
  def('target', { img: buildTarget(), foot: { w: 14, h: 4 }, shadow: { rx: 8, ry: 2 } });
  const pillar = buildPillar();
  def('pillarL', { img: pillar, foot: { w: 16, h: 6 } });
  def('pillarR', { img: mirror(pillar), foot: { w: 16, h: 6 } });
  def('bannerRed', { frames: buildBannerFrames(PAL.red), fps: 3, foot: { w: 4, h: 3 } });
  def('bannerBlue', { frames: buildBannerFrames(PAL.blue), fps: 3, foot: { w: 4, h: 3 } });
  const torch = buildTorchFrames();
  const torchOut = buildTorchUnlit();
  def('torch', {
    frames: torch,
    pick: (t, o) => (o.out ? torchOut : torch[Math.floor(t * 9 + o.phase) % torch.length]),
    fps: 9,
    foot: { w: 4, h: 3 },
    light: { dx: 0, dy: -22, r: 28, color: '#ffa040' },
  });
  const bonfire = buildBonfireFrames();
  const bonfireOut = buildBonfireUnlit();
  def('bonfire', {
    frames: bonfire,
    pick: (t, o) => (o.out ? bonfireOut : bonfire[Math.floor(t * 10 + o.phase) % bonfire.length]),
    fps: 10,
    foot: { w: 28, h: 9 },
    light: { dx: 0, dy: -10, r: 72, color: '#ff9a3a' },
    after: (g, x, y, t, o) => !o.out && drawBlaze(g, x, y, t, o),
  });
  def('campfire', {
    frames: bonfire,
    fps: 10,
    foot: { w: 28, h: 9 },
    light: { dx: 0, dy: -10, r: 60, color: '#ff9a3a' },
    after: (g, x, y, t, o) => drawBlaze(g, x, y, t, o),
  });
  def('tent', { img: buildTent(), foot: { w: 30, h: 10 }, shadow: { rx: 19, ry: 4 } });
  SPR.flyDragon = {};
  SPR.flyDragonSaddled = {};
  SPR.heldEgg = {};
  SPR.babyDragon = {};
  for (const [id, pal] of Object.entries(DRAGON_SPECIES)) buildSpecies(id, pal);
  SPR.clouds = [1, 2, 3, 4].map(buildCloud);

  const palm = buildPalm();
  const bare = buildPalm(false);
  def('palm', { img: palm, pick: (t, o) => (o.shaken ? bare : palm), foot: { w: 6, h: 4 }, shadow: { rx: 9, ry: 3 } });
  for (const kind of Object.keys(FRUIT_LOOK)) {
    const [full, picked] = [buildFruitTree(kind), buildFruitTree(kind, false)];
    def(`${kind}Tree`, {
      img: full,
      pick: (t, o) => (o.shaken ? picked : full),
      foot: { w: 8, h: 5 },
      shadow: { rx: 11, ry: 3 },
    });
  }
  const [bananas, bananaBare] = [buildBananaPlant(), buildBananaPlant(false)];
  def('bananaTree', {
    img: bananas,
    pick: (t, o) => (o.shaken ? bananaBare : bananas),
    foot: { w: 6, h: 4 },
    shadow: { rx: 9, ry: 3 },
  });
  def('menhir', {
    img: buildMenhir(),
    foot: { w: 10, h: 5 },
    shadow: { rx: 6, ry: 2 },
    light: { dx: 0, dy: -14, r: 14, color: '#6fb6ff' },
    after: (g, x, y, t, o) => drawStoneRune(g, x, y, t, o),
  });
  const altar = buildAltar(false);
  const altarOpen = buildAltar(true);
  def('altar', { img: altar, oy: altar.height - 4, pick: (t, o) => (o.open ? altarOpen : altar) });
  for (let v = 0; v < 3; v++) def(`reef-${v}`, { frames: [buildReefRock(v, false), buildReefRock(v, true)], fps: 0.8 });
  def('volcano', {
    img: buildVolcano(),
    light: { dx: 0, dy: -96, r: 40, color: '#ff6a1a' },
    after: (g, x, y) => drawCraterEgg(g, x, y),
  });
  // drawn as part of the volcano; this is just its doorway
  def('fireCaveMouth', {
    img: sprite(1, 1, () => {}),
    foot: { w: 30, h: 6 },
    door: { dx: 0, w: 14 },
    light: { dx: 0, dy: -4, r: 18, color: '#ff6a1a' },
  });
  def('lavaPool', {
    img: sprite(1, 1, () => {}),
    light: { dx: 0, dy: 0, r: 56, color: '#ff6a1a' },
    after: (g, x, y) => drawPoolEgg(g, x, y),
  });
  def('snowPine', { img: buildPine(true, true), foot: { w: 8, h: 5 }, shadow: { rx: 10, ry: 3 } });
  def('jungleTree', { img: buildJungleTree(), foot: { w: 10, h: 5 }, shadow: { rx: 14, ry: 4 } });
  const vines = [0, 1, 2].map(buildVineTree);
  def('vineTree', { img: vines[0], pick: (t, o) => vines[o.variant || 0], foot: { w: 16, h: 16 }, fade: true });
  def('fern', { img: buildFern(), foot: { w: 10, h: 3 } });
  def('boulder', { img: buildBoulder('grey'), foot: { w: 24, h: 8 }, shadow: { rx: 13, ry: 3 } });
  def('boulderSnow', { img: buildBoulder('snow'), foot: { w: 24, h: 8 }, shadow: { rx: 13, ry: 3 } });
  def('boulderDark', { img: buildBoulder('dark'), foot: { w: 24, h: 8 }, shadow: { rx: 13, ry: 3 } });
  def('deadTree', { img: buildDeadTree(), foot: { w: 6, h: 4 }, shadow: { rx: 8, ry: 2 } });
  def('deadSnag', {
    img: buildDeadTree('#8a8270', '#aaa290', '#5f7a3a'),
    foot: { w: 6, h: 4 },
    shadow: { rx: 8, ry: 2 },
  });
  def('mangrove', { img: buildMangrove(), foot: { w: 12, h: 4 }, shadow: { rx: 15, ry: 3 } });
  const reeds = [0, 1, 2].map(buildReeds);
  def('reeds', { img: reeds[0], pick: (t, o) => reeds[o.variant || 0] });
  const pads = [buildLilyPad(false), buildLilyPad(true)];
  def('lilyPad', { img: pads[0], pick: (t, o) => pads[o.variant || 0], flat: true });
  def('column', { img: buildColumn(), foot: { w: 12, h: 5 }, shadow: { rx: 7, ry: 2 } });
  def('cactus', { img: buildSaguaro(false), foot: { w: 6, h: 4 }, shadow: { rx: 7, ry: 2 } });
  def('cactusTall', { img: buildSaguaro(true), foot: { w: 6, h: 4 }, shadow: { rx: 7, ry: 2 } });
  def('barrelCactus', { img: buildBarrelCactus(), foot: { w: 8, h: 4 }, shadow: { rx: 6, ry: 2 } });
  // flat things lie on the ground under everything else, whichever side of them it stands
  const mound = buildTorMound();
  def('torMound', { img: mound, oy: 17, flat: true });
  def('rodSocket', { img: buildRodSocket(), oy: 6, flat: true });
  def('lightningRodSet', { img: buildRodSet(), foot: { w: 5, h: 3 }, shadow: { rx: 3, ry: 1 } });
  const streak = buildGlassStreak();
  def('glassStreak', { img: streak, ox: 6, oy: 7, flat: true });
  def('splitTree', { img: buildSplitTree(), foot: { w: 8, h: 4 }, shadow: { rx: 9, ry: 3 } });
  def('lookout', { img: buildLookout(), foot: { w: 28, h: 7 }, shadow: { rx: 16, ry: 3 } });
  def('ruinWall', {
    img: buildRuinWall(),
    foot: { w: 32, h: 6 },
    after: (g, x, y, t, o) => drawWallCarving(g, x, y, t, o),
  });
  const nest = buildNest();
  def('nest', { img: nest, oy: nest.height - 4 });
  def('cairn', { img: buildCairn(), foot: { w: 10, h: 4 }, shadow: { rx: 7, ry: 2 } });
  const roost = buildRoost();
  def('roost', { img: roost, oy: 63, foot: { w: 112, h: 10 } });
  def('stake', { img: buildStake(), foot: { w: 4, h: 3 } });
  def('nursery', { img: buildNursery(), oy: 42, foot: { w: 68, h: 8 } });
  def('fishPlate', {
    img: buildFishPlate(),
    oy: 9,
    foot: { w: 26, h: 5 },
    after: (g, x, y, t, o) => drawPlateFish(g, x, y, o),
  });
  def('dragonPool', {
    frames: [0, 1, 2].map(buildDragonPool),
    fps: 1.5,
    oy: 18,
    foot: { w: 34, h: 12 },
    after: (g, x, y, t, o) => drawPoolRipples(g, x, y, o),
  });
  def('logPile', { img: buildLogPile(), foot: { w: 30, h: 6 }, shadow: { rx: 16, ry: 3 } });
  // out in the snow a crystal is just ice; down in the ice cave the same crystals give the only light
  const crystal = buildIceCrystal();
  def('iceCrystal', { img: crystal, foot: { w: 14, h: 4 } });
  def('caveCrystal', { img: crystal, foot: { w: 14, h: 4 }, light: { dx: 0, dy: -12, r: 16, color: '#9fdcff' } });
  def('iceWall', { img: buildIceWall(), foot: { w: 16, h: 9 } });
  def('iceWallMelting', { img: buildIceWall(true) });
  def('scarecrow', { img: buildScarecrow(), foot: { w: 4, h: 3 } });
  SPR.sheep = buildSheep();
  SPR.dog = buildDog();
  SPR.dogHeld = buildDogHeld();

  // The sail stripes are PAL.red and PAL.cream, so swapping those repaints the whole ship. `mark` paints something
  // on each view's sail, before the left-facing ones are mirrored from the right.
  const shipDirs = ([red, cream], mark) => {
    const keep = { red: PAL.red, cream: PAL.cream };
    Object.assign(PAL, { red, cream });
    const side = buildShip();
    const down = buildShipVertical(true);
    const up = buildShipVertical(false);
    const turns = Object.fromEntries(Object.entries(SHIP_TURNS).map(([view, a]) => [view, buildShipView(a)]));
    if (mark)
      for (const [img, view] of [
        [side, 'side'],
        [down, 'down'],
        [up, 'up'],
        ...Object.entries(turns).map(([v, img]) => [img, v]),
      ])
        mark(img.getContext('2d'), view);
    const { ne, se } = turns;
    // seat = where the rider's waist meets the gunwale
    const dirs = {
      right: { img: side, ox: 52, oy: 80, seat: [30, 62] },
      left: { img: mirror(side), ox: 52, oy: 80, seat: [74, 62] },
      down: { img: down, ox: 32, oy: 86, seat: [32, 69] },
      up: { img: up, ox: 32, oy: 86, seat: [32, 73] },
      ne: { img: ne, ox: 52, oy: 88, seat: [44, 69] },
      nw: { img: mirror(ne), ox: 52, oy: 88, seat: [60, 69] },
      se: { img: se, ox: 52, oy: 88, seat: [60, 69] },
      sw: { img: mirror(se), ox: 52, oy: 88, seat: [44, 69] },
    };
    for (const [view, flip] of SHIP_MIRRORS) {
      const seat = [52 + Math.sign(SHIP_TURNS[view]) * 8, 69];
      dirs[view] = { img: turns[view], ox: 52, oy: 88, seat };
      dirs[flip] = { img: mirror(turns[view]), ox: 52, oy: 88, seat: [104 - seat[0], seat[1]] };
    }
    Object.assign(PAL, keep);
    return dirs;
  };
  const dirs = shipDirs([PAL.red, PAL.cream]);
  SPR.plainSail = dirs;
  SPR.silkSail = shipDirs(['#3d6ca3', '#f4efe2']);
  def('ship', {
    img: dirs.right.img,
    bob: 1.5,
    dirs,
    after: (g, x, y, t, o) => {
      const w = 3 + Math.round(Math.sin(t * 2) * 2);
      g.globalAlpha = 0.6;
      const f = o.facing || o.dir;
      if (!onAxis(f)) {
        // the near waterline climbs toward the far end of the hull
        const a = shipAngle(f);
        const c = Math.abs(Math.cos(a));
        const s = Math.sin(a) * Math.sign(Math.cos(a));
        for (let i = -2; i <= 2; i++)
          rect(g, x + Math.round(i * 18.4 * c) - 5, y - 11 + Math.round(s * i * 9.9), 10, 1, '#9fd2fa');
        rect(g, x - Math.round(56 * c) - w, y - 13 + Math.round(s * 22.6), 8 + w, 1, PAL.foam);
        rect(g, x + Math.round(48 * c), y - 13 - Math.round(s * 22.6), 8 + w, 1, PAL.foam);
      } else if (f === 'up' || f === 'down') {
        rect(g, x - 20 - w, y + 2, 8 + w, 1, PAL.foam);
        rect(g, x + 12, y + 2, 8 + w, 1, PAL.foam);
        rect(g, x - 12, y + 4, 24, 1, '#9fd2fa');
      } else {
        rect(g, x - 46 - w, y + 3, 10 + w, 1, PAL.foam);
        rect(g, x + 36, y + 3, 10 + w, 1, PAL.foam);
        rect(g, x - 30, y + 5, 60, 1, '#9fd2fa');
      }
      g.globalAlpha = 1;
    },
  });
  def('merchantShip', { ...SPR.ship, dirs: shipDirs(['#2f7d5a', '#e8c860']) });
  SPR.merchantShip.img = SPR.merchantShip.dirs.right.img;
  def('pirateShip', { ...SPR.ship, dirs: shipDirs(['#18161c', '#222026'], drawJollyRoger) });
  SPR.pirateShip.img = SPR.pirateShip.dirs.right.img;
}
