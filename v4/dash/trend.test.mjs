import test from "node:test";
import assert from "node:assert/strict";
import { trend } from "./trend.mjs";

test("시험 차례로 과목마다 선 하나 — 없는 과목은 빈 자리, 모의고사는 따로, 시험 하나뿐이면 그리지 않음", () => {
  const R = [{ g: "수학", n: "84", t: "2학기 중간고사", d: "2026.10.06" }, { g: "국어", n: "82", t: "2학기 중간고사", d: "2026.10.06" }, { g: "수학", n: "78.5", t: "1학기 기말고사", d: "2026.06.30" }, { g: "수학", n: "", t: "1학기 중간고사", d: "2026.04.21" }, { g: "수학", n: "70", t: "3월 모의고사", d: "2026.03.24" }];
  const G = trend(R, ["모의"]); assert.equal(G.length, 1);
  assert.deepEqual(G[0].xs.map((x) => x.t), ["1학기 기말", "2학기 중간"]); assert.deepEqual(G[0].L, [{ name: "국어", n: [null, 82] }, { name: "수학", n: [78.5, 84] }]);
  const M = trend(R.concat({ g: "수학", n: "75", t: "6월 모의고사", d: "2026.06.04" }), ["모의"]); assert.deepEqual(M[1], { apart: true, xs: [{ t: "3월", tip: "2026.03.24 3월 모의고사" }, { t: "6월", tip: "2026.06.04 6월 모의고사" }], L: [{ name: "수학", n: [70, 75] }] });
});
