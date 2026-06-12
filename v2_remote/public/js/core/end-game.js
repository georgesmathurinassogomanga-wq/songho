let sumFunc, boardSeedsFunc, getLegalMovesFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  sumFunc = coord.sum;
  boardSeedsFunc = coord.boardSeeds;

  const lm = require('./legal-moves.js');
  getLegalMovesFunc = lm.getLegalMoves;
} else {
  sumFunc = sum;
  boardSeedsFunc = boardSeeds;
  getLegalMovesFunc = getLegalMoves;
}

function collectRemainingSeeds(state) {
  state.scores.north += sumFunc(state.board.north);
  state.scores.south += sumFunc(state.board.south);
  state.board.north = [0, 0, 0, 0, 0, 0, 0];
  state.board.south = [0, 0, 0, 0, 0, 0, 0];
}

function computeWinner(state) {
  if (state.scores.north >= 40) return "north";
  if (state.scores.south >= 40) return "south";
  if (state.scores.north > state.scores.south) return "north";
  if (state.scores.south > state.scores.north) return "south";
  return "draw";
}

function computeWinnerStrict40OrDraw(state) {
  if (state.scores.north >= 40) return "north";
  if (state.scores.south >= 40) return "south";
  return "draw";
}

function resolveEndGameAfterMove(state) {
  if (state.scores.north >= 40 || state.scores.south >= 40) {
    state.status = "ended";
    state.reason = "score_40";
    state.winner = computeWinner(state);
    return;
  }
  if (boardSeedsFunc(state) < 10) {
    collectRemainingSeeds(state);
    state.status = "ended";
    state.reason = "low_board";
    state.winner = computeWinnerStrict40OrDraw(state);
    return;
  }
}

function resolveEndGameBeforeTurn(state) {
  const legalMoves = getLegalMovesFunc(state);
  if (legalMoves.length > 0) {
    return;
  }
  collectRemainingSeeds(state);
  state.status = "ended";
  state.reason = "solidarity_impossible";
  state.winner = computeWinnerStrict40OrDraw(state);
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    collectRemainingSeeds,
    computeWinner,
    computeWinnerStrict40OrDraw,
    resolveEndGameAfterMove,
    resolveEndGameBeforeTurn
  };
}
