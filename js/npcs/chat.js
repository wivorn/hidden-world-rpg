// Keyword-driven NPC reactions to what the player types.

import { RECIPES, isNight, rand } from '../game.js';

// First match wins, so more specific topics come first.
const TOPICS = [
  ['boo', /^\W*(boo+|o{3,}h?)\b/],
  [
    'ride',
    /\b(want|wanna|fancy|like|come for|go for|take you for) (to |a )?(ride|flight|fly)\b|\b(ride|fly) with me\b|\b(come|go) flying\b|\btake you (up|flying)\b|\bride my dragon\b/,
  ],
  ['follow', /\b(follow me|come with me|come along|join me|let'?s go)\b/],
  ['stop', /\b(stop|stay|wait|go home|leave me)\b/],
  ['insult', /\b(stupid|idiot|dumb|ugly|hate you|shut up|smelly?|loser|fool|moron)\b/],
  ['love', /\b(love|beautiful|pretty|cute|handsome|marry|like you)\b/],
  ['thanks', /\b(thanks|thank you|thx|ty|cheers)\b/],
  ['goodnight', /\b(good ?night|night night|nighty night|sleep well|sleep tight)\b/],
  ['bye', /\b(bye|goodbye|farewell|see you|see ya|later)\b/],
  ['yes', /^\W*(yes|yeah|yep|yup|aye|sure|ok(ay)?|of course|definitely|ready|i'?m ready)\b/],
  ['no', /^\W*(no|nope|nah|not really|not yet|never)\b/],
  ['craft', new RegExp(RECIPES.map((r) => r.words.source).join('|'))],
  [
    'wares',
    /\b(what|which|any) (tools?|things|stuff|items|wares)\b|\bwhat (kinds?|sorts?) of (tools?|things|stuff|wares)\b|\bwhat (can|do) you (make|sell|craft|forge|bake|sew|weave|offer|have)\b|\bwhat can you do\b|\bwhat'?s for sale\b|\bwhat else\b/,
  ],
  ['name', /\b(who are you|your name|who r u|what do you do|your job|your trade)\b/],
  ['mood', /\b(how are you|how'?s it going|how are things|you ok|how do you do)\b/],
  ['joke', /\b(joke|funny|make me laugh)\b/],
  ['dance', /\b(dance|dancing|party|celebrate)\b/],
  ['roost', /\b(roost\w*|breed\w*|mate|mating)\b/],
  ['tor', /\b(stormcrown|tor|lightning|thunder|storms?|strikers?)\b/],
  ['eel', /\b(fire ?eels?|eels?)\b/],
  [
    'dive',
    /\b(div(e|es|ing|er)|underwater|under the (sea|water|waves)|sea ?(bed|floor)|snorkel\w*|flippers?|swim fins|pearls?|clams?|orcas?|killer whales?|wrecks?|shipwrecks?|sunken|kelp|abyss|trench|coral|reefs?)\b/,
  ],
  ['hatch', /\b(hatch\w*|crater|lava|incubat\w*)\b/],
  ['egg', /\b(eggs?|ruins?|ancient|towers?|nest|baby)\b/],
  ['dragon', /\b(dragons?|wyvern|fly|flying)\b/],
  ['iron', /\b(iron|ores?|metal|mining|deposits?)\b/],
  ['map', /\b(maps?|charts?)\b/],
  ['string', /\b(strings?|twine|bowstrings?|spin|spinning|threads?|dye\w*)\b/],
  ['dog', /\b(dogs?|pupp(y|ies)|pup|fred|lost)\b/],
  [
    'hunt',
    /\b(hunt\w*|deer|stags?|boars?|wild pigs?|rabbits?|bunn(y|ies)|hares?|fox(es)?|goats?|frogs?|animals?|wildlife|meat|venison|roast)\b/,
  ],
  [
    'places',
    /\b(forest|woods|mountains?|peaks?|pass|hot ?springs?|springs?|volcano|fire mountain|jungle|swamps?|crocodiles?|crocs?|gharials?|frozen|ice|snow\w*|waterfall|clearing|valley|caves?|caverns?)\b/,
  ],
  ['ship', /\b(ship|boat|sail|sailing|sea|ocean|islands?|longship|swim|swimming)\b/],
  ['forge', /\b(swords?|hammers?|forge|weapons?|armou?r|shields?|anvil|tools?|bows?|spears?|pick ?axes?)\b/],
  [
    'clothes',
    /\b(cloth(es|ing)|dress(es)?|tunics?|shirts?|cloaks?|coats?|jackets?|sew|sewing|stitch\w*|needles?|thread|outfits?|wear\w*|garments?|gear|hats?|hoods?|gloves?|mittens?|scarf|scarves|trousers|pants|sleeves?|apparel|attire|fire ?proof|warm|cold|freezing)\b/,
  ],
  ['cloth', /\b(cloth|fabric|weave|weaving|woven|looms?|yarn|wool|linen|spinning)\b/],
  ['leather', /\b(leather|hides?|tanning|tanned|boots?|belts?|pelts?|pouch(es)?)\b/],
  [
    'farm',
    /\b(farm(ing)?|garden\w*|seeds?|plant\w*|grow(ing)?|crops?|soil|carrots?|potato(es)?|turnips?|cabbages?|wheat|vegetables?|veg|watering( ?cans?)?|harvest\w*|pips?)\b/,
  ],
  [
    'food',
    /\b(bread|food|hungry|starving|starved|eat|bake|baking|baked|cakes?|pies?|buns?|loaf|loaves|oven|stew|soup|supper|dinner|lunch|breakfast)\b/,
  ],
  ['shop', /\b(buy|sell|trade|gold|coins?|shops?|stores?|stalls?|market|wares|goods|price)\b/],
  ['backpack', /\b(back ?packs?|bag ?packs?|bags?|satchel|knapsack)\b/],
  ['sheep', /\b(sheep|lamb)\b/],
  ['fish', /\b(fish|fishing|catch)\b/],
  ['help', /\b(help|quest|what should i do|what do i do|bored|adventure|explore)\b/],
  ['greet', /\b(hi|hello|hey|hiya|hail|greetings|yo|howdy|morning|evening|good day|sup)\b/],
];

export const TOPIC_EMOTES = {
  boo: 'exclaim',
  ride: 'exclaim',
  follow: 'exclaim',
  stop: 'dots',
  insult: 'angry',
  love: 'heart',
  thanks: 'heart',
  goodnight: 'note',
  bye: 'note',
  yes: 'smile',
  no: 'dots',
  wares: 'smile',
  name: 'smile',
  mood: 'smile',
  joke: 'smile',
  dance: 'note',
  roost: 'question',
  tor: 'exclaim',
  eel: 'exclaim',
  dive: 'exclaim',
  egg: 'exclaim',
  hatch: 'exclaim',
  eggFound: 'exclaim',
  hatched: 'heart',
  grown: 'exclaim',
  dragon: 'exclaim',
  places: 'exclaim',
  hunt: 'exclaim',
  iron: 'dots',
  map: 'dots',
  string: 'dots',
  dog: 'question',
  ship: 'dots',
  craft: 'dots',
  forge: 'dots',
  farm: 'smile',
  food: 'dots',
  clothes: 'dots',
  cloth: 'dots',
  leather: 'dots',
  shop: 'dots',
  backpack: 'question',
  sheep: 'question',
  fish: 'dots',
  help: 'dots',
  greet: 'exclaim',
  question: 'question',
  other: 'question',
};

const NPC_NAMES = {
  chief: /\b(chief|elder)\b/,
  smith: /\b(smith|blacksmith)\b/,
  baker: /\bbaker\b/,
  weaver: /\bweaver\b/,
  seamstress: /\b(seamstress|tailor|dressmaker)\b/,
  tanner: /\b(tanner|leatherworker)\b/,
  carpenter: /\b(carpenter|woodworker|joiner|bowyer)\b/,
  gardener: /\b(gardener|seed (seller|stall|shop|lady))\b/,
  kid: /\b(kid|boy)\b/,
  girl: /\b(girl|lass)\b/,
  archer: /\b(archer|hunter)\b/,
  guard: /\b(guard|soldier)\b/,
  villager: /\b(villager|farmer|shepherd)\b/,
  fisher: /\b(fisher|fisherman|sailor)\b/,
  hermit: /\b(hermit|old man)\b/,
  mom: /\b(mom|mum|mother|ma|mama|mommy|mummy)\b/,
  merchant: /\b(merchant|trader|ottar)\b/,
  sailor: /\b(sailor|papa|captain|navigator)\b/,
  shepherdWife: /\b(wife|carder|mama)\b/,
  woodcutter: /\b(woodcutter|lumberjack|woodsman)\b/,
  skald: /\b(skald|storyteller|sage)\b/,
  watchman: /\b(watchman|sentry|guard)\b/,
};

const REPLIES = {
  default: {
    follow: ['Lead the way!', 'Right behind you.'],
    ride: ['A ride on a dragon? Yes please!', 'Up there? ...Alright. Not too fast, mind!'],
    takeoff: ['Here we go! Hold on tight!', "Up we go! Don't let go of me!"],
    aboard: [
      'Look how small everything is!',
      'I can see my house from here!',
      'Hold on... hold ON!',
      'The wind up here!',
    ],
    loop: ['AAAAAH!', 'Not upside down!'],
    landed: ['What a ride! Thank you!', 'My legs have gone all wobbly...'],
    stop: ["Alright, I'll stay here.", 'As you wish.'],
    insult: ['How rude!', 'Watch your tongue!'],
    love: ['Oh! Well... thank you.', 'You flatter me.'],
    thanks: ['Any time.', "You're welcome!"],
    goodnight: ["Good night? The sun's still up, {name}!", "Bit early for bed, isn't it?"],
    bye: ['Safe travels!', 'Farewell, {name}.'],
    yes: ['Good!', "That's the spirit!", 'Aye, aye.'],
    no: ['Suit yourself.', 'Fair enough.', 'Oh. Well, alright then.'],
    wares: [
      "Me? I don't make anything to sell. Try the market round the square.",
      "Nothing to sell, I'm afraid. The smith makes tools, though.",
    ],
    name: ['Just a humble villager.', "Nobody special. I live here, that's all."],
    mood: ["Can't complain!", 'Well enough, thank you.'],
    joke: ['Why did the Viking cross the sea? To raid the other side!', 'What do you call a Viking with no ship? Wet.'],
    dance: ['Ha! Look at me go!', 'Not with these knees!'],
    egg: ['A dragon egg? The hermit on the north-east isle knows more.', 'Ancient ruins? Ask the old hermit.'],
    roost: [
      'A dragon roost? The old hermit on the north-east isle knows about dragons.',
      "Breeding dragons? Now there's a question for the hermit.",
    ],
    hatch: [
      'Hatching dragons? The old hermit on the north-east isle would know.',
      'They say only the fire mountain is hot enough. Ask the hermit.',
    ],
    eggFound: [
      'A real dragon egg! They say only the lava inside the fire mountain is hot enough to hatch one.',
      'Eggs like that hatch in lava, the hermit says. Up the volcano with it!',
    ],
    hatched: [
      'What a sweet little dragon!',
      'It follows you everywhere!',
      'It has your eyes. ...Sort of.',
      'Little dragons are always hungry. I hear they love fish.',
    ],
    grown: ['That dragon is enormous!', 'Is it true you can ride it?', 'Please ask it not to eat my sheep.'],
    dragon: ["Dragons? Haven't seen one in years.", 'The old hermit tells tales of dragons.'],
    eel: [
      'Fire eels? The fisher down at the harbour knows where they bite.',
      "Eels that swim in boiling water... ask the fisher. He's caught one.",
    ],
    dive: [
      'Ottar the merchant sells diving gear, they say. A mask, fins, even a brass helmet!',
      'Pearls grow in the giant clams out on the reef. Ottar pays a silver and more for one.',
      "There's a kelp forest just off the harbour, swaying under the water like trees in a wind.",
      "A longship went down south of the bay, years back. Nobody's ever been down to the wreck.",
    ],
    tor: [
      "Stormcrown Tor? Way out east, past the hermit's isle. A storm sits on it and never leaves.",
      'Sailors keep clear of the Tor. Lightning strikes it twice a day, they say.',
    ],
    places: [
      "The forest is out past the west gate. There's a woodcutter's clearing in the middle of it.",
      'The hot spring is up the east stairs from the square, on the rocks under the mountains. Lovely and warm!',
      'Behind the great hall the mountains rise in ledges. Follow the cairns up the pass and climb from ledge to ledge, up to the snow.',
      'The waterfall comes down off the mountains, west of the great hall.',
      "Sailors talk of a volcano to the north, a frozen isle and a jungle isle. I've never been.",
      "They say there's an ice cave on the frozen isle, walled round with ice and dark as a troll's pocket. Take a torch if you go.",
      'Sailors whisper of Stormcrown Tor, far out east. A storm that never ends, they say.',
    ],
    hunt: [
      'Deer graze in the forest past the west gate. Quick as the wind, so take a bow.',
      "Wild boar root about in the south of the forest. Poke one and it'll charge you!",
      'Rabbits nibble the grass in the east meadow, past the fields.',
      "Roast meat over a fire and you'll walk all day without tiring.",
    ],
    ship: ['The longship is down at the harbour, through the southern gate.', 'The sea goes on forever out there.'],
    iron: [
      'Iron? The smith would know where to find it.',
      'Sailors say the black rock on the volcano isle is full of iron.',
    ],
    string: ['String? The weaver spins it from wool.', "Take some wool to the weaver. She'll spin it into string."],
    map: [
      'The chief keeps an old sea map on the wall of the great hall.',
      'A map? Look in the great hall. It hangs on the wall.',
    ],
    dog: ["Fred? That little girl's dog is always running off.", 'I heard barking out in the forest earlier.'],
    forge: ['The smith can help you with that.', 'Ask the smith. He makes all kinds of tools.'],
    craft: ["The smith can make you one. He's by the forge.", 'Ask the smith, he makes all our tools.'],
    farm: [
      'The gardener keeps the seed shop, just east of the square.',
      'Want to grow your own? A shovel from the smith, seeds from the gardener, a patch in the fields by the scarecrows, and water every day.',
    ],
    food: [
      'The baker sells fresh bread on the square.',
      "Follow the smell of bread to the baker's oven.",
      "Bring the baker a few apples and a sheaf of wheat and she'll bake you a pie. Best on the island!",
    ],
    shop: [
      'The market is round the square: bread, cloth, clothes and leather.',
      "Seeds and watering cans at the gardener's shop, east of the square.",
      'Need a tool? The smith makes those.',
      'The carpenter, south-east of the square, makes ladders and bridges, and better bows.',
      'Ottar the merchant has his ship anchored in the bay. He pays good coin for fish and wool.',
    ],
    clothes: [
      'The seamstress on the north side of the square makes fine clothes.',
      'Need a new tunic? See the seamstress.',
    ],
    cloth: ['The weaver works her loom on the north side of the square.', 'The weaver makes all our cloth.'],
    leather: [
      'The tanner is on the west road, by the forge. Follow your nose!',
      "Boots and belts? The tanner's your man.",
    ],
    sheep: [
      'The sheep are in the pen on the farm, east of the square.',
      'Ask the shepherd. He loves talking about his sheep.',
    ],
    backpack: ['Nice backpack!', 'Your mum would know where it is.'],
    fish: ['The fisher knows all about that.', 'Fish? Down at the harbour.'],
    help: [
      'Sail the sea, explore the islands... the world is yours!',
      'Talk to the chief by the great hall.',
      'The smith will forge you an axe if you ask.',
      'Have you been up to the hot spring? Or into the forest?',
    ],
    greet: ['Hello there!', 'Hail, {name}!', 'Good day!'],
    question: ["Hmm, couldn't say.", 'Good question...', 'Who knows?'],
    other: ['Hm?', 'Is that so?', 'Interesting...', 'Aye.'],
  },
  chief: {
    name: ['I am the chief of this village.', 'I lead our people, and I tell very long stories.'],
    wares: ['I lead, I listen, and I settle arguments about sheep.', 'Wisdom, mostly. For tools, see the smith.'],
    greet: ['Welcome back, {name}.', 'Ah, young {name}.'],
    help: ['Every island hides a story. Go and find them.', 'Seek the rune stones on the south-west isle.'],
    insult: ['I have weathered worse storms than you, child.'],
    dragon: ['Long ago, dragons flew beside our people.'],
    map: [
      "The sea map hangs on the wall of the great hall. Take it, {name}. Press M to read it once it's yours.",
      'Our ancestors charted every isle on that map in the great hall.',
    ],
    places: [
      'The mountains have guarded us for a hundred winters. Our fathers climbed their ledges with bare hands.',
      'Our island has forest, hot springs and snow. And beyond the sea, stranger lands still.',
    ],
    eggFound: [
      'A dragon egg! Take it up inside the fire mountain and give it to the lava, {name}. That is the old way.',
    ],
    hatched: ['A new dragon in our village! This is a great day.'],
    grown: ['Long ago our ancestors flew on dragons. Now you will too, {name}.'],
    joke: ['I am too old for jokes. ...Fine. Two Vikings walk into a hall. The third ducks.'],
    follow: ['My place is by the great hall.'],
    ride: ['A chief should see his lands as the old riders did. Lead on, {name}.'],
    aboard: ['So this is how our ancestors saw Numina...', 'Every isle, just as the old map shows it!'],
    landed: ['I am too old for that. ...When do we go again?'],
    mood: ['My bones ache, but my heart is full.'],
  },
  smith: {
    name: ['Smith. I make things out of hot metal.', "I'm the smith. I can make all kinds of tools for you."],
    greet: ['Oi.', 'Mind the sparks!', 'Need a tool, {lad}?'],
    ride: ["Fine. But if it singes my beard, I'm done."],
    aboard: ['Huh. The forge smoke looks tiny from up here.'],
    wares: [
      'Axe, pickaxe, shovel, bow, shield, torch. You name it, I forge it.',
      'All kinds! Axes, pickaxes, shovels, bows and shields.',
    ],
    farm: [
      "Digging a garden? You'll want a shovel. A bit of wood and a stone, and it's yours. Just ask.",
      "Seeds are the gardener's business. Shovels are mine.",
    ],
    tor: [
      "Lightning struck my old master's anvil once. Iron draws it like a lodestone draws a needle.",
      'The Tor? Mad place for a forge. Every bit of metal out there fizzes in the rain.',
    ],
    forge: [
      'Axe, pickaxe, bow, shield. Hand-forged, every one.',
      "Name the tool and bring me the makings. A bow's wood and string. Shields and pickaxes need iron.",
      "A hammer? Don't need one to mend a fence, {lad}. A spare log and your two hands will do.",
      "Every tool starts with an axe, {lad}. Then we'll talk.",
    ],
    iron: [
      "Iron comes from the ore on the volcano isle, north of here. Black rock with rusty veins. You'll want a pickaxe.",
      "Bring me iron and I'll make you a shield or a pickaxe, or steel up the tools you have. The volcano isle is full of the stuff.",
      'Ore needs a pickaxe, and a pickaxe takes iron to make. Funny old world.',
    ],
    help: ['Need a tool? An axe, say? Just ask.', "Those woods won't chop themselves. Ask me for an axe."],
    places: [
      'The best timber is in the forest, out the west gate. Take an axe.',
      'Mountains? Good stone up there. Cold, though.',
    ],
    insult: ['Say that again near my hammer.'],
    love: ['Bah! Go on with you.'],
    joke: ["An axe walks into a forge. Comes out sharper. ...That's it."],
    mood: ['Hot. Always hot.'],
    other: ['Hmph.', 'Busy here.', 'Aye, aye.'],
  },
  baker: {
    name: ["I'm the baker! Best bread in the village.", 'Baker, dear. I can bake you anything with flour in it.'],
    wares: [
      "Rye loaves, cinnamon buns, cream puffs, tarts and pies! Bring me wheat or fruit and I'll bake you something.",
      "Apple pie, berry pie, plum cake, lemon tart... You bring the fruit and a sheaf of wheat, I'll do the rest!",
    ],
    greet: ['Welcome! Fresh bread!', 'Hello, dear!'],
    food: [
      'Rye loaves and honey cakes, fresh from the oven!',
      "Bring me three apples and a sheaf of wheat and I'll bake you an apple pie, dear.",
      'Three berries for a pie, two cherries for a tart, and a sheaf of wheat for the pastry. Easy as pie!',
      'Two sheaves of wheat makes a loaf, three makes a honey cake.',
    ],
    shop: [
      "Everything's for coin, or bring me the makings and it's free! Wheat for everything, and fruit too for the pies and tarts.",
    ],
    farm: [
      "Grow me some wheat, dear! The gardener sells the seed, and I'll bake whatever you bring.",
      'Two sheaves for a loaf or a bun, one for a cream puff, three for a honey cake.',
    ],
    clothes: ['Flour gets everywhere. The seamstress keeps patching my aprons!'],
    follow: ['And leave my oven? Never!'],
    ride: ["Ooh! Just a quick one, the bread's rising."],
    aboard: ['My hat! Mind my hat!', 'The oven smoke looks like a candle from up here!'],
    landed: ['Ooh, my tummy. No honey cakes for me today.'],
    insult: ['No bread for you!'],
    thanks: ['Come back soon!'],
    joke: ["I'd tell you a bread joke, but it's a bit crumby."],
    mood: ['Warm and floury, thank you!'],
    other: ['Bread?', 'Fancy some bread?'],
  },
  weaver: {
    name: ["I'm the weaver. Wool comes in, cloth goes out.", 'Weaver. I can weave you any cloth you like.'],
    wares: [
      "Linen for summer, wool for winter, in any colour you like. And a woollen haversack, if your pack's too small.",
      'Bolts of cloth: plain, striped or checked!',
    ],
    greet: ['Hello, dear.', 'Mind the loom!'],
    cloth: ['Linen for summer, wool for winter.', 'Every colour you see, I dyed myself.'],
    sheep: ["The shepherd's sheep give me the finest wool."],
    string: [
      "Bring me wool and I'll spin it into string for you, dear. Plain, or dyed red, orange, yellow, green, blue, purple, pink or black!",
      'One wool makes one length of string. Lovely and strong.',
    ],
    clothes: [
      'I weave the cloth, the seamstress sews it. We make a fine pair.',
      'Give the seamstress dyed string and your cloak comes out stitched in that colour. Ask her for "a red fox cloak with blue string"!',
    ],
    shop: ['Bolts of cloth, any colour you like!'],
    follow: ["My loom won't work itself."],
    ride: ["The loom can wait. I've always wanted to touch a cloud!"],
    aboard: ['The fields look like a patchwork quilt!'],
    joke: ['Why did the yarn win the race? It was on a roll!'],
    mood: ['Clack, clack, clack. Happy as can be.'],
    other: ['Hmm? Sorry, I was counting threads.', 'Over, under, over, under...'],
  },
  seamstress: {
    name: [
      "I'm the seamstress. I make the finest clothes in the village.",
      'Seamstress, dear. I can sew you anything you can wear.',
    ],
    wares: [
      'A thick fur coat for the frozen isle, a fireproof jacket for the volcano. Just ask!',
      "A traveller's cloak, a fur coat, a fireproof jacket, a vest full of pockets. Bring me the makings and I'll sew it.",
      "Bring me a veilfish from the ancient ruin and I'll sew you a cloak nobody can see. Not a deer in the woods will notice you!",
    ],
    greet: ['Oh, hello, {name}!', 'Hello, dear!'],
    clothes: [
      "Off to the frozen isle? A thick fur coat: four hides and two wool, and the cold won't touch you.",
      "Fire eel skin doesn't burn. Bring me two fire eels and two wool and I'll make you a fireproof jacket for the volcano.",
      'One outfit at a time, dear. Change in your equipments (E) whenever you like.',
      'Every stitch by hand.',
      "Three wool and a string and I'll make you a traveller's cloak. Green as the forest!",
      "Bring me pelts and I'll sew a cloak the colour of the beast: red from foxes, white from arctic foxes, grey from wolves, black from badgers, brown from rabbits.",
      'Two arctic fox pelts or two wolf pelts make a cloak warm enough for the frozen isle. The others are just for looking fine.',
      'An invisible cloak? Oh, I can. It takes the skin of a veilfish, and they only swim inside the reefs round the ancient ruin. Bring me one, with two wool and a string.',
    ],
    eel: [
      "Fire eel skin is the only thing that won't burn. Two eels and two wool and I'll sew you a fireproof jacket. The fisher knows where they bite.",
    ],
    cloth: ['I buy all my cloth from the weaver.'],
    leather: [
      "The tanner makes the belts and boots. His boots are light as anything, you'll fairly fly along. I sew hides into fur coats, and pelts into cloaks.",
    ],
    shop: ['Tunics, dresses, cloaks. Made to fit!'],
    love: ['Oh, you charmer!'],
    insult: ['Hmph! And I was about to mend your sleeve.'],
    follow: ['I have a dress to finish!'],
    ride: ['Up in all that wind? My hair! ...Oh, go on then.'],
    aboard: ['That cloud would make a lovely cloak.', 'Ooh, my hem is flapping!'],
    joke: ['I tried to sew a joke, but it came apart at the seams!'],
    mood: ['Busy, busy!'],
    other: ['Mm-hm.', 'Stand still, would you?'],
  },
  tanner: {
    name: ['Tanner. I turn hides into leather.', "I'm the tanner. I can make you boots, belts, a pouch or a tent."],
    wares: [
      "Tool belts and hunter's pouches, two hides apiece. A big kit bag for four. Strong and supple!",
      'Anything leather: boots, tool belts, pouches, straps.',
      'A camping tent: six hides, four strings and two lengths of wood for the poles.',
    ],
    greet: ['Ho there!', "Don't mind the smell."],
    leather: [
      "A tool belt takes two hides. Its four pouches carry what your pack can't.",
      "A hide sits weeks in the vat before it's ready.",
      'Fox, wolf, badger, rabbit: their pelts are too fine for my vats. Take them to the seamstress, she sews them into cloaks.',
    ],
    hunt: [
      "Deer in the western woods, boar further south. Boar's the tastier, but it bites back.",
      "Hunting? Walk, don't run. Deer hear a running Viking a mile off.",
      'Foxes, wolves, badgers and rabbits leave a pelt as well as a hide. Every one a different colour!',
    ],
    shop: ['Boots and belts! Strong and supple!'],
    clothes: ['Leather for boots, cloth for tunics. The seamstress does the rest.'],
    insult: ["I've scraped tougher hides than you."],
    follow: ["Can't leave my hides to dry crooked."],
    ride: ['Away from these hides for a while? Gladly.'],
    aboard: ["Ahh, you can't smell the tannery up here!"],
    joke: ["A tanner's favourite game? Hide and seek!"],
    mood: ['Smelly, but happy.'],
    other: ['Aye.', "Hides don't scrape themselves."],
  },
  carpenter: {
    name: [
      "Carpenter. Planks, beams, bows, bowls. If it's wood, I shape it.",
      "I'm the carpenter. Planks, ladders, bridges, and bows that shoot farther.",
    ],
    wares: [
      'Planks from a log, ladders and bridge kits from wood and string. And bring me your bow: 3 wood and 1 string makes it a longbow.',
      "Ladders, bridges, longbows and horn bows. If it's wood, I make it.",
    ],
    greet: ['Hello there! Mind the sawdust.', 'Ho! Come to see the bench?'],
    craft: ['Ask me for planks, a ladder or a bridge. Or a longbow, and a horn bow once you have one.'],
    forge: ["Iron's the smith's business. Wood is mine. Bring me your bow."],
    hunt: ['A longbow drops a deer from twice as far off as a short one. They never hear it coming.'],
    shop: ['Ladders, bridges, and bows made better! Ask me.'],
    insult: ["I've planed rougher boards than you."],
    follow: ["Can't leave glue to set on its own."],
    ride: ['Is that saddle stitched or glued? ...Ah, why not.'],
    aboard: ['Look at the roofs! I built half of those.'],
    joke: ['Why did the carpenter go to the healer? He had a splinter of doubt!'],
    mood: ['Happy as a saw in soft pine.'],
    other: ['Aye.', 'Measure twice, cut once.'],
  },
  gardener: {
    name: ["I'm the gardener. If it grows, I've grown it.", 'Gardener, seed seller, and chief carrot taster.'],
    wares: [
      'Carrot, potato, turnip, cabbage and wheat seeds, watering cans to go with them, and a harvest basket to carry it all home.',
      'Seeds by the three, and a sturdy watering can.',
    ],
    greet: ['Hello, hello! Mind the seedlings.', 'Morning! Lovely day for growing.'],
    farm: [
      'Dig a patch with a shovel in the fields by the scarecrows, east of the village. The hermit has a little garden too. The smith makes shovels.',
      'Hold a seed out of your backpack and press X by your patch to plant it.',
      "Water it once a day and it grows a step. Three good waterings and it's ripe.",
      "Eat a fruit and keep the pips. Plant those and you'll get a little fruit bush.",
      "They say a water dragon's breath waters a whole row at once. And a rainbow? Ripens anything, just like that!",
    ],
    craft: ["A shovel? That's the smith's work. A watering can, though, I sell."],
    food: ['Grow your own! Nothing tastes like a carrot you pulled yourself.', 'A turnip a day keeps the healer away.'],
    shop: ['Seeds for coin! Have a look at my board.', 'Ottar pays well for vegetables, you know.'],
    insult: ["Well! I've pulled weeds friendlier than you."],
    follow: ['And leave my seedlings? Not likely!'],
    ride: ["A bird's-eye view of my beds? Oh, yes!"],
    aboard: ["The whole island's one big garden from up here!"],
    joke: [
      'What did the big flower say to the little flower? Hi, bud!',
      'Why did the potato cross the road? It saw a fork up ahead!',
    ],
    mood: ['Rooted and happy!', 'Blooming, thank you!'],
    other: ['Mm-hm.', 'Lovely.', 'Is that so? Fancy.'],
  },
  mom: {
    name: ["I'm your mother, {name}! Did you bump your head?", 'Your mum, silly. Who else would make your breakfast?'],
    yes: ["That's my brave {lad}! Off you go, then.", 'Good! The whole island is waiting for you.'],
    no: ['Nonsense! A bit of fresh air will do you good.', 'Up you get, sleepyhead!'],
    wares: [
      'I keep this house running, love. And I make the best stew on the island.',
      'Cooking, cleaning, worrying about you. The usual.',
    ],
    greet: ['Good morning, sweetheart!', 'Morning, {name}!'],
    backpack: ['It was by your bed, last I saw.', 'Never leave home without it!'],
    food: ["Hungry? I'll get the stew on.", "The baker's bread is lovely, but mine's better."],
    help: ['Go and see the village! The smith makes a fine axe, I hear.{set:momAxe}', 'Say hello to the chief for me.'],
    follow: ["And who'll keep the house? Off you go!"],
    ride: ['Absolutely not! And you hold on tight up there!'],
    stop: ["I'm not going anywhere, dear."],
    love: ['Love you too, {name}.'],
    thanks: ["That's what mothers are for."],
    insult: ['Excuse me?! Not in this house!'],
    goodnight: ["Good night? It's the middle of the day, silly!"],
    bye: ['Be home before dark!', 'Stay safe, {name}!'],
    dragon: ["Dragons?! Not in my house you don't!"],
    hatched: ["It's adorable, but it is NOT sleeping in your bed."],
    grown: ['Wipe its feet before it comes in!'],
    joke: ['You and your jokes. You get that from your father.'],
    mood: ['Busy as ever, love.'],
    other: ["That's nice, dear.", 'Mm-hm.'],
  },
  kid: {
    name: ["I'm gonna be a dragon rider one day!", "I'm the fastest runner in the village!"],
    wares: ['I can do a cartwheel! ...Almost.', 'I can whistle with two fingers! Wanna see?'],
    greet: ['{name}! {name}! Hi!', 'Hiiii!'],
    dragon: ['I wish I had a dragon!', 'Dragons are the coolest!'],
    egg: ['A DRAGON EGG?! Where?! Can I see?!', 'If it hatches, can I name it?'],
    eggFound: ["Throw it in the VOLCANO! That's how dragons hatch! ...Right?", 'Is it hatching yet? Is it? Is it?'],
    hatched: [
      "It's SO cute! Can I pet it?",
      "{dragon}! That's the best name EVER!",
      "Is {dragon} getting bigger? I think it's getting bigger!",
    ],
    grown: ['{dragon} is HUGE now!', 'Take me flying! Pleeease!'],
    follow: ['Yay! An adventure!', 'Wait for me!'],
    ride: ['YES! YES YES YES!', "Really?! I'm gonna be a dragon rider!"],
    takeoff: ["WHEEEEE! I'm a dragon rider!"],
    aboard: ['FASTER!', 'Do a loop! Do a loop!', 'Wheeeee!', "Everyone's like ants!"],
    loop: ['AGAIN!', 'WHOAAAA!'],
    landed: ['AGAIN! AGAIN!', 'Wait till I tell everyone!'],
    leather: ["Phew! The tanner's stall stinks!"],
    places: [
      'The hot spring is the BEST! You can swim in it!',
      'I went into the forest once. Only a little way. It was dark!',
    ],
    hunt: [
      'I saw a fox up in the snowy valley! It jumped head-first into the snow!',
      'There are goats on the rocks by the hot spring. One tried to eat my shoe!',
      'Frogs live by the lake in the forest. If you get close they go PLOP!',
    ],
    food: ["The baker's honey cakes are the BEST!"],
    dance: ['Wheee!'],
    joke: ['What do dragons eat? Fire-flakes! Hahaha!'],
    insult: ["I'm telling the chief!"],
    stop: ['Awww...'],
    other: ['Whoa!', 'Cool!', 'Huh?'],
    question: ['I dunno!', 'Ask a grown-up!'],
  },
  girl: {
    name: ['I watch the clouds and dream of flying.', 'Just a girl who likes the sky.'],
    wares: ['I can name every cloud in the sky!', 'I can tell you which way the wind blows.'],
    greet: ['Oh, hello!', 'Hi, {name}!'],
    dog: [
      "Fred is my little dog. He's always chasing squirrels into the forest!",
      'Fred loves the woods past the west gate. Too much!',
    ],
    dragon: ["Lovely day for flying, isn't it?", 'Take me up there one day?'],
    love: ['Oh my! *blushes*', "{name}! You're sweet."],
    dance: ['La la la~'],
    mood: ['Wonderful! Look at that sky!'],
    follow: ['Where are we going?'],
    ride: ["Up into the sky? Oh, I'd love to!"],
    aboard: ["I'm flying! I'm really flying!", 'The clouds are even prettier up close.'],
    landed: ["I'll dream about this all week."],
  },
  archer: {
    name: ['Best shot in the village.', 'Archer. I shoot things. Quietly.'],
    wares: [
      "I shoot arrows. That's the whole job.",
      "I can hit a herring's eye at fifty paces. Want a bow? Ask the smith.",
    ],
    greet: ['Shh...', 'Quiet, please.'],
    craft: [
      'A bow takes 1 wood and 1 string. The smith will shape it, and the weaver spins string from wool.',
      'Bring the smith 1 wood and 1 string. String comes from the weaver.',
    ],
    forge: [
      'A bow takes 1 wood and 1 string. The smith will shape it, and the weaver spins string from wool.',
      'Arrows I make myself: 1 wood, 1 stone and 1 feather for five.',
    ],
    string: [
      'A good bowstring is spun from wool. The weaver does it best.',
      'No wool? Help the shepherd out. He pays in wool.',
    ],
    hunt: [
      "Deer bolt the moment you get close. Shoot from a distance, and walk, don't run.",
      "One good arrow drops a deer or a rabbit. A boar takes two, and it'll come for you after the first.",
      'A boar charging you? Get your shield up just before it hits, and let it bounce off.',
    ],
    follow: ["Can't. Practising."],
    ride: ["Can't. Practising. ...Though I'd love a shot from up there."],
    insult: ['I never miss, you know.'],
    joke: ['...Shh.'],
    dance: ['Absolutely not.'],
    other: ["Shh... I'm aiming.", 'You made me miss.'],
  },
  guard: {
    name: ['Guard of the southern gate.', 'I keep the village safe.'],
    wares: ['I guard the gate. Nobody passes without my say.', "Standing. Watching. It's harder than it looks."],
    greet: ["Halt! ...Oh, it's you.", '{name}.'],
    follow: ['I cannot leave my post.'],
    ride: ["I cannot leave my post. ...More's the pity."],
    help: ['Stay close to the village.', 'The cliffs are steep. Mind your step.'],
    insult: ['Move along.', 'Careful.'],
    dance: ['Not on duty.'],
    ship: ['Some jump off the cliffs and swim. Fools.'],
    places: [
      "Keep to the trail in the forest. It's easy to get lost.",
      "Wolves in the mountains, they say. That's why we have a wall.",
    ],
    hunt: [
      "Wild boar in the south of the forest. I've the scars to prove it.",
      'Want a boar? Bring a bow and a shield. And a friend.',
    ],
    other: ['Move along.', 'Hmm.'],
  },
  villager: {
    name: ['The village shepherd, at your service.', 'Shepherd. I look after the sheep, and they look after me.'],
    wares: [
      'I keep sheep. Their wool goes to the weaver.',
      'I can tell every one of my sheep apart. Want to meet them?',
    ],
    greet: ['Hello! Come and see my sheep!'],
    sheep: ["Fluffy, white, goes baa. They're in the pen!", 'I count them every night. Puts me right to sleep.'],
    places: ['My fields run down to the archery range. Best soil on the island.'],
    help: ['Go and give my sheep a pat. They love it!'],
    cloth: ['My sheep give the weaver her wool!'],
    follow: ["I can't leave my sheep!"],
    ride: ["The sheep can mind themselves an hour. Let's go!"],
    aboard: ['I can count the whole flock from up here!'],
    other: ["Lovely sheep, aren't they?", 'Baa? ...Sorry, habit.'],
  },
  fisher: {
    name: ["I've sailed every wave around here.", 'Fisher. I catch fish and lend out the longship.'],
    ride: ["A longship of the sky! Aye, I'm game."],
    aboard: ['I can see the shoals from up here!', "Wind's just like out at sea, only higher!"],
    wares: [
      "I can lend you the longship. She's at the dock, ready to sail.",
      'Fish, mostly. And sailing tips: hold Shift for full sail!',
    ],
    greet: ['Ahoy!', 'Ahoy there, {name}!'],
    ship: ["She's yours to sail. Fair winds!", 'Hold Shift for full sail!'],
    dive: [
      'The orcas are clever. Toss one a fish when it pokes its head up to look at you, and it may take a liking to you.',
      "A longship went down south of the bay when I was a boy. Her treasure's still on the bottom, in the wreck.",
      'Out past the reef the sea goes black. The abyss, we call it. Only a diving bell goes down that far.',
      "Dive in the shallows by the beach to start. You'll want a mask from Ottar before you try the reef.",
    ],
    fish: [
      'Biggest catch? A fish as long as the longship!',
      'Different waters, different fish: shallows, deep sea, the lake, the hot sea by the volcano. Fill your log!',
      "There's a golden fish out there somewhere. Worth a fortune to the merchant.",
    ],
    shop: [
      'Ottar the merchant buys fish for good coin. Cod and eels fetch the best price, and a golden fish... a fortune!',
    ],
    eel: [
      'Fire eels only bite in hot water. Sail up to the fire mountain, due north, and cast where the sea steams.',
      'No boat? Try the hot spring up the east stairs from the square. The odd fire eel lives in there too.',
      'A fire eel fights like a troll on the line. When it bites, tap F fast to reel it in!',
    ],
    help: ["Sail north-east. There's an old hermit out there."],
    places: [
      "Due north there's a volcano, smoking day and night. Don't sail too close.",
      'Far to the north-west lies the frozen isle. Ice and snow, even in summer.',
      'The jungle isle is a long way south-east. Palms as tall as masts, and snakes in the undergrowth. Watch your step!',
      "At the jungle isle's south-east end there's a swamp, all mud and mangroves. Crocodiles! They lie in the pools with only their eyes showing. Keep well back from the water.",
      'Stay clear of the ruin isle in the south-west. Two rings of reef in thick mist. Only way through is in from the east, round by the north, then in from the west.',
      "Due west lies Hawk Rock. Cliffs all round the top, and old Bjorn swore he hid his silver up there. Nobody's found a way up since.",
      "Far out east, past the hermit, there's Stormcrown Tor. Look for the storm cloud that never shifts.",
    ],
    tor: [
      "Stormcrown Tor lies far out east, past the hermit's isle. Look for the cloud that never moves.",
      'Never stand about on the Tor in a storm with iron on you. Lightning goes looking for metal out there.',
    ],
    hatched: [
      "{dragon} keeps eyeing my fish! Fish off the side of the longship and it'll snatch every catch before it hits the deck.",
      'Dragons and fishermen, we both love the open sea.',
    ],
    grown: ['It ate its fill out there. Mighty beast now!'],
    joke: ["What's a pirate's favourite letter? The sea!"],
    bye: ['Fair winds!'],
  },
  hermit: {
    name: ['A name? I left that on the mainland long ago.', 'Just an old man who watches the sea.'],
    wares: [
      'I remember the old stories. Ask me about the ancient ruin.',
      'I watch the sea, and I know where the dragon eggs sleep.',
    ],
    greet: ['A visitor... how rare.', 'Few sail this far out...'],
    roost: ["A roost is for grown dragons. Raise yours to its full size first, then we'll talk."],
    egg: [
      'In the ancient ruin to the south-west, a dragon egg sleeps beneath the stone. It rises only under the stars.',
      'Nine rune stones ring the egg. Wake every one by night, in the right order. The broken walls remember only the first four: count the notches.',
      'A sailor once wrote the whole order down. His note lies in a chest on one of the skerries, out in the open sea.',
      'The other skerry chests hold scraps of an old map. Each one marks where a dragon egg sleeps.',
      'Two rings of reef guard the ruin, wrapped in mist. One way through each: in from the east, round by the north.',
    ],
    eggFound: [
      'You found it! No hearth is hot enough to wake it. Take it to the fire mountain, due north of your village.',
      "A cave opens at the foot of the volcano's west face. Climb up through it, egg in hand, and throw the egg into the lava pool at the top.",
      'Fear not for the egg. The lava is its cradle. Wait at the rim, and the little one will climb out to you.',
    ],
    hatch: [
      'A dragon egg wants more heat than any hearth can give. Take it to the fire mountain, due north of your village.',
      "A cave opens at the foot of the volcano's west face. Climb up through it, egg in hand, and throw the egg into the lava pool at the top.",
      'Fear not for the egg. The lava is its cradle. Wait at the rim, and the little one will climb out to you.',
      'Go in that tunic and the heat will drive you off the mountain. Have the seamstress sew you a jacket of fire eel skin.',
    ],
    hatched: [
      'A dragon of your very own. Be kind to it.',
      'Young dragons grow strong on fish from the open sea.',
      'Other eggs sleep on the far isles... the frozen isle to the north-west, the jungle isle to the south-east, and the dune isle far to the south, where a sphinx guards a cave of treasure.',
    ],
    grown: [
      'It has grown into a true dragon. The skies are yours.',
      'A grown dragon keeps to its island. Ask it to follow, and it will.',
      'Leave two grown dragons at a roost for three days, and an egg turns up. A kind nobody has ever seen.',
      'Other eggs sleep on the far isles... the frozen isle to the north-west, the jungle isle to the south-east, and the dune isle far to the south, where a sphinx guards a cave of treasure.',
    ],
    places: [
      'The fire mountain, the frozen isle, the jungle... I have seen them all. Each one keeps a secret.',
      'Look for nests. Dragons like the wild places.',
      'Under the frozen isle runs an ice cave. A ring of ice seals its mouth; only fire gets you through. Gold in its walls, mushrooms that glow... and at the very end, something precious. Wrap up warm: the cold there bites to the bone.',
      'Far to the south lies the dune isle. A sphinx of stone guards a cave of treasure there, and lets by only those who answer its riddles.',
      "The jungle isle's heart is a maze of vine trees, and snakes lie in wait in it. One bite and you'll lie stiff as a log. A Jungle Bellow nests at the very middle.",
      'South of the vine maze the jungle sinks into a swamp. Crocodiles bask on the mud there, little dwarf crocodiles too, and a great saltwater crocodile. The gharials, with their long thin snouts, eat nothing but fish.',
      'Old Bjorn hid his hoard in a cairn on Hawk Rock, west of your village. Cliffs, rapids, thorns... he never made anything easy. Bring tools, and your wits.',
      'Far to the south-east the sea turns round and round in a great maelstrom. Let it take you: below lies a drowned grotto, where currents run one way only. A Tide Glider nests there. Take its egg, and the grotto lets you go.',
      "Far out over the eastern sea a knot of cloud never blows away. Fly a dragon up above the clouds there and you find a sky island, ringed in a maze of cloud. Sunlight, prisms, a rainbow... and a Cloud Dragon's nest under it all.",
    ],
    dragon: ['Dragons... I once saw an egg in the ancient ruin, far to the south-west.'],
    tor: [
      'On Stormcrown Tor, far to the east of here, an egg sleeps on an old barrow. Only the rain brings it out.',
      "No lava will wake the Tor's egg. That one wants the sky's own fire.",
      'A weather-watcher kept a lookout on the Tor once. He learned what draws the lightning down, and scratched it into his post.',
    ],
    help: [
      'Sail south-west to the ancient ruin. Mind the reefs, and go by night.',
      'The broken walls of the ruin remember the order of the stones.',
    ],
    ship: ['The sea brought you. It will take you back.'],
    hunt: ['Two deer share this isle with me. I never hunt them. We are old friends.'],
    eel: ['Red as embers, they swim where the sea runs hot round the fire mountain. Their skin laughs at flame.'],
    follow: ['My feet are rooted here.'],
    ride: ["These old bones? ...Oh, why not. I've waited long enough."],
    aboard: ["The ruin... I've never seen it whole from above.", 'The wind remembers the old riders.'],
    dance: ['Heh. Once, long ago...'],
    mood: ['Peaceful. Lonely. Both.'],
    other: ['Hmm...', 'The wind whispers... of a dragon egg.', 'Indeed...'],
    question: ['Ask me about the ancient ruin...', 'The rune stones hold the answer, and the walls hold the order.'],
  },
  merchant: {
    name: ['Ottar, merchant of the seven seas!', 'Ottar. I buy, I sell, I sail on.'],
    wares: [
      "Torches, arrows, a golden lure, silk for your sail, diving gear, a diving bell, and a frame pack that's crossed every mountain in Numina. Talk to me and have a look!",
      'I buy fish, meat, wool, iron, gold, glowcaps and pearls. Fair prices, mostly.',
    ],
    dive: [
      'Masks, fins, a brass helmet, a lantern that burns underwater... Ottar has it all!',
      'A diving bell for your longship, friend! Lower it anywhere, even over the abyss, and breathe at the bottom of the sea.',
      "Pearls! Bring me pearls from the giant clams and I'll pay a silver and two apiece.",
      'An orca followed my ship a whole summer once. All for a mackerel I tossed it while it was looking.',
      'They say something glows at the bottom of the abyss trench, far out to the south-west. A pearl as big as your fist!',
    ],
    greet: ['Welcome, friend! Coin in your pocket?', "Ahoy! Ottar's open for business."],
    fish: ["Cod and fire eels pay best. A golden fish? I'd give two gold and five silver!"],
    eel: [
      "Fire eels! I'll pay well for them. Or have the seamstress sew them into a jacket, if you fancy the volcano.",
    ],
    hunt: ['Raw meat, three silver a cut. Sailors get hungry!'],
    places: [
      'The ice cave on the frozen isle has gold in its walls. Bring me some!',
      "I've sailed all of Numina. Now I've dropped anchor here for good.",
      'Steer clear of the maelstrom, far out to the south-east. It swallows ships whole! Though a friend of mine swears he came back up out of it on a fountain...',
      "See that knot of cloud out east that never moves? Sailors say there's a sky island on top of it. Only a dragon could get you up there.",
    ],
    follow: ['And leave my ship? Never!'],
    ride: ['And leave my ship? Never! Fly safe, friend.'],
    joke: ['How do Vikings send secret messages? By Norse code!'],
    bye: ['Fair winds! You know where to find me.'],
    other: ['Hmm? Buying or selling?', 'Everything has a price, friend.'],
  },
  sailor: {
    name: ['Retired navigator. Sailed every strait in Numina before my knees gave out.'],
    greet: ['Ahoy, {name}! Step inside out of the breeze.', 'Hail, young sailor!'],
    ship: [
      'Keep your eyes on the wind and the skerries, {name}. The sea rewards patience.',
      'I sailed up to the volcano isle once — brought back a lump of iron for my lass.',
    ],
    dog: ['Fred? That rascal tracks half the forest across my rug! Good dog all the same.'],
    dragon: ['My girl talks of nothing else. If you take her flying, bring her back in one piece!'],
    places: [
      'Reefs ring the ancient ruin to the south-west. Slip in from the east, round by the north.',
      'The volcano isle to the north steams day and night. Bring something fireproof if you land there.',
    ],
    dive: ['Plenty of pearls and old wrecks down below, if you have the breath for it.'],
    iron: ['Brought a fine chunk of iron back from the volcano isle years ago. My daughter kept it for luck.'],
    joke: ['Why did the sailor learn the alphabet? He spent years at C!'],
    bye: ['Fair winds to you, {name}.'],
  },
  shepherdWife: {
    name: ['Just the shepherd’s wife, keeping the wool carded and the boy fed!'],
    greet: ['Hello, {name}! Come warm up by the hearth.', 'Welcome in, dear!'],
    sheep: [
      'Those sheep keep my husband busy from dawn till dusk. Softest wool on the island, though!',
      'I card the fleece right here before carrying it up to the weaver.',
    ],
    cloth: ['Clean, carded wool makes the finest yarn. The weaver and I make a good pair.'],
    food: ['Nothing beats a warm apple pie after chasing sheep — or chasing my boy!'],
    dragon: ['My boy swears he will be a dragon rider. I just hope he remembers his coat!'],
    places: ['The hot spring up the east stairs is lovely, though my son comes home soaked every time.'],
    bye: ['Mind how you go, {name}. Tell your Mum I said hello!'],
  },
  woodcutter: {
    name: ['Old woodcutter. Been felling deadfall in these pines since before you could walk.'],
    greet: ['Ho there, {name}! Come far into the trees.', 'Welcome to my hut. Mind the logs.'],
    hunt: [
      'Deer graze quiet in the clearing at dawn. Boar keep to the south woods — stay sharp.',
      'Respect the forest and it gives you plenty: timber, berries, and game.',
    ],
    dog: ['A little brown dog came tearing past my woodpile after a squirrel! Check near the clearing.'],
    places: [
      'Follow the beaten trail and you will never get lost in the western woods.',
      'Wild berry bushes grow thick in the shade out here.',
    ],
    dragon: ['Saw a shadow pass over the pines once. Biggest wings I ever laid eyes on!'],
    forge: ['The smith and carpenter both use timber I stack out here. Good seasoned pine.'],
    bye: ['Watch your footing on the roots, {name}.'],
  },
  skald: {
    name: ['Skald of the village, and wife to the Chief. I keep the old tales and tapestries.'],
    greet: ['Welcome under our roof, {name}.', 'Hail, young adventurer.'],
    dragon: [
      'The oldest sagas speak of riders who soared above the storm clouds on dragonback.',
      'Every dragon egg wakes to its own element — stone, flame, rain, or starlight.',
    ],
    egg: ['The hermit out north-east remembers more of the ancient eggs than even my songs do.'],
    places: [
      'Our ancestors charted every island in Numina, even the cloud isle high above the eastern sea.',
      'Four seasons turn these islands, and each brings its own festival round the square.',
    ],
    dance: ['Wait for the seasonal festival in the square — the whole village dances round the bonfire!'],
    mood: ['Peaceful, thank you. The hearth and the loom of stories keep me warm.'],
    bye: ['May your voyage be worth a song, {name}.'],
  },
  watchman: {
    name: ['Village watchman, off shift till dawn. The two lads at the gate have the wall for now.'],
    greet: ['Hey there, {name}. Come in — boots off if they are muddy!', 'Hail! All quiet out there?'],
    ship: ['Keep a bow ready if you sail far out. Black-sailed pirate longships prowl the deep water.'],
    hunt: ['Wild boars in the south woods will charge on sight. Ask one of us at the gate about shields.'],
    places: [
      'Wolves prowl the mountain ledges after dark. Carry a torch if you climb.',
      'The gate stands strong, day and night — three of us rotate the watch.',
    ],
    food: ['A slice of roast or a warm loaf beats cold guard rations any day.'],
    mood: ['Glad to have the helmet off for a bit!'],
    bye: ['Stay sharp out past the palisade, {name}.'],
  },
};

// After dark these take over from the replies above that only make sense by day.
const NIGHT_REPLIES = {
  default: {
    greet: ['Good evening!', 'Evening, {name}!', 'Hail, {name}! Out late?'],
    goodnight: ['Good night, {name}!', 'Sleep well!'],
    bye: ['Good night, {name}!', 'Sleep well!', 'Mind how you go in the dark.'],
    mood: ['Tired, but well.', 'Ready for my bed!'],
    help: [
      "It's late. Get some sleep, the islands will keep till morning.",
      'Talk to the chief by the great hall.',
      'Heading out at night? Take a torch.',
    ],
  },
  chief: {
    greet: ['Good evening, {name}.', 'Ah, young {name}. Out under the stars?'],
    mood: ['Tired, but the night is kind to old bones.'],
  },
  smith: {
    greet: ['Oi. Late one, {lad}?', 'Forge is still warm.'],
    mood: ['Warm. The coals keep me company.'],
  },
  baker: {
    greet: ["Evening, dear! There's a crumb or two left.", 'Hello, dear! Up late?'],
    wares: [
      "Rye loaves, honey cakes and berry pies! Tomorrow's batch is rising now.",
      "What's left of today's bread, and plenty more in the morning!",
    ],
    food: ['The last loaf of the day, still a little warm!', 'The morning batch is rising. Come back at dawn!'],
    mood: ['Floury and sleepy, thank you!'],
  },
  weaver: {
    mood: ['Tired. Clack... clack...'],
    other: ['Hmm? Sorry, I was nodding off over the loom.', 'Over, under, over... *yawn*'],
  },
  seamstress: {
    clothes: ['A warm cloak for the night air?', "Can't thread a needle in this light, dear!"],
    mood: ['Sleepy, dear!'],
  },
  tanner: {
    greet: ['Ho there! Late one, eh?', "Don't mind the smell. It's worse in the dark."],
  },
  mom: {
    greet: ['Evening, sweetheart!', "There you are, {name}! It's late."],
    goodnight: ['Good night, sweetheart. Sleep tight!', "Night night, {name}. Your bed's made."],
    yes: ['Good! Bed first, adventures in the morning.'],
    no: ['Then off to bed with you!', 'Bed, {name}. Now.'],
    food: ["There's stew keeping warm by the fire.", "Supper's long gone, but I saved you a bowl."],
    help: ["Get some sleep, love. Your bed's made.", "It's dark out. See the village in the morning."],
    bye: ["Out again, at this hour? Take a torch, and don't be long!", 'Mind the dark, {name}. Come home safe.'],
    mood: ["Tired, love. It's been a long day."],
  },
  kid: {
    greet: ["{name}! I'm not supposed to be up!", 'Shhh! Hi!'],
    mood: ['Not tired at all! *yawn*'],
  },
  girl: {
    name: ['I watch the stars and dream of flying.', 'Just a girl who likes the night sky.'],
    wares: [
      'I can name every star in the sky! ...Well, some of them.',
      'I can find the North Star. Sailors steer by it!',
    ],
    dragon: ['A dragon flight under the stars... imagine!', 'Take me up there one day?'],
    mood: ['Wonderful! Look at all those stars!'],
  },
  archer: {
    greet: ["Shh... it's late.", 'Quiet, please.'],
    other: ["Shh... I'm listening for the target.", 'Too dark to tell if you made me miss.'],
  },
  guard: {
    greet: ["Halt! Who goes there? ...Oh, it's you.", '{name}. Out late.'],
    help: ['Carry a torch after dark.', 'Stay close to the village at night.'],
  },
  villager: {
    greet: ['Shh! The sheep are sleeping.'],
    sheep: ["They're all curled up in the pen. Shh!", 'I count them every night. Puts me right to sleep.'],
    other: ['Shh... sheep sleeping.', 'Baa? ...Sorry, I was half asleep.'],
  },
  fisher: {
    greet: ['Ahoy! Fine night for it.', 'Ahoy there, {name}! Out late?'],
  },
  hermit: {
    greet: ['A visitor, by moonlight... how rare.', 'Few sail this far out, and never at night...'],
  },
  merchant: {
    greet: ["Ottar's open, even at this hour!", 'Ahoy! Late trade is still trade.'],
  },
  sailor: {
    greet: ['Ahoy, {name}. Late night for a visit — glad the lass is home safe.'],
    mood: ['Warm by the hearth, watching the stars through the window.'],
  },
  shepherdWife: {
    greet: ['Evening, dear! Just trying to get the boy into bed.'],
    mood: ['Happy to have the whole family under one roof for the night.'],
  },
  woodcutter: {
    greet: ['Out in the woods after dark, {name}? Sit by the fire a spell.'],
    mood: ['Tired arms, warm hearth. Best kind of evening.'],
  },
  skald: {
    greet: ['Good evening, {name}. The best sagas are told by firelight.'],
    mood: ['Quiet and content. Even the Chief is indoors at last.'],
  },
  watchman: {
    greet: ['Evening, {name}. Catching some rest before the dawn watch.'],
    mood: ['Resting my feet while the boys hold the gate.'],
  },
};

// What villagers make of someone they can't see under the veil cloak: a voice from nowhere (`voice`), something
// floating in the air (`float`, with {thing}), a "boo" (`boo`, or `booSeen` from someone in plain sight), a bump
// from nobody (`bump`), and the dog barking at empty air (`dog`).
const GHOST_REPLIES = {
  default: {
    voice: ["Who's there?", 'H-hello? Is someone there?', 'Did somebody say something?', 'I must be hearing things...'],
    float: ['That {thing} is floating!', 'Why is that {thing} flying about by itself?!'],
    boo: ['AAAAH! A GHOST!', 'EEEK! Spirits!'],
    booSeen: ['Ha! Nice try.', 'Boo yourself!'],
    bump: ['Eek! Something bumped me!', 'Who pushed me?!', 'Something cold just brushed past me!'],
    dog: ["Fred? What are you barking at? There's nobody there!"],
  },
  chief: {
    voice: ['Show yourself, spirit! This is my village!', 'The ancestors speak? ...Or is it the wind?'],
    boo: ['Spirits of the old riders! Forgive us!'],
    booSeen: ['I have been booed by better, child.'],
  },
  smith: {
    voice: ['Who said that? Come out where I can see you!', "Too long at the forge. Now I'm hearing voices."],
    boo: ["GAH! Get back! I've got a hammer!"],
  },
  baker: {
    voice: ["Eek! Who's there?!", 'Is... is the oven talking to me?'],
    boo: ['EEEK! Take the bread, take it all!'],
  },
  weaver: { voice: ["Who's whispering? ...Is it the loom?"] },
  seamstress: {
    voice: [
      "That voice... from nowhere. Someone's wearing my veil cloak, aren't they?",
      'I can hear you, dear. I sewed that cloak, remember?',
    ],
    boo: ["Oh! ...You won't fool me twice with my own stitching."],
  },
  tanner: { voice: ["Who's there? ...I've smelt worse than ghosts."] },
  carpenter: { voice: ['Who said that? ...Must be the woodworm.'] },
  gardener: { voice: ['Did the cabbages just speak?!'] },
  mom: {
    voice: ["{name}? I know that's you. Take off that silly cloak and come eat!"],
    float: ['{name}, put that {thing} down and take that cloak off.'],
    boo: ['Very funny, {name}.'],
    bump: ["{name}! Mind where you're walking in that thing!"],
  },
  kid: {
    voice: ['A GHOST?! COOL!', "I know you're there! I can hear you breathing!"],
    float: ['WHOA! The {thing} is FLYING!'],
    boo: ['AAAAH! ...Do it again!'],
    booSeen: ["Eek! ...I wasn't scared!"],
    bump: ["Hey! No fair, I can't see you!"],
  },
  girl: {
    voice: ['Is that the wind talking?', 'Hello? ...Spirits?'],
    dog: ["Fred, hush! You're barking at nothing!", "What can you smell, Fred? There's nobody there."],
  },
  archer: {
    voice: ['Show yourself. I never miss.', "Something's there. I can feel it."],
    boo: ['Hmph. I heard you breathing a mile off.'],
  },
  guard: {
    voice: ['HALT! Who goes there?!', 'Show yourself, or I sound the horn!'],
    boo: ['A-a ghost?! I... I cannot leave my post!'],
    bump: ['Halt! Who touched me?!'],
  },
  villager: { voice: ['Who said that? ...The sheep?!'] },
  fisher: {
    voice: ["A sea spirit?! Don't take my boat!", 'Draugr! The drowned walk again!'],
    boo: ['DRAUGR! Back to the deep with you!'],
  },
  hermit: {
    voice: ['The unseen walk among us... I knew it.', 'Ah. A veilfish cloak. I wore one, long ago.'],
    boo: ['Heh. I was a ghost before you were born.'],
  },
  merchant: {
    voice: ["Who's there? Whoever you are, keep your hands off my wares!", "I don't trade with ghosts! Show yourself!"],
    float: ["My stock doesn't walk off on its own! Who's got that {thing}?"],
  },
  sailor: {
    voice: ['A sea ghost in my own house?! Back to the deep with ye!'],
    boo: ['BLOW ME DOWN! A spirit!'],
  },
  shepherdWife: {
    voice: ['Who is there? ...If that is my boy playing tricks past bedtime!'],
    boo: ['Oh, my heart! Show yourself!'],
  },
  woodcutter: {
    voice: ['Forest spirits? I always leave a pine cone for you, honest.'],
    boo: ['Easy there! I only chop deadfall!'],
  },
  skald: {
    voice: ['Ah... the unseen cloak from the old songs. You wear it well, {name}.'],
    boo: ['Heh. An old skald knows a ghost tale when she hears one.'],
  },
  watchman: {
    voice: ['Hey! Who is in the barracks?! I am off duty, spirit!'],
    boo: ['GAH! Where did I put my spear?!'],
  },
};

// Not fooled by a "boo" from nowhere.
export const GHOST_WISE = new Set(['mom', 'seamstress', 'archer', 'hermit', 'skald']);

const lastReply = new Map();

// One of `lines`, never the same one twice running for `key`.
export function pickLine(key, lines) {
  let i = Math.floor(rand() * lines.length);
  if (lines.length > 1 && i === lastReply.get(key)) i = (i + 1) % lines.length;
  lastReply.set(key, i);
  return lines[i];
}

export function ghostReply(lookId, kind) {
  return pickLine(`ghost${lookId}${kind}`, GHOST_REPLIES[lookId]?.[kind] || GHOST_REPLIES.default[kind]);
}

export function chatTopic(text) {
  const t = text.toLowerCase();
  for (const [id, re] of TOPICS) if (re.test(t)) return id;
  return t.trim().endsWith('?') ? 'question' : 'other';
}

export function addresses(lookId, text) {
  const re = NPC_NAMES[lookId];
  return !!re && re.test(text.toLowerCase());
}

export function npcReply(lookId, topic) {
  const night = isNight();
  const lines =
    (night && NIGHT_REPLIES[lookId]?.[topic]) ||
    REPLIES[lookId]?.[topic] ||
    (night && NIGHT_REPLIES.default[topic]) ||
    REPLIES.default[topic];
  return pickLine(lookId + topic, lines);
}
