import { describe, expect, it } from "vitest";
import { MODEL_CATALOG } from "./models";

describe("model catalog pricing", () => {
  it("treats Gemini context-caching rates as cached input, not cache writes", () => {
    const geminiCarbon = MODEL_CATALOG.find(
      (entry) => entry.model === "gemini-4-carbon",
    );

    expect(geminiCarbon?.pricing.cacheReadPerMillion).toBe(0.2);
    expect(geminiCarbon?.pricing.cacheWritePerMillion).toBeNull();
  });

  it("leaves Groq Llama prices unset when its public listing requires sales contact", () => {
    const groqLlamaModels = MODEL_CATALOG.filter(
      (entry) => entry.provider === "groq",
    );

    expect(groqLlamaModels).toHaveLength(2);
    expect(
      groqLlamaModels.every(
        ({ pricing }) =>
          pricing.inputPerMillion === null &&
          pricing.outputPerMillion === null,
      ),
    ).toBe(true);
  });
});
