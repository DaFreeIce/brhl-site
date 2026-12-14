
// ============================================
// Game cards, tables, standings and stats
// ============================================

// ----- Building blocks -----

// One game card
const game = (g) => {
  const row = (side, score) => `
    <div class="r">
      <span>${tn(g[side], 'abbr')}</span>
      <b>${final(g) ? E(g[score]) : ''}</b>
    </div>`;

  return `
    <div class="g">
      <small>${E(g.date)} · ${E(g.status)}</small>
      ${row('away', 'as')}
      ${row('home', 'hs')}
    </div>`;
};

// A table from column headings and rows
const table = (headings, rows) => {
  if (!rows.length) return '<small>Nothing here yet.</small>';

  const head = headings.map((h) => `<th>${h}</th>`).join('');
  const body = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
    .join('');

  return `<table><tr>${head}</tr>${body}</table>`;
};

// A titled section, with an optional link beside the title
const sec = (title, content, to, label) => {
  const link = to ? `<a href="#${to}">${label}</a>` : '';

  return `
    <section>
      <h2><span>${title}</span>${link}</h2>
      <div class="box">${content}</div>
    </section>`;
};

// News stories
const newsList = (stories) =>
  stories
    .map((n) => `<p><b>${E(n.title)}</b><br><small>${E(n.date)}</small><br>${E(n.body)}</p>`)
    .join('') || '<small>No news yet.</small>';

// ----- Standings -----

// Completed game types:
// Final = regulation
// Final OT = overtime
// Final SO = shootout

function teamRecord(t) {
  const record = {
    t,
    gp: 0,
    w: 0,
    l: 0,
    otl: 0,
    rw: 0,
    ow: 0,
    sw: 0,
    gf: 0,
    ga: 0,
    home: { w: 0, l: 0, otl: 0 },
    away: { w: 0, l: 0, otl: 0 },
    so: { w: 0, l: 0 },
    recent: [],
  };

  const games = D.games
    .filter(
      (g) =>
        final(g) &&
        (g.home === t.id || g.away === t.id)
    )
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  games.forEach((g) => {
    const isHome = g.home === t.id;
    const goalsFor = +(isHome ? g.hs : g.as);
    const goalsAgainst = +(isHome ? g.as : g.hs);
    const gameType = g.status;

    const won = goalsFor > goalsAgainst;
    const lost = goalsFor < goalsAgainst;

    record.gp++;
    record.gf += goalsFor;
    record.ga += goalsAgainst;

    if (won) {
      record.w++;

      if (gameType === 'Final OT') {
        record.ow++;
      } else if (gameType === 'Final SO') {
        record.sw++;
      } else {
        record.rw++;
      }
    } else if (lost) {
      if (gameType === 'Final OT' || gameType === 'Final SO') {
        record.otl++;
      } else {
        record.l++;
      }
    }

    // Home and away records
    const location = isHome ? record.home : record.away;

    if (won) location.w++;
    else if (gameType === 'Final OT' || gameType === 'Final SO') {
      location.otl++;
    } else {
      location.l++;
    }

    // Shootout record
    if (gameType === 'Final SO') {
      if (won) record.so.w++;
      else record.so.l++;
    }

    // Last 10 games
    record.recent.push(
      won ? 'W' : lost && (gameType === 'Final OT' || gameType === 'Final SO') ? 'O' : 'L'
    );
  });

  record.p = record.w * 2 + record.otl;
  record.diff = record.gf - record.ga;
  record.pct = record.gp ? (record.p / (record.gp * 2)).toFixed(3) : '.000';

  // Last 10 games
  const last10 = record.recent.slice(-10);
  const last10W = last10.filter((x) => x === 'W').length;
  const last10L = last10.filter((x) => x === 'L').length;
  const last10O = last10.filter((x) => x === 'O').length;

  record.l10 = `${last10W}-${last10L}-${last10O}`;

  // Current streak
  const lastResult = record.recent.at(-1);
  let streakCount = 0;

  if (lastResult) {
    for (let i = record.recent.length - 1; i >= 0; i--) {
      if (record.recent[i] !== lastResult) break;
      streakCount++;
    }
  }

  record.streak = lastResult
    ? `${lastResult === 'O' ? 'OTL' : lastResult}${streakCount}`
    : '-';

  return record;
}

// Sorted by points, wins, then goal difference
function standings(compact = false) {
  const records = D.teams
    .map(teamRecord)
    .sort(
      (x, y) =>
        y.p - x.p ||
        y.w - x.w ||
        y.diff - x.diff ||
        y.gf - x.gf
    );

  const rows = records.map((s, index) => {
    const rank = index + 1;

    if (compact) {
      return [
        rank,
        tn(s.t.id),
        s.gp,
        s.w,
        s.l,
        s.otl,
        `<b>${s.p}</b>`,
      ];
    }

    const home = `${s.home.w}-${s.home.l}-${s.home.otl}`;
    const away = `${s.away.w}-${s.away.l}-${s.away.otl}`;
    const shootout = `${s.so.w}-${s.so.l}`;

    return [
      rank,
      tn(s.t.id),
      s.gp,
      s.w,
      s.l,
      s.otl,
      `<b>${s.p}</b>`,
      s.pct,
      s.rw,
      s.ow,
      s.sw,
      s.rw + s.ow,
      s.gf,
      s.ga,
      s.diff > 0 ? `+${s.diff}` : s.diff,
      home,
      away,
      shootout,
      s.l10,
      s.streak,
    ];
  });

  const headings = compact
    ? ['#', 'Team', 'GP', 'W', 'L', 'OTL', 'PTS']
    : [
        '#', 'Team', 'GP', 'W', 'L', 'OTL', 'PTS', 'P%',
        'RW', 'OW', 'SW', 'ROW', 'GF', 'GA', 'DIFF',
        'HOME', 'AWAY', 'S/O', 'L10', 'STRK',
      ];

  const content = table(headings, rows);

  return compact
    ? content
    : `<div class="table-scroll standings-scroll">${content}</div>`;
}

// ----- Player stats -----

const points = (p) => (+p.g || 0) + (+p.a || 0);

// Top skaters by points
const skaters = (count) => {
  const rows = D.players
    .filter((p) => p.pos !== 'G')
    .sort((a, b) => points(b) - points(a))
    .slice(0, count)
    .map((p) => [
      E(p.name),
      tn(p.team, 'abbr'),
      +p.gp || 0,
      +p.g || 0,
      +p.a || 0,
      points(p),
    ]);

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'G', 'A', 'PTS', 'P/GP', '+/-', 'PIM', 'SOG'],
    rows
  )}</div>`;
};

// Save percentage
const pct = (p) => (+p.sa ? (p.sv / p.sa).toFixed(3) : '-');

// Goalies, best save percentage first
const goalies = () => {
  const rows = D.players
    .filter((p) => p.pos === 'G')
    .sort((a, b) => (b.sv / b.sa || 0) - (a.sv / a.sa || 0))
    .map((p) => [
      E(p.name),
      tn(p.team, 'abbr'),
      +p.gp || 0,
      +p.sv || 0,
      +p.sa || 0,
      pct(p),
    ]);

  return `<div class="stats-table-scroll">${table(
  ['Goalie', 'Team', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'SV%', 'GAA', 'SO'],
    rows
  )}</div>`;
};

// Expanded skater statistics
function statsSkaterTable(players) {
  const rows = [...players]
    .sort((a, b) => points(b) - points(a))
    .map((p) => {
      const gp = +p.gp || 0;
      const pts = points(p);

      return [
        E(p.name),
        tn(p.team, 'abbr'),
        gp,
        +p.g || 0,
        +p.a || 0,
        pts,
        gp ? (pts / gp).toFixed(2) : '-',
        +p.plusMinus || 0,
        +p.pim || 0,
        +p.sog || 0,
      ];
    });

  return table(
    ['Player', 'Team', 'GP', 'G', 'A', 'PTS', 'P/GP', '+/-', 'PIM', 'SOG'],
    rows
  );
}

// Expanded goalie statistics
function statsGoalieTable(players) {
  const rows = [...players]
    .sort((a, b) => {
      const pctA = +a.sa ? (+a.sv || 0) / +a.sa : -1;
      const pctB = +b.sa ? (+b.sv || 0) / +b.sa : -1;
      return pctB - pctA;
    })
    .map((p) => {
      const gp = +p.gp || 0;
      const saves = +p.sv || 0;
      const shotsAgainst = +p.sa || 0;
      const goalsAgainst = +p.ga || 0;
      const minutes = +p.minutesPlayed || 0;

      const savePercentage = shotsAgainst
        ? (saves / shotsAgainst).toFixed(3)
        : '-';

      const gaa = minutes
        ? ((goalsAgainst / minutes) * 60).toFixed(2)
        : '-';

      return [
        E(p.name),
        tn(p.team, 'abbr'),
        gp,
        +p.w || 0,
        +p.l || 0,
        +p.otl || 0,
        saves,
        shotsAgainst,
        savePercentage,
        gaa,
        +p.so || 0,
      ];
    });

  return table(
    ['Goalie', 'Team', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'SV%', 'GAA', 'SO'],
    rows
  );
}