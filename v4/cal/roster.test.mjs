import assert from 'node:assert/strict'; import { test } from 'node:test'; import { rosterOf } from './roster.mjs';
const row = (id, o) => ({ row: id, cells: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { v }])) });
test('정해 둔 근무는 서버가 준 대로 그림', () => {
  const R = rosterOf({ staff: [], plans: [row('h12026-12-07', { 직원: '예시 가', 직원id: 'a', 날짜: '2026-12-07', 시작: '14:00:00', 끝: '22:00:00' })] }); assert.deepEqual(R.plans.map((e) => [e.info.담당, e.from, e.s, e.e, e.plan]), [['예시 가', '2026-12-07', 840, 1320, true]]);
});
test('줄 = 재직 · 휴직 — 퇴사한 직원은 뺌', () => {
  const R = rosterOf({ plans: [], staff: [row('z', { 이름: '예시 나', 재직상태: '퇴사' }), row('b', { 이름: '예시 다', 재직상태: '휴직' }), row('a', { 이름: '예시 가', 재직상태: '재직', 역할: '강사' })] }); assert.deepEqual([R.names, R.say], [['예시 가', '예시 다'], { '예시 가': '강사', '예시 다': '휴직' }]);
});
