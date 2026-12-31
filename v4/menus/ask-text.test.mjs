import test from 'node:test';
import assert from 'node:assert/strict';
import { askText } from './ask-text.mjs';

test('확인 창(실사용 261231): 누구를 어느 것에 넣는지 같이 보임 · 여러 줄이면 줄의 칸은 뺌 · 적지 않은 일은 안내 줄만', () => {
  const row = { 제목: '2026.12.19(토) 10:00 수업', 담당: '예시 강사' }, say = (k) => ({ 학생: '예시 학생' }[k] || ''), text = (r) => (k) => r[k] || '', Q = { who: ['학생'], row: ['제목', '담당'] };
  assert.equal(askText(Q, say, [row], text), '예시 학생 · 2026.12.19(토) 10:00 수업 · 예시 강사');
  assert.equal(askText({ ...Q, note: '안내' }, say, [row, row], text), '예시 학생 · 안내'); assert.equal(askText({ note: '안내' }, null, [row], text), '안내'); assert.equal(askText({}, say, [row], text), '');
});
