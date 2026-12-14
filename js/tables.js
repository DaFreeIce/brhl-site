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

// Win = 2 points, overtime loss = 1 point
function teamRecord(t) {
  const record = { t, w: 0, l: 0, o: 0, f: 0, a: 0 };

  D.games
    .filter((g) => final(g) && (g.home === t.id || g.away === t.id))
    .forEach((g) => {
      const isHome = g.home === t.id;
      const goalsFor = +(isHome ? g.hs : g.as);
      const goalsAgainst = +(isHome ? g.as : g.hs);

      record.f += goalsFor;
      record.a += goalsAgainst;

      if (goalsFor > goalsAgainst) record.w++;
      else if (g.status === 'Final OT') record.o++;
      else record.l++;
    });

  record.p = record.w * 2 + record.o;
  return record;
}

// Sorted by points, then wins, then goal difference
function standings() {
  const rows = D.teams
    .map(teamRecord)
    .sort((x, y) => y.p - x.p || y.w - x.w || y.f - y.a - (x.f - x.a))
    .map((s) => [tn(s.t.id), s.w + s.l + s.o, s.w, s.l, s.o, `<b>${s.p}</b>`, s.f, s.a]);

  return table(['Team', 'GP', 'W', 'L', 'OTL', 'PTS', 'GF', 'GA'], rows);
}

// ----- Player stats -----

const points = (p) => (+p.g || 0) + (+p.a || 0);

// Top skaters by points
const skaters = (count) => {
  const rows = D.players
    .filter((p) => p.pos !== 'G')
    .sort((a, b) => points(b) - points(a))
    .slice(0, count)
    .map((p) => [E(p.name), tn(p.team, 'abbr'), +p.gp || 0, +p.g || 0, +p.a || 0, points(p)]);

  return table(['Skater', 'Team', 'GP', 'G', 'A', 'PTS'], rows);
};

// Save percentage
const pct = (p) => (+p.sa ? (p.sv / p.sa).toFixed(3) : '-');

// Goalies, best save percentage first
const goalies = () => {
  const rows = D.players
    .filter((p) => p.pos === 'G')
    .sort((a, b) => (b.sv / b.sa || 0) - (a.sv / a.sa || 0))
    .map((p) => [E(p.name), tn(p.team, 'abbr'), +p.gp || 0, +p.sv || 0, +p.sa || 0, pct(p)]);

  return table(['Goalie', 'Team', 'GP', 'SV', 'SA', 'SV%'], rows);
};