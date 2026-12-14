
// ============================================
// BRHL Navigation, search, season and theme
// ============================================

// ----- Navigation groups -----

const NAV_GROUPS = [
  {
    label: 'Home',
    items: [
      { label: 'Home', page: 'home' }
    ]
  },
  {
    label: 'Teams',
    items: D.teams.map((t) => ({
      label: t.name,
      page: 'teams',
      team: t.id
    }))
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
      { label: 'Draft', page: 'draft' },
      { label: 'Trades', page: 'trades' },
      { label: 'Awards', page: 'awards' },
      { label: 'Leaders', page: 'leaders' },
      { label: 'Ratings', page: 'ratings' },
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
      { label: 'Hall of Fame', page: 'hall-of-fame' },
      { label: 'Free Agency', page: 'free-agency' }
    ]
  },
  {
    label: 'Standings',
    items: [
      { label: 'Standings', page: 'standings' }
    ]
  },
  {
    label: 'Stats',
    items: [
      { label: 'Statistics', page: 'stats' }
    ]
  }
];

// ----- Future page placeholders -----

const upcomingPages = {
  'compare-players': 'Compare Players',
  'players-of-the-week': 'BRHL Players of the Week',
  'clutch-moments': 'Clutch Moments',
  suspensions: 'Suspensions',
  'hall-of-fame': 'Hall of Fame',
  'free-agency': 'Free Agency'
};

Object.entries(upcomingPages).forEach(([page, label]) => {
  if (!Object.hasOwn(pages, page)) {
    pages[page] = () =>
      `<div class="box"><p>${E(label)} page coming soon.</p></div>`;
  }
});

// ----- Navigation rendering -----

function renderNav(current) {
  $('#nav').innerHTML = NAV_GROUPS.map((group) => {
    const active = group.items.some((item) => item.page === current);

    const links = group.items.map((item) => {
      const selected = item.page === current ? 'on' : '';
      const teamAttribute = item.team
        ? ` data-team="${E(item.team)}"`
        : '';

      return `
        <a href="#${E(item.page)}"
           class="${selected}"${teamAttribute}>
          ${E(item.label)}
        </a>
      `;
    }).join('');

    if (group.items.length === 1 && group.label === 'Home') {
      return `
        <a href="#home" class="${current === 'home' ? 'on' : ''}">
          Home
        </a>
      `;
    }

    return `
      <details class="nav-group">
        <summary class="nav-trigger ${active ? 'on' : ''}">
          ${E(group.label)}
          <span class="arrow">▼</span>
        </summary>
        <div class="nav-menu">
          ${links}
        </div>
      </details>
    `;
  }).join('');
}

// ----- Navigation hover behavior -----

// Prevent click-to-open on desktop navigation
document.addEventListener('click', (e) => {
  if (!window.matchMedia('(hover: hover) and (min-width: 651px)').matches) return;

  if (e.target.closest('.nav-trigger')) {
    e.preventDefault();
  }
});

document.addEventListener('mouseover', (e) => {
  if (window.matchMedia('(hover: hover) and (min-width: 651px)').matches) {
    const group = e.target.closest('.nav-group');

    document.querySelectorAll('.nav-group[open]').forEach((menu) => {
      if (menu !== group) menu.removeAttribute('open');
    });

    if (group) group.setAttribute('open', '');
  }
});

document.addEventListener('mouseout', (e) => {
  if (!window.matchMedia('(hover: hover) and (min-width: 651px)').matches) return;

  const group = e.target.closest('.nav-group');

  if (group && !group.contains(e.relatedTarget)) {
    group.removeAttribute('open');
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
  let page = location.hash.slice(1);

  if (!Object.hasOwn(pages, page)) {
    page = 'home';
  }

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
    render();
    return;
  }

  if (e.target.id === 'standings-type') {
    selectedStandingsType = e.target.value;
    render();
  }

  if (e.target.id === 'stats-team') {
    statsTeamFilter = e.target.value;
    render();
  }
});

// Statistics tab switching
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-stats-type]');
  if (!button) return;

  statsPlayerType = button.dataset.statsType;
  render();
});

// Statistics player search
document.addEventListener('input', (e) => {
  if (e.target.id !== 'stats-search') return;

  statsSearch = e.target.value;

  const activePage = location.hash.slice(1);
  if (activePage === 'stats') {
    $('#view').innerHTML = pages.stats();

    const searchInput = $('#stats-search');
    if (searchInput) {
      searchInput.focus();
      searchInput.setSelectionRange(
        statsSearch.length,
        statsSearch.length
      );
    }
  }
});

// Player ratings tab switching
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-ratings-type]');
  if (!button) return;

  ratingsPlayerType = button.dataset.ratingsType;
  render();
});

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
