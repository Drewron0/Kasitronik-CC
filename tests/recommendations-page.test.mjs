import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { isCoordinates } from "../app/location/location.ts";
import { rankCollectors } from "../lib/collector/recommend.ts";
import { buildWhatsappOfferMessage, buildWhatsappUrl } from "../lib/collector/whatsapp.ts";

async function load(path, dependencies) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}});
  const exports = {};
  new Function("require", "exports", outputText)(name => dependencies[name], exports);
  return exports;
}

const reportId = "11111111-1111-4111-8111-111111111111";
const collectorId = "22222222-2222-4222-8222-222222222222";

function harness({ user = {id: "owner"}, owner = "owner", shops = [], missingPhoto = false } = {}) {
  const row = { id: reportId, owner_id: owner, pickup_latitude: 0, pickup_longitude: 0, photo_path: "owner/photo.jpg", item_name: "Monitor", condition: "working", category: "displays", quantity: 1 };
  const clicks = [], signed = [];
  const client = { from(table) {
    assert.equal(table, "item_submissions");
    const query = { select() { return this; }, eq(column, value) { this.matches &&= row[column] === value; return this; },
      matches: true, async maybeSingle() { return {data: this.matches ? row : null}; } };
    return query;
  }};
  const admin = { from(table) {
    if (table === "whatsapp_clicks") return { async insert(values) { clicks.push(values); return {}; } };
    assert.equal(table, "collectors");
    let selected = shops;
    return { select() { return this; }, eq(column, value) { selected = selected.filter(shop => shop[column] === value); return this; },
      gte() { return this; }, lte() { return this; }, not() { return this; }, order() { return this; },
      async range(start, end) { return {data: selected.slice(start, end + 1)}; }, async maybeSingle() { return {data: selected[0]}; } };
  }};
  return { clicks, signed, dependencies: {
    "next/navigation": { notFound() { throw Error("404"); }, redirect() { throw Error("login"); } },
    "@/lib/auth/server-session": { getServerSession: async () => ({client, user}) },
    "@/lib/supabase-admin": { getAdminClient: () => admin },
    "@/app/location/location": { isCoordinates },
    "@/app/collector/photo": { async signedPhotoUrl(path, lifetime) {
      signed.push([path, lifetime]); return missingPhoto ? null : "https://example.test/photo?token=" + signed.length;
    } },
    "@/lib/collector/rules": { MAX_SEARCH_RADIUS_KM: 25 },
    "@/lib/collector/recommend": {rankCollectors}, "@/lib/collector/whatsapp": {buildWhatsappOfferMessage, buildWhatsappUrl},
  }};
}

const shop = (n = 0) => ({id: n === 0 ? collectorId : String(n), active: true, name: "Toko " + n, phone: "6281234567890", latitude: 0, longitude: n / 100, pickup_available: true});
const actionPath = "../app/reports/[id]/rekomendasi/actions/get-recommendations.action.ts";

test("only an owner receives recommendations and a newly signed photo per render", async () => {
  for (const count of [0, 2, 11]) {
    const h = harness({shops: Array.from({length: count}, (_, i) => shop(i))});
    const { getRecommendations } = await load(actionPath, h.dependencies);
    const result = await getRecommendations(reportId);
    assert.equal(result.cards.length, Math.min(10, count));
    if (count) {
      assert.deepEqual(h.signed, [["owner/photo.jpg", 604800]]);
      const refreshed = await getRecommendations(reportId);
      assert.notEqual(result.cards[0].waUrl, refreshed.cards[0].waUrl);
    }
  }
  for (const [options, message] of [[{user: null}, /login/], [{owner: "another"}, /404/]]) {
    const h = harness(options);
    const {getRecommendations} = await load(actionPath, h.dependencies);
    await assert.rejects(getRecommendations(reportId), message);
    assert.equal(h.signed.length, 0);
  }
});

test("a missing photo leaves the contact link usable", async () => {
  const h = harness({shops: [shop()], missingPhoto: true});
  const {getRecommendations} = await load(actionPath, h.dependencies);
  const {cards} = await getRecommendations(reportId);
  assert.doesNotMatch(new URL(cards[0].waUrl).searchParams.get("text"), /Foto:/);
});

test("click endpoint persists only owned reports and active stores", async () => {
  for (const [options, status] of [[{user: null}, 401], [{owner: "other"}, 404],
    [{shops: [{...shop(), active: false}]}, 404], [{shops: []}, 404], [{shops: [shop()]}, 204]]) {
    const h = harness(options);
    const { POST } = await load("../app/api/reports/[id]/whatsapp-click/route.ts", h.dependencies);
    const request = new Request("http://localhost", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({collector_id: collectorId})});
    const response = await POST(request, {params: Promise.resolve({id: reportId})});
    assert.equal(response.status, status);
    assert.deepEqual(h.clicks, status === 204 ? [{submission_id: reportId, collector_id: collectorId}] : []);
  }
});
