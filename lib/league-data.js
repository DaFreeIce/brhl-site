const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Runs the data files and returns every season
function loadSeasons() {
    const context = vm.createContext({ console });

    for (const file of ['league.js', 'season1.js', 'schedule.js', 'players.js', 'stats.js']) {
        const code = fs.readFileSync(path.join(process.cwd(), 'data', file), 'utf8');
        vm.runInContext(code, context, { filename: file, timeout: 5000 });
    }

    return vm.runInContext('SEASONS', context);
}

module.exports = { loadSeasons };