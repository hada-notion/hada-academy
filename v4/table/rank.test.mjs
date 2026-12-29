// 묶음의 차례(arrange 의 rank): 묶은 값 오름 · 내림 · 정렬한 차례대로
import test from "node:test";
import assert from "node:assert/strict";
import { arrange } from "./logic.mjs";

test("묶음 순서: 오름 · 내림 · 정렬 기준대로(묶음마다 첫 줄이 나온 순서)", () => {
  const R = { a: { g: "수학", t: "15:00" }, b: { g: "영어", t: "14:00" }, c: { g: "수학", t: "15:00" }, d: { g: "국어", t: "16:00" } };
  const run = (rank) => arrange(Object.keys(R), { text: (r, k) => R[r][k], sort: [["t", "asc"]], group: ["g"], rank }).rows.map((r) => R[r].g).join(",");
  assert.equal(run(""), "국어,수학,수학,영어"); assert.equal(run("desc"), "영어,수학,수학,국어"); assert.equal(run("sort"), "영어,수학,수학,국어");
  assert.deepEqual(arrange(Object.keys(R), { text: (r, k) => R[r][k], sort: [["t", "asc"]], group: ["g"], rank: "sort" }).heads[0], ["b", "a", "d"]);
});
