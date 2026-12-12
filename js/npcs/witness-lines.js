// What villagers say about the moments they see (js/npcs/witness.js): lines for anyone who saw it (`seen`), and for
// the villager whose things it happened to (`mine`); then lines of their own for some villagers, and how each kind of
// moment is put when they bring it up later (RECALLS).

export const WITNESS_LINES = {
  burn: {
    seen: ['Whoa! Mind the sparks!', "Fire! Don't let it spread, now.", 'Ooh, that went up quick.'],
    mine: ['Oi! That was mine you just set alight!', "Hey! Go and burn someone else's things!"],
  },
  grassBurnt: {
    seen: ["Careful, it's dry round here!", 'Smell that smoke!'],
    mine: ['My patch! Watch where you point that fire!'],
  },
  frozen: {
    seen: ['Brr! Frozen solid!', "Well, I've never seen ice there before."],
    mine: ["Hey, that's my doorstep you've iced over. Somebody'll slip!"],
  },
  puddleFrozen: { seen: ["The puddle froze right over! Mind you don't slip."] },
  melt: { seen: ["Melted clean away. There's a puddle now."] },
  mud: {
    seen: ['Mud everywhere! Mind your boots.'],
    mine: ["Oh, that's my ground all muddy now. Thanks a lot."],
  },
  crusted: { seen: ['You cooled the lava! It went all crusty.', 'Is that safe to stand on? It looks safe-ish.'] },
  putOut: { seen: ['Well done! Fire out.', 'Phew. Good thinking!'] },
  animalFrozen: {
    seen: ['Ha! It froze right where it stood!', "That one's not going anywhere for a bit."],
    mine: ["Oi! Unfreeze that, it's one of mine!"],
  },
  zapped: {
    seen: ['Zap! Its fur went all fluffy.', 'Ooh, that gave it a fright!'],
    mine: ["Hey! Don't go zapping my animals!"],
  },
  playerZapped: {
    seen: ['Are you all right? Your hair is standing on end!', "That gave you a jolt! You're sparking!"],
  },
  metalArc: { seen: ['The lightning ran right along the metal!', 'Did you see that? It jumped from one to the next!'] },
  rainbow: { seen: ['A rainbow! Oh, how lovely.', 'Look at all those colours!'] },
  breath: {
    seen: ['Look at that dragon go!', "Your dragon's getting good at that.", 'Stand back, everyone!'],
  },
  push: { seen: ['Heave! Put your back into it.', "That's a big push for someone your size."] },
  floatOff: {
    seen: ['Look at it bob away! Barrels float, you know.', 'There it goes, off down the water.'],
    mine: ["My barrel! It's floating off!"],
  },
  steppingStone: { seen: ["Clever! There's a stepping stone now.", 'That boulder made a fine stepping stone.'] },
  sank: { seen: ['Glug! Straight to the bottom.', "Well, that's not coming back up."] },
  lured: { seen: ["Ooh, it's sniffed out the food.", 'Look, it wants what you left out!'] },
  ate: { seen: ['Gobbled it all up!', 'Somebody was hungry.'] },
  pet: {
    seen: ['Aww, it likes you.', 'Gentle hands. Good.'],
    mine: ['Ah, they like you! Thank you for being gentle.'],
  },
  hunted: { seen: ['Good shot.', "That'll make a fine supper."] },
  watered: { seen: ['That patch needed a drink.'], mine: ['Thank you! Saves me a trip to the well.'] },
  mended: { seen: ["Good as new! You're handy, aren't you?"], mine: ['You mended it! Thank you, {name}.'] },
  wetWontBurn: { seen: ["It's too wet to catch. Fire hates water."] },
};

// Villagers' own ways of putting it, kept for the ones whose trade or temper shows.
export const VILLAGER_LINES = {
  mom: {
    burn: ['Careful with fire, sweetheart!', 'Not near the house, love!'],
    grassBurnt: ['Oh, my garden! Careful with fire, love.'],
    playerZapped: ['Oh! Are you hurt? Come here, let me look at you.'],
    breath: ["My little one with a dragon! I'll never get used to it."],
    rainbow: ['Oh, look at that. You make the world prettier, you know.'],
  },
  smith: {
    burn: ['Hot work, that. You should see my forge.'],
    metalArc: ['Ha! Iron carries the lightning. Every smith knows that.'],
    mended: ['Decent joinery. Not as good as mine.'],
  },
  villager: {
    pet: ['Ah, they like you! Animals can always tell a kind hand.'],
    animalFrozen: ['Poor thing! Thaw it out before it catches a chill!'],
  },
  gardener: {
    watered: ['Oh, lovely! The plants say thank you.'],
    grassBurnt: ['My poor plants! Not the garden!'],
  },
  kid: {
    burn: ['Whoa! Do it again!'],
    breath: ['Can I ride it? Can I? Please?'],
    sank: ['Glug glug glug! Ha!'],
    mud: ['Mud fight!'],
  },
  chief: {
    burn: ['Fire is a fine servant but a poor master, young one.'],
    putOut: ['Quick thinking. The village could use more like you.'],
  },
  fisher: {
    steppingStone: ["Mind you don't scare the fish with all that splashing."],
    floatOff: ['It bobs! Good wood floats, every boat knows that.'],
  },
  guard: { burn: ['Hey! No fires in the village!'] },
};

// How a moment is put when a villager brings it up later: "Was that you {recall} {when}?"
export const RECALLS = {
  burn: 'setting things alight',
  grassBurnt: 'burning the grass',
  frozen: 'freezing the ground over',
  puddleFrozen: 'freezing a puddle',
  melt: 'melting the ice',
  mud: 'making all that mud',
  crusted: 'cooling the lava',
  putOut: 'putting that fire out',
  animalFrozen: 'freezing an animal',
  zapped: 'zapping an animal',
  playerZapped: 'getting struck by lightning',
  metalArc: 'sending lightning through the metal',
  rainbow: 'making a rainbow',
  breath: 'with your dragon breathing',
  push: 'pushing things about',
  floatOff: 'floating a barrel off',
  steppingStone: 'making a stepping stone',
  sank: 'sinking a boulder',
  lured: 'luring an animal with food',
  ate: 'feeding an animal',
  pet: 'petting an animal',
  hunted: 'out hunting',
  watered: 'watering the plants',
  mended: 'mending things',
  wetWontBurn: 'trying to burn something wet',
};

// ---------- friendship (js/npcs/friendship.js) ----------

// What each villager is called on the journal's Friends page and in prompts.
export const FRIEND_NAMES = {
  chief: 'the chief',
  smith: 'the smith',
  baker: 'the baker',
  weaver: 'the weaver',
  seamstress: 'the seamstress',
  tanner: 'the tanner',
  carpenter: 'the carpenter',
  gardener: 'the gardener',
  kid: 'the kid',
  girl: 'the girl with the dog',
  archer: 'the archer',
  guard: 'the guard',
  villager: 'the shepherd',
  fisher: 'the fisher',
  hermit: 'the hermit',
  merchant: 'Ottar',
  mom: 'Mom',
};

// The gifts each villager loves, and those they like; anything else they take politely.
export const GIFT_LIKES = {
  chief: { loves: ['goblet', 'crown'], likes: ['honeyCake', 'roast', 'plumCake'] },
  smith: { loves: ['iron', 'gold'], likes: ['roast', 'meat', 'bread'] },
  baker: { loves: ['apple', 'cherries', 'berries'], likes: ['lemon', 'plum', 'pear', 'peach'] },
  weaver: { loves: ['wool', 'string'], likes: ['feather', 'berries'] },
  seamstress: { loves: ['ruby', 'emerald', 'pearl'], likes: ['string', 'feather', 'wool'] },
  tanner: { loves: ['hide'], likes: ['meat', 'roast'] },
  carpenter: { loves: ['plank', 'wood'], likes: ['applePie', 'bread'] },
  gardener: { loves: ['mushroom', 'plum'], likes: ['apple', 'pear', 'berries'] },
  kid: { loves: ['seashell', 'honeyCake', 'creamPuff'], likes: ['feather', 'apple', 'cinnamonBun'] },
  girl: { loves: ['cinnamonBun', 'berryPie'], likes: ['seashell', 'feather'] },
  archer: { loves: ['feather', 'arrow'], likes: ['meat', 'string'] },
  guard: { loves: ['roast', 'stew'], likes: ['bread', 'meat'] },
  villager: { loves: ['applePie'], likes: ['apple', 'bread', 'pear'] },
  fisher: { loves: ['goldenFish', 'emberKoi'], likes: ['fish', 'cod', 'trout', 'salmon'] },
  hermit: { loves: ['stew', 'mushroom'], likes: ['coconut', 'berries'] },
  merchant: { loves: ['pearl', 'deepPearl', 'gold'], likes: ['ruby', 'emerald'] },
};

export const GIFT_LINES = {
  loved: ['Oh! My favourite! How did you know?', 'For me? I love these!'],
  liked: ["Ooh, thank you! That's kind of you.", 'Lovely, thank you, {name}.'],
  other: ["Oh... thank you. I'm sure I'll find a use for it.", "Well! That's... thoughtful."],
  again: ["You're too kind! One's plenty for today.", 'Another? Save some for tomorrow, {name}!'],
  mom: ['For me? Oh, sweetheart. Thank you.', "You're so thoughtful, love."],
};

// The villager each quest is done for, who likes the player more for each step of it.
export const QUEST_FRIENDS = {
  axe: 'smith',
  iron: 'smith',
  sheep: 'villager',
  dog: 'girl',
  trade: 'merchant',
  fletch: 'archer',
  archery: 'archer',
};
