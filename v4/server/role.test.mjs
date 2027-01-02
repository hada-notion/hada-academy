// node v4/server/role.test.mjs — 직책 값(me 의 sets)대로 메뉴의 단계가 갈리는지
import { test } from "node:test";
import assert from "node:assert/strict";
const box = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
globalThis.window = Object.assign(new EventTarget(), { hadaMe: null }); globalThis.localStorage = box(); globalThis.sessionStorage = box(); globalThis.document = Object.assign(new EventTarget(), { querySelectorAll: () => [], documentElement: { dataset: {} } });
const { ROLE } = await import("./role.js");
const lines = (o) => Object.fromEntries(ROLE.LINES.map((k) => [k, o[k] || 0])), me = (sets, x) => { window.hadaMe = Object.assign({ role: "강사", open: !sets, sets, branches: [{ id: "b1", name: "1관" }] }, x); };
const TEACH = { name: "강사", boss: false, vals: { lines: lines({ 운영: 2, 학생: 1, 수업: 2 }), wide: false, infos: {} }, menus: { '전체 관': 0, '설정/연동': 0, '직원/근무일정': 2, '직원/휴가': 2, '학생/상담': 1 }, sends: { 보고안내: false, 재무: false } };   // 서버 roleSay 의 답 꼴
test("권한이 꺼져 있으면 모두 수정", () => { me(null); assert.equal(ROLE.level("재무", "수강료"), 2); assert.equal(ROLE.owner(), true); assert.equal(ROLE.sign(), ""); });
test("숨김 0 · 보기 1 · 수정 2 · 정한 메뉴가 아닌 것(홈 · 매뉴얼)은 열림", () => { me({ b1: TEACH }); assert.deepEqual([ROLE.level("재무", "수강료"), ROLE.level("학생", "상담"), ROLE.level("수업", "출결"), ROLE.level("홈", "학원현황")], [0, 1, 2, 2]); });
test("직원 메뉴가 숨김이어도 내 근무 · 휴가는 열림 · 연동은 원장만", () => { me({ b1: TEACH }); assert.deepEqual([ROLE.level("직원", "직원 목록"), ROLE.level("직원", "휴가"), ROLE.level("설정", "연동")], [0, 2, 0]); });
test("전송 = 보고안내(수강료 쪽은 재무)가 수정일 때 · 결제 취소는 원장만 · 직책 이름", () => { me({ b1: TEACH }); assert.deepEqual([ROLE.sends("수업"), ROLE.sends("재무"), ROLE.owner(), ROLE.title()], [false, false, false, "강사"]); me({ b1: { ...TEACH, vals: { ...TEACH.vals, lines: lines({ 보고안내: 2, 재무: 1 }) }, sends: { 보고안내: true, 재무: false } } }); assert.deepEqual([ROLE.sends("수업"), ROLE.sends("재무")], [true, false]); });
test("원장은 모두", () => { me({ b1: { name: "원장", boss: true, vals: TEACH.vals } }); assert.deepEqual([ROLE.level("재무", "손익"), ROLE.level("설정", "연동"), ROLE.owner() && ROLE.sends("재무")], [2, 2, true]); });
test("서버가 준 메뉴의 단계가 라인보다 먼저", () => { me({ b1: { ...TEACH, menus: { "학생/상담": 2 } } }); assert.deepEqual([ROLE.level("학생", "상담"), ROLE.level("학생", "학생 목록")], [2, 1]); });
