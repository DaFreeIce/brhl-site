const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/transaction-store');
const resultStore = require('../lib/result-store');
const profileStore = require('../lib/profile-store');
const { applyResults } = require('../js/game-results');
const { applyTransactions, applyProfiles } = require('../js/live-transactions');

module.exports = async (req, res) => {
    try {
        const season = req.query.season || 'S1';
        const data = loadSeasons()[season];

        if (!data) {
            return res.status(404).json({
                error: 'Season not found'
            });
        }

        // Scores and standings still load if the database is unreachable
        try {
            applyTransactions(data, await store.list(season));
            try {
                applyProfiles(data, await profileStore.list());
            } catch (error) {
                console.error('Profiles unavailable:', error.message);
            }
            applyResults(data, await resultStore.list(season));
        } catch (error) {
            console.error('Live transactions unavailable:', error.message);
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
