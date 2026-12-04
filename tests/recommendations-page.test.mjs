import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { isCoordinates } from "../app/location/location.ts";
import { rankCollectors } from "../lib/collector/recommend.ts";
import { buildWhatsappOfferMessage, buildWhatsappUrl } from "../lib/collector/whatsapp.ts";
import { buildShortPhotoUrl } from "../lib/collector/photo-link.ts";
import * as feedbackRules from "../lib/collector/feedback.ts";

async function load(path, dependencies) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}});
  const exports = {};
  new Function("require", "exports", outputText)(name => dependencies[name], exports);
  return exports;
}

const reportId = "11111111-1111-4111-8111-111111111111";
const collectorId = "22222222-2222-4222-8222-222222222222";

function harness({ user = {id: "owner"}, owner = "owner", shops = [], missingPhoto = false, feedback = null } = {}) {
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
    "@/lib/collector/photo-link": {buildShortPhotoUrl},
    "@/lib/collector/feedback": feedbackRules,
    "@/lib/collector/supabase-feedback-store": feedback ?? {
      async summarizeCollectors() { throw Error("relation collector_feedback does not exist"); },
      async loadReportContacts() { return { firstClick: new Map(), feedback: new Map() }; },
      async loadDealPrices() { return []; },
    },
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

test("recommendations still render when feedback cannot be loaded", async () => {
  const h = harness({shops: [shop(0), shop(1)]});
  const {getRecommendations} = await load(actionPath, h.dependencies);
  const result = await getRecommendations(reportId);
  assert.equal(result.cards.length, 2);
  assert.equal(result.cards[0].stats, null);
  assert.equal(result.price, null);
});

test("feedback hides silent collectors, sinks low responders, and attaches the owner's own result", async () => {
  const now = Date.now();
  const at = hoursAgo => new Date(now - hoursAgo * 3_600_000).toISOString();
  const rows = {
    [collectorId]: ["o1", "o2", "o3"].map(ownerId => ({collectorId, ownerId, outcome: "no_reply", rating: null, review: null, priceIdr: null, updatedAt: at(30)})),
    "1": [{collectorId: "1", ownerId: "o1", outcome: "no_reply", rating: null, review: null, priceIdr: null, updatedAt: at(30)},
      {collectorId: "1", ownerId: "o2", outcome: "invalid_number", rating: null, review: null, priceIdr: null, updatedAt: at(30)},
      {collectorId: "1", ownerId: "o4", outcome: "deal", rating: 5, review: "Mantap", priceIdr: 20000, updatedAt: at(40 * 24)}],
  };
  const own = {collectorId: "2", ownerId: "owner", outcome: "deal", rating: 4, review: null, priceIdr: 15000, updatedAt: at(1)};
  const h = harness({shops: [shop(0), shop(1), shop(2)], feedback: {
    async summarizeCollectors(_db, ids, now) {
      return new Map(ids.map(id => [id, feedbackRules.summarizeFeedback(rows[id] ?? [], now, null)]));
    },
    async loadReportContacts() { return { firstClick: new Map([["2", at(2)]]), feedback: new Map([["2", own]]) }; },
    async loadDealPrices() { return [10000, 20000, 30000]; },
  }});
  const {getRecommendations} = await load(actionPath, h.dependencies);
  const result = await getRecommendations(reportId);
  assert.deepEqual(result.cards.map(card => card.id), ["2", "1"]);
  assert.equal(result.cards[1].stats.lowResponse, true);
  assert.equal(result.cards[0].contactedAt, at(2));
  assert.deepEqual(result.cards[0].ownFeedback, own);
  assert.deepEqual(result.price, {median: 20000, low: 10000, high: 30000, count: 3});
});
