
// ============================================
// Teams Page: Overview, Roster, Stats,
// Schedule, and History
// ============================================

let selectedTeam = null;
window.selectedTeam = null;
let selectedTeamTab = 'overview';
let selectedTeamStatsSeason = 'regular';
let selectedTeamStatsPosition = 'forwards';

const getTeamGames = (teamId) =>
  D.games.filter((g) => g.home === teamId || g.away === teamId);

const getTeamPlayers = (teamId) =>
  D.players.filter((p) => p.team === teamId);

const isGoalie = (p) =>
  String(p.pos || '').split(/[\/,\s]+/).some(
    (position) => ['g', 'goalie'].includes(position.toLowerCase())
  );

const getPlayerPoints = (p) => (+p.g || 0) + (+p.a || 0);

const getTeamRecord = (teamId) => {
  const games = getTeamGames(teamId).filter(final);

  let w = 0, l = 0, otl = 0, gf = 0, ga = 0, pts = 0;

  games.forEach((g) => {
    const home = g.home === teamId;
    const scored = +(home ? g.hs : g.as) || 0;
    const allowed = +(home ? g.as : g.hs) || 0;

    gf += scored;
    ga += allowed;

    if (scored > allowed) {
      w++;
      pts += 2;
    } else if (g.status === 'Final OT') {
      otl++;
      pts++;
    } else {
      l++;
    }
  });

  return {
    gp: games.length,
    w, l, otl, pts, gf, ga,
    diff: gf - ga
  };
};

const getTeamRank = (teamId) => {
  const standings = D.teams.map((t) => ({
    id: t.id,
    ...getTeamRecord(t.id)
  })).sort((a, b) =>
    b.pts - a.pts ||
    b.w - a.w ||
    b.diff - a.diff
  );

  return standings.findIndex((t) => t.id === teamId) + 1;
};

const getGameOpponent = (g, teamId) =>
  team(g.home === teamId ? g.away : g.home);

const getGameScore = (g, teamId) => {
  const home = g.home === teamId;
  const scored = home ? g.hs : g.as;
  const allowed = home ? g.as : g.hs;

  return `${scored} - ${allowed}`;
};

const getGameResult = (g, teamId) => {
  const home = g.home === teamId;
  const scored = +(home ? g.hs : g.as);
  const allowed = +(home ? g.as : g.hs);

  if (scored > allowed) return 'W';
  if (scored < allowed) return 'L';
  return 'T';
};

const teamGameCard = (g, teamId) => {
  const opponent = getGameOpponent(g, teamId);
  const isHome = g.home === teamId;
  const completed = final(g);
  const result = completed ? getGameResult(g, teamId) : '';

  return `
    <div class="team-game-card">
      <div class="team-game-opponent">
        ${dot(opponent)}
        <div>
          <b>${E(opponent.abbr)}</b>
          <small>${isHome ? 'Home' : 'Away'}</small>
        </div>
      </div>

      <div class="team-game-info">
        <span>${E(g.date)}</span>
        ${
          completed
            ? `<b class="game-result ${result.toLowerCase()}">
                 ${result} ${E(getGameScore(g, teamId))}
                 ${g.status === 'Final OT' ? ' (OT)' : ''}
               </b>`
            : '<span class="game-scheduled">Upcoming</span>'
        }
      </div>
    </div>
  `;
};

const teamBanner = (current) => {
  const record = getTeamRecord(current.id);
  const rank = getTeamRank(current.id);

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
          <p>BRHL · ${E(season)}</p>
        </div>
      </div>

      <div class="team-banner-record">
        <div>
          <b>${record.w}-${record.l}-${record.otl}</b>
          <small>RECORD</small>
        </div>
        <div>
          <b>#${rank}</b>
          <small>RANK</small>
        </div>
        <div>
          <b>${record.pts}</b>
          <small>POINTS</small>
        </div>
      </div>
    </div>

    <div class="team-summary-stats">
      <div><b>${record.gp}</b><small>GP</small></div>
      <div><b>${record.w}</b><small>W</small></div>
      <div><b>${record.l}</b><small>L</small></div>
      <div><b>${record.otl}</b><small>OTL</small></div>
      <div><b>${record.gf}</b><small>GF</small></div>
      <div><b>${record.ga}</b><small>GA</small></div>
      <div><b>${record.diff > 0 ? '+' : ''}${record.diff}</b><small>DIFF</small></div>
    </div>
  `;
};

const renderTeamOverview = (current) => {
  const games = getTeamGames(current.id);
  const recent = games.filter(final).slice(-3).reverse();
  const upcoming = games.filter((g) => !final(g)).slice(0, 3);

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

const renderTeamRoster = (current) => {
  const players = getTeamPlayers(current.id);

  const forwards = players.filter((p) =>
    !isGoalie(p) &&
    String(p.pos || '').toLowerCase().split(/[\/,\s]+/).some(
      (position) => ['f', 'forward', 'center', 'winger', 'w'].includes(position)
    )
  );

  const defensemen = players.filter((p) =>
    !isGoalie(p) &&
    String(p.pos || '').toLowerCase().split(/[\/,\s]+/).some(
      (position) => ['d', 'defenseman', 'defense'].includes(position)
    )
  );

  const goalies = players.filter(isGoalie);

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
                <h3>${E(p.name)}</h3>
                <span>${E(p.pos || 'Position TBD')}</span>
              </div>

              <div class="player-number">${E(p.number || '--')}</div>
            </div>

            <div class="player-card-details">
              <span>${E(p.role || 'Player')}</span>
              <span>${E(p.tier || 'Unranked')}</span>
              <span>Active</span>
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
        <p>${list.length} players</p>
      </div>
      <div class="player-card-grid">${renderCards(list)}</div>
    </section>
  `;

  return `
    ${section('Forwards', forwards)}
    ${section('Defensemen', defensemen)}
    ${section('Goalies', goalies)}
  `;
};



const renderTeamStats = (current) => {
  const players = getTeamPlayers(current.id);
  const isPlayoffs = selectedTeamStatsSeason === 'playoffs';

  const getStats = (p) =>
    isPlayoffs ? (p.playoffStats || {}) : p;

  const positions = (p) =>
    String(p.pos || '').toLowerCase().split(/[\/,\s]+/);

  const forwards = players.filter((p) =>
    !isGoalie(p) &&
    positions(p).some((pos) =>
      ['f', 'forward', 'center', 'winger', 'w', 'c'].includes(pos)
    )
  );

  const defensemen = players.filter((p) =>
    !isGoalie(p) &&
    positions(p).some((pos) =>
      ['d', 'defenseman', 'defense'].includes(pos)
    )
  );

  const goalies = players.filter(isGoalie);

  const selectedPlayers = {
    forwards,
    defensemen,
    goalies
  }[selectedTeamStatsPosition] || [];

  const isGoalieStats = selectedTeamStatsPosition === 'goalies';

  const hasStats = selectedPlayers.some((p) => {
    const stats = getStats(p);
    return (+stats.gp || 0) > 0;
  });

  const headers = isGoalieStats
    ? ['Player', 'GP', 'W', 'L', 'OTL', 'SV', 'SA', 'SV%', 'GA', 'SO']
    : ['Player', 'GP', 'G', 'A', 'PTS', 'PPG', '+/-', 'PIM', 'SOG'];

  const rows = selectedPlayers
    .filter((p) => !isPlayoffs || (+getStats(p).gp || 0) > 0)
    .map((p) => {
      const s = getStats(p);

      if (isGoalieStats) {
        const sv = +s.sv || 0;
        const sa = +s.sa || 0;
        const savePercentage = sa > 0
          ? (sv / sa).toFixed(3)
          : '-';

        return `
          <tr>
            <td>${E(p.name)}</td>
            <td>${+s.gp || 0}</td>
            <td>${+s.w || 0}</td>
            <td>${+s.l || 0}</td>
            <td>${+s.otl || 0}</td>
            <td>${sv}</td>
            <td>${sa}</td>
            <td>${savePercentage}</td>
            <td>${+s.ga || 0}</td>
            <td>${+s.so || 0}</td>
          </tr>
        `;
      }

      return `
        <tr>
          <td>${E(p.name)}</td>
          <td>${+s.gp || 0}</td>
          <td>${+s.g || 0}</td>
          <td>${+s.a || 0}</td>
          <td>${getPlayerPoints(s)}</td>
          <td>${+s.ppg || 0}</td>
          <td>${+s.plusMinus || 0}</td>
          <td>${+s.pim || 0}</td>
          <td>${+s.sog || 0}</td>
        </tr>
      `;
    }).join('');

  return `
    <section class="team-content-section">
      <h2>Team Statistics</h2>

      <div class="team-stats-controls">
        <label>
          Season
          <select id="team-stats-season">
            <option value="regular" ${!isPlayoffs ? 'selected' : ''}>
              Regular Season
            </option>
            <option value="playoffs" ${isPlayoffs ? 'selected' : ''}>
              Playoffs
            </option>
          </select>
        </label>

        <label>
          Position
          <select id="team-stats-position">
            <option value="forwards" ${selectedTeamStatsPosition === 'forwards' ? 'selected' : ''}>
              Forwards
            </option>
            <option value="defensemen" ${selectedTeamStatsPosition === 'defensemen' ? 'selected' : ''}>
              Defensemen
            </option>
            <option value="goalies" ${selectedTeamStatsPosition === 'goalies' ? 'selected' : ''}>
              Goalies
            </option>
          </select>
        </label>
      </div>

      <div class="table-scroll">
        ${
          !hasStats && isPlayoffs
            ? '<p>No playoff statistics available yet.</p>'
            : `
              <table>
                <thead>
                  <tr>
                    ${headers.map((h) => `<th>${h}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${
                    rows ||
                    `<tr><td colspan="${headers.length}">No player statistics available.</td></tr>`
                  }
                </tbody>
              </table>
            `
        }
      </div>
    </section>
  `;
};



const renderTeamSchedule = (current) => {
  const games = [...getTeamGames(current.id)].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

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
            ${
              games.map((g) => {
                const home = g.home === current.id;
                const opponent = getGameOpponent(g, current.id);

                const result = final(g)
                  ? `${getGameResult(g, current.id)} ${getGameScore(g, current.id)}${g.status === 'Final OT' ? ' (OT)' : ''}`
                  : 'Upcoming';

                return `
                  <tr>
                    <td>${E(g.date)}</td>
                    <td>
                      ${home ? '' : '@ '}
                      ${dot(opponent)}
                      ${E(opponent.abbr)}
                    </td>
                    <td>${E(g.time || 'TBD')}</td>
                    <td>
                      <span class="${final(g) ? 'game-final' : 'game-upcoming'}">
                        ${E(result)}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('') ||
              '<tr><td colspan="4">No games scheduled.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </section>
  `;
};

const renderTeamHistory = (current) => {
  const transactions = (D.transactions || []).filter((t) =>
    t.team === current.id ||
    t.from === current.id ||
    t.to === current.id
  );

  const rivalries = (current.rivalries || []);

  return `
    <div class="team-overview-grid">
      <section class="team-content-section">
        <h2>Rivalries</h2>
        ${
          rivalries.length
            ? rivalries.map((id) => `<p>${E(team(id).name)}</p>`).join('')
            : '<p>No rivalries recorded yet.</p>'
        }
      </section>

      <section class="team-content-section">
        <h2>Transactions</h2>
        ${
          transactions.length
            ? transactions.map((t) => `<p>${E(t.date || '')} · ${E(t.details || t.type || 'Transaction')}</p>`).join('')
            : '<p>No team transactions recorded yet.</p>'
        }
      </section>
    </div>

    <section class="team-content-section">
      <h2>Team Timeline</h2>
      <p>Team history will appear here as seasons and events are recorded.</p>
    </section>
  `;
};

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
    selectedTeam = e.target.value;
    selectedTeamTab = 'overview';
    render();
  }

  if (e.target.id === 'team-stats-season') {
    selectedTeamStatsSeason = e.target.value;
    render();
  }

  if (e.target.id === 'team-stats-position') {
    selectedTeamStatsPosition = e.target.value;
    render();
  }
});

document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-team-tab]');
  if (!tab) return;

  selectedTeamTab = tab.dataset.teamTab;
  render();
});
