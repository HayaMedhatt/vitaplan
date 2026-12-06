// Optional check (needs Node.js):  node tests/test_calc.js
const assert = require("assert");
const VP = require("../js/calc.js");

assert.strictEqual(VP.calculateBmi(70, 175), 22.9);
assert.strictEqual(VP.bmiCategory(18.5), "Normal");
assert.strictEqual(VP.bmiCategory(25.0), "Overweight");
assert.strictEqual(VP.bmiCategory(30.0), "Obese");

const r = VP.analyze(70, 175, 30, "male", "moderate");
assert.strictEqual(r.category, "Normal");
assert.strictEqual(r.maintenance, 2556);
assert.strictEqual(r.target, 2556);
assert.deepStrictEqual([r.healthyMin, r.healthyMax], [56.7, 76.3]);
assert.strictEqual(r.macros.protein.grams, 128);
assert.ok(VP.analyze(90, 150, 60, "female", "sedentary").target >= 1200); // safety floor

assert.strictEqual(VP.normalizePhone("+20 100 123 4567"), "201001234567");
assert.strictEqual(VP.normalizePhone("0100 123 4567"), "201001234567");
assert.strictEqual(VP.normalizePhone("12"), null);

// the plan survives the trip through a link (including Arabic names)
for (const name of ["Salma Hassan", "هاية عبدالحميد"]) {
  const c = { name, age: 28, gender: "female", height: 165, weight: 62, activity: "light" };
  const back = VP.decodePlan(VP.encodePlan(c));
  assert.strictEqual(back.name, name);
  assert.strictEqual(back.weight, 62);
}
assert.strictEqual(VP.decodePlan("garbage"), null);
console.log("calc tests passed");
