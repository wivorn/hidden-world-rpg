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
  guard: {
    burn: ['Hey! No fires in the village!'],
    putOut: ['Good work. That could have spread.'],
    push: ["Mind where you're shoving that."],
  },
  baker: {
    burn: ["Ooh, that's hotter than my oven!"],
    mud: ['Not near my flour, please!'],
    lured: ['Ha! Even the animals know good food.'],
  },
  weaver: {
    rainbow: ['Oh! If only I could dye wool those colours.'],
    burn: ["Not near the wool! It'll go up like straw."],
  },
  seamstress: {
    rainbow: ["What colours! I'd make a cloak of every one."],
    mud: ['Your poor clothes! Bring them to me after.'],
  },
  tanner: {
    hunted: ['Clean shot. Bring me the hide, I can use it.'],
    animalFrozen: ['Frozen stiff! Never seen the like.'],
  },
  carpenter: {
    floatOff: ['Good wood floats. That barrel was well made.'],
    mended: ["Not bad! I'd hire you, if you were taller."],
    burn: ['Mind my timber! That took years to season.'],
  },
  girl: {
    pet: ['They like you! Fred likes you too.'],
    lured: ['Fred does that when I drop my bun!'],
  },
  archer: {
    hunted: ['Nice shot! Keep your arm steady like that.'],
    breath: ['Better aim than my arrows, that dragon.'],
  },
  hermit: {
    breath: ['A dragon. So they are coming back.'],
    metalArc: ['The old ones knew lightning loved iron.'],
    rainbow: ['A rainbow from a dragon. I have waited long to see that.'],
  },
  merchant: {
    sank: ["That's a fine stone gone. Could've sold it!"],
    floatOff: ["A floating barrel! Ottar's ship floats better, mind."],
    steppingStone: ['Clever! Ottar would charge for that crossing.'],
  },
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
  sailor: "the girl's papa",
  shepherdWife: "the shepherd's wife",
  woodcutter: 'the woodcutter',
  skald: 'the skald',
  watchman: 'the watchman',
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
  sailor: { loves: ['goldenFish', 'stew'], likes: ['fish', 'salmon', 'bread', 'berryPie'] },
  shepherdWife: { loves: ['honeyCake', 'applePie'], likes: ['berries', 'apple', 'bread', 'wool'] },
  woodcutter: { loves: ['roast', 'stew'], likes: ['bread', 'apple', 'meat'] },
  skald: { loves: ['berryPie', 'plumCake'], likes: ['honeyCake', 'plum', 'cherries', 'stew'] },
  watchman: { loves: ['roast', 'bread'], likes: ['meat', 'apple', 'stew'] },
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

// What each villager gives the player once, on liking them two, four and five hearts: [item, how many, what they say].
// At five they let them in on a secret too (SECRETS), which can put a place on the map (learnFrom in js/ui/map.js).
export const HEART_GIFTS = {
  chief: {
    2: ['honeyCake', 1, 'The village is lucky to have you, {name}. Have a honey cake from my own table.'],
    4: ['gold', 1, 'A little gold from the village chest. You have earned it.'],
    5: ['goblet', 1, 'My old goblet, from my sailing days. I want you to have it.'],
  },
  smith: {
    2: ['iron', 1, "Here, a lump of good iron. Don't tell the others I go soft."],
    4: ['torch', 2, 'Take a couple of torches. Dark places need a light.'],
    5: ['lightningRod', 1, 'I made this one for you. Iron draws the lightning, remember.'],
  },
  baker: {
    2: ['bread', 2, "Fresh from the oven. Don't let your Mum know I spoil you!"],
    4: ['honeyCake', 2, 'Honey cakes, for my favourite customer.'],
    5: ['berryPie', 2, 'My berry pies. The recipe stays a secret... mostly.'],
  },
  weaver: {
    2: ['string', 2, 'A bit of string. Always handy.'],
    4: ['wool', 3, 'The softest wool I had. For you.'],
    5: ['feather', 3, 'Feathers for your arrows, or your hat. Your choice.'],
  },
  seamstress: {
    2: ['string', 2, 'Spare thread, nicely spun. For mending.'],
    4: ['feather', 3, 'Pretty feathers. I was saving them for something special.'],
    5: ['pearl', 1, 'A pearl from my sewing box. It suits you.'],
  },
  tanner: {
    2: ['hide', 1, 'A good hide. Make yourself something sturdy.'],
    4: ['meat', 2, "Here. You're too skinny for adventuring."],
    5: ['hide', 3, 'My best hides. Only for a real friend.'],
  },
  carpenter: {
    2: ['plank', 3, 'Offcuts. Good straight planks though.'],
    4: ['wood', 5, 'Seasoned wood. Burns slow, builds strong.'],
    5: ['ladder', 1, 'Made you a ladder. For getting up where you shouldn’t.'],
  },
  gardener: {
    2: ['apple', 3, 'Apples from my tree. The crunchy ones.'],
    4: ['plum', 3, 'The first plums of the year. Sweet as anything.'],
    5: ['mushroom', 3, 'Glowcaps! They light up the dark. Mind you don’t eat them raw.'],
  },
  kid: {
    2: ['seashell', 2, 'You can have my second best shells.'],
    4: ['feather', 2, 'These are really rare feathers. Probably.'],
    5: ['ruby', 1, "My best treasure ever! You're my best friend, so it's yours."],
  },
  girl: {
    2: ['berries', 3, 'I picked these with Fred. He ate half.'],
    4: ['cinnamonBun', 2, "Cinnamon buns! The baker gave me extra, so they're for you."],
    5: ['seashell', 3, 'My shell collection. Well, some of it.'],
  },
  archer: {
    2: ['arrow', 10, 'Ten arrows. Make each one count.'],
    4: ['feather', 5, 'Feathers for fletching. Straight shooters, these.'],
    5: ['arrow', 20, 'A full quiver, for a friend with a good eye.'],
  },
  guard: {
    2: ['bread', 2, 'Rations. A guard always carries a spare.'],
    4: ['roast', 1, "Roast from the hall. Don't tell the chief."],
    5: ['torch', 3, 'Torches for the long nights. Stay safe out there.'],
  },
  villager: {
    2: ['wool', 2, "A bit of wool from the flock. You've been good to them."],
    4: ['applePie', 1, 'My wife made too much pie. Well. She says that.'],
    5: ['wool', 5, 'The best of the shearing. For the kindest hands in the village.'],
  },
  fisher: {
    2: ['fish', 3, "Herring, fresh this morning. Don't say I never give anything away."],
    4: ['salmon', 2, 'A couple of salmon. Lovely fried.'],
    5: ['goldenFish', 1, "A golden fish! Caught it years ago. It's yours now."],
  },
  hermit: {
    2: ['mushroom', 2, 'Glowcaps. Few know where to find them.'],
    4: ['stew', 1, 'Stew. Mine. It is better than it smells.'],
    5: ['deepPearl', 1, 'From the trench, long ago. I am too old to go back.'],
  },
  merchant: {
    2: ['pearl', 1, "A pearl! Ottar's thanks, for the good trade."],
    4: ['gold', 1, 'Gold, for my best customer. Spend it with me!'],
    5: ['emerald', 2, "Emeralds, friend. Ottar doesn't give these to just anyone."],
  },
  sailor: {
    2: ['fish', 3, 'Salted herring from my larder — good voyage fare.'],
    4: ['pearl', 1, 'Pulled this pearl off a skerry years ago. Take it, {name}.'],
    5: ['gold', 1, 'A gold coin from my old sea chest. Fair winds, friend.'],
  },
  shepherdWife: {
    2: ['wool', 3, 'Freshly carded wool, soft as a cloud. For you, dear.'],
    4: ['applePie', 1, 'A whole apple pie, still warm from our hearth!'],
    5: ['ruby', 1, 'My grandmother left me this stone. You have been so good to our boy — keep it.'],
  },
  woodcutter: {
    2: ['wood', 5, 'Dry pine from my stack. Saves you a few swings of the axe.'],
    4: ['plank', 3, 'Straight-grained planks, seasoned a full winter.'],
    5: ['emerald', 1, 'Found this green stone wedged in an old oak root. Better with you than in my jar.'],
  },
  skald: {
    2: ['berries', 3, 'Sweet forest berries. Good for the voice!'],
    4: ['honeyCake', 2, 'Festival cakes, saved from the Chief’s own table.'],
    5: ['pearl', 1, 'A bright sea-pearl for a bright new saga.'],
  },
  watchman: {
    2: ['torch', 2, 'Spare watch torches. Never walk the woods in the dark.'],
    4: ['arrow', 10, 'Ten straight arrows from the barracks barrel.'],
    5: ['iron', 2, 'Good iron for the forge. Keep your gear sharp, friend.'],
  },
};

export const SECRETS = {
  chief: "Between us: old Bjorn hid a cache up on Hawk Rock. Nobody's found it in years.",
  smith: 'A secret for a friend: the best ore lies deep on the volcano isle, where the rock glows.',
  baker: 'My secret? Wild berries, from the forest past the west gate.',
  weaver: 'The finest dye berries grow in the jungle. Bring me some, one day.',
  seamstress: "There's a hot spring up the mountain pass. Lovely for chilly bones.",
  tanner: 'The deer gather in the clearing at dawn. Go quiet.',
  carpenter: "There's a waterfall up north, and a ledge behind it. Don't tell anyone I told you.",
  gardener: 'Glowcaps grow in the caves, where it is dark and damp.',
  kid: 'Psst! I saw something glinting in the ruins once. Honest!',
  girl: 'Fred digs by the old tower. Maybe something else is buried there.',
  archer: 'The best hunting is in the jungle. Mind the crocodiles.',
  guard: "I've seen lights on the frozen isle at night. The ice cave, maybe?",
  villager: "The sheep never go near the swamp. Something lives in there, I'm sure of it.",
  fisher: 'Golden fish bite at dawn, out past the reef.',
  hermit: 'The maelstrom is not the end. Let it take you down, and see.',
  merchant: "There's a sunken longship south of the bay. Treasure aboard, they say.",
  sailor: 'Keep an eye on the western skerries — old shipwrecks leave chests waiting on the seabed.',
  shepherdWife: 'The snowy valley past the mountain pass is full of silver foxes if you step softly.',
  woodcutter: 'Follow the west trail past my hut and you will find the clearest deer glade on the island.',
  skald: 'High above the motionless cloud out east floats a sky isle only a dragon can reach.',
  watchman: 'Pirates anchor well out past the harbour — shoot them off deck or freeze them solid to board.',
};

// What a villager who likes the player three hearts or more says now and then, among their usual lines.
export const WARM_LINES = [
  '{name}! Always good to see you.',
  "There's my favourite young Viking!",
  'Hello, friend. What are you up to today?',
  "You're always welcome here, {name}.",
];
