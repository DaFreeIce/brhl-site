
// Game cards, tables, standings and stats

// ============================================
// Building blocks
// ============================================

// One game card. The whole card opens that game's page.
const game = (g) => {
  const row = (side, score) => `
    <div class="r">
      <span>${tn(g[side], 'abbr')}</span>
      <b>${final(g) ? E(g[score]) : ''}</b>
    </div>`;

  const status = final(g) ? g.status : (g.time || 'TBD');
  const open = g.id
    ? `<a class="g game-link" href="${gameHref(g)}" title="Open game details">`
    : '<div class="g">';
  const close = g.id ? '</a>' : '</div>';

  return `
    ${open}
      <small class="game-card-meta">
        <span>${g.date ? E(fmtDate(g.date, { month: 'short', day: 'numeric' })) : 'Date TBD'}</span>
        <span class="game-status">${E(status)}</span>
      </small>
      ${row('away', 'as')}
      ${row('home', 'hs')}
    ${close}`;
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

// ============================================
// Standings
// ============================================

// Completed game types:
// Final = regulation, Final OT = overtime, Final SO = shootout
// A loss in overtime or a shootout counts as an OTL.

function teamRecord(t, games = D.games) {
  const record = {
    t,
    gp: 0,
    w: 0,
    l: 0,
    otl: 0,
    rw: 0,
    otw: 0,
    sow: 0,
    gf: 0,
    ga: 0,
    home: { w: 0, l: 0, otl: 0 },
    away: { w: 0, l: 0, otl: 0 },
    so: { w: 0, l: 0 },
    recent: [],
  };

  const played = games
    .filter(
      (g) =>
        final(g) &&
        (g.home === t.id || g.away === t.id)
    )
    .sort((a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      (a.gameNumber || 0) - (b.gameNumber || 0)
    );

  played.forEach((g) => {
    const isHome = g.home === t.id;
    const goalsFor = +(isHome ? g.hs : g.as) || 0;
    const goalsAgainst = +(isHome ? g.as : g.hs) || 0;
    const overtime = g.status === 'Final OT';
    const shootout = g.status === 'Final SO';

    const won = goalsFor > goalsAgainst;
    const place = isHome ? record.home : record.away;

    record.gp++;
    record.gf += goalsFor;
    record.ga += goalsAgainst;

    if (won) {
      record.w++;
      place.w++;

      if (overtime) record.otw++;
      else if (shootout) record.sow++;
      else record.rw++;

      if (shootout) record.so.w++;
      record.recent.push('W');
    } else if (overtime || shootout) {
      record.otl++;
      place.otl++;

      if (shootout) record.so.l++;
      record.recent.push('OTL');
    } else {
      record.l++;
      place.l++;
      record.recent.push('L');
    }
  });

  record.p = record.w * 2 + record.otl;
  record.row = record.rw + record.otw;
  record.diff = record.gf - record.ga;
  record.pct = record.gp ? (record.p / (record.gp * 2)).toFixed(3) : '.000';

  // Last 10 games, written W-L-OTL
  const last10 = record.recent.slice(-10);
  record.l10 = [
    last10.filter((x) => x === 'W').length,
    last10.filter((x) => x === 'L').length,
    last10.filter((x) => x === 'OTL').length
  ].join('-');

  // Current streak
  const lastResult = record.recent.at(-1);
  let streakCount = 0;

  if (lastResult) {
    for (let i = record.recent.length - 1; i >= 0; i--) {
      if (record.recent[i] !== lastResult) break;
      streakCount++;
    }
  }

  record.streak = lastResult ? `${lastResult}${streakCount}` : '-';

  return record;
}

// Teams ranked by points, then wins, goal difference and goals for
function rankedRecords(games = D.games) {
  return D.teams
    .map((t) => teamRecord(t, games))
    .sort(
      (x, y) =>
        y.p - x.p ||
        y.w - x.w ||
        y.diff - x.diff ||
        y.gf - x.gf
    );
}

const getTeamRecord = (teamId) =>
  teamRecord(team(teamId));

const getTeamRank = (teamId) =>
  rankedRecords().findIndex((r) => r.t.id === teamId) + 1;

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// Records only count playoff games here
const playoffGamesList = () => D.playoffGames || [];

const renderPlayoffBracket = () => {
  const officialTeams = D.teams.filter(
    (t) => !['t5', 't6'].includes(t.id)
  );

  if (officialTeams.length < 6) {
    const previewMatchup = (seed1, name1, seed2, name2) => `
      <div class="bracket-matchup">
        <div class="bracket-team">
          <span>${seed1}</span>
          <strong>${name1}</strong>
          <small>TBD</small>
        </div>
        <div class="bracket-team">
          <span>${seed2}</span>
          <strong>${name2}</strong>
          <small>TBD</small>
        </div>
      </div>
    `;

    return `
      <div class="bracket-preview-notice">
        <strong>Bracket Preview</strong>
        <p>
          Sample matchups are shown below. Official matchups
          will appear when all six teams are registered.
        </p>
      </div>

      <div class="playoff-bracket">
        <div class="bracket-round">
          <h3>Play-in Round</h3>
          ${previewMatchup(3, 'Seed #3', 6, 'Seed #6')}
          ${previewMatchup(4, 'Seed #4', 5, 'Seed #5')}
        </div>

        <div class="bracket-round">
          <h3>Semifinals</h3>
          ${previewMatchup(1, 'Seed #1', 'W', 'Play-in Winner')}
          ${previewMatchup(2, 'Seed #2', 'W', 'Play-in Winner')}
        </div>

        <div class="bracket-round">
          <h3>BRHL Championship</h3>
          ${previewMatchup('W', 'Semifinal Winner', 'W', 'Semifinal Winner')}
        </div>
      </div>
    `;
  }

  const seededTeams = officialTeams
    .map((t) => ({ team: t, record: teamRecord(t) }))
    .sort((a, b) =>
      (b.record.p || 0) - (a.record.p || 0) ||
      (b.record.w || 0) - (a.record.w || 0) ||
      ((b.record.diff || 0) - (a.record.diff || 0))
    );

  const seeds = new Map(
    seededTeams.map((entry, index) => [index + 1, entry.team])
  );

  const bracket = D.playoffBracket;
  const playIn = bracket.playIn;
  const semifinals = bracket.semifinals;
  const final = bracket.final;

  const getTeam = (id) =>
    D.teams.find((t) => t.id === id) || null;

  const getWinner = (id) => getTeam(id);

  const teamName = (t) => t ? E(t.name) : 'TBD';

  const selectWinner = (round, match, team1, team2, currentWinner) => {
    if (!team1 || !team2) {
      return '<small class="bracket-waiting">Waiting for previous round...</small>';
    }

    const options = [team1, team2].map((t) => `
      <option value="${E(t.id)}"
        ${currentWinner === t.id ? 'selected' : ''}>
        ${E(t.name)}
      </option>
    `).join('');

    return `
      <select
        data-playoff-winner
        data-round="${round}"
        data-match="${match}"
      >
        <option value="">Select winner</option>
        ${options}
      </select>
    `;
  };

  const matchup = (seed1, team1, seed2, team2, round, matchId, winner) => `
    <div class="bracket-matchup">
      <div class="bracket-team">
        <span>${seed1}</span>
        <strong>${teamName(team1)}</strong>
      </div>

      <div class="bracket-team">
        <span>${seed2}</span>
        <strong>${teamName(team2)}</strong>
      </div>

      <div class="bracket-winner-control">
        ${selectWinner(round, matchId, team1, team2, winner)}
      </div>
    </div>
  `;

  const playIn1 = playIn[0];
  const playIn2 = playIn[1];

  const winner1 = getWinner(playIn1.winner);
  const winner2 = getWinner(playIn2.winner);

  const semi1 = semifinals[0];
  const semi2 = semifinals[1];

  const semi1Opponent = winner1;
  const semi2Opponent = winner2;

  const semi1Winner = getWinner(semi1.winner);
  const semi2Winner = getWinner(semi2.winner);

  const finalTeam1 = semi1Winner;
  const finalTeam2 = semi2Winner;

  final.team1 = finalTeam1?.id || null;
  final.team2 = finalTeam2?.id || null;

  return `
    <div class="playoff-bracket">

      <div class="bracket-round">
        <h3>Play-in Round</h3>

        ${matchup(
          3, seeds.get(3), 6, seeds.get(6),
          'playin', playIn1.id, playIn1.winner
        )}

        ${matchup(
          4, seeds.get(4), 5, seeds.get(5),
          'playin', playIn2.id, playIn2.winner
        )}
      </div>

      <div class="bracket-round">
        <h3>Semifinals</h3>

        ${matchup(
          1, seeds.get(1), 'W', semi1Opponent,
          'semifinal', semi1.id, semi1.winner
        )}

        ${matchup(
          2, seeds.get(2), 'W', semi2Opponent,
          'semifinal', semi2.id, semi2.winner
        )}
      </div>

      <div class="bracket-round">
        <h3>BRHL Championship</h3>

        ${matchup(
          'W', finalTeam1, 'W', finalTeam2,
          'final', 'championship', final.winner
        )}
      </div>

    </div>
  `;
};



// Standings table. type is 'regular' or 'playoffs'
function standings(compact = false, type = 'regular') {
  const games = type === 'playoffs' ? playoffGamesList() : D.games;
  const records = rankedRecords(games);
  const slash = (r) => `${r.w}-${r.l}-${r.otl}`;

  const rows = records.map((s, index) => {
    const rank = index + 1;

    if (compact) {
      return [rank, tn(s.t.id), s.gp, s.w, s.l, s.otl, `<b>${s.p}</b>`];
    }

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
      s.row,
      s.gf,
      s.ga,
      signed(s.diff),
      slash(s.home),
      slash(s.away),
      `${s.so.w}-${s.so.l}`,
      s.l10,
      s.streak,
    ];
  });

  const headings = compact
    ? ['#', 'Team', 'GP', 'W', 'L', 'OTL', 'PTS']
    : [
        'Rank', 'Team', 'GP', 'W', 'L', 'OTL', 'PTS', 'P%',
        'RW', 'ROW', 'GF', 'GA', 'DIFF',
        'Home', 'Away', 'S/O', 'L10', 'Strk',
      ];

  const content = table(headings, rows);

  return compact
    ? content
    : `<div class="table-scroll standings-scroll">${content}</div>`;
}

// Kept so older code that calls it still works
const playoffStandings = () => standings(false, 'playoffs');

// ============================================
// Player stats
// ============================================

const points = (p) => (+p.g || 0) + (+p.a || 0);

// Regular season stats live on the player, playoff stats on playoffStats
const statsFor = (p, mode = 'regular') =>
  mode === 'playoffs' ? (p.playoffStats || {}) : p;

// Average time on ice per game, written m:ss
const toiPerGame = (s) => {
  const gp = +s.gp || 0;
  const minutes = +s.minutesPlayed || 0;
  if (!gp || !minutes) return '-';

  const seconds = Math.round((minutes / gp) * 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const playerLink = (p) =>
  `<a href="#player" data-player-profile="${E(p.robloxUsername || p.name)}">${E(p.name)}</a>`;

// Top skaters by points
const skaters = (count) => {
  const rows = D.players
    .filter(isSkater)
    .sort((a, b) =>
      points(b) - points(a) ||
      (+b.g || 0) - (+a.g || 0) ||
      (+b.a || 0) - (+a.a || 0)
    )
    .slice(0, count)
    .map((p) => [
      playerLink(p),
      tn(p.team, 'abbr'),
      +p.gp || 0,
      +p.g || 0,
      +p.a || 0,
      points(p),
      p.gp ? (points(p) / p.gp).toFixed(2) : '-',
      p.plusMinus ?? '-',
      p.pim ?? '-',
      p.sog ?? '-',
    ]);

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'G', 'A', 'PTS', 'P/GP', '+/-', 'PIM', 'SOG'],
    rows
  )}</div>`;
};

// Save percentage
const pct = (p) => (+p.sa ? (p.sv / p.sa).toFixed(3) : '-');

// Goalies, best save percentage first
const goalies = () => statsGoalieTable(D.players.filter(isGoalie));

// Skater statistics: Player, Team, GP, G, A, PTS, S, S%, HITS, TOI
function statsSkaterTable(players, mode = 'regular') {
  const rows = [...players]
    .map((p) => ({ p, s: statsFor(p, mode) }))
    .sort((a, b) =>
      points(b.s) - points(a.s) ||
      (+b.s.g || 0) - (+a.s.g || 0) ||
      (+b.s.a || 0) - (+a.s.a || 0)
    )
    .map(({ p, s }) => {
      const shots = +s.sog || 0;
      const goals = +s.g || 0;

      return [
        playerLink(p),
        tn(p.team, 'abbr'),
        +s.gp || 0,
        goals,
        +s.a || 0,
        points(s),
        shots,
        shots ? ((goals / shots) * 100).toFixed(1) + '%' : '-',
        s.hits ?? '-',
        toiPerGame(s),
      ];
    });

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'G', 'A', 'PTS', 'S', 'S%', 'HITS', 'TOI'],
    rows
  )}</div>`;
}

// Goalie statistics:
// Player, Team, GP, W, L, OTL, SV, SA, GAA, SV%, SO, GA
function statsGoalieTable(players, mode = 'regular') {
  const rows = [...players]
    .map((p) => ({ p, s: statsFor(p, mode) }))
    .sort((a, b) => {
      const pctA = +a.s.sa ? (+a.s.sv || 0) / +a.s.sa : -1;
      const pctB = +b.s.sa ? (+b.s.sv || 0) / +b.s.sa : -1;

      return pctB - pctA;
    })
    .map(({ p, s }) => {
      const minutes = +s.minutesPlayed || 0;
      const goalsAgainst = +s.ga || 0;
      const shotsAgainst = +s.sa || 0;
      const saves = +s.sv || 0;

      return [
        playerLink(p),
        tn(p.team, 'abbr'),
        +s.gp || 0,
        +s.w || 0,
        +s.l || 0,
        +s.otl || 0,
        saves,
        shotsAgainst,
        minutes ? ((goalsAgainst / minutes) * 60).toFixed(2) : '-',
        shotsAgainst ? (saves / shotsAgainst).toFixed(3) : '-',
        +s.so || 0,
        goalsAgainst,
      ];
    });

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'GAA', 'SV%', 'SO', 'GA'],
    rows
  )}</div>`;
}
