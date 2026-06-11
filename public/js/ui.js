// UI State Management and Handlers

let currentLeaderboard = 'flowersyo';
let authMode = 'login'; // 'login' or 'register'

document.addEventListener('DOMContentLoaded', async () => {
  checkAuthStatus();
  await prepareTransparentPreviews();
  loadLeaderboard();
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

async function prepareTransparentPreviews() {
  const poppySrc = 'assets/poppy_pixel.png?v=4';
  const eyeSrc = 'assets/weirdcore_eye.png?v=4';

  function removeWhiteBg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imageData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 240 && d[i+1] > 240 && d[i+2] > 240) {
            d[i+3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
  }

  const [poppyDataUrl, eyeDataUrl] = await Promise.all([
    removeWhiteBg(poppySrc),
    removeWhiteBg(eyeSrc)
  ]);
  
  const style = document.createElement('style');
  style.innerHTML = `
    .poppy-preview::after {
      background-image: url('${poppyDataUrl}') !important;
    }
    .eye-preview::after {
      background-image: url('${eyeDataUrl}') !important;
    }
  `;
  document.head.appendChild(style);
}

// Verify JWT token stored in localStorage and render user welcome panel
function checkAuthStatus() {
  const token = localStorage.getItem('arcadia_token');
  const userPanel = document.getElementById('userPanel');

  if (token) {
    const payload = JWT.verify(token);
    if (payload) {
      userPanel.innerHTML = `
        <div class="user-welcome">
          HELLO, <span>${payload.sub.toUpperCase()}</span>
        </div>
        <button class="btn btn-secondary" onclick="handleLogout()">LOGOUT</button>
      `;
      return;
    }
  }

  // Not logged in or token expired
  localStorage.removeItem('arcadia_token');
  userPanel.innerHTML = `
    <button class="btn btn-primary" onclick="openAuthModal('login')">LOGIN</button>
    <button class="btn btn-secondary" onclick="openAuthModal('register')">REGISTER</button>
  `;
}

// Toast message handler
function showToast(message, isError = false) {
  // Remove existing toast if present
  const existing = document.querySelector('.toast-msg');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast-msg';
  if (isError) {
    toast.style.backgroundColor = 'rgba(220, 53, 69, 0.95)';
    toast.style.borderColor = '#dc3545';
  }
  toast.innerText = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.5s ease';
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

// Modal open/close handlers
function openAuthModal(mode = 'login') {
  authMode = mode;
  const modal = document.getElementById('authModal');
  const title = document.getElementById('modalTitle');
  const submitBtn = document.getElementById('submitBtn');
  const toggleText = document.getElementById('toggleModalText');

  // Reset inputs
  document.getElementById('authForm').reset();

  if (mode === 'login') {
    title.innerText = 'LOGIN';
    submitBtn.innerText = 'ENTER';
    toggleText.innerText = "Don't have an account? Register";
  } else {
    title.innerText = 'REGISTER';
    submitBtn.innerText = 'CREATE ACCOUNT';
    toggleText.innerText = "Already have an account? Login";
  }

  modal.classList.add('active');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.remove('active');
}

function toggleAuthMode() {
  openAuthModal(authMode === 'login' ? 'register' : 'login');
}

// Authentication submission
async function handleAuthSubmit(event) {
  event.preventDefault();
  const usernameInput = document.getElementById('username').value;
  const passwordInput = document.getElementById('password').value;
  const submitBtn = document.getElementById('submitBtn');

  submitBtn.disabled = true;
  submitBtn.innerText = 'PROCESSING...';

  try {
    let token;
    if (authMode === 'login') {
      token = await API.login(usernameInput, passwordInput);
      showToast(`Welcome back, ${usernameInput}!`);
    } else {
      token = await API.register(usernameInput, passwordInput);
      showToast(`Account created for ${usernameInput}!`);
    }
    
    localStorage.setItem('arcadia_token', token);
    closeAuthModal();
    checkAuthStatus();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerText = authMode === 'login' ? 'ENTER' : 'CREATE ACCOUNT';
  }
}

// Logout
function handleLogout() {
  localStorage.removeItem('arcadia_token');
  showToast("Logged out successfully.");
  checkAuthStatus();
}

// Launch game
function launchGame(gameId) {
  // Check auth first
  const token = localStorage.getItem('arcadia_token');
  if (!token || !JWT.verify(token)) {
    showToast("A token is required to play and save scores. Please log in.", true);
    openAuthModal('login');
    return;
  }

  // Redirect to the subfolder index
  window.location.href = `games/${gameId}/index.html`;
}

// Switch leaderboard tabs
function switchLeaderboard(gameId) {
  currentLeaderboard = gameId;
  const tabs = document.querySelectorAll('.tab-btn');
  tabs[0].classList.toggle('active', gameId === 'flowersyo');
  tabs[1].classList.toggle('active', gameId === 'eyesyo');
  loadLeaderboard();
}

// Load highscores table
async function loadLeaderboard() {
  const body = document.getElementById('boardBody');
  const tableBody = document.getElementById('leaderboardBody');
  tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Retrieving cabinet records...</td></tr>';

  try {
    const scores = await API.getScores(currentLeaderboard);
    tableBody.innerHTML = '';

    if (scores.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No records found. Be the first to play!</td></tr>';
      return;
    }

    scores.forEach((s, idx) => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>#${idx + 1}</td>
        <td>${s.username.toUpperCase()}</td>
        <td>${s.score} ${currentLeaderboard === 'eyesyo' ? 'WINS' : 'PTS'}</td>
        <td>${s.date}</td>
      `;
      tableBody.appendChild(row);
    });
  } catch (err) {
    tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: red;">Failed to load leaderboard data.</td></tr>';
  }
}
