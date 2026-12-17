
import { describe, it, expect } from "vitest";
import { calculateWorkloadCost, calculateTotalCost } from "./costEngine";
import type { Workload } from "./schema";

const workload: Workload = {
  provider: "openai",
  model: "gpt-6.3-astra",
  monthlyRequests: 100_000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.3,
  batchEligibleShare: 0.5,
};

describe("Meterline cost engine", () => {
  it("calculates a workload without negative costs", () => {
    const result = calculateWorkloadCost(workload);

    expect(result.breakdown.currentSpend).toBeGreaterThan(0);
    expect(result.breakdown.finalSpend).toBeGreaterThanOrEqual(0);
    expect(result.breakdown.optimizedSpend).toBeGreaterThanOrEqual(0);
  });

  it("applies the Meterline discount after other optimizations", () => {
    const result = calculateWorkloadCost(workload);
    const { optimizedSpend, meterlineSavings, finalSpend } =
      result.breakdown;

    expect(meterlineSavings).toBeCloseTo(optimizedSpend * 0.2);
    expect(finalSpend).toBeCloseTo(optimizedSpend * 0.8);
  });

  it("does not double-count the savings waterfall", () => {
    const result = calculateWorkloadCost(workload);
    const b = result.breakdown;

    expect(
      b.currentSpend -
        b.modelSavings -
        b.cachingSavings -
        b.batchSavings -
        b.routingSavings,
    ).toBeCloseTo(b.optimizedSpend);
  });

  it("aggregates multiple workloads", () => {
    const result = calculateTotalCost([
      workload,
      { ...workload, monthlyRequests: 50_000 },
    ]);

    expect(result.lines).toHaveLength(2);
    expect(result.totals.currentSpend).toBeCloseTo(
      result.lines.reduce(
        (sum, line) => sum + line.breakdown.currentSpend,
        0,
      ),
    );
  });

  it("rejects an empty workload list", () => {
    expect(() => calculateTotalCost([])).toThrow(
      "At least one workload is required.",
    );
  });
});
