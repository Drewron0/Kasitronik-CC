import { test } from "node:test";
import assert from "node:assert/strict";
import { aiErrorResponse } from "../lib/ai/error-response.ts";
import { parseModelList, withModelFallback } from "../lib/ai/model-fallback.ts";

test("GEMINI_MODEL accepts a comma-separated list, trimmed and without duplicates", () => {
  assert.deepEqual(parseModelList(" a , b,,a , c "), ["a", "b", "c"]);
  assert.deepEqual(parseModelList("only-one"), ["only-one"]);
  assert.deepEqual(parseModelList(undefined), []);
});

test("busy or missing models fall back to the next; key or photo rejections stop at once", async t => {
  t.mock.method(console, "warn", () => {});
  const failing = status => Object.assign(new Error("fail"), { status });
  const run = async (failures, models = ["m1", "m2", "m3"]) => {
    const tried = [];
    try {
      const result = await withModelFallback(models, async model => {
        tried.push(model);
        if (model in failures) throw failures[model];
        return model;
      });
      return { tried, result };
    } catch (error) { return { tried, error }; }
  };

  assert.deepEqual(await run({ m1: failing(503) }), { tried: ["m1", "m2"], result: "m2" });
  assert.deepEqual((await run({ m1: failing(404), m2: new Error("Invalid AI response") })).result, "m3");
  for (const status of [400, 401, 403, 422]) {
    const outcome = await run({ m1: failing(status) });
    assert.deepEqual(outcome.tried, ["m1"]);
    assert.equal(outcome.error.status, status);
  }
  const allBusy = await run({ m1: failing(503), m2: failing(429), m3: failing(504) });
  assert.equal(allBusy.error.status, 504, "the last failure decides the message shown");
  assert.equal(aiErrorResponse(allBusy.error).status, 504);
  await assert.rejects(withModelFallback([], async () => "x"));
});

test("Gemini failures produce distinct safe messages and appropriate HTTP statuses", () => {
  for (const [providerStatus, httpStatus, text] of [
    [429, 429, "kuota"], [503, 503, "sibuk"],
    [500, 502, "gangguan"], [502, 502, "gangguan"],
    [504, 504, "terlalu lama"], [408, 504, "terlalu lama"],
    [401, 503, "Akses"], [403, 503, "Akses"],
    [404, 503, "Model"], [400, 502, "menolak"], [422, 502, "menolak"],
  ]) {
    const result = aiErrorResponse({ status: providerStatus, message: "SECRET_API_KEY" });
    assert.equal(result.status, httpStatus);
    assert.ok(result.error.includes(text));
    assert.ok(!result.error.includes("SECRET_API_KEY"));
  }
  for (const name of ["AbortError", "TimeoutError"]) {
    assert.equal(aiErrorResponse(Object.assign(new Error("secret"), { name })).status, 504);
  }
  for (const cause of [null, undefined, "secret", new Error("secret"), { status: 999 }]) {
    assert.equal(aiErrorResponse(cause).status, 502);
    assert.ok(!aiErrorResponse(cause).error.includes("secret"));
  }
});
