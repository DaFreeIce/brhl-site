// Each row: [game number, home, away]
// After a game, add home score, away score, and 'OT' or 'SO' if needed:
// [1, 'PHI', 'CHI', 4, 3, 'OT']

const SCHEDULE_S1 = [
    [1,'PHI','CHI', 2, 17], [1,'NYR','WPG', 4, 10], [1,'MIN','OMA'],
    [2,'PHI','WPG'], [2,'CHI','OMA'], [2,'NYR','MIN'],
    [3,'PHI','OMA'], [3,'WPG','MIN'], [3,'CHI','NYR'],
    [4,'PHI','MIN'], [4,'OMA','NYR'], [4,'WPG','CHI'],
    [5,'PHI','NYR'], [5,'MIN','CHI'], [5,'OMA','WPG'],
    [6,'CHI','PHI'], [6,'WPG','NYR'], [6,'OMA','MIN'],
    [7,'WPG','PHI'], [7,'OMA','CHI'], [7,'MIN','NYR'],
    [8,'OMA','PHI'], [8,'MIN','WPG'], [8,'NYR','CHI'],
    [9,'MIN','PHI'], [9,'NYR','OMA'], [9,'CHI','WPG'],
    [10,'NYR','PHI'], [10,'CHI','MIN'], [10,'WPG','OMA'],
    [11,'PHI','WPG'], [11,'CHI','OMA'], [11,'NYR','MIN'],
    [12,'MIN','PHI'], [12,'OMA','NYR'], [12,'WPG','CHI'],
];

// Calendar dates for each game day (YYYY-MM-DD).
// Leave dates as null until they are announced.
const GAME_DATES = {
    1: '2026-12-21',
    2: '2026-12-22',
    3: '2026-12-26',
    4: null,
    5: null,
    6: null,
    7: null,
    8: null,
    9: null,
    10: null,
    11: null,
    12: null,
};

// Start times for each team's game on each game day.
// Times are Eastern Time. Both teams in a matchup share the same time.
const GAME_TIMES = {
    PHI: {
        1: '5:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
    NYR: {
        1: '6:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
    MIN: {
        1: '7:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
    OMA: {
        1: '7:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
    WPG: {
        1: '6:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
    CHI: {
        1: '5:00 PM', 2: null, 3: null, 4: null,
        5: null, 6: null, 7: null, 8: null,
        9: null, 10: null, 11: null, 12: null,
    },
};

// Optional game details shown on a game's page after it is played.
// Key is the game id (S1-01, S1-02 ... in the order of the schedule above).
// S1-01: {
//   venue: 'BRHL Arena',
//   periods: [ { label: '1', away: 1, home: 0 }, { label: '2', away: 0, home: 2 } ],
//   shots: { away: 24, home: 30 },
//   goals: [ { period: '1', time: '12:44', team: 'CHI', scorer: 'Name', assists: ['A', 'B'] } ],
//   stars: ['Name 1', 'Name 2', 'Name 3'],
//   notes: 'Anything else worth mentioning.'
// }
const GAME_DETAILS = {};

const TEAM_NAMES = {
    PHI: 'Philadelphia Flyers',
    NYR: 'New York Rangers',
    MIN: 'Minnesota Yeti',
    OMA: 'Omaha Oreos',
    WPG: 'Winnipeg Jets',
    CHI: 'Chicago Blackhawks',
};

// Finds each team by name, and adds any that season1.js doesn't have.
const teamId = (code) => {
    const teams = SEASONS.S1.teams;
    let t = teams.find((x) => x.name === TEAM_NAMES[code]);

    if (!t) {
        teams.push((t = {
            id: code.toLowerCase(),
            name: TEAM_NAMES[code],
            abbr: code,
            color: '#888888'
        }));
    }

    return t.id;
};

const slotInDay = {};

SEASONS.S1.games = SCHEDULE_S1.map(([n, home, away, hs, as, ot], index) => {
    const slot = (slotInDay[n] = (slotInDay[n] ?? -1) + 1);
    const id = 'S1-' + String(index + 1).padStart(2, '0');

    return {
    id,
    time: GAME_TIMES[home]?.[n] || GAME_TIMES[away]?.[n] || null,
    details: GAME_DETAILS[id] || null,
    gameNumber: n,
    gameDay: 'Game ' + String(n).padStart(2, '0'),
    date: GAME_DATES[n],
    home: teamId(home),
    away: teamId(away),
    hs,
    as,
    status: hs === undefined
        ? 'Scheduled'
        : ot === 'SO'
            ? 'Final SO'
            : ot === 'OT'
                ? 'Final OT'
                : 'Final',
    };
});

// Draft picks: pick number: ['team', 'player', 'position']
const PICKS = {
    // 1: ['PHI', 'RobloxName', 'C'],
};

SEASONS.S1.draft = Array.from({ length: 30 }, (_, i) => {
    const [team = '', player = '', position = ''] = PICKS[i + 1] || [];

    return {
        round: Math.floor(i / 6) + 1,
        pick: i + 1,
        team,
        player,
        position
    };
});
