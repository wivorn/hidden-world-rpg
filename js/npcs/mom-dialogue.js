// Mom's live dialogue: talking with her through the dialogue server (and her scripted lines when it can't answer),
// the visit-long session and her memory kept in this browser, and the dialogue key that unlocks it.

import {
  has,
  isNight,
  mom,
  npcReply,
  npcSay,
  pickLine,
  player,
  sameSpace,
  saveGame,
  seenLately,
  state,
  stewLine,
  stewStatus,
  toast,
} from '../game.js';

export let momTurn = null;
// Each visit home is one conversation session: it starts with the first word to Mom after coming in, and when the
// player walks back out she sums up what was said into her insights (see server.mjs).
state.momSession = null;
// Where there's no dialogue server for this player (a static host like GitHub Pages, the game opened as a file, or a
// server locked with a key they don't have), Mom quietly sticks to her scripted lines and the game stops asking.
// Only a server that's there but can't get an answer from the model shows the "offline" notice.
let dialogueServer = true;
const noServer = (status) => status === 401 || status === 404 || status === 405 || status === 501;

// A server locked with DIALOGUE_KEY answers only requests that carry it. Opening the game once with
// #dialogue=<key> (preferred, never sent in HTTP requests/logs) or ?dialogue=<key> keeps the key in this browser
// and strips it from the address before Sentry loads (in index.html); #dialogue= on its own forgets it.
const DIALOGUE_KEY_STORE = 'hw-dialogue-key';
const dialogueKeyEntry = (() => {
  if (window.dialogueKeyEntry !== undefined) return window.dialogueKeyEntry;
  const url = new URL(location.href);
  const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
  let key = null;
  if (hashParams.has('dialogue')) {
    key = hashParams.get('dialogue');
    hashParams.delete('dialogue');
    const rest = hashParams.toString();
    url.hash = rest ? '#' + rest : '';
  } else if (url.searchParams.has('dialogue')) {
    key = url.searchParams.get('dialogue');
    url.searchParams.delete('dialogue');
  }
  if (key !== null) {
    try {
      if (key) localStorage.setItem(DIALOGUE_KEY_STORE, key);
      else localStorage.removeItem(DIALOGUE_KEY_STORE);
    } catch (e) {
      /* storage unavailable */
    }
    history.replaceState(null, '', url);
  }
  return key;
})();

// On the start screen, a little notice says whether the key from the address works on this server.
export async function checkDialogueKey() {
  const notice = document.getElementById('dialogue-notice');
  if (dialogueKeyEntry === null || !notice) return;
  const show = (kind, title, text) => {
    notice.className = 'dialogue-notice ' + kind;
    notice.replaceChildren(
      Object.assign(document.createElement('strong'), { textContent: title }),
      document.createTextNode(text),
    );
    notice.hidden = false;
    setTimeout(() => {
      notice.classList.add('gone');
      setTimeout(() => {
        notice.hidden = true;
      }, 650);
    }, 7000);
  };
  if (!dialogueKeyEntry) return show('info', 'DIALOGUE KEY FORGOTTEN', 'Mom will use her usual lines here.');
  let res;
  try {
    res = await fetch('/api/dialogue/check', {
      method: 'POST',
      headers: dialogueHeaders(),
      body: '{}',
      signal: AbortSignal.timeout(8000),
    });
  } catch (e) {
    return show('warn', 'DIALOGUE KEY SAVED', "Couldn't reach a dialogue server to check it.");
  }
  if (res.status === 401) {
    try {
      localStorage.removeItem(DIALOGUE_KEY_STORE);
    } catch (e) {
      /* storage unavailable */
    }
    return show('bad', 'DIALOGUE KEY NOT ACCEPTED', 'Check the key and open the link again.');
  }
  if (noServer(res.status))
    return show('warn', 'DIALOGUE KEY SAVED', "There's no dialogue server here, so Mom uses her usual lines.");
  if (!res.ok) return show('warn', 'DIALOGUE KEY SAVED', "Couldn't check it right now.");
  const { locked, model } = await res.json().catch(() => ({}));
  if (!locked) return show('info', 'NO KEY NEEDED', 'Live dialogue is open on this server.');
  show(
    model ? 'ok' : 'warn',
    'LIVE DIALOGUE UNLOCKED',
    model ? 'Mom will speak her own mind!' : 'But the server has no model key set yet.',
  );
}

function dialogueHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  try {
    const key = localStorage.getItem(DIALOGUE_KEY_STORE);
    if (key) headers.Authorization = 'Bearer ' + key;
  } catch (e) {
    /* storage unavailable */
  }
  return headers;
}

// Mom's memory of this adventure (what was said, her notebook of what the player told her, and her insights) lives
// in this browser, tied to the save by its conversationId, so every player and every new game has its own. It goes
// with each line to the dialogue server, which keeps nothing and sends back the updated memory.
export const MOM_MEMORY_KEY = 'hw-mom-memory';
function loadMomMemory(id = state.conversationId) {
  try {
    const stored = JSON.parse(localStorage.getItem(MOM_MEMORY_KEY));
    if (stored && stored.id === id) return stored.memory;
  } catch (e) {
    /* storage unavailable */
  }
  return {};
}
function saveMomMemory(memory, id = state.conversationId) {
  try {
    localStorage.setItem(MOM_MEMORY_KEY, JSON.stringify({ id, memory }));
  } catch (e) {
    /* storage full or unavailable */
  }
}

export function endMomSession() {
  state.momSession = null;
  const id = state.conversationId;
  const memory = loadMomMemory(id);
  if (!id || !dialogueServer || !memory.turns?.length) return;
  fetch('/api/npcs/mom/session-end', {
    method: 'POST',
    headers: dialogueHeaders(),
    body: JSON.stringify({ memory }),
    keepalive: true,
    signal: AbortSignal.timeout(15000),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((done) => {
      // only her insights change; anything said since the summary began is kept
      if (done && state.conversationId === id)
        saveMomMemory({ ...loadMomMemory(id), insights: done.insights, insightsThrough: done.insightsThrough }, id);
    })
    .catch(() => {});
}

export const withinMomEarshot = () => sameSpace(mom) && Math.hypot(player.x - mom.x, player.y - mom.y) < 80;

export async function replyAsMom(message, topic, startedStew = false) {
  if (!withinMomEarshot()) return;
  if (momTurn) return toast('MOM', 'Give her a moment to answer.');
  const turn = { stale: false, abort: new AbortController() };
  momTurn = turn;
  try {
    if (!state.conversationId) {
      state.conversationId = crypto.randomUUID();
      saveGame();
    }
    if (!dialogueServer) throw new Error('No dialogue server');
    const id = state.conversationId;
    state.momSession ||= crypto.randomUUID();
    const context = {
      name: player.name,
      hero: player.look.sex,
      day: state.dayCount,
      night: isNight(),
      backpack: has('backpack'),
      toolBelt: has('toolBelt'),
      eggStage: state.eggStage,
      stew: startedStew ? 'started' : stewStatus(),
      saw: seenLately(mom),
    };
    const response = await fetch('/api/npcs/mom/chat', {
      method: 'POST',
      headers: dialogueHeaders(),
      body: JSON.stringify({
        turnId: crypto.randomUUID(),
        session: state.momSession,
        message,
        context,
        memory: loadMomMemory(id),
      }),
      signal: AbortSignal.any([turn.abort.signal, AbortSignal.timeout(95000)]),
    });
    if (noServer(response.status)) dialogueServer = false;
    if (!response.ok) throw new Error('Dialogue unavailable');
    const { reply, memory } = await response.json();
    if (typeof reply !== 'string' || !reply.trim()) throw new Error('Empty reply');
    if (memory && state.conversationId === id) {
      // preserve newer insights if endMomSession finished while this turn was in flight
      const cur = loadMomMemory(id);
      const keepInsights = cur.insightsThrough && cur.insightsThrough !== memory.insightsThrough;
      saveMomMemory(
        keepInsights ? { ...memory, insights: cur.insights, insightsThrough: cur.insightsThrough } : memory,
        id,
      );
    }
    if (!turn.stale && withinMomEarshot()) npcSay(mom, reply, true);
    window.trackEvent?.('mom_chat', { live: true });
  } catch (e) {
    // only disable live dialogue permanently when opened from file:// (no server can exist there);
    // transient network errors still fall back to scripted lines without breaking the rest of the session
    if (e instanceof TypeError && location.protocol === 'file:') dialogueServer = false;
    if (!turn.stale && withinMomEarshot()) {
      const food =
        topic === 'food' &&
        (startedStew
          ? pickLine('stewAsked', ['Stew it is. Give me a few minutes.', "Hungry? Sit. I'll get the pot on."])
          : stewLine());
      npcSay(mom, food || npcReply('mom', topic));
      if (dialogueServer) toast('DIALOGUE OFFLINE', 'Mom is using her usual lines.');
      window.trackEvent?.('mom_chat', { live: false });
    }
  } finally {
    if (!turn.stale && withinMomEarshot()) state.playerSayT = Math.min(state.playerSayT, 0.01);
    if (momTurn === turn) momTurn = null;
  }
}
