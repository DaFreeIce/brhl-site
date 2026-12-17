let scheduleView = 'list';
let scheduleGameDay = 1;
let scheduleTeamFilter = 'all';
let scheduleCalendarMonth = new Date(
  new Date().getFullYear(),
  new Date().getMonth(),
  1
);
let scheduleSelectedDate = null;

// Calendar helpers
const getCalendarDateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const renderScheduleCalendar = (games) => {
  const year = scheduleCalendarMonth.getFullYear();
  const month = scheduleCalendarMonth.getMonth();

  const monthName = scheduleCalendarMonth.toLocaleDateString(
    'en-US',
    { month: 'long', year: 'numeric' }
  );

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Monday-first calendar
  const startingOffset = (firstDay.getDay() + 6) % 7;

  const cells = [];

  for (let i = 0; i < startingOffset; i++) {
    cells.push('<div class="calendar-day empty"></div>');
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const dateKey = getCalendarDateKey(date);
    const selected = scheduleSelectedDate === dateKey;

    cells.push(`
      <button
        class="calendar-day ${selected ? 'selected' : ''}"
        data-calendar-date="${dateKey}">
        <span class="calendar-day-number">${day}</span>
        <span class="calendar-day-label">No games assigned</span>
      </button>
    `);
  }

  const selectedGames = games.filter(
    (g) => g.date === scheduleSelectedDate
  );

  return `
    <div class="schedule-calendar">
      <div class="calendar-header">
        <button data-calendar-month="-1">
          &#8592; Previous
        </button>

        <h3>${E(monthName)}</h3>

        <button data-calendar-month="1">
          Next &#8594;
        </button>
      </div>

      <div class="calendar-grid">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
          .map((day) => `<div class="calendar-weekday">${day}</div>`)
          .join('')}

        ${cells.join('')}
      </div>

      <div class="calendar-selected-day">
        <h3>
          ${scheduleSelectedDate
            ? E(new Date(
                scheduleSelectedDate + 'T12:00:00'
              ).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              }))
            : 'Select a date'}
        </h3>

        ${
          scheduleSelectedDate
            ? selectedGames.map(game).join('') ||
              '<p>No games scheduled for this date.</p>'
            : '<p>Select a calendar date to view its matchups.</p>'
        }
      </div>
    </div>

    <section class="unscheduled-games">
      <h3>Unscheduled Games</h3>
      <p>These games are waiting for official league dates.</p>

      ${
        games.length
          ? games.map((g) => `
              <div class="unscheduled-game">
                <strong>${E(g.date)}</strong>
                ${game(g)}
              </div>
            `).join('')
          : '<p>No games match this team filter.</p>'
      }

      <span class="schedule-tbd-label">Dates TBD</span>
    </section>
  `;
};

pages.schedule = () => {
  const games = byDate();

  const gameDays = [...new Set(
    games.map((g) => g.date)
  )].sort((a, b) => a.localeCompare(b));

  const filteredGames = games.filter((g) =>
    scheduleTeamFilter === 'all' ||
    g.home === scheduleTeamFilter ||
    g.away === scheduleTeamFilter
  );

  if (!gameDays.length) {
    return sec('Schedule', 'No games scheduled yet.');
  }

  scheduleGameDay = Math.max(
    1,
    Math.min(scheduleGameDay, gameDays.length)
  );

  const selectedDay = gameDays[scheduleGameDay - 1];

  const dayGames = filteredGames.filter(
    (g) => g.date === selectedDay
  );

  return `
    <section class="schedule-page">
      <div class="schedule-header">
        <div>
          <h2>${E(season)} Schedule</h2>
          <p>League schedule and matchups</p>
        </div>

        <div class="schedule-view-tabs">
          <button class="${scheduleView === 'list' ? 'active' : ''}"
            data-schedule-view="list">List</button>

          <button class="${scheduleView === 'calendar' ? 'active' : ''}"
            data-schedule-view="calendar">Calendar</button>
        </div>
      </div>

      <div class="schedule-filters">
        <label>
          Team
          <select id="schedule-team-filter">
            <option value="all">All Teams</option>
            ${D.teams.map((t) => `
              <option value="${E(t.id)}"
                ${scheduleTeamFilter === t.id ? 'selected' : ''}>
                ${E(t.name)}
              </option>
            `).join('')}
          </select>
        </label>
      </div>

      ${
        scheduleView === 'list'
          ? `
            <div class="schedule-week-navigation">
              <button data-schedule-day="${scheduleGameDay - 1}"
                ${scheduleGameDay === 1 ? 'disabled' : ''}>
                &#8592; Previous
              </button>

              <h3>${E(selectedDay)}</h3>

              <button data-schedule-day="${scheduleGameDay + 1}"
                ${scheduleGameDay === gameDays.length ? 'disabled' : ''}>
                Next &#8594;
              </button>
            </div>

            <div class="schedule-day-games">
              ${
                dayGames.map(game).join('') ||
                '<p>No games scheduled for this day.</p>'
              }
            </div>
          `
          : renderScheduleCalendar(filteredGames)
      }
    </section>
  `;
};

pages.draft = () =>
  sec(
    season + ' Draft',
    table(
      ['Round', 'Pick', 'Team', 'Player', 'Position'],
      (D.draft || []).map((p) => [
        p.round,
        p.pick,
        E(p.team),
        E(p.player),
        E(p.position)
      ])
    )
  );