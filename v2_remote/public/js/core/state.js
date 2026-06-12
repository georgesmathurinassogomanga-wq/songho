let totalSeedsFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  totalSeedsFunc = coord.totalSeeds;
} else {
  totalSeedsFunc = totalSeeds;
}

function createGame(startingPlayer = "south") {
  return {
    board: {
      north: [5, 5, 5, 5, 5, 5, 5],
      south: [5, 5, 5, 5, 5, 5, 5]
    },
    scores: { north: 0, south: 0 },
    currentPlayer: startingPlayer,
    status: "playing",
    winner: null,
    reason: null,
    moveNumber: 0,
    history: []
  };
}

function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function assertTotalSeeds(state) {
  const total = totalSeedsFunc(state);
  if (total !== 70) {
    throw new Error(`Invariant casse : ${total} graines au lieu de 70.`);
  }
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    createGame,
    cloneState,
    assertTotalSeeds
  };
}
