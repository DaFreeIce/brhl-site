// GET: anyone can read. POST (record) and DELETE (undo): only the Discord bot.
const crypto = require('crypto');
const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/transaction-store');
const { applyTransactions, findPlayer } = require('../js/live-transactions');

const TYPES = { sign: 'Signing', release: 'Release', trade: 'Trade', retire: 'Retirement' };

function authorized(req) {
    const secret = process.env.BOT_SECRET;
    const sent = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from(`Bearer ${secret}`);

    return Boolean(secret) && sent.length === expected.length && crypto.timingSafeEqual(sent, expected);
}

// Checks a request against the current rosters. Throws a message for the bot to show.
function buildMoves(season, { action, player, team, player2, position }) {
    const teamName = id => season.teams.find(t => t.id === id)?.name || id;
    const move = (p, username, toTeam) => ({
        username: p?.robloxUsername || p?.name || username,
        fromTeam: p?.team || null,
        toTeam,
        pos: p?.pos || position
    });

    if (!TYPES[action]) throw 'Unknown transaction type.';
    if (!/^[A-Za-z0-9_]{3,20}$/.test(player || '') && !findPlayer(season, player)) {
        throw 'Enter a valid Roblox username.';
    }
    if (['sign', 'trade'].includes(action) && !season.teams.some(t => t.id === team)) {
        throw 'Unknown team.';
    }

    const p = findPlayer(season, player);

    if (action === 'sign') {
        if (p?.team) throw `${p.name} is already on the ${teamName(p.team)}. Release or trade them first.`;
        if (!p && !['F', 'D', 'G'].includes(position)) {
            throw `${player} is a new player, so choose a position too.`;
        }
        return [move(p, player, team)];
    }

    if (!p) throw `${player} is not in the player list.`;
    if (action === 'retire') return [move(p, player, null)];
    if (!p.team) throw `${p.name} is not on a team.`;
    if (action === 'release') return [move(p, player, null)];

    if (p.team === team) throw `${p.name} is already on the ${teamName(team)}.`;

    const moves = [move(p, player, team)];

    if (player2) {
        const other = findPlayer(season, player2);
        if (!other || other.team !== team) throw `${player2} is not on the ${teamName(team)}.`;
        moves.push(move(other, player2, p.team));
    }

    return moves;
}

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
        if (req.method === 'GET') {
            return res.status(200).json({ transactions: await store.list('S1') });
        }

        if (!['POST', 'DELETE'].includes(req.method)) {
            return res.status(405).json({ error: 'Method not allowed' });
        }

        if (!authorized(req)) return res.status(401).json({ error: 'Not authorized. Check BOT_SECRET.' });

        const rows = await store.list('S1');

        if (req.method === 'DELETE') {
            const last = rows.at(-1);
            if (!last) return res.status(400).json({ error: 'There is nothing to undo.' });

            await store.remove(last.id);
            return res.status(200).json({ transaction: last });
        }

        const season = loadSeasons().S1;
        applyTransactions(season, rows);

        let moves;

        try {
            moves = buildMoves(season, req.body || {});
        } catch (message) {
            if (typeof message !== 'string') throw message;
            return res.status(400).json({ error: message });
        }

        const [transaction] = await store.add({
            season: 'S1',
            date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }),
            type: TYPES[req.body.action],
            moves,
            details: String(req.body.details || '').slice(0, 500),
            posted_by: String(req.body.by || '').slice(0, 100)
        });

        return res.status(200).json({ transaction });

    } catch (error) {
        console.error('Transactions error:', error);
        return res.status(500).json({ error: 'The transaction service failed.' });
    }
};
