// Omaha and Winnipeg used other ids before their rename. Anything saved with an old id
// is read as the new one, so old transactions and results keep working.
const LEGACY = { fla: 'oma', ats: 'wpg' };

const fix = id => LEGACY[id] || id;

const fixMove = move => ({
    ...move,
    ...(move.fromTeam !== undefined ? { fromTeam: fix(move.fromTeam) } : {}),
    ...(move.toTeam !== undefined ? { toTeam: fix(move.toTeam) } : {}),
    ...(move.pick ? { pick: { ...move.pick, from: fix(move.pick.from) } } : {})
});

module.exports = { fix, fixMove };
