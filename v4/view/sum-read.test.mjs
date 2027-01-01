import test from "node:test"; import assert from "node:assert/strict";
import { AHEAD, dueText, factList, lend, loose, needOf, nowSpan, order, union } from "./sum-read.mjs";
const T = { term: { from: "2026-12-01", to: "2026-12-31" }, year: { from: "2026-01-01", to: "2026-12-31" }, today: "2026-12-31" };
test("기간 이름: 오늘 · 이번 주 · 두 주는 오늘 기준, 그 밖은 없음", () => { assert.deepEqual(nowSpan("오늘", T.today), { from: "2026-12-31", to: "2026-12-31" }); assert.deepEqual(nowSpan("이번 주", T.today), { from: "2026-12-28", to: "2027-01-03" }); assert.deepEqual(nowSpan("두 주", T.today), { from: "2026-12-28", to: "2027-01-10" }); assert.equal(nowSpan("올해", T.today), null); });
test("읽을 기간: 카드가 쓰는 만큼만", () => {
  assert.deepEqual(needOf({}, T), T.term); assert.deepEqual(needOf({ term: "올해" }, T), T.year); assert.deepEqual(needOf({ term: "오늘" }, T), { from: "2026-12-31", to: "2026-12-31" });
  assert.deepEqual(needOf({ t: "월간" }, T), { from: "2026-11-30", to: "2027-01-03" }); assert.deepEqual(needOf({ t: "주간", term: "이번 주" }, T), { from: "2026-12-28", to: "2027-01-03" });
  assert.deepEqual(needOf({ when: { and: [{ col: "일시", soon: 14 }] } }, T), { from: "2026-12-31", to: "2027-01-14" }); assert.equal(needOf({ term: "오늘", note: { next: "일시" } }, T).to, "2027-01-14"); assert.equal(AHEAD, 14);
  assert.deepEqual(union([{ from: "b", to: "c" }, { from: "a", to: "b" }]), { from: "a", to: "c" }); assert.equal(loose({ when: { col: "x", is: ["a"] } }), false); assert.equal(loose({ term: "두 주" }), true);
});
test("지난 날 글과 색", () => { assert.deepEqual(dueText("2026.12.19", T.today), { t: "12일 지남", c: "빨강" }); assert.equal(dueText("2026-12-31", T.today).t, "오늘까지"); assert.equal(dueText("2027.01.03", T.today).t, "3일 남음"); assert.equal(dueText("", T.today), null); });
test("차례: 두 열의 차 · 빈 값은 어느 차례에서나 맨 뒤", () => { const V = { a: { n: 12, m: 9 }, b: { n: 8, m: 1 }, c: { n: "", m: 0 } }, v = (r, k) => V[r][k]; assert.deepEqual(["c", "a", "b"].sort(order(v, ["n", "desc", "m"])), ["b", "a", "c"]); assert.deepEqual(["c", "a", "b"].sort(order(v, ["n", "asc"])), ["b", "a", "c"]); assert.equal(order(v), null); });
test("열 더하기: 원래 명세는 그대로 · 창구 줄은 단위까지", () => { const L = { value: (r, k) => r + k, text: (r, k) => r + k }, X = lend(L, { z: { value: () => "새" } }, { hint: 1 }); assert.equal(X.text("a", "z"), "새"); assert.equal(X.text("a", "b"), "ab"); assert.equal(L.hint, undefined);
  const F = factList([{ id: "1", name: "중1 수학", p: 90 }, { id: "2", name: "중2", p: null }], [["name", "클래스"], ["p", "출석률", "%"]]); assert.equal(F.L.text("srv:1", "p"), "90%"); assert.equal(F.L.text("srv:2", "p"), ""); assert.equal(F.cols[1].kind, "숫자");
  assert.equal(factList([{ id: "1", name: "<img src=x>" }], [["name", "이름"]]).L.draw("srv:1", "name"), "&lt;img src=x&gt;"); });   /* 이름에 섞인 코드는 글로만(보안 점검 270101) */
