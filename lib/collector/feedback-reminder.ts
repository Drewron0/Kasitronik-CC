import type { EmailMessage } from "../notifications/interfaces/email-message.interface.ts";
import type { ReminderWindow } from "./interfaces/reminder-window.interface.ts";

export const REMINDER_AFTER_HOURS = 24;
export const REMINDER_MAX_AGE_DAYS = 7;
export const REMINDER_BATCH = 50;

export function reminderWindow(now: Date): ReminderWindow {
  return {
    from: new Date(now.getTime() - REMINDER_MAX_AGE_DAYS * 86_400_000).toISOString(),
    to: new Date(now.getTime() - REMINDER_AFTER_HOURS * 3_600_000).toISOString(),
  };
}

export function buildReminderEmail(input: { to: string; itemName: string; collectorNames: string[]; url: string }): EmailMessage {
  return {
    to: input.to,
    subject: "Bagaimana hasil dengan pengepul?",
    text: [
      `Anda sudah menghubungi pengepul untuk "${input.itemName}" lewat Kasitronik.`,
      "",
      "Pengepul yang belum Anda laporkan hasilnya:",
      ...input.collectorNames.map(name => "- " + name),
      "",
      "Laporkan hasilnya (deal, ditolak, tidak membalas, atau nomor tidak aktif) agar warga lain tahu pengepul mana yang aktif:",
      input.url,
      "",
      "Email ini hanya dikirim sekali untuk laporan ini.",
      "Kasitronik",
    ].join("\n"),
  };
}
