// The market and the statistics behind the game. No DOM in here, so test.mjs can check it.
export const HZ = 60, SECONDS = 25, TICKS = HZ * SECONDS, START = 1000;

/** One round of prices. Trends you can read, and nerves (a jittery line) that sometimes end in a crash. */
export function makePrices(rand = Math.random) {
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const prices = [100], shocks = [];
  let x = 0, drift = 0, trendLeft = 0, dir = rand() < 0.5 ? 1 : -1;
  const scares = [5 + rand() * 6, 14 + rand() * 7].map((s) => ({ at: Math.round(s * HZ), real: rand() < 0.6 }));
  for (let i = 1; i <= TICKS; i++) {
    if (--trendLeft <= 0) {
      dir = rand() < 0.8 ? -dir : dir;
      if (Math.abs(x) > 0.45) dir = -Math.sign(x); // don't wander off for good
      drift = dir * (0.05 + rand() * 0.09);
      trendLeft = HZ * (0.9 + rand() * 1.7);
    }
    let mu = drift, vol = 0.02;
    for (const s of scares) {
      const t = (i - s.at) / HZ;
      if (t >= 0 && t < 0.9) { vol = 0.075; mu = 0; }
      if (s.real && t >= 0.9 && t < 1.35) { mu = -0.5; vol = 0.04; if (t < 0.9 + 1 / HZ) shocks.push(i); }
    }
    x += mu / HZ + (vol / Math.sqrt(HZ)) * gauss();
    prices.push(100 * Math.exp(x));
  }
  return { prices, shocks };
}

/** Money at the end if you own the stock over each [from, to) and sit in cash the rest of the time. */
export const finalMoney = (prices, trades) => trades.reduce((m, [a, b]) => (m * prices[b]) / prices[a], START);

/** A monkey makes your trades (as many, each held as long) in a random order at random times. */
export function monkeyTrades(trades, ticks, rand = Math.random) {
  const lengths = trades.map(([a, b]) => b - a);
  for (let i = lengths.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [lengths[i], lengths[j]] = [lengths[j], lengths[i]]; }
  const free = ticks - lengths.reduce((s, l) => s + l, 0);
  const starts = lengths.map(() => Math.floor(rand() * (free + 1))).sort((a, b) => a - b);
  let held = 0;
  return lengths.map((l, i) => { const from = starts[i] + held; held += l; return [from, from + l]; });
}

/** A permutation test: how much of your result was timing? */
export function versusMonkeys(prices, trades, n = 1000, rand = Math.random) {
  const you = finalMoney(prices, trades), ticks = prices.length - 1;
  const monkeys = Array.from({ length: n }, () => finalMoney(prices, monkeyTrades(trades, ticks, rand)));
  const beat = monkeys.filter((m) => m < you - 1e-9).length;
  return { you, monkeys, beat, p: (1 + monkeys.filter((m) => m >= you - 1e-9).length) / (n + 1) };
}
