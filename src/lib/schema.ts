
import { z } from "zod";

// Supported LLM providers
export const providers = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

// Supported workload task types
export const taskTypes = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
] as const;

// Quality requirements
export const qualityRequirements = [
  "must stay frontier",
  "good enough is fine",
  "cheapest that works",
] as const;

// Shared validation
const shareSchema = z.number().min(0).max(1);
const tokenSchema = z.number().int().nonnegative();

// Individual workload schema
export const WorkloadSchema = z.object({
  provider: z.enum(providers),
  model: z.string().trim().min(1),

  monthlyRequests: z.number().int().nonnegative(),
  avgInputTokens: tokenSchema,
  avgOutputTokens: tokenSchema,

  taskType: z.enum(taskTypes),
  qualityRequirement: z.enum(qualityRequirements),

  repeatedPrefixShare: shareSchema,
  batchEligibleShare: shareSchema,
});

// Multiple workload lines
export const WorkloadArraySchema = z
  .array(WorkloadSchema)
  .min(1);

// Model pricing schema
export const ModelPricingSchema = z.object({
  inputPerMillion: z.number().nonnegative().nullable(),
  outputPerMillion: z.number().nonnegative().nullable(),
  cacheWritePerMillion: z.number().nonnegative().nullable(),
  cacheReadPerMillion: z.number().nonnegative().nullable(),
  batchDiscount: shareSchema.nullable(),
});

// TypeScript types
export type Provider = (typeof providers)[number];

export type TaskType = (typeof taskTypes)[number];

export type QualityRequirement =
  (typeof qualityRequirements)[number];

export type Workload = z.infer<typeof WorkloadSchema>;

export type ModelPricing = z.infer<typeof ModelPricingSchema>;
