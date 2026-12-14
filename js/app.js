// ============================================
// Navigation, search and season dropdown
// ============================================

// ----- Header tabs, in order -----
// Schedule and Draft are added by schedule-draft.js
const NAV = [
  'home',
  'standings',
  'stats',
  'teams',
  'results',
  'leaders',
  'playoffs',
  'players',
  'trades',
  'history',
  'awards',
];

// ----- Drawing the page -----

// Header tabs, with the current one underlined
function renderNav(current) {
  $('#nav').innerHTML = NAV.map((name) => {
    const active = name === current ? 'on' : '';
    const label = name[0].toUpperCase() + name.slice(1);
    return `<a href="#${name}" class="${active}">${label}</a>`;
  }).join('');
}

// Score bar: last 6 results, then next 6 games
function renderTicker() {
  const games = byDate();
  const recent = games.filter(final).slice(-6);
  const upcoming = games.filter((g) => !final(g)).slice(0, 6);

  $('#ticker').innerHTML = [...recent, ...upcoming].map(game).join('');
}

function render() {
  let page = location.hash.slice(1);
  if (!Object.hasOwn(pages, page)) page = 'home';

  renderNav(page);
  renderTicker();
  $('#view').innerHTML = pages[page]();
}

// ----- Setup -----

// Fill the season dropdown
$('#season').innerHTML = Object.keys(SEASONS)
  .map((key) => `<option${key === season ? ' selected' : ''}>${E(key)}</option>`)
  .join('');

// Show the logo image, if one is set
if (LOGO) {
  $('#logo').innerHTML = `<img src="${E(LOGO)}" alt="BRHL" height="44">`;
}

// ----- Events -----

// Clicking a tab
addEventListener('hashchange', () => {
  render();
  scrollTo(0, 0);
});

// Changing the season
document.addEventListener('change', (e) => {
  if (e.target.id !== 'season') return;

  season = e.target.value;
  D = SEASONS[season];
  render();
});

// Typing in the search box
document.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;

  query = e.target.value;

  if (location.hash !== '#search') {
    location.hash = 'search';
  } else {
    $('#found').innerHTML = found();
  }
});

// ----- Start -----
render();