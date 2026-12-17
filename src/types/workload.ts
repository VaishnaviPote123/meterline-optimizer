import { z } from "zod";

export const providers = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

export const taskTypes = [
  "chat",
  "code_generation",
  "summarization",
  "extraction",
  "classification",
  "customer_support",
  "reasoning",
  "translation",
  "other",
] as const;

export const qualityRequirements = ["economy", "balanced", "high", "strict"] as const;

export const workloadFields = [
  "provider",
  "model",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "asyncBatchShare",
] as const;

const shareSchema = z.number().min(0).max(1);
const tokenCountSchema = z.number().int().nonnegative();

export const WorkloadSchema = z.object({
  provider: z.enum(providers),
  model: z.string().trim().min(1),
  monthlyRequests: z.number().int().positive(),
  avgInputTokens: tokenCountSchema,
  avgOutputTokens: tokenCountSchema,
  taskType: z.enum(taskTypes),
  qualityRequirement: z.enum(qualityRequirements),
  repeatedPrefixShare: shareSchema,
  asyncBatchShare: shareSchema,
});

export const ExtractedIntakeSchema = z.object({
  workloads: z.array(WorkloadSchema).min(1),
  inferredFields: z.array(z.enum(workloadFields)),
});

export type Provider = (typeof providers)[number];
export type TaskType = (typeof taskTypes)[number];
export type QualityRequirement = (typeof qualityRequirements)[number];
export type WorkloadField = (typeof workloadFields)[number];
export type Workload = z.infer<typeof WorkloadSchema>;
export type ExtractedIntake = z.infer<typeof ExtractedIntakeSchema>;
