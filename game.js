// 1,000 monkeys: hold to own the stock, let go to sell. Then a thousand monkeys make your trades at random times.
import { makePrices, versusMonkeys, TICKS, HZ, START } from "./market.js";

const $ = (id) => document.getElementById(id);
const canvas = $("market"), ctx = canvas.getContext("2d"), msg = $("msg"), bestEl = $("best");
const INK = "#1a1917", SOFT = "#6e6a62", RULE = "#dcd7cc", RED = "#c5050c", PAPER = "#f4f1ea", DOT = "#a49f94";
const FONT = '"Schibsted Grotesk", system-ui, sans-serif';
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const money = (v) => "$" + Math.round(v).toLocaleString("en-US");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VIEW = 5 * HZ; // seconds of chart on screen

let W = 0, H = 0, u = 1, state = "idle", holding = false, visible = true;
let round, tick, acc, cash, from, trades, lo, hi, shake, pops, result, dots, endT;

let best = 0;
try { best = Number(localStorage.getItem("monkeys-best")) || 0; } catch (e) {}
bestEl.textContent = best;

// ---------- sound (off until asked) ----------
let audio = null, hum = null, soundOn = false;
$("sound").addEventListener("click", () => {
  soundOn = !soundOn;
  $("sound").textContent = soundOn ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", soundOn);
  if (soundOn) { audio ??= new AudioContext(); audio.resume(); blip(520); } else stopHum();
});
function blip(freq, len = 0.09, vol = 0.05) {
  if (!soundOn) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = "triangle"; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
function startHum() {
  if (!soundOn || hum) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = "sine"; g.gain.value = 0.025; o.connect(g).connect(audio.destination); o.start();
  hum = { o, g };
}
function stopHum() {
  if (!hum) return;
  hum.g.gain.setTargetAtTime(0, audio.currentTime, 0.02); hum.o.stop(audio.currentTime + 0.15); hum = null;
}

// ---------- round ----------
const price = () => round.prices[tick];
const worth = () => (from < 0 ? cash : (cash * price()) / round.prices[from]);

function reset() {
  round = makePrices(); tick = 0; acc = 0; cash = START; from = -1; trades = [];
  lo = 92; hi = 108; shake = 0; pops = []; result = null; dots = null; endT = 0;
}
function buy() { from = tick; blip(440); startHum(); }
function sell() {
  if (from < 0) return;
  stopHum();
  if (tick > from) {
    const gain = worth() - cash;
    cash += gain; trades.push([from, tick]);
    pops.push({ text: (gain >= 0 ? "+" : "−") + money(Math.abs(gain)), good: gain >= 0, tick, price: price(), age: 0 });
    blip(gain >= 0 ? 780 : 220, 0.14);
  }
  from = -1;
}
function press() {
  if (state === "over") {
    if (endT < 0.8) return; // still mashing from the round that just ended
    if (!calm && endT < 2.6) { endT = 2.6; return; } // skip to the result
    state = "idle";
  }
  if (state === "idle") { reset(); state = "play"; msg.textContent = "A shaky line can mean a crash"; }
  holding = true;
  if (from < 0) buy();
}
function lift() { if (holding && state === "play") sell(); holding = false; }

function step() {
  tick++;
  if (round.shocks.includes(tick)) { if (from >= 0 && !calm) shake = 1; blip(90, 0.4, 0.09); }
  if (tick === TICKS) finish();
}

function finish() {
  sell(); holding = false; state = "over"; endT = 0;
  result = versusMonkeys(round.prices, trades);
  result.same = new Set(result.monkeys.map((m) => m.toFixed(6))).size === 1; // never traded, or never let go
  msg.textContent = "";
  stack();
}
// Said only once the red ball has landed.
function announce() {
  result.said = true;
  if (!result.same && result.beat > best) {
    result.record = best > 0; // the first round is always a best
    best = result.beat; bestEl.textContent = best;
    try { localStorage.setItem("monkeys-best", best); } catch (e) {}
  }
  msg.textContent = result.same ? "No timing, nothing to test" : `Beat ${result.beat} of 1,000 · p = ${result.p.toFixed(3)}`;
  if (!result.same) blip(result.p <= 0.05 ? 880 : 330, 0.3);
}

// The monkeys pile up by how much they made. You are the red ball.
function stack() {
  const logs = result.monkeys.map(Math.log).sort((a, b) => a - b), you = Math.log(result.you);
  let a = Math.min(logs[5], you), b = Math.max(logs[994], you);
  const pad = Math.max(0.04, (b - a) * 0.08); a -= pad; b += pad;
  const n = Math.max(16, Math.floor((W * 0.9) / (13 * u))), binW = (W * 0.9) / n, x0 = W * 0.05, base = H - 34 * u;
  const bin = (l) => clamp(Math.floor(((l - a) / (b - a)) * n), 0, n - 1);
  const count = Array(n).fill(0); logs.forEach((l) => count[bin(l)]++);
  const room = H * 0.5, most = Math.max(...count);
  let across = 1, d = 0;
  for (let k = 1; k <= 8; k++) { const s = Math.min((binW - 1) / k, room / Math.ceil(most / k), 7 * u); if (s > d) { d = s; across = k; } }
  const level = Array(n).fill(0), at = (i, k, size) => ({ x: x0 + i * binW + (binW - across * d) / 2 + ((k % across) + 0.5) * d, y: base - (Math.floor(k / across) + 0.5) * size });
  dots = { r: d * 0.43, base, balls: result.monkeys.map((m) => { const i = bin(Math.log(m)); return { ...at(i, level[i]++, d), delay: Math.random() * 1.1 }; }) };
  const i = bin(you), top = base - Math.ceil(count[i] / across) * d;
  dots.you = { x: x0 + (i + 0.5) * binW, y: top - 6.5 * u };
  dots.mid = { x: x0 + ((logs[500] - a) / (b - a)) * W * 0.9, v: Math.exp(logs[500]) };
}

function verdict() {
  if (result.same) return trades.length ? ["You never let go", "So did the monkeys. That’s a tie."] : ["You never bought", "Neither did the monkeys."];
  const { beat, p } = result;
  const line = p <= 0.01 ? "Hard to call that luck. The monkeys want to hire you." : p <= 0.05 ? "Probably not luck." : beat >= 800 ? "Good, but it could still be luck."
    : beat >= 500 ? "A little better than a monkey." : beat >= 200 ? "The monkeys are not impressed." : "The monkeys would like a word.";
  return [`You beat ${beat} of 1,000 monkeys`, line];
}

// ---------- drawing ----------
function text(s, x, y, size, color = INK, align = "left", weight = 400) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.font = `${weight} ${size}px ${FONT}`; ctx.fillText(s, x, y);
}
const small = () => Math.max(12, 12 * u);

function drawMarket(dt) {
  const now = tick + (state === "play" ? acc * HZ : 0), first = Math.max(0, tick - VIEW), pr = round.prices;
  let a = Infinity, b = -Infinity;
  for (let i = first; i <= tick; i++) { if (pr[i] < a) a = pr[i]; if (pr[i] > b) b = pr[i]; }
  const mid = (a + b) / 2, half = Math.max((b - a) / 2, mid * 0.06) * 1.12, k = 1 - Math.exp(-dt * 7);
  lo += (mid - half - lo) * k; hi += (mid + half - hi) * k;
  const top = 62 * u, bottom = H - 22 * u, headX = W * 0.8;
  const X = (i) => headX - ((now - i) / VIEW) * headX, Y = (p) => bottom - ((p - lo) / (hi - lo)) * (bottom - top);
  const path = (s, e) => { ctx.beginPath(); for (let i = Math.max(first, s); i <= e; i++) ctx.lineTo(X(i), Y(pr[i])); };

  ctx.save();
  if (shake > 0) { ctx.translate((Math.random() - 0.5) * 10 * u * shake, (Math.random() - 0.5) * 10 * u * shake); shake = Math.max(0, shake - dt * 2); }
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5; path(first, tick); ctx.stroke();
  ctx.strokeStyle = RED; ctx.lineWidth = 3 * Math.max(1, u * 0.9);
  for (const [s, e] of trades) if (e > first) { path(s, e); ctx.stroke(); }
  const hx = X(tick), hy = Y(price());
  if (from >= 0) {
    const ey = Y(pr[from]), sx = Math.max(X(from), 0);
    path(from, tick); ctx.lineTo(hx, ey); ctx.lineTo(sx, ey); ctx.closePath(); ctx.fillStyle = "rgba(197,5,12,.09)"; ctx.fill();
    path(from, tick); ctx.stroke();
    ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, ey); ctx.lineTo(W, ey); ctx.stroke(); ctx.setLineDash([]);
    const g = worth() - cash;
    text((g >= 0 ? "+" : "−") + money(Math.abs(g)), hx + 13 * u, hy + 5 * u, Math.max(13, 15 * u), g >= 0 ? RED : SOFT, "left", 500);
    ctx.globalAlpha = 0.18; ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(hx, hy, (9 + (calm ? 0 : Math.sin(tick / 5) * 2)) * u, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = from >= 0 ? RED : INK; ctx.beginPath(); ctx.arc(hx, hy, 4.5 * u, 0, 7); ctx.fill();
  for (const p of pops) {
    p.age += dt;
    ctx.globalAlpha = clamp(1.4 - p.age, 0, 1);
    text(p.text, X(p.tick), Y(p.price) - (14 + p.age * 26) * u, Math.max(14, 17 * u), p.good ? RED : SOFT, "center", 500);
  }
  ctx.globalAlpha = 1; pops = pops.filter((p) => p.age < 1.4);
  ctx.restore();

  if (state === "play") {
    text(money(worth()), 18 * u, 36 * u, 27 * u, INK, "left", 500);
    text(from >= 0 ? "Holding" : "In cash", 18 * u, 36 * u + small() * 1.5, small(), from >= 0 ? RED : SOFT);
    text(Math.ceil((TICKS - tick) / HZ) + "s", W - 18 * u, 32 * u, small(), SOFT, "right");
    ctx.fillStyle = RULE; ctx.fillRect(0, H - 3, W, 3); ctx.fillStyle = INK; ctx.fillRect(0, H - 3, (W * tick) / TICKS, 3);
  }
}

function drawMonkeys() {
  const t = calm ? 9 : endT, fall = (y, at) => { const q = clamp((t - at) / 0.55, 0, 1); return y - (1 - q * q) * (y + 20); };
  const [title, line] = verdict(), said = clamp((t - (result.same ? 0 : 2)) * 4, 0, 1);
  if (!result.same) {
    ctx.fillStyle = DOT;
    for (const b of dots.balls) if (t > b.delay) { ctx.beginPath(); ctx.arc(b.x, fall(b.y, b.delay), dots.r, 0, 7); ctx.fill(); }
    ctx.fillStyle = RULE; ctx.fillRect(W * 0.05, dots.base, W * 0.9, 1);
    if (t > 1.7) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(dots.you.x, fall(dots.you.y, 1.7), 5.5 * u, 0, 7); ctx.fill(); }
    ctx.globalAlpha = said;
    const y = dots.base + small() * 1.5, near = Math.abs(dots.you.x - dots.mid.x) < 150 * u, edge = 48 * u;
    text(`You ${money(result.you)}`, clamp(dots.you.x, edge, W - edge), y, small(), RED, "center", 500);
    if (!near) text(`Middle monkey ${money(dots.mid.v)}`, clamp(dots.mid.x, edge * 1.6, W - edge * 1.6), y, small(), SOFT, "center");
    ctx.globalAlpha = 1;
    if (t < 1.7) text("1,000 monkeys make your trades at random times", W / 2, dots.base + small() * 1.6, small(), SOFT, "center");
  }
  ctx.globalAlpha = said;
  const cy = result.same ? H / 2 - 16 * u : 34 * u;
  text(title, W / 2, cy, Math.min(22 * u, W / 17), INK, "center", 500);
  text(line + (result.record ? " New best." : ""), W / 2, cy + 22 * u, Math.max(12, 13.5 * u), SOFT, "center");
  if (t > 2.6 || result.same) text("Press to play again", W / 2, cy + 22 * u + small() * 1.7, small(), SOFT, "center");
  ctx.globalAlpha = 1;
}

function draw(dt) {
  ctx.clearRect(0, 0, W, H);
  if (state === "over") return drawMonkeys();
  drawMarket(dt);
  if (state === "idle") {
    ctx.fillStyle = "rgba(244,241,234,.82)"; ctx.fillRect(0, 0, W, H);
    text("Can you beat 1,000 monkeys?", W / 2, H / 2 - 6 * u, Math.min(23 * u, W / 15), INK, "center", 500);
    text("Hold to own the stock. Let go to sell.", W / 2, H / 2 + 20 * u, Math.max(13, 14 * u), SOFT, "center");
  }
}

let last = 0;
function loop(t) {
  if (!visible) { last = 0; return; }
  const dt = last ? Math.min((t - last) / 1000, 0.05) : 0; last = t;
  if (state === "over") { endT += dt; if (!result.said && (calm || result.same || endT > 2)) announce(); }
  else if (state === "play" || !calm) {
    acc += dt;
    while (acc >= 1 / HZ && state !== "over") {
      acc -= 1 / HZ;
      if (state === "idle" && tick >= TICKS - 1) reset(); // the title screen replays quiet markets
      state === "play" ? step() : tick++;
    }
    if (hum) hum.o.frequency.setTargetAtTime(330 * (price() / round.prices[from]) ** 2, audio.currentTime, 0.03);
  }
  draw(dt);
  requestAnimationFrame(loop);
}

function resize() {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
  W = r.width; H = r.height; u = Math.min(H / 280, W / 400);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (result && !result.same) stack();
}

canvas.addEventListener("pointerdown", (e) => { if (e.button) return; e.preventDefault(); canvas.style.outline = "none"; canvas.focus({ preventScroll: true }); press(); });
addEventListener("pointerup", lift);
addEventListener("pointercancel", lift);
const key = (e) => e.code === "Space" || e.code === "Enter";
canvas.addEventListener("keydown", (e) => { if (key(e)) { e.preventDefault(); if (!e.repeat) press(); } });
canvas.addEventListener("keyup", (e) => { if (key(e)) lift(); });
canvas.addEventListener("blur", () => { lift(); canvas.style.outline = ""; });
document.addEventListener("visibilitychange", () => { if (document.hidden) lift(); });
addEventListener("resize", resize);

reset(); if (calm) tick = VIEW;
document.fonts.ready.then(() => {
  resize();
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (!visible) lift(); else if (!was) requestAnimationFrame(loop); }).observe(canvas);
  requestAnimationFrame(loop);
});
