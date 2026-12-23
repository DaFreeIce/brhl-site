// Game results: reading a game's JSON export, working out goalie decisions,
// and adding every saved game to the season totals.
// Used by the website (in the browser) and by the API (on the server).
(function () {
    const ENDINGS = { REG: 'Final', OT: 'Final OT', SO: 'Final SO', FF: 'Final' };
    const num = v => (Number.isFinite(+v) ? +v : 0);
    const flat = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9+/-]/g, '');

    // ----- Finding players -----

    // "Jon (@ProbablyNotLX)" can be found by "Jon" or "ProbablyNotLX"
    const names = p => [
        p.robloxUsername, p.name, p.discordUsername,
        (String(p.name).match(/\(@([^)]+)\)/) || [])[1]
    ].filter(Boolean).map(n => String(n).trim().toLowerCase());

    const lookup = (season, name) => {
        const wanted = String(name || '').trim().toLowerCase();
        if (!wanted) return null;

        const real = season.players.filter(p => !p.alias);
        return real.find(p => String(p.robloxUsername || '').toLowerCase() === wanted) ||
            real.find(p => names(p).includes(wanted)) || null;
    };

    // ----- Reading the export -----

    const FIELDS = {
        g: 'g', goals: 'g', goal: 'g',
        a: 'a', assists: 'a', assist: 'a',
        sog: 'sog', shots: 'sog', shotsongoal: 'sog', s: 'sog',
        hits: 'hits', hit: 'hits',
        pim: 'pim', penaltyminutes: 'pim', penaltyinminutes: 'pim',
        plusminus: 'plusMinus', '+/-': 'plusMinus', pm: 'plusMinus', '+-': 'plusMinus',
        ppg: 'ppg', powerplaygoals: 'ppg',
        toi: 'minutes', timeonice: 'minutes', minutes: 'minutes', minutesplayed: 'minutes', mins: 'minutes',
        sv: 'sv', saves: 'sv', save: 'sv',
        sa: 'sa', shotsagainst: 'sa',
        ga: 'ga', goalsagainst: 'ga',
        w: 'w', wins: 'w', l: 'l', losses: 'l', otl: 'otl', so: 'so', shutout: 'so', shutouts: 'so'
    };
    const NAME_KEYS = ['username', 'robloxusername', 'name', 'player', 'playername', 'displayname', 'user'];
    const POS_KEYS = ['position', 'pos', 'role', 'type'];

    // "12:30" -> 12.5 minutes
    const minutesOf = v => {
        if (typeof v === 'string' && v.includes(':')) {
            const [m, s] = v.split(':').map(Number);
            return (m || 0) + (s || 0) / 60;
        }
        return num(v);
    };

    function toLine(raw, side, groupRole, warnings) {
        if (!raw || typeof raw !== 'object') return null;

        const keys = Object.keys(raw);
        const pick = list => keys.find(k => list.includes(flat(k)));
        const nameKey = pick(NAME_KEYS);
        const name = nameKey ? String(raw[nameKey]).trim() : '';

        if (!name) {
            warnings.push('A player in the export has no name, so I skipped them.');
            return null;
        }

        const posKey = pick(POS_KEYS);
        const pos = posKey ? String(raw[posKey]).trim() : '';
        const stats = {};

        for (const k of keys) {
            const field = FIELDS[flat(k)];
            if (field && !(field in stats) && (typeof raw[k] === 'number' || typeof raw[k] === 'string')) {
                stats[field] = field === 'minutes' ? minutesOf(raw[k]) : num(raw[k]);
            }
        }

        const goalieWords = /^(g|goalie|goaltender|goalkeeper)$/i.test(pos);
        const role = groupRole || (goalieWords || 'sv' in stats || 'sa' in stats ? 'goalie' : 'skater');

        // A goalie's "shots" are the shots they faced
        if (role === 'goalie' && !('sa' in stats) && 'sog' in stats) {
            stats.sa = stats.sog;
            delete stats.sog;
        }
        if (role === 'goalie' && !('sa' in stats) && 'sv' in stats && 'ga' in stats) {
            stats.sa = stats.sv + stats.ga;
        }

        return { side, role, name, pos: pos || (role === 'goalie' ? 'G' : ''), ...stats };
    }

    const GROUP_KEYS = {
        goalies: 'goalie', goalie: 'goalie', goaltenders: 'goalie', goalkeepers: 'goalie',
        skaters: 'skater', forwards: 'skater', defense: 'skater', defensemen: 'skater', defence: 'skater'
    };

    function blockLines(block, side, warnings) {
        const lines = [];
        const add = (list, role) => {
            if (!Array.isArray(list)) return;
            for (const raw of list) {
                const line = toLine(raw, side, role, warnings);
                if (line) lines.push(line);
            }
        };

        for (const key of Object.keys(block)) {
            const k = flat(key);
            if (GROUP_KEYS[k]) add(block[key], GROUP_KEYS[k]);
            else if (['players', 'roster', 'stats', 'playerstats', 'lineup'].includes(k)) add(block[key], null);
        }

        return lines;
    }

    const teamWords = t => [t.id, t.abbr, t.name].filter(Boolean).map(flat);

    // ----- The hockey game's own export ({ game: {...}, meta: {...} }) -----

    const POSITIONS = { c: 'C', w: 'LW/RW', d: 'D', fwd: 'F', def: 'D', gk: 'G', g: 'G' };
    const star = (s, label) => {
        if (!s) return null;
        const line = s.shotsAgainst ? `${s.saves} saves` : `${num(s.goals)} G, ${num(s.assists)} A`;
        return `${s.username} (${line})`;
    };

    function parseNative(game, ctx) {
        const warnings = [];
        const exp = {
            home: { id: game.homeTeamId, abbr: game.homeAbbrev || game.homeTeam?.abbrev, name: game.homeName || game.homeTeam?.name },
            away: { id: game.awayTeamId, abbr: game.awayAbbrev || game.awayTeam?.abbrev, name: game.awayName || game.awayTeam?.name }
        };
        const is = (e, t) => t && [t.name, t.abbr, t.id].filter(Boolean).map(flat)
            .some(w => w && (w === flat(e.name) || w === flat(e.abbr)));

        // The export's home team might be this game's away team
        const swapped = is(exp.home, ctx.away) && !is(exp.home, ctx.home);
        const site = side => (swapped ? (side === 'home' ? 'away' : 'home') : side);

        if (!is(exp.home, swapped ? ctx.away : ctx.home) || !is(exp.away, swapped ? ctx.home : ctx.away)) {
            warnings.push(`The export is for ${exp.away.name} at ${exp.home.name}, which doesn’t match this game. Make sure it’s the right one.`);
        } else if (swapped) {
            warnings.push('The export lists the teams the other way round, so I swapped them.');
        }

        const sideOfLine = raw => {
            if (raw.teamId && raw.teamId === exp.home.id) return site('home');
            if (raw.teamId && raw.teamId === exp.away.id) return site('away');
            const t = flat(raw.teamAbbrev || raw.team);
            return t && (t === flat(exp.home.abbr) || t === flat(exp.home.name)) ? site('home') : site('away');
        };

        const lines = [];
        const addLine = (raw, role) => {
            const line = toLine({ ...raw, position: raw.detailedPosition || raw.position }, sideOfLine(raw), role, warnings);
            if (!line) return;
            line.pos = POSITIONS[flat(line.pos)] || line.pos;
            lines.push(line);
        };

        const skaters = ['forwards', 'defense', 'defensemen', 'skaters'].flatMap(k => Array.isArray(game[k]) ? game[k] : []);
        const goalies = Array.isArray(game.goalies) ? game.goalies : [];

        if (skaters.length || goalies.length) {
            skaters.forEach(s => addLine(s, 'skater'));
            goalies.forEach(g => addLine(g, 'goalie'));
        } else {
            (game.playerStats || []).forEach(p => addLine({ ...p, username: p.name }, /^g/i.test(p.position) ? 'goalie' : 'skater'));
        }

        if (!lines.length) warnings.push('I didn’t find any player stats in that export, only the score.');

        const score = { home: num(game.score?.home ?? game.teams?.home?.finalScore), away: num(game.score?.away ?? game.teams?.away?.finalScore) };
        const ending = /forfeit/i.test(game.how || '') ? 'FF'
            : game.shootout || game.ended === 'SO' ? 'SO' : game.ot || game.ended === 'OT' ? 'OT' : 'REG';

        // Extras for the game page
        const siteTeam = side => ctx[site(side)];
        const teamStat = (side, key) => game.teams?.[side]?.[key];
        const periods = [];
        const perHome = game.teams?.home?.goalsPerPeriod || {};
        const perAway = game.teams?.away?.goalsPerPeriod || {};

        for (const key of Object.keys(perHome)) {
            if (key === 'OT' && ending === 'REG') continue;
            const side = s => (site(s) === 'home' ? 'home' : 'away');
            periods.push({
                label: key.replace(/\D/g, '') || key,
                [side('away')]: num(perAway[key]),
                [side('home')]: num(perHome[key])
            });
        }

        const stars = ['first', 'second', 'third'].map(k => star(game.threeStars?.[k])).filter(Boolean);
        const goals = (game.goals || []).map(g => ({
            period: g.periodLabel || String(g.period),
            time: g.time,
            team: siteTeam(g.side || 'home')?.id,
            scorer: g.scorer,
            assists: [g.firstAssist, g.secondAssist].filter(Boolean)
        }));

        const details = { periods, goals, stars };
        const shotsHome = teamStat('home', 'shots');
        const shotsAway = teamStat('away', 'shots');
        if (shotsHome !== undefined && shotsAway !== undefined) {
            details.shots = { [site('home')]: num(shotsHome), [site('away')]: num(shotsAway) };
        }

        return { homeScore: score[swapped ? 'away' : 'home'], awayScore: score[swapped ? 'home' : 'away'], ending, lines, details, warnings };
    }

    // ctx: { home: team, away: team }.  Returns the form's starting values.
    function parseExport(input, ctx) {
        const warnings = [];
        const data = typeof input === 'string' ? JSON.parse(input) : input;
        if (!data || typeof data !== 'object') throw new Error('That is not a game export.');
        if (data.game && typeof data.game === 'object' && (data.game.homeTeamId || data.game.homeTeam)) return parseNative(data.game, ctx);

        const isBlock = v => v && typeof v === 'object' && !Array.isArray(v);
        let blocks = {};

        if (isBlock(data.home) && isBlock(data.away)) {
            blocks = { home: data.home, away: data.away };
        } else if (isBlock(data.homeTeam) && isBlock(data.awayTeam)) {
            blocks = { home: data.homeTeam, away: data.awayTeam };
        } else {
            const list = Array.isArray(data.teams) ? data.teams : Object.values(data.teams || {});
            if (list.length !== 2) throw new Error('I couldn’t find the two teams in that export.');

            const sideOf = b => {
                const id = flat(b.team?.name ?? b.team ?? b.name ?? b.abbr ?? b.abbreviation ?? b.id);
                if (b.isHome === true || flat(b.side) === 'home') return 'home';
                if (b.isHome === false || flat(b.side) === 'away') return 'away';
                if (id && teamWords(ctx.home).includes(id)) return 'home';
                if (id && teamWords(ctx.away).includes(id)) return 'away';
                return null;
            };

            const sides = list.map(sideOf);
            if (sides[0] && sides[1] && sides[0] !== sides[1]) {
                blocks = { [sides[0]]: list[0], [sides[1]]: list[1] };
            } else {
                warnings.push('The export doesn’t say which team is home, so I assumed the first team is away. Check the scores below.');
                blocks = { away: list[0], home: list[1] };
            }
        }

        const score = b => num(b.score ?? b.goals ?? b.finalScore ?? b.final ?? b.total);
        const scores = data.scores || {};
        const homeScore = data.homeScore ?? scores.home ?? score(blocks.home);
        const awayScore = data.awayScore ?? scores.away ?? score(blocks.away);

        // How the game ended
        const text = flat(data.ending ?? data.endedIn ?? data.result ?? data.finish ?? data.decidedIn ?? '');
        let ending = 'REG';
        if (data.shootout === true || /^(so|shootout)/.test(text)) ending = 'SO';
        else if (data.overtime === true || /^(ot|overtime)/.test(text)) ending = 'OT';
        else if (data.forfeit === true || /^(ff|forfeit)/.test(text)) ending = 'FF';

        const lines = [
            ...blockLines(blocks.away, 'away', warnings),
            ...blockLines(blocks.home, 'home', warnings)
        ];

        if (!lines.length) warnings.push('I didn’t find any player stats in that export, only the score.');

        return { homeScore: num(homeScore), awayScore: num(awayScore), ending, lines, warnings };
    }

    // ----- Goalie decisions -----

    // Adds wins, losses, shutouts and fills in what a one-goalie game implies.
    // Returns new lines; the ones passed in are not changed.
    function finishLines(result) {
        const lines = result.lines.map(l => ({ ...l }));
        const home = num(result.homeScore);
        const away = num(result.awayScore);
        const overtime = result.ending === 'OT' || result.ending === 'SO';
        const goalsOf = { home, away };

        for (const side of ['home', 'away']) {
            const other = side === 'home' ? 'away' : 'home';
            const goalies = lines.filter(l => l.side === side && l.role === 'goalie');
            if (!goalies.length) continue;

            // A shootout's extra goal is not a goal against the other goalie
            const against = goalsOf[other] - (result.ending === 'SO' && goalsOf[other] > goalsOf[side] ? 1 : 0);
            const won = goalsOf[side] > goalsOf[other];
            const lead = [...goalies].sort((a, b) => num(b.minutes) - num(a.minutes) || num(b.sa) - num(a.sa))[0];

            for (const g of goalies) {
                g.w = g.l = g.otl = g.so = 0;
                if (goalies.length === 1) {
                    if (g.ga === undefined) g.ga = against;
                    if (g.sa === undefined && g.sv !== undefined) g.sa = g.sv + g.ga;
                    if (g.sv === undefined && g.sa !== undefined) g.sv = Math.max(0, g.sa - g.ga);
                    if (!g.minutes) g.minutes = overtime ? 65 : 60;
                }
            }

            if (won) lead.w = 1;
            else if (overtime) lead.otl = 1;
            else lead.l = 1;

            if (goalies.length === 1 && num(goalies[0].ga) === 0) lead.so = 1;
        }

        return lines;
    }

    // Shots on goal for each team, from the lines
    function shotsOf(lines) {
        const sum = (side, role, key) => lines.filter(l => l.side === side && l.role === role)
            .reduce((n, l) => n + num(l[key]), 0);
        const pick = side => sum(side, 'skater', 'sog') || sum(side === 'home' ? 'away' : 'home', 'goalie', 'sa');

        return { home: pick('home'), away: pick('away') };
    }

    // ----- Adding games to the season -----

    const SKATER = ['g', 'a', 'sog', 'hits', 'pim', 'plusMinus', 'ppg'];
    const GOALIE = ['w', 'l', 'otl', 'sv', 'sa', 'ga', 'so'];

    function add(target, line) {
        target.gp = num(target.gp) + 1;
        if (line.minutes) target.minutesPlayed = num(target.minutesPlayed) + num(line.minutes);

        for (const key of line.role === 'goalie' ? GOALIE : SKATER) {
            if (line[key]) target[key] = num(target[key]) + num(line[key]);
        }
    }

    const groupOf = p => {
        const first = String(p.pos || '').split(/[\/,\s]+/).map(x => x.trim().toLowerCase())
            .map(x => ({ g: 'G', goalie: 'G', goaltender: 'G' })[x] || (x ? 'S' : null)).find(Boolean);
        return first === 'G' ? 'goalie' : 'skater';
    };

    function applyResults(season, rows) {
        const aliases = new Map();

        for (const row of rows) {
            const regular = season.games.find(g => g.id === row.game_id);
            const game = regular || (season.playoffGames || []).find(g => g.id === row.game_id);
            if (!game) continue;

            game.hs = row.home_score;
            game.as = row.away_score;
            game.status = ENDINGS[row.ending] || 'Final';
            game.details = { ...(game.details || {}), ...(row.details || {}) };
            if (row.ending === 'FF') game.details.notes = 'Forfeit';

            for (const line of row.lines || []) {
                let p = lookup(season, line.name);

                if (!p) {
                    if (!line.create) continue;
                    p = {
                        name: line.name, team: null, pos: line.role === 'goalie' ? 'G' : (line.pos || 'TBD'),
                        positions: [], tier: 'Starter', gp: 0, g: 0, a: 0
                    };
                    if (/^[A-Za-z0-9_]{3,20}$/.test(line.name)) p.robloxUsername = line.name;
                    season.players.push(p);
                }

                const own = groupOf(p) === line.role;
                let target = p;

                if (!own) {
                    // A skater who played goal (or the other way round) gets a second entry
                    const key = `${(p.robloxUsername || p.name).toLowerCase()}|${line.role}`;
                    if (!aliases.has(key)) {
                        const alias = {
                            name: p.name, robloxUsername: p.robloxUsername, discordUsername: p.discordUsername,
                            number: p.number, team: p.team, tier: p.tier, ovr: p.ovr, alias: true,
                            pos: line.role === 'goalie' ? 'G' : 'F', positions: [line.role === 'goalie' ? 'G' : 'F'],
                            gp: 0, playoffStats: {}
                        };
                        aliases.set(key, alias);
                        season.players.push(alias);
                    }
                    target = aliases.get(key);
                }

                if (!regular) target = target.playoffStats = target.playoffStats || {};
                add(target, line);
            }
        }
    }

    const api = { ENDINGS, lookup, parseExport, finishLines, shotsOf, applyResults };

    if (typeof module !== 'undefined') module.exports = api;
    else window.GameResults = api;
})();
