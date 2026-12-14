
// ============================================
// Navigation, search, season dropdown and theme
// ============================================

// ----- Navigation structure -----

const NAV = [
  { label: 'Home', page: 'home' },
  { label: 'Standings', page: 'standings' },

  {
    label: 'Teams',
    items: () => D.teams.map((t) => ({
      label: t.name,
      page: 'teams',
      teamId: t.id,
    })),
  },

  {
    label: 'Schedule',
    items: [
      { label: 'Full Schedule', page: 'schedule' },
      { label: 'Results', page: 'results' },
      { label: 'Playoffs', page: 'playoffs' },
      { label: 'News', page: 'news' },
    ],
  },

  {
    label: 'League',
    items: [
      { label: 'Draft', page: 'draft' },
      { label: 'Trades', page: 'trades' },
      { label: 'Awards', page: 'awards' },
      { label: 'Leaders', page: 'leaders' },
    ],
  },

  {
    label: 'Players',
    items: [
      { label: 'All Players', page: 'players' },
    ],
  },
];

// ----- Navigation rendering -----

function renderNav(current) {
  $('#nav').innerHTML = NAV.map((item) => {
    if (!item.items) {
      return `
        <a href="#${item.page}"
           class="${current === item.page ? 'on' : ''}">
          ${item.label}
        </a>`;
    }

    const entries = typeof item.items === 'function'
      ? item.items()
      : item.items;

    const active = entries.some((entry) =>
      entry.page === current
    );

    return `
      <details class="nav-group">
        <summary class="nav-trigger ${active ? 'on' : ''}">
          ${item.label}
          <span class="arrow">▾</span>
        </summary>

        <div class="nav-menu">
          ${entries.map((entry) => `
            <a
              href="#${entry.page}"
              class="${current === entry.page ? 'on' : ''}"
              ${entry.teamId ? `data-team="${E(entry.teamId)}"` : ''}
            >
              ${E(entry.label)}
            </a>
          `).join('')}
        </div>
      </details>`;
  }).join('');
}

// ----- Score bar -----

function renderTicker() {
  const games = byDate();

  const recent = games.filter(final).slice(-6);
  const upcoming = games.filter((g) => !final(g)).slice(0, 6);

  $('#ticker').innerHTML = [...recent, ...upcoming]
    .map(game)
    .join('');
}

// ----- Main rendering -----

function render() {
  let page = location.hash.slice(1).split('?')[0];

  if (!Object.hasOwn(pages, page)) {
    page = 'home';
  }

  renderNav(page);
  renderTicker();

  $('#view').innerHTML = pages[page]();
}

// ----- Theme switcher -----

const THEME_KEY = 'brhl-theme';

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const button = $('#themeToggle');
  const dark = theme === 'dark';

  button.textContent = dark ? '☀ Light' : '☾ Dark';
  button.setAttribute(
    'aria-label',
    dark ? 'Switch to light mode' : 'Switch to dark mode'
  );

  button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn('Could not save theme preference.', error);
  }
}

// Load saved theme
let savedTheme = 'light';

try {
  savedTheme = localStorage.getItem(THEME_KEY) || 'light';
} catch (error) {
  console.warn('Could not load theme preference.', error);
}

setTheme(savedTheme === 'dark' ? 'dark' : 'light');

// Switch theme when clicked
$('#themeToggle').addEventListener('click', () => {
  const current = document.documentElement.dataset.theme;

  setTheme(current === 'dark' ? 'light' : 'dark');
});

// ----- Setup -----

// Fill season dropdown
$('#season').innerHTML = Object.keys(SEASONS)
  .map((key) => `
    <option${key === season ? ' selected' : ''}>
      ${E(key)}
    </option>
  `)
  .join('');

// Show league logo
if (LOGO) {
  $('#logo').innerHTML = `
    <img src="${E(LOGO)}" alt="BRHL" height="44">
  `;
}

// ----- Events -----

// Navigation
addEventListener('hashchange', () => {
  render();
  scrollTo(0, 0);
});

// Close dropdowns after selecting a navigation link
document.addEventListener('click', (e) => {
  if (e.target.closest('.nav-menu a')) {
    document.querySelectorAll('.nav-group[open]')
      .forEach((menu) => menu.removeAttribute('open'));
  }
});

// Season changes
document.addEventListener('change', (e) => {
  if (e.target.id !== 'season') return;

  season = e.target.value;
  D = SEASONS[season];

  render();
});

// Search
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
