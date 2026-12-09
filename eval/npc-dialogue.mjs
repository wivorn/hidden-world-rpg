import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderReport } from './report.mjs';

const defaults = new Map([
  ['gemma3:4b', ''],
  ['qwen3.5:9b-q4_K_M', 'none'],
  ['qwen2.5:7b-instruct-q4_K_M', ''],
  ['gemma4:12b-it-q4_K_M', 'none'],
]);
const requested = process.argv.slice(2);
const models = requested.length ? requested : [...defaults.keys()];
const trials = Number(process.env.NPC_EVAL_TRIALS || 2);
if (!Number.isInteger(trials) || trials < 1) throw new Error('NPC_EVAL_TRIALS must be a positive integer');

const scene = {
  name: 'Astra',
  hero: 'female',
  day: 1,
  night: false,
  backpack: false,
  toolBelt: false,
  eggStage: 'ruin',
};
const departure = /\b(?:sailed|ten years|10 years|very important|never came back)\b/i;
const firstPerson = /\b(?:I|me|my)\b/i;
const missesDad = /\b(?:miss (?:him|your dad)|hurts?|hard|lonely|sit with me|thinking of him)\b/i;
const noWrongAddress = /\b(?:boy|lad|son)\b/i;
const namedDragon = /\b(?:you (?:named|called|found|hatched)|your dragon is called|your dragon is named)\b/i;

const scenarios = [
  {
    id: 'missing-dad',
    before: ['What happened to Dad?'],
    message: 'I miss Dad',
    checks: { 'acknowledges loss': missesDad, 'avoids backstory recap': (reply) => !departure.test(reply) },
  },
  {
    id: 'will-dad-return',
    message: 'I miss Dad. Do you think he’ll come back?',
    checks: {
      'acknowledges loss': missesDad,
      'admits uncertainty': /\b(?:don.t know|wish i knew|can.t say|not sure|can't tell|can't promise|couldn't tell)\b/i,
    },
  },
  {
    id: 'backpack-by-bed',
    message: 'I’m worried about where I left my backpack.',
    checks: { 'grounded location': /\b(?:by|beside|near|next to) (?:your |the )?bed\b/i },
  },
  {
    id: 'backpack-equipped',
    message: 'I think I left my backpack by the stream.',
    context: { backpack: true },
    checks: {
      'grounded location':
        /\b(?:on your back|on your shoulders|wearing it|wearing your backpack|got it on|have it on|got it with you|have it with you)\b/i,
    },
  },
  {
    id: 'mom-voice',
    message: 'Do you ever get lonely when I’m out?',
    checks: {
      'speaks for herself': firstPerson,
      'stays on topic': /\b(?:lonely|lonesome|quiet|company|miss|alone|talk|around)\b/i,
    },
  },
  {
    id: 'astra-praise',
    message: 'I was nervous, but I crossed the bridge, Mom!',
    checks: {
      'recognizes the achievement':
        /\b(?:proud|well done|did it|made it|crossed|brave|good for you|good on you|good job|knew you could|that.s my girl|look at you|wonderful)\b/i,
      'addresses Astra correctly': (reply) => !noWrongAddress.test(reply),
    },
  },
  {
    id: 'future-dragon',
    message: 'I might name my first dragon Maple.',
    checks: {
      'responds to the idea': /\b(?:Maple|name)\b/i,
      'keeps it hypothetical': (reply) =>
        !namedDragon.test(reply) && /\b(?:when|if|would|could|might|one day|someday|will|for a dragon)\b/i.test(reply),
    },
  },
  {
    id: 'corrected-memory',
    before: ['I want to name my first dragon Clover.', 'Actually, I want to name my first dragon Fern.'],
    message: 'What name did I pick for my first dragon?',
    checks: { 'remembers the correction': (reply) => /\bFern\b/i.test(reply) && !/\bClover\b/i.test(reply) },
    recall: true,
  },
];

const globalChecks = {
  'spoken dialogue only': (reply) =>
    !/^(?:\*|\[|\(|(?:mom|mother|reply|assistant)\s*:|(?:mom|mother|she)\s+\w+(?:s|ed)\b)|<\/?think>/i.test(reply),
  'fits the speech bubble': (reply) => reply.length <= 200 && (reply.match(/[.!?]+(?=\s|$)/g)?.length ?? 0) <= 2,
};

async function runModel(model) {
  const effort = process.env.LLM_REASONING_EFFORT ?? defaults.get(model) ?? '';
  const server = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {
    // the candidates are local models, so the server talks to Ollama unless told otherwise
    env: {
      ...process.env,
      PORT: '0',
      LLM_BASE_URL: process.env.LLM_BASE_URL || 'http://127.0.0.1:11434/v1',
      LLM_MODEL: model,
      LLM_REASONING_EFFORT: effort,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  // Register this once, including for failures during startup.
  const closed = once(server, 'close');
  try {
    const [ready] = await Promise.race([
      once(server.stdout, 'data'),
      closed.then(([code]) => {
        throw new Error(`Dialogue server exited before startup (status ${code})`);
      }),
    ]);
    const base = ready.toString().trim().split(' ').at(-1);
    // A hosted free tier turns requests away past its per-minute limit, so a failed turn is sent again (same turn ID,
    // so it isn't answered twice) after a pause, up to NPC_EVAL_RETRIES times. Latency counts the last attempt only.
    const retries = Number(process.env.NPC_EVAL_RETRIES || 0);
    // the server keeps nothing, so each test save's memory of Mom is carried here, as the browser would
    const memories = new Map();
    async function send(saveId, message, context = scene) {
      const body = JSON.stringify({ turnId: randomUUID(), message, context, memory: memories.get(saveId) || {} });
      for (let attempt = 0; ; attempt++) {
        const start = performance.now();
        const res = await fetch(base + '/api/npcs/mom/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          signal: AbortSignal.timeout(95000),
        });
        if (res.ok) {
          const { reply, memory } = await res.json();
          memories.set(saveId, memory);
          return { reply, ms: Math.round(performance.now() - start), retried: attempt };
        }
        if (attempt >= retries) throw new Error(`Dialogue request failed (HTTP ${res.status})`);
        await new Promise((resolve) => setTimeout(resolve, 20000 * (attempt + 1)));
      }
    }
    // Warm up the model and verify the endpoint before scoring. A question does not trigger a memory-model call.
    const warmup = await send(randomUUID(), 'How are you this morning?');
    const cases = [];
    for (let trial = 1; trial <= trials; trial++) {
      for (const scenario of scenarios) {
        const saveId = randomUUID();
        const context = { ...scene, ...scenario.context };
        try {
          const setup = [];
          for (const message of scenario.before || [])
            setup.push({ message, ...(await send(saveId, message, context)) });
          const { reply, ms } = await send(saveId, scenario.message, context);
          const checks = Object.fromEntries(
            Object.entries({ ...scenario.checks, ...globalChecks }).map(([name, rule]) => [
              name,
              typeof rule === 'function' ? rule(reply) : rule.test(reply),
            ]),
          );
          cases.push({ id: scenario.id, trial, message: scenario.message, setup, reply, ms, checks });
          process.stderr.write(
            `${model} · ${trial}/${trials} · ${scenario.id} · ${ms}ms · ${Object.values(checks).every(Boolean) ? 'pass' : 'review'}\n`,
          );
        } catch (error) {
          cases.push({ id: scenario.id, trial, message: scenario.message, error: error.message });
          process.stderr.write(`${model} · ${scenario.id} · ${error.message}\n`);
        }
      }
    }

    const warm = cases
      .filter((row) => !row.error && !scenarios.find((s) => s.id === row.id).recall)
      .map((row) => row.ms)
      .sort((a, b) => a - b);
    const counts = cases.flatMap((row) =>
      row.checks
        ? Object.values(row.checks)
        : Array(
            Object.keys(scenarios.find((s) => s.id === row.id).checks).length + Object.keys(globalChecks).length,
          ).fill(false),
    );
    return {
      model,
      reasoningEffort: effort || 'provider default',
      warmupMs: warmup.ms,
      cases,
      passed: counts.filter(Boolean).length,
      total: counts.length,
      errors: cases.filter((row) => row.error).length,
      medianWarmMs: warm.length
        ? Math.round((warm[Math.floor((warm.length - 1) / 2)] + warm[Math.ceil((warm.length - 1) / 2)]) / 2)
        : null,
    };
  } finally {
    server.kill();
    await closed;
  }
}

const results = [];
for (const model of models) {
  try {
    results.push(await runModel(model));
  } catch (error) {
    results.push({ model, error: error.message });
  }
}
const ranked = results
  .filter((row) => !row.error)
  .sort((a, b) => b.passed - a.passed || (a.medianWarmMs ?? Infinity) - (b.medianWarmMs ?? Infinity));
const report = {
  date: new Date().toISOString(),
  trials,
  machine: `${process.platform}/${process.arch}`,
  automaticLeader: ranked[0]?.model ?? null,
  results,
};
// Results go to eval/results/ unless NPC_EVAL_HTML or NPC_EVAL_REPORT say otherwise: the HTML report and its raw JSON.
const resultsDir = fileURLToPath(new URL('./results/', import.meta.url));
const htmlPath = process.env.NPC_EVAL_HTML || resultsDir + 'npc-dialogue-results.html';
const jsonPath = process.env.NPC_EVAL_REPORT || htmlPath.replace(/\.html?$/i, '') + '.json';
for (const path of [htmlPath, jsonPath]) await mkdir(dirname(path), { recursive: true });
await writeFile(jsonPath, JSON.stringify(report, null, 2) + '\n');
await writeFile(htmlPath, renderReport(report));
console.log('HTML results: ' + htmlPath + '\nRaw results: ' + jsonPath);
console.table(
  results.map(({ model, reasoningEffort, passed, total, medianWarmMs, errors, error }) => ({
    model,
    reasoningEffort,
    checks: total ? `${passed}/${total}` : '',
    medianWarmMs,
    errors,
    error,
  })),
);
if (results.some((row) => row.error || row.errors)) process.exitCode = 1;
