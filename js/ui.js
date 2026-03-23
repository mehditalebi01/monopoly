// ========== UI MODULE ==========
// Handles all UI rendering and interactions

const UI = {
    diceUnicode: ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'],

    // ---- Modal System ----
    showModal(title, message, details, buttons) {
        const overlay = document.getElementById('modal-overlay');
        const titleEl = document.getElementById('modal-title');
        const msgEl = document.getElementById('modal-message');
        const detailsEl = document.getElementById('modal-details');
        const actionsEl = document.getElementById('modal-actions');

        titleEl.textContent = title;
        msgEl.textContent = message;
        
        detailsEl.innerHTML = '';
        if (details && details.length > 0) {
            details.forEach(([label, value]) => {
                const row = document.createElement('div');
                row.className = 'modal-detail-row';
                row.innerHTML = `<span>${label}</span><strong>${value}</strong>`;
                detailsEl.appendChild(row);
            });
        }

        actionsEl.innerHTML = '';
        buttons.forEach(btn => {
            const button = document.createElement('button');
            button.className = `modal-btn ${btn.type || 'secondary'}`;
            button.textContent = btn.text;
            button.onclick = () => {
                this.hideModal();
                if (btn.action) btn.action();
            };
            actionsEl.appendChild(button);
        });

        overlay.classList.remove('hidden');
    },

    hideModal() {
        document.getElementById('modal-overlay').classList.add('hidden');
    },

    // ---- Dice Display ----
    async rollDiceAnimation(die1Value, die2Value) {
        const die1 = document.getElementById('die-1');
        const die2 = document.getElementById('die-2');
        
        die1.classList.add('rolling');
        die2.classList.add('rolling');

        const settings = Storage.getSettings();
        const duration = settings.speed === 'fast' ? 400 : settings.speed === 'slow' ? 1200 : 800;
        const interval = 50;
        const iterations = duration / interval;

        for (let i = 0; i < iterations; i++) {
            await this.sleep(interval);
            die1.textContent = this.diceUnicode[Math.floor(Math.random() * 6)];
            die2.textContent = this.diceUnicode[Math.floor(Math.random() * 6)];
        }

        die1.classList.remove('rolling');
        die2.classList.remove('rolling');
        die1.textContent = this.diceUnicode[die1Value - 1];
        die2.textContent = this.diceUnicode[die2Value - 1];
    },

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    // ---- Player Panel ----
    renderPlayersPanel(players, currentPlayerId, propertyManager) {
        const panel = document.getElementById('players-panel');
        panel.innerHTML = '';

        players.forEach(player => {
            const card = document.createElement('div');
            card.className = 'player-card' + 
                (player.id === currentPlayerId ? ' active-player' : '') +
                (player.isBankrupt ? ' bankrupt' : '');
            card.id = `player-card-${player.id}`;

            const ownedProps = propertyManager.getPropertiesByOwner(player.id);
            const { houses, hotels } = propertyManager.countHousesForPlayer(player.id);
            const currentSpace = propertyManager.getSpace(player.position);

            card.innerHTML = `
                <div class="player-card-header">
                    <div class="player-token" style="background: ${player.hexColor}">${player.token}</div>
                    <span class="player-name">${player.name}${player.isBankrupt ? ' 💀' : ''}</span>
                    <span class="player-money">$${player.money.toLocaleString()}</span>
                </div>
                <div class="player-stats">
                    <div class="player-stat">📍 ${currentSpace ? currentSpace.name : 'GO'}</div>
                    <div class="player-stat">🏠 ${houses} houses, ${hotels} hotels</div>
                    <div class="player-stat">📄 ${ownedProps.length} properties</div>
                    <div class="player-stat">${player.inJail ? '🔒 In Jail' : (player.hasJailFreeCard > 0 ? '🎫 Has Jail Free' : '✅ Free')}</div>
                </div>
                <div class="player-properties">
                    ${ownedProps.map(id => {
                        const space = propertyManager.getSpace(id);
                        const color = space.color || '#888';
                        const isMortgaged = propertyManager.mortgaged[id];
                        return `<div class="prop-dot" style="background: ${color}; ${isMortgaged ? 'opacity:0.3' : ''}" title="${space.name}${isMortgaged ? ' (Mortgaged)' : ''}"></div>`;
                    }).join('')}
                </div>
            `;
            panel.appendChild(card);
        });
    },

    // ---- Game Log ----
    addLog(message, important = false) {
        const entries = document.getElementById('log-entries');
        const entry = document.createElement('div');
        entry.className = 'log-entry' + (important ? ' important' : '');
        entry.textContent = message;
        entries.appendChild(entry);
        entries.scrollTop = entries.scrollHeight;

        // Keep max 100 entries
        while (entries.children.length > 100) {
            entries.removeChild(entries.firstChild);
        }
    },

    // ---- Turn Indicator ----
    updateTurnIndicator(turnNumber) {
        document.getElementById('turn-indicator').textContent = `Turn ${turnNumber}`;
    },

    // ---- Player Name Inputs ----
    renderPlayerNameInputs(count) {
        const container = document.getElementById('player-names-container');
        container.innerHTML = '';

        for (let i = 0; i < count; i++) {
            const div = document.createElement('div');
            div.className = 'player-name-input';
            div.innerHTML = `
                <div class="token-preview" style="background: ${PLAYER_HEX_COLORS[i]}">${PLAYER_TOKENS[i]}</div>
                <input type="text" placeholder="Player ${i + 1}" value="Player ${i + 1}" id="player-name-${i}">
            `;
            container.appendChild(div);
        }
    },

    // ---- Saved Games List ----
    renderSavedGames(saves, onLoad, onDelete) {
        const list = document.getElementById('saved-games-list');
        list.innerHTML = '';

        if (saves.length === 0) {
            list.innerHTML = '<p class="no-saves">No saved games found</p>';
            return;
        }

        saves.forEach(save => {
            const item = document.createElement('div');
            item.className = 'save-item';
            item.innerHTML = `
                <div class="save-item-info" data-name="${save.name}">
                    <span class="save-item-name">${save.name}</span>
                    <span class="save-item-date">${new Date(save.date).toLocaleString()} — ${save.players.join(', ')}</span>
                </div>
                <button class="save-item-delete" data-name="${save.name}" title="Delete">🗑️</button>
            `;
            
            item.querySelector('.save-item-info').addEventListener('click', () => onLoad(save.name));
            item.querySelector('.save-item-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                onDelete(save.name);
            });

            list.appendChild(item);
        });
    },

    // ---- Show/Hide Buttons ----
    showRollButton() {
        document.getElementById('btn-roll-dice').classList.remove('hidden');
        document.getElementById('btn-roll-dice').disabled = false;
        document.getElementById('btn-end-turn').classList.add('hidden');
    },

    showEndTurnButton() {
        document.getElementById('btn-roll-dice').classList.add('hidden');
        document.getElementById('btn-end-turn').classList.remove('hidden');
    },

    disableRollButton() {
        document.getElementById('btn-roll-dice').disabled = true;
    },

    // ---- Property Buy Modal ----
    showBuyPropertyModal(space, player, onBuy, onAuction) {
        this.showModal(
            `🏠 ${space.name}`,
            `This property is available for purchase! Do you want to buy it?`,
            [
                ['Price', `$${space.price}`],
                ['Base Rent', `$${space.rent[0]}`],
                ['Group', space.group],
                ['Your Money', `$${player.money.toLocaleString()}`]
            ],
            [
                { text: `Buy ($${space.price})`, type: player.money >= space.price ? 'primary' : 'secondary', action: onBuy },
                { text: 'Pass', type: 'secondary', action: onAuction }
            ]
        );
    },

    // ---- Rent Payment Modal ----
    showRentModal(space, rent, owner, onOk) {
        this.showModal(
            `💰 Rent Due!`,
            `You landed on ${space.name}, owned by ${owner.name}.`,
            [
                ['Rent', `$${rent}`],
                ['Owner', owner.name]
            ],
            [
                { text: 'Pay', type: 'primary', action: onOk }
            ]
        );
    },

    // ---- Card Modal ----
    showCardModal(cardType, card, results, onOk) {
        const icon = cardType === 'chance' ? '❓' : '💝';
        const title = cardType === 'chance' ? 'Chance' : 'Community Chest';
        this.showModal(
            `${icon} ${title}`,
            card.text,
            results.actions.map(a => [' ', a]),
            [
                { text: 'OK', type: 'primary', action: onOk }
            ]
        );
    },

    // ---- Tax Modal ----
    showTaxModal(space, onOk) {
        this.showModal(
            `💸 Tax`,
            `You must pay ${space.name}.`,
            [['Amount', `$${space.price}`]],
            [{ text: 'Pay', type: 'primary', action: onOk }]
        );
    },

    // ---- Jail Modal ----
    showJailModal(player, onPayBail, onRoll, onUseCard) {
        const buttons = [];
        if (player.hasJailFreeCard > 0) {
            buttons.push({ text: '🎫 Use Jail Free Card', type: 'primary', action: onUseCard });
        }
        buttons.push({ text: '💰 Pay $50 Bail', type: 'primary', action: onPayBail });
        buttons.push({ text: '🎲 Try Rolling Doubles', type: 'secondary', action: onRoll });

        this.showModal(
            '🔒 In Jail',
            `${player.name}, you're in jail! (Turn ${player.jailTurns + 1}/3)`,
            [],
            buttons
        );
    },

    // ---- Build Houses Modal ----
    showBuildModal(player, properties, propertyManager, onBuild) {
        const buildable = properties.filter(id => propertyManager.canBuildHouse(id, player.id));
        if (buildable.length === 0) {
            this.showModal('🏗️ Build', 'No properties available for building.', [], 
                [{ text: 'OK', type: 'secondary', action: () => {} }]);
            return;
        }

        const details = buildable.map(id => {
            const space = propertyManager.getSpace(id);
            const b = propertyManager.buildings[id] || { houses: 0, hotel: false };
            return [space.name, `${b.houses}/4 houses — Cost: $${space.houseCost}`];
        });

        this.showModal(
            '🏗️ Build Houses',
            'Select a property to build on:',
            details,
            [
                ...buildable.map(id => {
                    const space = propertyManager.getSpace(id);
                    return { text: `Build on ${space.name} ($${space.houseCost})`, type: 'primary', action: () => onBuild(id) };
                }),
                { text: 'Cancel', type: 'secondary', action: () => {} }
            ]
        );
    },

    // ---- Winner Modal ----
    showWinnerModal(winner, onOk) {
        this.showModal(
            '🏆 Game Over!',
            `${winner.name} wins the game!`,
            [
                ['Final Money', `$${winner.money.toLocaleString()}`],
                ['Properties', winner.properties.length]
            ],
            [{ text: 'Back to Menu', type: 'primary', action: onOk }]
        );
    },

    // ---- Bankruptcy Modal ----
    showBankruptModal(player, onOk) {
        this.showModal(
            '💀 Bankrupt!',
            `${player.name} has gone bankrupt and is eliminated from the game.`,
            [],
            [{ text: 'Continue', type: 'primary', action: onOk }]
        );
    }
};
