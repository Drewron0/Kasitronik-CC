/** GEMINI_MODEL may list several models, comma-separated, tried in order. */
export function parseModelList(value: string | undefined): string[] {
  return [...new Set((value ?? "").split(",").map(model => model.trim()).filter(Boolean))];
}

// Another model cannot fix a rejected key (same key for all) or a rejected photo (every model sees the same image).
const FINAL_STATUSES = new Set([400, 401, 403, 422]);

function statusOf(cause: unknown): unknown {
  return cause && typeof cause === "object" && "status" in cause ? cause.status : undefined;
}

/** Runs `attempt` with each model until one succeeds; rethrows the last failure so callers map it to a message. */
export async function withModelFallback<T>(models: string[], attempt: (model: string) => Promise<T>): Promise<T> {
  if (models.length === 0) throw new Error("No Gemini model configured");
  let lastError: unknown;
  for (const [index, model] of models.entries()) {
    try {
      return await attempt(model);
    } catch (cause) {
      lastError = cause;
      const status = statusOf(cause);
      if (typeof status === "number" && FINAL_STATUSES.has(status)) break;
      if (index < models.length - 1) console.warn(`[ai] ${model} failed (${String(status ?? "no status")}), trying ${models[index + 1]}`);
    }
  }
  throw lastError;
}
