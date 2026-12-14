
// ============================================
// Teams page: Team banners and player profiles
// ============================================

let selectedTeam = null;

pages.teams = () => {
  const current = D.teams.find((t) => t.id === selectedTeam) || D.teams[0];
  if (!current) return '<p>No teams yet.</p>';

  // Team selection tabs
  const tabs = D.teams
    .map((t) => {
      const active = t.id === current.id ? 'on' : '';

      return `
        <button class="team-tab ${active}" data-team="${E(t.id)}">
          ${tn(t.id)}
        </button>
      `;
    })
    .join('');

  // Selected team's players
  const players = D.players.filter((p) => p.team === current.id);

  // Team banner
  const banner = `
    <div class="team-banner" style="--team-color:${E(current.color || '#888888')}">
      <div class="team-banner-info">
        <img
          class="team-banner-logo"
          src="${E(current.logo || '')}"
          alt="${E(current.name)} logo"
          onerror="this.style.display='none'"
        >

        <div>
          <span class="team-banner-abbr">${E(current.abbr || '')}</span>
          <h1>${E(current.name)}</h1>
          <p>BRHL · Season 1</p>
        </div>
      </div>
    </div>
  `;

  // Player profile cards
  const playerCards = players.map((p) => {
  const isGoalie = String(p.pos || '')
    .split(/[\/,\s]+/)
    .some((position) => position.toLowerCase() === 'g' ||
                     position.toLowerCase() === 'goalie');

    const initials = String(p.name || '?')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();

    const stats = isGoalie
      ? `
        <div><b>${+p.gp || 0}</b><small>GP</small></div>
        <div><b>${+p.sv || 0}</b><small>SV</small></div>
        <div><b>${+p.sa || 0}</b><small>SA</small></div>
      `
      : `
        <div><b>${+p.gp || 0}</b><small>GP</small></div>
        <div><b>${+p.g || 0}</b><small>G</small></div>
        <div><b>${+p.a || 0}</b><small>A</small></div>
        <div><b>${(+p.g || 0) + (+p.a || 0)}</b><small>PTS</small></div>
      `;

    const avatar = p.robloxUsername
      ? `/api/roblox-avatar?username=${encodeURIComponent(p.robloxUsername)}`
      : '';

    return `
      <div class="player-card">
        <div class="player-card-top">
          <div class="player-avatar">
            <span>${E(initials)}</span>
            ${avatar ? `
              <img
                src="${E(avatar)}"
                alt="${E(p.name)} Roblox avatar"
                loading="lazy"
                onerror="this.remove()"
              >
            ` : ''}
          </div>

          <div class="player-card-name">
            <h3>${E(p.name)}</h3>
            <span>${E(p.pos || 'Position TBD')}</span>
          </div>

          <div class="player-number">
            ${E(p.number || '--')}
          </div>
        </div>

        <div class="player-card-details">
          <span>${E(p.role || 'Player')}</span>
          <span>${E(p.tier || 'Unranked')}</span>
        </div>

        <div class="player-card-stats">
          ${stats}
        </div>
      </div>
    `;
  }).join('');

  const roster = `
    <section class="team-roster-section">
      <div class="team-roster-heading">
        <div>
          <h2>Team Roster</h2>
          <p>${players.length} players</p>
        </div>
      </div>

      <div class="player-card-grid">
        ${playerCards || '<p>No players assigned to this team yet.</p>'}
      </div>
    </section>
  `;

  return `
    <div class="team-page">
      ${banner}
      <div class="team-tabs">${tabs}</div>
      ${roster}
    </div>
  `;
};

// Clicking a team tab
document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-team]');
  if (!tab) return;

  selectedTeam = tab.dataset.team;
  render();
});

render();
