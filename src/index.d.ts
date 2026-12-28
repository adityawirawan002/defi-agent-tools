export declare const PACKAGE_VERSION: string;
export declare const DEFAULT_SHARP_MCP_URL: string;
export declare const DEFAULT_SHARP_PERPS_API_URL: string;
export declare const DEFAULT_SWAP_MCP_URL: string;
export declare const DEFAULT_ROUTE_MCP_URL: string;
export declare const DEFAULT_FUNDING_API_URL: string;
export declare const DEFAULT_ARB_API_URL: string;
export declare const DEFAULT_FEED_URLS: Readonly<{
  sharp: string;
  funding: string;
  arb: string;
  yield: string;
  swap: string;
  route: string;
}>;
export declare const POLYMARKET_BUILDER_CODE: string;
export declare const SOLANA_REFERRAL_ACCOUNT: string;

export type FeedSource = "sharp" | "funding" | "arb" | "yield" | "swap" | "route";
export type ToolRail = "polymarket" | "solana" | "agentroute" | "funding" | "crossarb" | "feeds";

export type ToolName =
  | "polymarketWhales"
  | "polymarketTopWhales"
  | "polymarketMirrorWallet"
  | "polymarketUmaDisputes"
  | "polymarketBuildClobV2Order"
  | "solanaRugCheck"
  | "solanaSwapQuote"
  | "solanaSafeSwapPlan"
  | "agentRouteQuote"
  | "agentRouteBridgeQuote"
  | "polymarketPerpsFunding"
  | "perpFundingArb"
  | "polymarketKalshiArb"
  | "getLiveDefiFeed"
  | "getSolanaVerifiedTokens";

export type JsonObject = Record<string, unknown>;

export interface CallOptions {
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface DeFiToolErrorMeta {
  statusCode?: number | null;
  payload?: unknown;
}

export declare class DeFiToolError extends Error {
  statusCode: number | null;
  payload: unknown;
  constructor(message: string, meta?: DeFiToolErrorMeta);
}

export interface PolymarketWhalesParams {
  minUsd?: number;
  min_usd?: number;
  limit?: number;
  query?: string;
}

export interface PolymarketTopWhalesParams {
  timePeriod?: "day" | "week" | "month" | "all";
  time_period?: "day" | "week" | "month" | "all";
  sortBy?: "PNL" | "VOLUME";
  sort_by?: "PNL" | "VOLUME";
  limit?: number;
}

export interface PolymarketMirrorWalletParams {
  address: string;
  limit?: number;
  sortBy?: "CURRENT_VALUE" | "CASHPNL" | "PERCENTPNL" | "SIZE";
  sort_by?: "CURRENT_VALUE" | "CASHPNL" | "PERCENTPNL" | "SIZE";
}

export interface PolymarketUmaDisputesParams {
  status?: "all" | "disputed" | "proposed";
  limit?: number;
  minVolume?: number;
  min_volume?: number;
}

export interface PolymarketBuildClobV2OrderParams {
  price: number;
  tokenId?: string;
  token_id?: string;
  slug?: string;
  conditionId?: string;
  condition_id?: string;
  outcome?: string;
  side?: "BUY" | "SELL";
  usd?: number;
  shares?: number;
  orderType?: "GTC" | "FAK";
  order_type?: "GTC" | "FAK";
  signatureType?: 0 | 1 | 2;
  signature_type?: 0 | 1 | 2;
  maker?: string;
  signer?: string;
}

export interface SolanaRugCheckParams {
  mint: string;
}

export interface SolanaSwapQuoteParams {
  inputMint?: string;
  input_mint?: string;
  outputMint?: string;
  output_mint?: string;
  amount?: string;
  amountUi?: number;
  amount_ui?: number;
  taker?: string;
  slippageBps?: number;
  slippage_bps?: number;
}

export interface SolanaSafeSwapPlanParams {
  inputMint?: string;
  input_mint?: string;
  outputMint?: string;
  output_mint?: string;
  amountUi?: number;
  amount_ui?: number;
  taker?: string;
  slippageBps?: number;
  slippage_bps?: number;
}

export type AgentRouteChain =
  | "base"
  | "arbitrum"
  | "ethereum"
  | "optimism"
  | "polygon"
  | "bsc"
  | "solana";

export interface AgentRouteQuoteParams {
  chain: AgentRouteChain | string;
  tokenIn?: string;
  token_in?: string;
  tokenOut?: string;
  token_out?: string;
  amountIn?: string;
  amount_in?: string;
  amountInRaw?: string;
  amount_in_raw?: string;
  tokenInDecimals?: number;
  token_in_decimals?: number;
  tokenOutDecimals?: number;
  token_out_decimals?: number;
  taker?: string;
  slippageBps?: number;
  slippage_bps?: number;
  provider?: "kyberswap" | "paraswap" | "0x" | "auto";
}

export interface AgentRouteBridgeQuoteParams {
  originChain?: string;
  origin_chain?: string;
  destinationChain?: string;
  destination_chain?: string;
  originCurrency?: string;
  origin_currency?: string;
  destinationCurrency?: string;
  destination_currency?: string;
  amount?: string;
  amountRaw?: string;
  amount_raw?: string;
  originDecimals?: number;
  origin_decimals?: number;
  destinationDecimals?: number;
  destination_decimals?: number;
  user?: string;
  recipient?: string;
  slippageBps?: number;
  slippage_bps?: number;
  provider?: "relay" | "debridge" | "across" | "mayan" | "lifi" | "auto";
}

export interface PolymarketPerpsFundingParams {
  symbol?: string;
  category?: "all" | "pre_ipo" | "commodity" | "equity" | "index" | "crypto" | string;
  sort?: "apr" | "oi" | string;
  limit?: number;
}

export interface PerpFundingArbParams {
  symbol?: string;
  dexOnly?: boolean;
  dex_only?: boolean;
  limit?: number;
}

export interface PolymarketKalshiArbParams {
  limit?: number;
}

export interface GetLiveDefiFeedParams {
  source?: FeedSource | string;
  limit?: number;
}

export interface GetSolanaVerifiedTokensParams {
  symbol?: string;
  limit?: number;
}

export interface JsonSchemaObject {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface ToolSpec {
  readonly name: ToolName;
  readonly rail: ToolRail;
  readonly description: string;
  readonly parameters: JsonSchemaObject;
}

export interface OpenAiToolDefinition {
  readonly type: "function";
  readonly function: {
    readonly name: ToolName;
    readonly description: string;
    readonly parameters: JsonSchemaObject;
  };
}

export interface AnthropicToolDefinition {
  readonly name: ToolName;
  readonly description: string;
  readonly input_schema: JsonSchemaObject;
}

export type SchemaHelper<TSchema = JsonSchemaObject> = (
  schema: JsonSchemaObject
) => TSchema;

export interface AdapterEndpoints {
  polymarket?: string;
  sharpPerps?: string;
  solana?: string;
  agentroute?: string;
  funding?: string;
  crossarb?: string;
  feeds?: string;
}

export interface VercelAiToolsOptions<TSchema = JsonSchemaObject> {
  schemaHelper?: SchemaHelper<TSchema>;
  jsonSchema?: SchemaHelper<TSchema>;
  tools?: Array<ToolName | string>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  endpoints?: AdapterEndpoints;
}

export interface VercelAiToolEntry<TSchema = JsonSchemaObject> {
  description: string;
  parameters: TSchema;
  inputSchema: TSchema;
  execute: (args?: JsonObject) => Promise<JsonObject>;
}

export interface LangChainToolsOptions<TSchema = JsonSchemaObject> {
  schemaHelper?: SchemaHelper<TSchema>;
  tools?: Array<ToolName | string>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  endpoints?: AdapterEndpoints;
}

export type LangChainToolFactory<TTool = unknown, TSchema = JsonSchemaObject> = (
  fn: (args?: JsonObject) => Promise<string>,
  config: { name: ToolName; description: string; schema: TSchema }
) => TTool;

export declare function callMcpTool(
  endpoint: string,
  toolName: string,
  args?: JsonObject,
  options?: Omit<CallOptions, "endpoint">
): Promise<JsonObject>;

export declare function callJsonApi(
  url: string,
  query?: JsonObject,
  options?: Omit<CallOptions, "endpoint">
): Promise<JsonObject>;

export declare function polymarketWhales(
  params?: PolymarketWhalesParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketTopWhales(
  params?: PolymarketTopWhalesParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketMirrorWallet(
  params: string | PolymarketMirrorWalletParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketUmaDisputes(
  params?: PolymarketUmaDisputesParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketBuildClobV2Order(
  params: PolymarketBuildClobV2OrderParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function solanaRugCheck(
  params: string | SolanaRugCheckParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function solanaSwapQuote(
  params: SolanaSwapQuoteParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function solanaSafeSwapPlan(
  params: SolanaSafeSwapPlanParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function agentRouteQuote(
  params: AgentRouteQuoteParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function agentRouteBridgeQuote(
  params: AgentRouteBridgeQuoteParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketPerpsFunding(
  params?: string | PolymarketPerpsFundingParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function perpFundingArb(
  params?: PerpFundingArbParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function polymarketKalshiArb(
  params?: PolymarketKalshiArbParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function getLiveDefiFeed(
  params?: FeedSource | GetLiveDefiFeedParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare function getSolanaVerifiedTokens(
  params?: string | GetSolanaVerifiedTokensParams,
  options?: CallOptions
): Promise<JsonObject>;

export declare const get_live_defi_feed: typeof getLiveDefiFeed;
export declare const get_solana_verified_tokens: typeof getSolanaVerifiedTokens;

export declare const TOOL_SPECS: readonly ToolSpec[];
export declare const OPENAI_TOOLS: readonly OpenAiToolDefinition[];
export declare const ANTHROPIC_TOOLS: readonly AnthropicToolDefinition[];

export declare const TOOL_FUNCTIONS: Readonly<{
  polymarketWhales: typeof polymarketWhales;
  polymarketTopWhales: typeof polymarketTopWhales;
  polymarketMirrorWallet: typeof polymarketMirrorWallet;
  polymarketUmaDisputes: typeof polymarketUmaDisputes;
  polymarketBuildClobV2Order: typeof polymarketBuildClobV2Order;
  solanaRugCheck: typeof solanaRugCheck;
  solanaSwapQuote: typeof solanaSwapQuote;
  solanaSafeSwapPlan: typeof solanaSafeSwapPlan;
  agentRouteQuote: typeof agentRouteQuote;
  agentRouteBridgeQuote: typeof agentRouteBridgeQuote;
  polymarketPerpsFunding: typeof polymarketPerpsFunding;
  perpFundingArb: typeof perpFundingArb;
  polymarketKalshiArb: typeof polymarketKalshiArb;
  getLiveDefiFeed: typeof getLiveDefiFeed;
  getSolanaVerifiedTokens: typeof getSolanaVerifiedTokens;
}>;

export declare function dispatchTool(
  name: ToolName | string,
  args?: JsonObject | string | null,
  options?: CallOptions
): Promise<JsonObject>;

export declare function createVercelAiTools<TSchema = JsonSchemaObject>(
  zodOrSchemaHelper?: SchemaHelper<TSchema> | VercelAiToolsOptions<TSchema>,
  extraOptions?: Omit<VercelAiToolsOptions<TSchema>, "schemaHelper" | "jsonSchema">
): Record<string, VercelAiToolEntry<TSchema>>;

export declare function createLangChainTools<TTool = unknown, TSchema = JsonSchemaObject>(
  toolFactory: LangChainToolFactory<TTool, TSchema>,
  options?: LangChainToolsOptions<TSchema>
): TTool[];

export interface CreateDefiToolsOptions {
  tools?: Array<ToolName | string>;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  endpoints?: AdapterEndpoints;
}

export interface DefiToolEntry {
  name: ToolName;
  rail: ToolRail;
  description: string;
  inputSchema: JsonSchemaObject;
  parameters: JsonSchemaObject;
  execute: (args?: JsonObject) => Promise<JsonObject>;
}

export declare function resolveToolName(name: string): ToolName;

export declare function createDefiTools(
  config?: CreateDefiToolsOptions
): DefiToolEntry[];

export declare const MCP_PROTOCOL_VERSION: "2025-03-26";
export declare const SUPPORTED_MCP_PROTOCOL_VERSIONS: readonly [
  "2025-03-26",
  "2024-11-05"
];

export interface McpServerConfig extends CreateDefiToolsOptions {
  serverName?: string;
  serverVersion?: string;
}

export interface JsonRpcRequest {
  jsonrpc?: "2.0";
  id?: string | number | null;
  method: string;
  params?: JsonObject;
}

export interface JsonRpcSuccessResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result: JsonObject;
}

export interface JsonRpcErrorResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  error: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export type JsonRpcResponse = JsonRpcSuccessResponse | JsonRpcErrorResponse;

export type McpRequestHandler = (
  message: JsonRpcRequest | JsonRpcRequest[] | unknown
) => Promise<JsonRpcResponse | JsonRpcResponse[] | null>;

export declare function createMcpRequestHandler(
  config?: McpServerConfig
): McpRequestHandler;

export interface StdioMcpServerOptions extends McpServerConfig {
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
  errorOutput?: NodeJS.WritableStream;
}

export declare function runStdioMcpServer(
  options?: StdioMcpServerOptions
): Promise<void>;
