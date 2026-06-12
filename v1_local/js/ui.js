// Sound and Audio System
let audioCtx = null;
let soundEnabled = true;

function playSeedSound(delay = 0) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(750, audioCtx.currentTime + delay);
    osc.frequency.exponentialRampToValueAtTime(120, audioCtx.currentTime + delay + 0.07);
    
    gainNode.gain.setValueAtTime(0.25, audioCtx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + delay + 0.07);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(audioCtx.currentTime + delay);
    osc.stop(audioCtx.currentTime + delay + 0.09);
  } catch (e) {
    console.error("Audio Context Error:", e);
  }
}

function playCaptureSound(delay = 0) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, audioCtx.currentTime + delay); // C5
    osc1.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + delay + 0.15); // A5
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, audioCtx.currentTime + delay); // E5
    osc2.frequency.exponentialRampToValueAtTime(1046.5, audioCtx.currentTime + delay + 0.15); // C6
    
    gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + delay + 0.2);
    
    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc1.start(audioCtx.currentTime + delay);
    osc2.start(audioCtx.currentTime + delay);
    osc1.stop(audioCtx.currentTime + delay + 0.2);
    osc2.stop(audioCtx.currentTime + delay + 0.2);
  } catch (e) {
    console.error(e);
  }
}

// Render Seeds in Pit (Golden ratio spiral packing)
function renderSeedsInPit(pitElement, count) {
  pitElement.innerHTML = '';
  const numSeeds = Math.min(count, 50); // limit to 50 for performance
  
  for (let i = 0; i < numSeeds; i++) {
    const seed = document.createElement('div');
    seed.className = 'seed';
    
    // Choose seed gradient (1 to 4)
    const colorIdx = (i % 4) + 1;
    seed.style.background = `var(--seed-color-${colorIdx})`;
    
    // Golden spiral distribution
    let r, theta;
    if (i === 0) {
      r = 0;
      theta = 0;
    } else {
      r = Math.min(24, 6 + Math.sqrt(i) * 3.2);
      theta = i * 137.5 * (Math.PI / 180);
    }
    
    // Center is 37.5px, seed width is 12px, so center offset is 37.5 - 6 = 31.5px
    const x = 31.5 + r * Math.cos(theta);
    const y = 31.5 + r * Math.sin(theta);
    
    seed.style.left = `${x}px`;
    seed.style.top = `${y}px`;
    
    pitElement.appendChild(seed);
  }
  
  // If count is higher than 0, show a small badge with the number for extra readability
  if (count > 0) {
    const badge = document.createElement('div');
    badge.className = 'pit-count-badge';
    badge.innerText = count;
    badge.style.position = 'absolute';
    badge.style.bottom = '-6px';
    badge.style.right = '-6px';
    badge.style.background = 'rgba(15, 23, 42, 0.9)';
    badge.style.border = '1px solid rgba(255,255,255,0.2)';
    badge.style.color = '#fff';
    badge.style.borderRadius = '50%';
    badge.style.width = '18px';
    badge.style.height = '18px';
    badge.style.fontSize = '9px';
    badge.style.fontWeight = 'bold';
    badge.style.display = 'flex';
    badge.style.alignItems = 'center';
    badge.style.justifyContent = 'center';
    badge.style.zIndex = '5';
    pitElement.appendChild(badge);
  }
}

// Display game state
function updateUI(state, legalMoves = []) {
  // 1. Update all pits
  for (let i = 0; i < 7; i++) {
    const nPit = document.getElementById(`pit-n${i}`);
    const sPit = document.getElementById(`pit-s${i}`);
    
    renderSeedsInPit(nPit, state.board.north[i]);
    renderSeedsInPit(sPit, state.board.south[i]);
    
    // Reset legal state classes
    nPit.parentElement.classList.remove('legal', 'south-turn', 'north-turn');
    sPit.parentElement.classList.remove('legal', 'south-turn', 'north-turn');
  }
  
  // 2. Highlight legal moves
  const currentTurnClass = state.currentPlayer === 'south' ? 'south-turn' : 'north-turn';
  legalMoves.forEach(move => {
    const prefix = move.player === 'north' ? 'n' : 's';
    const pitContainer = document.getElementById(`pit-${prefix}${move.pitIndex}`).parentElement;
    pitContainer.classList.add('legal', currentTurnClass);
  });
  
  // 3. Update scores and bars
  document.getElementById('score-south').innerText = state.scores.south;
  document.getElementById('score-north').innerText = state.scores.north;
  
  const progressSouth = Math.min(100, (state.scores.south / 40) * 100);
  const progressNorth = Math.min(100, (state.scores.north / 40) * 100);
  
  document.getElementById('progress-south').style.width = `${progressSouth}%`;
  document.getElementById('progress-north').style.width = `${progressNorth}%`;
  
  // 4. Update status banner
  const turnText = document.getElementById('current-player-text');
  turnText.innerText = state.currentPlayer === 'south' ? 'Sud (J1)' : 'Nord (J2)';
  turnText.className = state.currentPlayer;
  
  // 5. Update history list
  const historyList = document.getElementById('history-list');
  if (state.history.length === 0) {
    historyList.innerHTML = '<div class="empty-history">Aucun coup joué. Cliquez sur une case en surbrillance pour commencer.</div>';
  } else {
    historyList.innerHTML = '';
    [...state.history].reverse().forEach(move => {
      const item = document.createElement('div');
      item.className = `history-item ${move.player}`;
      
      let actionDesc = "";
      let captureDesc = "";
      
      if (move.result.type === "forced-donation") {
        actionDesc = `Don forcé depuis la case d'attaque : ${move.result.donated} graines données à l'adversaire.`;
      } else {
        const sowing = move.result.sowing;
        const totalSown = sowing.visited.length;
        actionDesc = `Sème ${totalSown} graines depuis ${move.player === 'north' ? 'N' : 'S'}${move.pitIndex}.`;
        
        const cap = move.result.capture;
        if (cap.captured > 0) {
          if (cap.type === "special-granary") {
            captureDesc = ` Capture spéciale de grenier : +1 graine.`;
          } else if (cap.type === "chain") {
            captureDesc = ` Capture en chaîne : +${cap.captured} graines.`;
          } else {
            captureDesc = ` Capture normale : +${cap.captured} graines.`;
          }
        }
      }
      
      item.innerHTML = `
        <div class="history-header">
          <span class="move-num">Coup #${move.moveNumber}</span>
          <span class="player-label">${move.player === 'north' ? 'Nord' : 'Sud'}</span>
        </div>
        <div class="history-details">${actionDesc}</div>
        ${captureDesc ? `<div class="history-captures">${captureDesc}</div>` : ''}
      `;
      historyList.appendChild(item);
    });
  }
}

// Sowing animation sequence
async function animateSowing(startState, move, actionResult, onComplete) {
  // Disable board clicks during animation
  document.querySelectorAll('.pit-container').forEach(el => el.classList.remove('legal'));
  
  const isForcedDonation = actionResult.type === "forced-donation";
  
  if (isForcedDonation) {
    // Donation animation: seeds disappear from source, score updates
    const prefix = move.player === 'north' ? 'n' : 's';
    const sourcePit = document.getElementById(`pit-${prefix}${move.pitIndex}`);
    
    // Scale out source pit seeds
    sourcePit.style.transform = 'scale(0.8)';
    playCaptureSound();
    await new Promise(r => setTimeout(r, 400));
    sourcePit.style.transform = 'none';
    
    onComplete();
    return;
  }
  
  // Normal sowing animation
  const sowing = actionResult.sowing;
  const path = sowing.visited;
  
  // Clone initial board state to animate step-by-step
  const boardAnim = JSON.parse(JSON.stringify(startState.board));
  
  // Empty source pit
  boardAnim[move.player][move.pitIndex] = 0;
  const sourcePitElement = document.getElementById(`pit-${move.player === 'north' ? 'n' : 's'}${move.pitIndex}`);
  renderSeedsInPit(sourcePitElement, 0);
  
  // Step through each visited pit in path
  for (let i = 0; i < path.length; i++) {
    const pos = path[i];
    
    // If it's a special capture, the very last seed is captured, so it's not placed in the pit
    const isSpecialCaptureSeed = (sowing.specialCapture > 0) && (i === path.length - 1);
    
    if (!isSpecialCaptureSeed) {
      boardAnim[pos.player][pos.pitIndex] += 1;
      const targetPitElement = document.getElementById(`pit-${pos.player === 'north' ? 'n' : 's'}${pos.pitIndex}`);
      renderSeedsInPit(targetPitElement, boardAnim[pos.player][pos.pitIndex]);
      
      // Visual feedback: brief scale pop on sowed pit
      targetPitElement.style.transform = 'scale(1.15)';
      setTimeout(() => {
        targetPitElement.style.transform = 'none';
      }, 100);
    } else {
      // Special capture seed animation feedback
      playCaptureSound(0.05);
    }
    
    playSeedSound();
    await new Promise(r => setTimeout(r, 180));
  }
  
  // After sowing ends, if there are captures, show capture visual feedback
  const capture = actionResult.capture;
  if (capture && capture.captured > 0) {
    playCaptureSound();
    // If it's chain or normal capture, animate captured pits flashing
    if (capture.type !== "special-granary") {
      // We can find which pits were captured. Since we know the final state,
      // the captured pits are those that became 0 after the move compared to boardAnim.
      // Wait, a captured pit is emptied.
      // Let's find pits in opponent camp that were captured:
      const opponent = move.player === 'north' ? 'south' : 'north';
      const oppPrefix = opponent === 'north' ? 'n' : 's';
      
      // Check the final state vs boardAnim
      // Wait, let's just get the captured list using the captureChainPositions from engine
      // But we can just highlight any pit in the opponent camp that has 0 seeds but had > 0 seeds in boardAnim
      for (let idx = 0; idx < 7; idx++) {
        const afterSowVal = boardAnim[opponent][idx];
        const finalVal = startState.board[opponent][idx]; // startState has been updated in applyMove!
        // wait, applyMove already mutated startState!
        // Yes! startState was mutated.
        // So we can check: if boardAnim[opponent][idx] > 0 and finalVal === 0, then this pit was captured!
        if (afterSowVal > 0 && finalVal === 0) {
          const capturedPit = document.getElementById(`pit-${oppPrefix}${idx}`);
          capturedPit.style.border = '2px solid #ef4444';
          capturedPit.style.boxShadow = '0 0 20px rgba(239, 68, 68, 0.6)';
          capturedPit.style.transform = 'scale(0.9)';
        }
      }
      
      await new Promise(r => setTimeout(r, 600));
      
      // Reset borders
      for (let idx = 0; idx < 7; idx++) {
        const capturedPit = document.getElementById(`pit-${oppPrefix}${idx}`);
        capturedPit.style.border = 'none';
        capturedPit.style.boxShadow = 'none';
        capturedPit.style.transform = 'none';
      }
    }
  }
  
  onComplete();
}

// Collapsible test panel
function toggleTestPanel() {
  const panel = document.getElementById('test-panel');
  panel.classList.toggle('collapsed');
}
