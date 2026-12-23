// GET: anyone can read results, or ?me=1 to check the signed-in person.
// POST (save or replace a result) and DELETE: owners, executives and the bot only.
const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/result-store');
const transactions = require('../lib/transaction-store');
const { getViewer, canEnterResults } = require('../lib/viewer');
const { applyTransactions } = require('../js/live-transactions');
const GameResults = require('../js/game-results');

const SIDES = ['home', 'away'];
const STATS = ['g', 'a', 'sog', 'hits', 'pim', 'plusMinus', 'ppg', 'minutes', 'sv', 'sa', 'ga'];

const fail = message => { throw { message }; };

// The extras shown on the game page. Anything odd is dropped.
const text = (v, max) => String(v ?? '').slice(0, max);
const whole = v => Math.max(0, Math.min(999, Math.round(Number(v) || 0)));

function cleanDetails(raw) {
    const d = raw && typeof raw === 'object' ? raw : {};
    const out = {};

    if (Array.isArray(d.periods)) {
        out.periods = d.periods.slice(0, 8).map(p => ({ label: text(p?.label, 6), away: whole(p?.away), home: whole(p?.home) }));
    }
    if (d.shots && typeof d.shots === 'object') out.shots = { home: whole(d.shots.home), away: whole(d.shots.away) };
    if (Array.isArray(d.goals)) {
        out.goals = d.goals.slice(0, 80).map(g => ({
            period: text(g?.period, 6), time: text(g?.time, 8), team: text(g?.team, 20), scorer: text(g?.scorer, 40),
            assists: (Array.isArray(g?.assists) ? g.assists : []).slice(0, 2).map(a => text(a, 40))
        }));
    }
    if (Array.isArray(d.stars)) out.stars = d.stars.slice(0, 3).map(s => text(s, 80));

    return out;
}

// Checks what the page sent and returns the row to store
function buildRow(season, body, who) {
    const games = [...season.games, ...(season.playoffGames || [])];
    const game = games.find(g => g.id === body.gameId) || fail('That game is not on the schedule.');
    const ending = String(body.ending || '');
    const home = Number(body.homeScore);
    const away = Number(body.awayScore);

    if (!GameResults.ENDINGS[ending]) fail('Choose how the game ended.');
    if (![home, away].every(n => Number.isInteger(n) && n >= 0 && n <= 99)) fail('Enter both final scores as whole numbers.');
    if (home === away) fail('A game can’t end tied.');
    if (ending === 'SO' && Math.abs(home - away) !== 1) fail('A shootout is decided by one goal.');

    const lines = [];

    for (const raw of ending === 'FF' ? [] : (Array.isArray(body.lines) ? body.lines.slice(0, 80) : [])) {
        const name = String(raw?.name || '').trim().slice(0, 40);
        if (!name) continue;
        if (!SIDES.includes(raw.side)) fail(`${name} needs a team.`);

        const line = {
            side: raw.side,
            role: raw.role === 'goalie' ? 'goalie' : 'skater',
            name,
            pos: String(raw.pos || '').slice(0, 20),
            create: raw.create === true
        };

        for (const key of STATS) {
            if (raw[key] === undefined || raw[key] === null || raw[key] === '') continue;
            const n = Number(raw[key]);
            if (!Number.isFinite(n) || Math.abs(n) > 999) fail(`${name} has an invalid ${key}.`);
            line[key] = n;
        }

        lines.push(line);
    }

    const result = { homeScore: home, awayScore: away, ending, lines };
    const finished = GameResults.finishLines(result);

    return {
        season: 'S1',
        game_id: game.id,
        home_score: home,
        away_score: away,
        ending,
        lines: finished,
        details: ending === 'FF' ? {} : { shots: GameResults.shotsOf(finished), ...cleanDetails(body.details) },
        submitted_by: who
    };
}

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
        if (req.method === 'GET' && !req.query.me) {
            return res.status(200).json({ results: await store.list('S1') });
        }

        const season = loadSeasons().S1;
        applyTransactions(season, await transactions.list('S1'));
        const viewer = await getViewer(req);
        const allowed = canEnterResults(season, viewer, req);

        if (req.method === 'GET') {
            return res.status(200).json({
                authenticated: Boolean(viewer),
                username: viewer?.username || null,
                allowed
            });
        }

        if (!['POST', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed' });
        if (!viewer && !allowed) return res.status(401).json({ error: 'Sign in with Roblox on the Account page first.' });
        if (!allowed) return res.status(403).json({ error: 'Only team owners and league executives can enter results.' });

        const body = req.body || {};

        if (req.method === 'DELETE') {
            await store.remove(String(body.gameId || req.query.game || ''));
            return res.status(200).json({ ok: true });
        }

        const [saved] = await store.save(buildRow(season, body, viewer?.username || 'Discord bot'));
        return res.status(200).json({ result: saved });

    } catch (error) {
        if (error && !(error instanceof Error) && error.message) {
            return res.status(400).json({ error: error.message });
        }

        console.error('Results error:', error);
        return res.status(500).json({ error: 'The results service failed.' });
    }
};
