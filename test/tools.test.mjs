import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import * as pkg from "../src/index.mjs";
import {
  ANTHROPIC_TOOLS,
  DEFAULT_ARB_API_URL,
  DEFAULT_FEED_URLS,
  DEFAULT_FUNDING_API_URL,
  DEFAULT_ROUTE_MCP_URL,
  DEFAULT_SHARP_MCP_URL,
  DEFAULT_SHARP_PERPS_API_URL,
  DEFAULT_SWAP_MCP_URL,
  DeFiToolError,
  OPENAI_TOOLS,
  PACKAGE_VERSION,
  POLYMARKET_BUILDER_CODE,
  SOLANA_REFERRAL_ACCOUNT,
  TOOL_FUNCTIONS,
  TOOL_SPECS,
  agentRouteBridgeQuote,
  agentRouteQuote,
  createLangChainTools,
  createVercelAiTools,
  dispatchTool,
  getLiveDefiFeed,
  getSolanaVerifiedTokens,
  get_live_defi_feed,
  get_solana_verified_tokens,
  perpFundingArb,
  polymarketBuildClobV2Order,
  polymarketKalshiArb,
  polymarketMirrorWallet,
  polymarketPerpsFunding,
  polymarketTopWhales,
  polymarketUmaDisputes,
  polymarketWhales,
  solanaRugCheck,
  solanaSafeSwapPlan,
  solanaSwapQuote,
} from "../src/index.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SKIP_LIVE = process.env.SKIP_LIVE === "1";

const EXPECTED_TOOLS = [
  "polymarketWhales",
  "polymarketTopWhales",
  "polymarketMirrorWallet",
  "polymarketUmaDisputes",
  "polymarketBuildClobV2Order",
  "solanaRugCheck",
  "solanaSwapQuote",
  "solanaSafeSwapPlan",
  "agentRouteQuote",
  "agentRouteBridgeQuote",
  "polymarketPerpsFunding",
  "perpFundingArb",
  "polymarketKalshiArb",
  "getLiveDefiFeed",
  "getSolanaVerifiedTokens",
];

function makeMockFetch(responder) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = init?.body ? JSON.parse(init.body) : null;
    calls.push({ url, method: init.method, headers: init.headers, body });
    const res = await responder({ url, body, init });
    const status = res.status ?? 200;
    const textPayload = typeof res.text === "string" ? res.text : JSON.stringify(res.json);
    return {
      ok: status >= 200 && status < 300,
      status,
      text: async () => textPayload,
    };
  };
  return { fetchImpl, calls };
}

test("offline: exports exact 15 tools and valid OpenAI/Anthropic schemas", () => {
  assert.equal(PACKAGE_VERSION, "1.3.0");
  assert.equal(DEFAULT_SHARP_PERPS_API_URL, "https://sharp.monis.dpdns.org/api/perps");
  assert.equal(Object.keys(DEFAULT_FEED_URLS).length, 6);
  assert.equal(get_live_defi_feed, getLiveDefiFeed);
  assert.equal(get_solana_verified_tokens, getSolanaVerifiedTokens);
  assert.equal(TOOL_SPECS.length, 15);
  assert.deepEqual(
    TOOL_SPECS.map((s) => s.name),
    EXPECTED_TOOLS
  );
  assert.deepEqual(Object.keys(TOOL_FUNCTIONS), EXPECTED_TOOLS);

  assert.equal(OPENAI_TOOLS.length, 15);
  for (const t of OPENAI_TOOLS) {
    assert.equal(t.type, "function");
    assert.ok(EXPECTED_TOOLS.includes(t.function.name));
    assert.equal(typeof t.function.description, "string");
    assert.equal(t.function.parameters.type, "object");
    assert.equal(t.function.parameters.additionalProperties, false);
  }

  assert.equal(ANTHROPIC_TOOLS.length, 15);
  for (const t of ANTHROPIC_TOOLS) {
    assert.ok(EXPECTED_TOOLS.includes(t.name));
    assert.equal(typeof t.description, "string");
    assert.equal(t.input_schema.type, "object");
    assert.equal(t.input_schema.additionalProperties, false);
  }

  // Verify polymarketPerpsFunding exposes symbol, category, sort, limit across OpenAI, Anthropic, and Vercel AI SDK
  const openaiPerps = OPENAI_TOOLS.find((t) => t.function.name === "polymarketPerpsFunding");
  const anthropicPerps = ANTHROPIC_TOOLS.find((t) => t.name === "polymarketPerpsFunding");
  const vercelPerps = createVercelAiTools({ tools: ["polymarketPerpsFunding"] }).polymarketPerpsFunding;
  for (const schema of [
    openaiPerps.function.parameters,
    anthropicPerps.input_schema,
    vercelPerps.parameters,
    vercelPerps.inputSchema,
  ]) {
    assert.equal(schema.properties.symbol.type, "string");
    assert.deepEqual(schema.properties.sort.enum, ["apr", "oi"]);
    assert.ok(schema.properties.category.enum.includes("pre_ipo"));
    assert.equal(schema.properties.limit.type, "integer");
  }

  // Verify getLiveDefiFeed & getSolanaVerifiedTokens schemas across OpenAI, Anthropic, Vercel AI SDK, and LangChain
  const openaiFeed = OPENAI_TOOLS.find((t) => t.function.name === "getLiveDefiFeed");
  const anthropicFeed = ANTHROPIC_TOOLS.find((t) => t.name === "getLiveDefiFeed");
  const vercelFeed = createVercelAiTools({ tools: ["get_live_defi_feed"] }).getLiveDefiFeed;
  const lcFeed = createLangChainTools((fn, cfg) => ({ fn, ...cfg }), { tools: ["get_live_defi_feed"] })[0];
  for (const schema of [
    openaiFeed.function.parameters,
    anthropicFeed.input_schema,
    vercelFeed.parameters,
    vercelFeed.inputSchema,
    lcFeed.schema,
  ]) {
    assert.deepEqual(schema.properties.source.enum, ["sharp", "funding", "arb", "yield", "swap", "route"]);
    assert.equal(schema.properties.limit.maximum, 50);
  }

  const openaiTokens = OPENAI_TOOLS.find((t) => t.function.name === "getSolanaVerifiedTokens");
  const anthropicTokens = ANTHROPIC_TOOLS.find((t) => t.name === "getSolanaVerifiedTokens");
  assert.equal(openaiTokens.function.parameters.properties.symbol.type, "string");
  assert.equal(anthropicTokens.input_schema.properties.limit.maximum, 50);
});

test("offline: all 10 functions route to correct MCP endpoints & tool names", async () => {
  const { fetchImpl, calls } = makeMockFetch(({ body }) => ({
    json: {
      jsonrpc: "2.0",
      id: 1,
      result: {
        structuredContent: { ok: true, echoed: body.params.name, args: body.params.arguments },
      },
    },
  }));

  const opts = { fetchImpl };
  await polymarketWhales({ minUsd: 5000, limit: 3, query: "btc" }, opts);
  await polymarketTopWhales({ timePeriod: "month", sortBy: "VOLUME", limit: 5 }, opts);
  await polymarketMirrorWallet("0x1111111111111111111111111111111111111111", opts);
  await polymarketUmaDisputes({ status: "disputed", limit: 4, minVolume: 1000 }, opts);
  await polymarketBuildClobV2Order({ price: 0.42, tokenId: "12345", side: "BUY", usd: 25 }, opts);
  await solanaRugCheck("USDC", opts);
  await solanaSwapQuote({ inputMint: "SOL", outputMint: "USDC", amountUi: 0.1 }, opts);
  await solanaSafeSwapPlan({ inputMint: "SOL", outputMint: "JUP", amountUi: 0.25 }, opts);
  await agentRouteQuote({ chain: "base", tokenIn: "ETH", tokenOut: "USDC", amountIn: "0.01" }, opts);
  await agentRouteBridgeQuote(
    {
      originChain: "base",
      destinationChain: "arbitrum",
      originCurrency: "ETH",
      destinationCurrency: "ETH",
      amount: "0.02",
      provider: "across",
    },
    opts
  );

  assert.equal(calls.length, 10);
  const expectedRoutes = [
    [DEFAULT_SHARP_MCP_URL, "sharp_scan_whales"],
    [DEFAULT_SHARP_MCP_URL, "sharp_top_whales"],
    [DEFAULT_SHARP_MCP_URL, "sharp_mirror_wallet"],
    [DEFAULT_SHARP_MCP_URL, "sharp_scan_uma_disputes"],
    [DEFAULT_SHARP_MCP_URL, "sharp_build_clob_v2_order"],
    [DEFAULT_SWAP_MCP_URL, "solana_rug_check"],
    [DEFAULT_SWAP_MCP_URL, "solana_swap_quote"],
    [DEFAULT_SWAP_MCP_URL, "solana_safe_swap_plan"],
    [DEFAULT_ROUTE_MCP_URL, "get_swap_quote"],
    [DEFAULT_ROUTE_MCP_URL, "get_cross_chain_bridge_quote"],
  ];

  for (let i = 0; i < expectedRoutes.length; i++) {
    assert.equal(calls[i].url, expectedRoutes[i][0]);
    assert.equal(calls[i].body.method, "tools/call");
    assert.equal(calls[i].body.params.name, expectedRoutes[i][1]);
  }

  assert.equal(calls[0].body.params.arguments.min_usd, 5000);
  assert.equal(calls[4].body.params.arguments.tokenId, "12345");
  assert.equal(calls[6].body.params.arguments.amountUi, 0.1);
  assert.equal(calls[9].body.params.arguments.originChain, "base");
});

test("offline: 3 new Perps funding & CrossArb REST functions build exact query URLs", async () => {
  const { fetchImpl, calls } = makeMockFetch(({ url }) => ({
    json: { ok: true, echoedUrl: url },
  }));
  const opts = { fetchImpl };

  const r1 = await polymarketPerpsFunding(
    { category: "pre_ipo", sort: "apr", symbol: "OPENAI-USD", limit: 3 },
    opts
  );
  const r2 = await perpFundingArb({ symbol: "BTC", dexOnly: true, limit: 4 }, opts);
  const r3 = await polymarketKalshiArb({ limit: 5 }, opts);
  const r4 = await dispatchTool(
    "perp_funding_arb",
    '{"symbol":"ETH","dex_only":true,"limit":2}',
    opts
  );
  const r5 = await dispatchTool("get_polymarket_perps_funding", { limit: 3 }, opts);
  const r6 = await dispatchTool("polymarket_kalshi_arb", { limit: 2 }, opts);
  const r7 = await polymarketPerpsFunding("  openai-usd  ", opts);
  const r8 = await dispatchTool("polymarket_perps_funding", { symbol: "H100-USD", sort: "oi" }, opts);
  const r9 = await polymarketPerpsFunding(
    { symbol: "BTC-USD" },
    { fetchImpl, endpoint: "https://funding.monis.dpdns.org" }
  );

  assert.equal(calls.length, 9);
  assert.equal(calls[0].method, "GET");
  assert.equal(
    calls[0].url,
    `${DEFAULT_SHARP_PERPS_API_URL}?category=pre_ipo&sort=apr&symbol=OPENAI-USD&limit=3`
  );
  assert.equal(
    calls[1].url,
    `${DEFAULT_FUNDING_API_URL}/api/opportunities?symbol=BTC&dexOnly=true&limit=4`
  );
  assert.equal(calls[2].url, `${DEFAULT_ARB_API_URL}/api/spreads?limit=5`);
  assert.equal(
    calls[3].url,
    `${DEFAULT_FUNDING_API_URL}/api/opportunities?symbol=ETH&dexOnly=true&limit=2`
  );
  assert.equal(calls[4].url, `${DEFAULT_SHARP_PERPS_API_URL}?limit=3`);
  assert.equal(calls[5].url, `${DEFAULT_ARB_API_URL}/api/spreads?limit=2`);
  assert.equal(calls[6].url, `${DEFAULT_SHARP_PERPS_API_URL}?symbol=openai-usd`);
  assert.equal(calls[7].url, `${DEFAULT_SHARP_PERPS_API_URL}?sort=oi&symbol=H100-USD`);
  assert.equal(calls[8].url, "https://funding.monis.dpdns.org/api/polymarket-perps?symbol=BTC-USD");
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, true);
  assert.equal(r4.ok, true);
  assert.equal(r5.ok, true);
  assert.equal(r6.ok, true);
  assert.equal(r7.ok, true);
  assert.equal(r8.ok, true);
  assert.equal(r9.ok, true);

  const apiErr = makeMockFetch(() => ({ status: 200, json: { ok: false, error: "bad filter" } }));
  await assert.rejects(
    () => polymarketPerpsFunding({ limit: 2 }, { fetchImpl: apiErr.fetchImpl }),
    (err) => err instanceof DeFiToolError && /bad filter/.test(err.message)
  );
});

test("offline: dispatchTool supports camelCase, snake_case, JSON strings, and rejects bad input", async () => {
  const { fetchImpl } = makeMockFetch(({ body }) => ({
    json: {
      jsonrpc: "2.0",
      id: 1,
      result: {
        content: [{ type: "text", text: JSON.stringify({ tool: body.params.name, args: body.params.arguments }) }],
      },
    },
  }));

  const r1 = await dispatchTool("solanaRugCheck", '{"mint":"BONK"}', { fetchImpl });
  assert.equal(r1.tool, "solana_rug_check");
  assert.equal(r1.args.mint, "BONK");

  const r2 = await dispatchTool(
    "agentroute_quote",
    { chain: "base", token_in: "ETH", token_out: "USDC", amount_in: "0.05" },
    { fetchImpl }
  );
  assert.equal(r2.tool, "get_swap_quote");
  assert.equal(r2.args.tokenIn, "ETH");
  assert.equal(r2.args.amountIn, "0.05");

  await assert.rejects(() => dispatchTool("nonExistentTool", {}, { fetchImpl }), /Unknown DeFi tool/);
  await assert.rejects(() => dispatchTool("solanaRugCheck", "{bad-json", { fetchImpl }), SyntaxError);
  await assert.rejects(() => dispatchTool("solanaRugCheck", ["not-an-object"], { fetchImpl }), TypeError);
});

test("offline: DeFiToolError surfaces HTTP, JSON-RPC, isError, and invalid JSON errors", async () => {
  const httpErr = makeMockFetch(() => ({ status: 503, text: "upstream unavailable" }));
  await assert.rejects(
    () => polymarketWhales({}, { fetchImpl: httpErr.fetchImpl }),
    (err) => err instanceof DeFiToolError && err.statusCode === 503
  );

  const rpcErr = makeMockFetch(() => ({
    json: { jsonrpc: "2.0", id: 1, error: { code: -32602, message: "Invalid params" } },
  }));
  await assert.rejects(
    () => solanaRugCheck("SOL", { fetchImpl: rpcErr.fetchImpl }),
    (err) => err instanceof DeFiToolError && /Invalid params/.test(err.message)
  );

  const toolErr = makeMockFetch(() => ({
    json: {
      jsonrpc: "2.0",
      id: 1,
      result: { isError: true, structuredContent: { error: "Token not found" } },
    },
  }));
  await assert.rejects(
    () => solanaRugCheck("BADMINT", { fetchImpl: toolErr.fetchImpl }),
    (err) => err instanceof DeFiToolError && /Token not found/.test(err.message)
  );

  const badJson = makeMockFetch(() => ({ status: 200, text: "<html>502</html>" }));
  await assert.rejects(
    () => agentRouteQuote({ chain: "base", tokenIn: "ETH", tokenOut: "USDC" }, { fetchImpl: badJson.fetchImpl }),
    (err) => err instanceof DeFiToolError && /Invalid JSON/.test(err.message)
  );
});

test("offline: createVercelAiTools and createLangChainTools adapt schemas and execute cleanly", async () => {
  const { fetchImpl } = makeMockFetch(({ body }) => ({
    json: {
      jsonrpc: "2.0",
      id: 1,
      result: { structuredContent: { ok: true, mcpTool: body.params.name } },
    },
  }));

  const customHelper = (schema) => ({ wrapped: true, jsonSchema: schema });
  const vercelTools = createVercelAiTools(customHelper, {
    tools: ["polymarketWhales", "solanaRugCheck"],
    fetchImpl,
  });
  assert.deepEqual(Object.keys(vercelTools), ["polymarketWhales", "solanaRugCheck"]);
  assert.equal(vercelTools.solanaRugCheck.parameters.wrapped, true);
  assert.equal(vercelTools.solanaRugCheck.inputSchema.wrapped, true);

  const out = await vercelTools.solanaRugCheck.execute({ mint: "USDC" });
  assert.deepEqual(out, { ok: true, mcpTool: "solana_rug_check" });

  const defaultVercel = createVercelAiTools();
  assert.equal(Object.keys(defaultVercel).length, 15);
  assert.equal(defaultVercel.agentRouteQuote.parameters.type, "object");
  assert.equal(defaultVercel.polymarketPerpsFunding.parameters.type, "object");
  assert.equal(defaultVercel.perpFundingArb.parameters.type, "object");
  assert.equal(defaultVercel.polymarketKalshiArb.parameters.type, "object");
  assert.equal(defaultVercel.getLiveDefiFeed.parameters.type, "object");
  assert.equal(defaultVercel.getSolanaVerifiedTokens.parameters.type, "object");

  const allLcTools = createLangChainTools((fn, cfg) => ({ fn, ...cfg }));
  assert.equal(allLcTools.length, 15);

  const lcTools = createLangChainTools((fn, cfg) => ({ fn, ...cfg }), {
    tools: ["agentRouteBridgeQuote"],
    fetchImpl,
  });
  assert.equal(lcTools.length, 1);
  assert.equal(lcTools[0].name, "agentRouteBridgeQuote");
  const lcJson = await lcTools[0].fn({
    originChain: "base",
    destinationChain: "arbitrum",
    originCurrency: "ETH",
    destinationCurrency: "ETH",
    amount: "0.01",
  });
  assert.equal(JSON.parse(lcJson).mcpTool, "get_cross_chain_bridge_quote");
});

test("offline: getLiveDefiFeed and getSolanaVerifiedTokens parse JSON Feed 1.1 & filter accurately", async () => {
  const mockSwapFeed = {
    version: "https://jsonfeed.org/version/1.1",
    title: "moni swap — Curated Verified Solana SPL Tokens",
    home_page_url: "https://swap.monis.dpdns.org/",
    feed_url: "https://swap.monis.dpdns.org/feed.json",
    items: [
      {
        id: "https://swap.monis.dpdns.org/token/So11111111111111111111111111111111111111112",
        url: "https://swap.monis.dpdns.org/token/So11111111111111111111111111111111111111112",
        title: "SOL (Solana) — Solana Pre-Swap Rug-Shield & Jupiter Ultra V2",
        content_text: "SOL verified shield",
        date_published: "2026-12-26T00:00:00.000Z",
        tags: ["solana", "rug-shield", "sol", "blue-chip"],
        _moni: {
          symbol: "SOL",
          name: "Solana",
          mint: "So11111111111111111111111111111111111111112",
          decimals: 9,
          blueChip: true,
          nonCustodial: true,
          feeBps: 50,
        },
      },
      {
        id: "https://swap.monis.dpdns.org/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        url: "https://swap.monis.dpdns.org/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
        title: "JUP (Jupiter) — Solana Pre-Swap Rug-Shield & Jupiter Ultra V2",
        content_text: "JUP verified shield",
        date_published: "2026-12-26T00:00:00.000Z",
        tags: ["solana", "rug-shield", "jup"],
        _moni: {
          symbol: "JUP",
          name: "Jupiter",
          mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
          decimals: 6,
          blueChip: false,
          nonCustodial: true,
          feeBps: 50,
        },
      },
    ],
  };

  const { fetchImpl, calls } = makeMockFetch(({ url }) => {
    if (url === DEFAULT_FEED_URLS.swap) {
      return { json: mockSwapFeed };
    }
    return {
      json: {
        version: "https://jsonfeed.org/version/1.1",
        title: "Sharp Live Feed",
        home_page_url: "https://sharp.monis.dpdns.org/",
        feed_url: url,
        items: [
          {
            id: "sharp:1",
            title: "Whale BUY",
            url: "https://sharp.monis.dpdns.org/whale/0x1",
            summary: "Fallback summary text",
            date_published: "2026-12-26T00:00:00.000Z",
            tags: ["polymarket", "whales"],
          },
          {
            id: "sharp:2",
            title: "Whale SELL",
            url: "https://sharp.monis.dpdns.org/whale/0x2",
            content_text: "Explicit content text",
            date_published: "2026-12-26T00:01:00.000Z",
            tags: ["polymarket"],
          },
        ],
      },
    };
  });

  const sharp = await getLiveDefiFeed({ source: "sharp", limit: 1 }, { fetchImpl });
  assert.equal(sharp.ok, true);
  assert.equal(sharp.title, "Sharp Live Feed");
  assert.equal(sharp.home_page_url, "https://sharp.monis.dpdns.org/");
  assert.equal(sharp.feed_url, DEFAULT_FEED_URLS.sharp);
  assert.equal(sharp.item_count, 1);
  assert.equal(sharp.items.length, 1);
  assert.equal(sharp.items[0].content_text, "Fallback summary text");
  assert.deepEqual(sharp.items[0].tags, ["polymarket", "whales"]);

  const swapDispatched = await dispatchTool("get_live_defi_feed", '{"source":"swap","limit":2}', { fetchImpl });
  assert.equal(swapDispatched.item_count, 2);
  assert.equal(swapDispatched.feed_url, DEFAULT_FEED_URLS.swap);

  const jupOnly = await getSolanaVerifiedTokens({ symbol: "jup" }, { fetchImpl });
  assert.equal(jupOnly.ok, true);
  assert.equal(jupOnly.token_count, 1);
  assert.equal(jupOnly.tokens[0].symbol, "JUP");
  assert.equal(jupOnly.tokens[0].mint, "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN");
  assert.equal(jupOnly.tokens[0].safety_verdict, "VERIFIED_LIVE_SHIELD");
  assert.equal(
    jupOnly.tokens[0].execution_url,
    "https://swap.monis.dpdns.org/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
  );

  const solDispatched = await dispatchTool("get_solana_verified_tokens", { symbol: "SOL", limit: 5 }, { fetchImpl });
  assert.equal(solDispatched.token_count, 1);
  assert.equal(solDispatched.tokens[0].safety_verdict, "BLUE_CHIP_VERIFIED");
  assert.equal(calls.length, 4);

  await assert.rejects(() => getLiveDefiFeed({ source: "invalid_feed" }, { fetchImpl }), TypeError);
  await assert.rejects(() => getLiveDefiFeed({ source: "sharp", limit: 0 }, { fetchImpl }), TypeError);
});

test("offline: src/index.d.ts syntax sanity and complete runtime export coverage", () => {
  const dtsPath = resolve(__dirname, "../src/index.d.ts");
  const dts = readFileSync(dtsPath, "utf8");

  // Balanced delimiters check
  let braces = 0;
  let parens = 0;
  for (const ch of dts) {
    if (ch === "{") braces++;
    if (ch === "}") braces--;
    if (ch === "(") parens++;
    if (ch === ")") parens--;
    assert.ok(braces >= 0 && parens >= 0, "Unbalanced delimiters in index.d.ts");
  }
  assert.equal(braces, 0, "Unclosed brace in index.d.ts");
  assert.equal(parens, 0, "Unclosed paren in index.d.ts");

  // Every runtime export from src/index.mjs must be declared in src/index.d.ts
  for (const exportName of Object.keys(pkg)) {
    const re = new RegExp(`export\\s+declare\\s+(?:const|function|class)\\s+${exportName}\\b`);
    assert.match(dts, re, `Missing TypeScript declaration for runtime export "${exportName}"`);
  }
});

test("live: Polymarket CLOB V2 (sharp.monis.dpdns.org) smoke tests", { skip: SKIP_LIVE }, async () => {
  const whales = await polymarketWhales({ limit: 2 });
  const items = whales.whales ?? whales.signals ?? [];
  assert.ok(Array.isArray(items), "Expected whales/signals array");

  const top = await polymarketTopWhales({ timePeriod: "week", sortBy: "PNL", limit: 2 });
  assert.ok(Array.isArray(top.whales) && top.whales.length > 0, "Expected non-empty top whales");
  const whaleAddr = top.whales[0].address;

  const mirrored = await polymarketMirrorWallet({ address: whaleAddr, limit: 2 });
  assert.equal(mirrored.ok, true);
  assert.equal(mirrored.builder?.builderCode, POLYMARKET_BUILDER_CODE);

  const disputes = await polymarketUmaDisputes({ status: "all", limit: 2 });
  assert.ok("opportunities" in disputes, "Expected opportunities in UMA disputes response");

  const tokenId = items.find((i) => i?.tokenId)?.tokenId;
  if (tokenId) {
    const order = await polymarketBuildClobV2Order({
      price: 0.45,
      tokenId: String(tokenId),
      side: "BUY",
      usd: 10,
    });
    assert.equal(order.nonCustodial, true);
    assert.equal(order.order?.builder, POLYMARKET_BUILDER_CODE);
  }
});

test("live: Solana Rug-Shield + Jupiter Ultra V2 (swap.monis.dpdns.org) smoke tests", { skip: SKIP_LIVE }, async () => {
  const rug = await solanaRugCheck("USDC");
  assert.ok(["SAFE", "CAUTION", "DANGER", "HIGH_RISK"].includes(rug.verdict));
  assert.equal(typeof rug.score, "number");

  const quote = await solanaSwapQuote({ inputMint: "SOL", outputMint: "USDC", amountUi: 0.05 });
  assert.ok(quote.outAmount || quote.quote, "Expected swap quote output");

  const plan = await solanaSafeSwapPlan({ inputMint: "SOL", outputMint: "USDC", amountUi: 0.05 });
  assert.equal(plan.ok, true);
  assert.equal(plan.nonCustodial, true);
  assert.ok("riskGate" in plan);
  const referral =
    plan.quote?.referralAccount ??
    plan.referral?.account ??
    plan.quote?.moni?.referral;
  if (typeof referral === "string") {
    assert.equal(referral, SOLANA_REFERRAL_ACCOUNT);
  }
});

test("live: 59-Chain AgentRoute (route.monis.dpdns.org) smoke tests", { skip: SKIP_LIVE }, async () => {
  const swapQuote = await agentRouteQuote({
    chain: "base",
    tokenIn: "ETH",
    tokenOut: "USDC",
    amountIn: "0.01",
  });
  assert.equal(swapQuote.ok, true);
  assert.ok(swapQuote.amountOut, "Expected amountOut in AgentRoute quote");

  const bridgeQuote = await agentRouteBridgeQuote({
    originChain: "base",
    destinationChain: "arbitrum",
    originCurrency: "ETH",
    destinationCurrency: "ETH",
    amount: "0.01",
    provider: "across",
  });
  assert.equal(bridgeQuote.ok, true);
  assert.equal(bridgeQuote.originChain, "base");
  assert.equal(bridgeQuote.destinationChain, "arbitrum");
});

test("live: Polymarket Perps Funding, 8-Venue Perp Arb & Poly vs Kalshi CrossArb smoke tests", { skip: SKIP_LIVE }, async () => {
  const perps = await polymarketPerpsFunding({ category: "pre_ipo", sort: "apr", limit: 3 });
  assert.equal(perps.ok, true);
  assert.equal(perps.service, "sharp");
  assert.equal(perps.venue, "polymarket_perps");
  assert.ok(Array.isArray(perps.markets) && perps.markets.length > 0, "Expected Polymarket Perps markets");
  assert.ok(typeof perps.totalMarkets === "number" && perps.totalMarkets >= 50);

  const openaiPerp = await polymarketPerpsFunding({ symbol: "OPENAI-USD" });
  assert.equal(openaiPerp.ok, true);
  assert.equal(openaiPerp.service, "sharp");
  assert.equal(openaiPerp.symbol, "OPENAI-USD");
  assert.ok(Array.isArray(openaiPerp.markets) && openaiPerp.markets.length === 1);
  assert.equal(openaiPerp.markets[0].symbol, "OPENAI-USD");

  const openaiLower = await dispatchTool("polymarket_perps_funding", { symbol: "openai-usd" });
  assert.equal(openaiLower.ok, true);
  assert.equal(openaiLower.markets?.[0]?.symbol, "OPENAI-USD");

  const fundingArb = await perpFundingArb({ dexOnly: true, limit: 3 });
  assert.equal(fundingArb.ok, true);
  assert.ok(Array.isArray(fundingArb.activeVenues) && fundingArb.activeVenues.length >= 6);
  assert.ok(Array.isArray(fundingArb.opportunities) && fundingArb.opportunities.length > 0);

  const spreads = await polymarketKalshiArb({ limit: 3 });
  assert.equal(spreads.ok, true);
  assert.equal(spreads.service, "crossarb");
  assert.ok(Array.isArray(spreads.opportunities) && spreads.opportunities.length > 0);
});

test("live: getLiveDefiFeed (sharp & swap) and getSolanaVerifiedTokens smoke tests", { skip: SKIP_LIVE }, async () => {
  const sharpFeed = await getLiveDefiFeed({ source: "sharp", limit: 5 });
  assert.equal(sharpFeed.ok, true);
  assert.equal(sharpFeed.feed_url, DEFAULT_FEED_URLS.sharp);
  assert.ok(sharpFeed.title.length > 0);
  assert.ok(sharpFeed.home_page_url.startsWith("https://sharp.monis.dpdns.org"));
  assert.ok(sharpFeed.item_count > 0 && sharpFeed.item_count <= 5);
  assert.equal(sharpFeed.items.length, sharpFeed.item_count);
  assert.ok(sharpFeed.items[0].id && sharpFeed.items[0].title && sharpFeed.items[0].url);
  assert.ok(Array.isArray(sharpFeed.items[0].tags));

  const swapFeed = await dispatchTool("get_live_defi_feed", { source: "swap", limit: 4 });
  assert.equal(swapFeed.ok, true);
  assert.equal(swapFeed.feed_url, DEFAULT_FEED_URLS.swap);
  assert.equal(swapFeed.item_count, 4);

  const allTokens = await getSolanaVerifiedTokens({ limit: 10 });
  assert.equal(allTokens.ok, true);
  assert.ok(allTokens.total_verified >= 40);
  assert.equal(allTokens.token_count, 10);
  assert.ok(allTokens.tokens[0].mint.length >= 32);
  assert.ok(["BLUE_CHIP_VERIFIED", "VERIFIED_LIVE_SHIELD"].includes(allTokens.tokens[0].safety_verdict));
  assert.equal(
    allTokens.tokens[0].execution_url,
    `https://swap.monis.dpdns.org/token/${allTokens.tokens[0].mint}`
  );

  const jup = await dispatchTool("get_solana_verified_tokens", { symbol: "JUP" });
  assert.equal(jup.ok, true);
  assert.equal(jup.token_count, 1);
  assert.equal(jup.tokens[0].symbol, "JUP");
  assert.equal(
    jup.tokens[0].execution_url,
    "https://swap.monis.dpdns.org/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
  );
});
