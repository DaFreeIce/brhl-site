# BRHL website
Open `index.html` in a browser to see the site.

| To change | Edit |
| --- | --- |
| Teams, games, players, news, trades, awards | `data/season1.js` |
| Logo and champions history | `data/league.js` |
| Colors and layout | `css/styles.css` |
| What a tab shows | `js/pages.js` |
| Standings and stat tables | `js/tables.js` |
| Tab order, search, season dropdown | `js/app.js` |
| Header HTML | `index.html` |

**New season:** copy `data/season1.js` to `season2.js`, change `SEASONS.S1` to `SEASONS.S2`, and add its `<script>` line in `index.html` after season 1.

Team logos live in `images/`. Save the other two as `rangers.png` and `flyers.png` there.


## Update notes (schedule, game pages, stats, transactions, history)

**Game times and details** (`data/schedule.js`)
- `GAME_TIMES` holds start times per game day, in the order the games are listed, e.g. `1: ['7:30 PM', '8:00 PM', '8:30 PM']`. Leave `null` and the site shows "TBD".
- `GAME_DETAILS` is optional extra info shown on a game's page (line score, scoring summary, three stars). The key is the game id: `S1-01`, `S1-02`, and so on, in the order of the schedule list. There is an example in the file.
- Games open at `#game/S1-01`. This page is hidden from the menus and is only reached by clicking a game.

**Transactions** (`data/season1.js`, `transactions: []`)
Each entry: `{ date, type, playerName, details, fromTeam, toTeam, team, season }`.
The tab is chosen from the type text: contains "Sign" = Signings, "Release" = Releases, "Trade" = Trades, "Retire" = Retirements.

**Awards** (`data/season1.js`, `awards: []`)
Each entry: `{ award: 'Hart Trophy', winner: 'Player Name', team: 't1' }`. The BRHL Cup winner comes from the playoff bracket or from `HISTORY`.

**History** (`data/league.js`)
`HISTORY.push({ season: 'S1', champion: 't1', runnerUp: 't2', note: '' })` fills the Championships tab.

**Player stats**
- Regular season stats sit on the player (`gp`, `g`, `a`, `sog`, `hits`, `minutesPlayed` ...).
- Playoff stats sit in `playoffStats: { ... }` on the same player.
- `minutesPlayed` is total minutes. TOI is shown as the per-game average.
- A shootout loss counts as an OTL in all tables.

**Ratings:** every player is 70 OVR until `ovr` is set on the player.
