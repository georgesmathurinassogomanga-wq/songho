const { runTests } = require('./shared/js/core/tests.js');
const results = runTests();
let allPass = true;
results.forEach(r => {
  if (r.pass) {
    console.log(`\x1b[32m[PASS]\x1b[0m ${r.name}`);
  } else {
    console.log(`\x1b[31m[FAIL]\x1b[0m ${r.name}: ${r.details}`);
    allPass = false;
  }
});
if (!allPass) {
  process.exit(1);
} else {
  console.log("\n\x1b[32mAll 17 mandatory tests passed successfully!\x1b[0m");
}
