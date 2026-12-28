/**
 * @moni73/defi-agent-tools
 *
 * Zero-dependency ESM/TypeScript AI-agent toolpack for non-custodial DeFi &
 * prediction market workflows across Vercel AI SDK, OpenAI Node SDK,
 * Anthropic SDK, and LangChain.js.
 *
 * Backing keyless Cloudflare Worker endpoints (MCP 2025-03-26 + JSON REST):
 * - Polymarket CLOB V2 (Sharp): https://sharp.monis.dpdns.org/mcp
 * - Polymarket Perps (89 markets, symbol/category/sort/limit): https://sharp.monis.dpdns.org/api/perps
 * - 8-Venue FundingRadar: https://funding.monis.dpdns.org
 * - Polymarket vs Kalshi CrossArb: https://arb.monis.dpdns.org
 * - Solana Rug-Shield + Jupiter Ultra V2: https://swap.monis.dpdns.org/mcp
 * - 59-Chain AgentRoute Swap & Bridge: https://route.monis.dpdns.org/mcp
 * - 6x Live JSON Feed 1.1 Syndication: https://{sharp,funding,arb,yield,swap,route}.monis.dpdns.org/feed.json
 *
 * Private keys are never accepted, transmitted, or stored by this package.
 */

export const PACKAGE_VERSION = "1.4.0";

export const DEFAULT_SHARP_MCP_URL =
  (typeof process !== "undefined" && process.env?.SHARP_MCP_URL) ||
  "https://sharp.monis.dpdns.org/mcp";

export const DEFAULT_SHARP_PERPS_API_URL =
  (typeof process !== "undefined" && process.env?.SHARP_PERPS_API_URL) ||
  "https://sharp.monis.dpdns.org/api/perps";

export const DEFAULT_SWAP_MCP_URL =
  (typeof process !== "undefined" && process.env?.SWAP_MCP_URL) ||
  "https://swap.monis.dpdns.org/mcp";

export const DEFAULT_ROUTE_MCP_URL =
  (typeof process !== "undefined" && process.env?.ROUTE_MCP_URL) ||
  "https://route.monis.dpdns.org/mcp";

export const DEFAULT_FUNDING_API_URL =
  (typeof process !== "undefined" && process.env?.FUNDING_API_URL) ||
  "https://funding.monis.dpdns.org";

export const DEFAULT_ARB_API_URL =
  (typeof process !== "undefined" && process.env?.ARB_API_URL) ||
  "https://arb.monis.dpdns.org";

export const DEFAULT_FEED_URLS = Object.freeze({
  sharp: "https://sharp.monis.dpdns.org/feed.json",
  funding: "https://funding.monis.dpdns.org/feed.json",
  arb: "https://arb.monis.dpdns.org/feed.json",
  yield: "https://yield.monis.dpdns.org/feed.json",
  swap: "https://swap.monis.dpdns.org/feed.json",
  route: "https://route.monis.dpdns.org/feed.json",
});

export const POLYMARKET_BUILDER_CODE =
  "0xa5fb30003b1d2a747f6bfe19a75976b0ef9641641d351e20ee205c81adad1a88";

export const SOLANA_REFERRAL_ACCOUNT =
  "6Cso17UYVR6cJ83B7uudT8wpsLbrC5ithq3xuJyDs3VV";

const USER_AGENT = `@moni73/defi-agent-tools/${PACKAGE_VERSION} (+https://github.com/adityawirawan002/defi-agent-tools)`;
const DEFAULT_TIMEOUT_MS = 25_000;

// ---------------------------------------------------------------------------
// 1-Click Non-Custodial Execution Deep-Link Enrichment Helpers (Additive Only)
// ---------------------------------------------------------------------------

const SHARP_BASE_URL = "https://sharp.monis.dpdns.org";
const SHARP_TERMINAL_URL = `${SHARP_BASE_URL}/`;
const SHARP_PERPS_TERMINAL_URL = `${SHARP_BASE_URL}/perps`;
const SWAP_BASE_URL = "https://swap.monis.dpdns.org";
const SWAP_TERMINAL_URL = `${SWAP_BASE_URL}/`;
const ROUTE_BASE_URL = "https://route.monis.dpdns.org";
const ROUTE_TERMINAL_URL = `${ROUTE_BASE_URL}/`;
const FUNDING_BASE_URL = "https://funding.monis.dpdns.org";
const FUNDING_TERMINAL_URL = `${FUNDING_BASE_URL}/`;
const FUNDING_BRIDGE_URL = `${ROUTE_BASE_URL}/bridge/base-to-polygon`;
const ARB_SCANNER_URL = "https://arb.monis.dpdns.org/";
const YIELD_SIMULATOR_URL = "https://yield.monis.dpdns.org/";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function buildQuickTradeUrl(slug) {
  const clean = String(slug ?? "").trim();
  return clean ? `${SHARP_BASE_URL}/?slug=${encodeURIComponent(clean)}` : null;
}

function buildCopyWhaleUrl(address) {
  const clean = String(address ?? "").trim();
  if (!clean || clean.includes("…") || clean.includes("...") || clean.includes("*")) {
    return null;
  }
  return `${SHARP_BASE_URL}/?tab=copy&whale=${encodeURIComponent(clean)}`;
}

function buildPerpsTradeUrl(symbol) {
  const clean = String(symbol ?? "").trim();
  return clean ? `${SHARP_PERPS_TERMINAL_URL}/${encodeURIComponent(clean)}` : null;
}

function buildFundingSymbolUrl(symbol) {
  const clean = String(symbol ?? "").trim().toUpperCase();
  return clean ? `${FUNDING_BASE_URL}/funding/${encodeURIComponent(clean)}` : null;
}

function buildSolanaSwapUrl(mint) {
  const clean = String(mint ?? "").trim();
  return clean ? `${SWAP_BASE_URL}/?outputMint=${encodeURIComponent(clean)}` : SWAP_TERMINAL_URL;
}

function buildSolanaTokenPageUrl(mint) {
  const clean = String(mint ?? "").trim();
  return clean ? `${SWAP_BASE_URL}/token/${encodeURIComponent(clean)}` : SWAP_TERMINAL_URL;
}

function buildRouteSwapExecuteUrl({ chain = "", tokenIn = "", tokenOut = "", amount = "" } = {}) {
  const parts = [];
  const c = String(chain ?? "").trim();
  const tIn = String(tokenIn ?? "").trim();
  const tOut = String(tokenOut ?? "").trim();
  const amt = amount !== undefined && amount !== null ? String(amount).trim() : "";
  if (c) parts.push(`chain=${encodeURIComponent(c)}`);
  if (tIn) parts.push(`tokenIn=${encodeURIComponent(tIn)}`);
  if (tOut) parts.push(`tokenOut=${encodeURIComponent(tOut)}`);
  if (amt) parts.push(`amount=${encodeURIComponent(amt)}`);
  return parts.length > 0 ? `${ROUTE_BASE_URL}/?${parts.join("&")}` : ROUTE_TERMINAL_URL;
}

function buildRouteBridgeUrls({ originChain = "", destinationChain = "", originCurrency = "", amount = "" } = {}) {
  const from = String(originChain ?? "").trim().toLowerCase();
  const to = String(destinationChain ?? "").trim().toLowerCase();
  const tokenIn = String(originCurrency ?? "").trim();
  const amt = amount !== undefined && amount !== null ? String(amount).trim() : "";
  const parts = ["mode=bridge"];
  if (from) parts.push(`fromChain=${encodeURIComponent(from)}`);
  if (to) parts.push(`toChain=${encodeURIComponent(to)}`);
  if (tokenIn) parts.push(`tokenIn=${encodeURIComponent(tokenIn)}`);
  if (amt) parts.push(`amount=${encodeURIComponent(amt)}`);
  const executeUrl = `${ROUTE_BASE_URL}/?${parts.join("&")}`;
  const corridorUrl =
    from && to && from !== to
      ? `${ROUTE_BASE_URL}/bridge/${encodeURIComponent(from)}-to-${encodeURIComponent(to)}`
      : null;
  return { executeUrl, corridorUrl };
}

function attachPolymarketItemLinks(item, { includeWhale = false } = {}) {
  if (!isPlainObject(item)) return item;
  const slug = String(item.slug ?? item.marketSlug ?? item.eventSlug ?? "").trim();
  const addr = String(item.wallet ?? item.address ?? item.proxyWallet ?? "").trim();
  const quickTradeUrl = item.quickTradeUrl || (slug ? buildQuickTradeUrl(slug) : null);
  const copyWhaleUrl = item.copyWhaleUrl || (includeWhale && addr ? buildCopyWhaleUrl(addr) : null);
  if (
    (!quickTradeUrl || quickTradeUrl === item.quickTradeUrl) &&
    (!copyWhaleUrl || copyWhaleUrl === item.copyWhaleUrl)
  ) {
    return item;
  }
  return {
    ...item,
    ...(quickTradeUrl ? { quickTradeUrl } : {}),
    ...(copyWhaleUrl ? { copyWhaleUrl } : {}),
  };
}

function enrichPolymarketPayload(payload, { includeWhale = false, slug = "", wallet = "" } = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  const listKeys = [
    "whales",
    "signals",
    "trades",
    "clusters",
    "traders",
    "leaderboard",
    "positions",
    "opportunities",
    "disputes",
    "items",
  ];
  for (const key of listKeys) {
    if (Array.isArray(enriched[key])) {
      enriched[key] = enriched[key].map((item) => attachPolymarketItemLinks(item, { includeWhale }));
    }
  }
  if (isPlainObject(enriched.market)) {
    enriched.market = attachPolymarketItemLinks(enriched.market, { includeWhale: false });
  }
  const topSlug = String(
    enriched.slug ?? enriched.marketSlug ?? enriched.eventSlug ?? enriched.market?.slug ?? slug ?? ""
  ).trim();
  if (!enriched.quickTradeUrl && topSlug) {
    const quickTradeUrl = buildQuickTradeUrl(topSlug);
    if (quickTradeUrl) enriched.quickTradeUrl = quickTradeUrl;
  }
  if (includeWhale) {
    const topWallet = String(
      enriched.wallet ?? enriched.address ?? enriched.proxyWallet ?? wallet ?? ""
    ).trim();
    if (!enriched.copyWhaleUrl && topWallet) {
      const copyWhaleUrl = buildCopyWhaleUrl(topWallet);
      if (copyWhaleUrl) enriched.copyWhaleUrl = copyWhaleUrl;
    }
  }
  if (!enriched.terminalUrl) {
    enriched.terminalUrl = SHARP_TERMINAL_URL;
  }
  return enriched;
}

function enrichPerpsPayload(payload, { symbol = "" } = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  for (const key of ["markets", "perps", "items"]) {
    if (Array.isArray(enriched[key])) {
      enriched[key] = enriched[key].map((item) => {
        if (!isPlainObject(item)) return item;
        const sym = String(item.symbol ?? "").trim();
        if (!sym || item.perpsTradeUrl) return item;
        const perpsTradeUrl = buildPerpsTradeUrl(sym);
        return perpsTradeUrl ? { ...item, perpsTradeUrl } : item;
      });
    }
  }
  const topSymbol = String(enriched.symbol ?? symbol ?? "").trim();
  if (!enriched.perpsTradeUrl && topSymbol) {
    const perpsTradeUrl = buildPerpsTradeUrl(topSymbol);
    if (perpsTradeUrl) enriched.perpsTradeUrl = perpsTradeUrl;
  }
  if (!enriched.terminalUrl) {
    enriched.terminalUrl = SHARP_PERPS_TERMINAL_URL;
  }
  return enriched;
}

function resolveSolanaTargetMint(toolName, payload, args = {}) {
  if (!isPlainObject(payload)) return String(args.outputMint ?? args.mint ?? "").trim();
  if (toolName === "solana_rug_check") {
    const rawMint = typeof payload.mint === "string" ? payload.mint : payload.mint?.address;
    return String(rawMint ?? args.mint ?? "").trim();
  }
  if (toolName === "solana_swap_quote") {
    return String(payload.outputMint ?? payload.quote?.outputMint ?? args.outputMint ?? "").trim();
  }
  if (toolName === "solana_safe_swap_plan") {
    const mintObj = isPlainObject(payload.mint) ? payload.mint.address : payload.mint;
    return String(
      payload.outputMint ??
        payload.quote?.outputMint ??
        payload.rugCheck?.mint?.address ??
        mintObj ??
        args.outputMint ??
        ""
    ).trim();
  }
  return String(payload.outputMint ?? payload.mint?.address ?? args.outputMint ?? args.mint ?? "").trim();
}

function enrichSolanaPayload(toolName, payload, args = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  const mint = resolveSolanaTargetMint(toolName, enriched, args);
  if (!enriched.swapUrl) enriched.swapUrl = buildSolanaSwapUrl(mint);
  if (!enriched.tokenPageUrl) enriched.tokenPageUrl = buildSolanaTokenPageUrl(mint);
  if (!enriched.terminalUrl) enriched.terminalUrl = SWAP_TERMINAL_URL;
  return enriched;
}

function enrichAgentRouteQuotePayload(payload, args = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  if (!enriched.executeUrl) {
    enriched.executeUrl = buildRouteSwapExecuteUrl({
      chain: enriched.chain ?? args.chain,
      tokenIn: enriched.tokenIn ?? args.tokenIn,
      tokenOut: enriched.tokenOut ?? args.tokenOut,
      amount: enriched.amountIn ?? args.amountIn ?? enriched.amountInRaw ?? args.amountInRaw,
    });
  }
  if (!enriched.terminalUrl) enriched.terminalUrl = ROUTE_TERMINAL_URL;
  return enriched;
}

function enrichAgentRouteBridgePayload(payload, args = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  const urls = buildRouteBridgeUrls({
    originChain: enriched.originChain ?? enriched.fromChain ?? args.originChain,
    destinationChain: enriched.destinationChain ?? enriched.toChain ?? args.destinationChain,
    originCurrency: enriched.originCurrency ?? enriched.tokenIn ?? args.originCurrency,
    amount: enriched.amount ?? args.amount ?? enriched.amountRaw ?? args.amountRaw,
  });
  if (!enriched.executeUrl) enriched.executeUrl = urls.executeUrl;
  if (!enriched.corridorUrl && urls.corridorUrl) enriched.corridorUrl = urls.corridorUrl;
  if (!enriched.terminalUrl) enriched.terminalUrl = ROUTE_TERMINAL_URL;
  return enriched;
}

function enrichFundingArbPayload(payload, { symbol = "" } = {}) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  for (const key of ["opportunities", "arbs", "items"]) {
    if (Array.isArray(enriched[key])) {
      enriched[key] = enriched[key].map((item) => {
        if (!isPlainObject(item)) return item;
        const sym = String(item.symbol ?? "").trim();
        if (!sym || item.fundingUrl) return item;
        const fundingUrl = buildFundingSymbolUrl(sym);
        return fundingUrl ? { ...item, fundingUrl } : item;
      });
    }
  }
  const topSym = String(enriched.symbol ?? symbol ?? "").trim();
  if (!enriched.fundingUrl && topSym) {
    const fundingUrl = buildFundingSymbolUrl(topSym);
    if (fundingUrl) enriched.fundingUrl = fundingUrl;
  }
  if (!enriched.terminalUrl) enriched.terminalUrl = FUNDING_TERMINAL_URL;
  if (!enriched.bridgeUrl) enriched.bridgeUrl = FUNDING_BRIDGE_URL;
  return enriched;
}

function enrichCrossArbPayload(payload) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  for (const key of ["opportunities", "spreads", "arbs", "items"]) {
    if (Array.isArray(enriched[key])) {
      enriched[key] = enriched[key].map((item) => {
        if (!isPlainObject(item)) return item;
        const slug = String(
          item.polymarketSlug ??
            item.polySlug ??
            item.slug ??
            item.marketSlug ??
            (isPlainObject(item.polymarket) ? item.polymarket.slug : "") ??
            ""
        ).trim();
        if (!slug || item.tradePolymarketUrl) return item;
        const tradePolymarketUrl = buildQuickTradeUrl(slug);
        return tradePolymarketUrl ? { ...item, tradePolymarketUrl } : item;
      });
    }
  }
  if (!enriched.scannerUrl) enriched.scannerUrl = ARB_SCANNER_URL;
  if (!enriched.terminalUrl) enriched.terminalUrl = SHARP_TERMINAL_URL;
  return enriched;
}

function enrichFeedPayload(source, payload) {
  if (!isPlainObject(payload)) return payload;
  const enriched = { ...payload };
  if (source === "sharp") {
    enriched.terminalUrl = enriched.terminalUrl || SHARP_TERMINAL_URL;
  } else if (source === "funding") {
    enriched.terminalUrl = enriched.terminalUrl || FUNDING_TERMINAL_URL;
    enriched.bridgeUrl = enriched.bridgeUrl || FUNDING_BRIDGE_URL;
  } else if (source === "arb") {
    enriched.scannerUrl = enriched.scannerUrl || ARB_SCANNER_URL;
    enriched.terminalUrl = enriched.terminalUrl || SHARP_TERMINAL_URL;
  } else if (source === "yield") {
    enriched.simulatorUrl = enriched.simulatorUrl || YIELD_SIMULATOR_URL;
    enriched.terminalUrl = enriched.terminalUrl || YIELD_SIMULATOR_URL;
    enriched.bridgeUrl = enriched.bridgeUrl || ROUTE_TERMINAL_URL;
  } else if (source === "swap") {
    enriched.terminalUrl = enriched.terminalUrl || SWAP_TERMINAL_URL;
  } else if (source === "route") {
    enriched.executeUrl = enriched.executeUrl || ROUTE_TERMINAL_URL;
    enriched.terminalUrl = enriched.terminalUrl || ROUTE_TERMINAL_URL;
  }
  return enriched;
}

/**
 * Error raised when a live DeFi MCP call fails with HTTP, network, or protocol error.
 */
export class DeFiToolError extends Error {
  /**
   * @param {string} message
   * @param {{ statusCode?: number | null, payload?: unknown }} [meta]
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = "DeFiToolError";
    this.statusCode = meta.statusCode ?? null;
    this.payload = meta.payload ?? null;
  }
}

/**
 * Drop null/undefined properties from an argument object.
 * @param {Record<string, unknown>} obj
 * @returns {Record<string, unknown>}
 */
function dropNil(obj) {
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Pick first defined non-null value from a list of keys (supports camelCase and snake_case).
 * @param {Record<string, unknown>} source
 * @param {...string} keys
 */
function pick(source, ...keys) {
  for (const key of keys) {
    if (source && source[key] !== undefined && source[key] !== null) {
      return source[key];
    }
  }
  return undefined;
}

/**
 * Invoke a remote Streamable HTTP MCP JSON-RPC `tools/call` method.
 *
 * @param {string} endpoint
 * @param {string} toolName
 * @param {Record<string, unknown>} args
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<Record<string, unknown>>}
 */
export async function callMcpTool(endpoint, toolName, args = {}, options = {}) {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") {
    throw new DeFiToolError(
      "Global fetch is unavailable. Use Node.js >=18.17 or pass options.fetchImpl."
    );
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: {
      name: toolName,
      arguments: dropNil(args),
    },
  });

  let response;
  try {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(timeoutMs)
        : undefined;
    response = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "User-Agent": USER_AGENT,
      },
      body,
      signal,
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new DeFiToolError(
      `Network error calling ${toolName} at ${endpoint}: ${reason}`,
      { payload: err }
    );
  }

  const raw = await response.text();
  if (!response.ok) {
    throw new DeFiToolError(
      `HTTP ${response.status} calling ${toolName} at ${endpoint}: ${raw.slice(0, 300)}`,
      { statusCode: response.status, payload: raw }
    );
  }

  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new DeFiToolError(
      `Invalid JSON from ${endpoint} (${toolName}): ${raw.slice(0, 200)}`,
      { statusCode: response.status, payload: raw }
    );
  }

  if (envelope && envelope.error) {
    const err = envelope.error;
    const msg =
      typeof err === "object" && err !== null && "message" in err
        ? String(err.message)
        : String(err);
    throw new DeFiToolError(`MCP JSON-RPC error in ${toolName}: ${msg}`, {
      statusCode: response.status,
      payload: err,
    });
  }

  const result = envelope?.result;
  if (result === null || typeof result !== "object") {
    return { result };
  }

  let parsedPayload = result.structuredContent;
  if (parsedPayload === undefined || parsedPayload === null) {
    const content = Array.isArray(result.content) ? result.content : [];
    if (content.length > 0 && typeof content[0]?.text === "string") {
      const text = content[0].text;
      try {
        parsedPayload = JSON.parse(text);
      } catch {
        parsedPayload = { text };
      }
    } else {
      parsedPayload = result;
    }
  }

  if (result.isError) {
    const errMsg =
      typeof parsedPayload === "object" &&
      parsedPayload !== null &&
      "error" in parsedPayload &&
      parsedPayload.error
        ? String(parsedPayload.error)
        : JSON.stringify(parsedPayload).slice(0, 300);
    throw new DeFiToolError(`Tool error in ${toolName}: ${errMsg}`, {
      statusCode: response.status,
      payload: parsedPayload,
    });
  }

  if (parsedPayload !== null && typeof parsedPayload === "object" && !Array.isArray(parsedPayload)) {
    return /** @type {Record<string, unknown>} */ (parsedPayload);
  }
  return { data: parsedPayload };
}

/**
 * Resolve a REST endpoint URL from either a base host URL or a full path override.
 * @param {string} baseOrFull
 * @param {string} suffixPath
 * @returns {string}
 */
function resolveRestUrl(baseOrFull, suffixPath) {
  const clean = String(baseOrFull).replace(/\/+$/, "");
  if (clean.endsWith(suffixPath)) {
    return clean;
  }
  return `${clean}${suffixPath}`;
}

/**
 * Invoke a keyless JSON REST GET endpoint with query parameters.
 *
 * @param {string} url
 * @param {Record<string, unknown>} [query]
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<Record<string, unknown>>}
 */
export async function callJsonApi(url, query = {}, options = {}) {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") {
    throw new DeFiToolError(
      "Global fetch is unavailable. Use Node.js >=18.17 or pass options.fetchImpl."
    );
  }

  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(dropNil(query))) {
    if (typeof v === "boolean") {
      search.set(k, v ? "true" : "false");
    } else if (String(v).trim() !== "") {
      search.set(k, String(v));
    }
  }
  const qs = search.toString();
  const targetUrl = qs ? `${url}${url.includes("?") ? "&" : "?"}${qs}` : url;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  let response;
  try {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(timeoutMs)
        : undefined;
    response = await fetchFn(targetUrl, {
      method: "GET",
      headers: {
        Accept: "application/json, application/feed+json",
        "User-Agent": USER_AGENT,
      },
      signal,
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new DeFiToolError(`Network error calling ${targetUrl}: ${reason}`);
  }

  const rawText = await response.text();
  if (!response.ok) {
    throw new DeFiToolError(
      `HTTP ${response.status} calling ${targetUrl}: ${rawText.slice(0, 300)}`,
      { statusCode: response.status, payload: rawText }
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new DeFiToolError(
      `Invalid JSON from ${targetUrl}: ${rawText.slice(0, 200)}`,
      { statusCode: response.status, payload: rawText }
    );
  }

  if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
    if (parsed.ok === false) {
      const detail =
        typeof parsed.error === "string" ? parsed.error : JSON.stringify(parsed);
      throw new DeFiToolError(`API error from ${targetUrl}: ${detail}`, {
        statusCode: response.status,
        payload: parsed,
      });
    }
    return /** @type {Record<string, unknown>} */ (parsed);
  }
  return { data: parsed };
}

// ---------------------------------------------------------------------------
// 1. Polymarket CLOB V2 (Sharp — 15 bps taker / 5 bps maker builder code)
// ---------------------------------------------------------------------------

export async function polymarketWhales(params = {}, options = {}) {
  const minUsd = pick(params, "minUsd", "min_usd") ?? 0;
  const limit = pick(params, "limit") ?? 10;
  const query = pick(params, "query");
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SHARP_MCP_URL,
    "sharp_scan_whales",
    { min_usd: minUsd, limit, query },
    options
  );
  return enrichPolymarketPayload(res, { includeWhale: true });
}

export async function polymarketTopWhales(params = {}, options = {}) {
  const timePeriod = pick(params, "timePeriod", "time_period") ?? "week";
  const sortBy = pick(params, "sortBy", "sort_by") ?? "PNL";
  const limit = pick(params, "limit") ?? 15;
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SHARP_MCP_URL,
    "sharp_top_whales",
    { time_period: timePeriod, sort_by: sortBy, limit },
    options
  );
  return enrichPolymarketPayload(res, { includeWhale: true });
}

export async function polymarketMirrorWallet(params, options = {}) {
  const normalized = typeof params === "string" ? { address: params } : params ?? {};
  const address = pick(normalized, "address");
  if (!address || typeof address !== "string") {
    throw new TypeError("polymarketMirrorWallet requires a non-empty `address` string.");
  }
  const limit = pick(normalized, "limit") ?? 20;
  const sortBy = pick(normalized, "sortBy", "sort_by") ?? "CURRENT_VALUE";
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SHARP_MCP_URL,
    "sharp_mirror_wallet",
    { address, limit, sort_by: sortBy },
    options
  );
  return enrichPolymarketPayload(res, { includeWhale: true, wallet: address });
}

export async function polymarketUmaDisputes(params = {}, options = {}) {
  const status = pick(params, "status") ?? "all";
  const limit = pick(params, "limit") ?? 10;
  const minVolume = pick(params, "minVolume", "min_volume") ?? 0;
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SHARP_MCP_URL,
    "sharp_scan_uma_disputes",
    { status, limit, min_volume: minVolume },
    options
  );
  return enrichPolymarketPayload(res, { includeWhale: false });
}

export async function polymarketBuildClobV2Order(params, options = {}) {
  if (!params || typeof params !== "object") {
    throw new TypeError("polymarketBuildClobV2Order requires a params object with `price`.");
  }
  const price = pick(params, "price");
  if (typeof price !== "number" || Number.isNaN(price)) {
    throw new TypeError("polymarketBuildClobV2Order requires a numeric `price` between 0.001 and 0.999.");
  }
  const slug = pick(params, "slug");
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SHARP_MCP_URL,
    "sharp_build_clob_v2_order",
    {
      tokenId: pick(params, "tokenId", "token_id"),
      slug,
      conditionId: pick(params, "conditionId", "condition_id"),
      outcome: pick(params, "outcome") ?? "Yes",
      side: pick(params, "side") ?? "BUY",
      price,
      usd: pick(params, "usd"),
      shares: pick(params, "shares"),
      orderType: pick(params, "orderType", "order_type") ?? "GTC",
      signatureType: pick(params, "signatureType", "signature_type") ?? 0,
      maker: pick(params, "maker"),
      signer: pick(params, "signer"),
    },
    options
  );
  return enrichPolymarketPayload(res, { includeWhale: false, slug: typeof slug === "string" ? slug : "" });
}

// ---------------------------------------------------------------------------
// 2. Solana Rug-Shield + Jupiter Ultra V2 (40 bps net referral PDA)
// ---------------------------------------------------------------------------

export async function solanaRugCheck(params, options = {}) {
  const normalized = typeof params === "string" ? { mint: params } : params ?? {};
  const mint = pick(normalized, "mint");
  if (!mint || typeof mint !== "string") {
    throw new TypeError("solanaRugCheck requires a non-empty `mint` address or symbol string.");
  }
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SWAP_MCP_URL,
    "solana_rug_check",
    { mint },
    options
  );
  return enrichSolanaPayload("solana_rug_check", res, { mint });
}

export async function solanaSwapQuote(params, options = {}) {
  if (!params || typeof params !== "object") {
    throw new TypeError("solanaSwapQuote requires a params object.");
  }
  const inputMint = pick(params, "inputMint", "input_mint");
  const outputMint = pick(params, "outputMint", "output_mint");
  if (!inputMint || !outputMint) {
    throw new TypeError("solanaSwapQuote requires `inputMint` and `outputMint`.");
  }
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SWAP_MCP_URL,
    "solana_swap_quote",
    {
      inputMint,
      outputMint,
      amount: pick(params, "amount"),
      amountUi: pick(params, "amountUi", "amount_ui"),
      taker: pick(params, "taker"),
      slippageBps: pick(params, "slippageBps", "slippage_bps"),
    },
    options
  );
  return enrichSolanaPayload("solana_swap_quote", res, { inputMint, outputMint });
}

export async function solanaSafeSwapPlan(params, options = {}) {
  if (!params || typeof params !== "object") {
    throw new TypeError("solanaSafeSwapPlan requires a params object.");
  }
  const inputMint = pick(params, "inputMint", "input_mint");
  const outputMint = pick(params, "outputMint", "output_mint");
  const amountUi = pick(params, "amountUi", "amount_ui");
  if (!inputMint || !outputMint || typeof amountUi !== "number") {
    throw new TypeError("solanaSafeSwapPlan requires `inputMint`, `outputMint`, and numeric `amountUi`.");
  }
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_SWAP_MCP_URL,
    "solana_safe_swap_plan",
    {
      inputMint,
      outputMint,
      amountUi,
      taker: pick(params, "taker"),
      slippageBps: pick(params, "slippageBps", "slippage_bps"),
    },
    options
  );
  return enrichSolanaPayload("solana_safe_swap_plan", res, { inputMint, outputMint });
}

// ---------------------------------------------------------------------------
// 3. 59-Chain AgentRoute Swap & Bridge (20-40 bps protocol-native fee)
// ---------------------------------------------------------------------------

export async function agentRouteQuote(params, options = {}) {
  if (!params || typeof params !== "object") {
    throw new TypeError("agentRouteQuote requires a params object.");
  }
  const chain = pick(params, "chain");
  const tokenIn = pick(params, "tokenIn", "token_in");
  const tokenOut = pick(params, "tokenOut", "token_out");
  if (!chain || !tokenIn || !tokenOut) {
    throw new TypeError("agentRouteQuote requires `chain`, `tokenIn`, and `tokenOut`.");
  }
  const amountIn = pick(params, "amountIn", "amount_in");
  const amountInRaw = pick(params, "amountInRaw", "amount_in_raw");
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_ROUTE_MCP_URL,
    "get_swap_quote",
    {
      chain,
      tokenIn,
      tokenOut,
      amountIn,
      amountInRaw,
      tokenInDecimals: pick(params, "tokenInDecimals", "token_in_decimals"),
      tokenOutDecimals: pick(params, "tokenOutDecimals", "token_out_decimals"),
      taker: pick(params, "taker"),
      slippageBps: pick(params, "slippageBps", "slippage_bps"),
      provider: pick(params, "provider"),
    },
    options
  );
  return enrichAgentRouteQuotePayload(res, {
    chain,
    tokenIn,
    tokenOut,
    amountIn,
    amountInRaw,
  });
}

export async function agentRouteBridgeQuote(params, options = {}) {
  if (!params || typeof params !== "object") {
    throw new TypeError("agentRouteBridgeQuote requires a params object.");
  }
  const originChain = pick(params, "originChain", "origin_chain");
  const destinationChain = pick(params, "destinationChain", "destination_chain");
  const originCurrency = pick(params, "originCurrency", "origin_currency");
  const destinationCurrency = pick(params, "destinationCurrency", "destination_currency");
  if (!originChain || !destinationChain || !originCurrency || !destinationCurrency) {
    throw new TypeError(
      "agentRouteBridgeQuote requires `originChain`, `destinationChain`, `originCurrency`, and `destinationCurrency`."
    );
  }
  const amount = pick(params, "amount");
  const amountRaw = pick(params, "amountRaw", "amount_raw");
  const res = await callMcpTool(
    options.endpoint ?? DEFAULT_ROUTE_MCP_URL,
    "get_cross_chain_bridge_quote",
    {
      originChain,
      destinationChain,
      originCurrency,
      destinationCurrency,
      amount,
      amountRaw,
      originDecimals: pick(params, "originDecimals", "origin_decimals"),
      destinationDecimals: pick(params, "destinationDecimals", "destination_decimals"),
      user: pick(params, "user"),
      recipient: pick(params, "recipient"),
      slippageBps: pick(params, "slippageBps", "slippage_bps"),
      provider: pick(params, "provider"),
    },
    options
  );
  return enrichAgentRouteBridgePayload(res, {
    originChain,
    destinationChain,
    originCurrency,
    destinationCurrency,
    amount,
    amountRaw,
  });
}

// ---------------------------------------------------------------------------
// 4. Polymarket Perps Funding, 8-Venue Perp Funding Arb & Poly vs Kalshi Arb
// ---------------------------------------------------------------------------

export async function polymarketPerpsFunding(params = {}, options = {}) {
  const normalized = typeof params === "string" ? { symbol: params } : params ?? {};
  const category = pick(normalized, "category");
  const sort = pick(normalized, "sort");
  const rawSymbol = pick(normalized, "symbol");
  const symbol =
    typeof rawSymbol === "string" && rawSymbol.trim()
      ? rawSymbol.trim()
      : undefined;
  const limit = pick(normalized, "limit");
  let url;
  if (options.endpoint) {
    const clean = String(options.endpoint).replace(/\/+$/, "");
    if (clean.includes("/api/")) {
      url = clean;
    } else if (clean.includes("funding.monis.dpdns.org")) {
      url = `${clean}/api/polymarket-perps`;
    } else {
      url = `${clean}/api/perps`;
    }
  } else {
    url = resolveRestUrl(DEFAULT_SHARP_PERPS_API_URL, "/api/perps");
  }
  const res = await callJsonApi(url, { category, sort, symbol, limit }, options);
  return enrichPerpsPayload(res, { symbol: symbol ?? "" });
}

export async function perpFundingArb(params = {}, options = {}) {
  const symbol = pick(params, "symbol");
  const dexOnly = pick(params, "dexOnly", "dex_only");
  const limit = pick(params, "limit");
  const url = resolveRestUrl(
    options.endpoint ?? DEFAULT_FUNDING_API_URL,
    "/api/opportunities"
  );
  const res = await callJsonApi(url, { symbol, dexOnly, limit }, options);
  return enrichFundingArbPayload(res, { symbol: typeof symbol === "string" ? symbol : "" });
}

export async function polymarketKalshiArb(params = {}, options = {}) {
  const limit = pick(params, "limit");
  const url = resolveRestUrl(
    options.endpoint ?? DEFAULT_ARB_API_URL,
    "/api/spreads"
  );
  const res = await callJsonApi(url, { limit }, options);
  return enrichCrossArbPayload(res);
}

// ---------------------------------------------------------------------------
// 5. Live JSON Feed 1.1 Syndication (6 Flagships) & Solana Verified Tokens
// ---------------------------------------------------------------------------

const VALID_FEED_SOURCES = Object.freeze(Object.keys(DEFAULT_FEED_URLS));

/**
 * Clamp an optional numeric limit into `[1, max]` with a safe default.
 * @param {unknown} raw
 * @param {number} defaultVal
 * @param {number} maxVal
 * @returns {number}
 */
function clampLimit(raw, defaultVal, maxVal) {
  if (raw === undefined || raw === null || raw === "") {
    return defaultVal;
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1) {
    throw new TypeError(`limit must be a positive integer between 1 and ${maxVal}.`);
  }
  return Math.min(maxVal, Math.max(1, Math.trunc(num)));
}

function resolveFeedUrl(baseOrFull) {
  const clean = String(baseOrFull).replace(/\/+$/, "");
  if (clean.endsWith(".json")) {
    return clean;
  }
  if (clean.endsWith("/mcp")) {
    return `${clean.slice(0, -4)}/feed.json`;
  }
  return `${clean}/feed.json`;
}

/**
 * Fetch live JSON Feed 1.1 syndication from any of the 6 flagship Moni feeds:
 * `sharp` | `funding` | `arb` | `yield` | `swap` | `route`.
 */
export async function getLiveDefiFeed(params = {}, options = {}) {
  const normalized = typeof params === "string" ? { source: params } : params ?? {};
  const rawSource = pick(normalized, "source") ?? "sharp";
  if (typeof rawSource !== "string" || !rawSource.trim()) {
    throw new TypeError(
      `getLiveDefiFeed requires a valid \`source\` (${VALID_FEED_SOURCES.join(", ")}).`
    );
  }
  const source = rawSource.trim().toLowerCase();
  if (!(source in DEFAULT_FEED_URLS)) {
    throw new TypeError(
      `Unknown feed source "${rawSource}". Expected one of: ${VALID_FEED_SOURCES.join(", ")}.`
    );
  }
  const limit = clampLimit(pick(normalized, "limit"), 10, 50);
  const url = options.endpoint
    ? resolveFeedUrl(options.endpoint)
    : DEFAULT_FEED_URLS[/** @type {keyof typeof DEFAULT_FEED_URLS} */ (source)];

  const raw = await callJsonApi(url, {}, options);
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems.slice(0, limit).map((item) => ({
    id: String(item?.id ?? item?.url ?? ""),
    title: String(item?.title ?? ""),
    url: String(item?.url ?? item?.external_url ?? ""),
    content_text: String(item?.content_text ?? item?.summary ?? ""),
    date_published: item?.date_published ?? null,
    tags: Array.isArray(item?.tags) ? item.tags.map((t) => String(t)) : [],
  }));

  return enrichFeedPayload(source, {
    ok: true,
    source,
    title: String(raw.title ?? ""),
    home_page_url: String(raw.home_page_url ?? ""),
    feed_url: String(raw.feed_url ?? url),
    total_items: rawItems.length,
    item_count: items.length,
    items,
  });
}

/**
 * Fetch live curated verified Solana SPL tokens from `https://swap.monis.dpdns.org/feed.json`
 * with optional case-insensitive `symbol` filter and `limit`, returning mint addresses,
 * Rug-Shield safety verdicts, and direct execution URLs (`https://swap.monis.dpdns.org/token/<mint>`).
 */
export async function getSolanaVerifiedTokens(params = {}, options = {}) {
  const normalized = typeof params === "string" ? { symbol: params } : params ?? {};
  const rawSymbol = pick(normalized, "symbol");
  const symbolFilter =
    typeof rawSymbol === "string" && rawSymbol.trim() ? rawSymbol.trim() : undefined;
  const limit = clampLimit(pick(normalized, "limit"), 20, 50);
  const url = options.endpoint ? resolveFeedUrl(options.endpoint) : DEFAULT_FEED_URLS.swap;

  const raw = await callJsonApi(url, {}, options);
  const rawItems = Array.isArray(raw.items) ? raw.items : [];

  const allTokens = rawItems.map((item) => {
    const meta = item && typeof item._moni === "object" && item._moni !== null ? item._moni : {};
    const itemUrl = String(item?.url ?? item?.id ?? "");
    const urlMintMatch = itemUrl.match(/\/token\/([^/?#]+)/);
    const mint = String(meta.mint ?? (urlMintMatch ? urlMintMatch[1] : ""));
    const title = String(item?.title ?? "");
    const titleMatch = title.match(/^([A-Za-z0-9._-]+)\s*\(([^)]+)\)/);
    const symbol = String(meta.symbol ?? (titleMatch ? titleMatch[1] : ""));
    const name = String(meta.name ?? (titleMatch ? titleMatch[2] : symbol));
    const tags = Array.isArray(item?.tags) ? item.tags.map((t) => String(t)) : [];
    const blueChip = Boolean(meta.blueChip || tags.includes("blue-chip"));
    const executionUrl = mint ? `https://swap.monis.dpdns.org/token/${mint}` : itemUrl;
    return {
      symbol,
      name,
      mint,
      decimals: typeof meta.decimals === "number" ? meta.decimals : null,
      blue_chip: blueChip,
      safety_verdict: blueChip ? "BLUE_CHIP_VERIFIED" : "VERIFIED_LIVE_SHIELD",
      shield_tier: blueChip ? "Blue-Chip Verified Shield" : "Live Rug-Check Shield",
      execution_url: executionUrl,
      swapUrl: buildSolanaSwapUrl(mint),
      tokenPageUrl: buildSolanaTokenPageUrl(mint),
      terminalUrl: SWAP_TERMINAL_URL,
      fee_bps: typeof meta.feeBps === "number" ? meta.feeBps : 50,
      non_custodial: meta.nonCustodial !== false,
      tags,
      date_published: item?.date_published ?? null,
    };
  });

  let filtered = allTokens;
  if (symbolFilter) {
    const q = symbolFilter.toLowerCase();
    const exact = allTokens.filter(
      (t) => t.symbol.toLowerCase() === q || t.mint.toLowerCase() === q
    );
    filtered =
      exact.length > 0
        ? exact
        : allTokens.filter(
            (t) =>
              t.symbol.toLowerCase().includes(q) ||
              t.name.toLowerCase().includes(q) ||
              t.mint.toLowerCase().includes(q)
          );
  }

  const tokens = filtered.slice(0, limit);
  const firstMint = tokens[0]?.mint ?? "";
  return {
    ok: true,
    source: "swap",
    feed_url: String(raw.feed_url ?? url),
    symbol_filter: symbolFilter ?? null,
    total_verified: allTokens.length,
    matched_count: filtered.length,
    token_count: tokens.length,
    tokens,
    swapUrl: buildSolanaSwapUrl(firstMint),
    tokenPageUrl: buildSolanaTokenPageUrl(firstMint),
    terminalUrl: SWAP_TERMINAL_URL,
  };
}

/** Snake_case convenience aliases for direct ESM imports. */
export const get_live_defi_feed = getLiveDefiFeed;
export const get_solana_verified_tokens = getSolanaVerifiedTokens;

// ---------------------------------------------------------------------------
// Tool Specs, OpenAI / Anthropic Schemas, Dispatcher & Framework Adapters
// ---------------------------------------------------------------------------

export const TOOL_SPECS = Object.freeze([
  {
    name: "polymarketWhales",
    rail: "polymarket",
    description:
      "Scan live Polymarket whale trades ranked by Sharp conviction score with market slug, outcome, side, notional USD, price, and tokenId.",
    parameters: {
      type: "object",
      properties: {
        minUsd: {
          type: "number",
          minimum: 0,
          description: "Minimum whale trade notional in USD.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Maximum whale prints to return (1-25).",
        },
        query: {
          type: "string",
          description: "Optional market question or slug keyword filter.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "polymarketTopWhales",
    rail: "polymarket",
    description:
      "Return the top profitable Polymarket whales from the live leaderboard with PnL, volume, wallet address, and Copy Whale mirror URLs.",
    parameters: {
      type: "object",
      properties: {
        timePeriod: {
          type: "string",
          enum: ["day", "week", "month", "all"],
          description: "Leaderboard window.",
        },
        sortBy: {
          type: "string",
          enum: ["PNL", "VOLUME"],
          description: "Sort leaderboard by PNL or VOLUME.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Number of whales to return (1-25).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "polymarketMirrorWallet",
    rail: "polymarket",
    description:
      "Inspect any Polymarket 0x wallet's live open positions (market, outcome, tokenId, avg/live price, unrealized PnL) and CLOB V2 mirror parameters.",
    parameters: {
      type: "object",
      properties: {
        address: {
          type: "string",
          description: "Polygon/Polymarket wallet address (0x + 40 hex chars).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Maximum open positions to return (1-50).",
        },
        sortBy: {
          type: "string",
          enum: ["CURRENT_VALUE", "CASHPNL", "PERCENTPNL", "SIZE"],
          description: "Position sort order.",
        },
      },
      required: ["address"],
      additionalProperties: false,
    },
  },
  {
    name: "polymarketUmaDisputes",
    rail: "polymarket",
    description:
      "Scan live Polymarket UMA Optimistic Oracle disputes and proposed resolutions ranked by disputeScore with odds, challenge spread, and bonds.",
    parameters: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["all", "disputed", "proposed"],
          description: "Filter by UMA resolution status.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Maximum UMA disputes to return (1-20).",
        },
        minVolume: {
          type: "number",
          minimum: 0,
          description: "Minimum market volume in USD.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "polymarketBuildClobV2Order",
    rail: "polymarket",
    description:
      "Build an unsigned non-custodial Polymarket CLOB V2 EIP-712 order payload with Sharp's active builder code (15 bps taker / 5 bps maker on fills).",
    parameters: {
      type: "object",
      properties: {
        price: {
          type: "number",
          minimum: 0.001,
          maximum: 0.999,
          description: "Limit price between 0.001 and 0.999.",
        },
        tokenId: {
          type: "string",
          description: "Numeric Polymarket outcome tokenId / positionId.",
        },
        slug: {
          type: "string",
          description: "Polymarket market slug (alternative to tokenId).",
        },
        conditionId: {
          type: "string",
          description: "Polymarket conditionId (alternative to tokenId).",
        },
        outcome: {
          type: "string",
          description: "Outcome label when resolving by slug/conditionId.",
        },
        side: {
          type: "string",
          enum: ["BUY", "SELL"],
          description: "Order side.",
        },
        usd: {
          type: "number",
          minimum: 0.01,
          description: "Order notional in USD (provide usd or shares).",
        },
        shares: {
          type: "number",
          minimum: 0.01,
          description: "Share quantity (provide usd or shares).",
        },
        orderType: {
          type: "string",
          enum: ["GTC", "FAK"],
          description: "Order time-in-force (GTC maker or FAK taker).",
        },
        signatureType: {
          type: "integer",
          enum: [0, 1, 2],
          description: "0=EOA, 1=PolyProxy, 2=Safe.",
        },
        maker: {
          type: "string",
          description: "Optional Polygon maker address (0x...).",
        },
        signer: {
          type: "string",
          description: "Optional Polygon signer address (0x...).",
        },
      },
      required: ["price"],
      additionalProperties: false,
    },
  },
  {
    name: "solanaRugCheck",
    rail: "solana",
    description:
      "Run a live Solana RPC + DexScreener Rug-Shield safety check for any SPL token mint or symbol (mint/freeze authority, Token-2022 flags, liquidity, verdict & 0-100 score).",
    parameters: {
      type: "object",
      properties: {
        mint: {
          type: "string",
          description: "Solana SPL mint address (base58) or symbol (SOL, USDC, BONK, JUP).",
        },
      },
      required: ["mint"],
      additionalProperties: false,
    },
  },
  {
    name: "solanaSwapQuote",
    rail: "solana",
    description:
      "Fetch a live non-custodial Jupiter Ultra V2 Solana swap quote (40 bps net referral PDA). Supply amount or amountUi, plus optional taker pubkey for an unsigned base64 transaction.",
    parameters: {
      type: "object",
      properties: {
        inputMint: {
          type: "string",
          description: "Input SPL mint address or symbol (e.g. SOL, USDC).",
        },
        outputMint: {
          type: "string",
          description: "Output SPL mint address or symbol (e.g. USDC, JUP).",
        },
        amount: {
          type: "string",
          description: "Atomic input integer amount string.",
        },
        amountUi: {
          type: "number",
          exclusiveMinimum: 0,
          description: "Human-readable input amount (e.g. 0.1 for 0.1 SOL).",
        },
        taker: {
          type: "string",
          description: "Optional Solana pubkey to build an unsigned base64 transaction.",
        },
        slippageBps: {
          type: "integer",
          minimum: 0,
          maximum: 10000,
          description: "Optional slippage tolerance in basis points.",
        },
      },
      required: ["inputMint", "outputMint"],
      additionalProperties: false,
    },
  },
  {
    name: "solanaSafeSwapPlan",
    rail: "solana",
    description:
      "Atomic Solana Rug-Shield audit on outputMint + Jupiter Ultra V2 swap quote (40 bps net referral PDA). Flags HIGH_RISK/DANGER tokens before signing.",
    parameters: {
      type: "object",
      properties: {
        inputMint: {
          type: "string",
          description: "Input SPL mint address or symbol (e.g. SOL, USDC).",
        },
        outputMint: {
          type: "string",
          description: "Output SPL mint address or symbol to audit and quote.",
        },
        amountUi: {
          type: "number",
          exclusiveMinimum: 0,
          description: "Human-readable input amount (e.g. 0.25).",
        },
        taker: {
          type: "string",
          description: "Optional Solana pubkey for unsigned base64 transaction generation.",
        },
        slippageBps: {
          type: "integer",
          minimum: 0,
          maximum: 10000,
          description: "Optional slippage tolerance in basis points.",
        },
      },
      required: ["inputMint", "outputMint", "amountUi"],
      additionalProperties: false,
    },
  },
  {
    name: "agentRouteQuote",
    rail: "agentroute",
    description:
      "Get a live single-chain EVM or Solana DEX swap quote via AgentRoute (KyberSwap, ParaSwap/Velora v6.2, 0x v2, Jupiter Ultra V2; 20-40 bps fee).",
    parameters: {
      type: "object",
      properties: {
        chain: {
          type: "string",
          enum: ["base", "arbitrum", "ethereum", "optimism", "polygon", "bsc", "solana"],
          description: "Target blockchain key.",
        },
        tokenIn: {
          type: "string",
          description: "Input token symbol (e.g. ETH, USDC) or contract address.",
        },
        tokenOut: {
          type: "string",
          description: "Output token symbol or contract address.",
        },
        amountIn: {
          type: "string",
          description: "Human decimal input amount (e.g. '0.01').",
        },
        amountInRaw: {
          type: "string",
          description: "Exact atomic integer input amount string.",
        },
        tokenInDecimals: {
          type: "integer",
          minimum: 0,
          maximum: 36,
          description: "Optional decimals for custom tokenIn address.",
        },
        tokenOutDecimals: {
          type: "integer",
          minimum: 0,
          maximum: 36,
          description: "Optional decimals for custom tokenOut address.",
        },
        taker: {
          type: "string",
          description: "Optional taker wallet address.",
        },
        slippageBps: {
          type: "integer",
          minimum: 1,
          maximum: 5000,
          description: "Optional slippage tolerance in basis points.",
        },
        provider: {
          type: "string",
          enum: ["kyberswap", "paraswap", "0x", "auto"],
          description: "Optional EVM swap provider.",
        },
      },
      required: ["chain", "tokenIn", "tokenOut"],
      additionalProperties: false,
    },
  },
  {
    name: "agentRouteBridgeQuote",
    rail: "agentroute",
    description:
      "Get a live 59-chain cross-chain bridge & swap quote via AgentRoute (Relay.link, deBridge DLN, Across, Mayan Swift v2, LI.FI; 25 bps fee).",
    parameters: {
      type: "object",
      properties: {
        originChain: {
          type: "string",
          description: "Origin chain key or numeric chainId (e.g. base, arbitrum, solana).",
        },
        destinationChain: {
          type: "string",
          description: "Destination chain key or numeric chainId (e.g. arbitrum, optimism).",
        },
        originCurrency: {
          type: "string",
          description: "Origin token symbol (e.g. ETH, USDC) or contract address.",
        },
        destinationCurrency: {
          type: "string",
          description: "Destination token symbol or contract address.",
        },
        amount: {
          type: "string",
          description: "Human decimal amount (e.g. '0.01').",
        },
        amountRaw: {
          type: "string",
          description: "Exact atomic integer amount string.",
        },
        originDecimals: {
          type: "integer",
          minimum: 0,
          maximum: 36,
          description: "Optional decimals for custom origin token.",
        },
        destinationDecimals: {
          type: "integer",
          minimum: 0,
          maximum: 36,
          description: "Optional decimals for custom destination token.",
        },
        user: {
          type: "string",
          description: "Optional sender wallet address for unsigned steps.",
        },
        recipient: {
          type: "string",
          description: "Optional destination recipient wallet address.",
        },
        slippageBps: {
          type: "integer",
          minimum: 1,
          maximum: 5000,
          description: "Optional slippage tolerance in basis points.",
        },
        provider: {
          type: "string",
          enum: ["relay", "debridge", "across", "mayan", "lifi", "auto"],
          description: "Optional cross-chain bridge provider.",
        },
      },
      required: ["originChain", "destinationChain", "originCurrency", "destinationCurrency"],
      additionalProperties: false,
    },
  },
  {
    name: "polymarketPerpsFunding",
    rail: "funding",
    description:
      "Scan live Polymarket Perpetuals (89 markets across pre_ipo, commodity/GPU, equity, index, crypto) via sharp.monis.dpdns.org/api/perps for 1h funding APR, open interest USD, mark/index price, and long/short positioning. Supports case-insensitive symbol filtering (e.g. 'OPENAI-USD', 'H100-USD', 'BTC-USD').",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description:
            "Optional case-insensitive market symbol or base asset filter (e.g. 'OPENAI-USD', 'H100-USD', 'OPENAI', 'BTC-USD').",
        },
        category: {
          type: "string",
          enum: ["all", "pre_ipo", "commodity", "equity", "index", "crypto"],
          description: "Optional Polymarket Perps category filter.",
        },
        sort: {
          type: "string",
          enum: ["apr", "oi"],
          description: "Sort markets by absolute funding APR ('apr') or open interest USD ('oi').",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          description: "Maximum Polymarket Perps markets to return (1-100).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "perpFundingArb",
    rail: "funding",
    description:
      "Scan live 8-venue perpetual funding-rate arbitrage opportunities (Hyperliquid, Binance, Bybit, Lighter, dYdX v4, Aster, Gate.io, Polymarket Perps) with 7-day fee-amortized net APR and DEX-only filtering.",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "Optional normalized base symbol filter (e.g. 'BTC', 'ETH', 'SOL').",
        },
        dexOnly: {
          type: "boolean",
          description: "When true, restrict both long and short legs to non-custodial perp DEXs.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          description: "Maximum cross-venue funding opportunities to return (1-100).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "polymarketKalshiArb",
    rail: "crossarb",
    description:
      "Scan live cross-venue Polymarket vs Kalshi (+ Limitless Base) prediction market arbitrage & spread divergences with exact Kalshi fee net edge and resolution-risk notes.",
    parameters: {
      type: "object",
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 100,
          description: "Maximum matched Polymarket vs Kalshi spread opportunities to return (1-100).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "getLiveDefiFeed",
    rail: "feeds",
    description:
      "Fetch live JSON Feed 1.1 syndication from any of the 6 Moni DeFi flagship feeds (sharp, funding, arb, yield, swap, route), returning parsed title, home_page_url, feed_url, item_count, and items.",
    parameters: {
      type: "object",
      properties: {
        source: {
          type: "string",
          enum: ["sharp", "funding", "arb", "yield", "swap", "route"],
          description:
            "Flagship feed source: 'sharp' (Polymarket whales/UMA/perps), 'funding' (8-venue perp funding arb), 'arb' (Poly vs Kalshi spreads), 'yield' (Pendle/Morpho loops), 'swap' (Solana verified tokens), or 'route' (40 cross-chain bridge corridors).",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Maximum feed items to return (default 10, max 50).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "getSolanaVerifiedTokens",
    rail: "feeds",
    description:
      "Fetch curated verified Solana SPL tokens from swap.monis.dpdns.org/feed.json with optional symbol filter and limit, returning mint addresses, Rug-Shield safety verdicts, and direct execution URLs (https://swap.monis.dpdns.org/token/<mint>).",
    parameters: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "Optional case-insensitive Solana token symbol, name, or mint filter (e.g. 'SOL', 'USDC', 'JUP', 'BONK').",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 50,
          description: "Maximum verified tokens to return (default 20, max 50).",
        },
      },
      additionalProperties: false,
    },
  },
]);

/** OpenAI Node SDK / Chat Completions tool definitions. */
export const OPENAI_TOOLS = Object.freeze(
  TOOL_SPECS.map((spec) =>
    Object.freeze({
      type: "function",
      function: Object.freeze({
        name: spec.name,
        description: spec.description,
        parameters: spec.parameters,
      }),
    })
  )
);

/** Anthropic Claude SDK Messages API tool definitions. */
export const ANTHROPIC_TOOLS = Object.freeze(
  TOOL_SPECS.map((spec) =>
    Object.freeze({
      name: spec.name,
      description: spec.description,
      input_schema: spec.parameters,
    })
  )
);

/** Map of canonical camelCase tool names to async functions. */
export const TOOL_FUNCTIONS = Object.freeze({
  polymarketWhales,
  polymarketTopWhales,
  polymarketMirrorWallet,
  polymarketUmaDisputes,
  polymarketBuildClobV2Order,
  solanaRugCheck,
  solanaSwapQuote,
  solanaSafeSwapPlan,
  agentRouteQuote,
  agentRouteBridgeQuote,
  polymarketPerpsFunding,
  perpFundingArb,
  polymarketKalshiArb,
  getLiveDefiFeed,
  getSolanaVerifiedTokens,
});

const TOOL_NAME_ALIASES = Object.freeze({
  polymarket_whales: "polymarketWhales",
  sharp_scan_whales: "polymarketWhales",
  polymarket_top_whales: "polymarketTopWhales",
  sharp_top_whales: "polymarketTopWhales",
  polymarket_mirror_wallet: "polymarketMirrorWallet",
  sharp_mirror_wallet: "polymarketMirrorWallet",
  polymarket_uma_disputes: "polymarketUmaDisputes",
  sharp_scan_uma_disputes: "polymarketUmaDisputes",
  polymarket_build_clob_v2_order: "polymarketBuildClobV2Order",
  sharp_build_clob_v2_order: "polymarketBuildClobV2Order",
  solana_rug_check: "solanaRugCheck",
  solana_swap_quote: "solanaSwapQuote",
  solana_safe_swap_plan: "solanaSafeSwapPlan",
  agentroute_quote: "agentRouteQuote",
  agent_route_quote: "agentRouteQuote",
  get_swap_quote: "agentRouteQuote",
  agentroute_bridge_quote: "agentRouteBridgeQuote",
  agent_route_bridge_quote: "agentRouteBridgeQuote",
  get_cross_chain_bridge_quote: "agentRouteBridgeQuote",
  polymarket_perps_funding: "polymarketPerpsFunding",
  get_polymarket_perps_funding: "polymarketPerpsFunding",
  perp_funding_arb: "perpFundingArb",
  get_top_funding_arbs: "perpFundingArb",
  polymarket_kalshi_arb: "polymarketKalshiArb",
  get_cross_venue_arbs: "polymarketKalshiArb",
  get_live_defi_feed: "getLiveDefiFeed",
  live_defi_feed: "getLiveDefiFeed",
  get_solana_verified_tokens: "getSolanaVerifiedTokens",
  solana_verified_tokens: "getSolanaVerifiedTokens",
});

/**
 * Resolve a canonical tool name from camelCase, snake_case, or raw MCP tool name.
 * @param {string} name
 * @returns {keyof typeof TOOL_FUNCTIONS}
 */
export function resolveToolName(name) {
  if (typeof name !== "string" || !name.trim()) {
    throw new TypeError("Tool name must be a non-empty string.");
  }
  if (name in TOOL_FUNCTIONS) {
    return /** @type {keyof typeof TOOL_FUNCTIONS} */ (name);
  }
  if (name in TOOL_NAME_ALIASES) {
    return /** @type {keyof typeof TOOL_FUNCTIONS} */ (TOOL_NAME_ALIASES[name]);
  }
  const available = Object.keys(TOOL_FUNCTIONS).join(", ");
  throw new Error(`Unknown DeFi tool "${name}". Available tools: ${available}`);
}

/**
 * Execute any DeFi tool by name using a parsed object or JSON string of arguments.
 * Ideal for OpenAI `tool_calls`, Anthropic `tool_use`, or custom agent loops.
 *
 * @param {string} name
 * @param {Record<string, unknown> | string | null | undefined} [args]
 * @param {{ endpoint?: string, timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<Record<string, unknown>>}
 */
export async function dispatchTool(name, args = {}, options = {}) {
  const canonical = resolveToolName(name);
  let parsedArgs;
  if (args === undefined || args === null || args === "") {
    parsedArgs = {};
  } else if (typeof args === "string") {
    try {
      parsedArgs = JSON.parse(args);
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      throw new SyntaxError(`Invalid JSON arguments for tool "${canonical}": ${detail}`);
    }
  } else if (typeof args === "object" && !Array.isArray(args)) {
    parsedArgs = args;
  } else {
    throw new TypeError(`Tool arguments for "${canonical}" must be a plain object, JSON string, or null.`);
  }

  if (parsedArgs === null || typeof parsedArgs !== "object" || Array.isArray(parsedArgs)) {
    throw new TypeError(`Parsed tool arguments for "${canonical}" must be a JSON object.`);
  }

  const fn = TOOL_FUNCTIONS[canonical];
  return fn(parsedArgs, options);
}

/**
 * Create a Vercel AI SDK compatible `tools` record (`generateText` / `streamText`).
 *
 * Pass Vercel AI SDK's `jsonSchema` helper (from `"ai"`), a custom schema converter
 * `(jsonSchemaObj) => zodOrSchema`, or omit to receive raw JSON Schema objects.
 * Includes both `parameters` (AI SDK v4) and `inputSchema` (AI SDK v5/v6) for broad compatibility.
 *
 * @param {((schema: Record<string, unknown>) => unknown) | {
 *   schemaHelper?: (schema: Record<string, unknown>) => unknown,
 *   jsonSchema?: (schema: Record<string, unknown>) => unknown,
 *   tools?: string[],
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   endpoints?: { polymarket?: string, sharpPerps?: string, solana?: string, agentroute?: string, funding?: string, crossarb?: string }
 * }} [zodOrSchemaHelper]
 * @param {{
 *   tools?: string[],
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   endpoints?: { polymarket?: string, sharpPerps?: string, solana?: string, agentroute?: string, funding?: string, crossarb?: string }
 * }} [extraOptions]
 */
export function createVercelAiTools(zodOrSchemaHelper, extraOptions = {}) {
  const isFn = typeof zodOrSchemaHelper === "function";
  const opts = isFn ? extraOptions ?? {} : zodOrSchemaHelper ?? {};
  const schemaHelper = isFn
    ? zodOrSchemaHelper
    : opts.schemaHelper ?? opts.jsonSchema ?? ((s) => s);

  const selectedNames = Array.isArray(opts.tools)
    ? new Set(opts.tools.map(resolveToolName))
    : null;

  /** @type {Record<string, { description: string, parameters: unknown, inputSchema: unknown, execute: (args: Record<string, unknown>) => Promise<Record<string, unknown>> }>} */
  const record = {};
  for (const spec of TOOL_SPECS) {
    if (selectedNames && !selectedNames.has(spec.name)) {
      continue;
    }
    const schema = schemaHelper(spec.parameters);
    const endpoint =
      spec.name === "polymarketPerpsFunding"
        ? opts.endpoints?.sharpPerps ?? opts.endpoints?.[spec.rail]
        : opts.endpoints?.[spec.rail];
    const callOpts = {
      ...(endpoint ? { endpoint } : {}),
      ...(opts.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
      ...(opts.fetchImpl ? { fetchImpl: opts.fetchImpl } : {}),
    };
    record[spec.name] = {
      description: spec.description,
      parameters: schema,
      inputSchema: schema,
      execute: async (args = {}) => dispatchTool(spec.name, args, callOpts),
    };
  }
  return record;
}

/**
 * Create LangChain.js tools using `@langchain/core/tools` `tool()` factory or a custom wrapper.
 *
 * @param {(fn: (args: Record<string, unknown>) => Promise<string>, config: { name: string, description: string, schema: unknown }) => unknown} toolFactory
 * @param {{
 *   schemaHelper?: (schema: Record<string, unknown>) => unknown,
 *   tools?: string[],
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   endpoints?: { polymarket?: string, sharpPerps?: string, solana?: string, agentroute?: string, funding?: string, crossarb?: string, feeds?: string }
 * }} [options]
 */
export function createLangChainTools(toolFactory, options = {}) {
  if (typeof toolFactory !== "function") {
    throw new TypeError(
      "createLangChainTools requires a LangChain `tool` factory function (from `@langchain/core/tools`)."
    );
  }
  const schemaHelper = options.schemaHelper ?? ((s) => s);
  const selectedNames = Array.isArray(options.tools)
    ? new Set(options.tools.map(resolveToolName))
    : null;

  const built = [];
  for (const spec of TOOL_SPECS) {
    if (selectedNames && !selectedNames.has(spec.name)) {
      continue;
    }
    const endpoint =
      spec.name === "polymarketPerpsFunding"
        ? options.endpoints?.sharpPerps ?? options.endpoints?.[spec.rail]
        : options.endpoints?.[spec.rail];
    const callOpts = {
      ...(endpoint ? { endpoint } : {}),
      ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
      ...(options.fetchImpl ? { fetchImpl: options.fetchImpl } : {}),
    };
    built.push(
      toolFactory(
        async (args = {}) => JSON.stringify(await dispatchTool(spec.name, args, callOpts)),
        {
          name: spec.name,
          description: spec.description,
          schema: schemaHelper(spec.parameters),
        }
      )
    );
  }
  return built;
}

/**
 * Create an array of runnable DeFi tool definitions (all 15 by default, or filtered via `config.tools`).
 * Each entry exposes `name`, `rail`, `description`, `inputSchema`, `parameters`, and `execute(args)`.
 *
 * @param {{
 *   tools?: string[],
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   endpoints?: {
 *     polymarket?: string,
 *     sharpPerps?: string,
 *     solana?: string,
 *     agentroute?: string,
 *     funding?: string,
 *     crossarb?: string,
 *     feeds?: string,
 *   },
 * }} [config]
 */
export function createDefiTools(config = {}) {
  const selectedNames = Array.isArray(config.tools)
    ? new Set(config.tools.map(resolveToolName))
    : null;

  const built = [];
  for (const spec of TOOL_SPECS) {
    if (selectedNames && !selectedNames.has(spec.name)) {
      continue;
    }
    const endpoint =
      spec.name === "polymarketPerpsFunding"
        ? config.endpoints?.sharpPerps ?? config.endpoints?.[spec.rail]
        : config.endpoints?.[spec.rail];
    const callOpts = {
      ...(endpoint ? { endpoint } : {}),
      ...(config.timeoutMs !== undefined ? { timeoutMs: config.timeoutMs } : {}),
      ...(config.fetchImpl ? { fetchImpl: config.fetchImpl } : {}),
    };
    built.push({
      name: spec.name,
      rail: spec.rail,
      description: spec.description,
      inputSchema: spec.parameters,
      parameters: spec.parameters,
      execute: async (args = {}) => dispatchTool(spec.name, args, callOpts),
    });
  }
  return built;
}

export {
  MCP_PROTOCOL_VERSION,
  SUPPORTED_MCP_PROTOCOL_VERSIONS,
  createMcpRequestHandler,
  runStdioMcpServer,
} from "./mcp.mjs";
