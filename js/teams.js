
// ============================================
// Teams page: Overview, Roster, Stats,
// Schedule, and History
// ============================================
// Pick a team from the dropdown (or the Teams menu) and the whole page
// shows only that team. To see another team, pick it from the dropdown.

const TEAM_KEY = 'brhl-team';

let selectedTeam = null;
try {
  selectedTeam = localStorage.getItem(TEAM_KEY) || null;
} catch (error) {
  selectedTeam = null;
}

let selectedTeamTab = 'overview';
let selectedTeamStatsSeason = 'regular';

const selectTeam = (id) => {
  selectedTeam = id;
  selectedTeamTab = 'overview';

  try {
    localStorage.setItem(TEAM_KEY, id);
  } catch (error) {
    // Private browsing: the choice just will not be remembered
  }
};

const getTeamGames = (teamId) =>
  byDate().filter((g) => g.home === teamId || g.away === teamId);

const getTeamPlayers = (teamId) =>
  D.players.filter((p) => p.team === teamId);

const getPlayerPoints = (p) => (+p.g || 0) + (+p.a || 0);

const getGameOpponent = (g, teamId) =>
  team(g.home === teamId ? g.away : g.home);

const getGameScore = (g, teamId) => {
  const home = g.home === teamId;
  const scored = home ? g.hs : g.as;
  const allowed = home ? g.as : g.hs;

  return `${scored}-${allowed}`;
};

const getGameResult = (g, teamId) => {
  const home = g.home === teamId;
  const scored = +(home ? g.hs : g.as);
  const allowed = +(home ? g.as : g.hs);

  if (scored > allowed) return 'W';

  // A loss in overtime or a shootout is an OTL
  return g.status === 'Final OT' || g.status === 'Final SO' ? 'OTL' : 'L';
};

const resultText = (g, teamId) =>
  `${getGameResult(g, teamId)} ${getGameScore(g, teamId)}` +
  (g.status === 'Final OT' ? ' (OT)' : g.status === 'Final SO' ? ' (SO)' : '');

// ----- Banner and summary -----

const teamBanner = (current) => {
  const r = teamRecord(current);
  const rank = getTeamRank(current.id);
  const record = `${r.w}-${r.l}-${r.otl}`;

  return `
    <div class="team-banner"
         style="--team-color:${E(current.color || '#888')}">

      <div class="team-banner-info">
        <img class="team-banner-logo"
             src="${E(current.logo || '')}"
             alt="${E(current.name)} logo"
             onerror="this.style.display='none'">

        <div>
          <span class="team-banner-abbr">${E(current.abbr)}</span>
          <h1>${E(current.name)}</h1>
          <p>BRHL &middot; ${E(season)}</p>
        </div>
      </div>

      <div class="team-banner-record">
        <div><b>${record}</b><small>RECORD</small></div>
        <div><b>${E(ordinal(rank))}</b><small>STANDING</small></div>
        <div><b>${r.p}</b><small>POINTS</small></div>
      </div>
    </div>

    <div class="team-summary-stats">
      <div><b>${record}</b><small>RECORD</small></div>
      <div><b>${E(ordinal(rank))}</b><small>STANDING</small></div>
      <div><b>${r.p}</b><small>POINTS</small></div>
      <div><b>${r.gf}</b><small>GOALS FOR</small></div>
      <div><b>${r.ga}</b><small>GOALS AGAINST</small></div>
      <div><b>${signed(r.diff)}</b><small>GOAL DIFF</small></div>
    </div>
  `;
};

// ----- Overview -----

const teamGameCard = (g, teamId) => {
  const opponent = getGameOpponent(g, teamId);
  const isHome = g.home === teamId;
  const completed = final(g);
  const result = completed ? getGameResult(g, teamId) : '';

  return `
    <a class="team-game-card" href="${gameHref(g)}" title="Open game details">
      <div class="team-game-opponent">
        ${dot(opponent)}
        <div>
          <b>${isHome ? 'vs' : '@'} ${E(opponent.abbr)}</b>
          <small>${isHome ? 'Home' : 'Away'}</small>
        </div>
      </div>

      <div class="team-game-info">
        <span>${E(fmtDate(g.date, { month: 'short', day: 'numeric' }))}${completed ? '' : ' &middot; ' + E(g.time || 'TBD')}</span>
        ${
          completed
            ? `<b class="game-result ${result.toLowerCase()}">${E(resultText(g, teamId))}</b>`
            : '<span class="game-scheduled">Upcoming</span>'
        }
      </div>
    </a>
  `;
};

const renderTeamOverview = (current) => {
  const games = getTeamGames(current.id);
  const recent = games.filter(final).slice(-5).reverse();
  const upcoming = games.filter((g) => !final(g)).slice(0, 5);

  return `
    <div class="team-overview-grid">
      <section class="team-content-section">
        <h2>Recent Results</h2>
        ${
          recent.length
            ? recent.map((g) => teamGameCard(g, current.id)).join('')
            : '<p>No completed games yet.</p>'
        }
      </section>

      <section class="team-content-section">
        <h2>Upcoming Games</h2>
        ${
          upcoming.length
            ? upcoming.map((g) => teamGameCard(g, current.id)).join('')
            : '<p>No upcoming games scheduled.</p>'
        }
      </section>
    </div>
  `;
};

// ----- Roster -----

const rosterGroups = (current) => {
  const players = getTeamPlayers(current.id);

  return {
    F: players.filter((p) => primaryGroup(p) === 'F'),
    D: players.filter((p) => primaryGroup(p) === 'D'),
    G: players.filter((p) => primaryGroup(p) === 'G'),
    other: players.filter((p) => !primaryGroup(p))
  };
};

const renderTeamRoster = (current) => {
  const groups = rosterGroups(current);

  const renderCards = (list) => list.length
    ? list.map((p) => {
        const initials = String(p.name || '?')
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((word) => word[0])
          .join('')
          .toUpperCase();

        const avatar = p.robloxUsername
          ? `/api/roblox-avatar?username=${encodeURIComponent(p.robloxUsername)}`
          : '';

        const stats = isGoalie(p)
          ? `
            <div><b>${+p.gp || 0}</b><small>GP</small></div>
            <div><b>${+p.sv || 0}</b><small>SV</small></div>
            <div><b>${+p.sa || 0}</b><small>SA</small></div>
          `
          : `
            <div><b>${+p.gp || 0}</b><small>GP</small></div>
            <div><b>${+p.g || 0}</b><small>G</small></div>
            <div><b>${+p.a || 0}</b><small>A</small></div>
            <div><b>${getPlayerPoints(p)}</b><small>PTS</small></div>
          `;

        return `
          <div class="player-card">
            <div class="player-card-top">
              <div class="player-avatar"
                   style="--team-color:${E(current.color || '#888')}">
                <span>${E(initials)}</span>
                ${
                  avatar
                    ? `<img src="${E(avatar)}"
                            alt="${E(p.name)} Roblox avatar"
                            loading="lazy"
                            onerror="this.remove()">`
                    : ''
                }
              </div>

              <div class="player-card-name">
                <h3>${playerLink(p)}</h3>
                <span>${E(p.pos || 'Position TBD')}</span>
              </div>

              <div class="player-number">${E(p.number || '--')}</div>
            </div>

            <div class="player-card-details">
              <span>${E(p.role || 'Player')}</span>
              <span>${E(p.tier || 'Unranked')}</span>
              <span class="status-active">Active</span>
            </div>

            <div class="player-card-stats">${stats}</div>
          </div>
        `;
      }).join('')
    : '<p>No players in this section.</p>';

  const section = (title, list) => `
    <section class="team-roster-section">
      <div class="team-roster-heading">
        <h2>${title}</h2>
        <p>${list.length} ${list.length === 1 ? 'player' : 'players'}</p>
      </div>
      <div class="player-card-grid">${renderCards(list)}</div>
    </section>
  `;

  return `
    ${section('Forwards', groups.F)}
    ${section('Defensemen', groups.D)}
    ${section('Goalies', groups.G)}
    ${groups.other.length ? section('Unassigned Position', groups.other) : ''}
  `;
};

// ----- Stats -----

const renderTeamStats = (current) => {
  const isPlayoffs = selectedTeamStatsSeason === 'playoffs';
  const mode = isPlayoffs ? 'playoffs' : 'regular';
  const groups = rosterGroups(current);

  // In the playoffs only players who have played are listed
  const played = (list) =>
    isPlayoffs ? list.filter((p) => (+statsFor(p, mode).gp || 0) > 0) : list;

  const skaterTable = (list) => {
    const rows = [...played(list)]
      .map((p) => ({ p, s: statsFor(p, mode) }))
      .sort((a, b) => getPlayerPoints(b.s) - getPlayerPoints(a.s))
      .map(({ p, s }) => {
        const shots = +s.sog || 0;
        const goals = +s.g || 0;

        return [
          playerLink(p),
          +s.gp || 0,
          goals,
          +s.a || 0,
          getPlayerPoints(s),
          +s.plusMinus || 0,
          +s.pim || 0,
          +s.ppg || 0,
          shots,
          shots ? ((goals / shots) * 100).toFixed(1) + '%' : '-',
          s.hits ?? '-',
          toiPerGame(s)
        ];
      });

    return rows.length
      ? `<div class="table-scroll">${table(
          ['Player', 'GP', 'G', 'A', 'PTS', '+/-', 'PIM', 'PPG', 'S', 'S%', 'HITS', 'TOI'],
          rows
        )}</div>`
      : '<p>No statistics to show yet.</p>';
  };

  const goalieTable = (list) => {
    const rows = [...played(list)].map((p) => {
      const s = statsFor(p, mode);
      const saves = +s.sv || 0;
      const shots = +s.sa || 0;
      const minutes = +s.minutesPlayed || 0;
      const against = +s.ga || 0;

      return [
        playerLink(p),
        +s.gp || 0,
        +s.w || 0,
        +s.l || 0,
        +s.otl || 0,
        saves,
        shots,
        minutes ? ((against * 60) / minutes).toFixed(2) : '-',
        shots ? (saves / shots).toFixed(3) : '-',
        +s.so || 0,
        against
      ];
    });

    return rows.length
      ? `<div class="table-scroll">${table(
          ['Player', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'GAA', 'SV%', 'SO', 'GA'],
          rows
        )}</div>`
      : '<p>No statistics to show yet.</p>';
  };

  return `
    <section class="team-content-section">
      <div class="team-stats-header">
        <h2>Team Statistics</h2>

        <label>
          Season
          <select id="team-stats-season">
            <option value="regular" ${!isPlayoffs ? 'selected' : ''}>Regular Season</option>
            <option value="playoffs" ${isPlayoffs ? 'selected' : ''}>Playoffs</option>
          </select>
        </label>
      </div>

      <h3 class="team-stats-category">Forwards</h3>
      ${skaterTable(groups.F)}

      <h3 class="team-stats-category">Defensemen</h3>
      ${skaterTable(groups.D)}

      <h3 class="team-stats-category">Goalies</h3>
      ${goalieTable(groups.G)}
    </section>
  `;
};

// ----- Schedule -----

const renderTeamSchedule = (current) => {
  const games = getTeamGames(current.id);

  const rows = games.map((g) => {
    const away = g.away === current.id;
    const opponent = getGameOpponent(g, current.id);
    const done = final(g);
    const result = done ? getGameResult(g, current.id) : '';

    return `
      <tr class="clickable-row" data-open-game="${E(g.id)}">
        <td>${g.date ? E(fmtDate(g.date, { weekday: 'short', month: 'short', day: 'numeric' })) : 'Date TBD'}</td>
        <td>
          <a href="${gameHref(g)}">
            <span class="at-marker">${away ? '@' : 'vs'}</span>
            ${dot(opponent)}${E(opponent.name)}
          </a>
        </td>
        <td>${E(g.time || 'TBD')}</td>
        <td>
          ${done
            ? `<b class="game-result ${result.toLowerCase()}">${E(resultText(g, current.id))}</b>`
            : '<span class="game-upcoming">Upcoming</span>'}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <section class="team-content-section">
      <h2>${E(current.name)} Schedule</h2>

      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Opponent</th>
              <th>Time</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="4">No games scheduled.</td></tr>'}
          </tbody>
        </table>
      </div>
      <small class="schedule-legend">@ = away game &nbsp;&middot;&nbsp; vs = home game</small>
    </section>
  `;
};

// ----- History: rivalries, transactions, timeline -----

const teamTransactions = (current) =>
  (D.transactions || [])
    .filter((t) =>
      t.team === current.id ||
      t.fromTeam === current.id ||
      t.toTeam === current.id
    )
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

const renderTeamRivalries = (current) => {
  const designated = current.rivalries || [];

  const rows = D.teams
    .filter((t) => t.id !== current.id)
    .map((opp) => {
      const games = D.games.filter((g) =>
        final(g) &&
        ((g.home === current.id && g.away === opp.id) ||
         (g.away === current.id && g.home === opp.id))
      );

      let w = 0, l = 0, otl = 0, gf = 0, ga = 0;

      games.forEach((g) => {
        const result = getGameResult(g, current.id);
        const home = g.home === current.id;

        gf += +(home ? g.hs : g.as) || 0;
        ga += +(home ? g.as : g.hs) || 0;

        if (result === 'W') w++;
        else if (result === 'OTL') otl++;
        else l++;
      });

      return { opp, games: games.length, w, l, otl, gf, ga, rival: designated.includes(opp.id) };
    })
    .sort((a, b) => Number(b.rival) - Number(a.rival) || b.games - a.games || a.opp.name.localeCompare(b.opp.name));

  return rows.map((r) => `
    <div class="rivalry-row ${r.rival ? 'designated' : ''}">
      <div class="rivalry-team">
        ${dot(r.opp)}
        <div>
          <b>${E(r.opp.name)}</b>
          <small>${r.rival ? 'Rival' : r.games ? 'Opponent' : 'Not yet played'}</small>
        </div>
      </div>
      <div class="rivalry-record">
        <b>${r.w}-${r.l}-${r.otl}</b>
        <small>${r.games ? `${r.gf} GF &middot; ${r.ga} GA` : 'No games yet'}</small>
      </div>
    </div>
  `).join('') || '<p>No other teams yet.</p>';
};

const renderTeamTimeline = (current) => {
  const events = [
    ...teamTransactions(current).map((t) => ({
      date: t.date,
      kind: 'transaction',
      title: t.type || 'Transaction',
      text: t.details || ''
    })),
    ...getTeamGames(current.id).filter(final).map((g) => {
      const opponent = getGameOpponent(g, current.id);
      const home = g.home === current.id;

      return {
        date: g.date,
        kind: 'game',
        title: `${getGameResult(g, current.id) === 'W' ? 'Win' : 'Loss'} ${home ? 'vs' : '@'} ${opponent.name}`,
        text: resultText(g, current.id),
        href: gameHref(g)
      };
    })
  ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  if (!events.length) {
    return '<p>Team history will appear here as seasons and events are recorded.</p>';
  }

  return `
    <ol class="timeline">
      ${events.map((x) => `
        <li class="timeline-item ${x.kind}">
          <span class="timeline-date">${E(x.date ? fmtDate(x.date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date TBD')}</span>
          <div>
            <b>${x.href ? `<a href="${x.href}">${E(x.title)}</a>` : E(x.title)}</b>
            <p>${E(x.text)}</p>
          </div>
        </li>
      `).join('')}
    </ol>
  `;
};

const renderTeamHistory = (current) => {
  const transactions = teamTransactions(current);

  return `
    <div class="team-overview-grid">
      <section class="team-content-section">
        <h2>Rivalries</h2>
        ${renderTeamRivalries(current)}
      </section>

      <section class="team-content-section">
        <h2>Transactions</h2>
        ${
          transactions.length
            ? transactions.map((t) => `
                <div class="feed-item">
                  <b>${E(t.type || 'Transaction')}</b>
                  <small>${E(t.date ? fmtDate(t.date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date TBD')}</small>
                  <p>${E(t.details || '')}</p>
                </div>`).join('')
            : '<p>No team transactions recorded yet.</p>'
        }
      </section>
    </div>

    <section class="team-content-section">
      <h2>Timeline</h2>
      ${renderTeamTimeline(current)}
    </section>
  `;
};

// ----- The page -----

pages.teams = () => {
  if (!D.teams.length) return '<p>No teams available.</p>';

  if (!selectedTeam || !D.teams.some((t) => t.id === selectedTeam)) {
    selectedTeam = D.teams[0].id;
  }

  const current = team(selectedTeam);

  const tabs = [
    ['overview', 'Overview'],
    ['roster', 'Roster'],
    ['stats', 'Stats'],
    ['schedule', 'Schedule'],
    ['history', 'History']
  ];

  const content = {
    overview: () => renderTeamOverview(current),
    roster: () => renderTeamRoster(current),
    stats: () => renderTeamStats(current),
    schedule: () => renderTeamSchedule(current),
    history: () => renderTeamHistory(current)
  };

  return `
    <div class="team-page">
      <div class="team-selector-row">
        <label for="team-selector">SELECT TEAM</label>
        <select id="team-selector">
          ${
            D.teams.map((t) => `
              <option value="${E(t.id)}"
                ${t.id === current.id ? 'selected' : ''}>
                ${E(t.name)}
              </option>
            `).join('')
          }
        </select>
      </div>

      ${teamBanner(current)}

      <div class="team-tabs">
        ${
          tabs.map(([id, label]) => `
            <button class="team-tab ${selectedTeamTab === id ? 'on' : ''}"
                    data-team-tab="${id}">
              ${label}
            </button>
          `).join('')
        }
      </div>

      <div class="team-tab-content">
        ${content[selectedTeamTab] ? content[selectedTeamTab]() : content.overview()}
      </div>
    </div>
  `;
};

document.addEventListener('change', (e) => {
  if (e.target.id === 'team-selector') {
    selectTeam(e.target.value);
    render();
  }

  if (e.target.id === 'team-stats-season') {
    selectedTeamStatsSeason = e.target.value;
    render();
  }
});

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-team-tab]');

  if (tab) {
    selectedTeamTab = tab.dataset.teamTab;
    render();
    return;
  }

  // Whole schedule row opens the game
  const row = e.target.closest('[data-open-game]');

  if (row && !e.target.closest('a')) {
    const g = D.games.find((x) => x.id === row.dataset.openGame);
    if (g) location.hash = gameHref(g).slice(1);
  }
});
