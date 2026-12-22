// ============================================
// Schedule page (List + Calendar) and Game page
// ============================================

let scheduleView = 'list';        // 'list' or 'calendar'
let scheduleTeamFilter = 'all';
let scheduleWeek = null;          // 'YYYY-MM-DD' of the Sunday that starts the shown week
let scheduleMonth = null;         // Date for the first of the shown month

// ----- Helpers -----

const scheduleGames = () =>
  byDate().filter((g) =>
    scheduleTeamFilter === 'all' ||
    g.home === scheduleTeamFilter ||
    g.away === scheduleTeamFilter
  );

// Start on the week of the next game (or the last game, or today)
const initialScheduleWeek = () => {
  const dates = [...new Set(D.games.map((g) => g.date).filter(Boolean))].sort();
  const today = todayKey();
  const pick = dates.find((d) => d >= today) || dates.at(-1) || today;

  return dateKey(weekStart(parseDate(pick)));
};

const ensureScheduleState = () => {
  if (!scheduleWeek) scheduleWeek = initialScheduleWeek();

  if (!scheduleMonth) {
    const start = parseDate(scheduleWeek);
    scheduleMonth = new Date(start.getFullYear(), start.getMonth(), 1);
  }
};

const setScheduleWeek = (key, moveMonth = true) => {
  scheduleWeek = dateKey(weekStart(parseDate(key)));

  if (moveMonth) {
    const d = parseDate(key);
    scheduleMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  }
};

const scoreLine = (g) =>
  final(g)
    ? `${E(g.as)} - ${E(g.hs)}`
    : '';

// ----- One game as a row (list view) -----

const scheduleGameRow = (g) => {
  const away = team(g.away);
  const home = team(g.home);
  const done = final(g);
  const awayWon = done && +g.as > +g.hs;
  const homeWon = done && +g.hs > +g.as;

  return `
    <a class="schedule-row" href="${gameHref(g)}" title="Open game details">
      <span class="schedule-row-team ${awayWon ? 'won' : ''}">
        ${dot(away)}<b>${E(away.name)}</b>
        ${done ? `<em>${E(g.as)}</em>` : ''}
      </span>

      <span class="schedule-row-at">@</span>

      <span class="schedule-row-team ${homeWon ? 'won' : ''}">
        ${dot(home)}<b>${E(home.name)}</b>
        ${done ? `<em>${E(g.hs)}</em>` : ''}
      </span>

      <span class="schedule-row-info">
        ${done
          ? `<span class="game-status">${E(g.status)}</span>`
          : `<span class="schedule-row-time">${E(g.time || 'TBD')}</span>`}
      </span>
    </a>
  `;
};

// ----- The shown week, one block per day -----

const renderScheduleWeek = () => {
  const start = parseDate(scheduleWeek);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const games = scheduleGames();
  const today = todayKey();

  const first = days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const last = days[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const dayBlocks = days.map((day) => {
    const key = dateKey(day);
    const dayGames = games.filter((g) => g.date === key);

    return `
      <div class="schedule-day ${dayGames.length ? 'has-games' : 'no-games'} ${key === today ? 'is-today' : ''}">
        <div class="schedule-day-head">
          <strong>${E(day.toLocaleDateString('en-US', { weekday: 'long' }))}</strong>
          <span>${E(day.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }))}</span>
          ${key === today ? '<em>Today</em>' : ''}
        </div>

        ${dayGames.length
          ? `<div class="schedule-day-list">${dayGames.map(scheduleGameRow).join('')}</div>`
          : '<div class="schedule-day-empty">No games</div>'}
      </div>
    `;
  }).join('');

  return `
    <div class="schedule-week-navigation">
      <button type="button" data-schedule-week="-1">&#8592; Previous week</button>
      <h3>${E(first)} &ndash; ${E(last)}</h3>
      <button type="button" data-schedule-week="1">Next week &#8594;</button>
    </div>

    <div class="schedule-week">${dayBlocks}</div>
  `;
};

// ----- Calendar chip (one game inside a day cell) -----

const calendarChip = (g) => {
  const away = team(g.away);
  const home = team(g.home);
  const done = final(g);
  const awayWon = done && +g.as > +g.hs;
  const homeWon = done && +g.hs > +g.as;

  const side = (t, score, won) => `
    <span class="cal-chip-team ${won ? 'won' : ''}">
      ${t.logo ? `<img src="${E(t.logo)}" alt="">` : `<i style="background:${E(t.color || '#888')}"></i>`}
      <b>${E(t.abbr)}</b>${done ? `<strong>${E(score)}</strong>` : ''}
    </span>`;

  return `
    <a class="cal-chip ${done ? 'final' : ''}" href="${gameHref(g)}"
       title="${E(away.name)} at ${E(home.name)}">
      <span class="cal-chip-main">
        ${side(away, g.as, awayWon)}
        <span class="cal-chip-at">@</span>
        ${side(home, g.hs, homeWon)}
      </span>
      <span class="cal-chip-sub">${E(done ? g.status : (g.time || 'TBD'))}</span>
    </a>
  `;
};

// ----- Calendar -----

const renderScheduleCalendar = () => {
  const year = scheduleMonth.getFullYear();
  const month = scheduleMonth.getMonth();
  const monthName = scheduleMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((first.getDay() + daysInMonth) / 7);
  const start = addDays(first, -first.getDay());

  const games = scheduleGames().filter((g) => g.date);
  const today = todayKey();
  const shownWeek = scheduleWeek;

  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const day = addDays(start, i);
    const key = dateKey(day);
    const outside = day.getMonth() !== month;
    const dayGames = games.filter((g) => g.date === key);
    const inShownWeek = dateKey(weekStart(day)) === shownWeek;

    return `
      <div class="cal-day ${outside ? 'outside' : ''} ${inShownWeek ? 'in-week' : ''}"
           data-calendar-date="${key}">
        <span class="cal-day-number ${key === today ? 'today' : ''}">${day.getDate()}</span>
        ${dayGames.map(calendarChip).join('')}
      </div>
    `;
  }).join('');

  return `
    <div class="cal">
      <div class="cal-header">
        <button type="button" data-calendar-month="-1">&#8592; Previous</button>
        <h3>${E(monthName)}</h3>
        <div class="cal-header-right">
          <button type="button" data-calendar-today="1">Today</button>
          <button type="button" data-calendar-month="1">Next &#8594;</button>
        </div>
      </div>

      <div class="cal-scroll">
        <div class="cal-grid">
          ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
            .map((d) => `<div class="cal-weekday">${d}</div>`).join('')}
          ${cells}
        </div>
      </div>
    </div>

    <p class="cal-hint">Select a day to show its week below. Select a game to open it.</p>
  `;
};

// ----- Games without a date yet -----

const renderUnscheduled = () => {
  const list = scheduleGames().filter((g) => !g.date);

  if (!list.length) return '';

  return `
    <section class="unscheduled-games">
      <h3>Dates TBD <small>${list.length} games</small></h3>
      <p>These games are waiting for official league dates.</p>
      <div class="schedule-day-list">
        ${list.map((g) => `
          <div class="unscheduled-game">
            <strong>${E(g.gameDay || 'Game')}</strong>
            ${scheduleGameRow(g)}
          </div>`).join('')}
      </div>
    </section>
  `;
};

// ----- Schedule page -----

pages.schedule = () => {
  ensureScheduleState();

  if (!D.games.length) {
    return sec('Schedule', '<p>No games scheduled yet.</p>');
  }

  const isList = scheduleView === 'list';

  return `
    <section class="schedule-page ${isList ? '' : 'wide'}">
      <div class="schedule-header">
        <div>
          <h2>${E(season)} Schedule</h2>
          <p>League schedule and matchups</p>
        </div>

        <div class="schedule-view-tabs">
          <button type="button" class="${isList ? 'active' : ''}"
            data-schedule-view="list">List</button>
          <button type="button" class="${!isList ? 'active' : ''}"
            data-schedule-view="calendar">Calendar</button>
        </div>
      </div>

      <div class="schedule-filters">
        <label>
          Team
          <select id="schedule-team-filter">
            <option value="all">All Teams</option>
            ${D.teams.map((t) => `
              <option value="${E(t.id)}" ${scheduleTeamFilter === t.id ? 'selected' : ''}>
                ${E(t.name)}
              </option>`).join('')}
          </select>
        </label>

        <label>
          Jump to date
          <input type="date" id="schedule-jump" value="${E(dateKey(addDays(parseDate(scheduleWeek), 3)))}">
        </label>
      </div>

      ${isList
        ? renderScheduleWeek()
        : renderScheduleCalendar() + `
            <div class="cal-week-title">Week of ${E(fmtDate(scheduleWeek, { month: 'long', day: 'numeric' }))}</div>
            ${renderScheduleWeek()}`}

      ${renderUnscheduled()}
    </section>
  `;
};

// ----- Schedule events -----

document.addEventListener('click', (e) => {
  const viewButton = e.target.closest('[data-schedule-view]');

  if (viewButton) {
    scheduleView = viewButton.dataset.scheduleView;
    render();
    return;
  }

  const weekButton = e.target.closest('[data-schedule-week]');

  if (weekButton) {
    setScheduleWeek(dateKey(addDays(parseDate(scheduleWeek), 7 * Number(weekButton.dataset.scheduleWeek))), scheduleView === 'calendar');
    render();
    return;
  }

  const monthButton = e.target.closest('[data-calendar-month]');

  if (monthButton) {
    scheduleMonth = new Date(
      scheduleMonth.getFullYear(),
      scheduleMonth.getMonth() + Number(monthButton.dataset.calendarMonth),
      1
    );
    render();
    return;
  }

  if (e.target.closest('[data-calendar-today]')) {
    setScheduleWeek(todayKey());
    render();
    return;
  }

  // A game chip is a link, so let it open the game
  if (e.target.closest('a[href]')) return;

  const dayCell = e.target.closest('[data-calendar-date]');

  if (dayCell) {
    setScheduleWeek(dayCell.dataset.calendarDate, false);
    render();
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'schedule-team-filter') {
    scheduleTeamFilter = e.target.value;
    render();
  }

  if (e.target.id === 'schedule-jump' && e.target.value) {
    setScheduleWeek(e.target.value);
    render();
  }
});

// ============================================
// Game page (hidden: opened from a game, not from the menu)
// ============================================

const findGame = (id) => {
  const all = [...D.games, ...(D.playoffGames || [])];
  return all.find((g) => g.id === id) || null;
};

const gameTeamBlock = (id, score, won, done) => {
  const t = team(id);
  const rec = teamRecord(t);

  return `
    <div class="game-team ${won ? 'won' : ''}" style="--team-color:${E(t.color || '#888')}">
      ${t.logo ? `<img src="${E(t.logo)}" alt="${E(t.name)} logo">` : `<span class="dot big"></span>`}
      <div>
        <h2>${E(t.name)}</h2>
        <small>${rec.w}-${rec.l}-${rec.otl} &middot; ${E(ordinal(getTeamRank(id)))} in standings</small>
      </div>
      <strong class="game-team-score">${done ? E(score) : ''}</strong>
    </div>
  `;
};

pages.game = () => {
  const g = findGame(currentRoute.param);

  if (!g) {
    return sec('Game not found', `
      <p>That game could not be found.</p>
      <p><a href="#schedule">&#8592; Back to the schedule</a></p>
    `);
  }

  const done = final(g);
  const away = team(g.away);
  const home = team(g.home);
  const awayWon = done && +g.as > +g.hs;
  const homeWon = done && +g.hs > +g.as;
  const details = g.details || {};

  // Line score
  const periods = details.periods || [];
  const lineScore = periods.length
    ? `
      <div class="table-scroll">
        ${table(
          ['Team', ...periods.map((p) => E(p.label)), 'T'],
          [
            [tn(g.away, 'abbr'), ...periods.map((p) => E(p.away)), `<b>${E(g.as)}</b>`],
            [tn(g.home, 'abbr'), ...periods.map((p) => E(p.home)), `<b>${E(g.hs)}</b>`],
          ]
        )}
      </div>`
    : '';

  const goals = (details.goals || []).length
    ? table(
        ['Period', 'Time', 'Team', 'Goal', 'Assists'],
        details.goals.map((x) => [
          E(x.period),
          E(x.time),
          tn(D.teams.find((t) => t.abbr === x.team || t.id === x.team)?.id, 'abbr'),
          E(x.scorer),
          E((x.assists || []).join(', ') || 'Unassisted'),
        ])
      )
    : '';

  const stars = (details.stars || []).length
    ? `<ol class="game-stars">${details.stars.map((s) => `<li>${E(s)}</li>`).join('')}</ol>`
    : '';

  // Other meetings this season
  const meetings = D.games
    .filter((x) =>
      x.id !== g.id &&
      ((x.home === g.home && x.away === g.away) || (x.home === g.away && x.away === g.home))
    );

  const homeRec = teamRecord(home);
  const awayRec = teamRecord(away);

  const compare = table(
    ['', E(away.abbr), E(home.abbr)],
    [
      ['Record', `${awayRec.w}-${awayRec.l}-${awayRec.otl}`, `${homeRec.w}-${homeRec.l}-${homeRec.otl}`],
      ['Points', awayRec.p, homeRec.p],
      ['Goals For', awayRec.gf, homeRec.gf],
      ['Goals Against', awayRec.ga, homeRec.ga],
      ['Goal Diff', signed(awayRec.diff), signed(homeRec.diff)],
      ['Last 10', awayRec.l10, homeRec.l10],
      ['Streak', awayRec.streak, homeRec.streak],
    ]
  );

  return `
    <section class="game-page">
      <p class="game-back"><a href="${E(lastListHash)}">&#8592; Back${lastListHash === '#schedule' ? ' to schedule' : ''}</a></p>
      ${resultLink(g)}

      <div class="game-hero">
        <div class="game-hero-meta">
          <span>${E(g.gameDay || 'Game')}</span>
          <span>${E(fmtDate(g.date))}</span>
          <span>${E(g.time || 'Time TBD')}</span>
          ${details.venue ? `<span>${E(details.venue)}</span>` : ''}
          <span class="game-status">${E(done ? g.status : 'Scheduled')}</span>
        </div>

        <div class="game-hero-teams">
          ${gameTeamBlock(g.away, g.as, awayWon, done)}
          <span class="game-hero-at">@</span>
          ${gameTeamBlock(g.home, g.hs, homeWon, done)}
        </div>
      </div>

      ${done ? `
        <div class="game-grid">
          ${lineScore ? sec('Line Score', lineScore) : ''}
          ${details.shots ? sec('Shots on Goal', table(['Team', 'Shots'], [
            [tn(g.away, 'abbr'), E(details.shots.away)],
            [tn(g.home, 'abbr'), E(details.shots.home)],
          ])) : ''}
          ${goals ? sec('Scoring Summary', goals) : ''}
          ${stars ? sec('Three Stars', stars) : ''}
          ${details.notes ? sec('Notes', `<p>${E(details.notes)}</p>`) : ''}
          ${!lineScore && !goals && !stars && !details.notes
            ? sec('Game Summary', `<p>${E(away.name)} ${awayWon ? 'defeated' : 'lost to'} ${E(home.name)}
               ${E(g.as)}-${E(g.hs)}${g.status === 'Final OT' ? ' in overtime' : g.status === 'Final SO' ? ' in a shootout' : ''}.</p>
               <small>Scoring summary, shots and stars will appear here once they are added for this game.</small>`)
            : ''}
        </div>
      ` : `
        <div class="game-grid">
          ${sec('Game Preview', `<p>${E(away.name)} visit ${E(home.name)}.</p>
            <small>Details appear here after the game is played.</small>`)}
        </div>
      `}

      <div class="game-grid">
        ${sec('Team Comparison', compare)}
        ${sec('Season Series', meetings.length
          ? meetings.map(game).join('')
          : '<small>No other meetings scheduled this season.</small>')}
      </div>
    </section>
  `;
};


pages.draft = () => {
  const lotteryOrder = ['ats', 'chi', 'phi', 'nyr', 'fla', 'min'];

  const draftedPlayers = [
    'RuttyCrew',
    'quik',
    'Rocky',
    'Kirill Kaprizov (chaser)',
    'frankie',
    'Retrospect',
    'Imthe6',
    'Ember',
    'Alexander',
    'TrojanVirus',
    'Silicon',
    'LFC_Pattycake1092',
    'felyxthegoat',
    'shy',
    'Subaru',
    '[£0¥∆£]',
    'Gotti',
    'Luigi',
    'DanishNoodle',
    'Realm',
    'ice',
    'davin',
    'Lanny',
    'iuzisn',
    'not_SAGE',
    'alexv123',
    'crepus (snowy)',
    'Officer_Hockey / James Miller',
    'JustAnEthan',
    'Easton Cowan'
  ];

  // All traded picks from league data.
  const tradedPicks = (D.trades || []).flatMap(trade => trade.picks || []);

  // Original pick owner -> current pick owner.
  const pickOwners = new Map(
    tradedPicks.map(pick => [
      `${pick.season}-${pick.round}-${pick.from}`,
      pick.to
    ])
  );

  const teamName = (id) => team(id)?.name || id.toUpperCase();

  // Display team logo and name together.
  const teamPick = (id) => {
    const t = team(id);

    return `
      <span class="draft-team">
        ${t?.logo
          ? `<img src="${E(t.logo)}" alt="" class="draft-team-logo">`
          : ''}
        <span>${E(teamName(id))}</span>
      </span>
    `;
  };

  const pickOwner = (owner, originalTeam) => {
    const traded = owner !== originalTeam;

    return `
      <span class="draft-owner">
        ${teamPick(owner)}
        ${traded
          ? `<small class="draft-via">via (${originalTeam.toUpperCase()})</small>`
          : ''}
      </span>
    `;
  };

  // Build an individual Season 1 pick.
  const renderPick = (round, originalTeam, pickNumber) => {
    const key = `S1-${round}-${originalTeam}`;
    const owner = pickOwners.get(key) || originalTeam;

    return [
      round,
      pickNumber,
      draftedPlayers[pickNumber - 1]
        ? E(draftedPlayers[pickNumber - 1])
        : '—',
      teamPick(originalTeam),
      pickOwner(owner, originalTeam)
    ];
  };

  // Generate five rounds of snake draft picks.
  const rounds = Array.from({ length: 5 }, (_, i) => {
    const round = i + 1;

    const order = round % 2 === 1
      ? lotteryOrder
      : [...lotteryOrder].reverse();

    return order.map((originalTeam, i) =>
      renderPick(
        round,
        originalTeam,
        (round - 1) * 6 + i + 1
      )
    );
  }).flat();

  // All traded Season 2 picks.
  const seasonTwoPicks = tradedPicks
    .filter(pick => pick.season === 'S2')
    .sort((a, b) => a.round - b.round)
    .map(pick => [
      'S2',
      `${pick.round}${pick.round === 1 ? 'st' : pick.round === 2 ? 'nd' : pick.round === 3 ? 'rd' : 'th'} Round`,
      teamPick(pick.from),
      pickOwner(pick.to, pick.from)
    ]);

  return `
    <section class="draft-page">
      <h2>${E(season)} Draft</h2>

      <p>
        Five-round snake draft. Traded picks are shown with their original owners.
      </p>

      ${sec(
        'Season 1 Draft Results',
        table(
          ['Round', 'Pick', 'Drafted Player', 'Original Owner', 'Current Owner'],
          rounds
        )
      )}

      ${sec(
        'Season 2 Traded Picks',
        seasonTwoPicks.length
          ? table(
              ['Season', 'Pick', 'Original Owner', 'Current Owner'],
              seasonTwoPicks
            )
          : '<small>No Season 2 picks have been traded.</small>'
      )}
    </section>
  `;
};
