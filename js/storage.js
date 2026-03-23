// ========== STORAGE MODULE ==========
// Handles Save/Load game state via localStorage

const Storage = {
    SAVE_KEY: 'monopoly_saves',

    getSaves() {
        const data = localStorage.getItem(this.SAVE_KEY);
        return data ? JSON.parse(data) : {};
    },

    saveGame(name, gameState) {
        const saves = this.getSaves();
        saves[name] = {
            state: gameState,
            date: new Date().toISOString(),
            players: gameState.players.map(p => p.name)
        };
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(saves));
        return true;
    },

    loadGame(name) {
        const saves = this.getSaves();
        if (saves[name]) {
            return saves[name].state;
        }
        return null;
    },

    deleteSave(name) {
        const saves = this.getSaves();
        delete saves[name];
        localStorage.setItem(this.SAVE_KEY, JSON.stringify(saves));
    },

    listSaves() {
        const saves = this.getSaves();
        return Object.entries(saves).map(([name, data]) => ({
            name,
            date: data.date,
            players: data.players
        })).sort((a, b) => new Date(b.date) - new Date(a.date));
    },

    // Settings
    getSettings() {
        const data = localStorage.getItem('monopoly_settings');
        return data ? JSON.parse(data) : {
            sound: true,
            animations: true,
            speed: 'normal'
        };
    },

    saveSettings(settings) {
        localStorage.setItem('monopoly_settings', JSON.stringify(settings));
    }
};
