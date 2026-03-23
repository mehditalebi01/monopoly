// ========== PROPERTY MODULE ==========

class PropertyManager {
    constructor(boardData) {
        this.spaces = boardData.spaces;
        this.ownership = {}; // spaceId -> playerId
        this.buildings = {}; // spaceId -> { houses: 0-4, hotel: false }
        this.mortgaged = {}; // spaceId -> true/false
    }

    getSpace(id) {
        return this.spaces[id];
    }

    isOwned(spaceId) {
        return this.ownership[spaceId] !== undefined;
    }

    getOwner(spaceId) {
        return this.ownership[spaceId];
    }

    buyProperty(spaceId, playerId) {
        this.ownership[spaceId] = playerId;
        this.buildings[spaceId] = { houses: 0, hotel: false };
        this.mortgaged[spaceId] = false;
    }

    getPropertiesByOwner(playerId) {
        return Object.entries(this.ownership)
            .filter(([_, owner]) => owner === playerId)
            .map(([id, _]) => parseInt(id));
    }

    getGroupMembers(group) {
        return this.spaces
            .filter(s => s.group === group)
            .map(s => s.id);
    }

    ownsFullGroup(playerId, group) {
        if (!group) return false;
        const members = this.getGroupMembers(group);
        return members.every(id => this.ownership[id] === playerId);
    }

    getRailroadCount(playerId) {
        return this.spaces
            .filter(s => s.type === 'railroad' && this.ownership[s.id] === playerId)
            .length;
    }

    getUtilityCount(playerId) {
        return this.spaces
            .filter(s => s.type === 'utility' && this.ownership[s.id] === playerId)
            .length;
    }

    calculateRent(spaceId, diceTotal) {
        const space = this.spaces[spaceId];
        const ownerId = this.ownership[spaceId];
        
        if (!space || ownerId === undefined) return 0;
        if (this.mortgaged[spaceId]) return 0;

        switch (space.type) {
            case 'property': {
                const building = this.buildings[spaceId] || { houses: 0, hotel: false };
                if (building.hotel) {
                    return space.rent[5]; // hotel rent
                }
                if (building.houses > 0) {
                    return space.rent[building.houses];
                }
                // No houses - check if owns full group (double rent)
                if (this.ownsFullGroup(ownerId, space.group)) {
                    return space.rent[0] * 2;
                }
                return space.rent[0];
            }
            case 'railroad': {
                const count = this.getRailroadCount(ownerId);
                return space.rent[count - 1] || 25;
            }
            case 'utility': {
                const count = this.getUtilityCount(ownerId);
                // rent[0] = 4x multiplier, rent[1] = 10x multiplier
                const multiplier = count >= 2 ? 10 : 4;
                return diceTotal * multiplier;
            }
            default:
                return 0;
        }
    }

    canBuildHouse(spaceId, playerId) {
        const space = this.spaces[spaceId];
        if (!space || space.type !== 'property') return false;
        if (this.ownership[spaceId] !== playerId) return false;
        if (!this.ownsFullGroup(playerId, space.group)) return false;
        if (this.mortgaged[spaceId]) return false;
        
        const building = this.buildings[spaceId] || { houses: 0, hotel: false };
        if (building.hotel) return false;
        if (building.houses >= 4) return false;

        // Even building rule: check other properties in group
        const groupMembers = this.getGroupMembers(space.group);
        const minHouses = Math.min(...groupMembers.map(id => {
            const b = this.buildings[id] || { houses: 0 };
            return b.houses;
        }));
        
        return building.houses <= minHouses;
    }

    buildHouse(spaceId) {
        if (!this.buildings[spaceId]) {
            this.buildings[spaceId] = { houses: 0, hotel: false };
        }
        const building = this.buildings[spaceId];
        if (building.houses < 4) {
            building.houses++;
            return true;
        } else if (building.houses === 4 && !building.hotel) {
            building.hotel = true;
            building.houses = 0;
            return true;
        }
        return false;
    }

    mortgageProperty(spaceId) {
        if (this.buildings[spaceId] && 
            (this.buildings[spaceId].houses > 0 || this.buildings[spaceId].hotel)) {
            return false; // Must sell buildings first
        }
        this.mortgaged[spaceId] = true;
        return true;
    }

    unmortgageProperty(spaceId) {
        this.mortgaged[spaceId] = false;
        return true;
    }

    getMortgageValue(spaceId) {
        const space = this.spaces[spaceId];
        return space ? Math.floor(space.price / 2) : 0;
    }

    getUnmortgageCost(spaceId) {
        return Math.floor(this.getMortgageValue(spaceId) * 1.1);
    }

    transferProperties(fromPlayerId, toPlayerId) {
        Object.keys(this.ownership).forEach(id => {
            if (this.ownership[id] === fromPlayerId) {
                if (toPlayerId === null) {
                    delete this.ownership[id];
                    delete this.buildings[id];
                    delete this.mortgaged[id];
                } else {
                    this.ownership[id] = toPlayerId;
                }
            }
        });
    }

    countHousesForPlayer(playerId) {
        let houses = 0;
        let hotels = 0;
        Object.entries(this.ownership).forEach(([id, owner]) => {
            if (owner === playerId && this.buildings[id]) {
                if (this.buildings[id].hotel) {
                    hotels++;
                } else {
                    houses += this.buildings[id].houses;
                }
            }
        });
        return { houses, hotels };
    }

    toJSON() {
        return {
            ownership: { ...this.ownership },
            buildings: JSON.parse(JSON.stringify(this.buildings)),
            mortgaged: { ...this.mortgaged }
        };
    }

    fromJSON(data) {
        this.ownership = data.ownership || {};
        this.buildings = data.buildings || {};
        this.mortgaged = data.mortgaged || {};
    }
}
