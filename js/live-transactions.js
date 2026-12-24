// Transactions recorded by the Discord bot, applied on top of the data files.
// Used by the website (in the browser) and by the API (on the server).
(function () {
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

    const findPlayer = (season, username) =>
        season.players.find(p => same(p.robloxUsername || p.name, username)) ||
        season.players.find(p => same(p.name, username));

    function applyTransactions(season, rows) {
        season.transactions = season.transactions || [];

        season.trades = season.trades || [];

        for (const row of rows) {
            const picks = [];

            // Imported players are added without a transaction entry
            if (row.type === 'Import') {
                for (const m of row.moves) {
                    if (findPlayer(season, m.username)) continue;
                    season.players.push({
                        name: m.username, discordUsername: m.discordUsername, team: m.toTeam,
                        pos: 'TBD', positions: [], tier: 'Starter', gp: 0, g: 0, a: 0
                    });
                }
                continue;
            }

            for (const move of row.moves) {
                if (move.pick) {
                    // "from" is the pick's original owner, as the Draft page expects
                    picks.push({ ...move.pick, to: move.toTeam });
                    continue;
                }

                let player = findPlayer(season, move.username);

                if (!player) {
                    player = {
                        name: move.username, robloxUsername: move.username,
                        pos: move.pos, team: null, gp: 0, g: 0, a: 0
                    };
                    season.players.push(player);
                }

                player.team = move.toTeam;
                player.retired = row.type === 'Retirement';

                if (row.type !== 'Trade') {
                    season.transactions.push({
                        date: row.date,
                        type: row.type,
                        playerUsername: move.username,
                        playerName: player.name,
                        details: row.details,
                        fromTeam: row.type === 'Signing' ? null : move.fromTeam,
                        toTeam: move.toTeam,
                        season: row.season
                    });
                }
            }

            if (row.type === 'Trade') {
                // A pick traded again replaces its earlier owner
                const moved = p => picks.some(n => n.season === p.season && n.round === p.round && n.from === p.from);
                for (const trade of season.trades) {
                    if (trade.picks) trade.picks = trade.picks.filter(p => !moved(p));
                }

                season.trades.push({
                    date: row.date,
                    details: row.details,
                    fromTeam: row.moves[0].fromTeam,
                    toTeam: row.moves[0].toTeam,
                    teams: [row.moves[0].fromTeam, row.moves[0].toTeam],
                    picks,
                    season: row.season
                });
            }
        }
    }

    // Roblox and Discord names saved by the bot
    function applyProfiles(season, rows) {
        for (const row of rows) {
            const player = findPlayer(season, row.player_key);
            if (!player) continue;

            if (row.discord_username) player.discordUsername = row.discord_username;
            if (row.roblox_username && !player.robloxUsername) player.robloxUsername = row.roblox_username;
        }
    }

    if (typeof module !== 'undefined') {
        module.exports = { applyTransactions, applyProfiles, findPlayer };
        return;
    }

    const get = url => fetch(url, { cache: 'no-store' })
        .then(res => res.ok ? res.json() : Promise.reject(new Error(`Status ${res.status}`)))
        .catch(error => { console.warn(`${url} unavailable:`, error.message); return null; });

    // Moves first, then games, so a traded player's games count for their new team
    Promise.all([get('/api/transactions'), get('/api/results'), get('/api/profiles')]).then(([moves, games, names]) => {
        if (moves) applyTransactions(SEASONS.S1, moves.transactions);
        if (names) applyProfiles(SEASONS.S1, names.profiles);

        window.RESULT_ROWS = games ? games.results : [];
        if (window.GameResults) GameResults.applyResults(SEASONS.S1, window.RESULT_ROWS);

        render();
    });
})();
