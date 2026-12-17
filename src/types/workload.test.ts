import { describe, expect, it } from "vitest";
import { ExtractedIntakeSchema, WorkloadSchema } from "./workload";

const validWorkload = {
  provider: "openai",
  model: "gpt-6.2-sol",
  monthlyRequests: 1000,
  avgInputTokens: 500,
  avgOutputTokens: 250,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixShare: 0.4,
  asyncBatchShare: 0.2,
};

describe("workload schemas", () => {
  it("accepts multiple validated workload lines and inferred fields", () => {
    const result = ExtractedIntakeSchema.safeParse({
      workloads: [validWorkload, { ...validWorkload, model: "another-model" }],
      inferredFields: ["qualityRequirement", "repeatedPrefixShare"],
    });

    expect(result.success).toBe(true);
  });

  it("rejects shares outside the 0-to-1 range", () => {
    const result = WorkloadSchema.safeParse({
      ...validWorkload,
      asyncBatchShare: 1.1,
    });

    expect(result.success).toBe(false);
  });
});
