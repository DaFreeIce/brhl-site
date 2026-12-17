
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
let selectedStatsSeason = 'regular';
let statsPlayerType = 'skaters';
let statsTeamFilter = 'all';
let statsSearch = '';
let ratingsPlayerType = 'forwards';
let selectedPlayerUsername = null;

// Player comparison settings
let compareSeason = season;
let comparePlayer1 = '';
let comparePlayer2 = '';
let compareStats = 'all';
let compareGames = 'regular';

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
      : sec('Playoff Standings', playoffStandings()) +
        sec('Playoff Bracket', renderPlayoffBracket()) +
        sec(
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

    const selectedSeason = selectedStatsSeason;
    const playoffMode = selectedSeason === 'playoffs';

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
        <div class="stats-season-tabs">
          <button type="button" data-stats-season="regular"
            class="${!playoffMode ? 'active' : ''}">
            Regular Season
          </button>
          <button type="button" data-stats-season="playoffs"
            class="${playoffMode ? 'active' : ''}">
            Playoffs
          </button>
        </div>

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

    const players = D.players
      .filter((p) => {
        const isGoalie = p.pos === 'G';
        const correctType = selectedType === 'goalies' ? isGoalie : !isGoalie;
        const correctTeam = selectedTeam === 'all' || p.team === selectedTeam;
        const search = statsSearch.toLowerCase();

        const correctSearch =
          p.name.toLowerCase().includes(search) ||
          (p.robloxUsername || '').toLowerCase().includes(search);

        const seasonStats = playoffMode ? p.playoffStats : p;

        return correctType && correctTeam && correctSearch &&
          (!playoffMode || !!seasonStats);
      })
      .map((p) => playoffMode
        ? { ...p, ...p.playoffStats }
        : p
      );

    const content = selectedType === 'goalies'
      ? statsGoalieTable(players)
      : statsSkaterTable(players);

    const seasonHeading = playoffMode
      ? 'PLAYOFF STATISTICS'
      : 'REGULAR SEASON STATISTICS';

    return sec(
      'League Statistics',
      controls +
      `<h3 class="stats-season-heading">${seasonHeading}</h3>` +
      content
    );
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
    const rows = (D.playoffs || []).map((x) => [
      E(x.round),
      E(x.teams),
      E(x.result),
    ]);

    return `
      ${sec(season + ' Playoffs', '<p>BRHL Cup Finals</p>')}
      ${sec('Playoff Standings', playoffStandings())}
      ${sec('Playoff Bracket', renderPlayoffBracket())}
      ${sec(
        'Playoff Results',
        table(['Round', 'Matchup', 'Result'], rows)
      )}
    `;
  },

  players() {
    const sorted = [...D.players].sort((a, b) => a.name.localeCompare(b.name));
    return sec(season + ' Players', playerRows(sorted));
  },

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

    const bothGoalies = p1?.pos === 'G' && p2?.pos === 'G';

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
              ${p1?.pos === 'G' && p2?.pos === 'G' ? `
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

  // Connects the navigation page name to compare()
  'compare-players'() {
    return pages.compare();
  },

  'free-agency'() {
    const eligible = D.players.filter(
      (p) => p.status === 'FA/Draft Eligible'
    );

    const draftees = D.players.filter(
      (p) => p.status === 'Draftee' || p.tier === 'Draftee'
    );

    const rows = (players) => players
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => [
        `<a href="#player"
          data-player-profile="${E(p.robloxUsername || p.name)}">
          ${E(p.name)}
        </a>`,
        E(p.positions?.join(', ') || p.pos),
        p.team ? tn(p.team, 'abbr') : 'Unassigned'
      ]);

    return (
      sec('Free Agency', '<p>Available players and draft-eligible applicants.</p>') +
      sec('Free Agents', table(
        ['Player', 'Position', 'Team'],
        rows(eligible)
      )) +
      sec('Draftees', table(
        ['Player', 'Position', 'Team'],
        rows(draftees)
      ))
    );
  },

  draft: () => {
    const order = [
      'ats',
      'chi',
      'phi',
      'nyr',
      'fla',
      'min',
    ];

    const teamName = (id) =>
      D.teams.find((t) => t.id === id)?.name || id;

    const renderRound = (number, picks) => `
      <section class="draft-round">
        <h3>Round ${number}</h3>

        <div class="draft-lottery-list">
          ${picks.map((team, i) => `
            <div class="draft-pick">
              <span class="draft-pick-number">${(number - 1) * 6 + i + 1}</span>
              <span>${E(teamName(team))}</span>
            </div>
          `).join('')}
        </div>
      </section>
    `;

    return `
      <div class="box draft-page">
        <h2>Season 1 Draft</h2>
        <p>Snake Draft Format</p>

        ${renderRound(1, order)}
        ${renderRound(2, [...order].reverse())}
        ${renderRound(3, order)}
        ${renderRound(4, [...order].reverse())}
        ${renderRound(5, order)}
      </div>
    `;
  },

  trades: () =>
    sec(
      'Trades',
      list(D.trades, (x) =>
        `<p><small>${E(x.date)}</small><br>${E(x.details)}</p>`
      ),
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

    const careerStats = isGoalie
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