import test from "node:test";
import assert from "node:assert/strict";
import { online, paced } from "./online.mjs";
function fake() { const R = {}, sent = [], gone = []; return { R, sent, gone, room: (t, see) => { R[t] = see; return { say: (v) => sent.push([t, v]), stop: () => gone.push(t) }; } }; }
const T = (b) => "presence:" + b + ":students";
test("관을 옮기면 앞 관에서 나가고 새 관에 들어감 · 늦게 온 앞 관의 답은 버림", () => {
  const F = fake(), O = online(F.room, () => {}); O.enter(["b1"], { name: "가", role: "원장" }); const old = F.R[T("b1")]; O.enter(["b2"], { name: "가" }); assert.deepEqual(F.gone, [T("b1")]); old({ x: [{ name: "나" }] }, "me"); assert.deepEqual(O.list(), []); O.enter([]); assert.deepEqual(F.gone, [T("b1"), T("b2")]);
});
test("보는 메뉴는 바뀔 때만 알림 · 이름 · 직책과 같이", () => {
  const F = fake(), O = online(F.room, () => {}); O.enter(["b1"], { name: "가", role: "원장" }); O.look({ menu: "학생/학생 목록", where: "학생 목록" }); O.look({ menu: "학생/학생 목록", where: "학생 목록" }); assert.equal(F.sent.length, 2);
  const { at, ...v } = F.sent[1][1]; assert.deepEqual(v, { name: "가", role: "원장", menu: "학생/학생 목록", where: "학생 목록" });
});
test("나 먼저 · 이름순 · 한 사람이 여러 창 · 여러 관이면 나중 것 하나 · 이름 없는 것은 뺌", () => {
  const F = fake(), O = online(F.room, () => {}); O.enter(["b1", "b2"], { name: "하" });
  F.R[T("b1")]({ me: [{ name: "하", at: 1 }], k2: [{ name: "나", where: "출결", at: 1 }, { name: "나", where: "과제", at: 5 }], k3: [{ at: 9 }] }, "me"); F.R[T("b2")]({ k2: [{ name: "나", where: "상담", at: 3 }], k4: [{ name: "가", at: 1 }] }, "me");
  assert.deepEqual(O.list().map((p) => [p.name, p.where, p.me]), [["하", "", true], ["가", "", false], ["나", "과제", false]]);
});
test("저장 알림: 들어간 관마다 보내고 · 남의 저장만 알림 · 나간 관의 말은 버림", () => {
  const H = {}, out = []; let n = 0; const O = online((t, see, hear) => { H[t] = hear; return { say() {}, send: (v) => out.push([t, v]), stop() {} }; }, () => {}, () => n++);
  O.enter(["b1", "b2"], { name: "가" }); O.wrote(); assert.deepEqual(out, [[T("b1"), { wrote: true }], [T("b2"), { wrote: true }]]);
  H[T("b1")](null); H[T("b1")]({ row: "r1" }); assert.equal(n, 0); H[T("b1")]({ wrote: true, by: "k2" }); assert.equal(n, 1); const old = H[T("b2")]; O.enter(["b1"], { name: "가" }); old({ wrote: true }); assert.equal(n, 1);
});
test("paced: 처음은 바로 · 잇단 것은 간격마다 한 번 · 마지막 것은 꼭", async () => {
  let n = 0; const f = paced(60, () => n++), wait = (ms) => new Promise((r) => setTimeout(r, ms)); f(); f(); await wait(15); assert.equal(n, 1); f(); f(); await wait(15); assert.equal(n, 1); await wait(80); assert.equal(n, 2);
});
