// ============================================
// Results tab: enter a game's result, from the game's JSON export or by hand
// ============================================

let resultViewer;        // undefined until we know who is signed in
let loadingViewer = false;
let entry = null;        // the result being entered

const loadViewer = () => {
  if (resultViewer !== undefined || loadingViewer) return;
  loadingViewer = true;

  fetch('/api/results?me=1', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}))
    .then((who) => { resultViewer = who; render(); });
};

const canEnterResults = () => Boolean(resultViewer && resultViewer.allowed);

// "Enter or edit result" link for the game page
const resultLink = (g) => {
  loadViewer();
  if (!canEnterResults()) return '';

  return `<p class="game-back"><a href="#enter-result/${E(encodeURIComponent(g.id))}">${final(g) ? 'Edit this result' : 'Enter the result'}</a></p>`;
};

const savedResult = (id) => (window.RESULT_ROWS || []).find((r) => r.game_id === id);

const sideTeam = (g, side) => team(side === 'home' ? g.home : g.away);

// ----- The Results tab -----

const pagesResultsList = () =>
  sec('All Results', gameList(byDate().filter(final).reverse(), 'No results yet.'));

const enterResultBox = () => {
  loadViewer();

  if (resultViewer === undefined) return sec('Enter a result', '<p>Checking sign-in...</p>');

  if (!resultViewer.authenticated) {
    return sec('Enter a result', `
      <p>Team owners and league executives can enter results here.
      <a href="account.html">Sign in with Roblox</a> first.</p>`);
  }

  if (!resultViewer.allowed) {
    return sec('Enter a result', `
      <p>You are signed in as <b>${E(resultViewer.username)}</b>, but only team owners and
      league executives can enter results.</p>`);
  }

  const rows = byDate().map((g) => [
    E(g.gameDay || 'Game'),
    E(fmtDate(g.date, { month: 'short', day: 'numeric' })),
    `${tn(g.away, 'abbr')} at ${tn(g.home, 'abbr')}`,
    final(g) ? `${E(g.as)}-${E(g.hs)} ${E(g.status)}` : 'Not played',
    `<a href="#enter-result/${E(encodeURIComponent(g.id))}">${final(g) ? 'Edit' : 'Enter result'}</a>`
  ]);

  return sec('Enter a result', `
    <p>Signed in as <b>${E(resultViewer.username)}</b>. Pick a game.</p>
    <div class="table-scroll">${table(['Game', 'Date', 'Matchup', 'Result', ''], rows)}</div>`);
};

pages.results = () => enterResultBox() + pagesResultsList();

// ----- The entry page -----

const startEntry = (g) => {
  const saved = savedResult(g.id);

  return {
    gameId: g.id,
    homeScore: saved ? saved.home_score : '',
    awayScore: saved ? saved.away_score : '',
    ending: saved ? saved.ending : 'REG',
    lines: saved ? saved.lines.map((l) => ({ ...l })) : [],
    details: saved ? saved.details : null,
    addMissing: true,
    saveNow: false,
    messages: [],
    editing: Boolean(saved),
    showHelp: false,
    images: [],
    busy: false
  };
};

const ENDINGS = [
  ['REG', 'Regulation'], ['OT', 'Overtime'], ['SO', 'Shootout'], ['FF', 'Forfeit']
];

const SKATER_COLUMNS = [
  ['g', 'G'], ['a', 'A'], ['sog', 'SOG'], ['hits', 'Hits'], ['pim', 'PIM'],
  ['plusMinus', '+/-'], ['ppg', 'PPG'], ['minutes', 'Min']
];
const GOALIE_COLUMNS = [['sv', 'SV'], ['sa', 'SA'], ['ga', 'GA'], ['minutes', 'Min']];

const matchBadge = (name) => {
  if (!name.trim()) return '';
  if (GameResults.lookup(D, name)) return '<span class="re-ok">On the site</span>';

  return entry.addMissing
    ? '<span class="re-new">Will be added as a free agent</span>'
    : '<span class="re-skip">Not on the site, will be skipped</span>';
};

const lineRow = (l, i, columns) => `
  <tr>
    <td class="re-name">
      <input type="text" list="re-players" value="${E(l.name)}" placeholder="Roblox username"
        data-i="${i}" data-re-field="name" autocomplete="off">
      <small data-re-match="${i}">${matchBadge(l.name)}</small>
    </td>
    ${columns.map(([key]) => `
      <td><input type="number" step="1" ${key === 'plusMinus' ? '' : 'min="0"'} value="${E(l[key] ?? '')}"
        data-i="${i}" data-re-field="${key}"></td>`).join('')}
    <td><button type="button" class="re-x" data-re="remove-${i}" aria-label="Remove ${E(l.name)}">&times;</button></td>
  </tr>`;

const sideTables = (g, side) => {
  const t = sideTeam(g, side);
  const mine = (role) => entry.lines
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => l.side === side && l.role === role);

  const grid = (role, columns, heading) => {
    const rows = mine(role);

    return `
      <div class="table-scroll">
        <table class="re-table">
          <tr><th>${heading}</th>${columns.map(([, label]) => `<th>${label}</th>`).join('')}<th></th></tr>
          ${rows.map(({ l, i }) => lineRow(l, i, columns)).join('') ||
            `<tr><td colspan="${columns.length + 2}"><small>No ${heading.toLowerCase()} yet.</small></td></tr>`}
        </table>
      </div>`;
  };

  return `
    <div class="re-side">
      <h4>${dot(t)} ${E(t.name)} <small>${side === 'home' ? 'Home' : 'Away'}</small></h4>
      ${grid('skater', SKATER_COLUMNS, 'Skaters')}
      ${grid('goalie', GOALIE_COLUMNS, 'Goalies')}
      <div class="re-buttons">
        <button type="button" data-re="add-skater-${side}">+ Skater</button>
        <button type="button" data-re="add-goalie-${side}">+ Goalie</button>
        <button type="button" data-re="roster-${side}">Add the whole roster</button>
      </div>
    </div>`;
};

// Problems worth a look before saving. Hard errors stop the save.
const entryChecks = (g) => {
  const errors = [];
  const warnings = [];
  const home = entry.homeScore === '' ? null : +entry.homeScore;
  const away = entry.awayScore === '' ? null : +entry.awayScore;

  if (home === null || away === null) errors.push('Enter both final scores.');
  else if (home === away) errors.push('A game can’t end tied.');
  else if (entry.ending === 'SO' && Math.abs(home - away) !== 1) errors.push('A shootout is decided by one goal.');

  if (entry.ending === 'FF' || errors.length) return { errors, warnings };

  const winner = home > away ? 'home' : 'away';
  const score = { home, away };
  const name = (side) => sideTeam(g, side).abbr;

  for (const side of ['home', 'away']) {
    const mine = entry.lines.filter((l) => l.side === side && l.name.trim());
    if (!mine.length) continue;

    const other = side === 'home' ? 'away' : 'home';
    const goals = mine.filter((l) => l.role === 'skater').reduce((n, l) => n + (+l.g || 0), 0);
    const expected = score[side] - (entry.ending === 'SO' && side === winner ? 1 : 0);
    const goalies = mine.filter((l) => l.role === 'goalie');

    if (goals !== expected) warnings.push(`${name(side)} skater goals add up to ${goals}, but the score says ${expected}.`);
    if (!goalies.length) warnings.push(`${name(side)} has no goalie listed, so nobody gets the win or loss.`);

    const given = goalies.filter((l) => l.ga !== undefined && l.ga !== '');
    if (given.length === goalies.length && goalies.length) {
      const against = goalies.reduce((n, l) => n + (+l.ga || 0), 0);
      const want = score[other] - (entry.ending === 'SO' && other === winner ? 1 : 0);
      if (against !== want) warnings.push(`${name(side)} goalies allowed ${against}, but ${name(other)} scored ${want}.`);
    }
  }

  const unknown = entry.lines.filter((l) => l.name.trim() && !GameResults.lookup(D, l.name));
  if (unknown.length) {
    warnings.push(entry.addMissing
      ? `${unknown.length} player${unknown.length === 1 ? ' is' : 's are'} not on the site and will be added as free agents: ${unknown.map((l) => l.name).join(', ')}.`
      : `${unknown.length} player${unknown.length === 1 ? ' is' : 's are'} not on the site and will be skipped: ${unknown.map((l) => l.name).join(', ')}.`);
  }

  return { errors, warnings };
};

const checksHtml = (g) => {
  const { errors, warnings } = entryChecks(g);
  const items = [
    ...errors.map((m) => `<li class="re-error">${E(m)}</li>`),
    ...warnings.map((m) => `<li class="re-warn">${E(m)}</li>`)
  ];

  return items.length
    ? `<ul class="re-checks">${items.join('')}</ul>`
    : '<p class="re-ok">Everything adds up.</p>';
};

const EXPORT_EXAMPLE = `{
  "ending": "OT",
  "home": {
    "team": "PHI",
    "score": 4,
    "skaters": [
      { "username": "SkaterName", "position": "F", "goals": 2, "assists": 1,
        "shots": 5, "hits": 3, "pim": 2, "plusMinus": 1, "toi": "14:30" }
    ],
    "goalies": [
      { "username": "GoalieName", "saves": 25, "shotsAgainst": 28, "goalsAgainst": 3, "minutes": 65 }
    ]
  },
  "away": { "team": "CHI", "score": 3, "skaters": [], "goalies": [] }
}`;

const entryHtml = (g) => {
  const away = team(g.away);
  const home = team(g.home);
  const names = D.players.filter((p) => !p.alias).map((p) => `<option value="${E(p.robloxUsername || p.name)}">`).join('');

  const scoreBox = (side, t) => `
    <label class="re-score">
      <span>${dot(t)} <b>${E(t.name)}</b></span>
      <input type="number" min="0" max="99" step="1" value="${E(entry[side + 'Score'])}" data-re-score="${side}"
        aria-label="${E(t.name)} final score">
    </label>`;

  return `
    <section class="result-entry">
      <p><a href="#results">&lsaquo; Schedule and results</a></p>
      <h2>Enter the result</h2>
      <p><b>${E(away.name)} at ${E(home.name)}</b>, ${E(fmtDate(g.date))}, ${E((g.gameDay || 'game').toLowerCase())}.
        <a href="${gameHref(g)}">View the public game page</a></p>
      <p class="re-note">Copy the numbers from the end-of-game screen. Only the final score is required.
        Everything else is optional, and anything you leave empty just isn’t counted.</p>

      <details class="re-json" open>
        <summary>Fill in from screenshots</summary>
        <p class="re-note">Upload one or more screenshots of the end-of-game screen, or paste them with Ctrl+V.
          The names and numbers are read from the pictures. Always check them before saving.</p>
        <p><input type="file" id="re-images" accept="image/*" multiple ${entry.busy ? 'disabled' : ''}></p>
        ${entry.images.length ? `
          <ul class="re-images">${entry.images.map((f, i) => `
            <li>${E(f.name || 'Pasted image')} <button type="button" class="re-x" data-re="unimage-${i}" aria-label="Remove">&times;</button></li>`).join('')}
          </ul>` : ''}
        <p><button type="button" class="re-primary" data-re="read" ${entry.busy || !entry.images.length ? 'disabled' : ''}>
          Read the screenshots</button></p>
      </details>

      <details class="re-json" open>
        <summary>Fill in from the game’s export (JSON)</summary>
        <textarea id="re-json" rows="6" placeholder="Paste the export from the game here, starting with {"></textarea>
        <p><label>Or choose a file: <input type="file" id="re-file" accept=".json,application/json,text/plain"></label></p>
        <label class="re-check"><input type="checkbox" data-re-option="addMissing" ${entry.addMissing ? 'checked' : ''}>
          Add players who aren’t on the site yet (as free agents)</label>
        <label class="re-check"><input type="checkbox" data-re-option="saveNow" ${entry.saveNow ? 'checked' : ''}>
          Save straight away (skip checking it first)</label>
        <p>
          <button type="button" class="re-primary" data-re="fill">Fill in from export</button>
          <a href="#enter-result/${E(encodeURIComponent(g.id))}" data-re="help">What the export should look like</a>
        </p>
        ${entry.showHelp ? `
          <pre class="re-example">${E(EXPORT_EXAMPLE)}</pre>
          <p class="re-note">The game’s own export works as it is: paste the whole thing. Along with the stats it fills in
          the goals by period, scoring summary and three stars for the game page.</p>
        <p class="re-note">Other layouts work too. Names can be Roblox usernames or the names shown on the site. Teams can be
          listed as <code>home</code> and <code>away</code>, or as a <code>teams</code> list. Stat names like
          <code>goals</code>/<code>g</code>, <code>assists</code>/<code>a</code>, <code>saves</code>/<code>sv</code> and
          <code>shotsAgainst</code>/<code>sa</code> are all understood. A goalie’s win, loss and shutout are worked out
          from the score.</p>` : ''}
      </details>

      <div id="re-messages">${entry.messages.map((m) => `<p class="re-${m.type}">${E(m.text)}</p>`).join('')}</div>

      <div class="re-card">
        <h3>1. Final score</h3>
        <div class="re-scores">${scoreBox('away', away)}${scoreBox('home', home)}</div>
        <fieldset class="re-ending">
          <legend>The game ended in</legend>
          ${ENDINGS.map(([value, label]) => `
            <label><input type="radio" name="re-ending" value="${value}" ${entry.ending === value ? 'checked' : ''}> ${label}</label>`).join('')}
          <small>For a shootout, the winner’s score includes one extra goal for winning it.</small>
        </fieldset>
      </div>

      ${entry.ending === 'FF' ? '' : `
        <div class="re-card">
          <h3>2. Player stats</h3>
          <p class="re-note">A skater who played in goal goes in the goalie table, and gets goalie stats
            as well as their skater stats.</p>
          ${sideTables(g, 'away')}
          ${sideTables(g, 'home')}
        </div>`}

      <div class="re-card">
        <h3>${entry.ending === 'FF' ? '2' : '3'}. Check and save</h3>
        <div id="re-checks">${checksHtml(g)}</div>
        <p>
          <button type="button" class="re-primary" data-re="save" ${entry.busy ? 'disabled' : ''}>
            ${entry.editing ? 'Save changes' : 'Save result'}</button>
          ${entry.editing ? '<button type="button" class="re-danger" data-re="delete">Delete this result</button>' : ''}
        </p>
      </div>

      <datalist id="re-players">${names}</datalist>
    </section>`;
};

pages['enter-result'] = () => {
  loadViewer();
  const g = findGame(currentRoute.param);

  if (!g) return sec('Game not found', '<p><a href="#results">&lsaquo; Back to results</a></p>');
  if (resultViewer === undefined) return sec('Enter the result', '<p>Checking sign-in...</p>');

  if (!canEnterResults()) {
    return sec('Enter the result', `
      <p>${resultViewer.authenticated
        ? `You are signed in as <b>${E(resultViewer.username)}</b>, but only team owners and league executives can enter results.`
        : 'Sign in with Roblox on the <a href="account.html">Account page</a> first.'}</p>`);
  }

  if (!entry || entry.gameId !== g.id) entry = startEntry(g);

  return entryHtml(g);
};

// ----- Events -----

const entryGame = () => entry && findGame(entry.gameId);
const say = (type, text) => { entry.messages = [{ type, text }]; };

const refreshChecks = () => {
  const box = $('#re-checks');
  if (box && entryGame()) box.innerHTML = checksHtml(entryGame());
};

// The form is redrawn after a change in structure, then focus goes to a new row
const redraw = (focusIndex) => {
  render();

  if (focusIndex !== undefined) {
    document.querySelector(`[data-i="${focusIndex}"][data-re-field="name"]`)?.focus();
  }
};

const fillFromExport = (text) => {
  const g = entryGame();

  try {
    const parsed = GameResults.parseExport(text, { home: team(g.home), away: team(g.away) });

    entry.homeScore = parsed.homeScore;
    entry.awayScore = parsed.awayScore;
    entry.ending = parsed.ending;
    entry.lines = parsed.lines;
    entry.details = parsed.details || null;
    entry.messages = parsed.warnings.map((w) => ({ type: 'warn', text: w }));
    entry.messages.unshift({
      type: 'ok',
      text: `Filled in ${parsed.lines.length} player line${parsed.lines.length === 1 ? '' : 's'} and the score. Check it below, then save.`
    });

    return true;
  } catch (error) {
    say('error', error instanceof SyntaxError
      ? 'That doesn’t look like JSON. Paste the whole export, starting with { and ending with }.'
      : error.message);

    return false;
  }
};

// Shrinks a screenshot so a few of them fit in one request
const prepareImage = async (file) => {
  const original = () => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ mediaType: file.type || 'image/png', data: String(reader.result).split(',')[1] });
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return { mediaType: 'image/jpeg', data: canvas.toDataURL('image/jpeg', 0.88).split(',')[1] };
  } catch {
    return original();
  }
};

const readScreenshots = async () => {
  const g = entryGame();
  entry.busy = true;
  say('info', 'Reading the screenshots. This can take up to a minute...');
  redraw();

  try {
    const images = await Promise.all(entry.images.map(prepareImage));

    if (images.reduce((n, i) => n + i.data.length, 0) > 4_200_000) {
      throw new Error('Those screenshots are too big together. Try fewer, or crop them to the stats.');
    }

    const res = await fetch('/api/read-results-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: g.id, images })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) throw new Error(data.error || `The website returned status ${res.status}.`);

    if (fillFromExport(data.export)) {
      entry.messages = [
        { type: 'warn', text: 'Read from screenshots, so double-check every name and number before saving.' },
        ...entry.messages.slice(1),
        ...(data.notes || []).map((text) => ({ type: 'warn', text }))
      ];
      entry.images = [];
    }
  } catch (error) {
    say('error', error.message);
  }

  entry.busy = false;
  redraw();
};

const saveEntry = async () => {
  const g = entryGame();
  const { errors } = entryChecks(g);

  if (errors.length) { say('error', errors[0]); redraw(); return; }

  entry.busy = true;
  say('info', 'Saving...');
  redraw();

  try {
    const res = await fetch('/api/results', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: g.id,
        homeScore: +entry.homeScore,
        awayScore: +entry.awayScore,
        ending: entry.ending,
        details: entry.details,
        lines: entry.lines.filter((l) => l.name.trim()).map((l) => ({ ...l, create: entry.addMissing }))
      })
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) throw new Error(data.error || `The website returned status ${res.status}.`);

    // Reload so every page shows the new totals
    history.replaceState(null, '', `#game/${encodeURIComponent(g.id)}`);
    location.reload();
  } catch (error) {
    entry.busy = false;
    say('error', error.message);
    redraw();
  }
};

const deleteEntry = async () => {
  const g = entryGame();
  if (!confirm('Delete this result? The game goes back to Scheduled and its stats are removed.')) return;

  try {
    const res = await fetch('/api/results', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: g.id })
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not delete it.');

    history.replaceState(null, '', '#results');
    location.reload();
  } catch (error) {
    say('error', error.message);
    redraw();
  }
};

document.addEventListener('click', (e) => {
  const button = e.target.closest('.result-entry [data-re]');
  if (!button || !entry) return;

  const action = button.dataset.re;
  const g = entryGame();

  if (action === 'help') {
    e.preventDefault();
    entry.showHelp = !entry.showHelp;
    redraw();
  } else if (action === 'fill') {
    const ok = fillFromExport($('#re-json').value.trim());

    if (ok && entry.saveNow) saveEntry();
    else redraw();
  } else if (action === 'read') {
    readScreenshots();
  } else if (action.startsWith('unimage-')) {
    entry.images.splice(+action.slice(8), 1);
    redraw();
  } else if (action === 'save') {
    saveEntry();
  } else if (action === 'delete') {
    deleteEntry();
  } else if (action.startsWith('remove-')) {
    entry.lines.splice(+action.slice(7), 1);
    redraw();
  } else if (action.startsWith('add-')) {
    const [, role, side] = action.split('-');
    entry.lines.push({ side, role, name: '', pos: role === 'goalie' ? 'G' : '' });
    redraw(entry.lines.length - 1);
  } else if (action.startsWith('roster-')) {
    const side = action.slice(7);
    const have = new Set(entry.lines.filter((l) => l.side === side).map((l) => l.name.toLowerCase()));

    D.players.filter((p) => !p.alias && p.team === (side === 'home' ? g.home : g.away)).forEach((p) => {
      const name = p.robloxUsername || p.name;
      if (have.has(name.toLowerCase())) return;
      entry.lines.push({ side, role: primaryGroup(p) === 'G' ? 'goalie' : 'skater', name, pos: p.pos || '' });
    });
    redraw();
  }
});

document.addEventListener('input', (e) => {
  if (!entry || !e.target.closest('.result-entry')) return;

  const field = e.target.dataset.reField;
  const score = e.target.dataset.reScore;

  if (field) {
    const line = entry.lines[+e.target.dataset.i];
    line[field] = field === 'name' ? e.target.value : (e.target.value === '' ? undefined : +e.target.value);

    if (field === 'name') {
      const badge = document.querySelector(`[data-re-match="${e.target.dataset.i}"]`);
      if (badge) badge.innerHTML = matchBadge(line.name);
    }
  } else if (score) {
    entry[`${score}Score`] = e.target.value;
  } else {
    return;
  }

  refreshChecks();
});

document.addEventListener('change', (e) => {
  if (!entry || !e.target.closest('.result-entry')) return;

  if (e.target.name === 're-ending') {
    entry.ending = e.target.value;
    redraw();
  } else if (e.target.dataset.reOption) {
    entry[e.target.dataset.reOption] = e.target.checked;
    refreshChecks();
    document.querySelectorAll('[data-re-match]').forEach((el) => {
      el.innerHTML = matchBadge(entry.lines[+el.dataset.reMatch].name);
    });
  } else if (e.target.id === 're-images') {
    entry.images.push(...[...e.target.files].filter((f) => f.type.startsWith('image/')));
    entry.images = entry.images.slice(0, 5);
    redraw();
  } else if (e.target.id === 're-file' && e.target.files[0]) {
    e.target.files[0].text().then((text) => { $('#re-json').value = text; });
  }
});

// Paste screenshots straight into the page
document.addEventListener('paste', (e) => {
  if (!entry || !$('#re-images') || entry.busy) return;

  const pasted = [...(e.clipboardData?.items || [])]
    .filter((item) => item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter(Boolean);

  if (!pasted.length) return;

  e.preventDefault();
  entry.images = [...entry.images, ...pasted].slice(0, 5);
  redraw();
});
