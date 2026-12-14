// ============================================
// Season 1 data
// ============================================
// Game status: 'Scheduled', 'Final' or 'Final OT'
// Dates: 'YYYY-MM-DD'
// Skaters (pos 'F' or 'D') use g and a
// Goalies (pos 'G') use sv (saves) and sa (shots against)

SEASONS.S1 = {
  // ----- Teams -----
  teams: [
    {
      id: 'nyr',
      name: 'New York Rangers',
      abbr: 'NYR',
      color: '#0038a8',
      logo: 'images/rangers.png',
    },
    {
      id: 'phi',
      name: 'Philadelphia Flyers',
      abbr: 'PHI',
      color: '#f74902',
      logo: 'images/flyers.png',
    },
    {
      id: 'min',
      name: 'Minnesota Yeti',
      abbr: 'MIN',
      color: '#6aace4',
      logo: 'images/yeti.png',
    },
    {
      id: 'fla',
      name: 'Florida Panthers',
      abbr: 'FLA',
      color: '#c8102e',
      logo: 'images/panthers.png',
    },
  ],

  // ----- Games -----
  // Leave empty: schedule.js fills this in
  games: [],

  // ----- Players -----
  // { name: 'RobloxName', team: 'min', pos: 'F', gp: 0, g: 0, a: 0 }
  players: [],

  // ----- News -----
  // { date: '2026-12-13', title: 'Headline', body: 'Story' }
  news: [],

  // ----- Playoffs -----
  // { round: 'Final', teams: 'MIN vs PHI', result: 'MIN wins 4-2' }
  playoffs: [],

  // ----- Trades -----
  // { date: '2026-12-13', details: 'MIN send PlayerA to PHI for PlayerB' }
  trades: [],
  transactions: [],

  // ----- Awards -----
  // { award: 'MVP', winner: 'RobloxName' }
  awards: [],
};