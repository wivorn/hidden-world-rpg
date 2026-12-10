import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

// A stand-in model server that records every request and answers with `answer(body)`, and the dialogue server
// pointed at it. Returns a way to post to the dialogue server and the recorded calls.
async function start(t, answer, env = {}) {
  const calls = [];
  const provider = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks));
    calls.push({ path: req.url, auth: req.headers.authorization, ...body });
    res.end(JSON.stringify({ choices: [{ message: { content: answer(body) } }] }));
  });
  provider.listen(0, '127.0.0.1');
  await once(provider, 'listening');
  t.after(() => provider.close());
  const server = spawn(process.execPath, [new URL('../server.mjs', import.meta.url).pathname], {
    env: {
      ...process.env,
      PORT: '0',
      LLM_MODEL: 'test-model',
      LLM_REASONING_EFFORT: 'none',
      LLM_API_KEY: 'test-key',
      LLM_BASE_URL: 'http://127.0.0.1:' + provider.address().port + '/v1/',
      DIALOGUE_KEY: '',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const [ready] = await once(server.stdout, 'data');
  // the address from "Numina is running at http://…", which may arrive together with the lines after it
  const base = /http:\/\/\S+/.exec(ready.toString())[0];
  const post = (path, body, headers = {}) =>
    fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  return { calls, base, post };
}

const isNotebook = (c) => c.messages[0].content.startsWith('Index personal');
const isSummary = (c) => c.messages[0].content.startsWith('You are Mom, writing private notes');
const replies = (calls) => calls.filter((c) => !isNotebook(c) && !isSummary(c));

test('a compatible provider, memory carried by the game, recall, and the scripted shortcuts', async (t) => {
  const { calls, base, post } = await start(t, (body) =>
    isNotebook(body)
      ? 'dragon name'
      : body.messages.at(-1).content.includes('Your child says: "I miss dad"')
        ? 'I miss him too, love.'
        : 'Fern, love.',
  );
  const context = {
    name: 'Astra',
    hero: 'female',
    day: 2,
    night: false,
    backpack: true,
    toolBelt: false,
    eggStage: 'ruin',
  };
  // one save's memory, kept here the way the browser keeps it
  let memory = {};
  const say = async (message, extra = {}) => {
    const res = await post('/api/npcs/mom/chat', { turnId: randomUUID(), message, context, memory, ...extra });
    const body = await res.json();
    if (!extra.memory) memory = body.memory;
    return body;
  };

  const first = { turnId: randomUUID(), message: 'I choose Fern.', context, memory };
  const answered = await (await post('/api/npcs/mom/chat', first)).json();
  assert.equal(answered.reply, 'Fern, love.');
  // the reply and the notebook entry for what was said come back together
  assert.equal(calls.length, 2);
  assert.ok(
    calls.every((c) => c.path === '/v1/chat/completions' && c.model === 'test-model' && c.auth === 'Bearer test-key'),
  );
  assert.ok(calls.every((c) => c.reasoning_effort === 'none'));
  const system = replies(calls)[0].messages[0].content;
  assert.match(system, /ten years ago/i);
  assert.match(system, /has not found a dragon egg/);
  assert.match(system, /your daughter.*she\/her/);
  assert.doesNotMatch(system, /"eggStage"|"ruin"/);
  assert.deepEqual(
    answered.memory.turns.map((turn) => [turn.turnId, turn.player, turn.mom]),
    [[first.turnId, 'I choose Fern.', 'Fern, love.']],
  );
  assert.deepEqual(answered.memory.facts, [{ key: 'dragon name', quote: 'I choose Fern.', turnId: first.turnId }]);
  assert.equal(answered.memory.factsThrough, first.turnId);
  memory = answered.memory;

  // a turn sent again with the memory that has it gets the same answer, without asking the model
  const before = calls.length;
  assert.equal((await (await post('/api/npcs/mom/chat', { ...first, memory })).json()).reply, 'Fern, love.');
  assert.equal(calls.length, before);
  assert.equal((await post('/api/npcs/mom/chat', { ...first, memory, message: 'Different message' })).status, 409);

  await say('Do you remember?');
  assert.match(replies(calls).at(-1).messages.at(-1).content, /dragon name: I choose Fern/);
  // another save's memory knows nothing of it
  await say('Do you remember?', { memory: {}, context: { ...context, hero: 'male' } });
  assert.match(replies(calls).at(-1).messages[0].content, /your son.*he\/him/);
  assert.doesNotMatch(replies(calls).at(-1).messages.at(-1).content, /dragon name: I choose Fern/);

  assert.equal((await say('What dragon name did I pick?')).reply, 'You told me, “I choose Fern.”');
  assert.match((await say('What dragon name did I pick?', { memory: {} })).reply, /Remind me/);
  assert.equal(
    (await say('Mom, what happened to Dad?')).reply,
    "Your dad sailed out one day. He said he had to find something very important and promised he'd be back. That was ten years ago, love. He never came back.",
  );
  for (const backpack of [false, true]) {
    const { reply } = await say('Mom, where’s my backpack?', { context: { ...context, backpack } });
    assert.equal(reply, backpack ? "It's on your back, sweetheart." : "It's beside your bed, love.");
  }

  for (const [message, expected] of [
    ['I miss dad', 'I miss him too, love.'],
    ['Do you miss Dad too?', 'Fern, love.'],
    ['I miss Dad. Do you think he’ll come back?', 'Fern, love.'],
    ['I’m worried I’ll forget my backpack.', 'Fern, love.'],
    ['Do you remember Dad?', 'Fern, love.'],
  ]) {
    const count = replies(calls).length;
    assert.equal((await say(message)).reply, expected);
    assert.equal(replies(calls).length, count + 1);
    assert.ok(replies(calls).at(-1).messages.at(-1).content.endsWith(JSON.stringify(message)));
  }

  // memory is trimmed to its limits, and anything malformed in it is dropped
  const flood = Array.from({ length: 90 }, (_, i) => ({
    turnId: randomUUID(),
    day: 1,
    player: 'line ' + i,
    mom: 'ok',
  }));
  const notebookCalls = calls.filter(isNotebook).length;
  const trimmed = await say('Hello again', {
    memory: { turns: [...flood, { turnId: 'nope', player: 1 }], facts: [{ key: 7 }], insights: ['x'.repeat(500)] },
  });
  assert.equal(trimmed.memory.turns.length, 60);
  assert.equal(trimmed.memory.turns.at(-1).player, 'Hello again');
  // a backlog of unlabelled lines costs at most one notebook call; older unlabelled lines are skipped
  assert.equal(calls.filter(isNotebook).length - notebookCalls, 1);
  assert.deepEqual(
    trimmed.memory.facts.map((f) => f.quote),
    ['Hello again'],
  );
  assert.equal(trimmed.memory.factsThrough, trimmed.memory.turns.at(-1).turnId);
  assert.equal(trimmed.memory.insights[0].length, 200);
  assert.equal(
    (
      await post('/api/npcs/mom/chat', {
        turnId: randomUUID(),
        message: 'x',
        context,
        memory: { pad: 'x'.repeat(100 * 1024) },
      })
    ).status,
    413,
  );

  // only the game's own pages (explicit allowlist or Host) may call in; spoofed X-Forwarded-Host is rejected
  const fromPage = (origin, headers = {}) =>
    post(
      '/api/npcs/mom/chat',
      { turnId: randomUUID(), message: 'Do you remember?', context, memory },
      { origin, ...headers },
    );
  assert.equal((await fromPage(base)).status, 200);
  assert.equal((await fromPage('https://numina-rpg.web.app')).status, 200);
  assert.equal((await fromPage('https://evil.example')).status, 403);
  assert.equal((await fromPage('https://evil.example', { 'x-forwarded-host': 'evil.example' })).status, 403);
  assert.equal((await fromPage('https://numina.web.app', { 'x-forwarded-host': 'numina.web.app' })).status, 403);
  assert.equal((await post('/api/npcs/mom/chat', { turnId: '../bad', message: 'hi', context, memory })).status, 400);
  assert.equal(
    (
      await post('/api/npcs/mom/chat', {
        turnId: randomUUID(),
        message: 'hi',
        context: { ...context, hero: 'attacker' },
        memory,
      })
    ).status,
    400,
  );
  assert.equal((await fetch(base + '/server.mjs')).status, 404);
  assert.equal((await fetch(base + '/.env')).status, 404);
});

test('sessions: this visit in full, the last talk as a recap, and insights summed up on leaving the house', async (t) => {
  const { calls, post } = await start(t, (body) =>
    isNotebook(body)
      ? 'NONE'
      : isSummary(body)
        ? 'Here are my notes:\n- They are nervous about the dark woods.\n- They want to call their first dragon Fern.'
        : 'Mm, love.',
  );
  const context = {
    name: 'Astra',
    hero: 'female',
    day: 3,
    night: false,
    backpack: true,
    toolBelt: true,
    eggStage: 'ruin',
  };
  let memory = {};
  const say = async (session, message) => {
    const res = await post('/api/npcs/mom/chat', { turnId: randomUUID(), session, message, context, memory });
    assert.equal(res.status, 200);
    memory = (await res.json()).memory;
  };
  const leave = async () => {
    const done = await (await post('/api/npcs/mom/session-end', { memory })).json();
    memory = { ...memory, insights: done.insights, insightsThrough: done.insightsThrough };
    return done;
  };
  const lastReply = () => replies(calls).at(-1);

  // the first visit: each line hears the visit so far, word for word
  const first = randomUUID();
  await say(first, 'The woods scare me at night');
  await say(first, 'I want to call my dragon Fern');
  assert.deepEqual(
    lastReply()
      .messages.slice(1, -1)
      .map((m) => m.content),
    ['The woods scare me at night', 'Mm, love.'],
  );
  assert.doesNotMatch(lastReply().messages[0].content, /end of your last conversation|understand about your child/);

  // walking out sums it up into her insights
  const ended = await leave();
  assert.equal(ended.summarized, 2);
  assert.deepEqual(ended.insights, [
    'They are nervous about the dark woods.',
    'They want to call their first dragon Fern.',
  ]);
  assert.equal(ended.insightsThrough, memory.turns.at(-1).turnId);
  assert.equal(JSON.parse(calls.find(isSummary).messages[1].content).newConversation.length, 2);
  // with nothing new said, leaving again doesn't call the model
  const before = calls.length;
  assert.equal((await leave()).summarized, 0);
  assert.equal(calls.length, before);

  // the next visit starts fresh, with the insights and the end of the last talk kept out of role: 'system' (passed as
  // quoted data in the user message instead, so client-tampered memory cannot inject system instructions)
  const second = randomUUID();
  await say(second, 'I am back!');
  const system = lastReply().messages[0].content;
  const user = lastReply().messages.at(-1).content;
  assert.doesNotMatch(system, /They are nervous about the dark woods|I want to call my dragon Fern/);
  assert.match(user, /private notes about your child[\s\S]*They are nervous about the dark woods\./);
  assert.match(user, /end of your last conversation[\s\S]*"I want to call my dragon Fern"/);
  assert.equal(lastReply().messages.length, 2);

  // the summary after that covers only what was said since
  await leave();
  const input = JSON.parse(calls.filter(isSummary).at(-1).messages[1].content);
  assert.deepEqual(
    input.newConversation.map((turn) => turn.child),
    ['I am back!'],
  );
  assert.equal(input.yourNotesSoFar.length, 2);
});

test('with DIALOGUE_KEY set, only requests carrying the key reach the model', async (t) => {
  // LOCK_LOCAL: these requests come from this computer, which otherwise needs no key
  const { calls, post } = await start(t, () => 'Hello, love.', { DIALOGUE_KEY: 'open-sesame-1234', LOCK_LOCAL: '1' });
  const turn = () => ({
    turnId: randomUUID(),
    message: 'Hi Mom',
    memory: {},
    context: { name: 'Astra', hero: 'female', day: 1, night: false, backpack: true, toolBelt: true, eggStage: 'ruin' },
  });
  for (const headers of [
    {},
    { authorization: 'Bearer wrong' },
    { authorization: 'open-sesame-1234' },
    { authorization: 'Bearer open-sesame-12345' },
  ]) {
    assert.equal((await post('/api/npcs/mom/chat', turn(), headers)).status, 401);
    assert.equal((await post('/api/npcs/mom/session-end', { memory: {} }, headers)).status, 401);
    assert.equal((await post('/api/dialogue/check', {}, headers)).status, 401);
  }
  // the start screen's key check says the key works, without a model call
  const check = await post('/api/dialogue/check', {}, { authorization: 'Bearer open-sesame-1234' });
  assert.deepEqual(await check.json(), { locked: true, model: true });
  assert.equal(calls.length, 0);
  const res = await post('/api/npcs/mom/chat', turn(), { authorization: 'Bearer open-sesame-1234' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).reply, 'Hello, love.');
});

test('playing on this computer needs no dialogue key, but the deployed game does', async (t) => {
  const turn = {
    turnId: randomUUID(),
    message: 'Hi Mom',
    memory: {},
    context: { name: 'Astra', hero: 'female', day: 1, night: false, backpack: true, toolBelt: true, eggStage: 'ruin' },
  };
  const local = await start(t, () => 'Hello, love.', { DIALOGUE_KEY: 'open-sesame-1234' });
  const res = await local.post('/api/npcs/mom/chat', turn);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).reply, 'Hello, love.');
  assert.deepEqual(await (await local.post('/api/dialogue/check', {})).json(), { locked: false, model: true });
  // on Cloud Run every request is locked, wherever it seems to come from
  const cloud = await start(t, () => 'Hello, love.', { DIALOGUE_KEY: 'open-sesame-1234', K_SERVICE: 'numina' });
  assert.equal((await cloud.post('/api/npcs/mom/chat', turn)).status, 401);
});

test('burst requests to dialogue endpoints are rate-limited with 429 and Retry-After', async (t) => {
  const { post } = await start(t, () => 'Hello, love.', {
    DIALOGUE_KEY: 'open-sesame-1234',
    LOCK_LOCAL: '1',
    RATE_LIMIT_CHECK: '2',
    RATE_LIMIT_CHAT: '2',
  });
  // brute-forcing /api/dialogue/check hits 429 after the limit
  assert.equal((await post('/api/dialogue/check', {}, { authorization: 'Bearer bad1' })).status, 401);
  assert.equal((await post('/api/dialogue/check', {}, { authorization: 'Bearer bad2' })).status, 401);
  const blockedCheck = await post('/api/dialogue/check', {}, { authorization: 'Bearer open-sesame-1234' });
  assert.equal(blockedCheck.status, 429);
  assert.ok(Number(blockedCheck.headers.get('retry-after')) >= 1);

  const turn = () => ({
    turnId: randomUUID(),
    message: 'Hi Mom',
    memory: {},
    context: { name: 'Astra', hero: 'female', day: 1, night: false, backpack: true, toolBelt: true, eggStage: 'ruin' },
  });
  const auth = { authorization: 'Bearer open-sesame-1234' };
  assert.equal((await post('/api/npcs/mom/chat', turn(), auth)).status, 200);
  assert.equal((await post('/api/npcs/mom/chat', turn(), auth)).status, 200);
  const blockedChat = await post('/api/npcs/mom/chat', turn(), auth);
  assert.equal(blockedChat.status, 429);
  assert.ok(Number(blockedChat.headers.get('retry-after')) >= 1);
});
