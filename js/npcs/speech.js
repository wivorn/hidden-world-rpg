// What NPCs say: their speech bubbles (npcSay), tips and lines in turn, hearing what the player says and replying or
// reacting, commanding a dragon by name, and how they react to someone unseen under the veil cloak.

import {
  BOWS,
  EAT_WORDS,
  FISH_IDS,
  GHOST_WISE,
  GROWN,
  HUNT_WORDS,
  ITEMS,
  Sfx,
  TOPIC_EMOTES,
  VOICES,
  addresses,
  askCraft,
  askToEat,
  askToHunt,
  bag,
  bubbleLayer,
  carriedOut,
  chatTopic,
  dog,
  dragons,
  earshot,
  eggLine,
  faceToward,
  festivalLines,
  fisherTip,
  ghostReply,
  has,
  hasMap,
  haveOf,
  hearsNpc,
  held,
  inNightHome,
  isNight,
  keeper,
  kindsCaught,
  learnFrom,
  mom,
  move,
  muse,
  npcReply,
  npcs,
  packSize,
  player,
  raiseBubble,
  rand,
  recallLine,
  recipeFor,
  replyAsMom,
  riding,
  roostChat,
  sameSpace,
  seamstressHears,
  setFollower,
  setStoryFlag,
  shipObj,
  sphinxHears,
  spinWool,
  startStew,
  state,
  stats,
  story,
  storyHeard,
  teachHears,
  touchWords,
  tradeTalk,
  unseen,
  updateCraft,
  updatePassenger,
  upgrades,
  warmLine,
  welcomeGift,
} from '../game.js';

// What the player has in hand, which shows while they don't.
function floatingThing() {
  if (dog.state === 'carried') return 'dog';
  if (state.carried) return 'egg';
  const item = carriedOut();
  return item && ITEMS[item].name.toLowerCase();
}

// A voice from nowhere: they look all about for whoever spoke, and the one spoken to says so.
let ghostHinted = false;
export function spook(n, reply) {
  Object.assign(n, { lookT: 1.6, emote: 'question', emoteT: 1.8 });
  if (!reply) return;
  const thing = floatingThing();
  npcSay(n, thing ? ghostReply(n.look.id, 'float').replace('{thing}', thing) : ghostReply(n.look.id, 'voice'));
  if (ghostHinted) return;
  ghostHinted = true;
  muse("Nobody can see me in this cloak. I'd have to take it off to really talk to anyone.");
}

// "Boo!" from nowhere sends villagers running, all but the few who know better; in plain sight it's just a laugh.
function booed(n, reply) {
  faceToward(n, player.x - n.x, player.y - n.y);
  if (!unseen()) {
    Object.assign(n, { emote: 'smile', emoteT: 1.8 });
    if (reply) npcSay(n, ghostReply(n.look.id, 'booSeen'));
    return;
  }
  const wise = GHOST_WISE.has(n.look.id);
  Object.assign(n, { emote: wise ? 'dots' : 'exclaim', emoteT: 1.8, jumpT: wise ? -1 : 0 });
  if (!wise && !n.fixed && !n.stays) n.fleeT = 2.4;
  if (reply) npcSay(n, ghostReply(n.look.id, 'boo'));
}

// Walking into someone who can't see you.
export function bumped(n) {
  faceToward(n, player.x - n.x, player.y - n.y);
  Object.assign(n, { bumpT: 5, jumpT: 0, emote: 'exclaim', emoteT: 1.8 });
  npcSay(n, ghostReply(n.look.id, 'bump'));
}

// A tip some villagers give on every other word until the player has acted on it.
const TIPS = {
  chief: {
    needed: () => !hasMap(),
    text: "There's an old sea map on the wall of the great hall, {name}. Take it, you'll need it out on the water. Press M to read it.",
  },
  archer: {
    needed: () => !has('bow'),
    text: "Want a bow of your own? Take some wool to the weaver and she'll spin you string. Then bring the smith 1 wood and 1 string.",
  },
  baker: {
    needed: () => !stats.cooked,
    text: 'Caught a fish, {name}? Hold it over a fire and grill it. Apples bake nicely too. A hot meal puts a spring in your step!',
  },
  weaver: {
    needed: () => (!has('bow') && !haveOf('string')) || (has('backpack') && !has('haversack') && (bag.wool || 0) >= 2),
    text: () =>
      !has('bow') && !haveOf('string')
        ? "Got any wool, dear? Bring it to me and I'll spin it into string. The shepherd has plenty, if you lend him a hand."
        : "That's good wool you're carrying, dear. Bring me 4 wool and 2 string and ask for a haversack. Room for two more things.",
  },
  fisher: {
    needed: () => eelsWanted() || (has('fishLog') && kindsCaught() < FISH_IDS.length),
    text: () =>
      eelsWanted()
        ? 'Need fire eels, {name}? They only bite in hot water. Sail up to the fire mountain, due north, and cast where the sea steams. Or try the hot spring up the east stairs from the square. Tap F fast when one bites!'
        : fisherTip(),
  },
  tanner: {
    needed: () =>
      needsSaddle() || (has('backpack') && (!has('toolBelt') || (has('hide') && (!has('pouch') || !has('kitbag'))))),
    text: () =>
      needsSaddle()
        ? "Grown yourself a dragon, have you? You'll want a saddle before you climb on. Bring me 3 hides and ask for one."
        : !has('toolBelt')
          ? "Pack filling up, {name}? Bring me two hides and I'll make you a tool belt with four pouches on it. Deer and boar in the south woods give hides."
          : !has('pouch')
            ? "That's a fine hide you've got! Bring me two and I'll stitch you a hunter's pouch. Room for two more things in your pack."
            : 'Still short of room? Bring me 4 hides and 2 string and ask for a kit bag. Two more things, slung over your shoulder.',
  },
  seamstress: {
    needed: () => has('backpack') && (!keeper('cold') || !has('fireJacket') || (!has('pocketVest') && packCramped())),
    text: () =>
      !has('pocketVest') && packCramped()
        ? 'Bursting at the seams, that pack! Bring me 1 hide, 2 wool and 1 string and ask for a pocket vest. Room for two more things.'
        : !keeper('cold')
          ? "Going out to the frozen isle in that tunic, {name}? You'd freeze solid! Bring me 4 hides and 2 wool and I'll sew you a thick fur coat."
          : 'Near the fire mountain the very air burns. Bring me 2 fire eels and 2 wool for a fireproof jacket. Eels love hot water, even the hot spring.',
  },
  carpenter: {
    needed: () => has('bow') && upgrades.bow < BOWS.length - 1,
    text: () =>
      upgrades.bow
        ? 'That longbow could go farther yet. Bring me 2 hides, 1 iron and 1 string and ask for a horn bow.'
        : "A bow, eh? Bring me 3 wood and 1 string and ask for a longbow. It'll shoot half as far again.",
  },
  gardener: {
    needed: () => !stats.harvested,
    text: () =>
      !has('shovel')
        ? 'Want to grow your own, {name}? Get a shovel from the smith and dig a patch in the fields by the scarecrows. Then come back for seeds!'
        : !has('wateringCan')
          ? 'Seeds want water, {name}. One of my watering cans will see them right. Water them once a day.'
          : 'Hold a seed out of your backpack and press X beside your patch to plant it. Water it each day, and a rainbow, they say, ripens anything at once.',
  },
  smith: {
    needed: () => has('pickaxe') && !has('torch') && !stats.caves,
    text: "Heard of the ice cave on the frozen isle? Ice all round the mouth and black as pitch inside. Bring me 1 wood and 1 wool and I'll make you a torch.",
  },
};

const packCramped = () => held().length >= packSize() - 1;
// Once the hermit or the seamstress has said a fireproof jacket is needed, until there are eels enough for one.
const eelsWanted = () => !has('fireJacket') && (bag.eel || 0) < 2 && (story.hermitEgg || story.jacketAsked);
const needsSaddle = () => !has('saddle') && dragons.some((d) => d.stage === GROWN && !d.saddled);

// `text` may be a function, for tips that change as the player gets on.
export function tipLine(n) {
  const tip = TIPS[n.look.id];
  if (!tip || !tip.needed() || (n.tipTold = (n.tipTold || 0) + 1) % 2 === 0) return null;
  return typeof tip.text === 'function' ? tip.text() : tip.text;
}

// Off-duty night dialogue for villagers relaxing indoors at home (no quest or work talk after hours).
const NIGHT_HOME_LINES = {
  smith: [
    'Even a smith has to put the hammer down sometime, {lad}. Come back to the anvil in the morning.',
    'Nothing beats kicking your boots off after a long day over hot coals.',
    "My shoulders are stiff as iron tonight. Good thing the bed's close.",
    "Quiet in here without the ring of the hammer, isn't it? Almost too quiet.",
  ],
  baker: [
    "Come in out of the night air, dear! The kitchen's all swept and quiet.",
    "I've got flour in my hair again, haven't I? Always do by bedtime.",
    'Sit by the hearth a moment if you like — no rush at this hour.',
    'A cup of warm milk and straight to bed for me. Morning comes early!',
  ],
  weaver: [
    'Ah, {name}! Lovely to have company by the fire, even at this late hour.',
    'Resting my hands tonight — clacking the shuttle all day makes the fingers ache.',
    "Isn't the village peaceful once the square empties out?",
    'I was just about to turn in, dear. Sleep well tonight!',
  ],
  seamstress: [
    'Evening, dear! Just resting my eyes by the hearth — no stitching after dark.',
    'A soft quilt and a warm fire... my favourite part of the day.',
    'Out visiting so late, {name}? Mind you get some sleep too!',
    'All my needles are tucked away till sunrise. Sit and warm up if you like.',
  ],
  tanner: [
    "Come on in, {lad}. At least the house doesn't smell like the tanning vat!",
    "Aching back, warm fire, soft bed. That's all I'm after tonight.",
    'Had a good soak in the hot spring earlier — nearly put me right to sleep.',
    'Shop talk can wait till dawn, {lad}. Take it easy tonight.',
  ],
  carpenter: [
    "Pull up a stool, {lad}, just don't expect any sawing at this hour!",
    'Still shaking sawdust out of my beard from this afternoon.',
    'A quiet house and a crackling hearth — beats the sound of a saw any night.',
    "We'll talk timber in the morning. Rest your legs for now.",
  ],
  gardener: [
    "Evening, {name}! The soil's resting, and so am I.",
    "Dirt under my fingernails again — a gardener's badge of honour!",
    'The cottage gets so cosy when the evening wind picks up outside.',
    "Get some good rest tonight, dear. Morning's best for everything.",
  ],
  fisher: [
    "Ahoy, {name}! Come in out of the sea breeze — the shack's small, but it's warm.",
    'Listen to the waves tapping on the beach out there. Puts me right to sleep.',
    'No tall fish tales tonight — just stretching my sea legs by the fire.',
    'Early tide tomorrow, {lad}. Best we both get some shut-eye.',
  ],
  kid: [
    "I'm not tired! ...*yawn* Okay, maybe a tiny bit.",
    "Mom says I have to stay inside till morning, so I'm practising quiet cartwheels!",
    'Do you think dragons snore when they sleep? I bet they snore sparks!',
    "Don't tell Mom I'm still awake, {name}!",
  ],
  girl: [
    'Hi, {name}! Papa let me stay up a little longer to watch the stars from the window.',
    () =>
      dog.state === 'home'
        ? "It's so cosy in here at night — Fred curls right up by the hearth."
        : "It's so cosy in here at night, listening to the wind outside.",
    'I can still hear the wind whistling over the roof. Sounds like a lullaby.',
    'Good night, {name}! See you in the square tomorrow.',
  ],
  villager: [
    'Evening, {name}! Good to have the whole family warm by the hearth.',
    'Funny thing — I spend all day with the sheep, and still end up counting them to fall asleep.',
    "My wife's hearth beats the cold night wind out by the pasture, every time.",
    "Let the boy think he's staying up late — he'll be snoring in five minutes.",
  ],
  chief: [
    'Evening, {name}. Even a chief sets village business aside once the hearth is lit.',
    "My wife finally coaxed me in from the great hall. She's usually right.",
    'No councils or errands tonight — just quiet company and old songs.',
    "Get a good night's sleep, {name}. Whatever waits on the islands can wait till dawn.",
  ],
  archer: [
    "Evening. No shooting indoors — bow's unstrung for the night.",
    'Quiet house, quiet night. Just the way I like it.',
    'Resting my drawing arm till sunrise. Even the best shot needs sleep.',
    "Come find me at the range tomorrow if you want to talk bows. Tonight I'm off the clock.",
  ],
};

// Cycles through an NPC's lines (their `nightLines` after dark, or `NIGHT_HOME_LINES` when off duty at home),
// some of which are worked out when said. A story or situation line (`line`) comes first whenever it changes, then
// every other time.
export function nextLine(n) {
  // something they saw the player do comes up first, once
  const recalled = recallLine(n);
  if (recalled) return recalled;
  const warm = warmLine(n);
  if (warm) return warm;
  if (inNightHome(n) && NIGHT_HOME_LINES[n.look.id]) {
    const lines = NIGHT_HOME_LINES[n.look.id];
    const line = lines[n.lineI++ % lines.length];
    return typeof line === 'function' ? line() : line;
  }
  if (n.line !== n.saidLine) {
    n.saidLine = n.line;
    n.turn = 0;
  }
  if (n.line && n.turn++ % 2 === 0) return n.line;
  const lines = festivalLines(n) || (isNight() ? n.nightLines : n.lines);
  const line = lines[n.lineI++ % lines.length];
  return typeof line === 'function' ? line() : line;
}

export function npcSay(n, text, generated = false) {
  if (!n.bubble) {
    n.bubble = document.createElement('div');
    n.bubble.className = 'bubble';
    bubbleLayer.appendChild(n.bubble);
  }
  // a scripted line can end with {set:flag}, to set that story flag when the player hears it (js/story/flags.js)
  const sets = [];
  if (!generated) text = text.replace(/\{set:(\w+)\}/g, (_, flag) => (sets.push(flag), ''));
  if (!generated) text = touchWords(text);
  if (!text) return;
  if (!generated) {
    const pet = state.follower || dragons[dragons.length - 1];
    text = text
      .replace(/\{name\}/g, player.name)
      .replace(/\{lad\}/g, player.look.sex === 'female' ? 'lass' : 'lad')
      .replace(/\{dragon\}/g, pet ? pet.name : 'your dragon');
    learnFrom(n, text);
  }
  if (sets.length && hearsNpc(n)) for (const flag of sets) setStoryFlag(flag);
  storyHeard(n, text, generated);
  n.bubble.textContent = text;
  raiseBubble(n.bubble);
  n.bubble.classList.add('show');
  n.talkT = 2.5 + text.length * 0.05;
  Sfx.babble(VOICES[n.look.id] || 250, text, earshot(n.x, n.y));
}

// NPCs in earshot react to what the player says: the addressed or nearest one replies, others emote.
export function hear(text) {
  if (sphinxHears(text)) return;
  const [lx, ly] = state.flight
    ? [state.flight.x, state.flight.y]
    : state.sail
      ? [shipObj.x, shipObj.y]
      : [player.x, player.y];
  const byDist = (list, r) =>
    list
      .map((n) => [n, Math.hypot(n.x - lx, n.y - ly)])
      .filter(([, d]) => d < r)
      .sort((a, b) => a[1] - b[1]);
  const nearD = byDist(npcs.filter(sameSpace), 80);
  const near = nearD.map(([n]) => n);
  const topic = chatTopic(text);
  // The dragon in `pool` within `r` the words are meant for: one called by name, or the nearest, unless a person
  // is addressed or stands clearly closer.
  const dragonFor = (pool, r) => {
    const named = pool.filter((d) => SPECIES_NAMES[d.species].test(text) || calledBy(d, text));
    if (named.length) pool = named;
    const [hit] = byDist(pool, r);
    const npcFirst = near.some((n) => addresses(n.look.id, text)) || (nearD.length && nearD[0][1] + 30 < hit?.[1]);
    return hit && (named.length || /\b(dragons?|baby)\b/i.test(text) || !npcFirst) ? hit[0] : null;
  };
  if (topic === 'follow' || topic === 'stop') {
    const d = dragonFor(
      topic === 'follow'
        ? dragons.filter((d) => d !== state.follower && !(state.flight && state.flight.dragon === d))
        : [state.follower].filter(Boolean),
      topic === 'follow' ? 90 : 140,
    );
    if (d) return commandDragon(d, topic);
  }
  if (HUNT_WORDS.test(text) && !state.flight && state.follower) {
    const d = dragonFor([state.follower], 200);
    if (d) return askToHunt(d);
  }
  if (EAT_WORDS.test(text) && !state.flight && !state.sail) {
    const d = dragonFor(
      dragons.filter((d) => d.stage < GROWN || d.perched),
      120,
    );
    if (d) return askToEat(d);
  }
  if (!near.length || (!unseen() && teachHears(text, near))) return;
  const tools = topic === 'forge' || (topic === 'wares' && /\btools?\b/i.test(text));
  const makerId = topic === 'craft' ? recipeFor(text).maker : tools ? 'smith' : topic === 'clothes' && 'seamstress';
  const maker = makerId && near.find((n) => n.look.id === makerId);
  const speaker = near.find((n) => addresses(n.look.id, text)) || maker || near[0];
  for (const n of near) {
    n.pending = { t: 0.35 + rand() * 0.35 + (n === speaker ? 0.25 : 0), topic, text, reply: n === speaker };
  }
}

export const SPECIES_NAMES = {
  nightFury: /\b(shadow ?)?fangs?\b/i,
  lightFury: /\b(moon ?)?frosts?\b/i,
  thunderdrum: /\b(jungle ?)?bellows?\b/i,
  terribleTerror: /\b(dune ?)?sparks?\b/i,
  skrill: /\b(storm ?)?strikers?\b/i,
  tideGlider: /\b(tide ?)?gliders?\b/i,
  cloudDragon: /\bcloud ?dragons?\b/i,
};

const calledBy = (d, text) => new RegExp(`\\b${d.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);

// "Follow me" makes a dragon the one that comes along (the old one stays put); "stay" sends it home.
function commandDragon(d, topic) {
  d.emoteT = 1.8;
  if (topic === 'follow') {
    setFollower(d);
    d.emote = 'heart';
  } else {
    setFollower(null);
    d.emote = 'note';
  }
  if (d.stage === GROWN) Sfx.flap(earshot(d.x, d.y));
  else Sfx.chirp(earshot(d.x, d.y));
}

// Once the egg leaves the ruin, egg talk (and all of the hermit's hints) moves on with the story.
function storyTopic(n, topic) {
  if (state.eggStage === 'ruin') return topic;
  const born = state.eggStage === 'hatched' || state.eggStage === 'grown';
  if (born && (topic === 'dragon' || (topic === 'fish' && n.look.id === 'fisher'))) return state.eggStage;
  const hint = n.look.id === 'hermit' && ['help', 'question', 'dragon', 'other'].includes(topic);
  if (topic !== 'egg' && !hint) return topic;
  return born ? state.eggStage : 'eggFound';
}

export function react(n, { topic: heard, text, reply }) {
  if (heard === 'boo') return booed(n, reply);
  if (unseen()) return spook(n, reply);
  const topic = storyTopic(n, heard);
  faceToward(n, player.x - n.x, player.y - n.y);
  n.emote = TOPIC_EMOTES[topic] || 'dots';
  n.emoteT = 1.8;
  if (topic === 'dance' && !n.fixed) n.danceT = 2.4;
  if (!reply) return;
  const atHome = inNightHome(n);
  if (!atHome && topic !== 'insult' && welcomeGift(n)) return;
  const egg = !atHome && (topic === 'eggFound' || topic === 'hatch') && eggLine(n, true);
  if (egg) return npcSay(n, egg);
  if (topic === 'craft' && askCraft(n, text)) return;
  if (seamstressHears(n, text)) return;
  if ((topic === 'string' || topic === 'cloth' || topic === 'sheep') && spinWool(n, text)) return;
  if ((topic === 'shop' || topic === 'wares') && tradeTalk(n)) return;
  if (!atHome && topic === 'roost' && roostChat(n)) return;
  if (topic === 'ride' && !dragons.some((d) => d.stage === GROWN && d.saddled))
    return npcSay(n, "Ride what? You'll need a grown dragon with a saddle on first.");
  // asking Mom for food gets a pot on the hearth, before she answers, so what she says can follow what she does
  if (n === mom) return replyAsMom(text, topic, topic === 'food' && startStew());
  npcSay(n, npcReply(n.look.id, topic));
  state.playerSayT = Math.min(state.playerSayT, 0.01);
  if (n.fixed || n.stays) return;
  if (topic === 'follow' || topic === 'ride') n.followT = 45;
  if (topic === 'ride') n.wantsRide = true;
  if (topic === 'stop' && n.followT > 0) {
    n.followT = 0;
    n.wantsRide = false;
    n.home = { x: n.x, y: n.y };
  }
  if (topic === 'insult') n.fleeT = 0.7;
}

// Dancing, fleeing and following override the usual roaming; returns true when handled.
export function updateReaction(n, dt) {
  if (riding(n)) {
    updatePassenger(n, dt);
    return true;
  }
  if (n.craft) {
    updateCraft(n, dt);
    return true;
  }
  if (n.lookT > 0) {
    n.lookT -= dt;
    n.dir = ['left', 'right', 'down', 'up'][Math.floor(n.lookT * 3) % 4];
    n.frame = 0;
    return true;
  }
  if (n.danceT > 0) {
    n.danceT -= dt;
    n.dir = ['down', 'left', 'up', 'right'][Math.floor(state.time * 7) % 4];
    n.frame = 1;
    return true;
  }
  if (n.fleeT > 0) {
    n.fleeT -= dt;
    const dx = n.x - player.x;
    const dy = n.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    move(n, (dx / d) * 70 * dt, (dy / d) * 70 * dt);
    n.anim += dt * 9;
    n.frame = Math.floor(n.anim) % 4;
    if (n.fleeT <= 0) n.home = { x: n.x, y: n.y };
    return true;
  }
  if (n.followT > 0) {
    n.followT -= dt;
    if (n.followT <= 0) {
      n.home = { x: n.x, y: n.y };
      n.wantsRide = false;
      npcSay(n, "I'd best stay here.");
      return true;
    }
    const dx = player.x - n.x;
    const dy = player.y - n.y;
    const d = Math.hypot(dx, dy);
    faceToward(n, dx, dy);
    if (player.flying || player.swimming || d < 24) {
      n.frame = 0;
      return true;
    }
    const sp = (d > 60 ? 95 : 62) * dt;
    move(n, (dx / d) * sp, (dy / d) * sp);
    n.anim += dt * 8;
    n.frame = Math.floor(n.anim) % 4;
    return true;
  }
  return false;
}
