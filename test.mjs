// node test.mjs
import assert from "node:assert/strict";
import { makePrices, monkeyTrades, finalMoney, versusMonkeys, TICKS, HZ } from "./market.js";

let seed = 7;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

assert.equal(finalMoney([100, 110, 55], [[0, 1]]).toFixed(2), "1100.00");
for (let i = 0; i < 500; i++) {
  const mine = [[10, 60], [100, 130], [700, 1200]], m = monkeyTrades(mine, TICKS, rand);
  assert.deepEqual(m.map(([a, b]) => b - a).sort((a, b) => a - b), [30, 50, 500]);
  m.forEach(([a, b], k) => assert.ok(a >= (k ? m[k - 1][1] : 0) && b <= TICKS));
}

// Players: one presses at random, one follows the last half second with a human reaction time.
const play = (want) => { const t = []; let from = -1; for (let i = 0; i <= TICKS; i++) { const w = i < TICKS && want(i); if (w && from < 0) from = i; if (!w && from >= 0) { t.push([from, i]); from = -1; } } return t; };
const run = (player, n = 300) => Array.from({ length: n }, () => { const { prices } = makePrices(rand); return versusMonkeys(prices, play(player(prices)), 200, rand); });
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const luck = run(() => { let on = false; return () => (rand() < 1 / 60 ? (on = !on) : on); });
const skill = run((p) => { const lag = Math.round(0.28 * HZ), look = 24; let on = false; return (i) => { const j = i - lag; if (j > look) { const r = p[j] / p[j - look] - 1; if (r > 0.012) on = true; if (r < -0.008) on = false; } return on; }; });
const share = luck.filter((r) => r.p <= 0.05).length / luck.length;
console.log(`random player: beats ${(mean(luck.map((r) => r.beat)) / 2).toFixed(0)}% of monkeys, "significant" ${(share * 100).toFixed(1)}% of the time, median $${med(luck.map((r) => r.you)).toFixed(0)}`);
console.log(`trend follower: beats ${(mean(skill.map((r) => r.beat)) / 2).toFixed(0)}% of monkeys, median $${med(skill.map((r) => r.you)).toFixed(0)}, best $${Math.max(...skill.map((r) => r.you)).toFixed(0)}`);
assert.ok(share < 0.1, "luck should rarely look like skill");
assert.ok(mean(skill.map((r) => r.beat)) > 160, "skill should pay");
console.log("ok");
