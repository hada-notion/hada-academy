import { test } from "node:test";
import assert from "node:assert/strict";
import { withExtra, extraCol, EXTRA_TITLE } from "./extra-cols.mjs";
const base = () => { const sent = []; return { sent, S: { load: async () => ({ ok: true, rows: ["srv:a"], cols: [{ key: "이름" }] }), text: (r, k) => "글:" + k, value: (r, k) => "값:" + k, fixed: () => true, save: async (L) => { sent.push(L); return { ok: true, lost: [] }; }, cuts: [{ label: "등록", show: ["이름"] }, { label: "전체" }], aside: { groups: [{ title: "기본", cols: ["이름"], subs: [] }], hide: [] } } }; };
test("추가한 칸이 없으면 명세 그대로", () => { const { S } = base(), load = S.load; assert.equal(withExtra(S, { table: "students", extra: [] }, () => {}), S); assert.equal(S.load, load); });
test("추가한 칸: 열 · 값 · 보조창 묶음 · 저장은 customValue 로", async () => {
  const { S, sent } = base(), ops = [], call = async (q) => { ops.push(q); return q.op === "customValues" ? { ok: true, values: { a: { x1: "파랑", x2: "true" } } } : { ok: true }; };
  const m = { table: "students", extra: [{ key: "x1", name: "좋아하는 색", input: "고르기", opts: ["파랑", "초록"] }, { key: "x2", name: "동의", input: "체크" }, { key: "x3", name: "횟수", input: "숫자" }] };
  withExtra(S, m, call); const r = await S.load();
  assert.deepEqual(r.cols.map((c) => c.key), ["이름", "x1", "x2", "x3"]); assert.deepEqual(r.cols[1].opts, [{ v: "파랑", t: "파랑" }, { v: "초록", t: "초록" }]); assert.deepEqual([r.cols[3].input, r.cols[3].kind, r.cols[1].custom], ["글", "숫자", true]);
  assert.deepEqual([S.value("srv:a", "x1"), S.value("srv:a", "x2"), S.value("srv:a", "x3"), S.text("srv:a", "이름"), S.fixed("srv:a", "x1"), S.fixed("srv:a", "이름")], ["파랑", true, "", "글:이름", false, true]);
  assert.deepEqual(S.cuts, [{ label: "등록", show: ["이름", "x1", "x2", "x3"] }, { label: "전체" }]);
  assert.deepEqual(S.aside.groups[1], { title: EXTRA_TITLE, cols: ["x1", "x2", "x3"], subs: [], custom: true });
  const s = await S.save([{ row: "srv:a", col: "x2", v: false }, { row: "srv:a", col: "이름", v: "새 이름" }, { row: "srv:a", col: "x3", v: "3" }]);
  assert.deepEqual([s.ok, s.lost], [true, []]); assert.deepEqual(ops.filter((q) => q.op === "customValue").map((q) => [q.table, q.key, q.row, q.value]), [["students", "x2", "a", ""], ["students", "x3", "a", "3"]]);
  assert.deepEqual(sent, [[{ row: "srv:a", col: "이름", v: "새 이름" }]]); assert.deepEqual([S.value("srv:a", "x2"), S.value("srv:a", "x3")], [false, "3"]);
});
test("저장이 거절되면 값을 되돌리고 그 칸 번호를 알림", async () => {
  const { S } = base(), call = async (q) => (q.op === "customValues" ? { ok: true, values: { a: { x1: "앞 값" } } } : { ok: false, why: "값은 2000자까지" });
  withExtra(S, { table: "students", extra: [{ key: "x1", name: "메모", input: "글" }] }, call); await S.load();
  const s = await S.save([{ row: "srv:a", col: "x1", v: "새 값" }]); assert.deepEqual([s.ok, s.why, s.lost, S.value("srv:a", "x1")], [false, "값은 2000자까지", [0], "앞 값"]);
  assert.deepEqual(extraCol({ key: "x9", name: "긴 글", input: "긴글" }), { key: "x9", label: "긴 글", custom: true, input: "긴글" });
});
