// 技、出題、手順、集計。画面には触らない
// steps(a,b) は {lines:[[説明, 式, 値, 色]], parts:[[文字, 色]], op}。op は parts のつなぎ方: 'join' は並べる、'+' と '-' は計算する
// 色 a は左(大きい位)、b は右(小さい位)、c は中央
const t = n => Math.floor(n / 10), u = n => n % 10, pad = n => String(n).padStart(2, '0');

const TRICKS = [
  { id: 'teens', name: '11から19同士', ex: [17, 14],
    when: '両方が11から19のとき',
    why: ['(10+a)×(10+b) = 10×(10+a+b) + a×b', '10+a+b は、片方にもう片方の一の位を足した数です。'],
    fits: (a, b) => a > 10 && b > 10 && a < 20 && b < 20,
    steps: (a, b) => ({ op: '+', parts: [[(a + u(b)) * 10, 'a'], [u(a) * u(b), 'b']], lines: [
      ['片方に、もう片方の一の位を足して10倍', `(${a}+${u(b)})×10`, (a + u(b)) * 10, 'a'],
      ['一の位同士を掛ける', `${u(a)}×${u(b)}`, u(a) * u(b), 'b']] }) },
  { id: 'tens', name: '十の位が同じで、一の位の和が10', ex: [43, 47],
    when: '十の位が同じで、一の位を足すと10になるとき',
    why: ['c+d = 10 のとき', '(10a+c)×(10a+d) = 100×a×(a+1) + c×d', '一の位の和が10なので、十の位が1つ繰り上がります。'],
    fits: (a, b) => t(a) === t(b) && u(a) + u(b) === 10,
    steps: (a, b) => ({ op: 'join', parts: [[t(a) * (t(a) + 1), 'a'], [pad(u(a) * u(b)), 'b']], lines: [
      ['十の位と、それに1を足した数を掛ける', `${t(a)}×${t(a) + 1}`, t(a) * (t(a) + 1), 'a'],
      ['一の位同士を掛けて、2桁で書く', `${u(a)}×${u(b)}`, pad(u(a) * u(b)), 'b']] }) },
  { id: 'units', name: '一の位が同じで、十の位の和が10', ex: [34, 74],
    when: '一の位が同じで、十の位を足すと10になるとき',
    why: ['a+b = 10 のとき', '(10a+c)×(10b+c) = 100×(a×b+c) + c×c', '十の位の和が10なので、10×c×(a+b) が 100×c になります。'],
    fits: (a, b) => u(a) === u(b) && t(a) + t(b) === 10,
    steps: (a, b) => ({ op: 'join', parts: [[t(a) * t(b) + u(a), 'a'], [pad(u(a) * u(a)), 'b']], lines: [
      ['十の位同士を掛けて、一の位を足す', `${t(a)}×${t(b)}+${u(a)}`, t(a) * t(b) + u(a), 'a'],
      ['一の位同士を掛けて、2桁で書く', `${u(a)}×${u(a)}`, pad(u(a) * u(a)), 'b']] }) },
  { id: 'near', name: '100に近い数', ex: [98, 96],
    when: '両方が91以上のとき',
    why: ['(100-a)×(100-b) = 100×(100-a-b) + a×b', '100-a-b は、片方から、もう片方の「100との差」を引いた数です。'],
    fits: (a, b) => a > 90 && b > 90,
    steps: (a, b) => ({ op: 'join', parts: [[a - (100 - b), 'a'], [pad((100 - a) * (100 - b)), 'b']], lines: [
      ['100との差を出す', `100-${a} と 100-${b}`, `${100 - a} と ${100 - b}`, ''],
      ['片方から、もう片方の差を引く', `${a}-${100 - b}`, a - (100 - b), 'a'],
      ['差同士を掛けて、2桁で書く', `${100 - a}×${100 - b}`, pad((100 - a) * (100 - b)), 'b']] }) },
  { id: 'eleven', name: '11を掛ける', ex: [43, 11],
    when: '片方が11のとき',
    why: ['(10a+b)×11 = 100×a + 10×(a+b) + b', '10倍と1倍をずらして足すと、真ん中に a+b が来ます。'],
    fits: (a, b) => a === 11 || b === 11,
    steps: (a, b) => { const n = b === 11 ? a : b, m = t(n) + u(n), l = [
      ['十の位と一の位を足して、間に入れる', `${t(n)}+${u(n)}`, m, 'c']];
      if (m > 9) l.push(['真ん中が10以上なので、1を左に足す', `${t(n)}+1`, t(n) + 1, 'a']);
      return { op: 'join', lines: l, parts: [[t(n) + t(m), 'a'], [m % 10, 'c'], [u(n), 'b']] }; } },
  { id: 'diff', name: '和と差', ex: [48, 52],
    when: '2つの数の真ん中が、10の倍数のとき',
    why: ['(m-d)×(m+d) = m×m - d×d', 'm が真ん中の数、d が真ん中からの差です。'],
    fits: (a, b) => a !== b && (a + b) % 20 === 0 && Math.abs(a - b) < 20,
    steps: (a, b) => { const m = (a + b) / 2, d = Math.abs(a - b) / 2; return { op: '-', parts: [[m * m, 'a'], [d * d, 'b']], lines: [
      ['真ん中の数と、そこからの差を出す', `${Math.min(a, b)}と${Math.max(a, b)}の真ん中`, `${m}、差${d}`, ''],
      ['真ん中の数を2回掛ける', `${m}×${m}`, m * m, 'a'],
      ['差を2回掛ける', `${d}×${d}`, d * d, 'b']] }; } },
  { id: 'cross', name: 'たすき掛け', ex: [23, 41],
    when: 'どんな数でも。ほかの技が使えないときに使う',
    why: ['(10a+b)×(10c+d) = 100×a×c + 10×(a×d+b×c) + b×d', '大きい位から足していくと、途中の数を覚えやすくなります。'],
    fits: () => true,
    steps: (a, b) => { const x = t(a) * t(b), y = t(a) * u(b) + u(a) * t(b), z = u(a) * u(b); return { op: '+', parts: [[x * 100, 'a'], [y * 10, 'c'], [z, 'b']], lines: [
      ['十の位同士を掛けて100倍', `${t(a)}×${t(b)}×100`, x * 100, 'a'],
      ['斜めに掛けて足し、10倍', `(${t(a)}×${u(b)}+${u(a)}×${t(b)})×10`, y * 10, 'c'],
      ['一の位同士を掛ける', `${u(a)}×${u(b)}`, z, 'b']] }; } }
];
const byId = id => TRICKS.find(x => x.id === id);

// その数に使える特別な技。1つもなければ、たすき掛け
const usable = (a, b) => { const s = TRICKS.filter(x => x.id !== 'cross' && x.fits(a, b)); return s.length ? s : [byId('cross')]; };

// 技ごとに出せる数の組。一の位が0の数は出さない
const POOL = Object.fromEntries(TRICKS.map(x => [x.id, []]));
for (let a = 11; a < 100; a++) for (let b = 11; b < 100; b++) if (u(a) && u(b)) for (const x of usable(a, b)) POOL[x.id].push([a, b]);

const pickOne = (list, rnd) => list[Math.floor(rnd() * list.length)];
const key = ([a, b]) => Math.min(a, b) + 'x' + Math.max(a, b);

// 5問分の技の並びから問題を作る。1回の中で同じ組は出さない
function questions(ids, rnd = Math.random) {
  const used = new Set();
  return ids.map(id => { let q; do q = pickOne(POOL[id], rnd); while (used.has(key(q))); used.add(key(q)); return { id, a: q[0], b: q[1] }; });
}

const median = v => { const s = [...v].sort((x, y) => x - y), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : null; };
// 直近10問の成績。log の1件は [日時, モード, 技, a, b, 正解, ミリ秒]
function stat(log, mode, id) {
  const r = log.filter(e => e[1] === mode && e[2] === id).slice(-10);
  return { n: r.length, ok: r.filter(e => e[5]).length, ms: median(r.filter(e => e[5]).map(e => e[6])) };
}

// 仕上げの出題の重み。1が基準で、間違いの割合で最大+2、ほかの技より遅い分で最大+1。まだ出ていない技は2
function weights(log) {
  const s = TRICKS.map(x => stat(log, 'm', x.id)), base = median(s.filter(x => x.ms !== null).map(x => x.ms));
  return s.map(x => !x.n ? 2 : 1 + 2 * (1 - x.ok / x.n) + (x.ms === null ? 0 : Math.min(1, Math.max(0, x.ms / base - 1))));
}
function mix(log, rnd = Math.random) {
  const w = weights(log), ids = [];
  while (ids.length < 5) {
    const c = TRICKS.map((x, i) => ids.filter(y => y === x.id).length < 2 ? w[i] : 0);
    let r = rnd() * c.reduce((p, q) => p + q), i = 0;
    while (i < c.length - 1 && r >= c[i]) r -= c[i++];
    ids.push(TRICKS[i].id);
  }
  return questions(ids, rnd);
}

if (typeof module !== 'undefined') module.exports = { TRICKS, POOL, byId, usable, questions, stat, weights, mix };
