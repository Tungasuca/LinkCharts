// LinkCharts server: static files + market-data API with pluggable providers.
// Binds to 127.0.0.1 only, because it stores your API keys in data/config.json.
// Usage: node server.mjs [port] [--open]   (--open launches the browser once it's running)
import http from "node:http";
import { exec } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PROVIDERS, MARKETS, INTERVALS, marketOf, yahoo, ProviderError } from "./providers.mjs";
import { runScreen, performance, SCREENER_MARKETS, SECTORS } from "./screener.mjs";
import { atrValues } from "./src/indicators.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.LINKCHARTS_PORT || process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 5174);
// The installed app keeps its data in the user's app-data folder (the install folder is replaced on updates).
const dataDir = process.env.LINKCHARTS_DATA || path.join(root, "data");
const openBrowser = process.argv.includes("--open");
function launchBrowser(url) {
  const cmd = process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => { /* no browser to launch; the URL is printed above */ });
}
const configPath = path.join(dataDir, "config.json");
// Everything the app remembers (watchlists, alerts, drawings, paper trades, layouts, theme…)
// is mirrored here so it survives cleared browser data or a different browser.
const userDataPath = path.join(dataDir, "userdata.json");
// LinkBot: capturas PNG que pide el chat. Van a data/capturas (ignorado por git),
// o a la carpeta que diga LINKCHARTS_CAPTURAS (p. ej. la del curso).
const captureDir = path.resolve(process.env.LINKCHARTS_CAPTURAS || path.join(dataDir, "capturas"));
const captureLog = path.join(captureDir, "index.jsonl");
const safeSlug = (v, max = 40) => String(v ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-{2,}/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, max);
function readUserData() {
  try { return JSON.parse(fs.readFileSync(userDataPath, "utf8")); } catch { return { savedAt: 0, items: {} }; }
}
function writeUserData(data) {
  fs.mkdirSync(path.dirname(userDataPath), { recursive: true });
  const tmp = userDataPath + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, userDataPath); // atomic: a crash mid-write never leaves a half-written file
}

// ---------------- risk configuration (API for external trading bots) ----------------
// Stored as a top-level `riskConfig` section in userdata.json. Additive: the app's own
// saved keys stay under `items` and are never touched by these helpers.
const RISK_DEFAULTS = {
  defaultRiskPercent: 1.0,
  commissionPercent: 0.1,
  slippagePercent: 0.05,
  accountBalance: { USD: 100000 },
};
const CURRENCY_RE = /^[A-Z]{3,5}$/;

/** Stored risk config merged with defaults, without mutating the file. */
function riskConfigOf(data) {
  const rc = data?.riskConfig && typeof data.riskConfig === "object" && !Array.isArray(data.riskConfig) ? data.riskConfig : null;
  if (!rc) return { ...RISK_DEFAULTS, accountBalance: { ...RISK_DEFAULTS.accountBalance } };
  const balances = rc.accountBalance && typeof rc.accountBalance === "object" && !Array.isArray(rc.accountBalance) ? rc.accountBalance : null;
  return {
    defaultRiskPercent: Number.isFinite(rc.defaultRiskPercent) ? rc.defaultRiskPercent : RISK_DEFAULTS.defaultRiskPercent,
    commissionPercent: Number.isFinite(rc.commissionPercent) ? rc.commissionPercent : RISK_DEFAULTS.commissionPercent,
    slippagePercent: Number.isFinite(rc.slippagePercent) ? rc.slippagePercent : RISK_DEFAULTS.slippagePercent,
    accountBalance: balances ? { ...balances } : { ...RISK_DEFAULTS.accountBalance },
  };
}

/** Validates a PUT /api/risk/config body and returns only the accepted fields. */
function validateRiskConfig(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ProviderError("Body must be a JSON object", 400);
  const allowed = new Set(["defaultRiskPercent", "commissionPercent", "slippagePercent", "accountBalance"]);
  for (const k of Object.keys(body)) if (!allowed.has(k)) throw new ProviderError(`Unknown field: ${k}`, 400);
  const patch = {};
  const pct = (key, { min = 0, max = 100, strictMin = false } = {}) => {
    if (!(key in body)) return;
    const v = body[key];
    if (typeof v !== "number" || !Number.isFinite(v)) throw new ProviderError(`${key} must be a number`, 400);
    if ((strictMin ? v <= min : v < min) || v > max) throw new ProviderError(`${key} must be ${strictMin ? ">" : ">="} ${min} and <= ${max}`, 400);
    patch[key] = v;
  };
  pct("defaultRiskPercent", { strictMin: true });
  pct("commissionPercent");
  pct("slippagePercent");
  if ("accountBalance" in body) {
    const ab = body.accountBalance;
    if (!ab || typeof ab !== "object" || Array.isArray(ab)) throw new ProviderError("accountBalance must be an object of { CURRENCY: amount }", 400);
    const out = {};
    for (const [ccy, amt] of Object.entries(ab)) {
      if (!CURRENCY_RE.test(ccy)) throw new ProviderError(`Invalid currency code: ${ccy}`, 400);
      if (typeof amt !== "number" || !Number.isFinite(amt) || amt < 0) throw new ProviderError(`accountBalance.${ccy} must be a non-negative number`, 400);
      out[ccy] = amt;
    }
    patch.accountBalance = out;
  }
  if (!Object.keys(patch).length) throw new ProviderError("No valid fields to update", 400);
  return patch;
}

/** Balance history, drawdown, win rate and P&L for one currency (Phase 4 fills tradeHistory). */
function accountMetrics(currencyParam) {
  const data = readUserData();
  const cfg = riskConfigOf(data);
  const eng = engineOf(data);
  const currencies = Object.keys(cfg.accountBalance);
  const currency = String(currencyParam || (cfg.accountBalance.USD != null ? "USD" : currencies[0]) || "USD").toUpperCase();
  if (!CURRENCY_RE.test(currency)) throw new ProviderError("Bad currency code", 400);
  // accountBalance is the live cash; the starting balance is snapshotted the first time it's used.
  const startingBalance = Number(eng.startBalance[currency] ?? cfg.accountBalance[currency] ?? 0);
  const history = tradeHistoryOf(data);
  const trades = history.filter((t) => (t.currency || currency) === currency && Number.isFinite(t.balanceAfter));
  const balanceHistory = [startingBalance, ...trades.map((t) => t.balanceAfter)];
  const currentBalance = balanceHistory[balanceHistory.length - 1];
  let peak = balanceHistory[0], maxDrawdownPercent = 0;
  for (const b of balanceHistory) {
    if (b > peak) peak = b;
    if (peak > 0) maxDrawdownPercent = Math.max(maxDrawdownPercent, ((peak - b) / peak) * 100);
  }
  const high = balanceHistory.reduce((m, b) => Math.max(m, b), balanceHistory[0]);
  const currentDrawdownPercent = high > 0 ? ((high - currentBalance) / high) * 100 : 0;
  const pnls = trades.map((t) => Number(t.pnlNeto) || 0);
  const wins = pnls.filter((p) => p > 0), losses = pnls.filter((p) => p < 0);
  const grossProfit = wins.reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0));
  return {
    currency,
    startingBalance,
    currentBalance,
    balanceHistory,
    totalPnl: currentBalance - startingBalance,
    maxDrawdownPercent,
    currentDrawdownPercent,
    winRate: pnls.length ? (wins.length / pnls.length) * 100 : 0,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? null : 0,
    trades: { total: pnls.length, wins: wins.length, losses: losses.length, breakeven: pnls.length - wins.length - losses.length },
  };
}

// ---------------- position sizing + ATR (API for external trading bots) ----------------

/** Best-effort currency for a symbol without a network call. */
function inferCurrency(symbol) {
  const s = String(symbol || "").toUpperCase();
  if (/\.(NS|BO)$/.test(s) || /^\^(NSE|BSE|CNX)/.test(s)) return "INR";
  return "USD";
}

/** Default account balance for a symbol's currency, falling back to USD / the first configured one. */
function defaultBalanceFor(symbol, cfg = riskConfigOf(readUserData())) {
  const ccy = inferCurrency(symbol);
  if (Number.isFinite(cfg.accountBalance[ccy])) return cfg.accountBalance[ccy];
  if (Number.isFinite(cfg.accountBalance.USD)) return cfg.accountBalance.USD;
  const first = Object.values(cfg.accountBalance).find((v) => Number.isFinite(v) && v > 0);
  return Number.isFinite(first) ? first : 0;
}

const round8 = (n) => Number(n.toFixed(8));

/**
 * POST /api/risk/calculate-position
 * riskAmount = balance * riskPercent/100 · priceDistance = |entry - stop| · size = riskAmount / priceDistance
 */
function calculatePosition(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ProviderError("Body must be a JSON object", 400);
  const allowed = new Set(["symbol", "entryPrice", "stopLossPrice", "riskPercent", "accountBalance"]);
  for (const k of Object.keys(body)) if (!allowed.has(k)) throw new ProviderError(`Unknown field: ${k}`, 400);

  const symbol = typeof body.symbol === "string" ? body.symbol.trim() : "";
  if (!SYMBOL_RE.test(symbol)) throw new ProviderError("symbol is required and must be a valid ticker", 400);

  const positive = (key) => {
    const v = body[key];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) throw new ProviderError(`${key} must be a positive number`, 400);
    return v;
  };
  const entryPrice = positive("entryPrice");
  const stopLossPrice = positive("stopLossPrice");
  if (entryPrice === stopLossPrice) throw new ProviderError("entryPrice and stopLossPrice must differ", 400);

  const cfg = riskConfigOf(readUserData());
  let riskPercent;
  if ("riskPercent" in body) {
    riskPercent = body.riskPercent;
    if (typeof riskPercent !== "number" || !Number.isFinite(riskPercent) || riskPercent <= 0 || riskPercent > 100) {
      throw new ProviderError("riskPercent must be a number between 0 and 100", 400);
    }
  } else riskPercent = cfg.defaultRiskPercent;

  let accountBalance;
  if ("accountBalance" in body) {
    accountBalance = body.accountBalance;
    if (typeof accountBalance !== "number" || !Number.isFinite(accountBalance) || accountBalance <= 0) {
      throw new ProviderError("accountBalance must be a positive number", 400);
    }
  } else accountBalance = defaultBalanceFor(symbol, cfg);
  if (!(accountBalance > 0)) throw new ProviderError("No accountBalance configured for this currency; pass accountBalance", 400);

  const riskAmount = accountBalance * (riskPercent / 100);
  const priceDistance = Math.abs(entryPrice - stopLossPrice);
  if (!(priceDistance > 0)) throw new ProviderError("priceDistance must be greater than 0", 400);
  const positionSize = riskAmount / priceDistance;

  return {
    symbol,
    positionSize: round8(positionSize),
    riskAmount: round8(riskAmount),
    priceDistance: round8(priceDistance),
    recommendedStopLoss: round8(stopLossPrice),
    riskPercent,
    accountBalance,
    currency: inferCurrency(symbol),
  };
}

/** GET /api/indicators/atr — latest Wilder ATR, reusing the frontend's maths. */
async function latestAtr(symbol, interval, period) {
  const data = await chart(symbol, interval);
  const candles = data.candles || [];
  if (candles.length < period + 1) throw new ProviderError(`Not enough candles to compute ATR(${period})`, 422);
  const values = atrValues(candles, period);
  let i = values.length - 1;
  while (i >= 0 && (values[i] == null || Number.isNaN(values[i]))) i--;
  if (i < 0) throw new ProviderError(`Not enough candles to compute ATR(${period})`, 422);
  const last = candles[candles.length - 1];
  return {
    symbol,
    interval,
    period,
    atr: round8(values[i]),
    lastClose: last.close,
    time: last.time,
    bars: candles.length,
    source: data.source?.id || null,
  };
}

// ---------------- server-side execution engine (API for external trading bots) ----------------
// Canonical state lives in a top-level `engine` section of userdata.json. Cash itself is
// `riskConfig.accountBalance` (debited/credited on every fill). A read-only mirror is written
// into the frontend's `bz:paper` live account so the UI shows the bot's positions and P&L net of
// fees without the UI ever trying to fill the engine's working orders locally.

const START_BALANCE = { INR: 1_000_000, USD: 100_000, EUR: 100_000, GBP: 100_000, JPY: 10_000_000 };
const startBalanceFor = (ccy) => START_BALANCE[ccy] ?? 100_000;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nowSec = () => Math.floor(Date.now() / 1000);

function emptyEngine() {
  return { startBalance: {}, realized: {}, positions: {}, orders: [], fills: [] };
}

/** Stored engine state, normalised so every field has the right shape. */
function engineOf(data) {
  const e = data?.engine && typeof data.engine === "object" && !Array.isArray(data.engine) ? data.engine : null;
  if (!e) return emptyEngine();
  return {
    startBalance: e.startBalance && typeof e.startBalance === "object" ? e.startBalance : {},
    realized: e.realized && typeof e.realized === "object" ? e.realized : {},
    positions: e.positions && typeof e.positions === "object" ? e.positions : {},
    orders: Array.isArray(e.orders) ? e.orders : [],
    fills: Array.isArray(e.fills) ? e.fills : [],
  };
}

/** Top-level trade history (kept at the root of userdata.json, as the API spec asks). */
function tradeHistoryOf(data) {
  if (!Array.isArray(data.tradeHistory)) data.tradeHistory = [];
  return data.tradeHistory;
}

function ensureCurrency(cfg, eng, ccy) {
  if (!Number.isFinite(cfg.accountBalance[ccy])) cfg.accountBalance[ccy] = startBalanceFor(ccy);
  if (!Number.isFinite(eng.startBalance[ccy])) eng.startBalance[ccy] = cfg.accountBalance[ccy];
  if (!Number.isFinite(eng.realized[ccy])) eng.realized[ccy] = 0;
}

function cancelExitsForSymbol(eng, symbol) {
  for (const o of eng.orders) if (o.symbol === symbol && o.status === "open" && (o.tag === "SL" || o.tag === "TP")) o.status = "cancelled";
}

/** Creates the OCO stop/limit exits for a filled entry, covering `qty`. */
function createOcoChildren(eng, order, qty) {
  const group = uid(), exitSide = order.side === "buy" ? "sell" : "buy", children = [];
  const push = (type, price, tag) => {
    const child = { id: uid(), symbol: order.symbol, side: exitSide, type, qty, price: round8(price), status: "open", created: nowSec(), oco: group, tag, parent: order.id, ccy: order.ccy };
    eng.orders.unshift(child);
    children.push(child);
  };
  if (order.sl != null) push("stop", order.sl, "SL");
  if (order.tp != null) push("limit", order.tp, "TP");
  order.oco = group;
  return children;
}

/**
 * Applies a fill: moves cash (notional + commission), updates the position with a fee-adjusted
 * break-even average (so P&L shown by the UI is already net of entry fees), records the fill and
 * cancels the sibling of a filled OCO leg.
 */
function applyFill(eng, cfg, order, fillPrice, commission, { slippagePct = 0, tradeHistory = [] } = {}) {
  const ccy = order.ccy;
  ensureCurrency(cfg, eng, ccy);
  const qty = Math.abs(order.qty);
  const dir = order.side === "buy" ? 1 : -1;
  const feePerUnit = commission / qty;
  const time = nowSec();

  cfg.accountBalance[ccy] = round8(cfg.accountBalance[ccy] - dir * fillPrice * qty - commission);

  const prev = eng.positions[order.symbol];
  const prevQty = prev ? prev.qty : 0;
  const prevAvgRaw = prev ? (Number.isFinite(prev.avgRaw) ? prev.avgRaw : prev.avg) : 0;
  let pos = prev ? { ...prev } : { qty: 0, avg: 0, avgRaw: 0, ccy };
  let realized = 0, closingQty = 0;

  if (prevQty === 0) {
    pos.avg = round8(fillPrice + dir * feePerUnit);
    pos.avgRaw = round8(fillPrice);
    pos.qty = dir * qty;
    pos.side = order.side;
    pos.opened = time;
  } else if (Math.sign(prevQty) === dir) {
    const absPrev = Math.abs(prevQty);
    pos.avg = round8((absPrev * pos.avg + qty * fillPrice + dir * commission) / (absPrev + qty));
    pos.avgRaw = round8((absPrev * prevAvgRaw + qty * fillPrice) / (absPrev + qty));
    pos.qty = prevQty + dir * qty;
  } else {
    closingQty = Math.min(Math.abs(prevQty), qty);
    realized = round8((fillPrice - pos.avg) * closingQty * Math.sign(prevQty) - commission * (closingQty / qty));
    const newQty = prevQty + dir * qty;
    if (newQty === 0) pos = null;
    else if (Math.sign(newQty) !== Math.sign(prevQty)) {
      pos.avg = round8(fillPrice + dir * feePerUnit);
      pos.avgRaw = round8(fillPrice);
      pos.qty = newQty;
      pos.side = order.side;
      pos.opened = time;
    } else pos.qty = newQty;
  }

  if (pos) {
    pos.ccy = ccy;
    if (order.sl != null) pos.sl = round8(order.sl);
    if (order.tp != null) pos.tp = round8(order.tp);
    eng.positions[order.symbol] = pos;
  } else delete eng.positions[order.symbol];

  const fill = {
    id: uid(), orderId: order.id, symbol: order.symbol, side: order.side, qty,
    price: round8(fillPrice), commission: round8(commission), slippagePct: round8(slippagePct),
    time, ccy, realized, balanceAfter: round8(cfg.accountBalance[ccy]),
  };
  eng.fills.unshift(fill);
  eng.realized[ccy] = round8((eng.realized[ccy] || 0) + realized);

  // A completed trade is any fill that closes (part of) a position — TP, SL or a manual exit.
  if (closingQty > 0) {
    tradeHistory.push({
      date: new Date(time * 1000).toISOString(),
      time,
      symbol: order.symbol,
      side: prev.side || (prevQty > 0 ? "buy" : "sell"),
      entryPrice: round8(prevAvgRaw),
      exitPrice: round8(fillPrice),
      quantity: round8(closingQty),
      pnlNeto: round8(realized),
      commission: round8(commission * (closingQty / qty)),
      balanceAfter: round8(cfg.accountBalance[ccy]),
      currency: ccy,
      reason: order.tag || "manual",
    });
  }

  order.status = "filled";
  order.fillPrice = round8(fillPrice);
  order.filled = time;
  order.commission = round8(commission);
  order.slippagePct = round8(slippagePct);
  order.ccy = ccy;

  if (order.oco) for (const o of eng.orders) if (o.oco === order.oco && o.id !== order.id && o.status === "open") o.status = "cancelled";
  return fill;
}

/** Mirrors the engine into the frontend's live paper account (settled orders only). */
function mirrorEngine(data) {
  const eng = data.engine;
  if (!eng) return;
  let paper = null;
  try { paper = JSON.parse(data.items?.["bz:paper"] || "null"); } catch { paper = null; }
  if (!paper || typeof paper !== "object") paper = {};
  const live = {
    cash: { ...(data.riskConfig?.accountBalance || {}) },
    positions: {},
    orders: (eng.orders || []).filter((o) => o.status !== "open").map((o) => ({ ...o })),
    fills: (eng.fills || []).map((f) => ({ ...f })),
    realized: { ...(eng.realized || {}) },
  };
  for (const [sym, p] of Object.entries(eng.positions || {})) live.positions[sym] = { qty: p.qty, avg: p.avg, ccy: p.ccy };
  if (!paper.replay || typeof paper.replay !== "object") paper.replay = { cash: {}, positions: {}, orders: [], fills: [], realized: {} };
  paper.live = live;
  data.items = data.items && typeof data.items === "object" ? data.items : {};
  data.items["bz:paper"] = JSON.stringify(paper);
  data.savedAt = Date.now();
}

/**
 * POST /api/trading/order — executes an order against the paper account.
 * Market orders take `riskConfig.slippagePercent` against the trade; both market and limit fill
 * immediately at `entryPrice` (± slippage for market) because there is no server order book yet.
 * Commission is `fillPrice * quantity * commissionPercent / 100`, charged on every fill.
 */
function placeOrder(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ProviderError("Body must be a JSON object", 400);
  const allowed = new Set(["symbol", "side", "type", "quantity", "entryPrice", "stopLossPrice", "takeProfitPrice"]);
  for (const k of Object.keys(body)) if (!allowed.has(k)) throw new ProviderError(`Unknown field: ${k}`, 400);

  const symbol = typeof body.symbol === "string" ? body.symbol.trim() : "";
  if (!SYMBOL_RE.test(symbol)) throw new ProviderError("symbol is required and must be a valid ticker", 400);
  if (body.side !== "buy" && body.side !== "sell") throw new ProviderError("side must be 'buy' or 'sell'", 400);
  if (body.type !== "market" && body.type !== "limit") throw new ProviderError("type must be 'market' or 'limit'", 400);
  const qty = body.quantity;
  if (typeof qty !== "number" || !Number.isFinite(qty) || qty <= 0) throw new ProviderError("quantity must be a positive number", 400);
  const entryPrice = body.entryPrice;
  if (typeof entryPrice !== "number" || !Number.isFinite(entryPrice) || entryPrice <= 0) throw new ProviderError("entryPrice must be a positive number", 400);

  const optionalPrice = (key) => {
    if (!(key in body) || body[key] == null) return null;
    const v = body[key];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) throw new ProviderError(`${key} must be a positive number`, 400);
    return v;
  };
  const stopLossPrice = optionalPrice("stopLossPrice");
  const takeProfitPrice = optionalPrice("takeProfitPrice");
  const side = body.side;
  if (stopLossPrice != null) {
    if (side === "buy" && stopLossPrice >= entryPrice) throw new ProviderError("For a buy, stopLossPrice must be below entryPrice", 400);
    if (side === "sell" && stopLossPrice <= entryPrice) throw new ProviderError("For a sell, stopLossPrice must be above entryPrice", 400);
  }
  if (takeProfitPrice != null) {
    if (side === "buy" && takeProfitPrice <= entryPrice) throw new ProviderError("For a buy, takeProfitPrice must be above entryPrice", 400);
    if (side === "sell" && takeProfitPrice >= entryPrice) throw new ProviderError("For a sell, takeProfitPrice must be below entryPrice", 400);
  }

  const data = readUserData();
  const cfg = riskConfigOf(data);
  const eng = engineOf(data);
  const ccy = inferCurrency(symbol);
  ensureCurrency(cfg, eng, ccy);

  const dir = side === "buy" ? 1 : -1;
  const slip = body.type === "market" ? entryPrice * (cfg.slippagePercent / 100) : 0;
  const fillPrice = body.type === "market" ? entryPrice + dir * slip : entryPrice;
  if (!(fillPrice > 0)) throw new ProviderError("Slippage produced an invalid fill price", 400);
  const commission = fillPrice * qty * (cfg.commissionPercent / 100);

  if (dir > 0) {
    const cost = fillPrice * qty + commission;
    if (cfg.accountBalance[ccy] < cost) throw new ProviderError(`Insufficient balance: need ${round8(cost)} ${ccy}, have ${round8(cfg.accountBalance[ccy])} ${ccy}`, 400);
  }

  const order = {
    id: uid(), symbol, side, type: body.type, qty,
    price: body.type === "limit" ? round8(entryPrice) : null,
    refPrice: round8(entryPrice), sl: stopLossPrice, tp: takeProfitPrice,
    status: "open", created: nowSec(), mode: "live", ccy, source: "api",
  };
  eng.orders.unshift(order);

  const fill = applyFill(eng, cfg, order, fillPrice, commission, { slippagePct: body.type === "market" ? cfg.slippagePercent : 0, tradeHistory: tradeHistoryOf(data) });

  const after = eng.positions[symbol];
  if (!after) cancelExitsForSymbol(eng, symbol); // position fully closed: drop its stale exits
  let children = [];
  if (after && Math.sign(after.qty) === dir && (stopLossPrice != null || takeProfitPrice != null)) {
    cancelExitsForSymbol(eng, symbol);
    children = createOcoChildren(eng, order, Math.abs(after.qty));
  }

  data.riskConfig = cfg;
  data.engine = eng;
  mirrorEngine(data);
  writeUserData(data);

  return {
    ok: true,
    order,
    oco: children,
    fill,
    account: { currency: ccy, balance: round8(cfg.accountBalance[ccy]), realized: round8(eng.realized[ccy]) },
  };
}

/** GET /api/trading/state — everything the bot/frontend needs to read the engine. */
function tradingState(data = readUserData()) {
  const cfg = riskConfigOf(data);
  const eng = engineOf(data);
  return {
    riskConfig: cfg,
    account: Object.fromEntries(Object.entries(cfg.accountBalance).map(([c, b]) => [c, { balance: round8(b), realized: round8(eng.realized[c] || 0), startBalance: round8(eng.startBalance[c] ?? b) }])),
    positions: eng.positions,
    orders: eng.orders,
    fills: eng.fills.slice(0, 200),
    tradeHistory: tradeHistoryOf(data),
  };
}

/**
 * POST /api/trading/tick — feeds a price update so working limit/stop orders (including OCO
 * exits) can fill. Stops behave like market orders once triggered (slippage applies); limits fill
 * at their price or better. Every closing fill is appended to `tradeHistory`.
 */
function processTick(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ProviderError("Body must be a JSON object", 400);
  const allowed = new Set(["symbol", "price", "high", "low", "time"]);
  for (const k of Object.keys(body)) if (!allowed.has(k)) throw new ProviderError(`Unknown field: ${k}`, 400);
  const symbol = typeof body.symbol === "string" ? body.symbol.trim() : "";
  if (!SYMBOL_RE.test(symbol)) throw new ProviderError("symbol is required and must be a valid ticker", 400);
  const price = body.price;
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) throw new ProviderError("price must be a positive number", 400);
  const high = body.high == null ? price : body.high;
  const low = body.low == null ? price : body.low;
  if (typeof high !== "number" || !Number.isFinite(high) || high <= 0) throw new ProviderError("high must be a positive number", 400);
  if (typeof low !== "number" || !Number.isFinite(low) || low <= 0) throw new ProviderError("low must be a positive number", 400);
  if (low > high) throw new ProviderError("low must be <= high", 400);

  const data = readUserData();
  const cfg = riskConfigOf(data);
  const eng = engineOf(data);
  const filled = [];

  for (const order of [...eng.orders]) {
    if (order.symbol !== symbol || order.status !== "open") continue;
    let trigger = null;
    if (order.type === "limit") {
      if (order.side === "buy" && low <= order.price) trigger = Math.min(order.price, price);
      else if (order.side === "sell" && high >= order.price) trigger = Math.max(order.price, price);
    } else if (order.type === "stop") {
      if (order.side === "buy" && high >= order.price) trigger = Math.max(order.price, price);
      else if (order.side === "sell" && low <= order.price) trigger = Math.min(order.price, price);
    }
    if (trigger == null) continue;

    const slipPct = order.type === "stop" ? cfg.slippagePercent : 0;
    const slip = trigger * (slipPct / 100);
    const fillPrice = order.side === "buy" ? trigger + slip : trigger - slip;
    if (!(fillPrice > 0)) continue;
    const qty = Math.abs(order.qty);
    const commission = fillPrice * qty * (cfg.commissionPercent / 100);
    const ccy = order.ccy || inferCurrency(symbol);
    order.ccy = ccy;
    ensureCurrency(cfg, eng, ccy);
    if (order.side === "buy" && cfg.accountBalance[ccy] < fillPrice * qty + commission) continue; // leave it working
    filled.push(applyFill(eng, cfg, order, fillPrice, commission, { slippagePct: slipPct, tradeHistory: tradeHistoryOf(data) }));
  }

  data.riskConfig = cfg;
  data.engine = eng;
  if (filled.length) { mirrorEngine(data); writeUserData(data); }
  return { ok: true, symbol, price, filled, state: tradingState(data) };
}

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const SYMBOL_RE = /^[\^A-Z0-9&.\-=]{1,30}$/i;

// ---------------- config (API keys + routing) ----------------

function loadConfig() {
  try { return JSON.parse(fs.readFileSync(configPath, "utf8")); } catch { return { providers: {}, routing: {} }; }
}
function saveConfig(cfg) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
}
let config = loadConfig();
config.providers ??= {};
config.routing ??= {};

const isConfigured = (id) => {
  const p = PROVIDERS[id];
  if (p.builtIn) return true;
  const c = config.providers[id];
  return p.fields.every((f) => f.optional || c?.[f.key]) && (!p.ready || p.ready(c));
};
const mask = (v) => (v ? `••••${String(v).slice(-4)}` : "");

/** Default source order per market when routing is "auto". */
// Free sources other than Yahoo/Binance (Upstox, Coinbase, Kraken, CoinGecko) are opt-in via
// the per-market table, so the automatic order only reaches for them as a fallback.
const AUTO_ORDER = {
  india: ["kite", "fyers", "eodhd", "twelvedata", "yahoo", "upstox"],
  us: ["alpaca", "polygon", "tiingo", "twelvedata", "fmp", "eodhd", "tradier", "marketstack", "alphavantage", "yahoo"],
  global: ["eodhd", "twelvedata", "fmp", "marketstack", "alphavantage", "yahoo"],
  crypto: ["binance", "coinbase", "alpaca", "tiingo", "twelvedata", "polygon", "kraken", "yahoo", "coingecko"],
  forex: ["twelvedata", "polygon", "tiingo", "fmp", "eodhd", "alphavantage", "yahoo"],
  futures: ["yahoo"],
};
// A key-less provider (like CoinGecko without its optional key) only joins "auto" when the user saved settings for it.
const keyOptional = (id) => PROVIDERS[id].fields?.length && PROVIDERS[id].fields.every((f) => f.optional);

function candidateSources(symbol, interval) {
  const market = marketOf(symbol);
  const chosen = config.routing[market];
  const explicit = chosen && chosen !== "auto";
  const order = explicit ? [chosen, "yahoo"] : AUTO_ORDER[market];
  return [...new Set(order)].filter((id) => {
    const p = PROVIDERS[id];
    if (!p || !isConfigured(id) || !p.markets.includes(market) || (p.supports && !p.supports(symbol, interval))) return false;
    return explicit || !keyOptional(id) || !!config.providers[id];
  });
}

// ---------------- caching ----------------

const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  if (cache.size > 800) cache.delete(cache.keys().next().value);
  return value;
}

// Yahoo's chartPreviousClose is the close before the *requested range*; derive the real previous session close.
const dayKey = (unix, off) => new Date((unix + off) * 1000).toISOString().slice(0, 10);
async function snapshot(symbol) {
  return cached(`snap:${symbol}`, 15_000, async () => {
    const daily = await yahoo.raw(symbol, "1d", "5d");
    const c = daily.candles, m = daily.meta;
    const lastIsToday = c.length && m.marketTime && dayKey(c[c.length - 1].time, m.gmtoffset) === dayKey(m.marketTime, m.gmtoffset);
    m.prevClose = (lastIsToday ? c[c.length - 2] : c[c.length - 1])?.close ?? m.prevClose;
    m.market = marketOf(symbol);
    const now = Date.now() / 1000;
    m.marketOpen = m.market === "crypto" ? true : !!(m.session && now >= m.session.start && now < m.session.end);
    m.spark = c.slice(-5).map((x) => x.close);
    return m;
  });
}

// ---------------- API ----------------

async function chart(symbol, interval) {
  const sources = candidateSources(symbol, interval);
  const errors = [];
  let candles = null, used = null;
  for (const id of sources) {
    try {
      const ttl = interval.endsWith("m") ? 8_000 : 60_000;
      candles = await cached(`c:${id}:${symbol}:${interval}`, ttl, () => PROVIDERS[id].candles(symbol, interval, config.providers[id] || {}));
      if (!candles.length) throw new ProviderError("returned no candles", 404);
      used = PROVIDERS[id];
      break;
    } catch (err) {
      errors.push(`${PROVIDERS[id].name}: ${err.message}`);
    }
  }
  if (!used) throw new ProviderError(errors.join(" · ") || "No data source supports this symbol", 404);
  let meta;
  try { meta = await snapshot(symbol); } catch {
    const last = candles[candles.length - 1];
    meta = { symbol, name: symbol, exchange: "", currency: "", gmtoffset: 0, price: last.close, prevClose: candles[candles.length - 2]?.close, market: marketOf(symbol), marketOpen: false };
  }
  return {
    meta, candles,
    source: { id: used.id, name: used.name, live: !!used.live, stream: used.stream?.(symbol, interval) || null },
    fallback: errors.length ? errors : null,
  };
}

function providersView() {
  return {
    markets: MARKETS,
    routing: Object.fromEntries(Object.keys(MARKETS).map((m) => [m, config.routing[m] || "auto"])),
    providers: Object.values(PROVIDERS).map((p) => ({
      id: p.id, name: p.name, builtIn: !!p.builtIn, markets: p.markets, note: p.note, live: !!p.live,
      configured: isConfigured(p.id),
      // Brokers you log in to (Zerodha): keys saved but today's login still needed.
      ...(p.login ? {
        login: {
          label: p.login.label, needed: !isConfigured(p.id), user: config.providers[p.id]?.user || "",
          keysSaved: p.fields.every((f) => f.optional || config.providers[p.id]?.[f.key]),
          redirect: `http://127.0.0.1:${port}/api/${p.id}/callback`,
        },
      } : {}),
      fields: (p.fields || []).map((f) => ({ ...f, value: f.secret ? mask(config.providers[p.id]?.[f.key]) : config.providers[p.id]?.[f.key] || "" })),
    })),
  };
}

async function readBody(req, maxChars = 20_000) {
  let s = "";
  for await (const chunk of req) { s += chunk; if (s.length > maxChars) throw new ProviderError("Body too large", 413); }
  return s ? JSON.parse(s) : {};
}

async function handleApi(req, url) {
  const p = url.pathname;
  if (p === "/api/chart") {
    const symbol = url.searchParams.get("symbol") || "";
    const interval = url.searchParams.get("interval") || "1d";
    if (!SYMBOL_RE.test(symbol) || !INTERVALS.includes(interval)) throw new ProviderError("Bad symbol or interval", 400);
    return chart(symbol, interval);
  }
  if (p === "/api/quotes") {
    const symbols = (url.searchParams.get("symbols") || "").split(",").filter((s) => SYMBOL_RE.test(s)).slice(0, 80);
    const results = await Promise.allSettled(symbols.map((s) => snapshot(s)));
    return results.map((r, i) => (r.status === "fulfilled" ? r.value : { symbol: symbols[i], error: true }));
  }
  if (p === "/api/search") {
    const q = (url.searchParams.get("q") || "").slice(0, 60);
    if (!q.trim()) return [];
    const json = await cached(`s:${q}`, 300_000, async () => {
      const res = await fetch(`https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=20&newsCount=0&listsCount=0`, { headers: { "User-Agent": "Mozilla/5.0" } });
      return res.json();
    });
    return (json.quotes || [])
      .filter((x) => x.symbol && ["EQUITY", "ETF", "INDEX", "CRYPTOCURRENCY", "CURRENCY", "FUTURE", "MUTUALFUND"].includes(x.quoteType))
      .map((x) => ({ symbol: x.symbol, name: x.longname || x.shortname || x.symbol, exchange: x.exchDisp, type: x.typeDisp || x.quoteType, market: marketOf(x.symbol) }));
  }
  if (p === "/api/screener/meta") return { markets: Object.fromEntries(Object.entries(SCREENER_MARKETS).map(([k, m]) => [k, { label: m.label, exchanges: m.exchanges, universes: m.universes || null, currency: m.currency, source: m.source || "Yahoo screener" }])), sectors: SECTORS };
  if (p === "/api/screener" && req.method === "POST") return runScreen(await readBody(req));
  if (p === "/api/perf") {
    const symbols = (url.searchParams.get("symbols") || "").split(",").filter((s) => SYMBOL_RE.test(s));
    return performance(symbols);
  }
  if (p === "/api/userdata" && req.method === "GET") return readUserData();
  if (p === "/api/userdata" && req.method === "POST") {
    const body = await readBody(req, 20_000_000);
    if (!body || typeof body.items !== "object" || !Number.isFinite(body.savedAt)) throw new ProviderError("Bad user data", 400);
    const items = Object.fromEntries(Object.entries(body.items).filter(([k, v]) => k.startsWith("bz:") && typeof v === "string"));
    // Preserve top-level sections written by the API (riskConfig, tradeHistory, …) so a normal
    // frontend save never wipes them.
    writeUserData({ ...readUserData(), savedAt: body.savedAt, items });
    return { ok: true, keys: Object.keys(items).length, path: "data/userdata.json" };
  }
  if (p === "/api/risk/config" && req.method === "GET") return riskConfigOf(readUserData());
  if (p === "/api/risk/config" && req.method === "PUT") {
    const patch = validateRiskConfig(await readBody(req));
    const data = readUserData();
    data.riskConfig = { ...riskConfigOf(data), ...patch };
    writeUserData(data);
    return data.riskConfig;
  }
  if (p === "/api/account/metrics" && req.method === "GET") return accountMetrics(url.searchParams.get("currency"));
  if (p === "/api/risk/calculate-position" && req.method === "POST") return calculatePosition(await readBody(req));
  if (p === "/api/trading/order" && req.method === "POST") return placeOrder(await readBody(req));
  if (p === "/api/trading/tick" && req.method === "POST") return processTick(await readBody(req));
  if (p === "/api/trading/state" && req.method === "GET") return tradingState();
  if (p === "/api/indicators/atr" && req.method === "GET") {
    const symbol = url.searchParams.get("symbol") || "";
    const interval = url.searchParams.get("interval") || "1d";
    const period = Number(url.searchParams.get("period") || 14);
    if (!SYMBOL_RE.test(symbol) || !INTERVALS.includes(interval)) throw new ProviderError("Bad symbol or interval", 400);
    if (!Number.isInteger(period) || period < 1 || period > 500) throw new ProviderError("period must be an integer between 1 and 500", 400);
    return latestAtr(symbol, interval, period);
  }
  if (p === "/api/providers" && req.method === "GET") return providersView();
  if (p === "/api/routing" && req.method === "POST") {
    const body = await readBody(req);
    for (const [m, id] of Object.entries(body)) {
      if (MARKETS[m] && (id === "auto" || PROVIDERS[id])) config.routing[m] = id;
    }
    saveConfig(config);
    cache.clear();
    return providersView();
  }
  // ---------------- LinkBot: capturas PNG (para el curso) ----------------
  if (p === "/api/bot/capturas" && req.method === "GET") {
    const lines = fs.existsSync(captureLog) ? fs.readFileSync(captureLog, "utf8").trim().split("\n").filter(Boolean) : [];
    const recent = lines.slice(-40).reverse().map((line) => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
    return { dir: captureDir, count: lines.length, recent };
  }
  if (p === "/api/bot/captura" && req.method === "GET") {
    const rel = String(url.searchParams.get("file") || "").split("/").map((x) => safeSlug(x, 80)).filter(Boolean).join("/");
    if (!rel.endsWith(".png")) throw new ProviderError("Bad file name", 400);
    const full = path.join(captureDir, rel);
    if (!full.startsWith(captureDir + path.sep) || !fs.existsSync(full)) throw new ProviderError("Not found", 404);
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "no-store" }).end(fs.readFileSync(full));
    return { streamed: true };
  }
  if (p === "/api/bot/captura" && req.method === "POST") {
    const body = await readBody(req, 32_000_000);
    const m = /^data:image\/png;base64,([A-Za-z0-9+/=\s]+)$/.exec(String(body.dataUrl || ""));
    if (!m) throw new ProviderError("Send a PNG data URL", 400);
    const png = Buffer.from(m[1].replace(/\s+/g, ""), "base64");
    if (png.length > 24_000_000) throw new ProviderError("Image too large", 413);
    if (png.length < 60 || png[0] !== 0x89 || png.subarray(1, 4).toString() !== "PNG") throw new ProviderError("That is not a PNG", 400);
    const folder = safeSlug(body.folder, 30);
    const dir = folder ? path.join(captureDir, folder) : captureDir;
    if (!dir.startsWith(captureDir)) throw new ProviderError("Bad folder", 400);
    fs.mkdirSync(dir, { recursive: true });
    const now = new Date();
    // Nombre con hora local: coincide con la fecha que se imprime en la cabecera de la imagen.
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}${p2(now.getMonth() + 1)}${p2(now.getDate())}-${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}`;
    const base = [stamp, safeSlug(body.symbol, 24), safeSlug(body.interval, 8), safeSlug(body.title, 48)].filter(Boolean).join("_");
    let file = `${base}.png`, n = 2;
    while (fs.existsSync(path.join(dir, file))) file = `${base}-${n++}.png`;
    fs.writeFileSync(path.join(dir, file), png);
    const rel = folder ? `${folder}/${file}` : file;
    const price = Number(body.price);
    const record = { at: now.toISOString(), file: rel, symbol: body.symbol || "", interval: body.interval || "", title: body.title || "", price: Number.isFinite(price) ? price : null, bytes: png.length };
    fs.appendFileSync(captureLog, JSON.stringify(record) + "\n");
    return { ok: true, file: rel, path: path.join(dir, file), dir: captureDir, bytes: png.length };
  }

  // Broker login (Zerodha): the page opens the broker's login page; the broker sends the browser back here.
  const lm = /^\/api\/providers\/([a-z]+)\/login$/.exec(p);
  if (lm && PROVIDERS[lm[1]]?.login) {
    const prov = PROVIDERS[lm[1]], c = config.providers[prov.id];
    if (!prov.fields.every((f) => f.optional || c?.[f.key])) throw new ProviderError("Save the API key and secret first", 400);
    return { url: prov.login.url(c) };
  }
  const pm = /^\/api\/providers\/([a-z]+)(\/test)?$/.exec(p);
  if (pm && PROVIDERS[pm[1]] && !PROVIDERS[pm[1]].builtIn) {
    const prov = PROVIDERS[pm[1]];
    if (pm[2] && req.method === "POST") {
      if (!isConfigured(prov.id)) throw new ProviderError("Save the key first", 400);
      const started = Date.now();
      const candles = await prov.candles(prov.testSymbol, "1d", config.providers[prov.id]);
      return { ok: true, symbol: prov.testSymbol, candles: candles.length, ms: Date.now() - started };
    }
    if (req.method === "POST") {
      const body = await readBody(req);
      const next = { ...(config.providers[prov.id] || {}) };
      for (const f of prov.fields) {
        const v = typeof body[f.key] === "string" ? body[f.key].trim() : "";
        if (v && !v.startsWith("••••")) next[f.key] = v; // masked value = unchanged
      }
      // New keys mean a new login.
      if (prov.login && (next.apiKey !== config.providers[prov.id]?.apiKey || next.apiSecret !== config.providers[prov.id]?.apiSecret)) {
        delete next.accessToken; delete next.tokenAt; delete next.user;
      }
      config.providers[prov.id] = next;
      saveConfig(config);
      cache.clear();
      return providersView();
    }
    if (req.method === "DELETE") {
      delete config.providers[prov.id];
      for (const [m, id] of Object.entries(config.routing)) if (id === prov.id) config.routing[m] = "auto";
      saveConfig(config);
      cache.clear();
      return providersView();
    }
  }
  throw new ProviderError("Not found", 404);
}

/** Where the broker sends you after logging in: saves today's token and says so in the browser tab. */
async function brokerCallback(prov, url, res) {
  const page = (title, msg) => res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(`<!doctype html><meta charset="utf-8"><title>LinkCharts</title>
<body style="font:16px system-ui;background:#0f1115;color:#e6e8eb;display:grid;place-items:center;height:90vh;margin:0"><div style="text-align:center">
<h2>${title}</h2><p style="color:#8a919c">${msg}</p></div></body>`);
  const esc = (s) => String(s).replace(/[<>&"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const token = url.searchParams.get("request_token");
  if (url.searchParams.get("status") !== "success" || !token) return page("Login cancelled", "Go back to LinkCharts and click Log in again.");
  try {
    const c = config.providers[prov.id] || {};
    config.providers[prov.id] = { ...c, ...(await prov.session(c, token)) };
    saveConfig(config);
    cache.clear();
    page(`✓ Connected to ${esc(prov.name.split(" ")[0])}`, `${config.providers[prov.id].user ? `Logged in as ${esc(config.providers[prov.id].user)}. ` : ""}You can close this tab and go back to LinkCharts.`);
  } catch (e) {
    page("Couldn't log in", `${esc(e.message)}<br>Check the API secret in LinkCharts (⚙), then log in again.`);
  }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const cb = /^\/api\/([a-z]+)\/callback$/.exec(url.pathname);
  if (cb && PROVIDERS[cb[1]]?.login) return brokerCallback(PROVIDERS[cb[1]], url, res);
  if (url.pathname.startsWith("/api/")) {
    try {
      const data = await handleApi(req, url);
      if (res.headersSent) return; // p. ej. la imagen de /api/bot/captura ya se envió
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }).end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(err.status && err.status >= 400 && err.status < 600 ? err.status : 502, { "Content-Type": "application/json" })
        .end(JSON.stringify({ error: err.message }));
    }
    return;
  }
  if (url.pathname.startsWith("/data/")) { res.writeHead(404).end("not found"); return; } // never serve stored keys
  const file = path.join(root, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end("not found");
    return;
  }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(res);
}).on("error", (e) => {
  if (e.code !== "EADDRINUSE") throw e;
  // Probably LinkCharts is already running (e.g. started twice): just open it.
  console.log(`Port ${port} is already in use. If LinkCharts is already running, open http://localhost:${port}`);
  if (openBrowser) launchBrowser(`http://localhost:${port}`);
}).listen(port, "127.0.0.1", () => {
  console.log(`LinkCharts running at http://localhost:${port}`);
  console.log("Keep this window open while you use LinkCharts. Close it (or press Ctrl+C) to stop.");
  if (openBrowser) launchBrowser(`http://localhost:${port}`);
});
