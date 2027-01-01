import test from "node:test";
import assert from "node:assert/strict";
import { tabSeat } from "./seat.mjs";
const T = ["정보", "출결", "학습기록"].map((label) => ({ label })), say = (L) => L.map((x) => x.label).join();
test("탭의 자리: after 다음 · 없으면 끝 · 그 탭이 없으면 끝 · at 자리", () => {
  assert.equal(say(tabSeat(T, [{ label: "루틴", after: "출결" }])), "정보,출결,루틴,학습기록");
  assert.equal(say(tabSeat(T, [{ label: "명세서" }])), "정보,출결,학습기록,명세서");
  assert.equal(say(tabSeat(T, [{ label: "루틴", after: "없음" }])), "정보,출결,학습기록,루틴");
  assert.equal(say(tabSeat(T, [{ label: "진도" }, { label: "루틴", after: "출결" }], 2)), "정보,출결,루틴,진도,학습기록"); assert.equal(say(T), "정보,출결,학습기록");
});
