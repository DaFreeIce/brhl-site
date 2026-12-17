const fs = require('fs');
const path = require('path');
const vm = require('vm');

module.exports = (req, res) => {
    try {
        const context = vm.createContext({
            console
        });

        const files = [
            'league.js',
            'season1.js',
            'schedule.js',
            'players.js'
        ];

        for (const file of files) {
            const filePath = path.join(
                process.cwd(),
                'data',
                file
            );

            const code = fs.readFileSync(filePath, 'utf8');

            vm.runInContext(code, context, {
                filename: file,
                timeout: 5000
            });
        }

        const season = req.query.season || 'S1';
        const data = vm.runInContext(
            `SEASONS[${JSON.stringify(season)}]`,
            context
        );

        if (!data) {
            return res.status(404).json({
                error: 'Season not found'
            });
        }

        return res.status(200).json({
            season,
            teams: data.teams,
            players: data.players,
            games: data.games,
            news: data.news,
            playoffs: data.playoffs,
            playoffGames: data.playoffGames,
            playoffBracket: data.playoffBracket,
            trades: data.trades,
            transactions: data.transactions,
            awards: data.awards,
            draft: data.draft
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            error: 'Could not load league data',
            details: error.message
        });
    }
};
