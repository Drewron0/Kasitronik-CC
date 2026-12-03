export type SubmitFeedbackResult =
  | { kind: "saved"; completed: boolean }
  | { kind: "not_found" }
  | { kind: "not_contacted" }
  | { kind: "too_early" };
