import type { Provider, TaskType } from "@/src/types/workload";

export type ModelTier = "flagship" | "mid-tier" | "smallest";

export interface ModelPricing {
  /** USD per 1 million tokens. Null means the provider does not publish a comparable rate. */
  inputPerMillion: number | null;
  outputPerMillion: number | null;
  cacheWritePerMillion: number | null;
  cacheReadPerMillion: number | null;
  /** Fraction discounted from standard input/output prices; null means unpublished/unsupported. */
  batchDiscount: number | null;
}

export interface ModelEntry {
  provider: Provider;
  model: string;
  name: string;
  tier: ModelTier;
  pricing: ModelPricing;
  /** Heuristic relative quality scores (1-5), not benchmark guarantees. */
  qualityByTaskType: Record<TaskType, number>;
  pricingSource: string;
  pricingNote?: string;
}

const qualityProfiles: Record<ModelTier, Record<TaskType, number>> = {
  flagship: {
    chat: 5,
    code_generation: 5,
    summarization: 5,
    extraction: 5,
    classification: 5,
    customer_support: 5,
    reasoning: 5,
    translation: 5,
    other: 5,
  },
  "mid-tier": {
    chat: 4,
    code_generation: 4,
    summarization: 4,
    extraction: 4,
    classification: 4,
    customer_support: 4,
    reasoning: 4,
    translation: 4,
    other: 4,
  },
  smallest: {
    chat: 3,
    code_generation: 3,
    summarization: 4,
    extraction: 4,
    classification: 4,
    customer_support: 3,
    reasoning: 3,
    translation: 3,
    other: 3,
  },
};

function model(
  provider: Provider,
  modelId: string,
  name: string,
  tier: ModelTier,
  pricing: ModelPricing,
  pricingSource: string,
  pricingNote?: string,
): ModelEntry {
  return {
    provider,
    model: modelId,
    name,
    tier,
    pricing,
    qualityByTaskType: qualityProfiles[tier],
    pricingSource,
    ...(pricingNote ? { pricingNote } : {}),
  };
}

const OPENAI_PRICING = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE_PRICING = "https://aistudio.google.com/docs/pricing";
const MISTRAL_PRICING = "https://docs.mistral.ai/inference/pricing/";
const DEEPSEEK_PRICING = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_MODELS = "https://console.groq.com/docs/models";

export const MODEL_CATALOG: ModelEntry[] = [
  model("openai", "gpt-6.3-astra", "GPT-6.3 Astra", "flagship", {
    inputPerMillion: 8,
    outputPerMillion: 40,
    cacheWritePerMillion: 10,
    cacheReadPerMillion: 0.4,
    batchDiscount: 0.5,
  }, OPENAI_PRICING, "Standard short-context rates; cache-write rate is for 30-minute writes."),
  model("openai", "gpt-6.2-sol", "GPT-6.2 Sol", "mid-tier", {
    inputPerMillion: 2,
    outputPerMillion: 10,
    cacheWritePerMillion: 2.5,
    cacheReadPerMillion: 0.1,
    batchDiscount: 0.5,
  }, OPENAI_PRICING, "Standard short-context rates; cache-write rate is for 30-minute writes."),
  model("openai", "gpt-6-luna", "GPT-6 Luna", "smallest", {
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cacheWritePerMillion: 0.125,
    cacheReadPerMillion: 0.01,
    batchDiscount: 0.5,
  }, OPENAI_PRICING, "Standard short-context rates; cache-write rate is for 30-minute writes."),

  model("anthropic", "claude-fable-5-2", "Claude Fable 5.2", "flagship", {
    inputPerMillion: 8,
    outputPerMillion: 40,
    cacheWritePerMillion: 10,
    cacheReadPerMillion: 0.2,
    batchDiscount: 0.5,
  }, ANTHROPIC_PRICING, "5-minute prompt-cache write price."),
  model("anthropic", "claude-sonnet-5-5", "Claude Sonnet 5.5", "mid-tier", {
    inputPerMillion: 2,
    outputPerMillion: 10,
    cacheWritePerMillion: 2.5,
    cacheReadPerMillion: 0.1,
    batchDiscount: 0.5,
  }, ANTHROPIC_PRICING, "5-minute prompt-cache write price."),
  model("anthropic", "claude-haiku-5-5", "Claude Haiku 5.5", "smallest", {
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cacheWritePerMillion: 0.125,
    cacheReadPerMillion: 0.01,
    batchDiscount: 0.5,
  }, ANTHROPIC_PRICING, "Rates for prompts up to 100,000 tokens; 5-minute cache writes."),

  model("google", "gemini-4-carbon", "Gemini 4 Carbon", "flagship", {
    inputPerMillion: 4,
    outputPerMillion: 20,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.2,
    batchDiscount: 0.5,
  }, GOOGLE_PRICING, "Paid standard tier; published context-caching rate is treated as cached-input pricing; no separate write rate is listed."),
  model("google", "gemini-4-neon", "Gemini 4 Neon", "mid-tier", {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.15,
    batchDiscount: 0.5,
  }, GOOGLE_PRICING, "Paid standard tier; published context-caching rate is treated as cached-input pricing; no separate write rate is listed."),
  model("google", "gemini-4-hydrogen", "Gemini 4 Hydrogen", "smallest", {
    inputPerMillion: 1.5,
    outputPerMillion: 7.5,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.075,
    batchDiscount: 0.5,
  }, GOOGLE_PRICING, "Paid standard tier; published context-caching rate is treated as cached-input pricing; no separate write rate is listed."),

  model("mistral", "mistral-large-4", "Mistral Large 4", "flagship", {
    inputPerMillion: 0.7,
    outputPerMillion: 2.1,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.07,
    batchDiscount: 0.5,
  }, MISTRAL_PRICING, "Global endpoint rates; cache-write price not separately listed."),
  model("mistral", "mistral-small-4", "Mistral Small 4", "mid-tier", {
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cacheWritePerMillion: null,
    cacheReadPerMillion: null,
    batchDiscount: 0.5,
  }, MISTRAL_PRICING, "Global endpoint rates; cache rates not separately listed."),
  model("mistral", "ministral-3-3b", "Ministral 3 (3B)", "smallest", {
    inputPerMillion: 0.1,
    outputPerMillion: 0.1,
    cacheWritePerMillion: null,
    cacheReadPerMillion: null,
    batchDiscount: 0.5,
  }, MISTRAL_PRICING, "Global endpoint rates; cache rates not separately listed."),

  model("deepseek", "deepseek-v4-pro", "DeepSeek V4 Pro", "flagship", {
    inputPerMillion: 1.32,
    outputPerMillion: 3.96,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.044,
    batchDiscount: null,
  }, DEEPSEEK_PRICING, "Peak-hour rates; published cache-hit price. Off-peak rates are lower. Only two current DeepSeek models are listed, so no mid-tier model is included."),
  model("deepseek", "deepseek-flash", "DeepSeek V4.1 Flash", "smallest", {
    inputPerMillion: 0.3,
    outputPerMillion: 1.2,
    cacheWritePerMillion: null,
    cacheReadPerMillion: 0.006,
    batchDiscount: null,
  }, DEEPSEEK_PRICING, "Peak-hour rates; smallest current model. Only two current DeepSeek models are listed, so no mid-tier model is included."),

  model("groq", "llama-3.3-70b-versatile", "Llama 3.3 70B", "flagship", {
    inputPerMillion: null,
    outputPerMillion: null,
    cacheWritePerMillion: null,
    cacheReadPerMillion: null,
    batchDiscount: null,
  }, GROQ_MODELS, "Current model listing marks pricing as contact sales. Only two production Llama models are listed, so no mid-tier model is included."),
  model("groq", "llama-3.1-8b-instant", "Llama 3.1 8B", "smallest", {
    inputPerMillion: null,
    outputPerMillion: null,
    cacheWritePerMillion: null,
    cacheReadPerMillion: null,
    batchDiscount: null,
  }, GROQ_MODELS, "Current model listing marks pricing as contact sales; smallest of the two production Llama models listed."),
];

export const MODEL_PRICING_VERIFIED_AT = "2026-12-15";
