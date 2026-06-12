const { applyMove } = require('./public/js/core/engine.js');
try {
  const state = JSON.parse(process.argv[2]);
  const move = JSON.parse(process.argv[3]);
  const result = applyMove(state, move);
  console.log(JSON.stringify(result));
} catch (e) {
  console.error(e);
  process.exit(1);
}
