// ========== MAIN MODULE ==========
// App entry point: screen management, event bindings

const App = {
    currentGame: null,
    playerCount: 3,
    startingMoney: 1500,

    async init() {
        this.bindMenuEvents();
        this.bindNewGameEvents();
        this.bindSettingsEvents();
        this.bindGameEvents();
        this.loadSettings();

        // Initialize board data
        await Board.init();

        // Generate player name inputs
        UI.renderPlayerNameInputs(this.playerCount);

        console.log('🎲 Monopoly initialized!');
    },

    // ---- Screen Navigation ----
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const target = document.getElementById(screenId);
        if (target) target.classList.add('active');
    },

    // ---- Menu Events ----
    bindMenuEvents() {
        document.getElementById('btn-new-game').addEventListener('click', () => {
            this.showScreen('new-game-screen');
        });

        document.getElementById('btn-load-game').addEventListener('click', () => {
            this.showLoadScreen();
        });

        document.getElementById('btn-save-game').addEventListener('click', () => {
            if (this.currentGame) {
                this.saveCurrentGame();
            }
        });

        document.getElementById('btn-settings').addEventListener('click', () => {
            this.showScreen('settings-screen');
        });

        document.getElementById('btn-exit').addEventListener('click', () => {
            UI.showModal('Exit', 'Are you sure you want to exit?', [], [
                { text: 'Yes', type: 'danger', action: () => window.close() },
                { text: 'Cancel', type: 'secondary', action: () => {} }
            ]);
        });
    },

    // ---- New Game Events ----
    bindNewGameEvents() {
        // Player count
        document.querySelectorAll('.count-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.count-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.playerCount = parseInt(btn.dataset.count);
                UI.renderPlayerNameInputs(this.playerCount);
            });
        });

        // Starting money
        document.querySelectorAll('.money-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.money-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.startingMoney = parseInt(btn.dataset.money);
            });
        });

        // Start game
        document.getElementById('btn-start-game').addEventListener('click', () => {
            this.startNewGame();
        });

        // Back
        document.getElementById('btn-back-setup').addEventListener('click', () => {
            this.showScreen('menu-screen');
        });
    },

    // ---- Settings Events ----
    bindSettingsEvents() {
        document.getElementById('btn-back-settings').addEventListener('click', () => {
            this.saveSettings();
            this.showScreen('menu-screen');
        });

        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    },

    // ---- Game Events ----
    bindGameEvents() {
        // Roll Dice
        document.getElementById('btn-roll-dice').addEventListener('click', () => {
            if (this.currentGame) {
                this.currentGame.executeTurn();
            }
        });

        // End Turn
        document.getElementById('btn-end-turn').addEventListener('click', () => {
            if (this.currentGame) {
                this.currentGame.endTurn();
            }
        });

        // Game Menu
        document.getElementById('btn-game-menu').addEventListener('click', () => {
            document.getElementById('game-menu-overlay').classList.remove('hidden');
        });

        document.getElementById('gm-close').addEventListener('click', () => {
            document.getElementById('game-menu-overlay').classList.add('hidden');
        });

        document.getElementById('gm-save').addEventListener('click', () => {
            document.getElementById('game-menu-overlay').classList.add('hidden');
            this.saveCurrentGame();
        });

        document.getElementById('gm-settings').addEventListener('click', () => {
            document.getElementById('game-menu-overlay').classList.add('hidden');
            // Show settings inline (not switching screen)
            UI.showModal('⚙️ Settings', 'Settings can be changed from the main menu.', [], [
                { text: 'OK', type: 'secondary', action: () => {} }
            ]);
        });

        document.getElementById('gm-quit').addEventListener('click', () => {
            document.getElementById('game-menu-overlay').classList.add('hidden');
            UI.showModal('Quit Game', 'Are you sure? Unsaved progress will be lost.', [], [
                { text: 'Quit', type: 'danger', action: () => {
                    this.currentGame = null;
                    window.game = null;
                    this.showScreen('menu-screen');
                    // Enable save button
                    document.getElementById('btn-save-game').classList.add('disabled');
                }},
                { text: 'Cancel', type: 'secondary', action: () => {} }
            ]);
        });

        // Load screen back
        document.getElementById('btn-back-load').addEventListener('click', () => {
            this.showScreen('menu-screen');
        });
    },

    // ---- Start New Game ----
    async startNewGame() {
        const names = [];
        for (let i = 0; i < this.playerCount; i++) {
            const input = document.getElementById(`player-name-${i}`);
            names.push(input ? input.value.trim() || `Player ${i + 1}` : `Player ${i + 1}`);
        }

        this.currentGame = new Game(this.playerCount, this.startingMoney, names);
        await this.currentGame.init(Board.boardData);

        this.showScreen('game-screen');

        // Enable save button
        document.getElementById('btn-save-game').classList.remove('disabled');
    },

    // ---- Save / Load ----
    saveCurrentGame() {
        if (!this.currentGame) return;

        const timestamp = new Date().toLocaleString();
        const defaultName = `Game ${timestamp}`;

        UI.showModal('💾 Save Game', 'Enter a name for this save:', [], [
            { text: 'Save', type: 'primary', action: () => {
                const state = this.currentGame.getState();
                Storage.saveGame(defaultName, state);
                UI.addLog(`💾 Game saved: ${defaultName}`, true);
            }},
            { text: 'Cancel', type: 'secondary', action: () => {} }
        ]);
    },

    showLoadScreen() {
        const saves = Storage.listSaves();
        UI.renderSavedGames(saves,
            async (name) => {
                const state = Storage.loadGame(name);
                if (state) {
                    this.currentGame = new Game(state.players.length, 0, []);
                    await this.currentGame.loadState(state, Board.boardData);
                    this.showScreen('game-screen');
                    document.getElementById('btn-save-game').classList.remove('disabled');
                }
            },
            (name) => {
                UI.showModal('Delete Save', `Delete "${name}"?`, [], [
                    { text: 'Delete', type: 'danger', action: () => {
                        Storage.deleteSave(name);
                        this.showLoadScreen(); // Refresh
                    }},
                    { text: 'Cancel', type: 'secondary', action: () => {} }
                ]);
            }
        );
        this.showScreen('load-screen');
    },

    // ---- Settings ----
    loadSettings() {
        const settings = Storage.getSettings();
        document.getElementById('setting-sound').checked = settings.sound;
        document.getElementById('setting-animations').checked = settings.animations;

        document.querySelectorAll('.speed-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.speed === settings.speed);
        });
    },

    saveSettings() {
        const settings = {
            sound: document.getElementById('setting-sound').checked,
            animations: document.getElementById('setting-animations').checked,
            speed: document.querySelector('.speed-btn.active')?.dataset.speed || 'normal'
        };
        Storage.saveSettings(settings);
    }
};

// ---- Initialize App ----
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
