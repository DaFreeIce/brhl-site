// ============================================
// What each tab shows
// ============================================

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

const playerRows = (players) =>
  table(
    ['Player', 'Team', 'Position', 'GP'],
    players.map((p) => [
      `<a href="#player"
        data-player-profile="${E(p.robloxUsername || p.name)}">
        ${E(p.name)}
      </a>`,
      tn(p.team, 'abbr'),
      E(p.pos),
      +p.gp || 0
    ])
  );

// Top 10 skaters in one category
const leaderBox = (title, value, label) => {
  const rows = D.players
    .filter((p) => p.pos !== 'G')
    .sort((a, b) => value(b) - value(a))
    .slice(0, 10)
    .map((p) => [E(p.name), tn(p.team, 'abbr'), value(p)]);

  return sec(title, table(['Player', 'Team', label], rows));
};

// Search results
function found() {
  const q = query.toLowerCase();
  if (!q) return '<small>Type a player or team name.</small>';

  const matches = (x) => x.name.toLowerCase().includes(q);
  const players = playerRows(D.players.filter(matches));
  const teams = list(D.teams.filter(matches), (t) => `<p>${tn(t.id)}</p>`);

  return `<h2>Players</h2>${players}<h2>Teams</h2>${teams}`;
}

// Standings and stats across every season
function allTime() {
  const all = Object.values(SEASONS);
  const teams = {};
  const players = {};

  all.forEach((s) => {
    s.teams.forEach((t) => (teams[t.id] = t));
    s.players.forEach((p) => {
      const total = (players[p.name] ??= { name: p.name, pos: p.pos });
      total.team = p.team;
      ['gp', 'g', 's', 'sv', 'sa'].forEach((key) => {
        total[key] = (total[key] || 0) + (+p[key] || 0);
      });
    });
  });

  // Swap in the combined data, build the tables, then swap back
  const current = D;
  D = {
    teams: Object.values(teams),
    players: Object.values(players),
    games: all.flatMap((s) => s.games),
  };
  const html =
    sec('All-time Standings', standings()) +
    sec('All-time Skaters', skaters(100)) +
    sec('All-time Goalies', goalies());
  D = current;

  return html;
}

// ----- Pages -----

let selectedStandingsType = 'regular';
let statsPlayerType = 'skaters';
let statsTeamFilter = 'all';
let statsSearch = '';
let ratingsPlayerType = 'forwards';
let selectedPlayerUsername = null;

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
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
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
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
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

  // schedule-draft.js replaces this with the grouped version
  schedule: () => sec('Full Schedule', gameList(byDate(), 'No games yet.')),

  news: () => sec('All News', newsList(newestNews())),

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
      ? standings()
      : sec(
          'Playoff Results',
          table(
            ['Round', 'Matchup', 'Result'],
            D.playoffs.map((x) => [
              E(x.round),
              E(x.teams),
              E(x.result),
            ])
          )
        );

    return selector + content;
  },

  stats() {
    const selectedTeam = statsTeamFilter;
    const selectedType = statsPlayerType;

    const teamOptions = [
      `<option value="all">All Teams</option>`,
      ...D.teams.map((t) =>
        `<option value="${E(t.id)}" ${selectedTeam === t.id ? 'selected' : ''}>
          ${E(t.name)}
        </option>`
      )
    ].join('');

    const controls = `
      <div class="stats-controls">
        <div class="stats-tabs">
          <button type="button" data-stats-type="skaters"
            class="${selectedType === 'skaters' ? 'active' : ''}">
            Skaters
          </button>
          <button type="button" data-stats-type="goalies"
            class="${selectedType === 'goalies' ? 'active' : ''}">
            Goalies
          </button>
        </div>

        <select id="stats-team">
          ${teamOptions}
        </select>

        <input id="stats-search" type="search"
          placeholder="Search players..."
          value="${E(statsSearch)}">
      </div>
    `;

    const players = D.players.filter((p) => {
      const isGoalie = p.pos === 'G';
      const correctType = selectedType === 'goalies' ? isGoalie : !isGoalie;
      const correctTeam = selectedTeam === 'all' || p.team === selectedTeam;
      const search = statsSearch.toLowerCase();

      const correctSearch =
        p.name.toLowerCase().includes(search) ||
        (p.robloxUsername || '').toLowerCase().includes(search);

      return correctType && correctTeam && correctSearch;
    });

    const content = selectedType === 'goalies'
      ? statsGoalieTable(players)
      : statsSkaterTable(players);

    return sec('League Statistics', controls + content);
  },

  teams() {
    const boxes = D.teams.map((t) => {
      const roster = D.players
        .filter((p) => p.team === t.id)
        .map((p) => [E(p.name), E(p.pos)]);

      return sec(tn(t.id), table(['Player', 'Position'], roster));
    });

    return `<div class="cols">${boxes.join('') || '<p>No teams yet.</p>'}</div>`;
  },

  leaders() {
    const boxes =
      leaderBox('Points', points, 'PTS') +
      leaderBox('Goals', (p) => +p.g || 0, 'G') +
      leaderBox('Assists', (p) => +p.a || 0, 'A');

    return `<div class="cols">${boxes}</div>` + sec('Goalies', goalies());
  },

  playoffs() {
    const rows = D.playoffs.map((x) => [E(x.round), E(x.teams), E(x.result)]);
    return sec(season + ' Playoffs', table(['Round', 'Matchup', 'Result'], rows));
  },

  players() {
    const sorted = [...D.players].sort((a, b) => a.name.localeCompare(b.name));
    return sec(season + ' Players', playerRows(sorted));
  },

  trades: () =>
    sec(
      'Trades',
      list(D.trades, (x) => `<p><small>${E(x.date)}</small><br>${E(x.details)}</p>`),
    ),

  history() {
    const rows = HISTORY.map((x) => [E(x.season), E(x.champion), E(x.note)]);
    return sec('Champions', table(['Season', 'Champion', 'Note'], rows)) + allTime();
  },

  awards() {
    const rows = D.awards.map((x) => [E(x.award), E(x.winner)]);
    return sec(season + ' Awards', table(['Award', 'Winner'], rows));
  },

  search: () => sec('Search results', `<div id="found">${found()}</div>`),

  ratings() {
    const players = D.players.filter((p) => {
      const isGoalie = p.pos === 'G';

      return ratingsPlayerType === 'goalies'
        ? isGoalie
        : !isGoalie;
    });

    const rows = [...players]
      .sort((a, b) => (+b.ovr || 70) - (+a.ovr || 70))
      .map((p) => [
        E(p.name),
        tn(p.team, 'abbr'),
        E(p.pos),
        +p.ovr || 70,
      ]);

    const average = players.length
      ? (
          players.reduce((sum, p) => sum + (+p.ovr || 70), 0) /
          players.length
        ).toFixed(1)
      : '0.0';

  // Calculate each team's average OVR
  const teamRows = D.teams
    .map((t) => {
      const players = D.players.filter((p) => p.team === t.id);

      const average = players.length
        ? players.reduce((sum, p) => sum + (+p.ovr || 70), 0) / players.length
        : null;

      return {
        name: t.name,
        id: t.id,
        count: players.length,
        average
      };
    })
    .sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
    .map((t) => [
      E(t.name),
      t.count,
      t.average === null ? '-' : t.average.toFixed(1)
    ]);

    return sec('Player Ratings', `
      <div class="ratings-page">

        <div class="ratings-summary">
          <div class="ratings-average">
            <span>LEAGUE AVERAGE</span>
            <strong>${average}</strong>
            <small>OVERALL RATING</small>
          </div>
        </div>

        <div class="ratings-tabs">
          <button
            class="${ratingsPlayerType === 'forwards' ? 'active' : ''}"
            data-ratings-type="forwards">
            Forwards
          </button>

          <button
            class="${ratingsPlayerType === 'goalies' ? 'active' : ''}"
            data-ratings-type="goalies">
            Goalies
          </button>
        </div>

        <div class="ratings-table">
          ${table(['Player', 'Team', 'Position', 'OVR'], rows)}
        </div>

      </div>
    `) + sec(
      'Team Average OVR',
      table(['Team', 'Players', 'Average OVR'], teamRows)
    );
  },

  player() {
    const p = D.players.find(
      (x) => (x.robloxUsername || x.name) === selectedPlayerUsername
    );

    if (!p) {
      return sec('Player Profile', '<p>Select a player to view their profile.</p>');
    }

    const t = team(p.team);
    const isGoalie = p.pos === 'G';

    const avatar = p.robloxUsername
      ? `/api/roblox-avatar?username=${encodeURIComponent(p.robloxUsername)}`
      : '';

    const stats = isGoalie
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
              <p>@${E(p.robloxUsername || 'Unknown')}</p>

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

      </div>
    `);
  },
};