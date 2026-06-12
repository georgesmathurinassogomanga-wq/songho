// Network Game Controller
let lobbyCode = null;
let playerToken = null;
let role = null; // 'south', 'north', or 'spectator'
let opponentJoined = false;
let gameState = null;
let isAnimating = false;
let pollingInterval = null;

// Switch screens
function showScreen(screenId) {
  document.getElementById('lobby-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.add('hidden');
  document.getElementById(screenId).classList.remove('hidden');
}

// Show error message in lobby
function showLobbyError(msg) {
  const errEl = document.getElementById('lobby-error-msg');
  errEl.innerText = msg;
  setTimeout(() => {
    errEl.innerText = '';
  }, 4000);
}

// Initialize lobby
async function handleCreateLobby() {
  try {
    const res = await API.createLobby();
    lobbyCode = res.lobbyCode;
    playerToken = res.playerToken;
    role = res.role;
    opponentJoined = false;
    
    document.getElementById('lobby-code-display').innerText = lobbyCode;
    showScreen('game-screen');
    
    // Fetch initial state
    const data = await API.getState(lobbyCode, playerToken);
    gameState = data.state;
    
    updateUI(gameState, role, opponentJoined);
    
    // Start polling server
    startPolling();
  } catch (e) {
    showLobbyError(e.message);
  }
}

async function handleJoinLobby() {
  const codeInput = document.getElementById('join-code-input');
  const code = codeInput.value.trim();
  
  if (code.length !== 4 || isNaN(code)) {
    showLobbyError("Veuillez entrer un code à 4 chiffres valide.");
    return;
  }
  
  try {
    const res = await API.joinLobby(code);
    lobbyCode = res.lobbyCode;
    playerToken = res.playerToken;
    role = res.role;
    
    document.getElementById('lobby-code-display').innerText = lobbyCode;
    showScreen('game-screen');
    
    // Fetch state
    const data = await API.getState(lobbyCode, playerToken);
    gameState = data.state;
    opponentJoined = data.opponentJoined;
    
    updateUI(gameState, role, opponentJoined);
    
    startPolling();
  } catch (e) {
    showLobbyError(e.message);
  }
}

// Polling loop
function startPolling() {
  if (pollingInterval) clearInterval(pollingInterval);
  
  pollingInterval = setInterval(async () => {
    if (isAnimating) return; // don't poll while animating a move
    
    try {
      const data = await API.getState(lobbyCode, playerToken);
      const serverState = data.state;
      const serverOpponentJoined = data.opponentJoined;
      
      // Check for opponent connection change
      if (serverOpponentJoined !== opponentJoined) {
        opponentJoined = serverOpponentJoined;
        updateUI(serverState, role, opponentJoined, getLegalMoves(serverState));
      }
      
      // Check if a new move was played
      if (serverState.moveNumber > gameState.moveNumber) {
        // Find the last move in history
        const lastMove = serverState.history[serverState.history.length - 1];
        
        // If it was played by the opponent, animate it!
        if (lastMove.player !== role) {
          isAnimating = true;
          const preMoveState = JSON.parse(JSON.stringify(gameState));
          
          await animateSowing(preMoveState, lastMove, lastMove.result, () => {
            isAnimating = false;
            gameState = serverState;
            updateUI(gameState, role, opponentJoined, getLegalMoves(gameState));
            
            if (gameState.status === "ended") {
              showEndGameModal(gameState);
            }
          });
        } else {
          // If it was our own move, we already animated it locally, so just update state
          gameState = serverState;
          updateUI(gameState, role, opponentJoined, getLegalMoves(gameState));
          
          if (gameState.status === "ended") {
            showEndGameModal(gameState);
          }
        }
      } 
      // If the game was reset (moveNumber became 0 or less than local)
      else if (serverState.moveNumber < gameState.moveNumber) {
        gameState = serverState;
        // Hide modals if visible
        document.getElementById('end-game-modal').classList.add('hidden');
        updateUI(gameState, role, opponentJoined, getLegalMoves(gameState));
      }
      
    } catch (e) {
      console.error("Polling error:", e);
    }
  }, 1500);
}

function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

// Local pit click handler
async function handlePitClick(player, pitIndex) {
  if (isAnimating || !gameState || gameState.status !== "playing") return;
  if (!opponentJoined) {
    document.getElementById('game-alert-msg').innerText = "Attendez la connexion de l'adversaire.";
    return;
  }
  if (role !== player) {
    document.getElementById('game-alert-msg').innerText = "Vous ne pouvez pas jouer dans le camp adverse.";
    return;
  }
  if (gameState.currentPlayer !== role) {
    document.getElementById('game-alert-msg').innerText = "Ce n'est pas votre tour.";
    return;
  }
  
  // Local validation first to avoid unnecessary API requests
  const validation = validateMove(gameState, { player, pitIndex });
  if (!validation.ok) {
    document.getElementById('game-alert-msg').innerText = validation.reason;
    return;
  }
  
  document.getElementById('game-alert-msg').innerText = '';
  isAnimating = true;
  
  try {
    const res = await API.submitMove(lobbyCode, playerToken, pitIndex);
    
    // Save pre-move state for animation
    const preMoveState = JSON.parse(JSON.stringify(gameState));
    
    // Animate our move locally
    await animateSowing(preMoveState, { player: role, pitIndex }, res.action, () => {
      isAnimating = false;
      gameState = res.state;
      
      const nextLegal = getLegalMoves(gameState);
      updateUI(gameState, role, opponentJoined, nextLegal);
      
      if (gameState.status === "ended") {
        showEndGameModal(gameState);
      }
    });
    
  } catch (e) {
    isAnimating = false;
    document.getElementById('game-alert-msg').innerText = e.message;
  }
}

// Show End Game Modal
function showEndGameModal(state) {
  const winnerTitle = document.getElementById('modal-winner-title');
  const winnerText = document.getElementById('modal-winner-text');
  const scoreSouth = document.getElementById('modal-score-south');
  const scoreNorth = document.getElementById('modal-score-north');
  const reasonText = document.getElementById('modal-reason-text');
  
  scoreSouth.innerText = state.scores.south;
  scoreNorth.innerText = state.scores.north;
  
  let reasonDesc = "";
  if (state.reason === "score_40") {
    reasonDesc = "Victoire car un joueur a capturé au moins 40 graines.";
  } else if (state.reason === "low_board") {
    reasonDesc = "Fin de partie car il restait moins de 10 graines sur le tablier.";
  } else if (state.reason === "solidarity_impossible") {
    reasonDesc = "Fin de partie par solidarité impossible (le camp adverse est vide et ne peut pas être nourri).";
  }
  reasonText.innerText = reasonDesc;
  
  if (state.winner === "south") {
    winnerTitle.innerText = "Victoire de Sud !";
    winnerText.innerText = "Le joueur Sud remporte la partie !";
    winnerTitle.style.color = "var(--south-color)";
  } else if (state.winner === "north") {
    winnerTitle.innerText = "Victoire de Nord !";
    winnerText.innerText = "Le joueur Nord remporte la partie !";
    winnerTitle.style.color = "var(--north-color)";
  } else {
    winnerTitle.innerText = "Match Nul !";
    winnerText.innerText = "La partie se termine sur une égalité.";
    winnerTitle.style.color = "var(--gold-accent)";
  }
  
  document.getElementById('end-game-modal').classList.remove('hidden');
}

// Reset Game
async function handleResetGame() {
  if (isAnimating) return;
  try {
    await API.resetGame(lobbyCode, playerToken);
    // Polling will detect reset and redraw board
  } catch (e) {
    alert(e.message);
  }
}

// Exit game
function handleExitGame() {
  stopPolling();
  lobbyCode = null;
  playerToken = null;
  role = null;
  opponentJoined = false;
  gameState = null;
  
  // Hide modal
  document.getElementById('end-game-modal').classList.add('hidden');
  // Clear inputs
  document.getElementById('join-code-input').value = '';
  
  showScreen('lobby-screen');
}

// Bind event handlers on load
window.addEventListener('DOMContentLoaded', () => {
  // Bind pit click handlers
  for (let i = 0; i < 7; i++) {
    document.getElementById(`pit-n${i}`).addEventListener('click', () => handlePitClick('north', i));
    document.getElementById(`pit-s${i}`).addEventListener('click', () => handlePitClick('south', i));
  }
  
  // Lobby buttons
  document.getElementById('btn-create-lobby').addEventListener('click', handleCreateLobby);
  document.getElementById('btn-join-lobby').addEventListener('click', handleJoinLobby);
  
  // Join input keyboard enter
  document.getElementById('join-code-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleJoinLobby();
  });
  
  // Game controls
  document.getElementById('btn-reset').addEventListener('click', handleResetGame);
  document.getElementById('btn-modal-restart').addEventListener('click', handleResetGame);
  document.getElementById('btn-exit').addEventListener('click', handleExitGame);
  document.getElementById('btn-modal-exit').addEventListener('click', handleExitGame);
  
  // Sound toggle button
  document.getElementById('btn-sound').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    const soundOn = document.querySelector('.sound-on-icon');
    const soundOff = document.querySelector('.sound-off-icon');
    if (soundEnabled) {
      soundOn.classList.remove('hidden');
      soundOff.classList.add('hidden');
    } else {
      soundOn.classList.add('hidden');
      soundOff.classList.remove('hidden');
    }
  });
});
