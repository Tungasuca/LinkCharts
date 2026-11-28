// LinkBot — chat dentro de LinkCharts: precios, watchlist y capturas PNG del gráfico.
// El estado real de la app llega por el puente window.LinkCharts (ver el final de app.js).
// Todo corre en el navegador y habla con la misma API local que usa la app (/api/...).
import { api, esc, short, fmtPx, precisionFor, fmtVol, signed, cls, toast } from "./util.js";

// ---------------- constantes ----------------

const IV_TEXT = { "1m": "1m", "5m": "5m", "15m": "15m", "30m": "30m", "60m": "1h", "1d": "1d", "1wk": "1 semana", "1mo": "1 mes" };

const IV_ALIAS = {
  "1m": "1m", m1: "1m", "1min": "1m", minuto: "1m", minutos: "1m",
  "5m": "5m", m5: "5m", "5min": "5m",
  "15m": "15m", m15: "15m", "15min": "15m",
  "30m": "30m", m30: "30m", "30min": "30m",
  "1h": "60m", h1: "60m", "60m": "60m", hora: "60m", horario: "60m", "1hora": "60m",
  "1d": "1d", d1: "1d", d: "1d", dia: "1d", diario: "1d", dia: "1d", day: "1d",
  "1w": "1wk", w1: "1wk", "1wk": "1wk", semana: "1wk", semanal: "1wk", "1sem": "1wk",
  "1mo": "1mo", mo: "1mo", mes: "1mo", mensual: "1mo", "1mes": "1mo",
};

// Nombres coloquiales → símbolo. Se comparan en minúsculas y sin acentos.
const ALIAS = {
  bitcoin: "BTC-USD", btc: "BTC-USD", "btc-usd": "BTC-USD",
  ethereum: "ETH-USD", eth: "ETH-USD", solana: "SOL-USD", sol: "SOL-USD",
  dogecoin: "DOGE-USD", doge: "DOGE-USD", ripple: "XRP-USD", xrp: "XRP-USD",
  cardano: "ADA-USD", ada: "ADA-USD", binancecoin: "BNB-USD", bnb: "BNB-USD",
  nifty: "^NSEI", nifty50: "^NSEI", "nifty 50": "^NSEI", sensex: "^BSESN",
  banknifty: "^NSEBANK", "bank nifty": "^NSEBANK",
  nasdaq: "^IXIC", "s&p": "^GSPC", "s&p500": "^GSPC", "s&p 500": "^GSPC", sp500: "^GSPC", spx: "^GSPC",
  dow: "^DJI", "dow jones": "^DJI", vix: "^VIX", dax: "^GDAXI", nikkei: "^N225",
  "hang seng": "^HSI", hangseng: "^HSI", ftse: "^FTSE",
  oro: "GC=F", gold: "GC=F", plata: "SI=F", silver: "SI=F",
  petroleo: "CL=F", oil: "CL=F", crudo: "CL=F", gas: "NG=F", naturalgas: "NG=F",
  dolar: "DX-Y.NYB", dollar: "DX-Y.NYB", "dolar index": "DX-Y.NYB", dxy: "DX-Y.NYB",
  euro: "EURUSD=X", eurusd: "EURUSD=X", usdinr: "USDINR=X", "dolar india": "USDINR=X",
};

const STOP = new Set((
  "precio precios price cotizacion cotización valor cuánto cuanto cuesta vale esta está estan están " +
  "como cómo que qué tal va van andan hoy ahora dime decidme muestrame muéstrame muestra dame decir " +
  "de del la el los las un una unos unas en y o u a al para por con sin mi mis tu tus su sus " +
  "watchlist lista listas cartera acciones accion acción simbolo símbolo ticker cripto crypto " +
  "grafico gráfico chart imagen captura capturas foto pantalla screenshot png ver abri abrir abre " +
  "hola hey buenas hi hello favor gracias porfavor"
).split(/\s+/));

const COMMANDS = {
  precio: "precio", price: "precio", p: "precio", cotizacion: "precio", quote: "precio", q: "precio",
  watch: "watch", watchlist: "watch", lista: "watch", cartera: "watch", w: "watch",
  grafico: "grafico", chart: "grafico", g: "grafico", abrir: "grafico", abre: "grafico", open: "grafico",
  imagen: "imagen", img: "imagen", captura: "imagen", shot: "imagen", screenshot: "imagen", foto: "imagen",
  lote: "lote", batch: "lote", serie: "lote", seriecapturas: "lote",
  estado: "estado", status: "estado", info: "estado",
  limpiar: "limpiar", clear: "limpiar", reset: "limpiar",
  ayuda: "ayuda", help: "ayuda", comandos: "ayuda", "?": "ayuda",
};

// ---------------- utilidades ----------------

const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tokenize = (s) => String(s ?? "").replace(/[,;()[\]{}"'`¡!¿?]/g, " ").split(/\s+/).filter(Boolean);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isDark = (css) => {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(css || "");
  if (!m) return true;
  const [r, g, b] = [+m[1], +m[2], +m[3]];
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.5;
};

const bridge = () => (window.LinkCharts?.state ? window.LinkCharts : null);
const noBridge = () => addMsg("err", "No encuentro el puente con la app. Recargá la página (F5) e intentá de nuevo.");

// ---------------- símbolos ----------------

const aliasKeys = Object.keys(ALIAS).sort((a, b) => b.length - a.length);

function matchAlias(low) {
  for (const k of aliasKeys) {
    if (k.includes(" ")) { if (low.includes(k)) return { symbol: ALIAS[k], token: k }; }
    else if (new RegExp(`(^|[^a-z0-9])${escapeRe(k)}(?![a-z0-9])`).test(low)) return { symbol: ALIAS[k], token: k };
  }
  return null;
}

function looksTicker(t) {
  if (!/^[\^A-Z0-9.\-=]{1,30}$/.test(t)) return false;
  if (/[\^.\-=]/.test(t)) return true;             // ^NSEI, BTC-USD, TCS.NS
  if (/\d/.test(t)) return true;                     // 3M, 500
  return t === t.toUpperCase() && /[A-Z]/.test(t) && t.length <= 8; // AAPL, NIFTY
}

const quoteCache = new Map();
async function quoteMany(symbols) {
  const want = [...new Set(symbols.filter(Boolean))];
  const missing = want.filter((s) => !quoteCache.has(s) || Date.now() - quoteCache.get(s).at > 20_000);
  if (missing.length) {
    try {
      const list = await api(`/api/quotes?symbols=${missing.map(encodeURIComponent).join(",")}`);
      for (const q of list) quoteCache.set(q.symbol, { at: Date.now(), q });
    } catch { /* sin red: devolvemos lo que haya en caché */ }
  }
  return want.map((s) => quoteCache.get(s)?.q || { symbol: s, error: true });
}

const quoteOne = async (symbol) => (await quoteMany([symbol]))[0];

const searchCache = new Map();
async function searchSymbols(q) {
  const key = norm(q);
  if (searchCache.has(key)) return searchCache.get(key);
  let out = [];
  try {
    out = await api(`/api/search?q=${encodeURIComponent(q.slice(0, 60))}`);
  } catch { out = []; }
  out = Array.isArray(out) ? out : [];
  searchCache.set(key, out);
  return out;
}

function cleanQuery(raw) {
  return tokenize(raw)
    .map((w) => w.replace(/[^\p{L}\p{N}.\-=^&]/gu, ""))
    .filter((w) => w && !STOP.has(norm(w)) && !IV_ALIAS[norm(w)])
    .join(" ")
    .trim();
}

/** Ordena los resultados de Yahoo: acciones/índices primero, futuros al final. */
function rankResults(query, list) {
  const q = norm(query);
  const words = q.split(" ").filter(Boolean);
  const score = (x) => {
    const sym = String(x.symbol || "");
    const ns = norm(sym);
    const name = norm(x.name || "");
    let s = 0;
    if (ns === q) s += 14;
    else if (ns.startsWith(q)) s += 3;
    if (name === q) s += 8;
    else if (name.startsWith(q)) s += 6;
    else if (name.includes(q)) s += 4;
    else if (words.length && words.every((w) => name.includes(w) || ns.includes(w))) s += 2;
    if (/^(EQUITY|ETF|INDEX|CRYPTOCURRENCY|CURRENCY)$/.test(x.type || "")) s += 3;
    if (/FUTURE|MUTUALFUND|OPTION/.test(x.type || "")) s -= 4;
    if (/^[A-Z]{1,6}$/.test(sym)) s += 1.5;
    if (/\.(NS|BO)$/.test(sym)) s += 0.5;
    s -= Math.min(3, name.length / 10); // "Apple Inc." antes que "Apple Hospitality REIT, Inc."
    return s;
  };
  return [...list].sort((a, b) => score(b) - score(a));
}

/** Primer símbolo razonable del texto: alias → ticker exacto → búsqueda por nombre. */
async function findSymbol(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const low = norm(raw);

  const alias = matchAlias(low);
  if (alias) return { symbol: alias.symbol, token: alias.token, via: "alias" };

  let tries = 0;
  for (const tok of tokenize(raw)) {
    if (tries >= 3) break;
    if (!looksTicker(tok) || STOP.has(norm(tok))) continue;
    tries++;
    const q = await quoteOne(tok.toUpperCase());
    if (q && !q.error) return { symbol: q.symbol, name: q.name, token: tok, via: "ticker" };
  }

  const q = cleanQuery(raw);
  if (!q || !/\p{L}{2}/u.test(q)) return null; // "3" o "curso 3" no son símbolos
  const found = rankResults(q, await searchSymbols(q));
  if (!found.length) return null;
  // Si ninguna coincidencia contiene realmente lo que se pidió, mejor no adivinar
  // (evita abrir un símbolo raro cuando el texto era un título, p. ej. "Curso 3").
  const words = q.split(" ").filter((w) => w.length > 2);
  if (!words.length) return null;
  const relevant = found.filter((x) => words.some((w) => norm(x.name).includes(w) || norm(x.symbol).includes(w)));
  if (!relevant.length) return null;
  const best = relevant[0];
  return { symbol: best.symbol, name: best.name, token: q, via: "search", candidates: relevant.slice(0, 5) };
}

const TITLE_NOISE = new Set(("de del la el los las un una unos unas para con en y o al a por captura capturas imagen foto grafico grafico precio muestrame muestra dame").split(/\s+/));
function tidyTitle(s) {
  const words = tokenize(s);
  while (words.length && TITLE_NOISE.has(norm(words[0]))) words.shift();
  return words.join(" ").trim();
}

/** Símbolo + intervalo + título posible de un texto libre. */
async function parseArgs(text) {
  const raw = String(text || "").trim();
  const info = await findSymbol(raw);
  const words = tokenize(raw);
  const ivIdx = words.findIndex((w) => IV_ALIAS[norm(w)]);
  const interval = ivIdx >= 0 ? IV_ALIAS[norm(words[ivIdx])] : null;

  const symWords = new Set(info?.token ? tokenize(info.token).map(norm) : []);
  const used = new Set();
  const rest = [];
  words.forEach((w, i) => {
    if (i === ivIdx) return;
    const n = norm(w);
    if (info?.symbol && symWords.has(n) && !used.has(n)) { used.add(n); return; }
    rest.push(w);
  });
  return { symbol: info?.symbol || null, interval, title: tidyTitle(rest.join(" ")), info };
}

// ---------------- tarjetas ----------------

function priceCard(q) {
  const d = precisionFor(q.price, q.symbol);
  const chg = q.prevClose != null && q.price != null ? q.price - q.prevClose : null;
  const pct = chg != null && q.prevClose ? (chg / q.prevClose) * 100 : null;
  const bits = [
    q.dayLow != null && `Mín ${fmtPx(q.dayLow, d)}`,
    q.dayHigh != null && `Máx ${fmtPx(q.dayHigh, d)}`,
    q.prevClose != null && `Cierre ant. ${fmtPx(q.prevClose, d)}`,
    q.volume ? `Vol ${fmtVol(q.volume, q.currency)}` : null,
    q.low52 != null && q.high52 != null && `52 sem. ${fmtPx(q.low52, d)} – ${fmtPx(q.high52, d)}`,
  ].filter(Boolean);
  const meta = [q.name, q.exchange, q.currency].filter(Boolean).map(esc).join(" · ");
  return `<div class="lb-card">
    <div class="lb-row1"><b>${esc(short(q.symbol))}</b><span class="lb-tag">${esc(q.symbol)}</span>
      <span class="lb-mk ${q.marketOpen ? "open" : ""}">${q.marketOpen ? "abierto" : "cerrado"}</span></div>
    ${meta ? `<div class="lb-name">${meta}</div>` : ""}
    <div class="lb-big">${esc(fmtPx(q.price, d))}
      ${chg == null ? "" : `<span class="${cls(chg)}">${signed(chg, d)} (${signed(pct, 2)} %)</span>`}</div>
    ${bits.length ? `<div class="lb-stats">${bits.map((b) => `<span>${esc(b)}</span>`).join("")}</div>` : ""}
    <div class="lb-foot">
      <button data-act="chart" data-sym="${esc(q.symbol)}">📈 Gráfico</button>
      <button data-act="watch" data-sym="${esc(q.symbol)}">＋ Watchlist</button>
      <button data-act="shot" data-sym="${esc(q.symbol)}">📷 Captura</button>
    </div>
  </div>`;
}

function watchCard(list, quotes) {
  const bySym = new Map(quotes.map((q) => [q.symbol, q]));
  const rows = list.symbols.map((sym) => {
    const q = bySym.get(sym) || {};
    const d = precisionFor(q.price ?? 0, sym);
    const pct = q.prevClose && q.price != null ? ((q.price - q.prevClose) / q.prevClose) * 100 : null;
    return `<button class="lb-wrow" data-act="chart" data-sym="${esc(sym)}">
      <span class="lb-wsym">${esc(short(sym))}</span>
      <span class="lb-wpx">${q.error || q.price == null ? "—" : esc(fmtPx(q.price, d))}</span>
      <span class="lb-wchg ${pct == null ? "muted" : cls(pct)}">${pct == null ? "" : `${signed(pct, 2)} %`}</span>
    </button>`;
  }).join("");
  return `<div class="lb-card lb-watch">
    <div class="lb-row1"><b>Watchlist · ${esc(list.name)}</b><span class="lb-tag">${list.symbols.length}</span></div>
    ${rows || `<div class="lb-name">Vacía. Agregá con <code>/watch + BTC-USD</code></div>`}
    <div class="lb-foot"><button data-act="shot">📷 Captura del gráfico</button>
      <button data-act="ask" data-q="/watch">↻ Actualizar</button></div>
  </div>`;
}

// ---------------- comandos ----------------

async function cmdPrice(args) {
  const info = await findSymbol(args);
  if (!info) {
    addMsg("bot", `<div class="lb-text">¿De qué símbolo? Probá <code>/precio BTC-USD</code>, o decime el nombre: <code>precio de apple</code>, <code>precio nifty</code>.</div>`);
    return chips(["precio bitcoin", "precio nifty", "precio AAPL"]);
  }
  const q = await quoteOne(info.symbol);
  if (!q || q.error) {
    addMsg("err", `No encontré datos para <b>${esc(info.symbol)}</b>. Revisá el símbolo o la conexión.`);
    return;
  }
  addMsg("bot", priceCard(q));
  const extra = (info.candidates || []).filter((c) => c.symbol !== info.symbol).slice(0, 3);
  if (extra.length) {
    addMsg("bot", `<div class="lb-foot">${extra.map((c) => `<button data-act="price" data-sym="${esc(c.symbol)}">${esc(c.symbol)} · ${esc(c.name || "")}</button>`).join("")}</div>`);
  }
}

async function cmdWatch(args) {
  const B = bridge();
  if (!B) return noBridge();
  const lists = B.lists();
  let arg = String(args || "").trim();

  if (/^[+-]/.test(arg)) {
    const op = arg[0];
    const info = await parseArgs(arg.slice(1));
    if (!info.symbol) return addMsg("bot", `<div class="lb-text">No reconocí el símbolo. Ejemplo: <code>/watch + BTC-USD</code></div>`);
    if (op === "+") return addWatch([info.symbol]);
    return removeWatch([info.symbol]);
  }

  if (arg) {
    const hit = lists.find((l) => norm(l.name) === norm(arg)) || lists.find((l) => norm(l.name).includes(norm(arg)));
    if (!hit) {
      return addMsg("bot", `<div class="lb-text">No hay una lista “${esc(arg)}”. Tenés: ${lists.map((l) => `<code>${esc(l.name)}</code>`).join(", ")}</div>`);
    }
    return showWatch(hit);
  }

  const active = lists.find((l) => l.active) || lists[0];
  if (!active) return addMsg("bot", `<div class="lb-text">Todavía no hay watchlists.</div>`);
  return showWatch(active);
}

async function showWatch(list) {
  const quotes = list.symbols.length ? await quoteMany(list.symbols) : [];
  addMsg("bot", watchCard(list, quotes));
}

async function addWatch(symbols) {
  const B = bridge();
  if (!B) return noBridge();
  const list = B.activeList();
  const have = new Set(list.symbols);
  const add = symbols.filter((s) => !have.has(s));
  if (!add.length) return addMsg("bot", `<div class="lb-text"><b>${esc(add[0] || symbols[0])}</b> ya está en “${esc(list.name)}”.</div>`);
  B.addSymbols(add);
  addMsg("bot", `<div class="lb-text">Agregué <b>${add.map((s) => esc(short(s))).join(", ")}</b> a “${esc(list.name)}”.</div>`);
}

async function removeWatch(symbols) {
  const B = bridge();
  if (!B) return noBridge();
  const list = B.activeList();
  const gone = symbols.filter((s) => list.symbols.includes(s));
  if (!gone.length) return addMsg("bot", `<div class="lb-text">No estaba en la lista.</div>`);
  gone.forEach((s) => B.removeSymbol(s));
  addMsg("bot", `<div class="lb-text">Quité <b>${gone.map((s) => esc(short(s))).join(", ")}</b> de “${esc(list.name)}”.</div>`);
}

async function cmdChart(args) {
  const B = bridge();
  if (!B) return noBridge();
  const { symbol, interval } = await parseArgs(args);
  if (!symbol) return addMsg("bot", `<div class="lb-text">¿Qué símbolo abro? Ejemplo: <code>/grafico BTC-USD 1h</code></div>`);
  B.open(symbol, interval || undefined);
  addMsg("bot", `<div class="lb-text">Abriendo <b>${esc(short(symbol))}</b>${interval ? ` en ${esc(IV_TEXT[interval])}` : ""}…</div>`);
}

// ---------------- captura de imagen ----------------

function effectiveBg(el) {
  let n = el;
  while (n && n !== document.documentElement) {
    const c = getComputedStyle(n).backgroundColor;
    if (c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent") return c;
    n = n.parentElement;
  }
  return getComputedStyle(document.body).backgroundColor || "#0f1115";
}

/** Compone todos los canvas del gráfico activo (precio + indicadores) en uno solo. */
function composite(hostEl) {
  const parts = [...hostEl.querySelectorAll("canvas")]
    .map((c) => ({ c, r: c.getBoundingClientRect() }))
    .filter((x) => x.r.width > 8 && x.r.height > 8 && x.c.width > 0);
  if (!parts.length) throw new Error("El gráfico todavía no está dibujado.");

  const left = Math.min(...parts.map((x) => x.r.left));
  const top = Math.min(...parts.map((x) => x.r.top));
  const right = Math.max(...parts.map((x) => x.r.right));
  const bottom = Math.max(...parts.map((x) => x.r.bottom));
  const w = Math.max(1, Math.round(right - left));
  const h = Math.max(1, Math.round(bottom - top));
  const S = Math.min(2, Math.max(1, Math.ceil(1800 / w)));

  const out = document.createElement("canvas");
  out.width = Math.round(w * S);
  out.height = Math.round(h * S);
  const g = out.getContext("2d");
  const bg = effectiveBg(hostEl);
  g.fillStyle = bg;
  g.fillRect(0, 0, out.width, out.height);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  for (const { c, r } of parts) g.drawImage(c, (r.left - left) * S, (r.top - top) * S, r.width * S, r.height * S);
  return { canvas: out, bg };
}

function fitText(g, text, maxW) {
  if (g.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 3 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}

/** Enmarca el gráfico con una cabecera (símbolo, precio, variación) pensada para el curso. */
function frame(shot, o) {
  const S = 2, pad = 26 * S, headH = 82 * S, gap = 10 * S, footH = 26 * S;
  const W = shot.canvas.width + pad * 2;
  const H = pad + headH + shot.canvas.height + gap + footH + pad;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const cs = getComputedStyle(document.body);
  const v = (k, f) => (cs.getPropertyValue(k) || f).trim();
  const dark = isDark(shot.bg);
  const text = dark ? "#f2f3f5" : "#17171a";
  const muted = dark ? "#9aa1ac" : "#8e9098";
  const line = dark ? "rgba(255,255,255,.14)" : "rgba(0,0,0,.10)";
  const up = v("--up", "#22ab94");
  const down = v("--down", "#f23645");
  const font = cs.fontFamily || "Inter, system-ui, sans-serif";

  g.fillStyle = shot.bg;
  g.fillRect(0, 0, W, H);

  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  g.fillStyle = text;
  g.font = `600 ${28 * S}px ${font}`;
  g.fillText(fitText(g, short(o.symbol) || o.symbol, W * 0.54), pad, pad + 30 * S);

  g.fillStyle = muted;
  g.font = `${13 * S}px ${font}`;
  const sub = [o.name, o.exchange, IV_TEXT[o.interval] || o.interval, ...(o.studies || [])].filter(Boolean).join("  ·  ");
  if (sub) g.fillText(fitText(g, sub, W * 0.54), pad, pad + 52 * S);

  g.textAlign = "right";
  g.fillStyle = text;
  g.font = `600 ${30 * S}px ${font}`;
  g.fillText(o.price != null ? fmtPx(o.price, precisionFor(o.price, o.symbol)) : "—", W - pad, pad + 30 * S);
  if (o.pct != null && Number.isFinite(o.pct)) {
    g.fillStyle = o.pct >= 0 ? up : down;
    g.font = `600 ${14 * S}px ${font}`;
    g.fillText(`${o.pct >= 0 ? "+" : "-"}${Math.abs(o.pct).toFixed(2)} %`, W - pad, pad + 52 * S);
  }

  g.strokeStyle = line;
  g.lineWidth = S;
  g.beginPath();
  g.moveTo(pad, pad + headH - 8 * S);
  g.lineTo(W - pad, pad + headH - 8 * S);
  g.stroke();

  const cy = pad + headH;
  g.save();
  if (g.roundRect) { g.beginPath(); g.roundRect(pad, cy, shot.canvas.width, shot.canvas.height, 12 * S); g.clip(); }
  g.drawImage(shot.canvas, pad, cy);
  g.restore();

  const fy = cy + shot.canvas.height + gap + 16 * S;
  g.textAlign = "left";
  g.fillStyle = up;
  g.beginPath();
  g.arc(pad + 4 * S, fy - 4 * S, 3.5 * S, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = muted;
  g.font = `${12 * S}px ${font}`;
  g.fillText("LinkCharts", pad + 14 * S, fy);

  g.textAlign = "right";
  const stamp = new Date().toLocaleString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const right = [o.title, stamp].filter(Boolean).join("  ·  ");
  g.fillText(fitText(g, right, W * 0.6), W - pad, fy);
  return c;
}

async function captureActive(title) {
  const B = bridge();
  if (!B) throw new Error("No encuentro el puente con la app. Recargá la página (F5).");
  const hostEl = B.canvasHost();
  if (!hostEl) throw new Error("No hay ningún gráfico abierto.");
  const shot = composite(hostEl);
  const st = B.state();
  const m = B.meta() || B.quotes()[st.symbol] || {};
  const price = B.lastClose?.() ?? m.price ?? null;
  const pct = m.prevClose && price != null ? ((price - m.prevClose) / m.prevClose) * 100 : null;
  const png = frame(shot, {
    symbol: m.symbol || st.symbol,
    name: m.name || "",
    exchange: m.exchange || "",
    interval: st.interval,
    price,
    pct,
    studies: B.studies?.() || [],
    title: title || "",
  });
  return {
    dataUrl: png.toDataURL("image/png"),
    meta: { symbol: m.symbol || st.symbol, interval: st.interval, title: title || "", price },
  };
}

const slug = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const shotName = (m) => [slug(m.symbol), slug(m.interval), slug(m.title)].filter(Boolean).join("_") || "captura";

async function showShot(dataUrl, meta) {
  const blob = await (await fetch(dataUrl)).blob();
  const url = URL.createObjectURL(blob);
  shotUrls.push(url);
  let saved = null, err = "";
  try {
    saved = await api("/api/bot/captura", {
      method: "POST",
      body: { dataUrl, name: shotName(meta), title: meta.title || "", symbol: meta.symbol || "", interval: meta.interval || "", price: meta.price ?? null },
    });
    setStatus("ok");
  } catch (e) {
    err = e.message || "error";
    if (/not found|404|failed/i.test(err)) setStatus("off");
  }
  addMsg("bot", `<div class="lb-shot">
      <img src="${url}" alt="captura del gráfico" />
      <div class="lb-foot">
        <a class="lb-btn" href="${url}" download="${esc(shotName(meta))}.png">⬇ Descargar PNG</a>
        ${saved ? `<a class="lb-btn" href="/api/bot/captura?file=${encodeURIComponent(saved.file)}" target="_blank" rel="noopener">↗ Abrir</a>
        <button data-act="copy" data-copy="${esc(saved.path)}">⧉ Copiar ruta</button>` : ""}
      </div>
      ${saved ? `<div class="lb-path">${esc(saved.path)}</div>`
        : `<div class="lb-warn">No se guardó en el disco${err ? ` (${esc(err)})` : ""}. Reiniciá LinkCharts (Ctrl+C y <code>npm start</code>) para activar el guardado.</div>`}
    </div>`);
  return saved;
}

async function openAndWait(symbol, interval, timeout = 15000) {
  const B = bridge();
  if (!B) return false;
  B.open(symbol, interval || undefined);
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    await sleep(220);
    const st = B.state();
    if (norm(st.symbol) === norm(symbol) && (!interval || st.interval === interval) && B.candles() > 3 && !B.loading()) return true;
  }
  return false;
}

async function cmdShot(args) {
  const B = bridge();
  if (!B) return noBridge();
  const { symbol, interval, title } = await parseArgs(args);
  const st = B.state();
  let warn = "";
  if (symbol && (symbol !== st.symbol || (interval && interval !== st.interval))) {
    if (!(await openAndWait(symbol, interval))) warn = "El gráfico seguía cargando; la captura puede salir incompleta.";
  } else if (interval && interval !== st.interval) {
    if (!(await openAndWait(st.symbol, interval))) warn = "El gráfico seguía cargando; la captura puede salir incompleta.";
  }
  await sleep(320);
  const { dataUrl, meta } = await captureActive(title);
  const saved = await showShot(dataUrl, meta);
  if (warn) addMsg("sys", esc(warn));
  return saved;
}

async function cmdBatch(args) {
  const B = bridge();
  if (!B) return noBridge();
  const whole = String(args || "").trim();
  const head = /^(\S+)\s*([\s\S]*)$/.exec(whole);
  const first = head ? head[1] : "";
  const words = tokenize(head ? head[2] : "");
  const raw = first.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  if (!raw.length) {
    return addMsg("bot", `<div class="lb-text">Decime los símbolos: <code>/lote BTC-USD,ETH-USD,AAPL 1d Curso 3</code></div>`);
  }
  const iv = words[0] && IV_ALIAS[norm(words[0])] ? IV_ALIAS[norm(words.shift())] : null;
  const title = tidyTitle(words.join(" "));

  const symbols = [];
  for (const r of raw.slice(0, 12)) {
    const info = await findSymbol(r);
    if (info?.symbol) symbols.push(info.symbol);
  }
  if (!symbols.length) return addMsg("err", "No reconocí ninguno de esos símbolos.");

  const prog = addMsg("bot", `<div class="lb-text">Preparando ${symbols.length} capturas…</div>`);
  let ok = 0;
  const savedList = [];
  for (let i = 0; i < symbols.length; i++) {
    const s = symbols[i];
    const label = prog.querySelector(".lb-text");
    if (label) label.innerHTML = `Capturando <b>${esc(short(s))}</b> · ${i + 1}/${symbols.length}…`;
    try {
      await openAndWait(s, iv);
      await sleep(280);
      const { dataUrl, meta } = await captureActive(title);
      const saved = await showShot(dataUrl, meta);
      if (saved) savedList.push(saved);
      ok++;
    } catch (e) {
      addMsg("err", `${esc(s)}: ${esc(e.message || String(e))}`);
    }
  }
  const label = prog.querySelector(".lb-text");
  if (label) label.innerHTML = `Listo: ${ok}/${symbols.length} capturas${title ? ` para “${esc(title)}”` : ""}.`;
  return savedList;
}

async function cmdStatus() {
  const B = bridge();
  const st = B?.state() || {};
  let caps = null, err = "";
  try { caps = await api("/api/bot/capturas"); } catch (e) { err = e.message || "sin respuesta"; }
  const rows = [
    ["Símbolo activo", st.symbol ? `${st.symbol} · ${IV_TEXT[st.interval] || st.interval || "—"}` : "—"],
    ["Tema", st.theme || "—"],
    ["Puente de la app", B ? "conectado" : "no encontrado"],
    ["Guardado en disco", caps ? "activo" : `no activo (${err})`],
    ["Carpeta", caps?.dir || "data/capturas"],
    ["Capturas registradas", caps?.recent ? String(caps.recent.length) : "—"],
  ];
  addMsg("bot", `<div class="lb-card"><div class="lb-row1"><b>Estado</b></div>
    <div class="lb-kv">${rows.map(([k, v]) => `<span>${esc(k)}</span><span>${esc(v)}</span>`).join("")}</div></div>`);
}

function cmdHelp() {
  const rows = [
    ["/precio BTC-USD", "precio, variación, máx/mín y volumen"],
    ["/watch", "tu watchlist activa con precios"],
    ["/watch India", "otra lista por nombre"],
    ["/watch + TCS.NS", "agregar · /watch - TCS.NS para quitar"],
    ["/grafico AAPL 1h", "abre el gráfico en la app"],
    ["/imagen", "captura PNG del gráfico actual"],
    ["/imagen BTC-USD 1d Curso 3", "abre y captura con título"],
    ["/lote BTC-USD,ETH-USD,AAPL 1d Curso 3", "varias capturas en serie"],
    ["/estado", "fuente, carpeta de capturas y versión"],
    ["/limpiar", "vacía el chat"],
  ];
  addMsg("bot", `<div class="lb-card"><div class="lb-row1"><b>Comandos</b></div>
    <div class="lb-help">${rows.map(([c, d]) => `<div class="lb-help-row"><code>${esc(c)}</code><span>${esc(d)}</span></div>`).join("")}</div>
    <div class="lb-name" style="margin-top:9px">También entiendo frases: “precio de bitcoin”, “cómo va nifty”, “mi watchlist”, “captura de apple 15m”.</div></div>`);
}

// ---------------- ruteo ----------------

async function route(text) {
  const t = String(text || "").trim();
  if (t.startsWith("/")) {
    const m = /^\/([^\s]+)\s*([\s\S]*)$/.exec(t);
    const cmd = m ? COMMANDS[norm(m[1]).replace(/^\/+/, "")] : null;
    const args = m ? m[2].trim() : "";
    if (cmd === "precio") return cmdPrice(args);
    if (cmd === "watch") return cmdWatch(args);
    if (cmd === "grafico") return cmdChart(args);
    if (cmd === "imagen") return cmdShot(args);
    if (cmd === "lote") return cmdBatch(args);
    if (cmd === "estado") return cmdStatus();
    if (cmd === "limpiar") return clearChat();
    if (cmd === "ayuda") return cmdHelp();
    return addMsg("bot", `<div class="lb-text">No conozco <code>${esc(t.split(/\s/)[0])}</code>. Escribí <code>/ayuda</code>.</div>`);
  }
  return freeText(t);
}

async function freeText(text) {
  const low = norm(text);
  if (/^(hola|hey|buenas|hi|hello|que tal)\b/.test(low)) {
    addMsg("bot", `<div class="lb-text">¡Hola! Pedime un precio, tu watchlist o una captura. <span class="muted">Ej.: <code>precio de bitcoin</code>, <code>watchlist</code>, <code>captura AAPL 1d</code></span></div>`);
    return chips(["precio bitcoin", "watchlist", "captura AAPL 1d", "ayuda"]);
  }
  if (/\b(ayuda|comandos|help|que podes|qué podés|que puedes)\b/.test(low)) return cmdHelp();
  if (/\b(captura|capturas|imagen|foto|screenshot|pantalla)\b/.test(low)) return cmdShot(removeWords(text, ["captura", "capturas", "imagen", "foto", "screenshot", "pantalla"]));
  if (/\b(grafico|chart|abri|abrir|abre|open)\b/.test(low)) return cmdChart(removeWords(text, ["grafico", "chart", "abri", "abrir", "abre", "open", "mostra", "muestra"]));
  if (/\b(watchlist|lista|cartera|mis simbolos|mis acciones)\b/.test(low)) {
    const rest = removeWords(text, ["watchlist", "lista", "cartera", "mis", "simbolos", "acciones", "de", "la", "el"]);
    return cmdWatch(rest);
  }
  return cmdPrice(text);
}

function removeWords(text, words) {
  const set = new Set(words.map(norm));
  return tokenize(text).filter((w) => !set.has(norm(w))).join(" ");
}

// ---------------- interfaz ----------------

let launcherEl, panelEl, logEl, inputEl, formEl, chipsEl, statusEl;
let history = [], histIdx = -1;
const shotUrls = [];

function setStatus(kind) {
  if (!statusEl) return;
  statusEl.className = "lb-status" + (kind ? " " + kind : "");
  statusEl.title = kind === "ok" ? "Guardado en disco activo" : kind === "off" ? "Guardado en disco no disponible (reiniciá la app)" : "";
}

function scrollEnd() {
  requestAnimationFrame(() => { if (logEl) logEl.scrollTop = logEl.scrollHeight; });
}

function addMsg(kind, html) {
  const el = document.createElement("div");
  el.className = `lb-msg ${kind}`;
  el.innerHTML = html;
  logEl.appendChild(el);
  scrollEnd();
  return el;
}

function thinking() {
  const el = addMsg("bot", `<span class="lb-typing"><i></i><i></i><i></i></span>`);
  return () => el.remove();
}

function chips(items) {
  if (!chipsEl) return;
  chipsEl.innerHTML = "";
  for (const label of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = () => send(label);
    chipsEl.appendChild(b);
  }
}

function clearChat() {
  logEl.innerHTML = "";
  for (const u of shotUrls.splice(0)) URL.revokeObjectURL(u);
  welcome();
}

function pushHistory(t) {
  history = [t, ...history.filter((x) => x !== t)].slice(0, 40);
  histIdx = -1;
}

let busy = false;
async function send(raw) {
  const text = String(raw || "").trim();
  if (!text || busy) return;
  inputEl.value = "";
  inputEl.style.height = "";
  addMsg("me", esc(text));
  pushHistory(text);
  const stop = thinking();
  busy = true;
  try {
    return await route(text);
  } catch (e) {
    addMsg("err", esc(e?.message || String(e)));
  } finally {
    stop();
    busy = false;
    scrollEnd();
  }
}

function welcome() {
  addMsg("bot", `<div class="lb-text">Soy <b>LinkBot</b> 👋 Consulto precios y tu watchlist, abro gráficos y saco <b>capturas PNG</b> listas para el curso.<br>
    <span class="muted">Probá: <code>precio de bitcoin</code> · <code>watchlist</code> · <code>captura AAPL 1d</code></span></div>`);
  chips(["precio bitcoin", "watchlist", "captura AAPL 1d", "ayuda"]);
}

function setOpen(open) {
  if (!panelEl) return;
  panelEl.hidden = !open;
  launcherEl.classList.toggle("open", open);
  if (open) { setTimeout(() => inputEl.focus(), 30); scrollEnd(); }
}

function build() {
  launcherEl = document.createElement("button");
  launcherEl.id = "lbLauncher";
  launcherEl.type = "button";
  launcherEl.title = "LinkBot — precios, watchlist y capturas (Alt+B)";
  launcherEl.innerHTML = `🤖<span class="lb-dot"></span>`;

  panelEl = document.createElement("section");
  panelEl.id = "lbPanel";
  panelEl.hidden = true;
  panelEl.setAttribute("aria-label", "LinkBot");
  panelEl.innerHTML = `
    <div class="lb-head">
      <b>LinkBot</b><span class="lb-status" id="lbStatus"></span>
      <span class="lb-sub">precios · watchlist · capturas</span>
      <span class="spacer"></span>
      <button type="button" data-lb="clear" title="Limpiar el chat">⌫</button>
      <button type="button" data-lb="close" title="Cerrar (Alt+B)">✕</button>
    </div>
    <div class="lb-log" id="lbLog" role="log" aria-live="polite"></div>
    <div class="lb-chips" id="lbChips"></div>
    <form class="lb-compose" id="lbForm">
      <input id="lbInput" placeholder="precio bitcoin · watchlist · captura AAPL 1d" autocomplete="off" spellcheck="false" />
      <button id="lbSend" type="submit" title="Enviar (Enter)">➤</button>
    </form>
    <div class="lb-hint">Enter envía · ↑ historial · Alt+B abre o cierra</div>`;

  document.body.append(launcherEl, panelEl);

  logEl = panelEl.querySelector("#lbLog");
  inputEl = panelEl.querySelector("#lbInput");
  formEl = panelEl.querySelector("#lbForm");
  chipsEl = panelEl.querySelector("#lbChips");
  statusEl = panelEl.querySelector("#lbStatus");

  launcherEl.onclick = () => setOpen(panelEl.hidden);
  panelEl.querySelector('[data-lb="close"]').onclick = () => setOpen(false);
  panelEl.querySelector('[data-lb="clear"]').onclick = () => clearChat();

  formEl.onsubmit = (e) => { e.preventDefault(); send(inputEl.value); };

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && history.length) {
      e.preventDefault();
      histIdx = Math.min(history.length - 1, histIdx + 1);
      inputEl.value = history[histIdx];
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    } else if (e.key === "ArrowDown") {
      if (histIdx <= 0) { histIdx = -1; inputEl.value = ""; return; }
      e.preventDefault();
      histIdx--;
      inputEl.value = history[histIdx];
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  });

  // Delegación de los botones dentro de las tarjetas.
  logEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    e.preventDefault();
    const act = btn.dataset.act;
    if (act === "chart") return void cmdChart(btn.dataset.sym || "");
    if (act === "price") return void send(`/precio ${btn.dataset.sym || ""}`);
    if (act === "shot") {
      const sym = btn.dataset.sym;
      const iv = bridge()?.state().interval || "";
      return void cmdShot(sym ? `${sym} ${iv}` : "");
    }
    if (act === "watch") return void addWatch([btn.dataset.sym]);
    if (act === "ask") return void send(btn.dataset.q || "");
    if (act === "copy") {
      navigator.clipboard?.writeText(btn.dataset.copy || "").then(() => toast("Ruta copiada"), () => toast("No se pudo copiar", "error"));
    }
  });

  // Alt+B abre/cierra el chat (fase de captura para que no lo robe ningún atajo de la app).
  document.addEventListener("keydown", (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && norm(e.key) === "b") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(panelEl.hidden);
    }
  }, true);
}

async function checkServer() {
  try {
    const caps = await api("/api/bot/capturas");
    setStatus("ok");
    if (caps?.dir && window.LinkBot) window.LinkBot.capturasDir = caps.dir;
  } catch {
    setStatus("off");
  }
}

// ---------------- arranque ----------------

build();
setStatus("");
welcome();
if (!bridge()) {
  addMsg("sys", "No encontré el puente con la app; algunas acciones pueden no funcionar. Recargá la página (F5).");
}
checkServer();

window.LinkBot = {
  version: "1.0.0",
  ready: true,
  ask: (text) => send(text),
  open: () => setOpen(true),
  close: () => setOpen(false),
  toggle: () => setOpen(panelEl.hidden),
  capture: async (title) => {
    const { dataUrl, meta } = await captureActive(title);
    return showShot(dataUrl, meta);
  },
  commands: Object.values(COMMANDS).filter((v, i, a) => a.indexOf(v) === i),
};
