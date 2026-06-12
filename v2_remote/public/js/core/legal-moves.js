let attackPitFunc, otherFunc, sumFunc, cloneStateFunc, sowFunc, canStartCaptureFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  attackPitFunc = coord.attackPit;
  otherFunc = coord.other;
  sumFunc = coord.sum;

  const st = require('./state.js');
  cloneStateFunc = st.cloneState;

  const sowMod = require('./sowing.js');
  sowFunc = sowMod.sow;

  const cap = require('./capture.js');
  canStartCaptureFunc = cap.canStartCapture;
} else {
  attackPitFunc = attackPit;
  otherFunc = other;
  sumFunc = sum;
  cloneStateFunc = cloneState;
  sowFunc = sow;
  canStartCaptureFunc = canStartCapture;
}

function isAttackPitMove(player, pitIndex) {
  const attack = attackPitFunc(player);
  return attack.player === player && attack.pitIndex === pitIndex;
}

function isForbiddenAttackMove(state, player, pitIndex) {
  if (!isAttackPitMove(player, pitIndex)) return false;
  const seeds = state.board[player][pitIndex];
  if (seeds === 1) {
    return true;
  }
  if (seeds === 2) {
    return !wouldMoveCapture(state, player, pitIndex);
  }
  return false;
}

function wouldMoveCapture(state, player, pitIndex) {
  const simulated = cloneStateFunc(state);
  const sowing = sowFunc(simulated, player, pitIndex);
  if (sowing.specialCapture > 0) {
    return true;
  }
  const last = sowing.lastPosition;
  return canStartCaptureFunc(simulated, player, last);
}

function opponentCampIsEmpty(state, player) {
  return sumFunc(state.board[otherFunc(player)]) === 0;
}

function countDeliveredToOpponent(state, player, pitIndex) {
  const simulated = cloneStateFunc(state);
  const before = sumFunc(simulated.board[otherFunc(player)]);
  sowFunc(simulated, player, pitIndex);
  const after = sumFunc(simulated.board[otherFunc(player)]);
  return after - before;
}

function ownNonEmptyMoves(state, player) {
  const moves = [];
  for (let pitIndex = 0; pitIndex < 7; pitIndex++) {
    if (state.board[player][pitIndex] > 0) {
      moves.push({ player, pitIndex });
    }
  }
  return moves;
}

function getSolidarityMoves(state, player) {
  const candidates = ownNonEmptyMoves(state, player);
  const ordinary = candidates.filter((move) => {
    return !isForbiddenAttackMove(state, player, move.pitIndex);
  });
  const enriched = ordinary.map((move) => ({
    ...move,
    delivered: countDeliveredToOpponent(state, player, move.pitIndex)
  }));
  const atLeastSeven = enriched.filter((move) => move.delivered >= 7);
  if (atLeastSeven.length > 0) {
    return atLeastSeven;
  }
  const positive = enriched.filter((move) => move.delivered > 0);
  if (positive.length > 0) {
    const maxDelivered = Math.max(...positive.map((move) => move.delivered));
    return positive.filter((move) => move.delivered === maxDelivered);
  }
  const forcedDonation = candidates.filter((move) => {
    return isAttackPitMove(player, move.pitIndex)
      && [1, 2].includes(state.board[player][move.pitIndex]);
  });
  return forcedDonation.map((move) => ({
    ...move,
    forcedDonation: true
  }));
}

function getLegalMoves(state) {
  const player = state.currentPlayer;
  if (state.status !== "playing") {
    return [];
  }
  if (opponentCampIsEmpty(state, player)) {
    return getSolidarityMoves(state, player);
  }
  return ownNonEmptyMoves(state, player).filter((move) => {
    return !isForbiddenAttackMove(state, player, move.pitIndex);
  });
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    isAttackPitMove,
    isForbiddenAttackMove,
    wouldMoveCapture,
    opponentCampIsEmpty,
    countDeliveredToOpponent,
    ownNonEmptyMoves,
    getSolidarityMoves,
    getLegalMoves
  };
}
