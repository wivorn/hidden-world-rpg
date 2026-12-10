// Touch screens have no keys, so along the bottom right there's a button for every key that would do something right
// now (made from the prompt), RUN standing in for SHIFT, the chat button, the joystick setting, and taps on the world.

import {
  EDIBLE,
  ITEMS,
  PROMPT_KEY,
  action,
  aloft,
  bag,
  cam,
  canBreathe,
  canRise,
  carriedOut,
  chatForm,
  chatInput,
  closePile,
  clutched,
  dropAt,
  endStick,
  hotbar,
  itemName,
  keys,
  landingSpot,
  moveStick,
  nearSkyEgg,
  openBoard,
  overCrater,
  overWater,
  pickUp,
  pileOpen,
  pirateFlightPrompt,
  player,
  pointerPos,
  pressKey,
  primary,
  promptText,
  releaseKey,
  screenCanvas,
  signAt,
  sky,
  snatchable,
  startStick,
  started,
  state,
  stick,
  storageSet,
  swoopLabel,
  swoopable,
  takeable,
  throwAllLabel,
  toast,
  toggleIcon,
  touchScreen,
  touchWords,
  viewer,
  wreckBelow,
} from '../game.js';

// Touch screens have no keys, so along the bottom right, beside the chat button, there's a button for every key that
// would do something right now: RUN, standing in for SHIFT, and whatever else the player could do where they are.
// With the joystick on, a thumb anywhere on the world steers.
const actionsEl = document.getElementById('actions');
const runBtn = document.getElementById('act-run');
const chatBtn = document.getElementById('chat-btn');
const stickBtn = document.getElementById('stick-btn');
let actionsShown = '';

// The key a prompt names, as pressed: its code and whether with SHIFT. SHIFT on its own is the RUN button's.
const ACT_KEYS = {
  SPACE: ['Space'],
  'SPACE or F': ['Space'],
  'SHIFT + SPACE': ['Space', true],
  F: ['KeyF'],
  E: ['KeyE'],
  R: ['KeyR'],
  T: ['KeyT'],
  U: ['KeyU'],
  B: ['KeyB'],
  'SHIFT+F': ['KeyF', true],
  G: ['KeyG'],
  X: ['KeyX'],
  ENTER: ['Enter'],
};
// A button's name is the verb of what it does, and the little word after it, or after "it", if there is one: "Climb
// up the ladder" is CLIMB UP, "Take it down" TAKE DOWN. These read better by another name.
const ACT_NAMES = [
  [/^Ride\b/, 'MOUNT'],
  [/^Put the saddle\b/, 'SADDLE'],
  [/^See what\b/, 'SHOP'],
  [/^Splash dive\b/, 'DIVE'],
  [/^Open your equipments\b/, 'GEAR'],
  [/alight\b|^Light your torch\b/, 'BURN'],
  [/^Pick from\b/, 'PICK UP'],
  [/^Throw all\b/, 'THROW ALL'],
  [/^Sleep\b/, 'SLEEP'],
  [/^Let go\b/, 'LET GO'],
  [/^Toss a fish\b/, 'FEED'],
  [/^Prise open\b/, 'OPEN'],
  [/^Reach into\b/, 'TAKE'],
];
const ACT_PARTICLES = new Set(['up', 'down', 'in', 'into', 'out', 'over', 'on', 'off', 'back', 'ashore', 'again']);

function actName(label) {
  const named = ACT_NAMES.find(([re]) => re.test(label));
  if (named) return named[1];
  const [verb, ...rest] = label
    .replace(/\(.*?\)|[!.,]/g, '')
    .trim()
    .split(/\s+/);
  const next = rest[0] === 'it' ? rest[1] : rest[0];
  return (ACT_PARTICLES.has(next) ? `${verb} ${next}` : verb).toUpperCase();
}

// In the saddle the buttons hold still, whatever the dragon is over or doing: SPACE for what it does here, F the breath
// and R the loop, each greyed out while it can't be used, as through a dive.
function flightActions() {
  const f = state.flight;
  const free = f.mode === 'fly' && f.loop < 0;
  const act = (code, name, label, on) => ({ code, shift: false, name, label, off: !on });
  const space = aloft()
    ? nearSkyEgg()
      ? ['SCOOP', 'Scoop up the egg']
      : null
    : overCrater()
      ? ['DROP EGG', 'Drop the egg into the volcano']
      : clutched
        ? pirateFlightPrompt()?.startsWith('SPACE')
          ? ['DROP', pirateFlightPrompt().replace('SPACE  ', '')]
          : null
        : snatchable()
          ? ['GRAB', pirateFlightPrompt().replace('SPACE  ', '')]
          : wreckBelow()
            ? ['JUMP OFF', 'Jump off and dive for the wreck']
            : swoopable(f)
              ? ['SWOOP', swoopLabel(f)]
              : landingSpot()
                ? ['LAND', 'Land']
                : overWater(f)
                  ? ['DIVE', 'Splash dive']
                  : null;
  return [
    act(
      'Space',
      ...(space || (aloft() ? ['SCOOP', 'Nothing to scoop up here'] : ['LAND', 'Find open ground to land'])),
      free && !!space && !sky.shift,
    ),
    act('KeyF', 'BEAM', 'Breathe (hold to charge)', canBreathe(f) && (f.fireCd <= 0 || f.charge != null)),
    act('KeyR', ...(state.BREATH === 'rainbow' ? ['ARC', 'Rainbow arc'] : ['LOOP', 'Loop']), free),
    act('KeyU', aloft() ? 'DOWN' : 'UP', aloft() ? 'Drop below the clouds' : 'Fly up above the clouds', canRise()),
  ];
}

// Include the prompt's actions, plus actions for items held or set down.
function touchActions() {
  if (state.flight) return flightActions();
  const acts = [];
  const add = (key, label) => {
    const digit = /^\d+$/.test(key);
    const slot = digit ? +key || 10 : 0;
    const [code, shift = false] = digit ? [`Digit${slot % 10}`] : ACT_KEYS[key] || [];
    if (!code || acts.some((a) => a.code === code && a.shift === shift)) return;
    const name = digit && hotbar[slot - 1] ? `READY ${ITEMS[hotbar[slot - 1]].name.toUpperCase()}` : actName(label);
    acts.push({ code, shift, label, name });
  };
  // Fishing keeps its touch action even when the fight hint has no leading key.
  if (player.fishing && primary() === 'rod') add('F', 'Reel in');
  for (const part of (promptText || '').split(/\s+·\s+/)) {
    const m = part.match(PROMPT_KEY);
    if (m) add(m[1], m[2]);
  }
  const id = carriedOut();
  if (id && EDIBLE[id]) {
    add('F', `Eat the ${itemName(id)}`);
    add('SHIFT+F', `Throw the ${itemName(id)}`);
  }
  if (id) add('F', `Throw the ${itemName(id)}`);
  if (id && bag[id] > 1) add('SHIFT+F', throwAllLabel(id));
  if (id && !state.hop && !viewer.naming) add('X', `Drop the ${itemName(id)}`);
  const t = takeable();
  if (t && !acts.some((a) => a.name === actName(t.label))) add('G', t.label);
  return acts;
}

export function updateActions() {
  if (!touchScreen.matches || !started) return;
  const run = state.flight ? 'BOOST' : state.sail ? 'FULL SAIL' : 'RUN';
  const acts = touchActions();
  const shown = [run, ...acts.map((a) => `${a.code}${a.shift}${a.name}${a.label}${!!a.off}`)].join('|');
  if (shown !== actionsShown) {
    actionsShown = shown;
    runBtn.textContent = run;
    placeActs(acts);
  }
  renderBreathCharge();
}

// A button that's still wanted stays where it is and only takes on its new look, so one held down isn't swapped out
// from under the thumb.
function placeActs(acts) {
  const old = new Map([...actionsEl.children].filter((b) => b !== runBtn).map((b) => [b.dataset.act, b]));
  const btns = acts.map((a) => {
    const key = `${a.code}${a.shift}`;
    const btn = old.get(key) || actButton();
    old.delete(key);
    btn.dataset.act = key;
    btn.act = a;
    if (btn.textContent !== a.name) btn.textContent = a.name;
    btn.disabled = !!a.off;
    btn.setAttribute('aria-label', touchWords(a.label));
    return btn;
  });
  for (const btn of old.values()) btn.remove();
  btns.forEach((btn, i) => {
    const at = actionsEl.children[i + 1] || null;
    if (at !== btn) actionsEl.insertBefore(btn, at);
  });
}

// Holding BEAM fills it from the left as the breath charges, and lights it up once it's full.
function renderBreathCharge() {
  const btn = actionsEl.querySelector('[data-act="KeyFfalse"]');
  if (!btn) return;
  const c = state.flight && state.flight.charge != null ? Math.round(state.flight.charge * 20) / 20 : null;
  if (btn.charge === c) return;
  btn.charge = c;
  btn.classList.toggle('charging', c != null);
  btn.classList.toggle('charged', c === 1);
  btn.style.setProperty('--charge', c ?? 0);
}

function actButton() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'act';
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (btn.act.code !== 'Enter' && !btn.act.off) pressAct(btn.act, e.pointerId);
  });
  // The chat only takes the keyboard on a click; Enter or Space on a focused button also comes this way.
  btn.addEventListener('click', (e) => {
    if (btn.act.code === 'Enter') {
      showChat(true);
      chatInput.focus();
    } else if (!e.detail && !btn.act.off) {
      pressAct(btn.act);
      releaseKey(btn.act.code);
    }
  });
  return btn;
}

// Held like the key, so F still charges, draws and winds up, until the finger that pressed it lets go, whatever the
// other fingers do; the button may be gone by then.
function pressAct(a, pointerId) {
  pressKey(a.code, a.shift);
  keys.add(a.code);
  if (pointerId == null) return;
  const up = (e) => {
    if (e.type !== 'blur' && e.pointerId !== pointerId) return;
    releaseKey(a.code);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    window.removeEventListener('blur', up);
  };
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  window.addEventListener('blur', up);
}

function holdRun(on) {
  viewer.touchBoost = on;
  runBtn.classList.toggle('held', on);
}

runBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  runBtn.setPointerCapture(e.pointerId);
  holdRun(true);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  runBtn.addEventListener(type, () => holdRun(false));

// The button opens the chat and closes it again. Pressing it can blur the chat, which closes it before the click
// lands, so whether it was open is taken on the way down.
let chatWasOpen = false;

function showChat(open) {
  chatForm.classList.toggle('open', open);
  chatBtn.setAttribute('aria-expanded', String(open));
}

chatBtn.addEventListener('pointerdown', (e) => {
  chatWasOpen = chatForm.classList.contains('open');
  e.preventDefault();
});
chatBtn.addEventListener('mousedown', (e) => e.preventDefault());
chatBtn.addEventListener('click', (e) => {
  const open = e.detail ? chatWasOpen : chatForm.classList.contains('open');
  if (open) {
    chatInput.blur();
    showChat(false);
    return;
  }
  showChat(true);
  chatInput.focus();
});
chatInput.addEventListener('blur', () => {
  showChat(false);
  window.scrollTo(0, 0);
});
// The chat bar rides on top of the on-screen keyboard.
if (window.visualViewport) {
  const vv = window.visualViewport;
  vv.addEventListener('resize', () => {
    document.documentElement.style.setProperty(
      '--kb',
      `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`,
    );
  });
}

function renderStickBtn() {
  stickBtn.hidden = !touchScreen.matches;
  stickBtn.setAttribute('aria-pressed', String(viewer.stickOn));
}

stickBtn.addEventListener('click', () => {
  viewer.stickOn = !viewer.stickOn;
  storageSet('hw-stick', viewer.stickOn ? '1' : '0');
  renderStickBtn();
  stickBtn.blur();
  toast(
    'JOYSTICK',
    viewer.stickOn
      ? 'On: hold anywhere on the world and drag to walk, tap to act'
      : 'Off: hold a finger where you want to go',
    true,
  );
});
toggleIcon(stickBtn, 'stick');
toggleIcon(chatBtn, 'chat');
renderStickBtn();

// A tap on something lying about picks it up, and on a notice board reads it.
function tapWorld(p) {
  const [wx, wy] = [p.x / viewer.zoom + Math.round(cam.x), p.y / viewer.zoom + Math.round(cam.y)];
  const d = started && !viewer.naming && dropAt(wx, wy);
  if (d) {
    pickUp(d);
    return true;
  }
  const board = started && !viewer.naming && !state.flight && !state.sail && signAt(wx, wy);
  if (board) {
    openBoard(board.shop);
    return true;
  }
  return false;
}

screenCanvas.addEventListener('pointerdown', (e) => {
  if (pileOpen) {
    e.preventDefault();
    closePile();
    return;
  }
  const p = pointerPos(e);
  if (e.pointerType === 'touch' && viewer.stickOn && started && !viewer.naming) {
    if (stick) return;
    e.preventDefault();
    screenCanvas.setPointerCapture(e.pointerId);
    startStick(e, p);
    return;
  }
  if (tapWorld(p)) {
    e.preventDefault();
    return;
  }
  if (viewer.pointer) return;
  viewer.pointer = p;
  viewer.pointerId = e.pointerId;
  viewer.pointerDownAt = state.time;
  screenCanvas.setPointerCapture(e.pointerId);
});
screenCanvas.addEventListener('pointermove', (e) => {
  if (stick && e.pointerId === stick.id) moveStick(pointerPos(e));
  else if (viewer.pointer && e.pointerId === viewer.pointerId) viewer.pointer = pointerPos(e);
});
// A quick tap that didn't drag acts, as SPACE does, on either half.
const endPointer = (e) => {
  if (stick && e.pointerId === stick.id) {
    const tap = e.type === 'pointerup' && state.time - stick.t < 0.2 && Math.hypot(stick.dx, stick.dy) < 10;
    const p = { x: stick.x0, y: stick.y0 };
    endStick();
    if (tap && !tapWorld(p)) action();
    return;
  }
  if (!viewer.pointer || e.pointerId !== viewer.pointerId) return;
  if (e.type === 'pointerup' && state.time - viewer.pointerDownAt < 0.2) action();
  viewer.pointer = null;
};
screenCanvas.addEventListener('pointerup', endPointer);
screenCanvas.addEventListener('pointercancel', endPointer);
screenCanvas.addEventListener('lostpointercapture', endPointer);
