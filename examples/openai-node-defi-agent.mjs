/**
 * Example: OpenAI Node SDK function calling with @moni73/defi-agent-tools.
 *
 * Run offline/live dispatch demo without OPENAI_API_KEY:
 *   node examples/openai-node-defi-agent.mjs
 *
 * Or with OpenAI Node SDK (`npm i openai` + `OPENAI_API_KEY=...`):
 *   OPENAI_API_KEY=sk-... node examples/openai-node-defi-agent.mjs
 */

import { OPENAI_TOOLS, dispatchTool } from "../src/index.mjs";

async function main() {
  console.log(`Loaded ${OPENAI_TOOLS.length} OpenAI DeFi tool definitions.`);

  if (!process.env.OPENAI_API_KEY) {
    console.log("OPENAI_API_KEY not set — running direct non-custodial tool dispatch demo...\n");

    const rug = await dispatchTool("solanaRugCheck", JSON.stringify({ mint: "USDC" }));
    console.log("solanaRugCheck(USDC):", {
      verdict: rug.verdict,
      score: rug.score,
      symbol: rug.symbol,
    });

    const bridge = await dispatchTool("agentRouteBridgeQuote", {
      originChain: "base",
      destinationChain: "arbitrum",
      originCurrency: "ETH",
      destinationCurrency: "ETH",
      amount: "0.01",
      provider: "across",
    });
    console.log("agentRouteBridgeQuote(base->arbitrum):", {
      ok: bridge.ok,
      provider: bridge.provider,
      amountOut: bridge.amountOut ?? bridge.outputAmount,
    });
    return;
  }

  const { default: OpenAI } = await import("openai");
  const client = new OpenAI();

  const messages = [
    {
      role: "system",
      content:
        "You are a non-custodial DeFi analyst. Audit Solana tokens before quoting swaps and never ask for private keys.",
    },
    {
      role: "user",
      content:
        "Check top 3 weekly Polymarket whales and verify if USDC on Solana is safe for a 0.1 SOL swap.",
    },
  ];

  const first = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages,
    tools: OPENAI_TOOLS,
  });

  const msg = first.choices[0].message;
  if (!msg.tool_calls?.length) {
    console.log(msg.content);
    return;
  }

  messages.push(msg);
  for (const call of msg.tool_calls) {
    const result = await dispatchTool(call.function.name, call.function.arguments);
    messages.push({
      role: "tool",
      tool_call_id: call.id,
      content: JSON.stringify(result),
    });
  }

  const finalResp = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    messages,
    tools: OPENAI_TOOLS,
  });
  console.log(finalResp.choices[0].message.content);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
