// Transactions recorded by the Discord bot, applied on top of the data files.
// Used by the website (in the browser) and by the API (on the server).
(function () {
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

    const findPlayer = (season, username) =>
        season.players.find(p => same(p.robloxUsername || p.name, username));

    function applyTransactions(season, rows) {
        season.transactions = season.transactions || [];

        for (const row of rows) {
            for (const move of row.moves) {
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

                season.transactions.push({
                    date: row.date,
                    type: row.type,
                    playerUsername: move.username,
                    playerName: player.name,
                    details: row.details,
                    fromTeam: move.fromTeam,
                    toTeam: move.toTeam,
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
