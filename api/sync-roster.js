const crypto = require('crypto');
const vm = require('vm');
const { loadSeasons } = require('../lib/league-data');
const store = require('../lib/transaction-store');
const { applyTransactions, findPlayer } = require('../js/live-transactions');

const OWNER = process.env.GITHUB_OWNER || 'DaFreeIce';
const REPO = process.env.GITHUB_REPO || 'brhl-site';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const FILE_PATH = process.env.GITHUB_FILE_PATH || 'data/season1.js';

function authorized(req) {
    const expected = `Bearer ${process.env.BOT_SECRET}`;
    const supplied = req.headers.authorization || '';

    if (!process.env.BOT_SECRET || supplied.length !== expected.length) {
        return false;
    }

    return crypto.timingSafeEqual(
        Buffer.from(supplied),
        Buffer.from(expected)
    );
}

function findMatching(source, start, opening, closing) {
    let depth = 0;
    let quote = null;
    let lineComment = false;
    let blockComment = false;

    for (let i = start; i < source.length; i++) {
        const char = source[i];
        const next = source[i + 1];

        if (lineComment) {
            if (char === '\n') lineComment = false;
            continue;
        }

        if (blockComment) {
            if (char === '*' && next === '/') {
                blockComment = false;
                i++;
            }
            continue;
        }

        if (quote) {
            if (char === '\\') {
                i++;
                continue;
            }

            if (char === quote) quote = null;
            continue;
        }

        if (char === '/' && next === '/') {
            lineComment = true;
            i++;
            continue;
        }

        if (char === '/' && next === '*') {
            blockComment = true;
            i++;
            continue;
        }

        if (char === "'" || char === '"' || char === '`') {
            quote = char;
            continue;
        }

        if (char === opening) depth++;

        if (char === closing) {
            depth--;

            if (depth === 0) return i;
        }
    }

    throw new Error(`Could not find matching ${closing}.`);
}

function getPlayerObjects(source) {
    const match = /\bplayers\s*:\s*\[/.exec(source);

    if (!match) {
        throw new Error('Could not find the players array in season1.js.');
    }

    const arrayStart = source.indexOf('[', match.index);
    const arrayEnd = findMatching(source, arrayStart, '[', ']');

    const players = [];
    let i = arrayStart + 1;

    while (i < arrayEnd) {
        if (/\s|,/.test(source[i])) {
            i++;
            continue;
        }

        if (source[i] === '/' && source[i + 1] === '/') {
            while (i < arrayEnd && source[i] !== '\n') i++;
            continue;
        }

        if (source[i] === '/' && source[i + 1] === '*') {
            i += 2;

            while (i < arrayEnd && !(source[i] === '*' && source[i + 1] === '/')) {
                i++;
            }

            i += 2;
            continue;
        }

        if (source[i] !== '{') {
            throw new Error('Unexpected content inside the players array.');
        }

        const end = findMatching(source, i, '{', '}');

        players.push({
            start: i,
            end: end + 1,
            source: source.slice(i, end + 1)
        });

        i = end + 1;
    }

    return players;
}

function updatePlayerTeams(source, season) {
    const records = getPlayerObjects(source);
    const replacements = [];
    const sourcePlayers = new Set();

    for (const record of records) {
        let player;

        try {
            player = vm.runInNewContext(`(${record.source})`, {}, {
                timeout: 100
            });
        } catch {
            throw new Error('Could not safely read a player record in season1.js.');
        }

        const username = String(
            player.robloxUsername || player.name || ''
        ).trim().toLowerCase();

        if (!username) continue;

        sourcePlayers.add(username);

        const livePlayer = findPlayer(season, username);

        if (!livePlayer) continue;

        const teamMatch = /(\bteam\s*:\s*)(null|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")/.exec(record.source);

        if (!teamMatch) {
            throw new Error(`Could not locate the team property for ${username}.`);
        }

        const currentTeam = player.team ?? null;
        const newTeam = livePlayer.team ?? null;

        if (currentTeam === newTeam) continue;

        const originalValue = teamMatch[2];
        let replacementValue;

        if (newTeam === null) {
            replacementValue = 'null';
        } else {
            const quote = originalValue.startsWith('"') ? '"' : "'";
            const escaped = String(newTeam).replace(/\\/g, '\\\\').replace(
                new RegExp(quote, 'g'),
                `\\${quote}`
            );

            replacementValue = `${quote}${escaped}${quote}`;
        }

        const updatedObject =
            record.source.slice(0, teamMatch.index) +
            teamMatch[1] +
            replacementValue +
            record.source.slice(teamMatch.index + teamMatch[0].length);

        replacements.push({
            start: record.start,
            end: record.end,
            value: updatedObject
        });
    }

    let updatedSource = source;

    for (const replacement of replacements.reverse()) {
        updatedSource =
            updatedSource.slice(0, replacement.start) +
            replacement.value +
            updatedSource.slice(replacement.end);
    }

    const unmatched = season.players
        .filter(player => {
            const username = String(
                player.robloxUsername || player.name || ''
            ).trim().toLowerCase();

            return username && !sourcePlayers.has(username);
        })
        .map(player => player.robloxUsername || player.name);

    return {
        source: updatedSource,
        changed: replacements.length,
        unchanged: records.length - replacements.length,
        unmatched
    };
}

async function githubRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
            'X-GitHub-Api-Version': '2022-11-28',
            ...options.headers
        },
        signal: AbortSignal.timeout(20000)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || `GitHub returned status ${response.status}.`);
    }

    return data;
}

module.exports = async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed.' });
    }

    if (!authorized(req)) {
        return res.status(401).json({ error: 'Unauthorized.' });
    }

    if (!process.env.GITHUB_TOKEN) {
        return res.status(500).json({ error: 'GITHUB_TOKEN is not configured.' });
    }

    try {
        const seasons = loadSeasons();
        const season = seasons.S1;

        if (!season) {
            throw new Error('Season 1 could not be loaded.');
        }

        // Old transactions may still use a team's earlier id. Only translate an id
        // the season no longer has, so ids that exist are never changed.
        const teamAliases = {
            fla: 'oma',
            ats: 'wpg'
        };

        const knownTeams = new Set(season.teams.map(team => team.id));

        const normalizeTeam = team => {
            if (!team || knownTeams.has(team)) return team;

            return knownTeams.has(teamAliases[team]) ? teamAliases[team] : team;
        };

        let rows = await store.list('S1');

        rows = rows.map(row => {
            const moves = typeof row.moves === 'string'
                ? JSON.parse(row.moves)
                : row.moves;

            return {
                ...row,
                moves: moves.map(move => ({
                    ...move,
                    fromTeam: normalizeTeam(move.fromTeam),
                    toTeam: normalizeTeam(move.toTeam),
                    pick: move.pick
                        ? {
                            ...move.pick,
                            from: normalizeTeam(move.pick.from),
                            to: normalizeTeam(move.pick.to)
                        }
                        : move.pick
                }))
            };
        });

        applyTransactions(season, rows);

        const apiUrl = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`;

        const file = await githubRequest(
            `${apiUrl}?ref=${encodeURIComponent(BRANCH)}`
        );

        const originalSource = Buffer.from(file.content, 'base64').toString('utf8');

        const result = updatePlayerTeams(originalSource, season);

        if (result.changed === 0) {
            return res.status(200).json({
                success: true,
                changed: 0,
                unchanged: result.unchanged,
                unmatched: result.unmatched,
                committed: false
            });
        }

        const commit = await githubRequest(apiUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: `Sync Season 1 roster (${result.changed} team updates)`,
                content: Buffer.from(result.source, 'utf8').toString('base64'),
                sha: file.sha,
                branch: BRANCH
            })
        });

        return res.status(200).json({
            success: true,
            changed: result.changed,
            unchanged: result.unchanged,
            unmatched: result.unmatched,
            committed: true,
            commitUrl: commit.commit.html_url,
            commitSha: commit.commit.sha
        });
    } catch (error) {
        console.error('Roster sync failed:', error);

        return res.status(500).json({
            error: error.message || 'Roster synchronization failed.'
        });
    }
};
