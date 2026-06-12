// Game State
let gameState = null;
let isAnimating = false;
let isBoardRotated = false;

// Initialize the game
function initGame() {
  gameState = createGame("south"); // South (J1) starts
  isAnimating = false;
  
  // Hide end game modal
  document.getElementById('end-game-modal').classList.add('hidden');
  
  // Clear any alerts
  document.getElementById('game-alert-msg').innerText = '';
  
  // Update the UI
  const legalMoves = getLegalMoves(gameState);
  updateUI(gameState, legalMoves);
}

// Handle pit click
async function handlePitClick(player, pitIndex) {
  if (isAnimating || gameState.status !== "playing") return;
  
  // Validate move
  const validation = validateMove(gameState, { player, pitIndex });
  if (!validation.ok) {
    document.getElementById('game-alert-msg').innerText = validation.reason;
    return;
  }
  
  document.getElementById('game-alert-msg').innerText = '';
  isAnimating = true;
  
  // Save pre-move state for animation
  const preMoveState = JSON.parse(JSON.stringify(gameState));
  
  // Apply the move (mutates gameState)
  const result = applyMove(gameState, { player, pitIndex });
  
  if (result.ok) {
    // Run the sowing animation
    await animateSowing(preMoveState, { player, pitIndex }, result.action, () => {
      isAnimating = false;
      
      // Update UI with post-move state
      const nextLegal = getLegalMoves(gameState);
      updateUI(gameState, nextLegal);
      
      // Check if game ended
      if (gameState.status === "ended") {
        showEndGameModal(gameState);
      }
    });
  } else {
    isAnimating = false;
    document.getElementById('game-alert-msg').innerText = result.error;
  }
}

// Show End Game Modal
function showEndGameModal(state) {
  const winnerTitle = document.getElementById('modal-winner-title');
  const winnerText = document.getElementById('modal-winnerText'); // wait, let's check exact ID in index.html
  // Let's check ID: modal-winner-text, modal-score-south, modal-score-north, modal-reason-text
  const winnerTextEl = document.getElementById('modal-winner-text');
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
    winnerTextEl.innerText = "Le joueur Sud (Joueur 1) remporte la partie !";
    winnerTitle.style.color = "var(--south-color)";
  } else if (state.winner === "north") {
    winnerTitle.innerText = "Victoire de Nord !";
    winnerTextEl.innerText = "Le joueur Nord (Joueur 2) remporte la partie !";
    winnerTitle.style.color = "var(--north-color)";
  } else {
    winnerTitle.innerText = "Match Nul !";
    winnerTextEl.innerText = "La partie se termine sur une égalité.";
    winnerTitle.style.color = "var(--gold-accent)";
  }
  
  document.getElementById('end-game-modal').classList.remove('hidden');
}

// Run Unit Tests inside the UI
function executeTestsInUI() {
  const resultsEl = document.getElementById('test-results');
  resultsEl.innerHTML = '<p class="text-muted">Exécution des tests...</p>';
  
  setTimeout(() => {
    try {
      const results = runTests();
      resultsEl.innerHTML = '';
      
      let allPass = true;
      results.forEach((test, idx) => {
        const item = document.createElement('div');
        item.className = `test-item ${test.pass ? 'pass' : 'fail'}`;
        item.innerHTML = `
          <span>${test.name}</span>
          <span class="test-status">${test.pass ? '✓ PASS' : '✗ FAIL'}</span>
        `;
        resultsEl.appendChild(item);
        if (!test.pass) allPass = false;
      });
      
      const summary = document.createElement('div');
      summary.style.marginTop = '10px';
      summary.style.fontWeight = 'bold';
      summary.style.fontSize = '12px';
      summary.style.textAlign = 'center';
      
      if (allPass) {
        summary.style.color = 'var(--south-color)';
        summary.innerText = "Succès : Les 17 tests obligatoires sont validés !";
      } else {
        summary.style.color = '#ef4444';
        summary.innerText = "Erreur : Certains tests ont échoué.";
      }
      resultsEl.appendChild(summary);
      
    } catch (e) {
      resultsEl.innerHTML = `<p style="color:#ef4444">Erreur d'exécution : ${e.message}</p>`;
    }
  }, 100);
}

// Bind Event Listeners on load
window.addEventListener('DOMContentLoaded', () => {
  // Bind pit click handlers
  for (let i = 0; i < 7; i++) {
    document.getElementById(`pit-n${i}`).addEventListener('click', () => handlePitClick('north', i));
    document.getElementById(`pit-s${i}`).addEventListener('click', () => handlePitClick('south', i));
  }
  
  // Reset Button
  document.getElementById('btn-reset').addEventListener('click', initGame);
  document.getElementById('btn-modal-restart').addEventListener('click', initGame);
  
  // Rotate Board Button
  document.getElementById('btn-rotate').addEventListener('click', () => {
    isBoardRotated = !isBoardRotated;
    const board = document.getElementById('songo-board');
    if (isBoardRotated) {
      board.classList.add('rotated');
    } else {
      board.classList.remove('rotated');
    }
  });
  
  // Sound Button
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
  
  // Unit Tests Run Button
  document.getElementById('btn-run-tests').addEventListener('click', executeTestsInUI);
  
  // Initialize
  initGame();
});
