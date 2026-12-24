// The "game_results" table in Supabase
async function request(query, options = {}) {
    const key = process.env.SUPABASE_SECRET_KEY;

    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/game_results${query}`, {
        ...options,
        headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation,resolution=merge-duplicates'
        }
    });

    if (!res.ok) throw new Error(`Supabase returned status ${res.status}`);

    return res.json();
}

const { fix } = require('./team-ids');

module.exports = {
    list: async season => (await request(`?season=eq.${encodeURIComponent(season)}&order=created_at.asc`))
        .map(row => row.details?.goals
            ? { ...row, details: { ...row.details, goals: row.details.goals.map(g => ({ ...g, team: fix(g.team) })) } }
            : row),
    save: row => request('?on_conflict=game_id', { method: 'POST', body: JSON.stringify(row) }),
    remove: gameId => request(`?game_id=eq.${encodeURIComponent(gameId)}`, { method: 'DELETE' })
};
