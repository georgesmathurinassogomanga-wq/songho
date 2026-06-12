let isOpponentPitFunc, samePositionFunc, opponentFirstPitFunc, opponentPathFunc, otherFunc, sumFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  isOpponentPitFunc = coord.isOpponentPit;
  samePositionFunc = coord.samePosition;
  opponentFirstPitFunc = coord.opponentFirstPit;
  opponentPathFunc = coord.opponentPath;
  otherFunc = coord.other;
  sumFunc = coord.sum;
} else {
  isOpponentPitFunc = isOpponentPit;
  samePositionFunc = samePosition;
  opponentFirstPitFunc = opponentFirstPit;
  opponentPathFunc = opponentPath;
  otherFunc = other;
  sumFunc = sum;
}

function isCaptureValue(seedCount) {
  return seedCount === 2 || seedCount === 3 || seedCount === 4;
}

function canStartCapture(state, player, lastPosition) {
  if (!isOpponentPitFunc(player, lastPosition)) return false;
  if (samePositionFunc(lastPosition, opponentFirstPitFunc(player))) return false;
  const count = state.board[lastPosition.player][lastPosition.pitIndex];
  return isCaptureValue(count);
}

function captureChainPositions(state, player, lastPosition) {
  const path = opponentPathFunc(player);
  const lastIndex = path.findIndex((position) => samePositionFunc(position, lastPosition));
  if (lastIndex <= 0) {
    return [];
  }
  const captured = [];
  for (let index = lastIndex; index >= 0; index--) {
    const position = path[index];
    const count = state.board[position.player][position.pitIndex];
    if (!isCaptureValue(count)) {
      break;
    }
    captured.push({
      player: position.player,
      pitIndex: position.pitIndex,
      seeds: count
    });
  }
  return captured;
}

function wouldEmptyOpponent(state, player, captureList) {
  const opponent = otherFunc(player);
  const remaining = [...state.board[opponent]];
  for (const capture of captureList) {
    remaining[capture.pitIndex] -= capture.seeds;
  }
  return sumFunc(remaining) === 0;
}

function applyCaptureIfAllowed(state, player, captureList) {
  if (captureList.length === 0) return 0;
  if (wouldEmptyOpponent(state, player, captureList)) {
    return 0;
  }
  let total = 0;
  for (const capture of captureList) {
    state.board[capture.player][capture.pitIndex] -= capture.seeds;
    total += capture.seeds;
  }
  state.scores[player] += total;
  return total;
}

function resolveCaptures(state, player, sowingResult) {
  // Cas special du grenier : la derniere graine protegee est capturee seule.
  if (sowingResult.specialCapture > 0) {
    state.scores[player] += sowingResult.specialCapture;
    return {
      captured: sowingResult.specialCapture,
      type: "special-granary"
    };
  }
  const last = sowingResult.lastPosition;
  if (!canStartCapture(state, player, last)) {
    return {
      captured: 0,
      type: "none"
    };
  }
  const captureList = captureChainPositions(state, player, last);
  const captured = applyCaptureIfAllowed(state, player, captureList);
  return {
    captured,
    type: captured > 0 && captureList.length > 1 ? "chain" : "normal",
    cancelledBecauseStarvation: captured === 0 && captureList.length > 0
  };
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    isCaptureValue,
    canStartCapture,
    captureChainPositions,
    wouldEmptyOpponent,
    applyCaptureIfAllowed,
    resolveCaptures
  };
}
