// Database and Simulated API Client
// Uses localStorage for state persistence and simulates network latency with Promises

const API = {
  // Initialize mock database if empty
  init() {
    if (!localStorage.getItem('arcadia_users')) {
      // Seed dummy users (passwords are stored as basic hashes for demonstration)
      const initialUsers = [
        { username: "wanderer", passwordHash: "password123" },
        { username: "entity", passwordHash: "password123" },
        { username: "backrooms", passwordHash: "password123" }
      ];
      localStorage.setItem('arcadia_users', JSON.stringify(initialUsers));
    }

    if (!localStorage.getItem('arcadia_leaderboard')) {
      // Seed dummy scores
      const initialScores = [
        { username: "wanderer", game: "flowersyo", score: 45, date: "2026-06-08" },
        { username: "entity", game: "flowersyo", score: 38, date: "2026-06-07" },
        { username: "backrooms", game: "flowersyo", score: 22, date: "2026-06-09" },
        { username: "wanderer", game: "eyesyo", score: 5, date: "2026-06-08" },
        { username: "entity", game: "eyesyo", score: 8, date: "2026-06-09" }
      ];
      localStorage.setItem('arcadia_leaderboard', JSON.stringify(initialScores));
    }
  },

  // Helper to simulate network latency
  delay(ms = 300) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // Register user
  async register(username, password) {
    await this.delay(400);
    this.init();
    
    const cleanedUsername = username.trim().toLowerCase();
    if (cleanedUsername.length < 3) {
      throw new Error("Username must be at least 3 characters long.");
    }
    if (password.length < 4) {
      throw new Error("Password must be at least 4 characters long.");
    }

    const users = JSON.parse(localStorage.getItem('arcadia_users'));
    if (users.some(u => u.username === cleanedUsername)) {
      throw new Error("Username already taken.");
    }

    // Register user
    users.push({ username: cleanedUsername, passwordHash: password });
    localStorage.setItem('arcadia_users', JSON.stringify(users));

    // Sign a token for immediate login
    const payload = {
      sub: cleanedUsername,
      iat: Date.now(),
      exp: Date.now() + (2 * 60 * 60 * 1000) // 2 hours expiration
    };
    return JWT.sign(payload);
  },

  // Login user
  async login(username, password) {
    await this.delay(400);
    this.init();

    const cleanedUsername = username.trim().toLowerCase();
    const users = JSON.parse(localStorage.getItem('arcadia_users'));
    const user = users.find(u => u.username === cleanedUsername && u.passwordHash === password);

    if (!user) {
      throw new Error("Invalid username or password.");
    }

    // Sign token
    const payload = {
      sub: cleanedUsername,
      iat: Date.now(),
      exp: Date.now() + (2 * 60 * 60 * 1000) // 2 hours expiration
    };
    return JWT.sign(payload);
  },

  // Fetch leaderboard scores for a game
  async getScores(game) {
    await this.delay(200);
    this.init();

    const scores = JSON.parse(localStorage.getItem('arcadia_leaderboard'));
    // Filter by game and sort descending by score
    return scores
      .filter(s => s.game === game)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10); // Top 10 only
  },

  // Submit score (Requires JWT Token verification)
  async submitScore(token, game, score) {
    await this.delay(300);
    this.init();

    const payload = JWT.verify(token);
    if (!payload) {
      throw new Error("Unauthorized: Invalid or expired session token. Please log in again.");
    }

    const username = payload.sub;
    const scores = JSON.parse(localStorage.getItem('arcadia_leaderboard'));

    // If game is eyesyo, score represents streak. We update only if streak is higher
    if (game === 'eyesyo') {
      const existingRecordIndex = scores.findIndex(s => s.username === username && s.game === 'eyesyo');
      if (existingRecordIndex !== -1) {
        if (score > scores[existingRecordIndex].score) {
          scores[existingRecordIndex].score = score;
          scores[existingRecordIndex].date = new Date().toISOString().split('T')[0];
        }
      } else {
        scores.push({
          username: username,
          game: game,
          score: score,
          date: new Date().toISOString().split('T')[0]
        });
      }
    } else {
      // For FlowersYo, always add new score entry if it beats user's previous best
      const userBest = scores
        .filter(s => s.username === username && s.game === game)
        .reduce((max, s) => s.score > max ? s.score : max, 0);

      if (score > userBest) {
        scores.push({
          username: username,
          game: game,
          score: score,
          date: new Date().toISOString().split('T')[0]
        });
      }
    }

    localStorage.setItem('arcadia_leaderboard', JSON.stringify(scores));
    return { success: true, username };
  }
};

// Auto init API on import
API.init();
