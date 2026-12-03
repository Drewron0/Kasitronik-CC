import { verifyCronSecret } from "@/lib/cron/verify-secret";
import { getAppUrl } from "@/lib/collector/server";
import { sendFeedbackReminders } from "@/lib/collector/services/feedback-reminders";
import { createSupabaseReminderStore } from "@/lib/collector/supabase-reminder-store";
import { getNotifier } from "@/lib/notifications/get-notifier";
import { getAdminClient } from "@/lib/supabase-admin";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Called hourly by .github/workflows/feedback-reminders.yml. */
export async function POST(request: Request) {
  if (!verifyCronSecret(request, process.env.CRON_SECRET)) return json({ error: "Tidak diizinkan." }, 401);
  try {
    return json(await sendFeedbackReminders({
      store: createSupabaseReminderStore(getAdminClient()), notifier: getNotifier(), now: new Date(), appUrl: getAppUrl(),
    }));
  } catch (error) {
    console.error("[cron:feedback-reminders]", error);
    return json({ error: "Pengingat gagal diproses." }, 500);
  }
}

export function GET() {
  return json({ error: "Gunakan POST." }, 405);
}
