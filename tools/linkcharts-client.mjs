// LinkCharts API client — zero dependencies (Node 18+).
// External companion module for a trading bot. It talks to the local LinkCharts server.
//
//   import { LinkChartsClient } from "./linkcharts-client.mjs";
//   const lc = new LinkChartsClient({ baseUrl: "http://127.0.0.1:5174" });
//   const cfg = await lc.riskConfig();
//
// Every method throws LinkChartsError on a non-2xx response (with .status and .body),
// or a network LinkChartsError (status === null) if the server cannot be reached.

export class LinkChartsError extends Error {
  constructor(message, { status = null, body = null, url = "" } = {}) {
    super(message);
    this.name = "LinkChartsError";
    this.status = status;
    this.body = body;
    this.url = url;
  }
}

export class LinkChartsClient {
  constructor({ baseUrl = process.env.LINKCHARTS_URL || "http://127.0.0.1:5174", token = process.env.LINKCHARTS_TOKEN || "", timeoutMs = 15000 } = {}) {
    this.baseUrl = String(baseUrl).replace(/\/+$/, "");
    this.token = token;
    this.timeoutMs = timeoutMs;
  }

  _url(path, query) {
    const url = new URL(this.baseUrl + path);
    if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    return url;
  }

  async request(method, path, { query, body, timeoutMs = this.timeoutMs } = {}) {
    const url = this._url(path, query);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers = { Accept: "application/json" };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let res;
    try {
      res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
    } catch (err) {
      clearTimeout(timer);
      const reason = err?.name === "AbortError" ? `timed out after ${timeoutMs} ms` : err?.message || String(err);
      throw new LinkChartsError(`Cannot reach ${url.origin} (${reason})`, { url: String(url) });
    }
    clearTimeout(timer);

    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch { data = text; } }
    if (!res.ok) {
      const message = data && typeof data === "object" && data.error ? data.error : `HTTP ${res.status}`;
      throw new LinkChartsError(message, { status: res.status, body: data, url: String(url) });
    }
    return data;
  }

  // ---------------- market data ----------------
  chart(symbol, interval = "1d") { return this.request("GET", "/api/chart", { query: { symbol, interval } }); }
  quotes(symbols) { return this.request("GET", "/api/quotes", { query: { symbols: Array.isArray(symbols) ? symbols.join(",") : symbols } }); }
  search(q) { return this.request("GET", "/api/search", { query: { q } }); }
  providers() { return this.request("GET", "/api/providers"); }
  screenerMeta() { return this.request("GET", "/api/screener/meta"); }
  performance(symbols) { return this.request("GET", "/api/perf", { query: { symbols: Array.isArray(symbols) ? symbols.join(",") : symbols } }); }
  userdata() { return this.request("GET", "/api/userdata"); }
  atr(symbol, interval = "1d", period = 14) { return this.request("GET", "/api/indicators/atr", { query: { symbol, interval, period } }); }

  // ---------------- risk ----------------
  riskConfig() { return this.request("GET", "/api/risk/config"); }
  setRiskConfig(patch) { return this.request("PUT", "/api/risk/config", { body: patch }); }
  accountMetrics(currency) { return this.request("GET", "/api/account/metrics", { query: currency ? { currency } : undefined }); }
  calculatePosition(payload) { return this.request("POST", "/api/risk/calculate-position", { body: payload }); }

  // ---------------- trading ----------------
  tradingState() { return this.request("GET", "/api/trading/state"); }
  placeOrder(order) { return this.request("POST", "/api/trading/order", { body: order }); }
  tick({ symbol, price, high, low } = {}) { return this.request("POST", "/api/trading/tick", { body: { symbol, price, high, low } }); }
}
