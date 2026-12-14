// ============================================
// Small shared tools
// ============================================

// ----- Page helpers -----

// Find an element on the page
const $ = (selector) => document.querySelector(selector);

// Make text safe to put into HTML
const E = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

// ----- Current state -----

let season = Object.keys(SEASONS).at(-1); // newest season
let D = SEASONS[season]; // that season's data
let query = ''; // search box text

// ----- Teams -----

// Look up a team by its id
const team = (id) =>
  D.teams.find((t) => t.id === id) || {
    name: 'Unknown team',
    abbr: '?',
    color: '#888',
  };

// Team logo, or a colored dot if there's no logo
const dot = (t) => {
  const color = /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#888';

  if (!t.logo) {
    return `<span class="dot" style="background:${color}"></span>`;
  }

  const fallback = `<span class=dot style=background:${color}></span>`;
  return `<img class="crest" src="${E(t.logo)}" alt="" onerror="this.outerHTML='${fallback}'">`;
};

// Logo plus team name (or pass 'abbr' for the short name)
const tn = (id, key = 'name') => dot(team(id)) + E(team(id)[key]);

// ----- Games -----

// All games, oldest first
const byDate = () =>
  [...D.games].sort((a, b) => String(a.date).localeCompare(b.date));

// Has the game been played?
const final = (g) => g.status !== 'Scheduled';