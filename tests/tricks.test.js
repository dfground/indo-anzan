// 実行: node tests/tricks.test.js
const assert = require('assert');
const { TRICKS, POOL, byId, usable, questions, stat, weights, mix } = require('../app/src/main/assets/tricks.js');

const calc = { '+': (x, y) => x + y, '-': (x, y) => x - y, '×': (x, y) => x * y };
const total = s => s.op === 'join' ? +s.parts.map(p => p[0]).join('') : s.parts.map(p => +p[0]).reduce(calc[s.op]);
const value = e => Function('return ' + e.replace(/×/g, '*').replace(/÷/g, '/'))();

// 使える数の全部で、手順の答えと途中の式が正しいこと
for (const x of TRICKS) {
  assert(x.fits(...x.ex), x.id);
  assert(POOL[x.id].length >= 40, x.id + ' の問題が少ない');
  for (let a = 11; a < 100; a++) for (let b = 11; b < 100; b++) if (a % 10 && b % 10 && x.fits(a, b)) {
    const s = x.steps(a, b);
    assert.strictEqual(total(s), a * b, `${x.id} ${a}x${b}`);
    for (const [, e, v] of s.lines) if (/^[\d×÷+()-]+$/.test(e)) assert.strictEqual(value(e), +v, `${x.id} ${a}x${b} ${e}`);
  }
}
// 例題の値
const answers = { teens: 238, tens: 2021, units: 2516, near: 9408, eleven: 473, diff: 2496, five: 630, round: 1833, same: 1978, cross: 943 };
for (const x of TRICKS) assert.strictEqual(x.ex[0] * x.ex[1], answers[x.id]);

// たすき掛けの問題には、ほかの技が使えない
for (const [a, b] of POOL.cross) assert(!TRICKS.some(x => x.id !== 'cross' && x.fits(a, b)));
assert.deepStrictEqual(usable(93, 97).map(x => x.id), ['tens', 'near', 'same']);
// 広く使える技の問題には、もっと速い技が使えない
for (const x of TRICKS.filter(x => x.broad)) for (const [a, b] of POOL[x.id]) assert(usable(a, b).every(y => y.broad), `${x.id} ${a}x${b}`);

// 出題: 5問、重複なし、同じ技は2問まで
for (let i = 0; i < 3000; i++) for (const q of [mix([]), questions(Array(5).fill(TRICKS[i % TRICKS.length].id))]) {
  assert.strictEqual(q.length, 5);
  assert.strictEqual(new Set(q.map(x => Math.min(x.a, x.b) + 'x' + Math.max(x.a, x.b))).size, 5);
  for (const x of q) assert(byId(x.id).fits(x.a, x.b) && x.a % 10 && x.b % 10);
}
for (let i = 0; i < 3000; i++) { const c = {}; for (const x of mix([])) assert((c[x.id] = (c[x.id] || 0) + 1) <= 2); }

// 集計: 直近10問、時間は正解だけの中央値、苦手な技ほど重い
const e = (id, ok, ms, m = 'm') => [0, m, id, 11, 12, ok, ms];
const log = [e('teens', 0, 99), ...Array(9).fill(e('teens', 1, 2000)), e('teens', 0, 9000), e('cross', 1, 8000), e('tens', 1, 2000), e('near', 0, 5000), e('teens', 1, 1, 'l')];
assert.deepStrictEqual(stat(log, 'm', 'teens'), { n: 10, ok: 9, ms: 2000 });
assert.deepStrictEqual(stat(log, 'm', 'near'), { n: 1, ok: 0, ms: null });
const w = Object.fromEntries(weights(log).map((v, i) => [TRICKS[i].id, v]));
assert(w.near === 3 && w.cross === 2 && w.tens === 1 && w.units === 2 && w.teens > 1 && w.teens < 1.3, JSON.stringify(w));
let near = 0, tens = 0; for (let i = 0; i < 4000; i++) for (const q of mix(log)) { near += q.id === 'near'; tens += q.id === 'tens'; }
assert(near > tens * 1.5, `${near} ${tens}`);
console.log('OK', Object.entries(POOL).map(([k, v]) => k + ':' + v.length).join(' '));
