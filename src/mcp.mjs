/**
 * Zero-dependency MCP 2025-03-26 / 2024-11-05 Stdio Server & JSON-RPC 2.0 Handler
 * for `@moni73/defi-agent-tools` (15 keyless, non-custodial DeFi & prediction market tools).
 */

import { PACKAGE_VERSION, createDefiTools, resolveToolName } from "./index.mjs";

export const MCP_PROTOCOL_VERSION = "2025-03-26";
export const SUPPORTED_MCP_PROTOCOL_VERSIONS = Object.freeze([
  "2025-03-26",
  "2024-11-05",
]);

const DEFAULT_TOOL_ANNOTATIONS = Object.freeze({
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
});

/**
 * @param {string | number | null} id
 * @param {Record<string, unknown>} result
 */
function rpcOk(id, result) {
  return {
    jsonrpc: "2.0",
    id,
    result,
  };
}

/**
 * @param {string | number | null} id
 * @param {number} code
 * @param {string} message
 * @param {unknown} [data]
 */
function rpcErr(id, code, message, data) {
  const error = { code, message };
  if (data !== undefined) {
    error.data = data;
  }
  return {
    jsonrpc: "2.0",
    id,
    error,
  };
}

/**
 * Create a zero-dependency MCP JSON-RPC 2.0 request handler exposing all 15 DeFi tools
 * (or a filtered subset via `config.tools`).
 *
 * Supports MCP protocol `2025-03-26` and `2024-11-05`:
 * - `initialize`
 * - `notifications/initialized` (no response)
 * - `ping`
 * - `tools/list`
 * - `tools/call`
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
 *   serverName?: string,
 *   serverVersion?: string,
 * }} [config]
 */
export function createMcpRequestHandler(config = {}) {
  const defiTools = createDefiTools(config);
  const serverName =
    typeof config.serverName === "string" && config.serverName.trim()
      ? config.serverName.trim()
      : "defi-agent-tools";
  const serverVersion =
    typeof config.serverVersion === "string" && config.serverVersion.trim()
      ? config.serverVersion.trim()
      : PACKAGE_VERSION;

  const toolByName = new Map();
  const mcpToolList = [];

  for (const tool of defiTools) {
    toolByName.set(tool.name, tool);
    mcpToolList.push({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
      annotations: DEFAULT_TOOL_ANNOTATIONS,
    });
  }

  /**
   * Resolve a tool from the configured MCP toolset (canonical camelCase or snake_case alias).
   * @param {string} rawName
   */
  function lookupTool(rawName) {
    if (toolByName.has(rawName)) {
      return toolByName.get(rawName);
    }
    try {
      const canonical = resolveToolName(rawName);
      if (toolByName.has(canonical)) {
        return toolByName.get(canonical);
      }
    } catch {
      // fall through to null
    }
    return null;
  }

  /**
   * Handle a single JSON-RPC 2.0 message object.
   * Returns a JSON-RPC response object, or `null` for notifications.
   *
   * @param {unknown} message
   * @returns {Promise<Record<string, unknown> | null>}
   */
  async function handleSingle(message) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return rpcErr(null, -32600, "Invalid Request");
    }

    const req = /** @type {Record<string, unknown>} */ (message);
    const hasId = Object.prototype.hasOwnProperty.call(req, "id") && req.id !== undefined;
    const id = hasId ? /** @type {string | number | null} */ (req.id) : null;
    const method = req.method;
    const params = req.params;

    if (typeof method !== "string" || !method.trim()) {
      return rpcErr(id, -32600, "Invalid Request: method must be a non-empty string.");
    }

    if (
      method === "notifications/initialized" ||
      method === "notifications/cancelled" ||
      (method.startsWith("notifications/") && !hasId)
    ) {
      return null;
    }

    if (method === "initialize") {
      const requestedVersion =
        params && typeof params === "object" && !Array.isArray(params)
          ? /** @type {Record<string, unknown>} */ (params).protocolVersion
          : undefined;
      const protocolVersion =
        typeof requestedVersion === "string" &&
        SUPPORTED_MCP_PROTOCOL_VERSIONS.includes(requestedVersion)
          ? requestedVersion
          : MCP_PROTOCOL_VERSION;

      return rpcOk(id, {
        protocolVersion,
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: serverName,
          version: serverVersion,
        },
      });
    }

    if (method === "ping") {
      return rpcOk(id, {});
    }

    if (method === "tools/list") {
      return rpcOk(id, {
        tools: mcpToolList,
      });
    }

    if (method === "tools/call") {
      if (!params || typeof params !== "object" || Array.isArray(params)) {
        return rpcErr(id, -32602, "Invalid params: expected an object with tool name.");
      }
      const callParams = /** @type {Record<string, unknown>} */ (params);
      const rawName = typeof callParams.name === "string" ? callParams.name.trim() : "";
      if (!rawName) {
        return rpcErr(id, -32602, "Invalid params: tool name must be a non-empty string.");
      }

      const tool = lookupTool(rawName);
      if (!tool) {
        return rpcErr(id, -32602, `Unknown tool: ${rawName}`);
      }

      const rawArgs = callParams.arguments;
      /** @type {Record<string, unknown>} */
      let toolArgs = {};
      if (rawArgs === undefined || rawArgs === null) {
        toolArgs = {};
      } else if (typeof rawArgs === "object" && !Array.isArray(rawArgs)) {
        toolArgs = /** @type {Record<string, unknown>} */ (rawArgs);
      } else {
        return rpcErr(
          id,
          -32602,
          `Invalid params: arguments for tool "${tool.name}" must be a JSON object.`
        );
      }

      try {
        const result = await tool.execute(toolArgs);
        const safeResult =
          result !== null && typeof result === "object" && !Array.isArray(result)
            ? result
            : { value: result };
        return rpcOk(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(safeResult, null, 2),
            },
          ],
          structuredContent: safeResult,
          isError: false,
        });
      } catch (err) {
        const messageText = err instanceof Error ? err.message : String(err);
        const errorPayload = {
          ok: false,
          tool: tool.name,
          error: messageText,
        };
        return rpcOk(id, {
          content: [
            {
              type: "text",
              text: JSON.stringify(errorPayload, null, 2),
            },
          ],
          structuredContent: errorPayload,
          isError: true,
        });
      }
    }

    if (!hasId) {
      return null;
    }
    return rpcErr(id, -32601, `Method not found: ${method}`);
  }

  /**
   * Handle a JSON-RPC 2.0 request object or batch array.
   *
   * @param {unknown} message
   * @returns {Promise<Record<string, unknown> | Record<string, unknown>[] | null>}
   */
  return async function handleMcpRequest(message) {
    if (Array.isArray(message)) {
      if (message.length === 0) {
        return rpcErr(null, -32600, "Invalid Request: empty batch.");
      }
      const responses = [];
      for (const item of message) {
        const res = await handleSingle(item);
        if (res !== null) {
          responses.push(res);
        }
      }
      return responses.length > 0 ? responses : null;
    }
    return handleSingle(message);
  };
}

/**
 * Run the newline-delimited JSON-RPC 2.0 MCP server over stdio streams.
 * Also supports legacy `Content-Length:` framed JSON-RPC messages automatically.
 *
 * @param {{
 *   input?: NodeJS.ReadableStream,
 *   output?: NodeJS.WritableStream,
 *   errorOutput?: NodeJS.WritableStream,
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
 *   serverName?: string,
 *   serverVersion?: string,
 * }} [options]
 */
export async function runStdioMcpServer(options = {}) {
  const {
    input = process.stdin,
    output = process.stdout,
    errorOutput = process.stderr,
    ...handlerConfig
  } = options;

  const handleRequest = createMcpRequestHandler(handlerConfig);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  let buffer = "";
  let useContentLength = false;
  let chain = Promise.resolve();

  /** @param {unknown} resp */
  const writeResponse = (resp) => {
    if (!resp) return;
    const payload = JSON.stringify(resp);
    if (useContentLength) {
      const byteLen = encoder.encode(payload).byteLength;
      output.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
    } else {
      output.write(`${payload}\n`);
    }
  };

  /** @param {string} raw */
  const dispatchPayload = async (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      writeResponse(rpcErr(null, -32700, "Parse error"));
      return;
    }
    try {
      const response = await handleRequest(parsed);
      if (response !== null) {
        writeResponse(response);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (errorOutput && typeof errorOutput.write === "function") {
        errorOutput.write(`[defi-agent-tools] internal MCP error: ${msg}\n`);
      }
      const fallbackId =
        parsed && typeof parsed === "object" && !Array.isArray(parsed) && "id" in parsed
          ? parsed.id ?? null
          : null;
      writeResponse(rpcErr(fallbackId, -32603, `Internal error: ${msg}`));
    }
  };

  const processBuffer = () => {
    while (buffer.length > 0) {
      if (buffer.startsWith("Content-Length:") || buffer.startsWith("content-length:")) {
        useContentLength = true;
        const sepIdx = buffer.indexOf("\r\n\r\n");
        if (sepIdx === -1) return;
        const header = buffer.slice(0, sepIdx);
        const match = header.match(/content-length:\s*(\d+)/i);
        if (!match) {
          buffer = buffer.slice(sepIdx + 4);
          continue;
        }
        const len = Number(match[1]);
        const bodyStr = buffer.slice(sepIdx + 4);
        const bodyBytes = encoder.encode(bodyStr);
        if (bodyBytes.byteLength < len) return;
        const payload = decoder.decode(bodyBytes.subarray(0, len));
        buffer = decoder.decode(bodyBytes.subarray(len));
        chain = chain.then(() => dispatchPayload(payload));
      } else {
        const nlIdx = buffer.indexOf("\n");
        if (nlIdx === -1) return;
        const line = buffer.slice(0, nlIdx);
        buffer = buffer.slice(nlIdx + 1);
        if (line.trim()) {
          chain = chain.then(() => dispatchPayload(line));
        }
      }
    }
  };

  return new Promise((resolve, reject) => {
    if (typeof input.setEncoding === "function") {
      input.setEncoding("utf8");
    }
    input.on("data", (chunk) => {
      buffer += typeof chunk === "string" ? chunk : chunk.toString("utf8");
      processBuffer();
    });
    input.on("end", async () => {
      try {
        if (buffer.trim()) {
          const trailing = buffer;
          buffer = "";
          chain = chain.then(() => dispatchPayload(trailing));
        }
        await chain;
        resolve();
      } catch (err) {
        reject(err);
      }
    });
    input.on("error", reject);
  });
}
