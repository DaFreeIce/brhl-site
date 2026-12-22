// Who is signed in, and whether they may enter game results.
const crypto = require('crypto');
const { getCookie } = require('./roblox-auth');

async function getViewer(req) {
    const token = getCookie(req, 'brhl_session');
    if (!token) return null;

    const base = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    const headers = { apikey: key, Authorization: `Bearer ${key}` };
    const hash = crypto.createHash('sha256').update(token).digest('hex');

    const sessions = await fetch(
        `${base}/rest/v1/account_sessions?token_hash=eq.${hash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=player_id&limit=1`,
        { headers }
    ).then(r => r.ok ? r.json() : Promise.reject(new Error('Could not check login session.')));

    if (!sessions.length) return null;

    const accounts = await fetch(
        `${base}/rest/v1/roblox_accounts?player_id=eq.${encodeURIComponent(sessions[0].player_id)}&select=username&limit=1`,
        { headers }
    ).then(r => r.ok ? r.json() : Promise.reject(new Error('Could not retrieve Roblox account.')));

    return accounts[0] || null;
}

const handle = p => String((String(p.name).match(/\(@([^)]+)\)/) || [])[1] || p.robloxUsername || p.name).toLowerCase();

// Team owners, league executives, anyone named in RESULTS_ADMINS, or the Discord bot
function canEnterResults(season, viewer, req) {
    const secret = process.env.BOT_SECRET;
    const sent = Buffer.from(req.headers.authorization || '');
    const expected = Buffer.from(`Bearer ${secret}`);

    if (secret && sent.length === expected.length && crypto.timingSafeEqual(sent, expected)) return true;
    if (!viewer) return false;

    const user = String(viewer.username).toLowerCase();
    const admins = String(process.env.RESULTS_ADMINS || '').toLowerCase().split(',').map(s => s.trim());

    return admins.includes(user) ||
        season.players.some(p => p.role === 'FO' && handle(p) === user) ||
        (season.transactions || []).some(t =>
            t.type === 'League Executive Signing' && String(t.playerUsername).toLowerCase() === user);
}

module.exports = { getViewer, canEnterResults };
