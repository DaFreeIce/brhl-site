const foPlayers = [
    // ----- Philadelphia Flyers -----
    {
        name: 'Jon (@ProbablyNotLX)',
        robloxUsername: 'ProbablyNotLX',
        team: 'phi',
        number: '46',
        pos: 'Winger/Center',
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0, 
        g: 0, 
        a: 0,
        ppg: 0,
        plusMinus: 0,
        pim: 0,
        sog: 0,

        playoffStats: {
            gp: 0,
            g: 0,
            a: 0,
            ppg: 0,
            plusMinus: 0,
            pim: 0,
            sog: 0
            },
    },

    // ----- New York Rangers -----
    {
        name: 'OptimusPrime (@Zlawse)',
        robloxUsername: 'Zlawse',
        team: 'nyr',
        number: '20',
        pos: 'Winger/Center',
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0, 
        g: 0, 
        a: 0,
        ppg: 0,
        plusMinus: 0,
        pim: 0,
        sog: 0,

        playoffStats: {
            gp: 0,
            g: 0,
            a: 0,
            ppg: 0,
            plusMinus: 0,
            pim: 0,
            sog: 0
            },
    },

    // ----- Minnesota Yeti -----
    {
        name: 'ever3sstt (@ever3sstt)',
        robloxUsername: 'ever3sstt',
        team: 'min',
        number: '',
        pos: 'G',
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0, 
        sv: 0, 
        sa: 0,
        w: 0,
        l: 0,
        otl: 0,
        ga: 0,
        minutesPlayed: 0,
        so: 0,

        playoffStats: {
            gp: 0,
            sv: 0,
            sa: 0,
            w: 0,
            l: 0,
            otl: 0,
            ga: 0,
            minutesPlayed: 0,
            so: 0
            },
    },

    // ----- Florida Panthers -----
    {
        name: 'Rougeity (@Eeuhehuaiisjsj)',
        robloxUsername: 'Eeuhehuaiisjsj',
        team: 'fla',
        number: '3',
        pos: 'Center/Winger/Defenseman',
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0, 
        g: 0, 
        a: 0,
        ppg: 0,
        plusMinus: 0,
        pim: 0,
        sog: 0,

        playoffStats: {
            gp: 0,
            g: 0,
            a: 0,
            ppg: 0,
            plusMinus: 0,
            pim: 0,
            sog: 0
            },
    },
    {
        name: 'Logan2Tecky (@loganstewara)',
        robloxUsername: 'loganstewara',
        team: 'ats',
        number: '1',
        pos: 'G',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0,
        sv: 0,
        sa: 0,
        w: 0,
        l: 0,
        otl: 0,
        ga: 0,
        minutesPlayed: 0,
        so: 0,

        playoffStats: {
            gp: 0,
            sv: 0,
            sa: 0,
            w: 0,
            l: 0,
            otl: 0,
            ga: 0,
            minutesPlayed: 0,
            so: 0
        },
    },
    {
        name: 'Oliver (@thekingoffire133211)',
        robloxUsername: 'thekingoffire133211',
        team: 'chi',
        number: '88',
        pos: 'G',
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0,
        sv: 0,
        sa: 0,
        w: 0,
        l: 0,
        otl: 0,
        ga: 0,
        minutesPlayed: 0,
        so: 0,

        playoffStats: {
            gp: 0,
            sv: 0,
            sa: 0,
            w: 0,
            l: 0,
            otl: 0,
            ga: 0,
            minutesPlayed: 0,
            so: 0
        },
    },

    // ----- Alberta Storm owner -----
    // Team is Chicago here because that is where Silicon is until the trade to
    // Alberta is recorded with /transaction trade.
    {
        name: 'Silicon |CRHL Goat| Avs Captain',
        team: 'chi',
        pos: 'TBD',
        positions: [],
        role: 'FO',
        tier: 'Starter',
        tierPoints: 1,
        ovr: 70,
        gp: 0, g: 0, a: 0, ppg: 0, plusMinus: 0, pim: 0, sog: 0,
        playoffStats: { gp: 0, g: 0, a: 0, ppg: 0, plusMinus: 0, pim: 0, sog: 0 },
    },
];

// Merge registration players and FO players.
// FO records take priority when usernames overlap.
SEASONS.S1.players = [
  ...new Map(
    [...SEASONS.S1.players, ...foPlayers].map((p) => [
      p.robloxUsername || p.name,
      p
    ])
  ).values()
];

// Free agents. Anyone already listed above keeps their existing entry.
const FREE_AGENTS = [
    'taylee taylorson',
    'the_canadian_guy',
    'wisermatt',
    'Y0b0sey0 (Steve)',
    '𝖘𝖒𝖎𝖑𝖊_9͓̽9͓̽9͓̽',
    'Rojo',
    'RoFelix',
    'Qc_roussel',
    'jb_car',
    'Ichiss',
    'DaBeaver',
    'busdriver2021',
    'Awesome_Austin',
    'Dan',
    'bleb',
    'BeatdownEnjoyer',
    'airshet',
    'Rugor',
    'hooman.',
];

for (const name of FREE_AGENTS) {
    if (SEASONS.S1.players.some((p) => p.name === name || p.robloxUsername === name)) continue;

    SEASONS.S1.players.push({
        name, team: null, pos: 'TBD', positions: [],
        tier: 'Starter', gp: 0, g: 0, a: 0
    });
}

// ----- New players and position changes -----
SEASONS.S1.players.push({
    name: 'V_Crowd', robloxUsername: 'V_Crowd', discordUsername: 'Railer-_-',
    team: 'nyr', pos: 'LD', positions: ['D'], tier: 'Starter', gp: 0, g: 0, a: 0
});

// Roblox username (or name) -> [position, group]
const POSITION_UPDATES = {
    davin: ['RD', 'D'],
    frankie: ['C', 'F'],
    loganstewara: ['LW/RW', 'F'],
    Gotti_OTG: ['LW/RW', 'F'],
    Zlawse: ['F/G', ['F', 'G']]
};

for (const player of SEASONS.S1.players) {
    const update = POSITION_UPDATES[player.robloxUsername] || POSITION_UPDATES[player.name];
    if (update) Object.assign(player, { pos: update[0], positions: [].concat(update[1]) });
}
