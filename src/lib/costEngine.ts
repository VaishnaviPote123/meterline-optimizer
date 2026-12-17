
import type {
  Workload,
  TaskType,
  QualityRequirement,
} from "@/src/lib/schema";

import {
  MODEL_CATALOG,
  type ModelEntry,
} from "@/src/data/models";

const METERLINE_DISCOUNT = 0.20;

// Explicit assumptions; these are configurable, not provider guarantees.
const CACHE_WRITE_SHARE = 0.10;

const QUALITY_THRESHOLDS: Record<QualityRequirement, number> = {
  "must stay frontier": 5,
  "good enough is fine": 3,
  "cheapest that works": 1,
};

export interface CostBreakdown {
  currentSpend: number;
  targetModelSpend: number;
  modelSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  optimizedSpend: number;
  meterlineSavings: number;
  finalSpend: number;
}

export interface WorkloadCostResult {
  workload: Workload;
  selectedModel: string;
  selectedProvider: string;
  routedModel: string | null;
  routingShare: number;
  breakdown: CostBreakdown;
}

export interface CostSummary {
  lines: WorkloadCostResult[];
  totals: CostBreakdown;
  assumptions: string[];
}

interface ModelSpend {
  standardSpend: number;
  cachedSpend: number;
  batchedSpend: number;
}

const LEGACY_TASK_MAP: Record<TaskType, keyof ModelEntry["qualityByTaskType"]> = {
  chat: "chat",
  classification_extraction: "classification",
  summarisation: "summarization",
  code_generation: "code_generation",
  rag_qa: "chat",
  agentic_multi_step: "reasoning",
};

function getQuality(model: ModelEntry, task: TaskType): number {
  return model.qualityByTaskType[LEGACY_TASK_MAP[task]];
}

function hasUsablePricing(model: ModelEntry): boolean {
  return (
    model.pricing.inputPerMillion !== null &&
    model.pricing.outputPerMillion !== null
  );
}

function getModel(provider: string, modelId: string): ModelEntry {
  const found = MODEL_CATALOG.find(
    (item) => item.provider === provider && item.model === modelId,
  );

  if (!found) {
    throw new Error(`Model not found in catalog: ${provider}/${modelId}`);
  }

  if (!hasUsablePricing(found)) {
    throw new Error(
      `Pricing is unavailable for ${provider}/${modelId}. Add verified input and output prices first.`,
    );
  }

  return found;
}

function calculateSpend(
  workload: Workload,
  model: ModelEntry,
): ModelSpend {
  const pricing = model.pricing;

  if (!hasUsablePricing(model)) {
    throw new Error(`Missing input/output pricing for ${model.model}`);
  }

  const inputTokens =
    workload.monthlyRequests * workload.avgInputTokens;

  const outputTokens =
    workload.monthlyRequests * workload.avgOutputTokens;

  const inputRate = pricing.inputPerMillion!;
  const outputRate = pricing.outputPerMillion!;

  const standardInputCost = (inputTokens / 1_000_000) * inputRate;
  const outputCost = (outputTokens / 1_000_000) * outputRate;

  const standardSpend = standardInputCost + outputCost;

  // Cache only the repeated input prefix.
  const repeatedTokens =
    inputTokens * workload.repeatedPrefixShare;

  const normalTokens = inputTokens - repeatedTokens;

  let cachedInputCost = standardInputCost;

  if (
    repeatedTokens > 0 &&
    pricing.cacheReadPerMillion !== null
  ) {
    let writeShare = 0;
    let readShare = 1;

    if (pricing.cacheWritePerMillion !== null) {
      writeShare = CACHE_WRITE_SHARE;
      readShare = 1 - CACHE_WRITE_SHARE;
    }

    const writeTokens = repeatedTokens * writeShare;
    const readTokens = repeatedTokens * readShare;

    cachedInputCost =
      (normalTokens / 1_000_000) * inputRate +
      (writeTokens / 1_000_000) * pricing.cacheWritePerMillion! +
      (readTokens / 1_000_000) * pricing.cacheReadPerMillion;
  }

  const cachedSpend = cachedInputCost + outputCost;

  // Batch applies only to standard, non-cached input and output traffic.
  let batchedSpend = cachedSpend;

  if (pricing.batchDiscount !== null) {
    const eligibleShare = workload.batchEligibleShare;

    const eligibleStandardCost =
      ((normalTokens / 1_000_000) * inputRate +
        outputCost) *
      eligibleShare;

    batchedSpend =
      cachedSpend -
      eligibleStandardCost * pricing.batchDiscount;
  }

  return {
    standardSpend,
    cachedSpend,
    batchedSpend,
  };
}

function findCheapestModel(
  workload: Workload,
): ModelEntry {
  const minimumQuality =
    QUALITY_THRESHOLDS[workload.qualityRequirement];

  const candidates = MODEL_CATALOG.filter(
    (model) =>
      hasUsablePricing(model) &&
      getQuality(model, workload.taskType) >= minimumQuality,
  );

  if (candidates.length === 0) {
    throw new Error(
      `No priced model meets the quality requirement for ${workload.taskType}.`,
    );
  }

  return candidates.reduce((cheapest, candidate) => {
    const candidateCost = calculateSpend(workload, candidate).standardSpend;
    const cheapestCost = calculateSpend(workload, cheapest).standardSpend;

    return candidateCost < cheapestCost ? candidate : cheapest;
  });
}

function getRoutingShare(task: TaskType): number {
  switch (task) {
    case "chat":
    case "rag_qa":
      return 0.40;

    case "classification_extraction":
      return 0.70;

    default:
      return 0;
  }
}

function findSmallestModel(
  workload: Workload,
  provider: ModelEntry["provider"],
): ModelEntry | null {
  const minimumQuality =
    QUALITY_THRESHOLDS[workload.qualityRequirement];

  const candidates = MODEL_CATALOG.filter(
    (model) =>
      model.provider === provider &&
      model.tier === "smallest" &&
      hasUsablePricing(model) &&
      getQuality(model, workload.taskType) >= minimumQuality,
  );

  if (candidates.length === 0) return null;

  return candidates.reduce((cheapest, candidate) => {
    const candidateCost = calculateSpend(workload, candidate).batchedSpend;
    const cheapestCost = calculateSpend(workload, cheapest).batchedSpend;

    return candidateCost < cheapestCost ? candidate : cheapest;
  });
}

function emptyTotals(): CostBreakdown {
  return {
    currentSpend: 0,
    targetModelSpend: 0,
    modelSavings: 0,
    cachingSavings: 0,
    batchSavings: 0,
    routingSavings: 0,
    optimizedSpend: 0,
    meterlineSavings: 0,
    finalSpend: 0,
  };
}

export function calculateWorkloadCost(
  workload: Workload,
): WorkloadCostResult {
  const currentModel = getModel(workload.provider, workload.model);
  const targetModel = findCheapestModel(workload);

  const current = calculateSpend(workload, currentModel);
  const target = calculateSpend(workload, targetModel);

  const modelSavings = Math.max(
    0,
    current.standardSpend - target.standardSpend,
  );

  const cachingSavings = Math.max(
    0,
    target.standardSpend - target.cachedSpend,
  );

  const batchSavings = Math.max(
    0,
    target.cachedSpend - target.batchedSpend,
  );

  let routingSavings = 0;
  let routedModel: string | null = null;

  const routingShare = getRoutingShare(workload.taskType);
  const smallest = findSmallestModel(workload, targetModel.provider);

  if (smallest && routingShare > 0) {
    const smallSpend = calculateSpend(workload, smallest).batchedSpend;

    if (smallSpend < target.batchedSpend) {
      routingSavings =
        (target.batchedSpend - smallSpend) * routingShare;
      routedModel = smallest.model;
    }
  }

  const optimizedSpend = Math.max(
    0,
    target.batchedSpend - routingSavings,
  );

  const meterlineSavings = optimizedSpend * METERLINE_DISCOUNT;
  const finalSpend = optimizedSpend - meterlineSavings;

  return {
    workload,
    selectedModel: targetModel.model,
    selectedProvider: targetModel.provider,
    routedModel,
    routingShare: routedModel ? routingShare : 0,
    breakdown: {
      currentSpend: current.standardSpend,
      targetModelSpend: target.standardSpend,
      modelSavings,
      cachingSavings,
      batchSavings,
      routingSavings,
      optimizedSpend,
      meterlineSavings,
      finalSpend,
    },
  };
}

export function calculateTotalCost(
  workloads: Workload[],
): CostSummary {
  if (workloads.length === 0) {
    throw new Error("At least one workload is required.");
  }

  const lines = workloads.map(calculateWorkloadCost);
  const totals = emptyTotals();

  for (const line of lines) {
    for (const key of Object.keys(totals) as (keyof CostBreakdown)[]) {
      totals[key] += line.breakdown[key];
    }
  }

  return {
    lines,
    totals,
    assumptions: [
      "All prices are USD per one million tokens.",
      "Model selection uses the lowest standard token cost among models meeting the quality threshold.",
      "Quality scores are heuristic catalog scores, not benchmark guarantees.",
      "10% of repeated-prefix tokens are assumed to be cache writes when both cache rates are available; the remaining 90% are cache reads.",
      "If only a cache-read rate is available, all repeated-prefix tokens are treated as cache reads.",
      "Batch discounts apply only to eligible non-cached input and output traffic.",
      "Routing applies to 40% of chat/RAG traffic and 70% of classification/extraction traffic when the smallest model meets the quality threshold and is cheaper.",
      "Meterline charges 20% less than the remaining optimized spend.",
      "Catalog prices and model identifiers must be verified against official provider pricing before using results commercially.",
    ],
  };
}
