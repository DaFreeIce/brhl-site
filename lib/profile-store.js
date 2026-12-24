// The "player_profiles" table in Supabase
async function request(query, options = {}) {
    const key = process.env.SUPABASE_SECRET_KEY;

    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/player_profiles${query}`, {
        ...options,
        headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal,resolution=merge-duplicates'
        }
    });

    if (!res.ok) throw new Error(`Supabase returned status ${res.status}`);

    return options.method === 'POST' ? null : res.json();
}

module.exports = {
    // Discord IDs stay in the database; the website never sees them
    list: () => request('?select=player_key,roblox_username,discord_username&order=player_key.asc'),
    save: rows => request('?on_conflict=player_key', { method: 'POST', body: JSON.stringify(rows) })
};
