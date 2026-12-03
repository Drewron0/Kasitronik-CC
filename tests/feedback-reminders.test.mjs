import { test } from "node:test";
import assert from "node:assert/strict";
import { buildReminderEmail, reminderWindow } from "../lib/collector/feedback-reminder.ts";
import { sendFeedbackReminders } from "../lib/collector/services/feedback-reminders.ts";
import { createFakeNotifier } from "./helpers/fake-notifier.mjs";

const NOW = new Date("2026-12-03T10:00:00.000Z");

test("reminder window covers clicks between 7 days and 24 hours ago", () => {
  assert.deepEqual(reminderWindow(NOW), { from: "2026-11-26T10:00:00.000Z", to: "2026-12-02T10:00:00.000Z" });
});

test("reminder email names pending collectors and links the report, ASCII only", () => {
  const email = buildReminderEmail({ to: "warga@example.test", itemName: "TV LED 32 inci", collectorNames: ["Lapak Jaya", "Rongsok Makmur"],
    url: "https://k.test/reports/r1/rekomendasi" });
  assert.equal(email.to, "warga@example.test");
  assert.equal(email.subject, "Bagaimana hasil dengan pengepul?");
  assert.match(email.text, /TV LED 32 inci/);
  assert.match(email.text, /- Lapak Jaya\n- Rongsok Makmur/);
  assert.match(email.text, /https:\/\/k\.test\/reports\/r1\/rekomendasi/);
  assert.match(email.text, /hanya dikirim sekali/);
  assert.match(email.text, /^[\x00-\x7F]*$/);
});

function store({ candidates, emails = {}, claimed = new Set() } = {}) {
  const log = [];
  return { log, store: {
    async listReminderCandidates(window, limit) { log.push(["list", window, limit]); return candidates; },
    async claimReminder(id, at) { log.push(["claim", id, at]); if (claimed.has(id)) return false; claimed.add(id); return true; },
    async releaseReminder(id) { log.push(["release", id]); claimed.delete(id); },
    async ownerEmail(ownerId) { return emails[ownerId] ?? null; },
  } };
}

const candidate = (id, ownerId = "o-" + id) => ({ submissionId: id, ownerId, itemName: "Barang " + id, collectorNames: ["Lapak " + id] });

test("sends one email per claimed report and reports the counts", async () => {
  const s = store({ candidates: [candidate("r1"), candidate("r2"), candidate("r3")],
    emails: { "o-r1": "a@example.test", "o-r3": "c@example.test" }, claimed: new Set(["r3"]) });
  const notifier = createFakeNotifier();
  const result = await sendFeedbackReminders({ store: s.store, notifier, now: NOW, appUrl: "https://k.test" });
  assert.deepEqual(result, { sent: 1, failed: 0, skipped: 2 });
  assert.equal(notifier.emails.length, 1);
  assert.equal(notifier.emails[0].to, "a@example.test");
  assert.match(notifier.emails[0].text, /https:\/\/k\.test\/reports\/r1\/rekomendasi/);
  assert.deepEqual(s.log[0], ["list", reminderWindow(NOW), 50]);
  // r2 has no email: the claim stays so it is not retried every hour.
  assert.ok(!s.log.some(([kind, id]) => kind === "release" && id === "r2"));
});

test("a failed send releases the claim so the next run retries", async () => {
  const s = store({ candidates: [candidate("r1")], emails: { "o-r1": "a@example.test" } });
  const result = await sendFeedbackReminders({ store: s.store, notifier: createFakeNotifier({ failEmail: true }), now: NOW, appUrl: "https://k.test" });
  assert.deepEqual(result, { sent: 0, failed: 1, skipped: 0 });
  assert.deepEqual(s.log.at(-1), ["release", "r1"]);
});

test("an error for one report releases its claim and the run continues", async () => {
  const s = store({ candidates: [candidate("r1"), candidate("r2")], emails: { "o-r2": "b@example.test" } });
  s.store.ownerEmail = async ownerId => { if (ownerId === "o-r1") throw Error("auth down"); return "b@example.test"; };
  const notifier = createFakeNotifier();
  const result = await sendFeedbackReminders({ store: s.store, notifier, now: NOW, appUrl: "https://k.test" });
  assert.deepEqual(result, { sent: 1, failed: 1, skipped: 0 });
  assert.ok(s.log.some(([kind, id]) => kind === "release" && id === "r1"));
  assert.equal(notifier.emails[0].to, "b@example.test");
});
