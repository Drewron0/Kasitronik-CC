import type { FeedbackInput } from "./feedback-input.interface.ts";

export type FeedbackValidation =
  | { ok: true; value: FeedbackInput }
  | { ok: false; field: "outcome" | "rating" | "review" | "price"; error: string };
