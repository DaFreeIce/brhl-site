// GET: anyone can read each player's Roblox and Discord names.
// POST: owners, executives and the Discord bot save them.
const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/profile-store');
const transactions = require('../lib/transaction-store');
const { getViewer, canEnterResults } = require('../lib/viewer');
const { applyTransactions } = require('../js/live-transactions');

const text = (v, max) => String(v ?? '').trim().slice(0, max);

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
        if (req.method === 'GET') {
            const rows = await store.list();
            return res.status(200).json({ profiles: rows.map(r => ({
                player_key: r.player_key, roblox_username: r.roblox_username, discord_username: r.discord_username
            })) });
        }
        if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

        const season = loadSeasons().S1;
        applyTransactions(season, await transactions.list('S1'));

        const viewer = await getViewer(req);
        if (!canEnterResults(season, viewer, req)) {
            return res.status(viewer ? 403 : 401).json({ error: viewer
                ? 'Only team owners and league executives can change profiles.'
                : 'Not authorized. Check BOT_SECRET.' });
        }

        const list = Array.isArray(req.body?.profiles) ? req.body.profiles.slice(0, 300) : [];
        const rows = [];

        for (const p of list) {
            const key = text(p?.player, 40).toLowerCase();
            const roblox = text(p?.robloxUsername, 20);
            if (!key) continue;
            if (roblox && !/^[A-Za-z0-9_]{3,20}$/.test(roblox)) {
                return res.status(400).json({ error: `“${roblox}” isn’t a valid Roblox username.` });
            }

            // A field that isn't sent keeps its saved value
            rows.push({
                player_key: key,
                updated_at: new Date().toISOString(),
                ...(roblox ? { roblox_username: roblox } : {}),
                ...(p.discordUsername ? { discord_username: text(p.discordUsername, 40) } : {}),
                ...(p.discordId ? { discord_id: text(p.discordId, 30) } : {})
            });
        }

        if (!rows.length) return res.status(400).json({ error: 'There were no profiles to save.' });

        await store.save(rows);
        return res.status(200).json({ saved: rows.length });

    } catch (error) {
        console.error('Profiles error:', error);
        return res.status(500).json({ error: 'The profiles service failed.' });
    }
};
