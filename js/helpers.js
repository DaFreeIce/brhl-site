const $ = (selector) => document.querySelector(selector);

const E = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) =>
    '&#' + c.charCodeAt(0) + ';'
  );

let season = Object.keys(SEASONS).at(-1);
let D = SEASONS[season];
let query = '';

const team = (id) =>
  D.teams.find((t) => t.id === id) || {
    name: 'Unknown team',
    abbr: '?',
    color: '#888'
  };

const dot = (t) => {
  if (t.logo) {
    return `<img class="crest" src="${E(t.logo)}" alt="${E(t.abbr || t.name)}">`;
  }

  return `<span class="dot" style="background:${t.color || '#888'}"></span>`;
};

// Team logo + name. Players with no team show a dash.
const tn = (id, key = 'name') =>
  id && D.teams.some((t) => t.id === id)
    ? dot(team(id)) + E(team(id)[key])
    : '&mdash;';

const byDate = () =>
  [...D.games].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) ||
    (a.gameNumber || 0) - (b.gameNumber || 0)
  );

const final = (g) => g.status !== 'Scheduled';

// ----- Positions -----
// A player can list several positions ("Center/Winger/Defenseman" or
// positions: ['F', 'D']). Groups are F (forward), D (defense), G (goalie).

const POSITION_GROUPS = {
  f: 'F', forward: 'F', forwards: 'F', c: 'F', center: 'F', centre: 'F',
  w: 'F', winger: 'F', lw: 'F', rw: 'F',
  d: 'D', ld: 'D', rd: 'D', defenseman: 'D', defensemen: 'D', defense: 'D', defence: 'D',
  g: 'G', goalie: 'G', goaltender: 'G'
};

const playerGroups = (p) => {
  const raw = Array.isArray(p.positions) && p.positions.length
    ? p.positions
    : String(p.pos || '').split(/[\/,\s]+/);

  return [...new Set(
    raw
      .map((x) => POSITION_GROUPS[String(x).trim().toLowerCase()])
      .filter(Boolean)
  )];
};

// The group a player is listed under on rosters and stat tables
const primaryGroup = (p) => {
  const first = String(p.pos || '').split(/[\/,\s]+/)
    .map((x) => POSITION_GROUPS[x.trim().toLowerCase()])
    .find(Boolean);

  return first || playerGroups(p)[0] || null;
};

const isGoalie = (p) => primaryGroup(p) === 'G';
const isSkater = (p) => ['F', 'D'].includes(primaryGroup(p));
const GROUP_LABELS = { F: 'Forwards', D: 'Defensemen', G: 'Goalies' };

// ----- Dates -----

const parseDate = (key) => {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
};

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const addDays = (date, days) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

// Weeks run Sunday to Saturday
const weekStart = (date) => addDays(date, -date.getDay());

const fmtDate = (key, options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) =>
  key ? parseDate(key).toLocaleDateString('en-US', options) : 'Date TBD';

const todayKey = () => dateKey(new Date());

// ----- Links -----

const gameHref = (g) => (g.id ? `#game/${encodeURIComponent(g.id)}` : '#schedule');

// ----- Number formatting -----

const signed = (n) => (n > 0 ? `+${n}` : String(n));
