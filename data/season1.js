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
    {
      id: 'ats',
      name: 'Alberta Storm',
      abbr: 'ATS',
      color: '#1b75bb',
      logo: 'images/alberta.png',
    },
    {
      id: 'chi',
      name: 'Chicago Blackhawks',
      abbr: 'CHI',
      color: '#cf0a2c',
      logo: 'images/chicago.png',
    },
  ],

  // ----- Games -----
  // Leave empty: schedule.js fills this in
  games: [],

  // ----- Players -----
  // { name: 'RobloxName', team: 'min', pos: 'F', gp: 0, g: 0, a: 0 }
  players: [
    {
      name: 'rocky',
      robloxUsername: '26271sil',
      team: 'phi',
      pos: 'F',
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'ilikeroblox',
      robloxUsername: 'ilikeroblox9751246',
      discordUsername: 'justanethan_',
      team: 'fla',
      pos: 'G',
      number: '1',
      positions: ['G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Schaefer',
      robloxUsername: 'jusuksoo',
      discordUsername: 'Kirill Kaprisov (chaser)',
      team: 'phi',
      pos: 'F',
      positions: ['F', 'D'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'RuttyCrew',
      robloxUsername: 'RuttyCrew',
      team: 'ats',
      pos: 'F',
      number: 12,
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'DC_Pattycake1092',
      robloxUsername: 'LFC_Pattycake1092',
      team: 'ats',
      pos: 'F',
      number: 33,
      positions: ['F', 'D'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Imthe6yourthe96969',
      robloxUsername: 'easytoknow8',
      team: 'min',
      pos: 'D',
      positions: ['D', 'G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'maxieshack',
      robloxUsername: 'maxieshack',
      team: null,
      pos: 'F',
      positions: ['F', 'D'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Icyy',
      robloxUsername: 'jxstkay1z',
      discordUsername: 'Deadsweaty',
      team: 'min',
      pos: 'F',
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'felyxthegoat',
      robloxUsername: 'felyxthegoat',
      team: 'ats',
      pos: 'F',
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Dark',
      robloxUsername: 'HeIlodarkness791',
      team: null,
      pos: 'F',
      positions: ['F', 'D', 'G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'TrojanVirus',
      robloxUsername: 'LVPhantom16',
      team: 'nyr',
      pos: 'F',
      number: 53,
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Subaru',
      robloxUsername: 'ferrara2019',
      discordUsername: 'coladabesto',
      team: 'phi',
      number: 4,
      pos: 'D',
      positions: ['D'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Ember',
      robloxUsername: 'Emberfox1203',
      team: 'fla',
      pos: 'F',
      positions: ['F', 'D'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'quik',
      robloxUsername: 'displaytfue',
      team: 'chi',
      pos: 'F',
      number: 97,
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Log4j',
      robloxUsername: 'Gotti_OTG',
      team: 'fla',
      pos: 'F',
      number: 69,
      positions: ['F'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'snowy',
      robloxUsername: 'fartpoopy5315',
      discordUsername: 'crepusculent',
      team: 'phi',
      pos: 'D',
      number: 27,
      positions: ['D', 'G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'JustinJefferson',
      robloxUsername: 'Officer_JayJeansAlt5',
      discordUsername: 'ImNotReal0355',
      team: 'min',
      pos: 'F',
      positions: ['F', 'D', 'G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'ice',
      robloxUsername: 'calraleighfan29',
      team: 'min',
      pos: 'G',
      positions: ['G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'NoBlEMaN2020',
      robloxUsername: 'NoBlEMaN2020',
      team: null,
      pos: 'F',
      positions: ['F', 'D', 'G'],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: '𝖘𝖒𝖎𝖑𝖊_9͓̽9͓̽9͓̽',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Silicon |CRHL Goat| Avs Captain',
      team: 'chi',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'rvr',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Rojo',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'RoFelix',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Retrospect♡',
      team: 'min',
      pos: 'TBD',
      positions: [],
      number: 18,
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'realm ✪',
      team: 'fla',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Qc_roussel',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'not_SAGE',
      team: 'ats',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'MrDrizzle',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Luigi',
      team: 'min',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Lanny',
      team: 'chi',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'jb_car',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Ichiss',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'frankie',
      team: 'fla',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Def',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'davin',
      team: 'nyr',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'DanishNoodle',
      team: 'nyr',
      pos: 'TBD',
      number: 16,
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Dan',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'bleb',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'BeatdownEnjoyer',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'alexv123',
      team: 'chi',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Alexander||OL||LB',
      team: 'min',
      pos: 'TBD',
      positions: [],
      number: 13,
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: '[£0¥∆£]',
      robloxUsername: 'xmoneyspreadx',
      discordUsername: 'xmoneyspreadx_57273',
      team: 'phi',
      pos: 'TBD',
      number: 11,
      positions: [],
      tier: 'Starter',
      status: 'Drafted',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'wisermatt',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'the_canadian_guy',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'taylee taylorson',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'shy',
      team: 'chi',
      pos: 'TBD',
      positions: [],
      number: 71,
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'Rugor',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'iuzisn',
      team: 'ats',
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    },
    {
      name: 'hooman.',
      team: null,
      pos: 'TBD',
      positions: [],
      tier: 'Starter',
      status: 'Draftee',
      gp: 0, g: 0, a: 0
    }
  ],

  // ----- News -----
  // { date: '2026-12-13', title: 'Headline', body: 'Story' }
  news: [],

  // ----- Playoffs -----
  // { round: 'Final', teams: 'MIN vs PHI', result: 'MIN wins 4-2' }
  playoffs: [],
  playoffGames: [],

  // Playoff bracket
  playoffBracket: {
    playIn: [
      { id: 'playin-1', higherSeed: 3, lowerSeed: 6, winner: null },
      { id: 'playin-2', higherSeed: 4, lowerSeed: 5, winner: null },
    ],
    semifinals: [
      { id: 'semifinal-1', topSeed: 1, opponent: null, winner: null },
      { id: 'semifinal-2', topSeed: 2, opponent: null, winner: null },
    ],
    final: {
      team1: null,
      team2: null,
      winner: null,
    },
  },

  // ----- Trades -----
  // { date: '2026-12-13', details: 'MIN send PlayerA to PHI for PlayerB' }
  // ----- Trades -----
  trades: [
    {
      date: '2026-12-19',
      fromTeam: 'nyr',
      toTeam: 'min',
      details: 'New York acquires Minnesota’s S1 4th-round pick and S2 1st-round pick. Minnesota acquires New York’s S1 2nd- and 5th-round picks and S2 3rd-round pick.',
      picks: [
        { season: 'S1', round: 4, from: 'min', to: 'nyr' },
        { season: 'S2', round: 1, from: 'min', to: 'nyr' },
        { season: 'S1', round: 2, from: 'nyr', to: 'min' },
        { season: 'S1', round: 5, from: 'nyr', to: 'min' },
        { season: 'S2', round: 3, from: 'nyr', to: 'min' }
      ]
    },
    {
      date: '2026-12-20',
      fromTeam: 'nyr',
      toTeam: 'phi',
      details: 'Philadelphia acquires New York’s S1 1st-round pick, S1 3rd-round pick, and S2 4th-round pick. New York acquires Philadelphia’s S1 2nd-round pick and S2 1st-round pick.',
      picks: [
        { season: 'S1', round: 1, from: 'nyr', to: 'phi' },
        { season: 'S1', round: 3, from: 'nyr', to: 'phi' },
        { season: 'S2', round: 4, from: 'nyr', to: 'phi' },
        { season: 'S1', round: 2, from: 'phi', to: 'nyr' },
        { season: 'S2', round: 1, from: 'phi', to: 'nyr' }
      ]
    }
  ],
  transactions: [
    {
      date: '2026-12-12',
      type: 'Owner Signing',
      playerUsername: 'ProbablyNotLX',
      playerName: 'Jon (@ProbablyNotLX)',
      details: 'Jon becomes the owner of the Philadelphia Flyers.',
      fromTeam: null,
      toTeam: 'phi',
      season: 'S1'
    },
    {
      date: '2026-12-12',
      type: 'Owner Signing',
      playerUsername: 'Zlawse',
      playerName: 'Optimus (@Zlawse)',
      details: 'Optimus becomes the owner of the New York Rangers.',
      fromTeam: null,
      toTeam: 'nyr',
      season: 'S1'
    },
    {
      date: '2026-12-12',
      type: 'Owner Signing',
      playerUsername: 'ever3sstt',
      playerName: 'ever3sstt (@ever3sstt)',
      details: 'ever3sstt becomes the owner of the Minnesota Yeti.',
      fromTeam: null,
      toTeam: 'min',
      season: 'S1'
    },
    {
      date: '2026-12-13',
      type: 'Owner Signing',
      playerUsername: 'Eeuhehuaiisjsj',
      playerName: 'Rougeity (@Eeuhehuaiisjsj)',
      details: 'Rougeity becomes the owner of the Florida Panthers.',
      fromTeam: null,
      toTeam: 'fla',
      season: 'S1'
    },
    {
      date: '2026-12-12',
      type: 'League Executive Signing',
      playerUsername: 'ProbablyNotLX',
      playerName: 'Jon (@ProbablyNotLX)',
      details: 'Jon joins the BRHL league executive team.',
      fromTeam: null,
      toTeam: null,
      season: 'S1'
    },
    {
      date: '2026-12-12',
      type: 'League Executive Signing',
      playerUsername: 'ferrara2019',
      playerName: 'Subaru (@ferrara2019)',
      details: 'Subaru joins the BRHL league executive team.',
      fromTeam: null,
      toTeam: null,
      season: 'S1'
    },
    {
      date: '2026-12-15',
      type: 'Owner Signing',
      playerUsername: 'loganstewara',
      playerName: 'Logan2Tecky (@loganstewara)',
      details: 'Logan2Tecky becomes the owner of the Alberta Storm.',
      fromTeam: null,
      toTeam: 'ats',
      season: 'S1'
    },
    {
      date: '2026-12-21',
      type: 'Owner Signing',
      playerUsername: 'Silicon |CRHL Goat| Avs Captain',
      playerName: 'Silicon |CRHL Goat| Avs Captain',
      details: 'Silicon becomes the owner of the Alberta Storm.',
      fromTeam: null,
      toTeam: 'ats',
      season: 'S1'
    },
    {
      date: '2026-12-15',
      type: 'Owner Signing',
      playerUsername: 'thekingoffire133211',
      playerName: 'Oliver (@thekingoffire133211)',
      details: 'Oliver becomes the owner of the Chicago Blackhawks.',
      fromTeam: null,
      toTeam: 'chi',
      season: 'S1'
    },
  ],

  // ----- Awards -----
  // { award: 'MVP', winner: 'RobloxName' }
  awards: [],
};