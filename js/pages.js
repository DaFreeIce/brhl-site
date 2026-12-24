
// What each tab shows

// ----- Page helpers -----

// News, newest first
const newestNews = () =>
  [...D.news].sort((a, b) => String(b.date).localeCompare(a.date));

// Game cards, or a message if there are none
const gameList = (games, emptyText) =>
  games.map(game).join('') || `<small>${emptyText}</small>`;

// Simple list, or a message if it's empty
const list = (items, draw) =>
  items.map(draw).join('') || '<small>Nothing here yet.</small>';

const OVR_DEFAULT = 70;
const ovrOf = (p) => +p.ovr || OVR_DEFAULT;
const robloxProfileUrl = (name) => `https://www.roblox.com/search/users?keyword=${encodeURIComponent(name)}`;

const playerRows = (players) =>
  table(
    ['Player', 'Roblox', 'Discord', 'Team', 'Position', 'GP'],
    players.map((p) => [
      playerLink(p),
      p.robloxUsername ? `<a href="${E(robloxProfileUrl(p.robloxUsername))}" target="_blank" rel="noopener">${E(p.robloxUsername)}</a>` : '-',
      E(p.discordUsername || '-'),
      tn(p.team, 'abbr'),
      E(p.pos),
      +p.gp || 0
    ])
  );

// Top 10 skaters in one category
const leaderBox = (title, value, label) => {
  const rows = D.players
    .filter(isSkater)
    .sort((a, b) => value(b) - value(a))
    .slice(0, 10)
    .map((p) => [playerLink(p), tn(p.team, 'abbr'), value(p)]);

  return sec(title, table(['Player', 'Team', label], rows));
};

// Search results
function found() {
  const q = query.toLowerCase();
  if (!q) return '<small>Type a player or team name.</small>';

  const matchesPlayer = (x) =>
    x.name.toLowerCase().includes(q) ||
    (x.robloxUsername || '').toLowerCase().includes(q) ||
    (x.discordUsername || '').toLowerCase().includes(q);
  const matchesTeam = (x) => x.name.toLowerCase().includes(q);
  const players = playerRows(D.players.filter((x) => !x.alias && matchesPlayer(x)));
  const teams = list(D.teams.filter(matchesTeam), (t) => `<p>${tn(t.id)}</p>`);

  return `<h2>Players</h2>${players}<h2>Teams</h2>${teams}`;
}

// Find a team in any season (teams can change between seasons)
const anyTeam = (id) => {
  for (const s of Object.values(SEASONS)) {
    const t = s.teams.find((x) => x.id === id || x.abbr === id || x.name === id);
    if (t) return t;
  }
  return null;
};

const teamChip = (id) => {
  const t = anyTeam(id);
  return t ? dot(t) + E(t.name) : E(id || '');
};

// Run a function with the data of another season selected
const withSeason = (key, fn) => {
  const keep = D;
  D = SEASONS[key];

  try {
    return fn();
  } finally {
    D = keep;
  }
};

// The same player in different seasons
const playerKey = (p) => (p.robloxUsername || p.name || '').toLowerCase();

// Add two stat objects together (used for "Both" in records)
const STAT_KEYS = ['gp', 'g', 'a', 'sog', 'hits', 'pim', 'ppg', 'plusMinus',
  'w', 'l', 'otl', 'sv', 'sa', 'ga', 'so', 'minutesPlayed'];

const addStats = (a = {}, b = {}) => {
  const sum = {};
  STAT_KEYS.forEach((k) => { sum[k] = (+a[k] || 0) + (+b[k] || 0); });
  return sum;
};

// ----- State -----

let selectedStandingsType = 'regular';

// Statistics page
let statsView = 'stats';          // 'stats' or 'ratings'
let statsMode = 'regular';        // 'regular' or 'playoffs'
let statsPlayerType = 'skaters';  // 'skaters' or 'goalies'
let statsTeamFilter = 'all';
let statsSearch = '';
let ratingsTab = 'forwards';      // forwards, defensemen, goalies, teams

let selectedPlayerUsername = null;

// Player comparison settings
let compareSeason = season;
let comparePlayer1 = '';
let comparePlayer2 = '';
let compareStats = 'all';
let compareGames = 'regular';

// Transactions page
let txView = 'transactions';      // 'transactions' or 'freeagents'
let txTab = 'all';
let txTeam = 'all';
let txSeason = 'all';
let faTab = 'all';

// Awards and history
let awardsSeason = season;
let historyTab = 'championships';
let recordsMode = 'regular';

// ============================================
// Ratings (a tab inside Statistics)
// Everyone starts at 70 OVR until a rating is set
// ============================================

function renderRatings() {
  const tabs = [
    ['forwards', 'Forwards'],
    ['defensemen', 'Defensemen'],
    ['goalies', 'Goalies'],
    ['teams', 'Teams']
  ];

  const tabButtons = `
    <div class="stats-tabs">
      ${tabs.map(([id, label]) => `
        <button type="button" data-ratings-tab="${id}"
          class="${ratingsTab === id ? 'active' : ''}">${label}</button>`).join('')}
    </div>
  `;

  if (ratingsTab === 'teams') {
    const rows = D.teams
      .map((t) => {
        const roster = getTeamPlayers(t.id).filter((p) => primaryGroup(p));
        const avg = roster.length
          ? roster.reduce((sum, p) => sum + ovrOf(p), 0) / roster.length
          : 0;

        return { t, count: roster.length, avg };
      })
      .sort((a, b) => b.avg - a.avg)
      .map((r, i) => [
        i + 1,
        tn(r.t.id),
        r.count,
        r.count ? `<b>${r.avg.toFixed(1)}</b>` : '-'
      ]);

    return tabButtons +
      '<p class="ratings-note">Team rating is the average overall of every player on the team.</p>' +
      table(['Rank', 'Team', 'Players', 'Team OVR'], rows);
  }

  const group = { forwards: 'F', defensemen: 'D', goalies: 'G' }[ratingsTab];

  const rows = D.players
    .filter((p) => !p.alias && primaryGroup(p) === group)
    .sort((a, b) => ovrOf(b) - ovrOf(a) || a.name.localeCompare(b.name))
    .map((p, i) => [
      i + 1,
      playerLink(p),
      tn(p.team, 'abbr'),
      E(p.pos),
      `<b>${ovrOf(p)}</b>`
    ]);

  return tabButtons +
    '<p class="ratings-note">Every player starts at 70 OVR.</p>' +
    `<div class="table-scroll">${table(['#', 'Player', 'Team', 'Position', 'OVR'], rows)}</div>`;
}

// ============================================
// Transactions
// ============================================

const allTransactions = () =>
  Object.entries(SEASONS).flatMap(([key, s]) => [
    ...(s.transactions || []),
    ...(s.trades || []).map((t) => ({ type: 'Trade', ...t }))
  ].map((x) => ({ ...x, season: x.season || key })));

const txCategory = (x) => {
  const type = String(x.type || '').toLowerCase();

  // Executive and owner signigns belong under Signings.
  if (type.includes('executive') && type.includes('sign')) {
    return 'signings';
  }

  if (type.includes('trade')) return 'trades';
  if (type.includes('release') || type.includes('waive') || type.includes('cut')) {
    return 'releases';
  }
  if (type.includes('retire')) return 'retirements';
  if (type.includes('sign')) return 'signings';

  return 'other';
};

const TX_TABS = [
  ['all', 'All'],
  ['signings', 'Signings'],
  ['releases', 'Releases'],
  ['trades', 'Trades'],
  ['retirements', 'Retirements']
];

function renderTransactions() {
  const seasons = Object.keys(SEASONS);

  // Every team that has existed in any season
  const teamIds = [...new Set(Object.values(SEASONS).flatMap((s) => s.teams.map((t) => t.id)))];

  const involves = (x, id) =>
    x.team === id || x.fromTeam === id || x.toTeam === id || (x.teams || []).includes(id);

  const base = allTransactions()
    .filter((x) => txSeason === 'all' || x.season === txSeason)
    .filter((x) => txTeam === 'all' || involves(x, txTeam));

  const shown = base
    .filter((x) => txTab === 'all' || txCategory(x) === txTab)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const filters = `
    <div class="tx-filters">
      <label>
        Team
        <select id="tx-team">
          <option value="all">All Teams</option>
          ${teamIds.map((id) => `<option value="${E(id)}" ${txTeam === id ? 'selected' : ''}>${E(anyTeam(id)?.name || id)}</option>`).join('')}
        </select>
      </label>

      <label>
        Season
        <select id="tx-season">
          <option value="all">All Seasons</option>
          ${seasons.map((s) => `<option value="${E(s)}" ${txSeason === s ? 'selected' : ''}>${E(s)}</option>`).join('')}
        </select>
      </label>
    </div>

    <div class="stats-tabs">
      ${TX_TABS.map(([id, label]) => {
        const count = id === 'all' ? base.length : base.filter((x) => txCategory(x) === id).length;

        return `<button type="button" data-tx-tab="${id}" class="${txTab === id ? 'active' : ''}">
          ${label} <span class="tab-count">${count}</span></button>`;
      }).join('')}
    </div>
  `;

  const feed = shown.length
    ? shown.map((x) => `
        <div class="tx-item tx-${txCategory(x)}">
          <div class="tx-top">
            <span class="tx-type">${E(x.type || 'Transaction')}</span>
            <span class="tx-meta">${E(x.season)} &middot; ${E(x.date ? fmtDate(x.date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date TBD')}</span>
          </div>
          <p>${x.playerName || x.player ? `<b>${E(x.playerName || x.player)}</b> ` : ''}${E(x.details || '')}</p>
          ${x.fromTeam || x.toTeam
            ? `<div class="tx-teams">${x.fromTeam ? teamChip(x.fromTeam) : ''}${x.fromTeam && x.toTeam ? ' <span>&rarr;</span> ' : ''}${x.toTeam ? teamChip(x.toTeam) : ''}</div>`
            : x.team ? `<div class="tx-teams">${teamChip(x.team)}</div>` : ''}
        </div>`).join('')
    : '<p class="empty-note">No transactions match these filters yet.</p>';

  return filters + `<div class="tx-feed">${feed}</div>`;
}

// ----- Free agents -----

// Players without a position yet are listed under All Free Agents
const isFreeAgent = (p) => !p.alias && !p.team && !p.retired && (primaryGroup(p) || p.pos === 'TBD');

function renderFreeAgents() {
  const tabs = [
    ['all', 'All Free Agents', null],
    ['forwards', 'Forwards', 'F'],
    ['defensemen', 'Defensemen', 'D'],
    ['goalies', 'Goalies', 'G']
  ];

  const all = D.players.filter(isFreeAgent);
  const inTab = (group) =>
    !group ? all : all.filter((p) => primaryGroup(p) === group);

  const buttons = `
    <div class="stats-tabs">
      ${tabs.map(([id, label, group]) => `
        <button type="button" data-fa-tab="${id}" class="${faTab === id ? 'active' : ''}">
          ${label} <span class="tab-count">${inTab(group).length}</span>
        </button>`).join('')}
    </div>
  `;

  const group = tabs.find(([id]) => id === faTab)?.[2] || null;
  const rows = inTab(group)
    .sort((a, b) => ovrOf(b) - ovrOf(a) || a.name.localeCompare(b.name))
    .map((p) => [
      playerLink(p),
      E(p.pos),
      E(p.tier || '-'),
      E(p.status || 'Free Agent'),
      ovrOf(p)
    ]);

  return buttons + `<div class="table-scroll">${table(['Player', 'Position', 'Tier', 'Status', 'OVR'], rows)}</div>`;
}

// ============================================
// Awards
// ============================================

// BRHL Cup first, then the NHL awards
const AWARD_LIST = [
  { name: 'BRHL Cup', about: 'Awarded to the league champion.' },
  {
    name: "Presidents' Trophy",
    about: 'Team with the best regular season record.',
    leader: () => {
      const top = rankedRecords()[0];
      return top && top.gp ? E(top.t.name) : null;
    }
  },
  { name: 'Hart Memorial Trophy', aliases: ['Hart Trophy', 'MVP'], about: 'Most valuable player to his team.' },
  { name: 'Ted Lindsay Award', about: 'Most outstanding player, chosen by the players.' },
  {
    name: 'Art Ross Trophy',
    about: 'Most points in the regular season.',
    leader: () => {
      const top = [...D.players].filter(isSkater).sort((a, b) => points(b) - points(a))[0];
      return top && points(top) ? `${E(top.name)} (${points(top)} PTS)` : null;
    }
  },
  {
    name: 'Maurice "Rocket" Richard Trophy',
    aliases: ['Rocket Richard Trophy', 'Maurice Richard Trophy'],
    about: 'Most goals in the regular season.',
    leader: () => {
      const top = [...D.players].filter(isSkater).sort((a, b) => (+b.g || 0) - (+a.g || 0))[0];
      return top && +top.g ? `${E(top.name)} (${top.g} G)` : null;
    }
  },
  {
    name: 'Vezina Trophy',
    about: 'Best goaltender.',
    leader: () => {
      const top = D.players
        .filter((p) => isGoalie(p) && +p.sa)
        .sort((a, b) => b.sv / b.sa - a.sv / a.sa)[0];
      return top ? `${E(top.name)} (${pct(top)} SV%)` : null;
    }
  },
  { name: 'James Norris Memorial Trophy', aliases: ['Norris Trophy'], about: 'Best defenseman.' },
  { name: 'Calder Memorial Trophy', aliases: ['Calder Trophy'], about: 'Best rookie.' },
  { name: 'Frank J. Selke Trophy', aliases: ['Selke Trophy'], about: 'Best defensive forward.' },
  { name: 'Lady Byng Memorial Trophy', aliases: ['Lady Byng Trophy'], about: 'Sportsmanship and gentlemanly play combined with excellence.' },
  { name: 'Conn Smythe Trophy', about: 'Most valuable player of the playoffs.' },
  { name: 'William M. Jennings Trophy', aliases: ['Jennings Trophy'], about: 'Goaltender(s) on the team with the fewest goals against.' },
  { name: 'Mark Messier Leadership Award', about: 'Leadership on and off the ice.' }
];

// Champion of a season: from the history list, or the finished playoff bracket
const seasonChampion = (key) => {
  const fromHistory = HISTORY.find((x) => x.season === key);
  if (fromHistory?.champion) return anyTeam(fromHistory.champion) || { name: fromHistory.champion, abbr: '', color: '#888' };

  const winner = SEASONS[key].playoffBracket?.final?.winner;
  return winner ? SEASONS[key].teams.find((t) => t.id === winner) || null : null;
};

// ============================================
// History
// ============================================

function renderChampionships() {
  const rows = Object.keys(SEASONS).map((key) => {
    const champ = seasonChampion(key);
    const entry = HISTORY.find((x) => x.season === key) || {};
    const runnerUp = entry.runnerUp ? anyTeam(entry.runnerUp) : null;

    return [
      E(key),
      champ ? dot(champ) + E(champ.name) : '<small>To be decided</small>',
      runnerUp ? dot(runnerUp) + E(runnerUp.name) : '-',
      E(entry.note || '')
    ];
  });

  const counts = {};
  Object.keys(SEASONS).forEach((key) => {
    const champ = seasonChampion(key);
    if (champ) counts[champ.name] = (counts[champ.name] || 0) + 1;
  });

  const titleRows = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, n]) => [E(name), n]);

  return `
    <h3 class="history-heading">BRHL Cup Champions</h3>
    ${table(['Season', 'Champion', 'Runner-Up', 'Notes'], rows)}
    <h3 class="history-heading">Titles by Team</h3>
    ${titleRows.length ? table(['Team', 'Championships'], titleRows) : '<p class="empty-note">No championships have been won yet.</p>'}
  `;
}

function renderSeasonsHistory() {
  return Object.keys(SEASONS).reverse().map((key) => {
    const info = withSeason(key, () => {
      const completed = D.games.filter(final);
      const goals = completed.reduce((sum, g) => sum + (+g.hs || 0) + (+g.as || 0), 0);
      const topTeam = rankedRecords()[0];
      const skaterList = D.players.filter(isSkater);
      const leader = (fn) => {
        const best = [...skaterList].sort((a, b) => fn(b) - fn(a))[0];
        return best && fn(best) ? `${E(best.name)} (${fn(best)})` : '-';
      };
      const goalie = D.players.filter((p) => isGoalie(p) && +p.sa).sort((a, b) => b.sv / b.sa - a.sv / a.sa)[0];

      return {
        gp: completed.length,
        total: D.games.length,
        goals,
        topTeam: topTeam && topTeam.gp ? topTeam : null,
        points: leader(points),
        goalsLeader: leader((p) => +p.g || 0),
        assists: leader((p) => +p.a || 0),
        goalie: goalie ? `${E(goalie.name)} (${pct(goalie)})` : '-'
      };
    });

    const champ = seasonChampion(key);

    return `
      <div class="season-card">
        <div class="season-card-head">
          <h3>${E(key)}</h3>
          <div class="season-champion">
            <small>CHAMPION</small>
            <b>${champ ? dot(champ) + E(champ.name) : 'To be decided'}</b>
          </div>
        </div>

        <h4>Statistics</h4>
        <div class="season-stats">
          <div><b>${info.gp}/${info.total}</b><small>GAMES PLAYED</small></div>
          <div><b>${info.goals}</b><small>TOTAL GOALS</small></div>
          <div><b>${info.gp ? (info.goals / info.gp).toFixed(2) : '-'}</b><small>GOALS PER GAME</small></div>
          <div><b>${info.topTeam ? E(info.topTeam.t.abbr) : '-'}</b><small>TOP SEED</small></div>
          <div><b>${info.points}</b><small>POINTS LEADER</small></div>
          <div><b>${info.goalsLeader}</b><small>GOALS LEADER</small></div>
          <div><b>${info.assists}</b><small>ASSISTS LEADER</small></div>
          <div><b>${info.goalie}</b><small>TOP GOALIE (SV%)</small></div>
        </div>
      </div>`;
  }).join('');
}

// Career totals for regular season skaters across all seasons
function renderAllTimeLeaders() {
  const totals = {};

  Object.values(SEASONS).forEach((s) => {
    s.players.filter(isSkater).forEach((p) => {
      const key = playerKey(p);
      totals[key] = totals[key] || { name: p.name, gp: 0, g: 0, a: 0, team: p.team };
      totals[key].gp += +p.gp || 0;
      totals[key].g += +p.g || 0;
      totals[key].a += +p.a || 0;
      totals[key].team = p.team;
    });
  });

  const everyone = Object.values(totals);

  const box = (title, label, value) => {
    const rows = [...everyone]
      .filter((p) => value(p) > 0)
      .sort((a, b) => value(b) - value(a))
      .slice(0, 10)
      .map((p, i) => [i + 1, E(p.name), value(p)]);

    return `
      <div class="leader-box">
        <h3>${title}</h3>
        ${rows.length ? table(['#', 'Player', label], rows) : '<p class="empty-note">No data yet.</p>'}
      </div>`;
  };

  return `
    <p class="ratings-note">Regular season, all seasons combined.</p>
    <div class="leader-grid">
      ${box('Points', 'PTS', (p) => p.g + p.a)}
      ${box('Goals', 'G', (p) => p.g)}
      ${box('Games Played', 'GP', (p) => p.gp)}
      ${box('Assists', 'A', (p) => p.a)}
    </div>
  `;
}

// Single season records, from the stats stored in every season
function renderRecords() {
  const modes = [['regular', 'Regular Season'], ['playoffs', 'Playoffs'], ['both', 'Both']];

  const entries = [];

  Object.entries(SEASONS).forEach(([key, s]) => {
    s.players.forEach((p) => {
      const stats = recordsMode === 'playoffs'
        ? (p.playoffStats || {})
        : recordsMode === 'both'
          ? addStats(p, p.playoffStats)
          : p;

      entries.push({ key, p, stats: { ...stats, ptsTotal: (+stats.g || 0) + (+stats.a || 0) } });
    });
  });

  const best = (pool, value, minimum = 0.0001) => {
    const top = [...pool].sort((a, b) => value(b) - value(a))[0];
    return top && value(top) >= minimum ? top : null;
  };

  const record = (label, pool, value, show = (v) => v) => {
    const top = best(pool, value);

    return top
      ? [label, playerLink(top.p), tn(top.p.team, 'abbr'), E(top.key), `<b>${show(value(top))}</b>`]
      : [label, '-', '-', '-', '-'];
  };

  const skaters = entries.filter((x) => isSkater(x.p));
  const goalieEntries = entries.filter((x) => isGoalie(x.p));

  const skaterRows = [
    record('Most Goals', skaters, (x) => +x.stats.g || 0),
    record('Most Assists', skaters, (x) => +x.stats.a || 0),
    record('Most Points', skaters, (x) => x.stats.ptsTotal),
    record('Most Games Played', skaters, (x) => +x.stats.gp || 0),
    record('Most Shots on Goal', skaters, (x) => +x.stats.sog || 0),
    record('Most Hits', skaters, (x) => +x.stats.hits || 0)
  ];

  const goalieRows = [
    record('Most Wins', goalieEntries, (x) => +x.stats.w || 0),
    record('Most Saves', goalieEntries, (x) => +x.stats.sv || 0),
    record('Most Shutouts', goalieEntries, (x) => +x.stats.so || 0),
    record('Best Save % (25+ shots)',
      goalieEntries.filter((x) => (+x.stats.sa || 0) >= 25),
      (x) => x.stats.sv / x.stats.sa,
      (v) => v.toFixed(3))
  ];

  // Team records come from game results
  const teamRows = [];
  const teamEntries = [];

  Object.entries(SEASONS).forEach(([key]) => {
    withSeason(key, () => {
      const games = recordsMode === 'playoffs'
        ? (D.playoffGames || [])
        : recordsMode === 'both'
          ? [...D.games, ...(D.playoffGames || [])]
          : D.games;

      D.teams.forEach((t) => teamEntries.push({ key, t, r: teamRecord(t, games) }));
    });
  });

  const teamRecordRow = (label, value, show = (v) => v) => {
    const top = [...teamEntries].sort((a, b) => value(b) - value(a))[0];
    return top && top.r.gp && value(top) > 0
      ? [label, dot(top.t) + E(top.t.name), '-', E(top.key), `<b>${show(value(top))}</b>`]
      : [label, '-', '-', '-', '-'];
  };

  teamRows.push(
    teamRecordRow('Most Wins (Team)', (x) => x.r.w),
    teamRecordRow('Most Points (Team)', (x) => x.r.p),
    teamRecordRow('Most Goals For (Team)', (x) => x.r.gf),
    teamRecordRow('Best Goal Differential (Team)', (x) => x.r.diff, signed)
  );

  const heads = ['Record', 'Holder', 'Team', 'Season', 'Total'];

  return `
    <div class="awards-controls">
      <label>
        Games
        <select id="records-mode">
          ${modes.map(([id, label]) => `<option value="${id}" ${recordsMode === id ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
      </label>
    </div>

    <div class="records-table">
      <h3 class="history-heading">Skater Records (single season)</h3>
      ${table(heads, skaterRows)}
      <h3 class="history-heading">Goalie Records (single season)</h3>
      ${table(heads, goalieRows)}
      <h3 class="history-heading">Team Records (single season)</h3>
      ${table(heads, teamRows)}
    </div>
  `;
}

// ----- Pages -----

const pages = {
  home() {
    const games = byDate();

    const results = games.filter(final).reverse().slice(0, 5);
    const upcoming = games.filter((g) => !final(g)).slice(0, 6);
    const news = newestNews().slice(0, 5);

    // Next scheduled game
    const nextGame = upcoming[0];

    const nextGameContent = nextGame
      ? `
        <div class="next-game">
          <div class="next-game-teams">
            ${tn(nextGame.away)} vs ${tn(nextGame.home)}
          </div>
          <p>Date: TBD</p>
          <p>Time: TBD</p>
        </div>
      `
      : '<small>No upcoming games scheduled.</small>';

    // Biggest news headline
    const headline = news[0];

    const headlineContent = headline
      ? `
        <div class="headline">
          <h3>${E(headline.title)}</h3>
          <small>${E(headline.date)}</small>
          <p>${E(headline.body)}</p>
        </div>
      `
      : '<small>No league headlines yet.</small>';

    // League feed
    const feed = [...(D.transactions || [])]
      .sort((a, b) => String(b.date).localeCompare(a.date))
      .slice(0, 6);

    const feedContent = list(feed, (x) => `
      <div class="feed-item">
        <b>${E(x.type || 'League Activity')}</b>
        <small>${E(x.date || 'Date TBD')}</small>
        <p>${E(x.details || '')}</p>
      </div>
    `);

    // Six recent transactions
    const transactions = [...(D.transactions || [])]
      .sort((a, b) => String(b.date).localeCompare(a.date))
      .slice(0, 6);

    const left =
      sec('League Feed', feedContent) +
      sec('Latest Results', gameList(results, 'No results yet.'), 'results', 'All Results') +
      sec(
        'Upcoming Games',
        `<div class="upcoming-games-grid">
          ${upcoming.map(game).join('') || '<small>No upcoming games.</small>'}
        </div>`,
        'schedule',
        'Full Schedule'
      ) +
      sec('League News', newsList(news), 'news', 'All News');

    const right =
      sec('Standings', standings(true), 'standings', 'Full Standings') +
      sec('Points Leaders', skaters(5), 'leaders', 'All Leaders') +
      sec(
        'League Transactions',
        list(transactions, (x) =>
          `<p><b>${E(x.type || 'Transaction')}</b><br>
          ${E(x.details || '')}<br>
          <small>${E(x.date || 'Date TBD')}</small></p>`
        ),
        'transactions',
        'All Transactions'
      );

    return `
      <div class="home">
        <div class="home-left">
          ${left}
        </div>
        <div class="home-right">
          ${right}
        </div>
      </div>
    `;
  },

  results: () =>
    sec('All Results', gameList(byDate().filter(final).reverse(), 'No results yet.')),

  // schedule.js replaces this with the List and Calendar version
  schedule: () => sec('Full Schedule', gameList(byDate(), 'No games yet.')),

  news: () => sec('All News', newsList(newestNews())),

  // ----- Standings -----
  standings() {
    const regularSeason = selectedStandingsType === 'regular';

    const selector = `
      <div class="standings-controls">
        <label for="standings-type">STANDINGS TYPE</label>
        <select id="standings-type">
          <option value="regular" ${regularSeason ? 'selected' : ''}>
            Regular Season
          </option>
          <option value="playoffs" ${!regularSeason ? 'selected' : ''}>
            Playoffs
          </option>
        </select>
      </div>
    `;

    const content = regularSeason
      ? sec('Regular Season Standings', standings())
      : sec('Playoff Standings', standings(false, 'playoffs')) +
        sec('Playoff Bracket', renderPlayoffBracket()) +
        sec(
          'Playoff Results',
          table(
            ['Round', 'Matchup', 'Result'],
            (D.playoffs || []).map((x) => [
              E(x.round),
              E(x.teams),
              E(x.result),
            ])
          )
        );

    return selector + content;
  },

  // ----- Statistics (with a Ratings tab) -----
  stats() {
    const viewTabs = `
      <div class="stats-view-tabs">
        <button type="button" data-stats-view="stats"
          class="${statsView === 'stats' ? 'active' : ''}">Statistics</button>
        <button type="button" data-stats-view="ratings"
          class="${statsView === 'ratings' ? 'active' : ''}">Ratings</button>
      </div>
    `;

    if (statsView === 'ratings') {
      return sec('Statistics', viewTabs + renderRatings());
    }

    const playoffMode = statsMode === 'playoffs';

    const controls = `
      <div class="stats-controls">
        <label>
          Games
          <select id="stats-mode">
            <option value="regular" ${!playoffMode ? 'selected' : ''}>Regular Season</option>
            <option value="playoffs" ${playoffMode ? 'selected' : ''}>Playoffs</option>
          </select>
        </label>

        <label>
          Team
          <select id="stats-team">
            <option value="all">All Teams</option>
            ${D.teams.map((t) => `
              <option value="${E(t.id)}" ${statsTeamFilter === t.id ? 'selected' : ''}>
                ${E(t.name)}
              </option>`).join('')}
          </select>
        </label>

        <label class="stats-search-label">
          Search username
          <input id="stats-search" type="search"
            placeholder="Search players..."
            value="${E(statsSearch)}">
        </label>
      </div>

      <div class="stats-tabs">
        <button type="button" data-stats-type="skaters"
          class="${statsPlayerType === 'skaters' ? 'active' : ''}">Skaters</button>
        <button type="button" data-stats-type="goalies"
          class="${statsPlayerType === 'goalies' ? 'active' : ''}">Goalies</button>
      </div>
    `;

    const search = statsSearch.trim().toLowerCase();

    const players = D.players.filter((p) => {
      const group = primaryGroup(p);
      const correctType = statsPlayerType === 'goalies' ? group === 'G' : (group === 'F' || group === 'D');
      const correctTeam = statsTeamFilter === 'all' || p.team === statsTeamFilter;
      const correctSearch = !search ||
        p.name.toLowerCase().includes(search) ||
        (p.robloxUsername || '').toLowerCase().includes(search) ||
        (p.discordUsername || '').toLowerCase().includes(search);
      const hasPlayoffs = !playoffMode || (+statsFor(p, 'playoffs').gp || 0) > 0;

      return correctType && correctTeam && correctSearch && hasPlayoffs;
    });

    const mode = playoffMode ? 'playoffs' : 'regular';
    const content = statsPlayerType === 'goalies'
      ? statsGoalieTable(players, mode)
      : statsSkaterTable(players, mode);

    return sec(
      'League Statistics',
      viewTabs +
      controls +
      `<h3 class="stats-season-heading">${playoffMode ? 'PLAYOFF' : 'REGULAR SEASON'} ${statsPlayerType === 'goalies' ? 'GOALIES' : 'SKATERS'}</h3>` +
      content
    );
  },

  leaders() {
    const boxes =
      leaderBox('Points', points, 'PTS') +
      leaderBox('Goals', (p) => +p.g || 0, 'G') +
      leaderBox('Assists', (p) => +p.a || 0, 'A');

    return `<div class="cols">${boxes}</div>` + sec('Goalies', goalies());
  },

  playoffs() {
    const rows = (D.playoffs || []).map((x) => [
      E(x.round),
      E(x.teams),
      E(x.result),
    ]);

    return `
      ${sec(season + ' Playoffs', '<p>BRHL Cup Finals</p>')}
      ${sec('Playoff Standings', standings(false, 'playoffs'))}
      ${sec('Playoff Bracket', renderPlayoffBracket())}
      ${sec(
        'Playoff Results',
        table(['Round', 'Matchup', 'Result'], rows)
      )}
    `;
  },

  players() {
    const sorted = D.players.filter((p) => !p.alias).sort((a, b) => a.name.localeCompare(b.name));
    return sec(season + ' Players', playerRows(sorted));
  },

  // ----- Transactions (free agency and trades live here) -----
  transactions() {
    const viewTabs = `
      <div class="stats-view-tabs">
        <button type="button" data-tx-view="transactions"
          class="${txView === 'transactions' ? 'active' : ''}">Transactions</button>
        <button type="button" data-tx-view="freeagents"
          class="${txView === 'freeagents' ? 'active' : ''}">Free Agents</button>
      </div>
    `;

    return sec(
      txView === 'freeagents' ? 'Free Agency' : 'Transactions',
      viewTabs + (txView === 'freeagents' ? renderFreeAgents() : renderTransactions())
    );
  },

  // ----- Awards -----
  awards() {
    const keys = Object.keys(SEASONS);
    if (!SEASONS[awardsSeason]) awardsSeason = keys.at(-1);

    const data = SEASONS[awardsSeason];

    const picker = `
      <div class="awards-controls">
        <label>
          Season
          <select id="awards-season">
            ${keys.map((k) => `<option value="${E(k)}" ${k === awardsSeason ? 'selected' : ''}>${E(k)}</option>`).join('')}
          </select>
        </label>
      </div>
    `;

    const winnerOf = (award) =>
      (data.awards || []).find((a) =>
        [award.name, ...(award.aliases || [])]
          .some((n) => n.toLowerCase() === String(a.award).toLowerCase())
      );

    const card = (award, featured) => {
      const given = winnerOf(award);
      const leader = !given && award.leader ? withSeason(awardsSeason, award.leader) : null;

      let winnerHtml = '<span class="award-tbd">To be announced</span>';

      if (given) {
        const t = anyTeam(given.team) ||
          anyTeam(data.players.find((p) => playerKey(p) === String(given.winner).toLowerCase() || p.name === given.winner)?.team);

        winnerHtml = `<span class="award-winner">${t ? dot(t) : ''}${E(given.winner)}</span>`;
      } else if (award.name === 'BRHL Cup') {
        const champ = seasonChampion(awardsSeason);
        if (champ) winnerHtml = `<span class="award-winner">${dot(champ)}${E(champ.name)}</span>`;
      } else if (leader) {
        winnerHtml = `<span class="award-leader">Current leader: <b>${leader}</b></span>`;
      }

      return `
        <div class="award-card ${featured ? 'featured' : ''}">
          <div class="award-icon">${featured ? '&#127942;' : '&#9733;'}</div>
          <div>
            <h3>${E(award.name)}</h3>
            <p>${E(award.about)}</p>
            ${winnerHtml}
          </div>
        </div>
      `;
    };

    return sec(
      awardsSeason + ' Awards',
      picker +
      `<div class="award-grid">
        ${card(AWARD_LIST[0], true)}
        ${AWARD_LIST.slice(1).map((a) => card(a, false)).join('')}
      </div>`
    );
  },

  // ----- Draft -----
  draft() {
    const order = ['wpg', 'chi', 'phi', 'nyr', 'oma', 'min'];

    const teamName = (id) =>
      D.teams.find((t) => t.id === id)?.name || id.toUpperCase();

    const tradedPicks = (D.trades || []).flatMap(trade => trade.picks || []);

    // Original pick owner -> current pick owner
    const pickOwners = new Map();

    tradedPicks.forEach(pick => {
      pickOwners.set(
        `${pick.season}-${pick.round}-${pick.from}`,
        pick.to
      );
    });

    const renderPick = (seasonKey, round, originalTeam, number) => {
      const owner =
        pickOwners.get(`${seasonKey}-${round}-${originalTeam}`) || originalTeam;

      return `
        <div class="draft-pick">
          <span class="draft-pick-number">${number}</span>
          <span>
            ${E(teamName(owner))}
            ${owner !== originalTeam
              ? `<small class="draft-via">via ${team(originalTeam).abbr}</small>`
              : ''}
          </span>
        </div>
      `;
    };

    const renderRound = (round, teams) => `
      <section class="draft-round">
        <h3>Round ${round}</h3>
        <div class="draft-order-list">
          ${teams.map((team, i) =>
            renderPick('S1', round, team, (round - 1) * 6 + i + 1)
          ).join('')}
        </div>
      </section>
    `;

    const ordinal = (round) =>
      `${round}${round === 1 ? 'st' : round === 2 ? 'nd' : round === 3 ? 'rd' : 'th'}`;

    const season2Picks = tradedPicks
      .filter(pick => pick.season === 'S2')
      .sort((a, b) => a.round - b.round);

    return `
      <div class="box draft-page">
        <h2>Season 1 Draft</h2>
        <p>Five-round snake draft. Traded picks are shown with their original owners.</p>

        ${renderRound(1, order)}
        ${renderRound(2, [...order].reverse())}
        ${renderRound(3, order)}
        ${renderRound(4, [...order].reverse())}
        ${renderRound(5, order)}

        <section class="draft-round">
          <h3>Season 2 Traded Picks</h3>
          <div class="draft-order-list">
            ${season2Picks.length
              ? season2Picks.map(pick =>
                  renderPick(
                    'S2',
                    pick.round,
                    pick.from,
                    `S2 ${ordinal(pick.round)}`
                  )
                ).join('')
              : '<small>No Season 2 picks have been traded.</small>'}
          </div>
        </section>
      </div>
    `;
  },

  // ----- History -----
  history() {
    const tabs = [
      ['championships', 'Championships'],
      ['seasons', 'Seasons'],
      ['leaders', 'All-Time Leaders'],
      ['records', 'Records']
    ];

    const body = {
      championships: renderChampionships,
      seasons: renderSeasonsHistory,
      leaders: renderAllTimeLeaders,
      records: renderRecords
    }[historyTab] || renderChampionships;

    return sec('League History', `
      <div class="stats-view-tabs">
        ${tabs.map(([id, label]) => `
          <button type="button" data-history-tab="${id}"
            class="${historyTab === id ? 'active' : ''}">${label}</button>`).join('')}
      </div>
      ${body()}
    `);
  },

  search: () => sec('Search results', `<div id="found">${found()}</div>`),

  // Player comparison
  compare() {
    const seasons = Object.keys(SEASONS);
    const data = SEASONS[compareSeason] || SEASONS[season];

    const players = [...(data.players || [])].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    const playerKey = (p) => p.robloxUsername || p.name;

    const p1 = players.find((p) => playerKey(p) === comparePlayer1);
    const p2 = players.find((p) => playerKey(p) === comparePlayer2);

    const playerOptions = (selected) => `
      <option value="">Select Player</option>
      ${players.map((p) => `
        <option value="${E(playerKey(p))}"
          ${playerKey(p) === selected ? 'selected' : ''}>
          ${E(p.name)} (${E(p.pos)})
        </option>
      `).join('')}
    `;

    const stats = [
      { label: 'Games Played', key: 'gp', category: 'general' },
      { label: 'Goals', key: 'g', category: 'scoring' },
      { label: 'Assists', key: 'a', category: 'scoring' },
      {
        label: 'Points',
        get: (s) => (+s.g || 0) + (+s.a || 0),
        category: 'scoring'
      },
      {
        label: 'Points Per Game',
        get: (s) =>
          s.gp
            ? (((+s.g || 0) + (+s.a || 0)) / s.gp).toFixed(2)
            : null,
        category: 'scoring'
      },
      { label: '+/-', key: 'plusMinus', category: 'scoring' },
      { label: 'Penalty Minutes', key: 'pim', category: 'physical' },
      { label: 'Shots on Goal', key: 'sog', category: 'shooting' },
      {
        label: 'Shooting %',
        get: (s) =>
          s.sog
            ? ((s.g || 0) / s.sog * 100).toFixed(1) + '%'
            : null,
        category: 'shooting'
      },
      { label: 'Hits', key: 'hits', category: 'physical' },
      {
        label: 'Time on Ice',
        get: (s) =>
          s.minutesPlayed != null ? `${s.minutesPlayed} min` : null,
        category: 'physical'
      },
      { label: 'Wins', key: 'w', category: 'goalie' },
      { label: 'Losses', key: 'l', category: 'goalie' },
      { label: 'OT Losses', key: 'otl', category: 'goalie' },
      { label: 'Saves', key: 'sv', category: 'goalie' },
      { label: 'Shots Against', key: 'sa', category: 'goalie' },
      {
        label: 'Save %',
        get: (s) =>
          s.sa ? ((s.sv || 0) / s.sa * 100).toFixed(1) + '%' : null,
        category: 'goalie'
      },
      {
        label: 'Goals Against Average',
        get: (s) =>
          s.minutesPlayed
            ? ((s.ga || 0) * 60 / s.minutesPlayed).toFixed(2)
            : null,
        category: 'goalie'
      },
      { label: 'Shutouts', key: 'so', category: 'goalie' }
    ];

    const getStats = (p) => {
      if (!p) return null;

      if (compareGames === 'playoffs') {
        return p.playoffStats || null;
      }

      return p;
    };

    const s1 = getStats(p1);
    const s2 = getStats(p2);

    const bothGoalies = !!(p1 && p2 && isGoalie(p1) && isGoalie(p2));

    const visibleStats = stats.filter((stat) => {
      if (stat.category === 'goalie' && !bothGoalies) return false;

      if (compareStats === 'all') return true;
      if (compareStats === 'general') return stat.category === 'general';

      return stat.category === compareStats;
    });

    const statRows = visibleStats.map((stat) => {
      const value = (s) => {
        if (!s) return '—';

        const result = stat.get ? stat.get(s) : s[stat.key];

        return result == null || result === '' ? '—' : E(result);
      };

      return [
        E(stat.label),
        value(s1),
        value(s2)
      ];
    });

    return sec('Player Comparison', `
      <div class="player-comparison">

        <div class="comparison-controls">

          <label>
            Season
            <select id="compare-season">
              ${seasons.map((s) => `
                <option value="${E(s)}"
                  ${s === compareSeason ? 'selected' : ''}>
                  ${E(s)}
                </option>
              `).join('')}
            </select>
          </label>

          <label>
            Player 1
            <select id="compare-player-1">
              ${playerOptions(comparePlayer1)}
            </select>
          </label>

          <label>
            Player 2
            <select id="compare-player-2">
              ${playerOptions(comparePlayer2)}
            </select>
          </label>

          <label>
            Stats
            <select id="compare-stats">
              <option value="all" ${compareStats === 'all' ? 'selected' : ''}>
                All Stats
              </option>
              <option value="general" ${compareStats === 'general' ? 'selected' : ''}>
                General
              </option>
              <option value="scoring" ${compareStats === 'scoring' ? 'selected' : ''}>
                Scoring
              </option>
              <option value="shooting" ${compareStats === 'shooting' ? 'selected' : ''}>
                Shooting
              </option>
              <option value="physical" ${compareStats === 'physical' ? 'selected' : ''}>
                Physical
              </option>
              ${bothGoalies ? `
                <option value="goalie" ${compareStats === 'goalie' ? 'selected' : ''}>
                  Goaltending
                </option>
              ` : ''}
            </select>
          </label>

          <label>
            Games
            <select id="compare-games">
              <option value="regular" ${compareGames === 'regular' ? 'selected' : ''}>
                Regular Season
              </option>
              <option value="playoffs" ${compareGames === 'playoffs' ? 'selected' : ''}>
                Playoffs
              </option>
            </select>
          </label>

        </div>

        ${p1 && p2 ? `
          <div class="comparison-table">
            ${table(
              ['Statistic', E(p1.name), E(p2.name)],
              statRows
            )}
          </div>
        ` : `
          <p>Select two players to compare their statistics.</p>
        `}

        ${compareGames === 'playoffs' && (p1 || p2) &&
          ((!p1 || !p1.playoffStats) || (!p2 || !p2.playoffStats))
          ? '<p>Playoff statistics are not available for one or both players.</p>'
          : ''}

      </div>
    `);
  },


  // Connects the navigation page name to the comparison page
  'compare-players'() {
    return this.compare();
  },

  player() {
    const p = D.players.find(
      (x) => !x.alias && (x.robloxUsername || x.name) === selectedPlayerUsername
    );

    if (!p) {
      return sec('Player Profile', '<p>Select a player to view their profile.</p>');
    }

    const t = team(p.team);
    const goalie = isGoalie(p);

    const avatar = p.robloxUsername
      ? `/api/roblox-avatar?username=${encodeURIComponent(p.robloxUsername)}`
      : '';

    const stats = goalie
      ? [
          ['GP', +p.gp || 0],
          ['W', +p.w || 0],
          ['L', +p.l || 0],
          ['OTL', +p.otl || 0],
          ['SV', +p.sv || 0],
          ['SA', +p.sa || 0],
          ['SO', +p.so || 0]
        ]
      : [
          ['GP', +p.gp || 0],
          ['G', +p.g || 0],
          ['A', +p.a || 0],
          ['PTS', points(p)],
          ['P/GP', p.gp ? (points(p) / p.gp).toFixed(2) : '-'],
          ['+/-', +p.plusMinus || 0],
          ['PIM', +p.pim || 0],
          ['SOG', +p.sog || 0]
        ];

    // A skater who played goal (or the other way round) has a second set of stats
    const alt = D.players.find((x) => x.alias && (x.robloxUsername || x.name) === (p.robloxUsername || p.name));
    const altStats = !alt ? null : isGoalie(alt)
      ? [['GP', +alt.gp || 0], ['W', +alt.w || 0], ['L', +alt.l || 0], ['OTL', +alt.otl || 0],
         ['SV', +alt.sv || 0], ['SA', +alt.sa || 0], ['SV%', pct(alt)], ['SO', +alt.so || 0]]
      : [['GP', +alt.gp || 0], ['G', +alt.g || 0], ['A', +alt.a || 0], ['PTS', points(alt)],
         ['+/-', +alt.plusMinus || 0], ['PIM', +alt.pim || 0], ['SOG', +alt.sog || 0]];

    // Career Statistics
    const matchesPlayer = (x) => {
      if (p.robloxUsername && x.robloxUsername) {
        return x.robloxUsername.toLowerCase() ===
          p.robloxUsername.toLowerCase();
      }

      return x.name.toLowerCase() === p.name.toLowerCase();
    };

    const careerSeasons = Object.entries(SEASONS)
      .filter(([key, s]) => s.players.some(matchesPlayer));

    const careerTotals = {
      gp: 0,
      g: 0,
      a: 0,
      plusMinus: 0,
      pim: 0,
      sog: 0,
      w: 0,
      l: 0,
      otl: 0,
      sv: 0,
      sa: 0,
      ga: 0,
      minutesPlayed: 0,
      so: 0
    };

    careerSeasons.forEach(([key, s]) => {
      const player = s.players.find(matchesPlayer);
      if (!player) return;

      Object.keys(careerTotals).forEach((stat) => {
        careerTotals[stat] += +player[stat] || 0;
      });
    });

    const careerStats = goalie
      ? [
          ['GP', careerTotals.gp],
          ['W', careerTotals.w],
          ['L', careerTotals.l],
          ['OTL', careerTotals.otl],
          ['SV', careerTotals.sv],
          ['SA', careerTotals.sa],
          ['SV%', careerTotals.sa
            ? (careerTotals.sv / careerTotals.sa).toFixed(3)
            : '-'],
          ['GAA', careerTotals.minutesPlayed
            ? ((careerTotals.ga / careerTotals.minutesPlayed) * 60).toFixed(2)
            : '-'],
          ['SO', careerTotals.so]
        ]
      : [
          ['GP', careerTotals.gp],
          ['G', careerTotals.g],
          ['A', careerTotals.a],
          ['PTS', careerTotals.g + careerTotals.a],
          ['P/GP', careerTotals.gp
            ? ((careerTotals.g + careerTotals.a) / careerTotals.gp).toFixed(2)
            : '-'],
          ['+/-', careerTotals.plusMinus],
          ['PIM', careerTotals.pim],
          ['SOG', careerTotals.sog]
        ];

    // Player transaction history
    const playerTransactions = Object.entries(SEASONS)
      .flatMap(([key, s]) =>
        (s.transactions || [])
          .filter((x) => {
            if (p.robloxUsername && x.playerUsername) {
              return x.playerUsername.toLowerCase() ===
                p.robloxUsername.toLowerCase();
            }

            return (x.playerName || '').toLowerCase() ===
              p.name.toLowerCase();
          })
          .map((x) => ({
            ...x,
            season: x.season || key
          }))
      )
      .sort((a, b) =>
        String(b.date).localeCompare(String(a.date))
      );

    return sec('Player Profile', `
      <div class="player-profile">

        <div class="player-profile-header"
          style="--team-color: ${E(t.color || '#267cff')}">

          <div class="player-profile-identity">
            ${avatar ? `
              <img class="player-profile-avatar"
                src="${E(avatar)}"
                alt="${E(p.name)} Roblox avatar">
            ` : ''}

            <div class="player-profile-info">
              <span class="player-profile-team">${E(t.name)}</span>
              <h2>${E(p.name)}</h2>
              <p class="player-profile-handles">
                <span>Roblox: ${p.robloxUsername
                  ? `<a href="${E(robloxProfileUrl(p.robloxUsername))}" target="_blank" rel="noopener">@${E(p.robloxUsername)}</a>`
                  : 'Unknown'}</span>
                <span>Discord: ${E(p.discordUsername || 'Unknown')}</span>
              </p>

              <div class="player-profile-tags">
                <span>${E(p.pos)}</span>
                <span>#${E(p.number || 'N/A')}</span>
                <span>${E(p.tier || 'Unranked')}</span>
              </div>
            </div>
          </div>

          <div class="player-profile-ovr">
            <span>OVERALL</span>
            <strong>${+p.ovr || 70}</strong>
            <small>OVR</small>
          </div>

        </div>

        <div class="player-profile-details">
          <div>
            <span>TEAM</span>
            <strong>${E(t.abbr)}</strong>
          </div>

          <div>
            <span>JERSEY NUMBER</span>
            <strong>#${E(p.number || 'N/A')}</strong>
          </div>

          <div>
            <span>POSITION</span>
            <strong>${E(p.pos)}</strong>
          </div>

          <div>
            <span>PLAYER TIER</span>
            <strong>${E(p.tier || 'Unranked')}</strong>
          </div>
        </div>

        <div class="player-profile-stat-section">
          <h3>SEASON STATISTICS</h3>

          <div class="player-profile-stats">
            ${stats.map(([label, value]) => `
              <div class="player-stat">
                <span>${E(label)}</span>
                <strong>${E(value)}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        ${altStats ? `
        <div class="player-profile-stat-section">
          <h3>${isGoalie(alt) ? 'GOALIE' : 'SKATER'} STATISTICS</h3>

          <div class="player-profile-stats">
            ${altStats.map(([label, value]) => `
              <div class="player-stat">
                <span>${E(label)}</span>
                <strong>${E(value)}</strong>
              </div>
            `).join('')}
          </div>
        </div>` : ''}

        <div class="player-profile-stat-section">
          <h3>CAREER STATISTICS</h3>

          <p class="career-seasons">
            Seasons Played: ${careerSeasons.length}
          </p>

          <div class="player-profile-stats">
            ${careerStats.map(([label, value]) => `
              <div class="player-stat career-stat">
                <span>${E(label)}</span>
                <strong>${E(value)}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="player-profile-stat-section">
          <h3>TRANSACTION HISTORY</h3>

          ${playerTransactions.length
            ? playerTransactions.map((x) => `
                <div class="feed-item">
                  <b>${E(x.type || 'Transaction')}</b>
                  <small>${E(x.date || 'Date TBD')} | ${E(x.season)}</small>
                  <p>${E(x.details || '')}</p>
                </div>
              `).join('')
            : '<small>No transaction history available.</small>'
          }
        </div>
      </div>
    `);
  },
};

// ============================================
// Page events (stats, transactions, awards, history)
// ============================================

document.addEventListener('click', (e) => {
  const set = (el, attr, fn) => {
    const target = e.target.closest(`[${attr}]`);
    if (!target) return false;
    fn(target.getAttribute(attr));
    render();
    return true;
  };

  set(e.target, 'data-stats-view', (v) => { statsView = v; }) ||
  set(e.target, 'data-stats-type', (v) => { statsPlayerType = v; }) ||
  set(e.target, 'data-ratings-tab', (v) => { ratingsTab = v; }) ||
  set(e.target, 'data-tx-view', (v) => { txView = v; }) ||
  set(e.target, 'data-tx-tab', (v) => { txTab = v; }) ||
  set(e.target, 'data-fa-tab', (v) => { faTab = v; }) ||
  set(e.target, 'data-history-tab', (v) => { historyTab = v; });
});

document.addEventListener('change', (e) => {
  const handlers = {
    'stats-mode': (v) => { statsMode = v; },
    'stats-team': (v) => { statsTeamFilter = v; },
    'tx-team': (v) => { txTeam = v; },
    'tx-season': (v) => { txSeason = v; },
    'awards-season': (v) => { awardsSeason = v; },
    'records-mode': (v) => { recordsMode = v; }
  };

  if (handlers[e.target.id]) {
    handlers[e.target.id](e.target.value);
    render();
  }
});

// Typing in the username search keeps the cursor in the box
document.addEventListener('input', (e) => {
  if (e.target.id !== 'stats-search') return;

  statsSearch = e.target.value;
  const position = e.target.selectionStart;

  render();

  const box = $('#stats-search');
  if (box) {
    box.focus();
    box.setSelectionRange(position, position);
  }
});
