
// Game cards, tables, standings and stats

// Building blocks

// One game card
const game = (g) => {
  const row = (side, score) => `
    <div class="r">
      <span>${tn(g[side], 'abbr')}</span>
      <b>${final(g) ? E(g[score]) : ''}</b>
    </div>`;

  return `
    <div class="g">
      <small class="game-card-meta">
        <span>${E(g.date)}</span>
        <span class="game-status">${E(g.status)}</span>
      </small>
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

// Standings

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
    sol: 0,
    rw: 0,
    otw: 0,
    sow: 0,
    gf: 0,
    ga: 0,
    home: { w: 0, l: 0, otl: 0, sol: 0 },
    away: { w: 0, l: 0, otl: 0, sol: 0 },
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
        record.otw++;
      } else if (gameType === 'Final SO') {
        record.sow++;
      } else {
        record.rw++;
      }
    } else if (lost) {
      if (gameType === 'Final OT') {
        record.otl++;
      } else if (gameType === 'Final SO') {
        record.sol++;
      } else {
        record.l++;
      }
    }

    // Home and away records
    const location = isHome ? record.home : record.away;

    if (won) {
      location.w++;
    } else if (gameType === 'Final OT') {
      location.otl++;
    } else if (gameType === 'Final SO') {
      location.sol++;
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
      won
        ? 'W'
        : gameType === 'Final OT'
          ? 'OTL'
          : gameType === 'Final SO'
            ? 'SOL'
            : 'L'
    );
  });

  record.p = record.w * 2 + record.otl + record.sol;
  record.diff = record.gf - record.ga;
  record.pct = record.gp ? (record.p / (record.gp * 2)).toFixed(3) : '.000';

  // Last 10 games
  const last10 = record.recent.slice(-10);

  const last10W = last10.filter((x) => x === 'W').length;
  const last10L = last10.filter((x) => x === 'L').length;
  const last10OTL = last10.filter((x) => x === 'OTL').length;
  const last10SOL = last10.filter((x) => x === 'SOL').length;

  record.l10 = `${last10W}-${last10L}-${last10OTL}-${last10SOL}`;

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
    ? `${lastResult}${streakCount}`
    : '-';

  return record;
}

// Calculate a team's playoff record
function playoffTeamRecord(t) {
  const record = {
    t,
    gp: 0,
    w: 0,
    l: 0,
    gf: 0,
    ga: 0,
    diff: 0,
  };

  const games = (D.playoffGames || []).filter(
    (g) =>
      g.status?.startsWith('Final') &&
      (g.home === t.id || g.away === t.id)
  );

  games.forEach((g) => {
    const isHome = g.home === t.id;
    const goalsFor = +(isHome ? g.hs : g.as);
    const goalsAgainst = +(isHome ? g.as : g.hs);

    record.gp++;
    record.gf += goalsFor;
    record.ga += goalsAgainst;

    if (goalsFor > goalsAgainst) {
      record.w++;
    } else {
      record.l++;
    }
  });

  record.diff = record.gf - record.ga;

  return record;
}

// Build the playoff standings table
function playoffStandings() {
  const records = D.teams
    .map(playoffTeamRecord)
    .sort(
      (a, b) =>
        b.w - a.w ||
        b.diff - a.diff ||
        b.gf - a.gf
    );

  const rows = records.map((s, index) => [
    index + 1,
    tn(s.t.id),
    s.gp,
    s.w,
    s.l,
    s.gf,
    s.ga,
    s.diff > 0 ? `+${s.diff}` : s.diff,
  ]);

  return `
    <div class="table-scroll standings-scroll">
      ${table(
        ['#', 'Team', 'GP', 'W', 'L', 'GF', 'GA', 'DIFF'],
        rows
      )}
    </div>
  `;
}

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
        s.sol,
        `<b>${s.p}</b>`,
      ];
    }

    const home = `${s.home.w}-${s.home.l}-${s.home.otl}-${s.home.sol}`;
    const away = `${s.away.w}-${s.away.l}-${s.away.otl}-${s.away.sol}`;
    const shootout = `${s.so.w}-${s.so.l}`;

    return [
      rank,
      tn(s.t.id),
      s.gp,
      s.w,
      s.l,
      s.otl,
      s.sol,
      `<b>${s.p}</b>`,
      s.pct,
      s.rw,
      s.rw + s.otw,
      s.otw,
      s.sow,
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
    ? ['#', 'Team', 'GP', 'W', 'L', 'OTL', 'SOL', 'PTS']
    : [
        '#', 'Team', 'GP', 'W', 'L', 'OTL', 'SOL', 'PTS', 'P%',
        'RW', 'ROW', 'OTW', 'SOW', 'GF', 'GA', 'DIFF',
        'HOME', 'AWAY', 'S/O', 'L10', 'STRK',
      ];

  const content = table(headings, rows);

  return compact
    ? content
    : `<div class="table-scroll standings-scroll">${content}</div>`;
}

// Player stats

const points = (p) => (+p.g || 0) + (+p.a || 0);

// Top skaters by points
const skaters = (count) => {
  const rows = D.players
    .filter((p) => p.pos !== 'G')
    .sort((a, b) =>
      points(b) - points(a) ||
      (+b.g || 0) - (+a.g || 0) ||
      (+b.a || 0) - (+a.a || 0)
    )
    .slice(0, count)
    .map((p) => [
      E(p.name),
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
const goalies = () => {
  const rows = D.players
    .filter((p) => p.pos === 'G')
    .sort((a, b) => {
      const pctA = +a.sa ? (+a.sv || 0) / +a.sa : -1;
      const pctB = +b.sa ? (+b.sv || 0) / +b.sa : -1;
      return pctB - pctA;
    })
    .map((p) => {
      const saves = +p.sv || 0;
      const shotsAgainst = +p.sa || 0;
      const goalsAgainst = +p.ga || 0;
      const minutes = +p.minutesPlayed || 0;

      const gaa = minutes
        ? ((goalsAgainst / minutes) * 60).toFixed(2)
        : '-';

      return [
        E(p.name),
        tn(p.team, 'abbr'),
        +p.gp || 0,
        +p.w || 0,
        +p.l || 0,
        +p.otl || 0,
        saves,
        shotsAgainst,
        pct(p),
        gaa,
        +p.so || 0,
      ];
    });

  return `<div class="stats-table-scroll">${table(
    ['Goalie', 'Team', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'SV%', 'GAA', 'SO'],
    rows
  )}</div>`;
};

// Expanded skater statistics
function statsSkaterTable(players) {
  const rows = [...players]
    .sort((a, b) =>
      points(b) - points(a) ||
      (+b.g || 0) - (+a.g || 0) ||
      (+b.a || 0) - (+a.a || 0)
    )
    .map((p) => {
      const shots = +p.sog || 0;
      const goals = +p.g || 0;

      return [
        E(p.name),
        tn(p.team, 'abbr'),
        +p.gp || 0,
        goals,
        +p.a || 0,
        points(p),
        shots,
        shots ? ((goals / shots) * 100).toFixed(1) + '%' : '-',
        p.hits ?? '-',
        p.minutesPlayed ?? '-',
      ];
    });

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'G', 'A', 'PTS', 'S', 'S%', 'HITS', 'TOI'],
    rows
  )}</div>`;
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
      const minutes = +p.minutesPlayed || 0;
      const goalsAgainst = +p.ga || 0;
      const shotsAgainst = +p.sa || 0;
      const saves = +p.sv || 0;

      return [
        E(p.name),
        tn(p.team, 'abbr'),
        +p.gp || 0,
        +p.w || 0,
        +p.l || 0,
        +p.otl || 0,
        saves,
        shotsAgainst,
        shotsAgainst ? (saves / shotsAgainst).toFixed(3) : '-',
        minutes ? ((goalsAgainst / minutes) * 60).toFixed(2) : '-',
        +p.so || 0,
        goalsAgainst,
      ];
    });

  return `<div class="stats-table-scroll">${table(
    ['Player', 'Team', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'SV%', 'GAA', 'SO', 'GA'],
    rows
  )}</div>`;
}