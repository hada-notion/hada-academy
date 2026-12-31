// 수강료 명세서의 셈 시험 — node --test v4/menus/fee-statement.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { billsOf, feeLines } from "./fee-statement.mjs";
const row = (id, c, o) => Object.assign({ row: id, cells: Object.fromEntries(Object.entries(Object.assign({ 학생id: "s1", 달: "2026-12-01", 클래스: "예시 수학", 정가: 320000, 수업n: 6, 수업기준: 8, 수업단위: "회", 확정: true, 상태: "미납", 청구끝: "2026-12-01", 결제액: 0 }, c)).map(([k, v]) => [k, { v }])), lines: [], fixes: [], pays: [] }, o);
const base = (full, value) => ({ src: "교습비", what: "수강료", full, value });
const say = (x) => feeLines(x).lines.map((l) => [l.t, l.n]);

test("위에서 아래로 더하면 청구 금액 · 0원 줄 없음", () => {
  const x = row("a|2026-12", { 청구액: 240000 }, { lines: [base(300000, 225000), { src: "월 조정", what: "모의고사비", full: 15000, value: 15000 }], fixes: [{ kind: "할인", amount: 20000, reason: "형제 할인" }] }), r = feeLines(x);
  assert.deepEqual(say(x), [["클래스 수강료", 320000], ["형제 할인", -20000], ["일할계산", -75000], ["모의고사비", 15000]]);
  assert.equal(r.lines[2].s, "수업 8회 중 6회"); assert.equal(r.lines.reduce((a, l) => a + l.n, 0), r.total);
  assert.deepEqual(say(row("b|2026-12", { 청구액: 320000, 수업n: 9 }, { lines: [base(320000, 320000)] })), [["클래스 수강료", 320000]]);
});
test("확정 뒤 조정 줄이 달라졌으면 합만 · 맞지 않는 금액은 그 밖의 조정으로", () => {
  assert.deepEqual(say(row("a|2026-12", { 청구액: 290000 }, { lines: [base(290000, 290000)], fixes: null })), [["클래스 수강료", 320000], ["수강료 조정", -30000]]);
  assert.deepEqual(say(row("a|2026-12", { 청구액: 300000 }, { lines: [base(320000, 320000)] })), [["클래스 수강료", 320000], ["그 밖의 조정", -20000]]);
});
test("결제: 취소한 것은 빼고 환불은 빼기로", () => {
  const r = feeLines(row("a|2026-12", { 청구액: 320000, 결제액: 220000 }, { lines: [base(320000, 320000)], pays: [{ id: "1", kind: "결제", amount: 320000, method: "카드", paid_on: "2026-12-01" }, { id: "2", kind: "취소", amount: 320000, cancels: "1", paid_on: "2026-12-02" }, { id: "3", kind: "결제", amount: 320000, method: "계좌이체", paid_on: "2026-12-02" }, { id: "4", kind: "환불", amount: 100000, method: "계좌이체", paid_on: "2026-12-05" }] }));
  assert.deepEqual(r.pays, [{ d: "2026.12.02", t: "계좌이체", n: 320000 }, { d: "2026.12.05", t: "환불 · 계좌이체", n: -100000 }]); assert.equal(r.left, 100000);
});
test("같은 학생 · 같은 달만 함께 · 취소와 빈 줄은 뺌", () => {
  const R = [row("b|2026-12", { 청구액: 100 }), row("a|2026-12", { 청구액: 0, 확정: false }), row("c|2026-12", { 청구액: 0, 확정: false }), row("d|2026-12", { 청구액: 100, 상태: "취소" }), row("e|2026-11", { 청구액: 100, 달: "2026-11-01" }), row("f|2026-12", { 청구액: 100, 학생id: "s2" })];
  assert.deepEqual(billsOf(R, "a|2026-12").map((x) => x.row), ["a|2026-12", "b|2026-12"]);
});
