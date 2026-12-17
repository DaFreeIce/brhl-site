// Each row: [game number, home, away]
// After a game, add home score, away score, and 'OT' or 'SO' if needed:
// [1, 'PHI', 'CHI', 4, 3, 'OT']

const SCHEDULE_S1 = [
    [1,'PHI','CHI'], [1,'NYR','ATS'], [1,'MIN','FLA'],
    [2,'PHI','ATS'], [2,'CHI','FLA'], [2,'NYR','MIN'],
    [3,'PHI','FLA'], [3,'ATS','MIN'], [3,'CHI','NYR'],
    [4,'PHI','MIN'], [4,'FLA','NYR'], [4,'ATS','CHI'],
    [5,'PHI','NYR'], [5,'MIN','CHI'], [5,'FLA','ATS'],
    [6,'CHI','PHI'], [6,'ATS','NYR'], [6,'FLA','MIN'],
    [7,'ATS','PHI'], [7,'FLA','CHI'], [7,'MIN','NYR'],
    [8,'FLA','PHI'], [8,'MIN','ATS'], [8,'NYR','CHI'],
    [9,'MIN','PHI'], [9,'NYR','FLA'], [9,'CHI','ATS'],
    [10,'NYR','PHI'], [10,'CHI','MIN'], [10,'ATS','FLA'],
    [11,'PHI','ATS'], [11,'CHI','FLA'], [11,'NYR','MIN'],
    [12,'MIN','PHI'], [12,'FLA','NYR'], [12,'ATS','CHI'],
];

// Calendar dates for each game day (YYYY-MM-DD).
// Leave dates as null until they are announced.
const GAME_DATES = {
    1: '2026-12-22',
    2: '2026-12-23',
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

const TEAM_NAMES = {
    PHI: 'Philadelphia Flyers',
    NYR: 'New York Rangers',
    MIN: 'Minnesota Yeti',
    FLA: 'Florida Panthers',
    ATS: 'Alberta Storm',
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

SEASONS.S1.games = SCHEDULE_S1.map(([n, home, away, hs, as, ot]) => ({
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
}));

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
