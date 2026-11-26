#!/usr/bin/env node
// Connectivity & contract checker for the LinkCharts bot API.
// Run it before building/starting the external bot to confirm every endpoint it needs works.
//
// Usage:
//   node tools/api-check.mjs [options]
//
// Options:
//   --base <url>         LinkCharts base URL (default http://127.0.0.1:5174, or $LINKCHARTS_URL)
//   --token <token>      Bearer token sent as Authorization (optional, or $LINKCHARTS_TOKEN)
//   --symbol <symbol>    Symbol for market-data checks (default BTC-USD)
//   --interval <int>     Interval for chart/ATR checks (default 1d)
//   --timeout <ms>       Per-request timeout (default 15000)
//   --trade              Also run a real buy→sell round-trip (mutates the paper account, incurs fees)
//   --trade-symbol <s>   Symbol for the trade round-trip (default DOGE-USD)
//   --qty <n>            Quantity for the trade round-trip (default 1)
//   --json               Print machine-readable JSON
//   -h, --help           Show this help
//
// Exit code: 0 if every check passes, 1 otherwise.

import { LinkChartsClient } from "./linkcharts-client.mjs";

function parseArgs(argv) {
  const opts = {
    base: process.env.LINKCHARTS_URL || "http://127.0.0.1:5174",
    token: process.env.LINKCHARTS_TOKEN || "",
    symbol: "BTC-USD",
    interval: "1d",
    timeout: 15000,
    trade: false,
    tradeSymbol: "DOGE-USD",
    qty: 1,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const eq = a.indexOf("=");
    const key = eq >= 0 ? a.slice(0, eq) : a;
    const inline = eq >= 0 ? a.slice(eq + 1) : undefined;
    const next = () => (inline !== undefined ? inline : argv[++i]);
    switch (key) {
      case "--base": opts.base = next(); break;
      case "--token": opts.token = next(); break;
      case "--symbol": opts.symbol = next(); break;
      case "--interval": opts.interval = next(); break;
      case "--timeout": opts.timeout = Number(next()); break;
      case "--trade": opts.trade = true; break;
      case "--trade-symbol": opts.tradeSymbol = next(); break;
      case "--qty": opts.qty = Number(next()); break;
      case "--json": opts.json = true; break;
      case "--help": case "-h": opts.help = true; break;
      default:
        console.error(`Unknown option: ${a}`);
        opts.help = true;
    }
  }
  return opts;
}

function printHelp() {
  console.log(`LinkCharts API connectivity checker

Usage:
  node tools/api-check.mjs [options]

Options:
  --base <url>         LinkCharts base URL (default http://127.0.0.1:5174, or $LINKCHARTS_URL)
  --token <token>      Bearer token sent as Authorization (optional, or $LINKCHARTS_TOKEN)
  --symbol <symbol>    Symbol used for market-data checks (default BTC-USD)
  --interval <int>     Interval for chart/ATR checks (default 1d)
  --timeout <ms>       Per-request timeout (default 15000)
  --trade              Also run a real buy->sell round-trip (mutates the paper account, incurs fees)
  --trade-symbol <s>   Symbol for the trade round-trip (default DOGE-USD)
  --qty <n>            Quantity for the trade round-trip (default 1)
  --json               Print machine-readable JSON
  -h, --help           Show this help

Checks market data, risk config/metrics/sizing, ATR, trading state and the 400-validation
of the mutating endpoints. Exit code 0 = all passed, 1 = some failed.`);
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) { printHelp(); process.exit(0); }

const client = new LinkChartsClient({ baseUrl: opts.base, token: opts.token, timeoutMs: opts.timeout });
const results = [];
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

function push(name, ok, ms, detail) {
  results.push({ name, ok, ms: Math.round(ms), detail: detail || "" });
}

function summarize(data) {
  if (Array.isArray(data)) return `${data.length} item(s)`;
  if (isObj(data)) return `${Object.keys(data).length} field(s)`;
  return typeof data;
}

async function check(name, fn, validate) {
  const t0 = performance.now();
  try {
    const data = await fn();
    const ms = performance.now() - t0;
    const problem = validate ? validate(data) : null;
    push(name, !problem, ms, problem || summarize(data));
  } catch (e) {
    push(name, false, performance.now() - t0, e.status ? `HTTP ${e.status}: ${e.message}` : e.message);
  }
}

async function expectStatus(name, fn, status, needle) {
  const t0 = performance.now();
  try {
    await fn();
    push(name, false, performance.now() - t0, `expected HTTP ${status}, got 2xx`);
  } catch (e) {
    const ms = performance.now() - t0;
    const okStatus = e.status === status;
    const okMessage = !needle || String(e.message).toLowerCase().includes(needle.toLowerCase());
    push(name, okStatus && okMessage, ms, `HTTP ${e.status ?? "network"}: ${e.message}`);
  }
}

async function tradeRoundTrip() {
  const name = `trade round-trip ${opts.tradeSymbol} x${opts.qty}`;
  const t0 = performance.now();
  try {
    let price = null;
    try {
      const quotes = await client.quotes([opts.tradeSymbol]);
      const row = Array.isArray(quotes) ? quotes.find((x) => x && x.symbol === opts.tradeSymbol) : null;
      if (row && isNum(row.price) && row.price > 0) price = row.price;
    } catch { /* fall back to the chart */ }
    if (!price) {
      const chart = await client.chart(opts.tradeSymbol, "1d");
      price = chart?.candles?.[chart.candles.length - 1]?.close;
    }
    if (!isNum(price) || price <= 0) throw new Error(`no usable price for ${opts.tradeSymbol}`);

    const buy = await client.placeOrder({ symbol: opts.tradeSymbol, side: "buy", type: "market", quantity: opts.qty, entryPrice: price });
    const sell = await client.placeOrder({ symbol: opts.tradeSymbol, side: "sell", type: "market", quantity: opts.qty, entryPrice: buy.fill.price });
    const state = await client.tradingState();
    const pos = state.positions?.[opts.tradeSymbol];
    const flat = !pos || pos.qty === 0;
    const fees = (buy.fill?.commission || 0) + (sell.fill?.commission || 0);
    push(name, flat, performance.now() - t0, `buy ${buy.fill?.price} -> sell ${sell.fill?.price} · fees ${fees} · realized ${sell.fill?.realized}`);
  } catch (e) {
    push(name, false, performance.now() - t0, e.status ? `HTTP ${e.status}: ${e.message}` : e.message);
  }
}

function report() {
  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  if (opts.json) {
    console.log(JSON.stringify({ base: opts.base, passed, failed, results }, null, 2));
    return;
  }
  const nameWidth = Math.max(5, ...results.map((r) => r.name.length));
  console.log(`\nLinkCharts API check · ${opts.base}\n`);
  for (const r of results) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${String(r.ms).padStart(5)}ms  ${r.name.padEnd(nameWidth)}  ${r.detail}`);
  }
  console.log(`\n${passed} passed · ${failed} failed · ${results.length} checks`);
  if (failed) console.log("Tip: start LinkCharts with `npm start` and rerun. The trade test is opt-in (--trade).");
}

async function main() {
  // Connectivity probe first: a clear message beats 20 identical network failures.
  try {
    await client.riskConfig();
  } catch (e) {
    if (!e.status) {
      console.error(`\nCannot reach LinkCharts at ${opts.base}\n  ${e.message}\n\nStart it first:  npm start   (or the desktop app), then rerun this check.\n`);
      process.exit(1);
    }
  }

  // Read-only contract checks.
  await check("GET /api/risk/config", () => client.riskConfig(),
    (d) => (isObj(d) && isNum(d.defaultRiskPercent) && isNum(d.commissionPercent) && isNum(d.slippagePercent) && isObj(d.accountBalance) ? null : "missing risk fields"));
  await check("GET /api/account/metrics", () => client.accountMetrics(),
    (d) => (isObj(d) && isNum(d.maxDrawdownPercent) && isNum(d.winRate) && Array.isArray(d.balanceHistory) ? null : "missing metrics fields"));
  await check("GET /api/trading/state", () => client.tradingState(),
    (d) => (isObj(d) && isObj(d.positions) && Array.isArray(d.orders) && Array.isArray(d.fills) && Array.isArray(d.tradeHistory) ? null : "missing state fields"));
  await check("POST /api/risk/calculate-position",
    () => client.calculatePosition({ symbol: opts.symbol, entryPrice: 100, stopLossPrice: 95, riskPercent: 1, accountBalance: 100000 }),
    (d) => (isObj(d) && isNum(d.positionSize) && isNum(d.riskAmount) && isNum(d.priceDistance) && isNum(d.recommendedStopLoss) ? null : "missing sizing fields"));
  await check(`GET /api/indicators/atr (${opts.symbol} ${opts.interval})`,
    () => client.atr(opts.symbol, opts.interval, 14),
    (d) => (isObj(d) && isNum(d.atr) && d.atr > 0 ? null : "ATR is not a positive number"));
  await check(`GET /api/chart (${opts.symbol} ${opts.interval})`,
    () => client.chart(opts.symbol, opts.interval),
    (d) => (isObj(d) && Array.isArray(d.candles) && d.candles.length > 0 ? null : "no candles"));
  await check(`GET /api/quotes (${opts.symbol})`,
    () => client.quotes([opts.symbol]),
    (d) => (Array.isArray(d) && d.length > 0 ? null : "empty quotes"));
  await check("GET /api/search?q=apple", () => client.search("apple"),
    (d) => (Array.isArray(d) ? null : "not an array"));
  await check("GET /api/providers", () => client.providers(),
    (d) => (isObj(d) && Array.isArray(d.providers) && isObj(d.markets) ? null : "missing providers/markets"));
  await check("GET /api/screener/meta", () => client.screenerMeta(),
    (d) => (isObj(d) && isObj(d.markets) ? null : "missing markets"));
  await check(`GET /api/perf (${opts.symbol})`, () => client.performance([opts.symbol]),
    (d) => (Array.isArray(d) ? null : "not an array"));
  await check("GET /api/userdata", () => client.userdata(),
    (d) => (isObj(d) && isObj(d.items) ? null : "missing items"));

  // PUT with the current values: proves the route works without changing anything.
  await check("PUT /api/risk/config (round-trip)", async () => {
    const current = await client.riskConfig();
    const saved = await client.setRiskConfig({
      defaultRiskPercent: current.defaultRiskPercent,
      commissionPercent: current.commissionPercent,
      slippagePercent: current.slippagePercent,
      accountBalance: current.accountBalance,
    });
    return { saved };
  }, (d) => (isObj(d.saved) && isObj(d.saved.accountBalance) ? null : "bad PUT response"));

  // Validation probes: these routes must reject bad bodies with HTTP 400.
  await expectStatus("POST /api/risk/calculate-position rejects {}", () => client.calculatePosition({}), 400);
  await expectStatus("PUT /api/risk/config rejects unknown fields", () => client.setRiskConfig({ foo: 1 }), 400);
  await expectStatus("POST /api/trading/order rejects {}", () => client.placeOrder({}), 400);
  await expectStatus("POST /api/trading/tick rejects {}", () => client.tick({}), 400);

  if (opts.trade) await tradeRoundTrip();

  report();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
