// ========== GAME MODULE ==========
// Core game logic: turns, dice, movement, space resolution

class Game {
    constructor(playerCount, startingMoney, playerNames) {
        this.players = [];
        this.currentPlayerIndex = 0;
        this.turnNumber = 1;
        this.propertyManager = null;
        this.chanceDeck = null;
        this.chestDeck = null;
        this.lastDiceTotal = 0;
        this.isGameOver = false;
        this.pendingAction = null;
        this.isProcessing = false;

        // Create players
        for (let i = 0; i < playerCount; i++) {
            const player = new Player(i, playerNames[i] || `Player ${i + 1}`);
            player.money = startingMoney;
            this.players.push(player);
        }
    }

    async init(boardData) {
        this.propertyManager = new PropertyManager(boardData);
        this.chanceDeck = new CardDeck(boardData.chanceCards);
        this.chestDeck = new CardDeck(boardData.communityChestCards);

        // Set global reference
        window.game = this;

        // Initial render
        Board.render(this.propertyManager, this.players);
        this.updateUI();
        UI.addLog('🎲 Game Started!', true);
        UI.addLog(`${this.getCurrentPlayer().name}'s turn.`);
        UI.showRollButton();
    }

    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

    getActivePlayers() {
        return this.players.filter(p => !p.isBankrupt);
    }

    updateUI() {
        UI.renderPlayersPanel(this.players, this.getCurrentPlayer().id, this.propertyManager);
        UI.updateTurnIndicator(this.turnNumber);
        Board.updateBoard(this.propertyManager, this.players);
    }

    rollDice() {
        const die1 = Math.floor(Math.random() * 6) + 1;
        const die2 = Math.floor(Math.random() * 6) + 1;
        return { die1, die2, total: die1 + die2, isDoubles: die1 === die2 };
    }

    async executeTurn() {
        if (this.isProcessing || this.isGameOver) return;
        this.isProcessing = true;

        const player = this.getCurrentPlayer();

        // Check if in jail
        if (player.inJail) {
            this.isProcessing = false;
            this.handleJail(player);
            return;
        }

        // Roll dice
        const roll = this.rollDice();
        this.lastDiceTotal = roll.total;
        UI.disableRollButton();

        await UI.rollDiceAnimation(roll.die1, roll.die2);
        UI.addLog(`${player.name} rolled ${roll.die1} + ${roll.die2} = ${roll.total}${roll.isDoubles ? ' (Doubles!)' : ''}`);

        // Check for 3 doubles → jail
        if (roll.isDoubles) {
            player.doublesCount++;
            if (player.doublesCount >= 3) {
                UI.addLog(`${player.name} rolled doubles 3 times — Go to Jail!`, true);
                player.goToJail();
                player.doublesCount = 0;
                this.updateUI();
                Board.highlightSpace(10);
                this.isProcessing = false;
                UI.showEndTurnButton();
                return;
            }
        } else {
            player.doublesCount = 0;
        }

        // Move player
        const passedGo = player.moveForward(roll.total);
        if (passedGo) {
            UI.addLog(`${player.name} passed GO — Collected $200`, true);
        }

        this.updateUI();
        Board.highlightSpace(player.position);

        // Resolve the space
        await this.resolveCurrentSpace(player);

        this.isProcessing = false;

        // If doubles, player rolls again
        if (roll.isDoubles && !player.inJail && !player.isBankrupt) {
            UI.addLog(`${player.name} rolled doubles — roll again!`);
            UI.showRollButton();
        } else {
            UI.showEndTurnButton();
        }
    }

    async resolveCurrentSpace(player) {
        const space = this.propertyManager.getSpace(player.position);
        if (!space) return;

        switch (space.type) {
            case 'property':
            case 'railroad':
            case 'utility':
                await this.handleProperty(player, space);
                break;
            case 'chance':
                await this.handleCard(player, 'chance');
                break;
            case 'chest':
                await this.handleCard(player, 'chest');
                break;
            case 'tax':
                await this.handleTax(player, space);
                break;
            case 'go-to-jail':
                this.handleGoToJail(player);
                break;
            case 'go':
            case 'jail':
            case 'free-parking':
                // Nothing happens
                if (space.type === 'jail') {
                    UI.addLog(`${player.name} is just visiting Jail.`);
                }
                break;
        }
    }

    // Alias for card actions that call resolveSpace
    resolveSpace(player) {
        this.resolveCurrentSpace(player);
    }

    handleProperty(player, space) {
        return new Promise(resolve => {
            const pm = this.propertyManager;

            if (!pm.isOwned(space.id)) {
                // Can buy
                if (player.money >= space.price) {
                    UI.showBuyPropertyModal(space, player,
                        () => {
                            // Buy
                            player.pay(space.price);
                            pm.buyProperty(space.id, player.id);
                            player.addProperty(space.id);
                            UI.addLog(`${player.name} bought ${space.name} for $${space.price}`, true);
                            this.updateUI();
                            resolve();
                        },
                        () => {
                            // Pass
                            UI.addLog(`${player.name} passed on ${space.name}.`);
                            resolve();
                        }
                    );
                } else {
                    UI.addLog(`${player.name} can't afford ${space.name} ($${space.price}).`);
                    resolve();
                }
            } else {
                const ownerId = pm.getOwner(space.id);
                if (ownerId === player.id) {
                    UI.addLog(`${player.name} landed on their own property.`);
                    resolve();
                } else if (pm.mortgaged[space.id]) {
                    UI.addLog(`${space.name} is mortgaged — no rent.`);
                    resolve();
                } else {
                    const owner = this.players[ownerId];
                    const rent = pm.calculateRent(space.id, this.lastDiceTotal);
                    UI.showRentModal(space, rent, owner, () => {
                        player.pay(rent);
                        owner.receive(rent);
                        UI.addLog(`${player.name} paid $${rent} rent to ${owner.name}`, true);
                        this.checkBankruptcy(player, ownerId);
                        this.updateUI();
                        resolve();
                    });
                }
            }
        });
    }

    handleCard(player, type) {
        return new Promise(resolve => {
            const deck = type === 'chance' ? this.chanceDeck : this.chestDeck;
            const card = deck.draw();

            // If it's a jail-free card, don't return to deck
            if (card.action !== 'jail-free') {
                // Card goes to bottom after use — handled by deck
            }

            const result = CardActions.execute(card, this, player);
            UI.showCardModal(type, card, result, () => {
                this.checkBankruptcy(player);
                this.updateUI();
                resolve();
            });
        });
    }

    handleTax(player, space) {
        return new Promise(resolve => {
            UI.showTaxModal(space, () => {
                player.pay(space.price);
                UI.addLog(`${player.name} paid $${space.price} in ${space.name}.`, true);
                this.checkBankruptcy(player);
                this.updateUI();
                resolve();
            });
        });
    }

    handleGoToJail(player) {
        player.goToJail();
        player.doublesCount = 0;
        UI.addLog(`${player.name} was sent to Jail!`, true);
        this.updateUI();
        Board.highlightSpace(10);
    }

    handleJail(player) {
        UI.showJailModal(player,
            // Pay bail
            () => {
                player.pay(50);
                player.leaveJail();
                UI.addLog(`${player.name} paid $50 bail.`);
                this.updateUI();
                // Now roll and move
                this.isProcessing = false;
                UI.showRollButton();
            },
            // Try rolling doubles
            async () => {
                const roll = this.rollDice();
                this.lastDiceTotal = roll.total;
                await UI.rollDiceAnimation(roll.die1, roll.die2);

                if (roll.isDoubles) {
                    player.leaveJail();
                    UI.addLog(`${player.name} rolled doubles (${roll.die1}+${roll.die2}) and escaped Jail!`, true);
                    const passedGo = player.moveForward(roll.total);
                    if (passedGo) UI.addLog(`${player.name} passed GO — Collected $200`, true);
                    this.updateUI();
                    Board.highlightSpace(player.position);
                    await this.resolveCurrentSpace(player);
                    UI.showEndTurnButton();
                } else {
                    player.jailTurns++;
                    if (player.jailTurns >= 3) {
                        player.pay(50);
                        player.leaveJail();
                        UI.addLog(`${player.name} failed to roll doubles 3 times — paid $50 and left Jail.`);
                        const passedGo = player.moveForward(roll.total);
                        if (passedGo) UI.addLog(`${player.name} passed GO — Collected $200`, true);
                        this.updateUI();
                        Board.highlightSpace(player.position);
                        await this.resolveCurrentSpace(player);
                    } else {
                        UI.addLog(`${player.name} failed to roll doubles. Still in Jail (${player.jailTurns}/3).`);
                        this.updateUI();
                    }
                    UI.showEndTurnButton();
                }
                this.isProcessing = false;
            },
            // Use jail free card
            () => {
                player.hasJailFreeCard--;
                player.leaveJail();
                UI.addLog(`${player.name} used a Get Out of Jail Free card!`, true);
                this.updateUI();
                this.isProcessing = false;
                UI.showRollButton();
            }
        );
    }

    checkBankruptcy(player, creditorId) {
        if (player.money < 0) {
            // Simplified: declare bankrupt immediately
            player.goBankrupt();
            UI.addLog(`💀 ${player.name} went bankrupt!`, true);

            // Transfer properties
            if (creditorId !== undefined && creditorId !== null) {
                this.propertyManager.transferProperties(player.id, creditorId);
                UI.addLog(`All of ${player.name}'s properties go to ${this.players[creditorId].name}.`);
            } else {
                this.propertyManager.transferProperties(player.id, null);
            }

            // Remove properties from player
            player.properties = [];
            player.money = 0;

            this.updateUI();

            // Check for winner
            const active = this.getActivePlayers();
            if (active.length === 1) {
                this.isGameOver = true;
                UI.showWinnerModal(active[0], () => {
                    App.showScreen('menu-screen');
                });
            } else {
                UI.showBankruptModal(player, () => {});
            }
        }
    }

    endTurn() {
        if (this.isGameOver) return;

        const player = this.getCurrentPlayer();
        player.doublesCount = 0;

        // Move to next non-bankrupt player
        do {
            this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
        } while (this.players[this.currentPlayerIndex].isBankrupt);

        // If we've gone around the whole list, increment turn
        if (this.currentPlayerIndex === 0 || 
            this.players.slice(0, this.currentPlayerIndex).every(p => p.isBankrupt)) {
            this.turnNumber++;
        }

        UI.addLog(`--- ${this.getCurrentPlayer().name}'s turn ---`);
        this.updateUI();
        Board.highlightSpace(this.getCurrentPlayer().position);
        UI.showRollButton();
    }

    getState() {
        return {
            players: this.players.map(p => p.toJSON()),
            currentPlayerIndex: this.currentPlayerIndex,
            turnNumber: this.turnNumber,
            propertyState: this.propertyManager.toJSON(),
            isGameOver: this.isGameOver
        };
    }

    async loadState(state, boardData) {
        this.propertyManager = new PropertyManager(boardData);
        this.propertyManager.fromJSON(state.propertyState);
        this.chanceDeck = new CardDeck(boardData.chanceCards);
        this.chestDeck = new CardDeck(boardData.communityChestCards);

        this.players = state.players.map(p => Player.fromJSON(p));
        this.currentPlayerIndex = state.currentPlayerIndex;
        this.turnNumber = state.turnNumber;
        this.isGameOver = state.isGameOver;

        window.game = this;

        Board.render(this.propertyManager, this.players);
        this.updateUI();
        UI.addLog('📂 Game loaded!', true);
        UI.addLog(`${this.getCurrentPlayer().name}'s turn.`);
        UI.showRollButton();
    }
}
