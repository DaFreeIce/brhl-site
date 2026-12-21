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

module.exports = {
    list: season => request(`?season=eq.${encodeURIComponent(season)}&order=id.asc`),
    add: row => request('', { method: 'POST', body: JSON.stringify(row) }),
    remove: id => request(`?id=eq.${Number(id)}`, { method: 'DELETE' })
};