// Model gateway routing (agent.md section 7, decisions D-016, D-017, D-050).
//
// No AI provider is connected (D-050), so getConfiguredProviders() returns an empty list and
// every routing request reports "no_provider_configured". The routing rules are implemented
// and tested so a provider can be added later without changing business workflows.

export type DataClass = "public" | "internal" | "confidential" | "restricted";

export type ModelInfo = {
  id: string;
  providerId: string;
  reasoning: 1 | 2 | 3;
  contextTokens: number;
  costPerMillionTokensMicros: number;
  modalities: Array<"text" | "image" | "audio">;
};

export type ProviderInfo = {
  id: string;
  available: boolean;
  /** Data classes this provider is approved to process. */
  approvedDataClasses: DataClass[];
  models: ModelInfo[];
};

export type RouteRequest = {
  reasoning: 1 | 2 | 3;
  estimatedTokens: number;
  dataClass: DataClass;
  modality: "text" | "image" | "audio";
  remainingBudgetMicros: number;
};

export type RouteDecision =
  | { ok: true; model: ModelInfo; fallbacks: ModelInfo[]; estimatedCostMicros: number }
  | { ok: false; reason: "no_provider_configured" | "data_not_permitted" | "no_suitable_model" | "budget_exceeded" };

export function estimateCost(model: ModelInfo, tokens: number): number {
  return Math.ceil((model.costPerMillionTokensMicros * tokens) / 1_000_000);
}

export function routeModel(request: RouteRequest, providers: ProviderInfo[]): RouteDecision {
  if (providers.length === 0) return { ok: false, reason: "no_provider_configured" };

  const permitted = providers.filter((provider) => provider.available && provider.approvedDataClasses.includes(request.dataClass));
  if (permitted.length === 0) return { ok: false, reason: "data_not_permitted" };

  const suitable = permitted
    .flatMap((provider) => provider.models)
    .filter((model) => model.reasoning >= request.reasoning)
    .filter((model) => model.contextTokens >= request.estimatedTokens)
    .filter((model) => model.modalities.includes(request.modality))
    // Cheapest capable model first, then the closest reasoning level.
    .sort((a, b) => a.costPerMillionTokensMicros - b.costPerMillionTokensMicros || a.reasoning - b.reasoning);

  if (suitable.length === 0) return { ok: false, reason: "no_suitable_model" };

  const affordable = suitable.filter((model) => estimateCost(model, request.estimatedTokens) <= request.remainingBudgetMicros);
  const [first, ...rest] = affordable;
  if (first === undefined) return { ok: false, reason: "budget_exceeded" };
  return { ok: true, model: first, fallbacks: rest, estimatedCostMicros: estimateCost(first, request.estimatedTokens) };
}

/** Providers available to this deployment. None are configured (decision D-050). */
export function getConfiguredProviders(): ProviderInfo[] {
  return [];
}

export function aiStatus(): { connected: boolean; message: string } {
  const providers = getConfiguredProviders();
  return providers.length === 0
    ? {
        connected: false,
        message:
          "Loopless uses no hosted AI service. Built-in agents run on the Loopless server. For free-form work, connect Kiro CLI on your own computer under Local Kiro.",
      }
    : { connected: true, message: `${providers.length} AI provider(s) connected.` };
}
