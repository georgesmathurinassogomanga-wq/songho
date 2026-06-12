let createGameFunc, cloneStateFunc, applyMoveFunc, getLegalMovesFunc, boardSeedsFunc, resolveEndGameBeforeTurnFunc;
if (typeof require !== 'undefined') {
  const st = require('./state.js');
  createGameFunc = st.createGame;
  cloneStateFunc = st.cloneState;

  const eng = require('./engine.js');
  applyMoveFunc = eng.applyMove;

  const lm = require('./legal-moves.js');
  getLegalMovesFunc = lm.getLegalMoves;

  const coord = require('./coordinates.js');
  boardSeedsFunc = coord.boardSeeds;

  const eg = require('./end-game.js');
  resolveEndGameBeforeTurnFunc = eg.resolveEndGameBeforeTurn;
} else {
  createGameFunc = createGame;
  cloneStateFunc = cloneState;
  applyMoveFunc = applyMove;
  getLegalMovesFunc = getLegalMoves;
  boardSeedsFunc = boardSeeds;
  resolveEndGameBeforeTurnFunc = resolveEndGameBeforeTurn;
}

const runTests = () => {
  const results = [];

  const assert = (name, condition, details = "") => {
    if (condition) {
      results.push({ name, pass: true, details });
    } else {
      results.push({ name, pass: false, details });
    }
  };

  // 1. Etat initial
  try {
    const state = createGameFunc("south");
    assert(
      "31.1 État initial",
      state.board.north.every(s => s === 5) &&
      state.board.south.every(s => s === 5) &&
      state.scores.north === 0 &&
      state.scores.south === 0 &&
      state.currentPlayer === "south" &&
      state.status === "playing",
      `North: ${state.board.north}, South: ${state.board.south}`
    );
  } catch (e) {
    assert("31.1 État initial", false, e.message);
  }

  // 2. Semaille normale Sud (S2 = 5)
  try {
    const state = createGameFunc("south");
    const res = applyMoveFunc(state, { player: "south", pitIndex: 2 });
    assert(
      "31.2 Semaille normale Sud",
      res.ok &&
      state.board.south[2] === 0 &&
      state.board.south[1] === 6 &&
      state.board.south[0] === 6 &&
      state.board.north[0] === 6 &&
      state.board.north[1] === 6 &&
      state.board.north[2] === 6,
      `South board: ${state.board.south}, North board: ${state.board.north}`
    );
  } catch (e) {
    assert("31.2 Semaille normale Sud", false, e.message);
  }

  // 3. Semaille normale Nord (N4 = 5)
  try {
    const state = createGameFunc("north");
    const res = applyMoveFunc(state, { player: "north", pitIndex: 4 });
    assert(
      "31.3 Semaille normale Nord",
      res.ok &&
      state.board.north[4] === 0 &&
      state.board.north[5] === 6 &&
      state.board.north[6] === 6 &&
      state.board.south[6] === 6 &&
      state.board.south[5] === 6 &&
      state.board.south[4] === 6,
      `North board: ${state.board.north}, South board: ${state.board.south}`
    );
  } catch (e) {
    assert("31.3 Semaille normale Nord", false, e.message);
  }

  // 4. Grenier avec 14 graines
  try {
    const state = createGameFunc("south");
    // South: S3 = 14. Balance by setting other South pits to 4, and North pits to 4 (N0=5, N1=5, N2=5, N3=5, others=4)
    state.board.south = [4, 4, 4, 14, 4, 4, 4];
    state.board.north = [5, 5, 5, 5, 4, 4, 4];
    const res = applyMoveFunc(state, { player: "south", pitIndex: 3 });
    // S3 (14) becomes 0.
    // 13 other pits get +1 (including N0, which goes from 5 to 6).
    // The 14th seed falls on N0 (first opponent pit) and is special-granary captured.
    assert(
      "31.4 Grenier avec 14 graines",
      res.ok &&
      state.board.south[3] === 0 &&
      state.scores.south === 1 &&
      state.board.north[0] === 6 &&
      res.action.capture.captured === 1 &&
      res.action.capture.type === "special-granary",
      `South score: ${state.scores.south}, N0: ${state.board.north[0]}, action: ${JSON.stringify(res.action)}`
    );
  } catch (e) {
    assert("31.4 Grenier avec 14 graines", false, e.message);
  }

  // 5. Grenier avec 15 graines
  try {
    const state = createGameFunc("south");
    // S3 = 15. South pits = 4. North pits: N0=5, N1=5, N2=5, N3=5, N4=4, N5=4, N6=3.
    state.board.south = [4, 4, 4, 15, 4, 4, 4];
    state.board.north = [5, 5, 5, 5, 4, 4, 3];
    const res = applyMoveFunc(state, { player: "south", pitIndex: 3 });
    // S3 becomes 0.
    // N0 becomes 5 + 1 (tour) + 1 (14th) = 7.
    // N1 becomes 5 + 1 (tour) + 1 (15th) = 7.
    assert(
      "31.5 Grenier avec 15 graines",
      res.ok &&
      state.board.south[3] === 0 &&
      state.scores.south === 0 &&
      state.board.north[0] === 7 &&
      state.board.north[1] === 7,
      `N0: ${state.board.north[0]}, N1: ${state.board.north[1]}, south score: ${state.scores.south}`
    );
  } catch (e) {
    assert("31.5 Grenier avec 15 graines", false, e.message);
  }

  // 6. Capture normale
  try {
    const state = createGameFunc("south");
    // South plays S2 (5). Ends on N2.
    // We want N2 to have 2 seeds after sowing (starts at 1).
    // Balance: N2 = 1, N3 = 9, others = 5.
    state.board.north[2] = 1;
    state.board.north[3] = 9;
    const res = applyMoveFunc(state, { player: "south", pitIndex: 2 });
    assert(
      "31.6 Capture normale",
      res.ok &&
      state.scores.south === 2 &&
      state.board.north[2] === 0,
      `South score: ${state.scores.south}, N2: ${state.board.north[2]}`
    );
  } catch (e) {
    assert("31.6 Capture normale", false, e.message);
  }

  // 7. Capture interdite dans la première case adverse
  try {
    const state = createGameFunc("south");
    // South plays S4 (5). Ends on N0.
    // We want N0 to have 3 seeds after sowing (starts at 2).
    // Balance: N0 = 2, N1 = 8, others = 5.
    state.board.north[0] = 2;
    state.board.north[1] = 8;
    const res = applyMoveFunc(state, { player: "south", pitIndex: 4 });
    assert(
      "31.7 Capture interdite première case adverse",
      res.ok &&
      state.scores.south === 0 &&
      state.board.north[0] === 3,
      `South score: ${state.scores.south}, N0: ${state.board.north[0]}`
    );
  } catch (e) {
    assert("31.7 Capture interdite première case adverse", false, e.message);
  }

  // 8. Prise à la chaîne incluant la première case adverse
  try {
    const state = createGameFunc("south");
    // South plays S2 (5). Ends on N2.
    // N2 starts at 1 (ends 2), N1 starts at 3 (ends 4), N0 starts at 2 (ends 3).
    // Balance: N2=1, N1=3, N0=2, N3=14.
    state.board.north[2] = 1;
    state.board.north[1] = 3;
    state.board.north[0] = 2;
    state.board.north[3] = 14;
    const res = applyMoveFunc(state, { player: "south", pitIndex: 2 });
    assert(
      "31.8 Prise à la chaîne incluant première case adverse",
      res.ok &&
      state.scores.south === 9 && // 2 + 4 + 3 = 9
      state.board.north[2] === 0 &&
      state.board.north[1] === 0 &&
      state.board.north[0] === 0,
      `South score: ${state.scores.south}, N0: ${state.board.north[0]}, N1: ${state.board.north[1]}, N2: ${state.board.north[2]}`
    );
  } catch (e) {
    assert("31.8 Prise à la chaîne incluant première case adverse", false, e.message);
  }

  // 9. Capture qui affame l'adversaire
  try {
    const state = createGameFunc("south");
    // South plays S0 (2). Sowing path: N0, N1.
    // North board has N0=2, N1=1, others=0.
    // Sowing makes N0=3, N1=2.
    // Capturing both would empty North camp completely!
    // Balance: North board = 3, South board = 32 (S0=2, others=5), South score = 35.
    state.board.north = [2, 1, 0, 0, 0, 0, 0];
    state.board.south = [2, 5, 5, 5, 5, 5, 5];
    state.scores.south = 35;
    const res = applyMoveFunc(state, { player: "south", pitIndex: 0 });
    assert(
      "31.9 Capture qui affame l'adversaire",
      res.ok &&
      state.scores.south === 35 && // no change
      state.board.north[0] === 3 &&
      state.board.north[1] === 2,
      `South score: ${state.scores.south}, N0: ${state.board.north[0]}, N1: ${state.board.north[1]}`
    );
  } catch (e) {
    assert("31.9 Capture qui affame l'adversaire", false, e.message);
  }

  // 10. Coup interdit depuis la case d'attaque avec 1 graine
  try {
    const state = createGameFunc("south");
    // South attack is S0. S0 = 1. Balance S1 = 9.
    state.board.south[0] = 1;
    state.board.south[1] = 9;
    const legalMoves = getLegalMovesFunc(state);
    const s0Legal = legalMoves.some(m => m.pitIndex === 0);
    assert(
      "31.10 Coup interdit depuis case d'attaque avec 1 graine",
      !s0Legal,
      `S0 is legal: ${s0Legal}`
    );
  } catch (e) {
    assert("31.10 Coup interdit depuis case d'attaque avec 1 graine", false, e.message);
  }

  // 11. Coup interdit depuis la case d'attaque avec 2 graines sans capture
  try {
    const state = createGameFunc("south");
    // S0 = 2. Balance S1 = 8.
    state.board.south[0] = 2;
    state.board.south[1] = 8;
    const legalMoves = getLegalMovesFunc(state);
    const s0Legal = legalMoves.some(m => m.pitIndex === 0);
    assert(
      "31.11 Coup interdit depuis case d'attaque avec 2 graines sans capture",
      !s0Legal,
      `S0 is legal: ${s0Legal}`
    );
  } catch (e) {
    assert("31.11 Coup interdit depuis case d'attaque avec 2 graines sans capture", false, e.message);
  }

  // 12. Coup autorisé depuis la case d'attaque avec 2 graines si capture
  try {
    const state = createGameFunc("south");
    // S0 = 2, N1 = 1, S1 = 12.
    state.board.south[0] = 2;
    state.board.north[1] = 1;
    state.board.south[1] = 12;
    const legalMoves = getLegalMovesFunc(state);
    const s0Legal = legalMoves.some(m => m.pitIndex === 0);
    assert(
      "31.12 Coup autorisé depuis case d'attaque avec 2 graines si capture",
      s0Legal,
      `S0 is legal: ${s0Legal}`
    );
  } catch (e) {
    assert("31.12 Coup autorisé depuis case d'attaque avec 2 graines si capture", false, e.message);
  }

  // 13. Solidarité avec au moins 7 graines données
  try {
    const state = createGameFunc("south");
    // North empty. South has S6=7, S1=8. Others in South = 0.
    // Balance: South score = 55.
    state.board.north = [0, 0, 0, 0, 0, 0, 0];
    state.board.south = [0, 8, 0, 0, 0, 0, 7];
    state.scores.south = 55;
    const legalMoves = getLegalMovesFunc(state);
    const onlyS1 = legalMoves.length === 1 && legalMoves[0].pitIndex === 1;
    assert(
      "31.13 Solidarité avec au moins 7 graines données",
      onlyS1,
      `Legal moves: ${JSON.stringify(legalMoves)}`
    );
  } catch (e) {
    assert("31.13 Solidarité avec au moins 7 graines données", false, e.message);
  }

  // 14. Solidarité avec maximum possible
  try {
    const state = createGameFunc("south");
    // North empty. South has S1=5, S6=4. Others = 0.
    // Balance: South score = 61.
    state.board.north = [0, 0, 0, 0, 0, 0, 0];
    state.board.south = [0, 5, 0, 0, 0, 0, 4];
    state.scores.south = 61;
    const legalMoves = getLegalMovesFunc(state);
    const onlyS1 = legalMoves.length === 1 && legalMoves[0].pitIndex === 1;
    assert(
      "31.14 Solidarité avec maximum possible",
      onlyS1,
      `Legal moves: ${JSON.stringify(legalMoves)}`
    );
  } catch (e) {
    assert("31.14 Solidarité avec maximum possible", false, e.message);
  }

  // 15. Solidarité impossible
  try {
    const state = createGameFunc("south");
    // North empty. South has S1=1. Others = 0.
    // Balance: South score = 69.
    state.board.north = [0, 0, 0, 0, 0, 0, 0];
    state.board.south = [0, 1, 0, 0, 0, 0, 0];
    state.scores.south = 69;
    
    // Explicitly check that calling resolveEndGameBeforeTurn finishes the game
    resolveEndGameBeforeTurnFunc(state);
    
    assert(
      "31.15 Solidarité impossible",
      state.status === "ended" &&
      state.reason === "solidarity_impossible" &&
      state.scores.south === 70, // S1 (1 seed) collected
      `Status: ${state.status}, Reason: ${state.reason}, South score: ${state.scores.south}`
    );
  } catch (e) {
    assert("31.15 Solidarité impossible", false, e.message);
  }

  // 16. Fin par moins de 10 graines (low_board)
  try {
    const state = createGameFunc("south");
    // South has S6 = 1. North has N1 = 2.
    // Balance: South score = 37, North score = 30.
    state.board.south = [0, 0, 0, 0, 0, 0, 1];
    state.board.north = [0, 2, 0, 0, 0, 0, 0];
    state.scores.south = 37;
    state.scores.north = 30;
    const res = applyMoveFunc(state, { player: "south", pitIndex: 6 });
    assert(
      "31.16 Fin par moins de 10 graines",
      state.status === "ended" &&
      state.reason === "low_board" &&
      state.scores.south === 38 && // 37 + 1 (from S5)
      state.scores.north === 32, // 30 + 2 (from N1)
      `Status: ${state.status}, Reason: ${state.reason}, Scores: ${JSON.stringify(state.scores)}`
    );
  } catch (e) {
    assert("31.16 Fin par moins de 10 graines", false, e.message);
  }

  // 17. Fin par score 40
  try {
    const state = createGameFunc("south");
    // South plays S2 (5). Ends on N2 (captured).
    // Balance: South score = 38, South board = [0,0,5,5,5,5,5], North board = [0,0,1,2,2,2,0].
    state.scores.south = 38;
    state.scores.north = 0;
    state.board.south = [0, 0, 5, 5, 5, 5, 5];
    state.board.north = [0, 0, 1, 2, 2, 2, 0];
    const res = applyMoveFunc(state, { player: "south", pitIndex: 2 });
    assert(
      "31.17 Fin par score 40",
      state.status === "ended" &&
      state.reason === "score_40" &&
      state.winner === "south" &&
      state.scores.south === 40,
      `Status: ${state.status}, Winner: ${state.winner}, South score: ${state.scores.south}`
    );
  } catch (e) {
    assert("31.17 Fin par score 40", false, e.message);
  }

  return results;
};

if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = { runTests };
}
