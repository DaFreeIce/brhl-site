// Reads screenshots of the end-of-game screen and returns the same JSON the
// results form already understands. Only owners and executives can use it.
const { loadSeasons } = require('../lib/league-data');
const transactions = require('../lib/transaction-store');
const { getViewer, canEnterResults } = require('../lib/viewer');
const { applyTransactions } = require('../js/live-transactions');

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6';
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const fail = message => { throw { message }; };

const handleOf = p => (String(p.name).match(/\(@([^)]+)\)/) || [])[1] || p.robloxUsername || p.name;

function distance(a, b) {
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);

    for (let i = 1; i <= a.length; i++) {
        let prev = row[0];
        row[0] = i;

        for (let j = 1; j <= b.length; j++) {
            const keep = row[j];
            row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
            prev = keep;
        }
    }

    return row[b.length];
}

// Fixes small misreads ("0" for "O") by snapping to the one close name on the site
function snap(name, known) {
    const wanted = String(name || '').trim().toLowerCase();
    const exact = known.find(k => k.toLowerCase() === wanted);
    if (exact) return exact;

    const limit = wanted.length <= 5 ? 1 : 2;
    const close = known.map(k => [k, distance(wanted, k.toLowerCase())]).filter(([, d]) => d <= limit)
        .sort((a, b) => a[1] - b[1]);

    return close.length && (close.length === 1 || close[0][1] < close[1][1]) ? close[0][0] : name;
}

function prompt(home, away, rosters) {
    return `These screenshots show the end-of-game stats screen from a Roblox hockey game.

Away team: ${away.name} (${away.abbr})
Home team: ${home.name} (${home.abbr})

Players currently on each team (use these exact spellings when a name on screen is clearly one of them):
${away.abbr}: ${rosters.away.join(', ') || 'unknown'}
${home.abbr}: ${rosters.home.join(', ') || 'unknown'}

Read every player's stats and the final score, and reply with ONLY a JSON object in this shape:
{
  "ending": "REG" or "OT" or "SO",
  "away": { "team": "${away.abbr}", "score": 0,
    "skaters": [ { "username": "", "position": "F", "goals": 0, "assists": 0, "shots": 0, "hits": 0, "pim": 0, "plusMinus": 0, "ppg": 0, "toi": "mm:ss" } ],
    "goalies": [ { "username": "", "saves": 0, "shotsAgainst": 0, "goalsAgainst": 0, "minutes": 0 } ] },
  "home": { "team": "${home.abbr}", "score": 0, "skaters": [], "goalies": [] },
  "notes": []
}

Rules:
- Copy names exactly as shown, without team tags or emoji.
- Only include a stat if you can actually read it. Leave out anything hidden, cut off or unclear. Never guess a number.
- Put a player in "goalies" only if the screen shows them as a goalie or shows saves.
- Use the team names on screen to decide which team is home and which is away. If the screen doesn't say, assume the order above and add a note.
- Put anything you couldn't read, or any doubts, in "notes" as short sentences.
- No text before or after the JSON.`;
}

module.exports = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    try {
        if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
        if (!process.env.ANTHROPIC_API_KEY) fail('Screenshot reading isn’t set up yet. Add ANTHROPIC_API_KEY in Vercel.');

        const season = loadSeasons().S1;
        applyTransactions(season, await transactions.list('S1'));

        const viewer = await getViewer(req);
        if (!canEnterResults(season, viewer, req)) {
            return res.status(viewer ? 403 : 401).json({ error: viewer
                ? 'Only team owners and league executives can enter results.'
                : 'Sign in with Roblox on the Account page first.' });
        }

        const images = Array.isArray(req.body?.images) ? req.body.images : [];
        if (!images.length || images.length > 5) fail('Send between 1 and 5 screenshots.');
        if (!images.every(i => TYPES.includes(i?.mediaType) && typeof i.data === 'string')) fail('Those files aren’t images I can read.');

        const game = [...season.games, ...(season.playoffGames || [])].find(g => g.id === req.body.gameId)
            || fail('That game is not on the schedule.');
        const team = id => season.teams.find(t => t.id === id);
        const home = team(game.home);
        const away = team(game.away);
        const onTeam = id => season.players.filter(p => p.team === id).map(handleOf);

        const reply = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-api-key': process.env.ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: MODEL,
                max_tokens: 4000,
                messages: [{
                    role: 'user',
                    content: [
                        ...images.map(i => ({ type: 'image', source: { type: 'base64', media_type: i.mediaType, data: i.data } })),
                        { type: 'text', text: prompt(home, away, { home: onTeam(game.home), away: onTeam(game.away) }) }
                    ]
                }]
            }),
            signal: AbortSignal.timeout(55000)
        });

        if (!reply.ok) {
            console.error('Anthropic error', reply.status, await reply.text().catch(() => ''));
            fail(reply.status === 401 ? 'The Anthropic API key was rejected.' : `The screenshot reader failed (status ${reply.status}).`);
        }

        const text = ((await reply.json()).content || []).filter(b => b.type === 'text').map(b => b.text).join('');
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        let data;

        try {
            data = JSON.parse(text.slice(start, end + 1));
        } catch {
            fail('I couldn’t make sense of those screenshots. Try a clearer or larger one.');
        }

        // Snap misread names to people already on the site
        const known = season.players.filter(p => !p.alias).map(handleOf);
        let fixed = 0;

        for (const side of ['home', 'away']) {
            for (const list of ['skaters', 'goalies']) {
                for (const player of data[side]?.[list] || []) {
                    const better = snap(player.username, known);
                    if (better !== player.username) fixed++;
                    player.username = better;
                }
            }
        }

        const notes = Array.isArray(data.notes) ? data.notes.map(String).slice(0, 10) : [];
        if (fixed) notes.push(`${fixed} name${fixed === 1 ? ' was' : 's were'} corrected to match players already on the site.`);

        return res.status(200).json({ export: data, notes });

    } catch (error) {
        if (error && !(error instanceof Error) && error.message) return res.status(400).json({ error: error.message });

        console.error('Screenshot reader error:', error);
        return res.status(500).json({ error: 'The screenshot reader failed.' });
    }
};
