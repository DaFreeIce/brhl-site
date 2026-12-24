// The "transactions" table in Supabase
async function request(query, options = {}) {
    const key = process.env.SUPABASE_SECRET_KEY;

    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/transactions${query}`, {
        ...options,
        headers: {
            apikey: key,
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation'
        }
    });

    if (!res.ok) throw new Error(`Supabase returned status ${res.status}`);

    return res.json();
}

const { fixMove } = require('./team-ids');

module.exports = {
    list: async season => (await request(`?season=eq.${encodeURIComponent(season)}&order=id.asc`))
        .map(row => ({ ...row, moves: (typeof row.moves === 'string' ? JSON.parse(row.moves) : row.moves).map(fixMove) })),
    add: row => request('', { method: 'POST', body: JSON.stringify(row) }),
    remove: id => request(`?id=eq.${Number(id)}`, { method: 'DELETE' })
};