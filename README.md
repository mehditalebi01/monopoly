# 🎲 Monopoly Board Game

A premium web-based Monopoly board game for 2–4 players, built with vanilla HTML, CSS, and JavaScript.

![Monopoly Game](assets/logo.png)

## ✨ Features

- 🎨 **Premium Dark Theme** — Glassmorphism effects, gold accents, smooth animations
- 🗺️ **Standard 40-Space Board** — Color-coded property groups, corner spaces, railroads & utilities
- 👥 **2–4 Players** — Configurable player names and starting money
- 🎲 **Full Game Logic** — Dice rolling with animation, property buying, rent collection
- 🃏 **Chance & Community Chest** — 16 cards each with all standard effects
- 🔒 **Jail System** — Pay bail, roll doubles, or use Get Out of Jail Free card
- 🏠 **Build Houses & Hotels** — Even-building rule enforced
- 💰 **Bankruptcy & Win Detection** — Automatic elimination and winner declaration
- 💾 **Save & Load** — Full game state persisted in localStorage
- ⚙️ **Settings** — Game speed, sound, and animation toggles
- 🎯 **Property Ownership Colors** — Owned properties visually tinted with the buyer's color

## 🚀 Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Edge, Safari)
- A local HTTP server (Python, Node.js, or any static file server)

### Run Locally

```bash
# Clone the repository
git clone git@github.com:mehditalebi01/monopoly.git
cd monopoly

# Start a local server (Python)
python -m http.server 8080

# Or with Node.js
npx -y http-server . -p 8080
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

## 🎮 How to Play

1. **New Game** — Choose 2–4 players, set starting money, enter player names
2. **Roll Dice** — Click the dice button to roll and move your token
3. **Buy Properties** — Land on unowned properties and choose to buy or pass
4. **Collect Rent** — When opponents land on your properties, they pay rent
5. **Build Houses** — Own all properties in a color group to build houses/hotels
6. **Win** — Be the last player standing when all others go bankrupt!

## 📁 Project Structure

```
monopoly/
├── index.html              # Entry point
├── css/
│   └── style.css           # All styles (dark theme, animations, board layout)
├── js/
│   ├── main.js             # App entry, screen management
│   ├── game.js             # Core game logic (turns, dice, movement)
│   ├── board.js            # Board rendering (CSS Grid)
│   ├── player.js           # Player class (money, properties, position)
│   ├── property.js         # Property management (buy, rent, mortgage)
│   ├── cards.js            # Chance & Community Chest cards
│   ├── ui.js               # UI panels, modals, notifications
│   └── storage.js          # Save/Load (localStorage)
├── assets/
│   └── logo.png            # Monopoly logo
└── data/
    └── board-data.json     # 40 spaces + card data
```

## 🛠️ Tech Stack

- **HTML5** — Semantic structure
- **CSS3** — Custom properties, CSS Grid, animations, glassmorphism
- **Vanilla JavaScript** — No frameworks, pure ES6+ modules
- **localStorage** — Game state persistence

## 📸 Screenshots

### Main Menu
Premium dark theme with animated logo and menu buttons.

### Game Board
Standard 40-space Monopoly board with color-coded properties, player tokens, and live status panel.

### Property Purchase
Modal dialogs for buying properties, paying rent, and drawing cards.

## 📄 License

This project is for educational purposes. Monopoly is a trademark of Hasbro.
