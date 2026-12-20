
// ============================================
// BRHL Navigation, routing, search, season and theme
// ============================================

// ----- Routing -----
// Addresses look like #standings or #game/S1-04 (page / extra)

let currentRoute = { page: 'home', param: '' };
let lastListHash = '#schedule';   // where the Back link on a game page goes

const parseRoute = () => {
  const [page, ...rest] = location.hash.slice(1).split('/');

  return {
    page: page || 'home',
    param: decodeURIComponent(rest.join('/'))
  };
};

// Old page names that now live inside another page
const REDIRECTS = {
  ratings: () => { statsView = 'ratings'; return 'stats'; },
  trades: () => { txView = 'transactions'; txTab = 'trades'; return 'transactions'; },
  'free-agency': () => { txView = 'freeagents'; return 'transactions'; }
};

// ----- Navigation groups -----

const navGroups = () => [
  { label: 'Home', items: [{ label: 'Home', page: 'home' }] },
  {
    label: 'Teams',
    items: D.teams.map((t) => ({ label: t.name, page: 'teams', team: t.id }))
  },
  {
    label: 'Schedule',
    items: [
      { label: 'Schedule', page: 'schedule' },
      { label: 'Results', page: 'results' },
      { label: 'Playoffs', page: 'playoffs' },
      { label: 'News', page: 'news' }
    ]
  },
  {
    label: 'League',
    items: [
      { label: 'Transactions', page: 'transactions' },
      { label: 'Draft', page: 'draft' },
      { label: 'Awards', page: 'awards' },
      { label: 'History', page: 'history' },
      { label: 'Leaders', page: 'leaders' },
      { label: 'Compare Players', page: 'compare-players' },
      { label: 'BRHL Players of the Week', page: 'players-of-the-week' },
      { label: 'Clutch Moments', page: 'clutch-moments' },
      { label: 'Suspensions', page: 'suspensions' }
    ]
  },
  {
    label: 'Players',
    items: [
      { label: 'All Players', page: 'players' },
      { label: 'Hall of Fame', page: 'hall-of-fame' }
    ]
  },
  { label: 'Standings', items: [{ label: 'Standings', page: 'standings' }] },
  { label: 'Stats', items: [{ label: 'Statistics', page: 'stats' }] }
];

// ----- Future page placeholders -----

const upcomingPages = {
  'players-of-the-week': 'BRHL Players of the Week',
  'clutch-moments': 'Clutch Moments',
  suspensions: 'Suspensions',
  'hall-of-fame': 'Hall of Fame'
};

Object.entries(upcomingPages).forEach(([page, label]) => {
  if (!Object.hasOwn(pages, page)) {
    pages[page] = () =>
      `<div class="box"><p>${E(label)} page coming soon.</p></div>`;
  }
});

// ----- Navigation rendering -----
// Menus open when the mouse hovers over them (or on tap for touch screens).

function renderNav(current) {
  $('#nav').innerHTML = navGroups().map((group) => {
    const active = group.items.some((item) => item.page === current);

    // One item: a plain link
    if (group.items.length === 1) {
      const item = group.items[0];

      return `
        <a href="#${E(item.page)}" class="${active ? 'on' : ''}">
          ${E(item.label)}
        </a>
      `;
    }

    const links = group.items.map((item) => {
      const selected = item.page === current &&
        (item.page !== 'teams' || item.team === selectedTeam)
        ? 'on'
        : '';
      const teamAttribute = item.team
        ? ` data-team="${E(item.team)}"`
        : '';

      return `
        <a href="#${E(item.page)}" class="${selected}"${teamAttribute}>
          ${E(item.label)}
        </a>
      `;
    }).join('');

    return `
      <div class="nav-group" data-group="${E(group.label)}">
        <button type="button" class="nav-trigger ${active ? 'on' : ''}"
                aria-haspopup="true">
          ${E(group.label)}
          <span class="arrow">&#9660;</span>
        </button>
        <div class="nav-menu">
          ${links}
        </div>
      </div>
    `;
    }).join('') + `
    <a href="account.html">Account</a>
  `;
}

const nav = () => $('#nav');
const canHover = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Touch screens: tap a heading to open or close its menu
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('.nav-trigger');

  if (trigger) {
    const group = trigger.parentElement;
    const open = group.classList.contains('open');

    document.querySelectorAll('.nav-group.open')
      .forEach((g) => g.classList.remove('open'));

    if (!open && !canHover()) group.classList.add('open');
    return;
  }

  // Picking a link closes the menu until the mouse moves to another heading
  const link = e.target.closest('.nav-menu a');

  if (link) {
    document.querySelectorAll('.nav-group.open')
      .forEach((g) => g.classList.remove('open'));

    nav().dataset.suppress = link.closest('.nav-group').dataset.group;
    return;
  }

  if (!e.target.closest('#nav')) {
    document.querySelectorAll('.nav-group.open')
      .forEach((g) => g.classList.remove('open'));
  }
});

// Hovering a different heading, or leaving the menu bar, lets menus open again
document.addEventListener('mouseover', (e) => {
  const group = e.target.closest('.nav-group');
  const hold = nav()?.dataset.suppress;

  if (hold && (!group || group.dataset.group !== hold)) {
    delete nav().dataset.suppress;
  }
});

// Team navigation selection: choosing a team in the menu picks that team
document.addEventListener('click', (e) => {
  const link = e.target.closest('.nav-menu a[data-team]');
  if (!link) return;

  selectTeam(link.dataset.team);

  // Already on the Teams page: the address will not change, so redraw
  if (location.hash === '#teams') {
    e.preventDefault();
    render();
  }
});

// Player profile navigation
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-player-profile]');
  if (!link) return;

  selectedPlayerUsername = link.dataset.playerProfile;
});

// ----- Score ticker -----

function renderTicker() {
  const games = byDate();
  const recent = games.filter(final).slice(-6);
  const upcoming = games.filter((g) => !final(g)).slice(0, 6);

  $('#ticker').innerHTML = [...recent, ...upcoming]
    .map(game)
    .join('');
}

// ----- Page rendering -----

function render() {
  currentRoute = parseRoute();
  let page = currentRoute.page;

  if (REDIRECTS[page]) page = REDIRECTS[page]();

  if (!Object.hasOwn(pages, page)) {
    page = 'home';
  }

  // Remember the last page that was not a game, for the Back link
  if (page !== 'game') lastListHash = location.hash || '#home';

  renderNav(page);
  renderTicker();
  $('#view').innerHTML = pages[page]();
}

// ----- Theme controls -----

const BRHL_THEME_KEY = 'brhl-theme';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const button = $('#themeToggle');

  if (button) {
    button.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
    button.setAttribute(
      'aria-label',
      theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }
}

const savedTheme = localStorage.getItem(BRHL_THEME_KEY);
applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

$('#themeToggle').addEventListener('click', () => {
  const currentTheme = document.documentElement.dataset.theme;
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

  localStorage.setItem(BRHL_THEME_KEY, nextTheme);
  applyTheme(nextTheme);
});

// ----- Season dropdown -----

$('#season').innerHTML = Object.keys(SEASONS)
  .map((key) =>
    `<option value="${E(key)}"${key === season ? ' selected' : ''}>${E(key)}</option>`
  )
  .join('');

// ----- Logo -----

if (LOGO) {
  $('#logo').innerHTML =
    `<img src="${E(LOGO)}" alt="BRHL" height="44">`;
}

// ----- Events -----

addEventListener('hashchange', () => {
  render();
  scrollTo(0, 0);
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'season') {
    season = e.target.value;
    D = SEASONS[season];

    // Forget week and month shown on the schedule
    scheduleWeek = null;
    scheduleMonth = null;
    render();
    return;
  }

  if (e.target.id === 'standings-type') {
    selectedStandingsType = e.target.value;
    render();
    return;
  }

  // Playoff winner selection
  if (e.target.matches('[data-playoff-winner]')) {
    const round = e.target.dataset.round;
    const matchId = e.target.dataset.match;
    const winnerId = e.target.value || null;

    const bracket = D.playoffBracket;

    if (round === 'playin') {
      const match = bracket.playIn.find((x) => x.id === matchId);
      if (!match) return;

      match.winner = winnerId;

      // Clear semifinal and championship results
      bracket.semifinals.forEach((x) => {
        x.winner = null;
      });

      bracket.final.team1 = null;
      bracket.final.team2 = null;
      bracket.final.winner = null;
    }

    if (round === 'semifinal') {
      const match = bracket.semifinals.find((x) => x.id === matchId);
      if (!match) return;

      match.winner = winnerId;

      bracket.final.team1 = bracket.semifinals[0].winner;
      bracket.final.team2 = bracket.semifinals[1].winner;
      bracket.final.winner = null;
    }

    if (round === 'final') {
      bracket.final.winner = winnerId;
    }

    render();
  }
});

// Top search box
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
