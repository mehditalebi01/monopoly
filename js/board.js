// ========== BOARD MODULE ==========
// Renders the Monopoly board using CSS Grid

const Board = {
    boardData: null,

    async init() {
        const response = await fetch('data/board-data.json');
        this.boardData = await response.json();
        return this.boardData;
    },

    render(propertyManager, players) {
        const container = document.getElementById('board-container');
        container.innerHTML = '';

        const spaces = this.boardData.spaces;
        
        // Map space IDs to grid positions
        // Bottom row (right to left): 0-10 → row 11, cols 11 down to 1
        // Left column (bottom to top): 11-19 → col 1, rows 10 down to 2
        // Top row (left to right): 20-30 → row 1, cols 1 to 11
        // Right column (top to bottom): 31-39 → col 11, rows 2 to 10
        
        const gridPositions = this.getGridPositions();

        spaces.forEach((space, index) => {
            const pos = gridPositions[index];
            const el = this.createSpaceElement(space, pos.side);
            el.style.gridRow = pos.row;
            el.style.gridColumn = pos.col;
            el.setAttribute('data-space-id', space.id);

            // Add ownership indicator + player-color background
            if (propertyManager && propertyManager.isOwned(space.id)) {
                const ownerId = propertyManager.getOwner(space.id);
                
                // Tint the entire space with the owner's color
                el.classList.add('owned-space');
                el.style.setProperty('--owner-color', PLAYER_HEX_COLORS[ownerId]);

                const ownerDot = document.createElement('div');
                ownerDot.className = 'owner-dot';
                ownerDot.style.background = PLAYER_HEX_COLORS[ownerId];
                el.appendChild(ownerDot);

                // Add buildings
                const building = propertyManager.buildings[space.id];
                if (building && (building.houses > 0 || building.hotel)) {
                    const buildingsDiv = document.createElement('div');
                    buildingsDiv.className = 'buildings';
                    if (building.hotel) {
                        buildingsDiv.innerHTML = '<div class="building-hotel"></div>';
                    } else {
                        for (let i = 0; i < building.houses; i++) {
                            buildingsDiv.innerHTML += '<div class="building-house"></div>';
                        }
                    }
                    el.appendChild(buildingsDiv);
                }
            }

            container.appendChild(el);
        });

        // Place player tokens
        if (players) {
            this.placeTokens(players);
        }
    },

    getGridPositions() {
        const positions = [];
        
        // Bottom row: spaces 0-10, row 11, columns 11 to 1
        for (let i = 0; i <= 10; i++) {
            positions[i] = { row: 11, col: 11 - i, side: 'bottom' };
        }
        // Left column: spaces 11-19, column 1, rows 10 to 2
        for (let i = 11; i <= 19; i++) {
            positions[i] = { row: 10 - (i - 11), col: 1, side: 'left' };
        }
        // Top row: spaces 20-30, row 1, columns 1 to 11
        for (let i = 20; i <= 30; i++) {
            positions[i] = { row: 1, col: i - 19, side: 'top' };
        }
        // Right column: spaces 31-39, column 11, rows 2 to 10
        for (let i = 31; i <= 39; i++) {
            positions[i] = { row: i - 29, col: 11, side: 'right' };
        }

        // Mark corners
        [0, 10, 20, 30].forEach(id => {
            positions[id].side = 'corner';
        });

        return positions;
    },

    createSpaceElement(space, side) {
        const el = document.createElement('div');
        el.className = `board-space ${side}`;
        
        if (side === 'corner') {
            el.classList.add('corner');
        }

        // Color bar for properties
        if (space.color && space.type === 'property') {
            const colorBar = document.createElement('div');
            colorBar.className = 'color-bar';
            colorBar.style.background = space.color;
            el.appendChild(colorBar);
        }

        // Special space icons
        const icons = {
            'go': '➡️',
            'jail': '🔒',
            'free-parking': '🅿️',
            'go-to-jail': '👮',
            'chance': '❓',
            'chest': '💝',
            'tax': '💸',
            'railroad': '🚂',
            'utility': space.name.includes('Electric') ? '💡' : '🚰'
        };

        if (icons[space.type]) {
            const icon = document.createElement('span');
            icon.className = 'space-icon';
            icon.textContent = icons[space.type];
            el.appendChild(icon);
        }

        // Space name
        const name = document.createElement('span');
        name.className = 'space-name';
        name.textContent = space.name;
        el.appendChild(name);

        // Price
        if (space.price > 0 && space.type !== 'tax') {
            const price = document.createElement('span');
            price.className = 'space-price';
            price.textContent = `$${space.price}`;
            el.appendChild(price);
        }

        // Click handler for property info
        el.addEventListener('click', () => {
            if (space.type === 'property' || space.type === 'railroad' || space.type === 'utility') {
                this.showPropertyInfo(space);
            }
        });

        return el;
    },

    placeTokens(players) {
        // Remove existing tokens
        document.querySelectorAll('.token-on-board').forEach(t => t.remove());

        // Group players by position
        const positionGroups = {};
        players.forEach(player => {
            if (player.isBankrupt) return;
            if (!positionGroups[player.position]) {
                positionGroups[player.position] = [];
            }
            positionGroups[player.position].push(player);
        });

        // Place tokens
        Object.entries(positionGroups).forEach(([pos, playersAtPos]) => {
            const spaceEl = document.querySelector(`[data-space-id="${pos}"]`);
            if (!spaceEl) return;

            playersAtPos.forEach((player, idx) => {
                const token = document.createElement('div');
                token.className = `token-on-board token-pos-${idx}`;
                token.style.background = player.hexColor;
                token.textContent = player.token;
                token.id = `token-${player.id}`;
                token.title = player.name;
                spaceEl.appendChild(token);
            });
        });
    },

    highlightSpace(spaceId) {
        // Remove previous highlights
        document.querySelectorAll('.board-space.current-space').forEach(el => {
            el.classList.remove('current-space');
        });
        const spaceEl = document.querySelector(`[data-space-id="${spaceId}"]`);
        if (spaceEl) {
            spaceEl.classList.add('current-space');
        }
    },

    showPropertyInfo(space) {
        if (!window.game) return;
        const pm = window.game.propertyManager;
        const isOwned = pm.isOwned(space.id);
        const details = [
            ['Type', space.type.charAt(0).toUpperCase() + space.type.slice(1)],
            ['Price', `$${space.price}`],
            ['Group', space.group || 'N/A']
        ];

        if (space.type === 'property') {
            details.push(['Base Rent', `$${space.rent[0]}`]);
            details.push(['1 House', `$${space.rent[1]}`]);
            details.push(['2 Houses', `$${space.rent[2]}`]);
            details.push(['3 Houses', `$${space.rent[3]}`]);
            details.push(['4 Houses', `$${space.rent[4]}`]);
            details.push(['Hotel', `$${space.rent[5]}`]);
            details.push(['House Cost', `$${space.houseCost}`]);
        } else if (space.type === 'railroad') {
            details.push(['1 Railroad', `$${space.rent[0]}`]);
            details.push(['2 Railroads', `$${space.rent[1]}`]);
            details.push(['3 Railroads', `$${space.rent[2]}`]);
            details.push(['4 Railroads', `$${space.rent[3]}`]);
        }

        if (isOwned) {
            const owner = window.game.players[pm.getOwner(space.id)];
            details.push(['Owner', owner.name]);
            if (pm.mortgaged[space.id]) {
                details.push(['Status', '⚠️ Mortgaged']);
            }
        } else {
            details.push(['Status', 'Unowned']);
        }

        UI.showModal(
            `🏢 ${space.name}`,
            isOwned ? `Owned by ${window.game.players[pm.getOwner(space.id)].name}` : 'This property is unowned.',
            details,
            [{ text: 'Close', type: 'secondary', action: () => {} }]
        );
    },

    updateBoard(propertyManager, players) {
        this.render(propertyManager, players);
    }
};
