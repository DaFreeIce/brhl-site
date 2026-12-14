// Each row: [game number, home, away]
// After a game, add home score, away score, and 'OT' if needed: [1, 'PHI', 'T6', 4, 3, 'OT'],
const SCHEDULE_S1 = [
    [1,'PHI','T6'], [1,'NYR','T5'], [1,'MIN','FLA'],
    [2,'PHI','T5'], [2,'T6','FLA'], [2,'NYR','MIN'],
    [3,'PHI','FLA'], [3,'T5','MIN'], [3,'T6','NYR'],
    [4,'PHI','MIN'], [4,'FLA','NYR'], [4,'T5','T6'],
    [5,'PHI','NYR'], [5,'MIN','T6'], [5,'FLA','T5'],
    [6,'T6','PHI'], [6,'T5','NYR'], [6,'FLA','MIN'],
    [7,'T5','PHI'], [7,'FLA','T6'], [7,'MIN','NYR'],
    [8,'FLA','PHI'], [8,'MIN','T5'], [8,'NYR','T6'],
    [9,'MIN','PHI'], [9,'NYR','FLA'], [9,'T6','T5'],
    [10,'NYR','PHI'], [10,'T6','MIN'], [10,'T5','FLA'],
    [11,'PHI','T5'], [11,'T6','FLA'], [11,'NYR','MIN'],
    [12,'MIN','PHI'], [12,'FLA','NYR'], [12,'T5','T6'],
];

const TEAM_NAMES = {
    PHI: 'Philadelphia Flyers', 
    NYR: 'New York Rangers', 
    MIN: 'Minnesota Yeti',
    FLA: 'Florida Panthers', 
    T5: 'Team 5', 
    T6: 'Team 6',
};

// Finds each team by name, and adds any that season1.js doesn't have
const teamId = (code) => {
    const teams = SEASONS.S1.teams;
    let t = teams.find((x) => x.name === TEAM_NAMES[code]);
    if (!t) teams.push((t = { id: code.toLowerCase(), name: TEAM_NAMES[code], abbr: code, color: '#888888' }));
    return t.id;
};

SEASONS.S1.games = SCHEDULE_S1.map(([n, home, away, hs, as, ot]) => ({
    date: 'Game ' + String(n).padStart(2, '0'),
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
    return { round: Math.floor(i / 6) + 1, pick: i + 1, team, player, position };
});