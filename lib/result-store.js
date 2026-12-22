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

module.exports = {
    list: season => request(`?season=eq.${encodeURIComponent(season)}&order=created_at.asc`),
    save: row => request('?on_conflict=game_id', { method: 'POST', body: JSON.stringify(row) }),
    remove: gameId => request(`?game_id=eq.${encodeURIComponent(gameId)}`, { method: 'DELETE' })
};
