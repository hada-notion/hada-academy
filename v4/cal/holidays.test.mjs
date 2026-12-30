import test from "node:test";
import assert from "node:assert/strict";
import { holiday, learn, showHolidays, YEARS } from "./holidays.mjs";
import { weekday } from "../core/span.mjs";
const days = (y) => Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(y, 0, 1 + i)).toISOString().slice(0, 10));
test("음력 명절은 음력 계산과 같음", () => {
  const f = new Intl.DateTimeFormat("en-u-ca-dangi", { month: "numeric", day: "numeric", timeZone: "UTC" }), LUNAR = { "1/1": "설날", "4/8": "부처님오신날", "8/15": "추석" };
  for (const y of [2026, 2027]) for (const d of days(y)) { const n = LUNAR[f.format(new Date(d + "T00:00:00Z"))]; if (n) assert.equal(holiday(d), n, d); }
});
test("대체공휴일은 늘 평일", () => { for (const y of [2026, 2027]) for (const d of days(y)) if (holiday(d) === "대체공휴일") assert.ok(weekday(d) % 6, d); });
test("끄면 이름이 없음 · 바뀔 때만 알림", () => { assert.equal(showHolidays(true), false); assert.equal(showHolidays(false), true); assert.equal(holiday("2027-01-01"), ""); assert.equal(showHolidays(true), true); assert.equal(holiday("2027-01-01"), "신정"); assert.equal(holiday("2027-01-04"), ""); });
test("소식의 목록으로 그 해가 바뀜 · 꼴이 다르면 그대로", () => {
  for (const bad of [{ 2027: "" }, { 2027: "01-01 신정" }, { 2027: 1 }, { 2027: YEARS[2027] + "|<b>" }, { x: YEARS[2027] }, null]) assert.equal(learn(bad), false);
  assert.equal(learn({ 2027: YEARS[2027] }), false); assert.equal(learn({ 2027: YEARS[2027] + "|12-28 임시공휴일", 2028: YEARS[2027] }), true);
  assert.equal(holiday("2027-12-28"), "임시공휴일"); assert.equal(holiday("2028-01-01"), "신정"); assert.equal(holiday("2026-12-25"), "성탄절"); learn({ 2027: YEARS[2027] });
});
