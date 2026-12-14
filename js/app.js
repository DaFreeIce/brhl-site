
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
  ratings: 'Ratings',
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

  // Close dropdowns after navigating
  document.querySelectorAll('.nav-group[open]').forEach((menu) => {
    menu.removeAttribute('open');
  });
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
  if (e.target.id !== 'season') return;

  season = e.target.value;
  D = SEASONS[season];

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
