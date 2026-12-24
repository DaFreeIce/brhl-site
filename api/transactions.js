// GET: anyone can read. POST (record) and DELETE (undo): only the Discord bot.
const crypto = require('crypto');
const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/transaction-store');
const { applyTransactions, findPlayer } = require('../js/live-transactions');
const { fix } = require('../lib/team-ids');

const TYPES = { sign: 'Signing', release: 'Release', trade: 'Trade', retire: 'Retirement' };

function authorized(req) {
    const secret = process.env.BOT_SECRET;
    const sent = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from(`Bearer ${secret}`);

    return Boolean(secret) && sent.length === expected.length && crypto.timingSafeEqual(sent, expected);
}

const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th'];

// Who holds a pick now. "original" is the team it first belonged to.
function pickOwner(season, pickSeason, round, original) {
    const last = (season.trades || []).flatMap(t => t.picks || [])
        .filter(p => p.season === pickSeason && p.round === round && p.from === original)
        .at(-1);

    return last ? last.to : original;
}

// Each side sends any mix of players and picks, such as "S1R2" or "S2R1 min"
function buildTrade(season, { sides }) {
    const teamName = id => season.teams.find(t => t.id === id)?.name;

    if (!Array.isArray(sides) || sides.length !== 2 || !sides.every(s => teamName(s?.team))) {
        throw 'Choose two teams.';
    }
    if (sides[0].team === sides[1].team) throw 'Choose two different teams.';

    const moves = [];
    const seen = new Set();
    const received = [[], []];

    const add = (key, move, label, i) => {
        if (seen.has(key)) throw `${label} is listed twice.`;
        seen.add(key);
        moves.push(move);
        received[1 - i].push(label);
    };

    sides.forEach((side, i) => {
        const from = side.team;
        const to = sides[1 - i].team;
        const before = moves.length;

        for (const username of side.players || []) {
            const p = findPlayer(season, username);
            if (!p || p.team !== from) throw `${username} is not on the ${teamName(from)}.`;
            const id = p.robloxUsername || p.name;
            add(id.toLowerCase(), { username: id, fromTeam: from, toTeam: to, pos: p.pos }, p.name, i);
        }

        for (const text of String(side.picks || '').split(',').map(t => t.trim()).filter(Boolean)) {
            const match = text.match(/^s([12])\s*r([1-5])(?:\s+([a-z]{3}))?$/i);
            if (!match) throw `I couldn’t read the pick "${text}". Write it like S1R2, or S1R2 MIN for a pick that was originally Minnesota’s.`;

            const pickSeason = `S${match[1]}`;
            const round = Number(match[2]);
            const typed = (match[3] || '').toLowerCase();
            const original = typed ? (season.teams.find(t => t.id === fix(typed) || t.abbr.toLowerCase() === typed)?.id || typed) : from;

            if (!teamName(original)) throw `Unknown team in "${text}".`;

            const label = `${pickSeason} ${ORDINALS[round - 1]}-round pick` +
                (original === from ? '' : ` (originally ${teamName(original)})`);

            if (pickOwner(season, pickSeason, round, original) !== from) {
                throw `The ${teamName(from)} don’t own the ${label}.`;
            }

            add(`${pickSeason}-${round}-${original}`,
                { pick: { season: pickSeason, round, from: original }, fromTeam: from, toTeam: to }, label, i);
        }

        if (moves.length === before) throw `The ${teamName(from)} need to send at least one player or pick.`;
    });

    const summary = sides.map((s, i) => `${teamName(s.team)} receive: ${received[i].join(', ')}.`).join(' ');

    return { moves, summary };
}

// Players pulled from Discord. Anyone already on the website is skipped.
function buildImport(season, { players }) {
    if (!Array.isArray(players) || players.length > 1000) throw 'Invalid player list.';

    const moves = players
        .filter(p => typeof p?.username === 'string' && p.username.trim() && !findPlayer(season, p.username))
        .map(p => ({
            username: p.username.slice(0, 40),
            discordUsername: String(p.discordUsername || '').slice(0, 40),
            fromTeam: null,
            toTeam: season.teams.some(t => t.id === p.team) ? p.team : null
        }));

    if (!moves.length) throw 'Everyone is already on the website.';

    return moves;
}

// Checks a request against the current rosters. Throws a message for the bot to show.
function buildMoves(season, { action, player, team, position }) {
    const teamName = id => season.teams.find(t => t.id === id)?.name || id;
    const move = (p, username, toTeam) => ({
        username: p?.robloxUsername || p?.name || username,
        fromTeam: p?.team || null,
        toTeam,
        pos: p?.pos || position || 'TBD'
    });

    if (!TYPES[action]) throw 'Unknown transaction type.';
    if (!/^[A-Za-z0-9_]{3,20}$/.test(player || '') && !findPlayer(season, player)) {
        throw 'Enter a valid Roblox username.';
    }
    if (action === 'sign' && !season.teams.some(t => t.id === team)) {
        throw 'Unknown team.';
    }

    const p = findPlayer(season, player);

    if (action === 'sign') {
        if (p?.team && p.team !== team) {
            throw `${p.name} is already on the ${teamName(p.team)}. Release or trade them first.`;
        }

        // A player already on this team can have the signing recorded once
        const username = p?.robloxUsername || p?.name;
        if (p?.team && season.transactions.some(t =>
            t.type === 'Signing' && t.toTeam === team && t.playerUsername === username)) {
            throw `${p.name}’s signing is already on the website.`;
        }
        return [move(p, player, team)];
    }

    if (!p) throw `${player} is not in the player list.`;
    if (action === 'retire') return [move(p, player, null)];
    if (!p.team) throw `${p.name} is not on a team.`;

    return [move(p, player, null)];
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

        const body = { ...(req.body || {}) };
        if (body.team) body.team = fix(body.team);
        if (Array.isArray(body.sides)) body.sides = body.sides.map(s => ({ ...s, team: fix(s?.team) }));
        let moves;
        let details = String(body.details || '').slice(0, 500);

        try {
            if (body.action === 'import') {
                moves = buildImport(season, body);
                details = `Imported ${moves.length} players from Discord`;
            } else if (body.action === 'trade') {
                const trade = buildTrade(season, body);
                moves = trade.moves;
                details = [trade.summary, details].filter(Boolean).join(' ');
            } else {
                moves = buildMoves(season, body);
            }
        } catch (message) {
            if (typeof message !== 'string') throw message;
            return res.status(400).json({ error: message });
        }

        const [transaction] = await store.add({
            season: 'S1',
            date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }),
            type: body.action === 'import' ? 'Import' : TYPES[body.action],
            moves,
            details,
            posted_by: String(body.by || '').slice(0, 100)
        });

        return res.status(200).json({ transaction });

    } catch (error) {
        console.error('Transactions error:', error);
        return res.status(500).json({ error: 'The transaction service failed.' });
    }
};
