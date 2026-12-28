# `@moni73/defi-agent-tools`

[![Live Tool Playground](https://img.shields.io/badge/Live%20Playground-GitHub%20Pages-00d395?style=for-the-badge)](https://adityawirawan002.github.io/defi-agent-tools/)

Zero-dependency ESM + TypeScript AI-agent toolpack & **built-in 15-tool stdio MCP server** (`io.github.adityawirawan002/defi-agent-tools`) for **non-custodial DeFi & prediction market execution** across **Claude Desktop, Cursor, Windsurf, Vercel AI SDK, OpenAI Node SDK, Anthropic SDK, and LangChain.js**.

**Interactive Browser Playground (test all 15 live tools + 6× JSON Feed 1.1 live tester with zero setup):** [https://adityawirawan002.github.io/defi-agent-tools/](https://adityawirawan002.github.io/defi-agent-tools/)

- **Zero runtime dependencies** — pure native ESM (`fetch` + JSON-RPC / JSON REST) with full `.d.ts` TypeScript declarations.
- **Zero API keys, zero KYC, zero custody** — private keys never enter this library or its backing Cloudflare Workers.
- **15 live, typed tools** across 6 production Cloudflare Worker rails & live JSON Feed 1.1 endpoints:
  - **Polymarket CLOB V2 (`sharp.monis.dpdns.org`)** — whale trades, profitable whale leaderboard, wallet position mirror, UMA Optimistic Oracle disputes, unsigned EIP-712 CLOB V2 order builder.
  - **Polymarket Perps (89 Markets) & 8-Venue FundingRadar (`sharp.monis.dpdns.org/api/perps` & `funding.monis.dpdns.org`)** — live Polymarket Perpetual 1h funding APR & OI across 89 markets with case-insensitive `symbol`, `category`, `sort` (`apr`|`oi`), and `limit` filtering (`pre_ipo` e.g. [OPENAI-USD](https://sharp.monis.dpdns.org/perps/OPENAI-USD), `commodity`/GPU e.g. [H100-USD](https://sharp.monis.dpdns.org/perps/H100-USD), `equity`, `index`, `crypto` e.g. [BTC-USD](https://sharp.monis.dpdns.org/perps/BTC-USD)), plus 8-venue perp funding-rate arbitrage (Hyperliquid, Binance, Bybit, Lighter, dYdX v4, Aster, Gate.io, Polymarket Perps).
  - **Polymarket vs Kalshi CrossArb (`arb.monis.dpdns.org`)** — live cross-venue prediction market arbitrage & spread divergences with exact Kalshi fee net edge.
  - **Solana Rug-Shield + Jupiter Ultra V2 (`swap.monis.dpdns.org`)** — on-chain SPL/Token-2022 rug check, curated verified Solana SPL token directory (`getSolanaVerifiedTokens`), Jupiter Ultra V2 swap quotes, atomic pre-trade safe swap plans.
  - **59-Chain AgentRoute (`route.monis.dpdns.org`)** — single-chain EVM/Solana DEX quotes & 59-chain cross-chain bridge quotes (Relay, Across, deBridge DLN, LI.FI, Mayan Swift).
  - **6× Live JSON Feed 1.1 Syndication (`getLiveDefiFeed`)** — unified JSON Feed 1.1 reader for `sharp`, `funding`, `arb`, `yield`, `swap`, and `route`.

---

## 1-Command MCP Quickstart (15 Tools, Zero API Keys)

Run all 15 DeFi tools directly over stdio MCP (`2025-03-26` / `2024-11-05`):

```bash
npx -y @moni73/defi-agent-tools
```

Add to **Claude Desktop**, **Cursor**, or **Windsurf** (`mcpServers` config):

```json
{
  "mcpServers": {
    "defi-agent-tools": {
      "command": "npx",
      "args": ["-y", "@moni73/defi-agent-tools"]
    }
  }
}
```

Also usable programmatically in Node/Edge via `createMcpRequestHandler(config)` and `createDefiTools(config)`.

---

## Install

```bash
npm i @moni73/defi-agent-tools
```

Requires Node.js `>=18.17` (built-in `fetch`) or any modern edge runtime (Cloudflare Workers, Deno, Bun).

---

## Quick Start

### 1. Direct ESM / TypeScript (Zero Dependencies)

```ts
import {
  polymarketTopWhales,
  polymarketPerpsFunding,
  perpFundingArb,
  polymarketKalshiArb,
  getLiveDefiFeed,
  getSolanaVerifiedTokens,
  solanaSafeSwapPlan,
  agentRouteBridgeQuote,
} from "@moni73/defi-agent-tools";

const whales = await polymarketTopWhales({ timePeriod: "week", limit: 5 });
const perps = await polymarketPerpsFunding({ category: "pre_ipo", sort: "apr", limit: 5 });
const openaiPerp = await polymarketPerpsFunding({ symbol: "OPENAI-USD" });
const fundingArbs = await perpFundingArb({ dexOnly: true, limit: 5 });
const polyKalshi = await polymarketKalshiArb({ limit: 5 });
const sharpFeed = await getLiveDefiFeed({ source: "sharp", limit: 5 });
const jupToken = await getSolanaVerifiedTokens({ symbol: "JUP" });
const plan = await solanaSafeSwapPlan({
  inputMint: "SOL",
  outputMint: "USDC",
  amountUi: 0.25,
});
const bridge = await agentRouteBridgeQuote({
  originChain: "base",
  destinationChain: "arbitrum",
  originCurrency: "ETH",
  destinationCurrency: "ETH",
  amount: "0.05",
  provider: "auto",
});
```

### 2. Vercel AI SDK (`ai`)

```ts
import { generateText, jsonSchema } from "ai";
import { openai } from "@ai-sdk/openai";
import { createVercelAiTools } from "@moni73/defi-agent-tools";

const tools = createVercelAiTools(jsonSchema, {
  tools: [
    "polymarketTopWhales",
    "polymarketUmaDisputes",
    "solanaSafeSwapPlan",
    "agentRouteBridgeQuote",
  ],
});

const { text } = await generateText({
  model: openai("gpt-4.1-mini"),
  tools,
  maxSteps: 4,
  prompt: "Check top 3 weekly Polymarket whales and audit a 0.1 SOL -> USDC swap.",
});
```

### 3. OpenAI Node SDK

```ts
import OpenAI from "openai";
import { OPENAI_TOOLS, dispatchTool } from "@moni73/defi-agent-tools";

const client = new OpenAI();
const resp = await client.chat.completions.create({
  model: "gpt-4.1-mini",
  messages: [{ role: "user", content: "Audit USDC on Solana before quoting a swap." }],
  tools: OPENAI_TOOLS,
});

for (const call of resp.choices[0].message.tool_calls ?? []) {
  const result = await dispatchTool(call.function.name, call.function.arguments);
  console.log(call.function.name, result);
}
```

### 4. Anthropic SDK (`@anthropic-ai/sdk`)

```ts
import Anthropic from "@anthropic-ai/sdk";
import { ANTHROPIC_TOOLS, dispatchTool } from "@moni73/defi-agent-tools";

const anthropic = new Anthropic();
const msg = await anthropic.messages.create({
  model: "claude-sonnet-4-5",
  max_tokens: 1024,
  tools: ANTHROPIC_TOOLS,
  messages: [{ role: "user", content: "Scan active Polymarket UMA disputes." }],
});

for (const block of msg.content) {
  if (block.type === "tool_use") {
    const result = await dispatchTool(block.name, block.input);
    console.log(block.name, result);
  }
}
```

### 5. LangChain.js (`@langchain/core/tools`)

```ts
import { tool } from "@langchain/core/tools";
import { createLangChainTools } from "@moni73/defi-agent-tools";

const tools = createLangChainTools(tool, {
  tools: ["polymarketWhales", "solanaRugCheck", "agentRouteQuote"],
});
```

---

## Tool Catalog (15 Functions)

| Function | Backing Rail | Purpose |
|---|---|---|
| `polymarketWhales` | Sharp (`sharp.monis.dpdns.org`) | Live Polymarket whale prints ranked by conviction score |
| `polymarketTopWhales` | Sharp (`sharp.monis.dpdns.org`) | Daily/weekly/monthly/all-time profitable whale leaderboard |
| `polymarketMirrorWallet` | Sharp (`sharp.monis.dpdns.org`) | Live open positions & CLOB V2 mirror parameters for any `0x` wallet |
| `polymarketUmaDisputes` | Sharp (`sharp.monis.dpdns.org`) | Active UMA Optimistic Oracle disputes & 2h challenge windows |
| `polymarketBuildClobV2Order` | Sharp (`sharp.monis.dpdns.org`) | Unsigned EIP-712 CLOB V2 order payload for local signing |
| `polymarketPerpsFunding` | Sharp Perps (`sharp.monis.dpdns.org/api/perps`) | Live 89-market Polymarket Perps 1h funding APR & OI with case-insensitive `symbol`, `category`, `sort` (`apr`\|`oi`), and `limit` |
| `perpFundingArb` | FundingRadar (`funding.monis.dpdns.org`) | 8-venue perp funding-rate arbitrage (Hyperliquid, Binance, Bybit, Lighter, dYdX, Aster, Gate, Polymarket Perps) |
| `polymarketKalshiArb` | CrossArb (`arb.monis.dpdns.org`) | Cross-venue Polymarket vs Kalshi (+ Limitless Base) prediction market spreads & net arbs |
| `solanaRugCheck` | moni-swap (`swap.monis.dpdns.org`) | On-chain SPL/Token-2022 authority + DexScreener Rug-Shield audit |
| `solanaSwapQuote` | moni-swap (`swap.monis.dpdns.org`) | Jupiter Ultra V2 swap quote + optional unsigned base64 tx |
| `solanaSafeSwapPlan` | moni-swap (`swap.monis.dpdns.org`) | Atomic Rug-Shield check + Jupiter Ultra V2 swap plan |
| `agentRouteQuote` | AgentRoute (`route.monis.dpdns.org`) | Single-chain EVM/Solana DEX quote (KyberSwap, ParaSwap, 0x, Jupiter) |
| `agentRouteBridgeQuote` | AgentRoute (`route.monis.dpdns.org`) | 59-chain cross-chain bridge quote (Relay, Across, deBridge, LI.FI, Mayan) |
| `getLiveDefiFeed` (`get_live_defi_feed`) | 6× JSON Feed 1.1 (`{sharp,funding,arb,yield,swap,route}.monis.dpdns.org/feed.json`) | Live JSON Feed 1.1 syndication across all 6 Moni DeFi flagships (`source`, `limit` 1–50) |
| `getSolanaVerifiedTokens` (`get_solana_verified_tokens`) | moni-swap (`swap.monis.dpdns.org/feed.json`) | Curated verified Solana SPL tokens with mint address, Rug-Shield safety verdict, and direct `/token/<mint>` execution URL |

`dispatchTool(name, args)` accepts both camelCase (`polymarketWhales`) and snake_case (`polymarket_whales`) tool names, plus JSON strings or plain objects. Starting in `v1.3.1`, every tool response is enriched additively with 1-click non-custodial execution deep links (`quickTradeUrl`, `copyWhaleUrl`, `perpsTradeUrl`, `swapUrl`, `tokenPageUrl`, `executeUrl`, `corridorUrl`, `tradePolymarketUrl`, `scannerUrl`, `terminalUrl`, `simulatorUrl`, `bridgeUrl`).

---

## Transparent Non-Custodial Fee Disclosure

All data scans, whale feeds, UMA dispute lookups, Rug-Shield checks, swap/bridge quotes, and unsigned order builds are **100% free**. Protocol-native integrator fees apply **only** when a user signs and executes an on-chain order or swap in their own wallet:

| Rail | Executed Trade Fee | On-Chain Identifier | Live Web Terminal |
|---|---|---|---|
| **Polymarket CLOB V2 (Sharp)** | **15 bps taker / 5 bps maker** | Builder code `0xa5fb30003b1d2a747f6bfe19a75976b0ef9641641d351e20ee205c81adad1a88` | [sharp.monis.dpdns.org](https://sharp.monis.dpdns.org) |
| **Solana Rug-Shield + Jupiter Ultra V2** | **50 bps gross / 40 bps net** | Jupiter Referral PDA `6Cso17UYVR6cJ83B7uudT8wpsLbrC5ithq3xuJyDs3VV` | [swap.monis.dpdns.org](https://swap.monis.dpdns.org) |
| **59-Chain AgentRoute Swap & Bridge** | **20–40 bps** | Protocol-native integrator fee (Relay/Across/deBridge/LI.FI/KyberSwap/ParaSwap/0x) | [route.monis.dpdns.org](https://route.monis.dpdns.org) |

---

## Ecosystem & Twin Packages

- **Python Twin (`v0.4.1`, Zero-Dep, OpenAI Agents / LangChain / CrewAI)**: [github.com/adityawirawan002/defi-agent-tools-py](https://github.com/adityawirawan002/defi-agent-tools-py)
- **Live Data Flagships**:
  - [Polymarket Perps: OPENAI-USD](https://sharp.monis.dpdns.org/perps/OPENAI-USD) &middot; [H100-USD](https://sharp.monis.dpdns.org/perps/H100-USD)
  - [8-Venue Funding Radar: BTC](https://funding.monis.dpdns.org/funding/BTC)
  - [AgentRoute Bridge: Base → Polygon](https://route.monis.dpdns.org/bridge/base-to-polygon)
  - [Solana Rug-Shield Audit: JUP](https://swap.monis.dpdns.org/token/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)
- **Starters & Monitors**:
  - [polymarket-clob-v2-starter](https://adityawirawan002.github.io/polymarket-clob-v2-starter/)
  - [solana-token-rug-monitor](https://github.com/adityawirawan002/solana-token-rug-monitor)
- **Hugging Face Spaces (7) & Open Datasets (2)**:
  - [Whale Radar](https://huggingface.co/spaces/Moni73/polymarket-whale-radar) &middot; [Solana Rug-Shield](https://huggingface.co/spaces/Moni73/solana-rug-shield-swap) &middot; [59-Chain AgentRoute](https://huggingface.co/spaces/Moni73/agentroute-crosschain-swap) &middot; [Poly-Kalshi Arb](https://huggingface.co/spaces/Moni73/polymarket-kalshi-arb-scanner) &middot; [Funding & Yield](https://huggingface.co/spaces/Moni73/defi-funding-yield-radar) &middot; [CLOB V2 Playground](https://huggingface.co/spaces/Moni73/polymarket-clob-v2-playground) &middot; [15-Tool AI Playground](https://huggingface.co/spaces/Moni73/defi-agent-tools-playground)
  - Open Datasets: [Moni73/polymarket-whale-uma-perps-snapshot](https://huggingface.co/datasets/Moni73/polymarket-whale-uma-perps-snapshot) &middot; [Moni73/solana-rug-safety-and-defi-funding-snapshot](https://huggingface.co/datasets/Moni73/solana-rug-safety-and-defi-funding-snapshot)
- **Official MCP Registry Servers**:
  - `io.github.adityawirawan002/defi-agent-tools` (`npx -y @moni73/defi-agent-tools`) — all 15 non-custodial DeFi tools over stdio MCP
  - `io.github.adityawirawan002/sharp-polymarket` (`npx @moni73/sharp-poly-cli@1.4.2`) — `https://sharp.monis.dpdns.org/mcp`
  - `io.github.adityawirawan002/solana-rug-swap` (`npx @moni73/solana-rug-swap-mcp@1.0.2`) — `https://swap.monis.dpdns.org/mcp`
  - `io.github.adityawirawan002/agentroute` (`npx @moni73/swap-widget@1.1.0`) — `https://route.monis.dpdns.org/mcp`
- **Browser Extensions (MV3, Firefox & Chrome)**:
  - [solana-rug-shield-extension](https://github.com/adityawirawan002/solana-rug-shield-extension)
  - [sharp-polymarket-overlay](https://github.com/adityawirawan002/sharp-polymarket-overlay)

---

## Tests & Examples

```bash
# Run offline unit tests + live read-only smoke tests across all 3 Cloudflare Workers
npm test

# Offline unit tests only
SKIP_LIVE=1 npm test

# Run runnable zero-dependency examples
node examples/openai-node-defi-agent.mjs
node examples/vercel-ai-sdk-defi.mjs
```

## License

MIT — see [LICENSE](./LICENSE).
