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
        number: '',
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
        name: 'Subaru (@ferrara2019)',
        robloxUsername: 'ferrara2019',
        team: null,
        number: 'TBD',
        pos: 'TBD',
        role: 'LE',
        tier: 'Draftee',
        tierPoints: 0,
        ovr: 0,
        registrationStatus: 'Pending',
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