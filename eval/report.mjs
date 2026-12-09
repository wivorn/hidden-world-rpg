const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character],
  );

const time = (ms) => (ms == null ? '—' : (ms / 1000).toFixed(2) + ' s');

export function renderReport(report) {
  const models = [...report.results].sort((a, b) => {
    if (a.error || b.error) return Number(!!a.error) - Number(!!b.error);
    return b.passed - a.passed || (a.medianWarmMs ?? Infinity) - (b.medianWarmMs ?? Infinity);
  });
  const leaderboard = models
    .map((result) => {
      const model = escapeHtml(result.model);
      if (result.error) return `<tr><th scope="row">${model}</th><td colspan="4">${escapeHtml(result.error)}</td></tr>`;
      const percent = Math.round((100 * result.passed) / result.total);
      return `<tr>
      <th scope="row">${model}${result.model === report.automaticLeader ? '<span class="leader">Score leader</span>' : ''}</th>
      <td><strong>${result.passed}/${result.total}</strong> <span class="percent">${percent}%</span>
        <meter min="0" max="100" value="${percent}" aria-label="Percentage of checks passed"></meter></td>
      <td>${time(result.medianWarmMs)}</td><td>${escapeHtml(result.reasoningEffort)}</td><td>${result.errors}</td>
    </tr>`;
    })
    .join('');
  const details = models
    .filter((result) => !result.error)
    .map(
      (result) => `
    <section class="model">
      <h3>${escapeHtml(result.model)}</h3>
      ${result.cases
        .map((row) => {
          const passed = row.checks && Object.values(row.checks).every(Boolean);
          return `<details>
          <summary><span>${escapeHtml(row.id.replaceAll('-', ' '))} <small>Pass ${row.trial}</small></span>
            <span class="${passed ? 'ok' : 'review'}">${row.error ? 'Error' : passed ? 'Passed' : 'Review'} <small>${time(row.ms)}</small></span>
          </summary>
          ${row.setup?.map((turn) => `<p class="setup"><strong>Setup</strong> ${escapeHtml(turn.message)} → ${escapeHtml(turn.reply)}</p>`).join('') || ''}
          <p><strong>Player</strong> ${escapeHtml(row.message)}</p>
          ${
            row.error
              ? `<p>${escapeHtml(row.error)}</p>`
              : `
            <p class="reply"><strong>Mom</strong> ${escapeHtml(row.reply)}</p>
            <ul class="checks">${Object.entries(row.checks)
              .map(
                ([check, ok]) =>
                  `<li class="${ok ? 'ok' : 'review'}">${ok ? 'Pass' : 'Review'} · ${escapeHtml(check)}</li>`,
              )
              .join('')}</ul>
          `
          }
        </details>`;
        })
        .join('')}
    </section>
  `,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Numina NPC dialogue eval</title>
<style>
  :root { color-scheme: light; font-family: system-ui, sans-serif; background: #f6f4ec; color: #252e23; }
  * { box-sizing: border-box; }
  body { margin: 0; }
  main { max-width: 66rem; margin: auto; padding: clamp(1.25rem, 5vw, 4rem) clamp(.85rem, 4vw, 2rem); }
  header { border-bottom: 2px solid #8ba17e; padding-bottom: 1rem; }
  h1 { font-family: Georgia, serif; font-size: clamp(2rem, 6vw, 3.65rem); letter-spacing: -.04em; margin: 0; }
  h2 { margin-top: 2.25rem; }
  h3 { font-size: 1rem; overflow-wrap: anywhere; }
  p { line-height: 1.55; }
  small, .percent, .meta { color: #576352; }
  .table { overflow-x: auto; border: 1px solid #bdc6b5; border-radius: .55rem; background: #fffef8; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: .8rem; text-align: left; border-bottom: 1px solid #dce1d5; }
  thead { background: #e6eddf; }
  tbody tr:last-child > * { border-bottom: 0; }
  meter { display: block; width: 6rem; height: .7rem; }
  meter::-webkit-meter-optimum-value { background: #44754e; }
  .leader { display: block; margin-top: .25rem; color: #2d6538; font-weight: 600; font-size: .8rem; }
  .model { margin: 1.5rem 0; }
  details { margin-bottom: .35rem; border: 1px solid #bdc6b5; border-radius: .5rem; padding: .65rem .85rem; background: #fffef8; }
  summary { cursor: pointer; line-height: 1.45; }
  summary > span:first-child { font-weight: 650; }
  summary > span:last-child { margin-left: .8rem; white-space: nowrap; }
  small { margin-left: .3rem; }
  .ok { color: #296438; }
  .review { color: #8b3c13; }
  .reply { border-left: 3px solid #8ba17e; padding-left: .75rem; }
  .setup { color: #576352; font-size: .9rem; }
  .checks { padding-left: 1.25rem; }
</style>
</head>
<body>
<main>
  <header>
    <h1>Numina NPC dialogue eval</h1>
    <p class="meta">${report.trials} passes per model · ${escapeHtml(report.machine)} · ${escapeHtml(report.date.slice(0, 10))}</p>
  </header>
  <h2>Model scores</h2>
  <div class="table" role="region" aria-label="Model scores" tabindex="0"><table>
    <thead><tr><th scope="col">Model</th><th scope="col">Checks passed</th><th scope="col">Median warm reply</th><th scope="col">Thinking setting</th><th scope="col">Errors</th></tr></thead>
    <tbody>${leaderboard}</tbody>
  </table></div>
  <p class="meta">The leaderboard orders models by automated checks, then by warm reply time. The checks look for expected details and short spoken replies. Open any scenario to review the wording yourself.</p>
  <h2>Replies and checks</h2>
  ${details}
</main>
</body>
</html>\n`;
}
