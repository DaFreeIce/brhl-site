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

    if (typeof module !== 'undefined') {
        module.exports = { applyTransactions, findPlayer };
        return;
    }

    fetch('/api/transactions', { cache: 'no-store' })
        .then(res => res.ok ? res.json() : Promise.reject(new Error(`Status ${res.status}`)))
        .then(({ transactions }) => {
            applyTransactions(SEASONS.S1, transactions);
            render();
        })
        .catch(error => console.warn('Live transactions unavailable:', error.message));
})();
