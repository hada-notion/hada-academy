import { test } from "node:test";
import assert from "node:assert/strict";
import { mask, matches, nearest, next, stamp, tail } from "./flow.mjs";

const R = [
  { student: "a", name: "김서윤", tails: ["0012", "0034"], lessons: [{ id: "a1", class: "수학 A", start: "16:00", end: "17:30", in: null, out: null }] },
  { student: "b", name: "김서준", tails: ["0034"], lessons: [{ id: "b1", class: "수학 B", start: "14:00", end: "15:30", in: "13:58", out: null }, { id: "b2", class: "영어 B", start: "16:00", end: "17:30", in: null, out: null }] },
  { student: "c", name: "박지호", tails: ["0055"], lessons: [] },
];
test("끝 4자리 · 이름 가림", () => {
  assert.equal(tail("010-0000-0034"), "0034");
  assert.equal(mask("김서윤"), "김*윤"); assert.equal(mask("남궁서윤"), "남**윤"); assert.equal(mask("이산"), "이*");
});
test("번호가 없으면 none · 네 자리가 아니면 찾지 않음", () => {
  assert.equal(next(R, "9999", "in").step, "none");
  assert.equal(matches(R, "003").length, 0);
});
test("한 명 · 수업 하나면 바로 기록", () => {
  const n = next(R, "0012", "in"); assert.equal(n.step, "go"); assert.equal(n.lesson.id, "a1");
});
test("같은 번호의 형제는 학생 고르기 → 수업이 둘이면 수강 고르기", () => {
  const n = next(R, "0034", "in"); assert.equal(n.step, "student"); assert.deepEqual(n.students.map((s) => s.student), ["a", "b"]);
  const m = next(R, "0034", "in", { student: "b" }, "15:50"); assert.equal(m.step, "lesson"); assert.equal(m.lessons.length, 2); assert.equal(m.at, 1);
  assert.equal(next(R, "0034", "in", { student: "b", lesson: "b2" }).step, "go");
});
test("오늘 수업이 없으면 empty", () => { assert.equal(next(R, "0055", "in").step, "empty"); });
test("가까운 수업: 하원은 등원한 수업 먼저", () => {
  const L = R[1].lessons; assert.equal(nearest(L, "out", "17:20"), 0); assert.equal(nearest(L, "in", "13:00"), 1);
});
test("기록: 등원 = 출석 + 시각 · 이미 찍힌 시각은 그대로 · 하원 시각", () => {
  const a = stamp(R[0].lessons[0], "in", "16:02"); assert.equal(a.done, false); assert.equal(a.lesson.in, "16:02"); assert.equal(a.lesson.result, "출석");
  const b = stamp(a.lesson, "in", "16:30"); assert.equal(b.done, true); assert.equal(b.at, "16:02");
  const c = stamp(a.lesson, "out", "17:31"); assert.equal(c.lesson.out, "17:31"); assert.equal(c.lesson.result, "출석");
});
