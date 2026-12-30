import test from "node:test";
import assert from "node:assert/strict";
import { holiday, learn, YEARS } from "./holidays.mjs";
import { newsDays } from "./news.mjs";
const box = () => { const m = {}; return { getItem: (k) => m[k] || null, setItem: (k, v) => { m[k] = v; } }; }, DAY = 86400000, url = "https://example.com/news.json";
test("하루 한 번 받고, 못 받으면 있던 목록", async () => {
  let n = 0; const b = box(), more = { 2027: YEARS[2027] + "|12-28 임시공휴일" }, get = async () => { n++; return { ok: true, json: async () => ({ holidays: more }) }; };
  assert.equal(await newsDays({ url: "", box: b, get }), false); assert.equal(n, 0);
  assert.equal(await newsDays({ url, box: b, get, now: DAY * 9 }), true); assert.equal(holiday("2027-12-28"), "임시공휴일");
  assert.equal(await newsDays({ url, box: b, get, now: DAY * 9 + 5 }), false); assert.equal(n, 1);
  learn({ 2027: YEARS[2027] }); assert.equal(await newsDays({ url, box: b, get: async () => { throw new Error("끊김"); }, now: DAY * 11 }), true); assert.equal(holiday("2027-12-28"), "임시공휴일"); learn({ 2027: YEARS[2027] });
  const bad = box(); assert.equal(await newsDays({ url, box: bad, get: async () => ({ ok: false }), now: DAY * 9 }), false); assert.equal(bad.getItem("hada-v4-news"), null);
});
