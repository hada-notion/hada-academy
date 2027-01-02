// 접는 칸(fold)의 목록이 들어갈 섹션 — 메뉴 구성이 제 섹션을 주면 거기에만, 없으면 칸이 있는 섹션에
import { test } from "node:test";
import assert from "node:assert/strict";
import { withFolds } from "./folds.mjs";
const fold = { rows: "fixes", table: "adjusts", noun: "조정", set: { enrollment_id: "수강id" }, fields: [{ key: "amount", name: "금액" }] };
const menu = (sections) => ({ key: "a", sections, fields: [{ key: "조정", name: "수강료 조정", section: "금액", fold }] });
const parts = (m) => withFolds(m, () => null).sections.map((s) => [s.key, s.part || []]);
test("제 섹션이 있으면 그 섹션에만", () => assert.deepEqual(parts(menu([{ key: "금액" }, { key: "수강료 조정", part: ["조정"] }])), [["금액", []], ["수강료 조정", ["조정"]]]));
test("없으면 칸이 있는 섹션에", () => assert.deepEqual(parts(menu([{ key: "금액" }])), [["금액", ["조정"]]]));
