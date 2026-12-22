// Player stats. Use each player's Roblox username (or their name if they have no username).
// Enter SEASON TOTALS, not single games. Change the numbers after each game and push.
// Leave out anything that is zero.

// Skaters (forwards and defensemen):
//   gp = games played, g = goals, a = assists, sog = shots on goal,
//   pim = penalty minutes, ppg = power play goals, plusMinus = plus/minus, hits = hits
//
// Goalies:
//   gp, w = wins, l = losses, otl = overtime losses, sv = saves, sa = shots against,
//   ga = goals against, so = shutouts, minutesPlayed = minutes in net

const PLAYER_STATS = {
    // 'RuttyCrew':      { gp: 1, g: 2, a: 1, sog: 5, pim: 2, plusMinus: 1 },
    // 'loganstewara':   { gp: 1, w: 1, sv: 18, sa: 20, ga: 2, minutesPlayed: 60 },
    'Zlawse': { gp: 1, w: 0, sv: 28, sa: 38, ga: 10, minutesPlayed: 60 },
    'frankie': { gp: 1, g: 0, a: 0, sog: 5, pim: 0, plusMinus: 0 },
    'davin': { gp: 1, g: 1, a: 0, sog: 6, pim: 0, plusMinus: 1 },
    '': { gp: 1, g: 2, a: 0, sog: 5, pim: 0, plusMinus: 1 },
    'Gotti': { gp: 1, g: 1, a: 2, sog: 6, plusMinus: 1 }
};

for (const player of SEASONS.S1.players) {
    const stats = PLAYER_STATS[player.robloxUsername] || PLAYER_STATS[player.name];
    if (stats) Object.assign(player, stats);
}
