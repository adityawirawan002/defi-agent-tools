/**
 * Example: Vercel AI SDK (`ai`) integration with @moni73/defi-agent-tools.
 *
 * Zero-dependency demo (no API keys required):
 *   node examples/vercel-ai-sdk-defi.mjs
 *
 * With Vercel AI SDK (`npm i ai @ai-sdk/openai` + `OPENAI_API_KEY=...`):
 *   OPENAI_API_KEY=sk-... node examples/vercel-ai-sdk-defi.mjs
 */

import { createVercelAiTools } from "../src/index.mjs";

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    const tools = createVercelAiTools({
      tools: ["polymarketTopWhales", "solanaSafeSwapPlan", "agentRouteQuote"],
    });
    console.log("Created Vercel AI SDK tools:", Object.keys(tools));

    const plan = await tools.solanaSafeSwapPlan.execute({
      inputMint: "SOL",
      outputMint: "USDC",
      amountUi: 0.05,
    });
    console.log("solanaSafeSwapPlan(SOL -> USDC, 0.05):", {
      ok: plan.ok,
      nonCustodial: plan.nonCustodial,
      verdict: plan.safety?.verdict ?? plan.riskGate?.verdict,
    });
    return;
  }

  const { generateText, jsonSchema } = await import("ai");
  const { openai } = await import("@ai-sdk/openai");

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
    prompt:
      "Find the top 2 weekly Polymarket whales and quote a 0.05 SOL -> USDC safe swap plan on Solana.",
  });
  console.log(text);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
