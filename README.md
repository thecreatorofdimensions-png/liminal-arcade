# Arcadia

A Liminal Space-themed web arcade containing weirdcore games, high-score leaderboards, and simulated JWT authentication.

## How to Run It
1. Start the local server by running:
   ```bash
   node server.js
   ```
2. Open your web browser and navigate to `http://localhost:8000`.

## Main Folders/Files
- `server.js`: Local Node.js web server (zero dependencies).
- `public/`: Web assets, styling, and game pages.
  - `index.html`: Main Arcade homepage.
  - `css/style.css`: Liminal design system and styling.
  - `js/`: Client-side JavaScript modules (auth.js, api.js, ui.js).
  - `assets/`: Game visuals and background textures.
  - `games/`: Individual folders for games (flowersyo, eyesyo).

## APIs Used
- None (All backend routes, JWT verification, and storage are simulated client-side via a mock network layer).

## Skills Used
- [auth-implementation-patterns](file:///Users/viettran/Downloads/Antigravity%20/Skills/auth-implementation-patterns/SKILL.md)
- [e2e-testing-patterns](file:///Users/viettran/Downloads/Antigravity%20/Skills/e2e-testing-patterns/SKILL.md)
- `ui-ux-pro-max` (installed globally)
