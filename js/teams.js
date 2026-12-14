// ============================================
// Teams page: one tab per team
// ============================================

let selectedTeam = null;

pages.teams = () => {
  const current = D.teams.find((t) => t.id === selectedTeam) || D.teams[0];
  if (!current) return '<p>No teams yet.</p>';

  const tabs = D.teams
    .map((t) => {
      const active = t.id === current.id ? 'on' : '';
      return `<button class="team-tab ${active}" data-team="${E(t.id)}">${tn(t.id)}</button>`;
    })
    .join('');

  const rows = D.players
    .filter((p) => p.team === current.id)
    .map((p) => [
      E(p.name),
      E(p.number),
      E(p.pos),
      E(p.role),
      E(p.tier),
      +p.tierPoints || 0,
      +p.gp || 0,
      +p.g || 0,
      +p.a || 0,
      (+p.g || 0) + (+p.a || 0),
    ]);

  const headings = ['Player', '#', 'Position', 'Role', 'Tier', 'Tier Pts', 'GP', 'G', 'A', 'PTS'];

  return `<div class="team-tabs">${tabs}</div>` + sec(tn(current.id) + ' Roster', table(headings, rows));
};

// Clicking a team tab
document.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-team]');
  if (!tab) return;

  selectedTeam = tab.dataset.team;
  render();
});

render();