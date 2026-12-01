import assert from "node:assert/strict";
import { test } from "node:test";
import { registerPendingCollector, validateCollectorDetails } from "../lib/collector/registration.ts";

function form(overrides = {}) {
  const input = new FormData();
  for (const [key, value] of Object.entries({
    name: " Toko Uji ", phone: "+62 (812) 3456-7890", address: "Jalan Uji",
    latitude: "0", longitude: "112.8", ...overrides,
  })) input.set(key, value);
  return input;
}

test("registration normalizes fields, ignores client activation and preserves pickup choice", async () => {
  for (const pickup of [true, false]) {
    const input = form({ active: "true" });
    if (pickup) input.set("pickup_available", "on");
    const result = await registerPendingCollector(input, async row => {
      assert.deepEqual(row, { active: false, name: "Toko Uji", phone: "6281234567890", address: "Jalan Uji",
        latitude: 0, longitude: 112.8, pickup_available: pickup });
      return null;
    });
    assert.equal(result.success, true);
  }
});

test("all invalid fields have their own message", () => {
  const { errors } = validateCollectorDetails(form({
    name: " ", phone: "0215551234", address: "", latitude: "", longitude: "181", pickup_available: "junk",
  }));
  assert.deepEqual(Object.keys(errors).sort(), ["address", "location", "name", "phone", "pickup_available"]);
  assert.ok(validateCollectorDetails(form({ name: "a".repeat(101) })).errors.name);
  assert.ok(validateCollectorDetails(form({ latitude: "-91" })).errors.location);
});

test("duplicate phones get a field error and service failures get a form error", async () => {
  assert.equal((await registerPendingCollector(form(), async () => ({ code: "23505" }))).errors.phone, "Nomor WhatsApp ini sudah terdaftar.");
  assert.ok((await registerPendingCollector(form(), async () => { throw Error("offline"); })).message);
});
