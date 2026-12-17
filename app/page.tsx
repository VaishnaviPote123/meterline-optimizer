
"use client";

import { useMemo, useState } from "react";
import {
  MODEL_CATALOG,
  type ModelEntry,
} from "@/src/data/models";
import {
  providers,
  taskTypes,
  qualityRequirements,
  type Workload,
  type Provider,
  type TaskType,
  type QualityRequirement,
} from "@/src/lib/schema";
import { calculateTotalCost } from "@/src/lib/costEngine";

const availableModels = MODEL_CATALOG.filter(
  (model) =>
    model.pricing.inputPerMillion !== null &&
    model.pricing.outputPerMillion !== null
);

const initialWorkload: Workload = {
  provider: "openai",
  model: "gpt-6.3-astra",
  monthlyRequests: 100000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good enough is fine",
  repeatedPrefixShare: 0.3,
  batchEligibleShare: 0.5,
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const percent = (value: number) =>
  `${(value * 100).toFixed(1)}%`;

function modelsFor(provider: Provider): ModelEntry[] {
  return availableModels.filter((model) => model.provider === provider);
}

export default function Home() {
  const [workloads, setWorkloads] = useState<Workload[]>([
    { ...initialWorkload },
  ]);

  const summary = useMemo(() => {
    try {
      return {
        result: calculateTotalCost(workloads),
        error: null,
      };
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : "Unable to calculate costs.",
      };
    }
  }, [workloads]);

  const totals = summary.result?.totals;
  const savingsRate =
    totals && totals.currentSpend > 0
      ? (1 - totals.finalSpend / totals.currentSpend) * 100
      : 0;

  function updateWorkload<K extends keyof Workload>(
    index: number,
    field: K,
    value: Workload[K]
  ) {
    setWorkloads((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function changeProvider(index: number, provider: Provider) {
    const firstModel = modelsFor(provider)[0];

    setWorkloads((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              provider,
              model: firstModel?.model ?? "",
            }
          : item
      )
    );
  }

  function addWorkload() {
    const firstProvider = providers.find(
      (provider) => modelsFor(provider).length > 0
    );

    if (!firstProvider) return;

    setWorkloads((current) => [
      ...current,
      {
        ...initialWorkload,
        provider: firstProvider,
        model: modelsFor(firstProvider)[0].model,
      },
    ]);
  }

  function removeWorkload(index: number) {
    setWorkloads((current) => current.filter((_, i) => i !== index));
  }

  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div>
            <div className="text-2xl font-black tracking-tight text-indigo-700">
              METERLINE<span className="text-slate-400">.</span>
            </div>
            <p className="text-xs text-slate-500">
              LLM COST OPTIMIZATION PLATFORM
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            COST ENGINE MVP
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8">
        <section>
          <p className="text-sm font-semibold text-indigo-600">
            OVERVIEW
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            LLM Cost Optimizer
          </h1>
          <p className="mt-2 text-slate-500">
            Understand your AI spending and estimate savings from model
            selection, caching, batch processing and intelligent routing.
          </p>
        </section>

        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Demo pricing:</strong> The current model catalog contains
          unverified model identifiers and prices. All calculated savings
          are illustrative until official provider pricing is verified.
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label="Current monthly spend"
            value={money(totals?.currentSpend ?? 0)}
            note="Before optimization"
          />
          <Metric
            label="Optimized spend"
            value={money(totals?.optimizedSpend ?? 0)}
            note="Before Meterline discount"
          />
          <Metric
            label="Meterline discount"
            value={money(totals?.meterlineSavings ?? 0)}
            note="20% of optimized spend"
          />
          <Metric
            label="Estimated total savings"
            value={money(
              (totals?.currentSpend ?? 0) - (totals?.finalSpend ?? 0)
            )}
            note={`${savingsRate.toFixed(1)}% reduction`}
            highlight
          />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Workload configuration</h2>
              <p className="mt-1 text-sm text-slate-500">
                Add the workloads you want to analyze.
              </p>
            </div>
            <button
              onClick={addWorkload}
              className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + Add workload
            </button>
          </div>

          <div className="mt-6 space-y-6">
            {workloads.map((workload, index) => {
              const providerModels = modelsFor(workload.provider);

              return (
                <div
                  key={index}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-semibold">
                      Workload {index + 1}
                    </h3>
                    <button
                      onClick={() => removeWorkload(index)}
                      disabled={workloads.length === 1}
                      className="text-sm font-medium text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label="Provider">
                      <select
                        value={workload.provider}
                        onChange={(event) =>
                          changeProvider(index, event.target.value as Provider)
                        }
                        className="control"
                      >
                        {providers.map((provider) => (
                          <option
                            key={provider}
                            value={provider}
                            disabled={modelsFor(provider).length === 0}
                          >
                            {provider.toUpperCase()}
                            {modelsFor(provider).length === 0
                              ? " (pricing unavailable)"
                              : ""}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Current model">
                      <select
                        value={workload.model}
                        onChange={(event) =>
                          updateWorkload(index, "model", event.target.value)
                        }
                        className="control"
                      >
                        {providerModels.map((model) => (
                          <option key={model.model} value={model.model}>
                            {model.name}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Task type">
                      <select
                        value={workload.taskType}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "taskType",
                            event.target.value as TaskType
                          )
                        }
                        className="control"
                      >
                        {taskTypes.map((task) => (
                          <option key={task} value={task}>
                            {task.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Monthly requests">
                      <input
                        className="control"
                        type="number"
                        min="1"
                        value={workload.monthlyRequests}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "monthlyRequests",
                            Math.max(1, Number(event.target.value))
                          )
                        }
                      />
                    </Field>

                    <Field label="Average input tokens / request">
                      <input
                        className="control"
                        type="number"
                        min="0"
                        value={workload.avgInputTokens}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "avgInputTokens",
                            Math.max(0, Number(event.target.value))
                          )
                        }
                      />
                    </Field>

                    <Field label="Average output tokens / request">
                      <input
                        className="control"
                        type="number"
                        min="0"
                        value={workload.avgOutputTokens}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "avgOutputTokens",
                            Math.max(0, Number(event.target.value))
                          )
                        }
                      />
                    </Field>

                    <Field label="Quality requirement">
                      <select
                        value={workload.qualityRequirement}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "qualityRequirement",
                            event.target.value as QualityRequirement
                          )
                        }
                        className="control"
                      >
                        {qualityRequirements.map((quality) => (
                          <option key={quality} value={quality}>
                            {quality}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label={`Repeated prefix share (${percent(workload.repeatedPrefixShare)})`}>
                      <input
                        className="w-full accent-indigo-600"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={workload.repeatedPrefixShare}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "repeatedPrefixShare",
                            Number(event.target.value)
                          )
                        }
                      />
                    </Field>

                    <Field label={`Batch eligible share (${percent(workload.batchEligibleShare)})`}>
                      <input
                        className="w-full accent-indigo-600"
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={workload.batchEligibleShare}
                        onChange={(event) =>
                          updateWorkload(
                            index,
                            "batchEligibleShare",
                            Number(event.target.value)
                          )
                        }
                      />
                    </Field>
                  </div>

                  {summary.result?.lines[index] && (
                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-4 text-sm">
                      <span>
                        Current:{" "}
                        <strong>
                          {money(summary.result.lines[index].breakdown.currentSpend)}
                        </strong>
                      </span>
                      <span>
                        Selected model:{" "}
                        <strong>
                          {summary.result.lines[index].selectedModel}
                        </strong>
                      </span>
                      <span>
                        Final estimate:{" "}
                        <strong className="text-indigo-700">
                          {money(summary.result.lines[index].breakdown.finalSpend)}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Savings breakdown</h2>
            <p className="mt-1 text-sm text-slate-500">
              Estimated monthly savings at each optimization stage.
            </p>
            <div className="mt-5 space-y-4">
              <Breakdown label="Model downgrade" value={totals?.modelSavings ?? 0} />
              <Breakdown label="Prompt caching" value={totals?.cachingSavings ?? 0} />
              <Breakdown label="Batch processing" value={totals?.batchSavings ?? 0} />
              <Breakdown label="Intelligent routing" value={totals?.routingSavings ?? 0} />
              <Breakdown label="Meterline discount" value={totals?.meterlineSavings ?? 0} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Cost comparison</h2>
            <p className="mt-1 text-sm text-slate-500">
              Monthly estimated spend.
            </p>
            <div className="mt-6 space-y-5">
              <CostBar
                label="Current spend"
                value={totals?.currentSpend ?? 0}
                maximum={Math.max(totals?.currentSpend ?? 0, 1)}
              />
              <CostBar
                label="After optimization"
                value={totals?.optimizedSpend ?? 0}
                maximum={Math.max(totals?.currentSpend ?? 0, 1)}
              />
              <CostBar
                label="After Meterline discount"
                value={totals?.finalSpend ?? 0}
                maximum={Math.max(totals?.currentSpend ?? 0, 1)}
              />
            </div>
          </div>
        </section>

        {summary.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <strong>Calculation error:</strong> {summary.error}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">Calculation assumptions</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
            {(summary.result?.assumptions ?? []).map((assumption) => (
              <li key={assumption}>{assumption}</li>
            ))}
          </ul>
        </section>

        <footer className="pb-6 text-center text-xs text-slate-400">
          Meterline · LLM Cost Optimization · MVP
        </footer>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  note,
  highlight = false,
}: {
  label: string;
  value: string;
  note: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-3 text-2xl font-bold ${highlight ? "text-emerald-600" : ""}`}>
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Breakdown({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-slate-600">{label}</span>
      <strong className="text-emerald-600">{money(value)}</strong>
    </div>
  );
}

function CostBar({
  label,
  value,
  maximum,
}: {
  label: string;
  value: number;
  maximum: number;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between gap-3 text-sm">
        <span className="text-slate-600">{label}</span>
        <strong>{money(value)}</strong>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{ width: `${Math.min(100, (value / maximum) * 100)}%` }}
        />
      </div>
    </div>
  );
}
