let otherFunc, assertTotalSeedsFunc, sowFunc, resolveCapturesFunc, getLegalMovesFunc, resolveEndGameAfterMoveFunc, resolveEndGameBeforeTurnFunc;
if (typeof require !== 'undefined') {
  const coord = require('./coordinates.js');
  otherFunc = coord.other;

  const st = require('./state.js');
  assertTotalSeedsFunc = st.assertTotalSeeds;

  const sowMod = require('./sowing.js');
  sowFunc = sowMod.sow;

  const cap = require('./capture.js');
  resolveCapturesFunc = cap.resolveCaptures;

  const lm = require('./legal-moves.js');
  getLegalMovesFunc = lm.getLegalMoves;

  const eg = require('./end-game.js');
  resolveEndGameAfterMoveFunc = eg.resolveEndGameAfterMove;
  resolveEndGameBeforeTurnFunc = eg.resolveEndGameBeforeTurn;
} else {
  otherFunc = other;
  assertTotalSeedsFunc = assertTotalSeeds;
  sowFunc = sow;
  resolveCapturesFunc = resolveCaptures;
  getLegalMovesFunc = getLegalMoves;
  resolveEndGameAfterMoveFunc = resolveEndGameAfterMove;
  resolveEndGameBeforeTurnFunc = resolveEndGameBeforeTurn;
}

function applyForcedDonation(state, player, pitIndex) {
  const seeds = state.board[player][pitIndex];
  state.board[player][pitIndex] = 0;
  state.scores[otherFunc(player)] += seeds;
  return {
    type: "forced-donation",
    donated: seeds
  };
}

function validateMove(state, move) {
  if (state.status !== "playing") {
    return { ok: false, reason: "La partie est terminee." };
  }
  if (move.player !== state.currentPlayer) {
    return { ok: false, reason: "Ce n'est pas le tour de ce joueur." };
  }
  if (move.pitIndex < 0 || move.pitIndex > 6) {
    return { ok: false, reason: "Case inconnue." };
  }
  if (state.board[move.player][move.pitIndex] <= 0) {
    return { ok: false, reason: "La case est vide." };
  }
  const legalMoves = getLegalMovesFunc(state);
  const legal = legalMoves.some((legalMove) => {
    return legalMove.player === move.player && legalMove.pitIndex === move.pitIndex;
  });
  if (!legal) {
    return { ok: false, reason: "Coup interdit par les regles." };
  }
  return { ok: true };
}

function applyMove(state, move) {
  const validation = validateMove(state, move);
  if (!validation.ok) {
    return {
      state,
      ok: false,
      error: validation.reason
    };
  }
  const legalMove = getLegalMovesFunc(state).find((item) => {
    return item.player === move.player && item.pitIndex === move.pitIndex;
  });
  let actionResult;
  if (legalMove && legalMove.forcedDonation) {
    actionResult = applyForcedDonation(state, move.player, move.pitIndex);
  } else {
    const sowing = sowFunc(state, move.player, move.pitIndex);
    const capture = resolveCapturesFunc(state, move.player, sowing);
    actionResult = {
      type: "sow",
      sowing,
      capture
    };
  }
  state.moveNumber += 1;
  state.history.push({
    moveNumber: state.moveNumber,
    player: move.player,
    pitIndex: move.pitIndex,
    result: actionResult
  });
  resolveEndGameAfterMoveFunc(state);
  if (state.status === "playing") {
    state.currentPlayer = otherFunc(state.currentPlayer);
    resolveEndGameBeforeTurnFunc(state);
  }
  assertTotalSeedsFunc(state);
  return {
    state,
    ok: true,
    action: actionResult
  };
}

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = {
    validateMove,
    applyMove,
    applyForcedDonation
  };
}
