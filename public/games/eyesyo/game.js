// EyesYo Tic-Tac-Toe Game Logic

let board = Array(9).fill(null);
let streak = 0;
let isUserTurn = true;
let gameActive = false;

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6]             // diagonals
];

// Check auth on load
window.addEventListener('load', async () => {
  const token = localStorage.getItem('arcadia_token');
  if (!token || !JWT.verify(token)) {
    alert("Authorization required. Returning to arcade.");
    backToArcade();
    return;
  }

  await prepareTransparentAssets();
  loadBestStreak();
});

function removeWhiteBackground(imageSrc, tolerance = 15) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      try {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i+1];
          const b = data[i+2];
          if (r > 255 - tolerance && g > 255 - tolerance && b > 255 - tolerance) {
            data[i+3] = 0; // set alpha to 0
          }
        }
        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch (e) {
        console.error("Canvas read error:", e);
        resolve(imageSrc);
      }
    };
    img.onerror = () => resolve(imageSrc);
  });
}

async function prepareTransparentAssets() {
  // White-background removal is handled by the inline <script> in <head>
  // This function is kept as a no-op for compatibility
}

// Load user streak record on title screen
async function loadBestStreak() {
  const token = localStorage.getItem('arcadia_token');
  const payload = JWT.verify(token);
  const bestStreakEl = document.getElementById('bestStreakDisplay');

  try {
    const scores = await API.getScores('eyesyo');
    const userBest = scores.find(s => s.username === payload.sub);
    bestStreakEl.innerText = userBest 
      ? `BEST STREAK: ${userBest.score} WINS` 
      : `BEST STREAK: 0 WINS`;
  } catch (e) {
    bestStreakEl.innerText = `BEST STREAK: 0 WINS`;
  }
}

function backToArcade() {
  window.location.href = '../../index.html';
}

// Start Game Session
function startGame() {
  streak = 0;
  document.getElementById('streakVal').innerText = streak;
  
  // Toggle screens
  document.getElementById('titleView').classList.remove('active');
  document.getElementById('playView').classList.add('active');
  document.getElementById('gameOverView').classList.remove('active');
  
  startRound();
}

// Start a single round
function startRound() {
  board = Array(9).fill(null);
  isUserTurn = true;
  gameActive = true;
  
  document.getElementById('entityStatus').innerText = "YOUR TURN";
  document.getElementById('entityStatus').style.color = "var(--color-yellow)";
  
  const cells = document.querySelectorAll('.board-cell');
  cells.forEach(cell => {
    cell.innerHTML = '';
    cell.className = 'board-cell';
    cell.onclick = () => handleCellClick(cell);
  });
}

// User placing Eye (X)
function handleCellClick(cell) {
  const index = cell.getAttribute('data-index');
  
  if (!gameActive || !isUserTurn || board[index] !== null) return;
  
  // Make turn
  board[index] = 'X';
  cell.classList.add('occupied');
  
  const eye = document.createElement('div');
  eye.className = 'symbol-eye';
  cell.appendChild(eye);
  
  // Check user win
  if (checkWin('X')) {
    handleRoundWin();
    return;
  }
  
  // Check tie
  if (board.every(cell => cell !== null)) {
    handleRoundTie();
    return;
  }
  
  // Hand turn to entity AI
  isUserTurn = false;
  triggerEntityAI();
}

// Entity AI (O) placing Ear
function triggerEntityAI() {
  const statusEl = document.getElementById('entityStatus');
  statusEl.innerText = "THE ENTITY WATCHES...";
  statusEl.style.color = "var(--color-orange)";
  
  setTimeout(() => {
    if (!gameActive) return;
    
    // Determine move (Minimax-like logic or basic block/win rules)
    const moveIdx = getAIMove();
    board[moveIdx] = 'O';
    
    const cell = document.querySelector(`.board-cell[data-index="${moveIdx}"]`);
    cell.classList.add('occupied');
    
    const ear = document.createElement('div');
    ear.className = 'symbol-ear';
    cell.appendChild(ear);
    
    // Check Entity win
    if (checkWin('O')) {
      handleRoundLoss();
      return;
    }
    
    // Check tie
    if (board.every(cell => cell !== null)) {
      handleRoundTie();
      return;
    }
    
    // Hand turn back to user
    isUserTurn = true;
    statusEl.innerText = "YOUR TURN";
    statusEl.style.color = "var(--color-yellow)";
  }, 700);
}

// AI choice helper (Win, Block, or choose Center/Corner/Random)
function getAIMove() {
  // 1. Can AI win on this turn?
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      board[i] = 'O';
      if (checkWin('O')) {
        board[i] = null; // restore
        return i;
      }
      board[i] = null; // restore
    }
  }

  // 2. Can user win? Block them
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      board[i] = 'X';
      if (checkWin('X')) {
        board[i] = null; // restore
        return i;
      }
      board[i] = null; // restore
    }
  }

  // 3. Take center if open
  if (board[4] === null) return 4;

  // 4. Take corners
  const corners = [0, 2, 6, 8];
  const openCorners = corners.filter(c => board[c] === null);
  if (openCorners.length > 0) {
    return openCorners[Math.floor(Math.random() * openCorners.length)];
  }

  // 5. Take random open slot
  const openSlots = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) openSlots.push(i);
  }
  return openSlots[Math.floor(Math.random() * openSlots.length)];
}

// Check win conditions
function checkWin(player) {
  return WINNING_COMBINATIONS.some(combination => {
    return combination.every(index => {
      return board[index] === player;
    });
  });
}

// Highlight winning cells
function highlightWin(player) {
  const winCombination = WINNING_COMBINATIONS.find(combination => {
    return combination.every(index => board[index] === player);
  });
  
  if (winCombination) {
    winCombination.forEach(index => {
      const cell = document.querySelector(`.board-cell[data-index="${index}"]`);
      cell.classList.add('winning-cell');
    });
  }
}

// Handle Win
function handleRoundWin() {
  gameActive = false;
  highlightWin('X');
  streak++;
  document.getElementById('streakVal').innerText = streak;
  
  document.getElementById('entityStatus').innerText = "THE ENTITY SHUDDERS";
  document.getElementById('entityStatus').style.color = "var(--color-yellow)";
  
  // Wait and start next round to continue streak
  setTimeout(() => {
    if (gameActive === false) { // check if not restarted manually
      startRound();
    }
  }, 1600);
}

// Handle Tie (Restarts round without breaking streak)
function handleRoundTie() {
  gameActive = false;
  document.getElementById('entityStatus').innerText = "A SILENT STALEMATE";
  document.getElementById('entityStatus').style.color = "#7d82b8";
  
  setTimeout(() => {
    if (gameActive === false) {
      startRound();
    }
  }, 1600);
}

// Handle Loss (Breaks streak, Game Over)
async function handleRoundLoss() {
  gameActive = false;
  highlightWin('O');
  
  document.getElementById('entityStatus').innerText = "THE ENTITY GAINS INGRESS";
  document.getElementById('entityStatus').style.color = "red";
  
  setTimeout(async () => {
    document.getElementById('playView').classList.remove('active');
    document.getElementById('gameOverView').classList.add('active');
    document.getElementById('finalStreakVal').innerText = streak;
    
    const statusEl = document.getElementById('scoreStatusVal');
    statusEl.innerText = "SUBMITTING STREAK TO THE RECORD...";
    
    const token = localStorage.getItem('arcadia_token');
    try {
      await API.submitScore(token, 'eyesyo', streak);
      statusEl.innerText = "STREAK COMMITTED TO ARCADE LOGS.";
    } catch (err) {
      statusEl.innerText = `SUBMIT FAILED: ${err.message}`;
    }
  }, 1600);
}

function restartGame() {
  startGame();
}
