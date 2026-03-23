// ========== PLAYER MODULE ==========

const PLAYER_TOKENS = ['🚗', '🎩', '🚢', '🐕'];
const PLAYER_COLORS = ['var(--player-1)', 'var(--player-2)', 'var(--player-3)', 'var(--player-4)'];
const PLAYER_HEX_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffa726'];

class Player {
    constructor(id, name) {
        this.id = id;
        this.name = name;
        this.money = 1500;
        this.position = 0;
        this.properties = [];
        this.inJail = false;
        this.jailTurns = 0;
        this.hasJailFreeCard = 0; // can hold multiple
        this.isBankrupt = false;
        this.doublesCount = 0;
        this.token = PLAYER_TOKENS[id];
        this.color = PLAYER_COLORS[id];
        this.hexColor = PLAYER_HEX_COLORS[id];
        this.houses = 0; // total houses owned (for repair cards)
        this.hotels = 0; // total hotels owned
    }

    pay(amount) {
        this.money -= amount;
        if (this.money < 0) {
            return false; // Could be bankrupt
        }
        return true;
    }

    receive(amount) {
        this.money += amount;
    }

    moveTo(position) {
        const oldPos = this.position;
        this.position = position;
        // Check if passed GO
        if (position < oldPos && position !== 0) {
            this.receive(200);
            return true; // passed GO
        }
        if (position === 0 && oldPos !== 0) {
            this.receive(200);
            return true;
        }
        return false;
    }

    moveForward(steps) {
        const oldPos = this.position;
        const newPos = (this.position + steps) % 40;
        this.position = newPos;
        // Check if passed GO
        if (newPos < oldPos) {
            this.receive(200);
            return true;
        }
        return false;
    }

    addProperty(propertyId) {
        if (!this.properties.includes(propertyId)) {
            this.properties.push(propertyId);
        }
    }

    removeProperty(propertyId) {
        this.properties = this.properties.filter(id => id !== propertyId);
    }

    goToJail() {
        this.position = 10;
        this.inJail = true;
        this.jailTurns = 0;
    }

    leaveJail() {
        this.inJail = false;
        this.jailTurns = 0;
    }

    goBankrupt() {
        this.isBankrupt = true;
    }

    getNetWorth() {
        // money + property values (simplified)
        return this.money + this.properties.length * 100;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            money: this.money,
            position: this.position,
            properties: [...this.properties],
            inJail: this.inJail,
            jailTurns: this.jailTurns,
            hasJailFreeCard: this.hasJailFreeCard,
            isBankrupt: this.isBankrupt,
            doublesCount: this.doublesCount,
            houses: this.houses,
            hotels: this.hotels
        };
    }

    static fromJSON(data) {
        const player = new Player(data.id, data.name);
        Object.assign(player, data);
        player.token = PLAYER_TOKENS[data.id];
        player.color = PLAYER_COLORS[data.id];
        player.hexColor = PLAYER_HEX_COLORS[data.id];
        return player;
    }
}
