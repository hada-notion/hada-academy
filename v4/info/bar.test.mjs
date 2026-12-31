import { test } from 'node:test'; import assert from 'node:assert/strict'; import { BAR } from './bar.mjs'; import { reads } from '../server/reads.mjs';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
test('저장 표시: 0.5초 안에 끝나면 안 보임 · 넘기면 보이고 모두 끝나면 사라짐', async () => {
  let n = 0; const off = BAR.watch(() => n++); BAR.save(wait(50)); await wait(620); assert.deepEqual([BAR.saving(), n], [false, 0]);
  BAR.save(wait(700)); BAR.save(wait(900).then(() => { throw 1; })).catch(() => {}); await wait(600); assert.equal(BAR.saving(), true); await wait(200); assert.equal(BAR.saving(), true); await wait(250); assert.deepEqual([BAR.saving(), n], [false, 2]); off();
});
test('고른 줄의 단추: 놓은 자리만 치움 · 같은 글이면 다시 안 그림 · 넷까지', () => {
  const a = {}, b = {}; let n = 0, did = ''; const off = BAR.watch(() => n++), L = [1, 2, 3, 4, 5].map((k) => ({ label: '일' + k, run: () => { did += k; } }));
  BAR.acts(a, L); BAR.acts(a, L.slice()); BAR.acts(b, []); assert.deepEqual([BAR.list().length, n], [4, 1]); BAR.run(1); assert.equal(did, '2'); BAR.acts(a, []); assert.deepEqual([BAR.list().length, n], [0, 2]); off();
});
test('저장인 일만 셈: 미리 보기 · 읽기 · 기기 설정은 아님', () => {
  const R = reads(async () => ({ ok: true }), () => {}), is = (op) => R.saves({ op });
  assert.deepEqual(['edits', 'create', 'fixPay', 'confirmFees', 'sendReports', 'completeProgress'].map(is), Array(6).fill(true));
  assert.deepEqual(['slice', 'sendPreview', 'addDocFile', 'setViewPref', 'markRead', 'threadList', 'guardianLink', 'reportFill', 'search'].map(is), Array(9).fill(false));
});
