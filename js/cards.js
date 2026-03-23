// ========== CARDS MODULE ==========

class CardDeck {
    constructor(cards) {
        this.cards = [...cards];
        this.drawPile = [];
        this.shuffle();
    }

    shuffle() {
        this.drawPile = [...this.cards];
        // Fisher-Yates shuffle
        for (let i = this.drawPile.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.drawPile[i], this.drawPile[j]] = [this.drawPile[j], this.drawPile[i]];
        }
    }

    draw() {
        if (this.drawPile.length === 0) {
            this.shuffle();
        }
        return this.drawPile.pop();
    }

    returnCard(card) {
        this.drawPile.unshift(card);
    }
}

// Card action executor
const CardActions = {
    execute(card, game, player) {
        const result = { message: card.text, actions: [] };

        switch (card.action) {
            case 'move': {
                const target = card.value;
                const passedGo = player.moveTo(target);
                result.actions.push(`Moved to ${game.propertyManager.getSpace(target).name}`);
                if (passedGo) {
                    result.actions.push('Passed GO — Collected $200');
                }
                // Resolve the new space
                game.resolveSpace(player);
                break;
            }
            
            case 'move-back': {
                const newPos = (player.position - card.value + 40) % 40;
                player.position = newPos;
                result.actions.push(`Moved back ${card.value} spaces`);
                game.resolveSpace(player);
                break;
            }

            case 'receive': {
                player.receive(card.value);
                result.actions.push(`Received $${card.value}`);
                break;
            }

            case 'pay': {
                player.pay(card.value);
                result.actions.push(`Paid $${card.value}`);
                if (player.money < 0) {
                    result.actions.push('⚠️ In debt!');
                }
                break;
            }

            case 'pay-each': {
                const otherPlayers = game.players.filter(p => p.id !== player.id && !p.isBankrupt);
                const total = card.value * otherPlayers.length;
                player.pay(total);
                otherPlayers.forEach(p => p.receive(card.value));
                result.actions.push(`Paid $${card.value} to each player (total: $${total})`);
                break;
            }

            case 'receive-each': {
                const others = game.players.filter(p => p.id !== player.id && !p.isBankrupt);
                others.forEach(p => p.pay(card.value));
                const totalReceived = card.value * others.length;
                player.receive(totalReceived);
                result.actions.push(`Collected $${card.value} from each player (total: $${totalReceived})`);
                break;
            }

            case 'go-to-jail': {
                player.goToJail();
                result.actions.push('Sent to Jail!');
                break;
            }

            case 'jail-free': {
                player.hasJailFreeCard++;
                result.actions.push('Received Get Out of Jail Free card');
                break;
            }

            case 'nearest-railroad': {
                const railroads = [5, 15, 25, 35];
                let nearest = railroads.find(r => r > player.position);
                if (!nearest) nearest = railroads[0];
                const passedGo2 = player.moveTo(nearest);
                result.actions.push(`Moved to ${game.propertyManager.getSpace(nearest).name}`);
                if (passedGo2) result.actions.push('Passed GO — Collected $200');
                // Pay double rent if owned
                if (game.propertyManager.isOwned(nearest)) {
                    const owner = game.propertyManager.getOwner(nearest);
                    if (owner !== player.id) {
                        const rent = game.propertyManager.calculateRent(nearest, 0) * 2;
                        player.pay(rent);
                        game.players[owner].receive(rent);
                        result.actions.push(`Paid double rent: $${rent}`);
                    }
                } else {
                    game.pendingAction = { type: 'buy', spaceId: nearest };
                }
                break;
            }

            case 'nearest-utility': {
                const utilities = [12, 28];
                let nearestUtil = utilities.find(u => u > player.position);
                if (!nearestUtil) nearestUtil = utilities[0];
                const passedGo3 = player.moveTo(nearestUtil);
                result.actions.push(`Moved to ${game.propertyManager.getSpace(nearestUtil).name}`);
                if (passedGo3) result.actions.push('Passed GO — Collected $200');
                if (game.propertyManager.isOwned(nearestUtil)) {
                    const owner = game.propertyManager.getOwner(nearestUtil);
                    if (owner !== player.id) {
                        const rent = game.lastDiceTotal * 10;
                        player.pay(rent);
                        game.players[owner].receive(rent);
                        result.actions.push(`Paid 10x dice roll: $${rent}`);
                    }
                } else {
                    game.pendingAction = { type: 'buy', spaceId: nearestUtil };
                }
                break;
            }

            case 'repairs': {
                const counts = game.propertyManager.countHousesForPlayer(player.id);
                const cost = counts.houses * card.value[0] + counts.hotels * card.value[1];
                player.pay(cost);
                result.actions.push(`Repairs: ${counts.houses} houses × $${card.value[0]} + ${counts.hotels} hotels × $${card.value[1]} = $${cost}`);
                break;
            }
        }

        return result;
    }
};
