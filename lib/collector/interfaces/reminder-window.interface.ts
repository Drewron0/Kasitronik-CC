export interface ReminderWindow {
  /** Oldest click that still earns a reminder (ISO). */
  from: string;
  /** Newest click old enough for a reminder (ISO). */
  to: string;
}
