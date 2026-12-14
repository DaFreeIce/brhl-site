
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

const tn = (id, key = 'name') =>
  dot(team(id)) + E(team(id)[key]);


const byDate = () =>
  [...D.games].sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

const final = (g) => g.status !== 'Scheduled';
