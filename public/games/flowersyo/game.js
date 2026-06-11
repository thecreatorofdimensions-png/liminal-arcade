// FlowersYo Whack-a-Poppy Logic

let score = 0;
let timeLeft = 30;
let gameTimer = null;
let spawnInterval = null;
let activePoppyTimers = Array(9).fill(null);
let activePoppies = Array(9).fill(false);
let isPlaying = false;



// On load check auth
window.addEventListener('load', () => {
  const token = localStorage.getItem('arcadia_token');
  if (!token || !JWT.verify(token)) {
    alert("Authorization required. Returning to arcade.");
    backToArcade();
    return;
  }
  
  loadBestScore();
});


// Back button
function backToArcade() {
  window.location.href = '../../index.html';
}

// Read best score for current user to show on Title view
async function loadBestScore() {
  const token = localStorage.getItem('arcadia_token');
  const payload = JWT.verify(token);
  const bestScoreEl = document.getElementById('bestScoreDisplay');
  
  try {
    const scores = await API.getScores('flowersyo');
    const userBest = scores.find(s => s.username === payload.sub);
    bestScoreEl.innerText = userBest 
      ? `PERSONAL BEST: ${userBest.score} PTS` 
      : `PERSONAL BEST: 0 PTS`;
  } catch(e) {
    bestScoreEl.innerText = `PERSONAL BEST: 0 PTS`;
  }
}

// Start Game
function startGame() {
  score = 0;
  timeLeft = 30;
  isPlaying = true;
  
  document.getElementById('scoreVal').innerText = score;
  document.getElementById('timeVal').innerText = timeLeft;
  
  // Toggle screens
  document.getElementById('titleView').classList.remove('active');
  document.getElementById('playView').classList.add('active');
  document.getElementById('gameOverView').classList.remove('active');
  
  // Bind click handlers to grid poppies
  const poppies = document.querySelectorAll('.mole-poppy');
  poppies.forEach((poppy, idx) => {
    poppy.className = 'mole-poppy'; // reset classes
    // Use onclick directly to avoid duplicate event listeners on restart
    poppy.onclick = (e) => slapPoppy(idx, e);
  });

  // Start timers
  gameTimer = setInterval(updateTime, 1000);
  startSpawner();
}

// Game countdown timer
function updateTime() {
  timeLeft--;
  document.getElementById('timeVal').innerText = timeLeft;
  
  if (timeLeft <= 0) {
    endGame();
  }
}

// Start spawner loop with variable tick rates
function startSpawner() {
  if (!isPlaying) return;

  function tick() {
    if (!isPlaying) return;

    const cells = document.querySelectorAll('.mole-poppy');
    const emptyIndices = [];
    let activeCount = 0;

    for (let i = 0; i < 9; i++) {
      if (activePoppies[i]) {
        activeCount++;
      } else {
        emptyIndices.push(i);
      }
    }

    // Decide how many poppies to spawn in this tick (reduced spawn rate)
    let spawnCount = 0;
    if (activeCount === 0) {
      spawnCount = Math.random() < 0.15 ? 2 : 1; // 85% chance of 1, 15% chance of 2
    } else if (activeCount < 3) {
      const rand = Math.random();
      if (rand < 0.35) spawnCount = 1;
      else if (rand < 0.42) spawnCount = 2;
    }

    // Spawn the selected number of poppies in random empty cells
    for (let s = 0; s < spawnCount && emptyIndices.length > 0; s++) {
      const randIdx = Math.floor(Math.random() * emptyIndices.length);
      const cellIdx = emptyIndices.splice(randIdx, 1)[0];
      spawnPoppy(cellIdx);
    }

    // Schedule next tick at a random time interval (slower overall, still speeds up)
    const nextTickDelay = Math.max(450, (Math.random() * 500 + 600) - (30 - timeLeft) * 8);
    spawnInterval = setTimeout(tick, nextTickDelay);
  }

  tick();
}

function spawnPoppy(idx) {
  const cells = document.querySelectorAll('.mole-poppy');
  const poppy = cells[idx];
  
  activePoppies[idx] = true;
  poppy.className = 'mole-poppy active';

  // Randomize active duration: 1200ms - 2200ms, getting faster as time runs out
  const baseDuration = Math.random() * 1000 + 1200;
  const elapsedMultiplier = (30 - timeLeft) * 14;
  const duration = Math.max(800, baseDuration - elapsedMultiplier);

  activePoppyTimers[idx] = setTimeout(() => {
    if (isPlaying && activePoppies[idx]) {
      // Despawn: fade out to signal no points earned
      poppy.classList.remove('active');
      poppy.classList.add('despawned');
      activePoppies[idx] = false;
      activePoppyTimers[idx] = null;
      setTimeout(() => poppy.classList.remove('despawned'), 400);
    }
  }, duration);
}

// Spawn red confetti particles from a grid-hole element
function spawnConfetti(gridHole) {
  const rect = gridHole.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const count = 12 + Math.floor(Math.random() * 6); // 12-17 particles

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    particle.className = 'confetti-particle';

    // Random red hue variation
    const hue = Math.floor(Math.random() * 20) - 5; // -5 to 15
    const lightness = 40 + Math.floor(Math.random() * 20);
    particle.style.background = `hsl(${hue}, 95%, ${lightness}%)`;

    // Random size
    const size = 4 + Math.random() * 6;
    particle.style.width = size + 'px';
    particle.style.height = size + 'px';

    // Random direction
    const angle = Math.random() * Math.PI * 2;
    const velocity = 40 + Math.random() * 80;
    const tx = Math.cos(angle) * velocity;
    const ty = Math.sin(angle) * velocity - 30; // bias upward

    particle.style.left = cx + 'px';
    particle.style.top = cy + 'px';
    particle.style.setProperty('--tx', tx + 'px');
    particle.style.setProperty('--ty', ty + 'px');

    document.body.appendChild(particle);
    // Clean up after animation
    particle.addEventListener('animationend', () => particle.remove());
  }
}

// Slap poppy event
function slapPoppy(index, event) {
  event.stopPropagation();
  const cells = document.querySelectorAll('.mole-poppy');
  const poppy = cells[index];
  
  if (activePoppies[index] && !poppy.classList.contains('slapped')) {
    score += 10;
    document.getElementById('scoreVal').innerText = score;
    
    // Clear the active timer
    if (activePoppyTimers[index]) {
      clearTimeout(activePoppyTimers[index]);
      activePoppyTimers[index] = null;
    }
    
    activePoppies[index] = false;
    
    // Confetti burst from the grid-hole parent
    const gridHole = poppy.parentElement;
    spawnConfetti(gridHole);
    
    // Slap animation on target
    poppy.classList.remove('active');
    poppy.classList.add('slapped');
    
    setTimeout(() => {
      poppy.classList.remove('slapped');
    }, 350);

    // Dynamic reaction: 40% chance to spawn a new poppy elsewhere
    if (Math.random() < 0.4) {
      const emptyIndices = [];
      for (let i = 0; i < 9; i++) {
        if (!activePoppies[i] && i !== index) {
          emptyIndices.push(i);
        }
      }
      if (emptyIndices.length > 0) {
        const randCell = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        spawnPoppy(randCell);
      }
    }
  }
}

// Restart Game
function restartGame() {
  startGame();
}

// End Game
async function endGame() {
  isPlaying = false;
  clearInterval(gameTimer);
  clearTimeout(spawnInterval);
  
  // Clear all individual poppy timeouts
  for (let i = 0; i < 9; i++) {
    if (activePoppyTimers[i]) {
      clearTimeout(activePoppyTimers[i]);
      activePoppyTimers[i] = null;
    }
    activePoppies[i] = false;
  }
  
  // Clean active states
  const poppies = document.querySelectorAll('.mole-poppy');
  poppies.forEach(p => p.className = 'mole-poppy');
  
  // Show Game Over View
  document.getElementById('playView').classList.remove('active');
  document.getElementById('gameOverView').classList.add('active');
  document.getElementById('finalScoreVal').innerText = score;
  
  const statusEl = document.getElementById('scoreStatusVal');
  statusEl.innerText = "SUBMITTING HIGH SCORE RECORD...";
  
  const token = localStorage.getItem('arcadia_token');
  try {
    await API.submitScore(token, 'flowersyo', score);
    statusEl.innerText = "RECORD SAVED TO ARCADE LOGS.";
  } catch (err) {
    statusEl.innerText = `SUBMIT FAILED: ${err.message}`;
  }
}
