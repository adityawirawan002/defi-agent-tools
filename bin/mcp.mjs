#!/usr/bin/env node
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { PACKAGE_VERSION, TOOL_SPECS } from "../src/index.mjs";
import { runStdioMcpServer } from "../src/mcp.mjs";

if (typeof setDefaultAutoSelectFamilyAttemptTimeout === "function") {
  try {
    setDefaultAutoSelectFamilyAttemptTimeout(5000);
  } catch {
    // Ignore on older Node.js runtimes
  }
}

function printHelp() {
  const toolNames = TOOL_SPECS.map((t) => t.name).join(", ");
  process.stdout.write(
    [
      `@moni73/defi-agent-tools v${PACKAGE_VERSION} — 15-Tool Non-Custodial DeFi & Prediction Market MCP Server`,
      "",
      "Usage:",
      "  defi-agent-tools              Start stdio MCP server (JSON-RPC 2.0, MCP 2025-03-26 / 2024-11-05)",
      "  defi-agent-tools --version    Print package version",
      "  defi-agent-tools --help       Print this help message",
      "",
      "Quickstart:",
      "  npx -y @moni73/defi-agent-tools",
      "",
      `Tools (${TOOL_SPECS.length}):`,
      `  ${toolNames}`,
      "",
      "Zero API keys, zero private keys, 100% non-custodial.",
      "Docs & Live Playground: https://adityawirawan002.github.io/defi-agent-tools/",
      "",
    ].join("\n")
  );
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--version") || args.includes("-v")) {
    process.stdout.write(`@moni73/defi-agent-tools v${PACKAGE_VERSION}\n`);
    return;
  }
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }
  if (args.length === 0 || (args.length === 1 && (args[0] === "mcp" || args[0] === "stdio"))) {
    await runStdioMcpServer();
    return;
  }

  process.stderr.write(
    `Unknown argument(s): ${args.join(" ")}\nRun 'defi-agent-tools --help' for usage.\n`
  );
  process.exit(1);
}

main().catch((err) => {
  const detail = err instanceof Error ? err.message : String(err);
  process.stderr.write(`defi-agent-tools MCP server error: ${detail}\n`);
  process.exit(1);
});
