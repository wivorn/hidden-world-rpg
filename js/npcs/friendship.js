// Friendship: how much each villager likes the player, from 0 to FRIEND_MOST points, a heart for every HEART of them.
// They start at one heart. It grows with a chat each day, gifts, helping them, and wonders they see (js/npcs/witness.js);
// mischief done to their things takes some away, and it comes back by itself over the next few mornings. Mom loves
// them whatever they do: she's always full, and not counted. Kept in the player's part of the save (js/save.js).

import {
  FRIEND_NAMES,
  GIFT_LIKES,
  GIFT_LINES,
  ITEMS,
  QUEST_FRIENDS,
  Sfx,
  carriedOut,
  defineFeature,
  emitEvent,
  faceToward,
  itemName,
  nearNpc,
  npcSay,
  npcs,
  player,
  state,
  toast,
  useUp,
} from '../game.js';

const HEART = 20;
const FRIEND_MOST = 5 * HEART;
const FRIEND_START = HEART;

// what each thing is worth
const CHAT_DAILY = 2;
const GIFT_WORTH = { loved: 8, liked: 4, other: 1 };
// seeing the player do something: for each kind of it once a day; help done for them counts most
const SEEN_WORTH = { help: 6, kind: 2, wonder: 3 };
const HELPED_THEM = 8;
const MISCHIEF_COST = 8;
const QUEST_STEP = 10;
// what comes back each morning of what mischief took
const HEALS = 4;

const isMom = (n) => n.look.id === 'mom';
const friendName = (n) => FRIEND_NAMES[n.look.id] || 'them';
export const friendPoints = (n) => (isMom(n) ? FRIEND_MOST : (n.friend ?? FRIEND_START));
export const hearts = (n) => Math.floor(friendPoints(n) / HEART);

// Changes how much `n` likes the player; a heart more shows over their head and says so.
export function befriend(n, points) {
  if (isMom(n) || !points) return;
  const was = hearts(n);
  const before = friendPoints(n);
  n.friend = Math.max(0, Math.min(FRIEND_MOST, before + points));
  if (points < 0) n.hurt = (n.hurt || 0) + before - n.friend;
  if (hearts(n) <= was) return;
  Object.assign(n, { emote: 'heart', emoteT: 1.8 });
  toast('FRIENDSHIP', `${capitalise(friendName(n))} likes you more`);
  Sfx.reward();
  emitEvent('friendship', { npc: n, hearts: hearts(n) });
}

const capitalise = (s) => s[0].toUpperCase() + s.slice(1);

// Once a day for each reason: whether `n` has already warmed to the player today for `why`.
function onceToday(n, why) {
  n.warmedBy ||= {};
  if (n.warmedBy[why] === state.dayCount) return false;
  n.warmedBy[why] = state.dayCount;
  return true;
}

// The player has talked to `n` (talk() in js/npcs/routines.js).
export function chatted(n) {
  n.met = true;
  if (n.chatDay === state.dayCount) return;
  n.chatDay = state.dayCount;
  befriend(n, CHAT_DAILY);
}

function onWitnessed({ npc: n, kind, tone, theirs }) {
  if (tone === 'mischief') return theirs && befriend(n, -MISCHIEF_COST);
  const worth = theirs && tone === 'help' ? HELPED_THEM : SEEN_WORTH[tone];
  if (worth && onceToday(n, `${tone}:${kind}`)) befriend(n, worth);
}

function onQuestStep({ quest }) {
  const n = npcs.find((v) => v.look.id === QUEST_FRIENDS[quest]);
  if (n) befriend(n, QUEST_STEP);
}

// what mischief took comes back a little each morning
function heal() {
  for (const n of npcs) {
    const back = Math.min(HEALS, n.hurt || 0);
    if (!back) continue;
    n.hurt -= back;
    n.friend = Math.min(FRIEND_MOST, friendPoints(n) + back);
  }
}

// ---------- gifts ----------

// Things that can't be given: kits to put down and tools, which do something of their own when held.
const KEEPS = new Set(['ladder', 'bridge', 'campfire', 'tent', 'grapple', 'saddle', 'shovel', 'wateringCan', 'rope']);
const giftable = (id) => ITEMS[id].stack && !ITEMS[id].worn && !ITEMS[id].tool && !KEEPS.has(id);

// The villager the player could give what they're holding to; null if none.
export function giftTarget() {
  const id = carriedOut();
  return id && giftable(id) ? nearNpc() : null;
}

export const giftPrompt = (n) => `SPACE  Give the ${itemName(carriedOut())} to ${friendName(n)}`;

const howLiked = (n, id) =>
  GIFT_LIKES[n.look.id]?.loves.includes(id) ? 'loved' : GIFT_LIKES[n.look.id]?.likes.includes(id) ? 'liked' : 'other';

export function giveGift(n) {
  const id = carriedOut();
  useUp(id);
  faceToward(player, n.x - player.x, n.y - player.y);
  if (!n.fixed) faceToward(n, player.x - n.x, player.y - n.y);
  Sfx.drop();
  const pick = (lines) => lines[state.dayCount % lines.length];
  if (isMom(n)) return npcSay(n, pick(GIFT_LINES.mom));
  n.met = true;
  if (!onceToday(n, 'gift')) return npcSay(n, pick(GIFT_LINES.again));
  const how = howLiked(n, id);
  Object.assign(n, { emote: how === 'other' ? 'smile' : 'heart', emoteT: 1.8 });
  npcSay(n, pick(GIFT_LINES[how]));
  befriend(n, GIFT_WORTH[how]);
}

defineFeature({
  id: 'friendship',
  on: { witnessed: onWitnessed, questStep: onQuestStep, morning: heal },
});
