import { test } from "node:test";
import assert from "node:assert/strict";
import { distanceKm } from "../lib/collector/geo.ts";
import { rankCollectors } from "../lib/collector/recommend.ts";
import { buildWhatsappOfferMessage, buildWhatsappUrl } from "../lib/collector/whatsapp.ts";
import { buildShortPhotoUrl, verifyShortPhotoSignature } from "../lib/collector/photo-link.ts";
import { normalizeIndonesianPhone } from "../lib/collector/phone.ts";

const origin = { latitude: 0, longitude: 0 };
const shop = (id, longitude) => ({ ...origin, id: String(id), longitude, active: true });

test("nearest active shops only, inclusive radius, partial results, maximum ten", () => {
  const edge = shop("edge", (25 / 6371) * 180 / Math.PI);
  assert.ok(Math.abs(distanceKm(origin, edge) - 25) < 0.000001);
  assert.deepEqual(rankCollectors([], origin), []);
  const near = shop("near", 0);
  const rows = [edge, shop("outside", 0.23), { ...near, active: false }, near];
  assert.deepEqual(rankCollectors(rows, origin).map(r => r.id), ["near", "edge"]);
  assert.equal(rankCollectors(Array.from({length: 11}, (_, i) => shop(i, 0)), origin).length, 10);
});

test("mobile numbers match the database format", () => {
  for (const input of ["0812-3456-7890", "+62 (812) 3456.7890", "6281234567890", "81234567890"])
    assert.equal(normalizeIndonesianPhone(input), "6281234567890");
  for (const invalid of ["0215551234", "abc", "8123", "6281234567890123"])
    assert.equal(normalizeIndonesianPhone(invalid), null);
});

test("offer uses readable labels, section spacing, rounded coords, and round trips special characters", () => {
  const input = { name: "Toko A", details: { itemName: "AC & TV #1? 50%", category: "displays", condition: "dead", quantity: 1, weightKind: "unknown" },
    location: { coordinates: { latitude: -8.66840039819355, longitude: 115.227783392315 }, address: "Jl. Raya" },
    photoUrl: "https://example.test/photo?token=a&b=c", pickupAvailable: true };
  const message = buildWhatsappOfferMessage(input);
  assert.match(message, /TV & Monitor/);
  assert.match(message, /Mati total/);
  assert.ok(message.includes(input.photoUrl));
  assert.match(message, /https:\/\/maps\.google\.com\/\?q=-8\.6684,115\.227783/);
  assert.match(message, /\n\n\*Detail Barang:\*\n/);
  assert.match(message, /\n\n\*Lokasi Penjemputan:\*\n/);
  assert.doesNotMatch(message, /undefined|Berat:|Catatan:|Patokan:|\n{3,}|[^\x00-\x7F]/);
  assert.equal(new URL(buildWhatsappUrl("6281234567890", message)).searchParams.get("text"), message);
  assert.doesNotMatch(buildWhatsappOfferMessage({...input, photoUrl: null}), /Foto:/);
});

test("short photo link signs and verifies expiration and tampering", () => {
  const secret = "test-secret-key";
  const reportId = "11111111-1111-4111-8111-111111111111";
  const now = 1_700_000_000_000;
  const url = new URL(buildShortPhotoUrl("https://kasitronik.com/", reportId, secret, 3600, now));
  assert.equal(url.pathname, `/api/reports/${reportId}/photo`);
  const exp = url.searchParams.get("exp");
  const sig = url.searchParams.get("sig");
  assert.equal(verifyShortPhotoSignature(reportId, exp, sig, secret, now + 1000), true);
  assert.equal(verifyShortPhotoSignature(reportId, exp, sig, secret, now + 3601_000), false);
  assert.equal(verifyShortPhotoSignature("other-id", exp, sig, secret, now + 1000), false);
  assert.equal(verifyShortPhotoSignature(reportId, exp, "0".repeat(24), secret, now + 1000), false);
});
