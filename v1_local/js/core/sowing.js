let nextPositionsAfterFunc, opponentPathFunc, samePositionFunc, opponentFirstPitFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  nextPositionsAfterFunc = coord.nextPositionsAfter;
  opponentPathFunc = coord.opponentPath;
  samePositionFunc = coord.samePosition;
  opponentFirstPitFunc = coord.opponentFirstPit;
} else {
  nextPositionsAfterFunc = nextPositionsAfter;
  opponentPathFunc = opponentPath;
  samePositionFunc = samePosition;
  opponentFirstPitFunc = opponentFirstPit;
}

function sowNormal(state, player, pitIndex) {
  const seeds = state.board[player][pitIndex];
  const source = { player, pitIndex };
  const visited = [];
  state.board[player][pitIndex] = 0;
  const path = nextPositionsAfterFunc(source);
  for (let i = 0; i < seeds; i++) {
    const position = path[i];
    state.board[position.player][position.pitIndex] += 1;
    visited.push(position);
  }
  return {
    visited,
    lastPosition: visited[visited.length - 1],
    specialCapture: 0
  };
}

function sowGranary(state, player, pitIndex) {
  const seeds = state.board[player][pitIndex];
  const source = { player, pitIndex };
  const visited = [];
  let remaining = seeds;
  let specialCapture = 0;
  state.board[player][pitIndex] = 0;
  // 1. Tour complet sans la case source.
  for (const position of nextPositionsAfterFunc(source)) {
    state.board[position.player][position.pitIndex] += 1;
    visited.push(position);
    remaining -= 1;
  }
  // 2. Reste uniquement chez l'adversaire.
  const path = opponentPathFunc(player);
  for (let i = 0; i < remaining; i++) {
    const position = path[i % path.length];
    const isLastSeed = i === remaining - 1;
    const isProtectedFirstPit = samePositionFunc(position, opponentFirstPitFunc(player));
    if (isLastSeed && isProtectedFirstPit) {
      specialCapture += 1;
      visited.push(position);
      continue;
    }
    state.board[position.player][position.pitIndex] += 1;
    visited.push(position);
  }
  return {
    visited,
    lastPosition: visited[visited.length - 1],
    specialCapture
  };
}

function sow(state, player, pitIndex) {
  const seeds = state.board[player][pitIndex];
  if (seeds <= 0) {
    throw new Error("La case choisie est vide.");
  }
  if (seeds <= 13) {
    return sowNormal(state, player, pitIndex);
  }
  return sowGranary(state, player, pitIndex);
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    sowNormal,
    sowGranary,
    sow
  };
}
