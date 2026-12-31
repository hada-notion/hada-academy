// 표에 붙여넣기 작동 층 시험 — 메뉴와 무관한 예시 칸
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX, plan } from './logic.mjs';
import { cellFor, named, pack, take, unpack } from './own.mjs';

const COLS = [{ key: 'name', label: '이름', names: ['성명', '번호표'] }, { key: 'no', label: '번호표', ro: '자동' }, { key: 'phone', label: '연락처', kind: '전화' }, { key: 'memo', label: '메모' }];
const DB = { r1: { name: '예시 하나', phone: '010-0000-0001' }, r2: { name: '예시 둘' } }, bad = { t: '틀림', err: '꼴' };
const go = (text, o = {}) => plan(text.split('\n').map((l) => l.split('|')), Object.assign({ cols: COLS, order: ['name', 'no', 'phone', 'memo'], rows: ['r1', 'r2'], at: { row: 'r1', col: 'name' }, need: ['name'], value: (r, c) => DB[r][c] || '',
  check: (c, t) => (t === '틀림' ? { v: '', err: '꼴' } : { v: t, err: '' }), keys: (v) => (v.name && v.phone ? [v.name + v.phone] : []), have: ['예시 하나010-0000-0001'] }, o));

test('겹치는 줄 = 고치기(빈 칸도 그대로) · 넘친 줄 = 새 줄(빈 칸은 뺌) · 틀린 값은 까닭과 함께 남김 · 못 고치는 칸은 셈만', () => {
  const p = go('틀림|\n가|3\n나|틀림\n|', { at: { row: 'r2', col: 'phone' } }); assert.deepEqual(p.set, [{ row: 'r2', col: 'phone', v: bad }, { row: 'r2', col: 'memo', v: '' }]); assert.deepEqual(p.add, [{ phone: '가', memo: '3' }, { phone: '나', memo: bad }]);
  const q = go('|5\n|', { at: { row: 'r1', col: 'name' } }); assert.equal(q.ro, 1); assert.equal(q.clash, 0);
});
test('머리글까지 복사 = 이름으로 맞춤 · 모두 새 줄(고른 칸과 상관없음) · 모르는 · 못 고치는 · 겹친 열은 뺀 이름으로 · 이름표가 다른 이름보다 먼저', () => {
  const p = go('메모|성명|비고|번호표|이름\n하나|예시 셋|x|7|y'); assert.deepEqual([p.set, p.add], [[], [{ memo: '하나', name: '예시 셋' }]]); assert.deepEqual(p.skip, ['비고', '번호표', '이름']);
  assert.deepEqual(go('성명\n예시 셋').add, [{ name: '예시 셋' }]); assert.equal(go('메모|그 밖\n가|나').skip.length, 0, '한 칸만 우연히 같은 것은 머리글이 아님'); assert.ok(go('이름|메모').why); assert.equal(go('메모').why, '');
});
test('고른 칸이 없음 · 줄이 없음 = 모두 새 줄 · 첫 보이는 열부터 / fresh = 고른 열부터 새 줄', () => {
  assert.deepEqual(go('가|1|틀림\n나', { at: null, rows: [] }).add, [{ name: '가', phone: bad }, { name: '나' }]); assert.deepEqual(go('메모글', { at: { row: 'r1', col: 'memo' }, fresh: true }).add, [{ memo: '메모글' }]);
});
test('이름이 달라지는 줄 수: 두 줄 넘게 붙일 때만 · 같은 이름 · 빈 이름은 세지 않음 · 값 하나를 범위에 넣는 것도 아님', () => {
  assert.equal(go('예시 하나\n예시 다름').clash, 1); assert.equal(go('다름').clash, 0); assert.equal(go('가\n가', { one: true }).clash, 0); assert.equal(go('예시 하나\n').clash, 0);
});
test('이미 있는 줄 · 붙인 줄끼리 같은 줄은 뺌 · 너무 많으면 까닭', () => {
  const p = go('예시 하나||010-0000-0001\n가||1\n가||1\n가||2', { at: null }); assert.equal(p.dup, 2); assert.deepEqual(p.add.map((x) => x.phone), ['1', '2']); assert.ok(go(Array(MAX + 2).fill('가').join('\n')).why.startsWith('한 번에'));
});

const SEX = { key: 'sex', label: '성별', input: '고르기', opts: () => [{ v: '남' }, { v: '여' }] }, ID = { 하나중: 'sc1', 둘중: 'sc2' }, SCH = { key: 'sch', label: '학교', input: '고르기', opts: [{ v: '하나중' }], id: (t) => ID[t] || '' }, HOLD = { key: 'hold', label: '보류', input: '체크' }, BIRTH = { key: 'birth', label: '생일', input: '날짜', kind: '날짜', also: '추정' }, MEMO = { key: 'memo', label: '메모' };
const ALL = [SEX, SCH, HOLD, BIRTH, MEMO], own = (...L) => [unpack(pack([L]))[0]], put = (cells, col, order = ALL.map((c) => c.key)) => plan(cells, { cols: ALL, order, rows: ['r1'], at: { row: 'r1', col }, need: [], value: () => '', check: (c, t) => ({ v: t, err: '' }), have: [] });
test('밖에서 온 글: 고르기 칸은 목록의 이름과 똑같을 때만 · 체크는 받지 않음 · 뺀 값 수(빈 칸은 세지 않음)', () => { const p = put([['남', '하나중', 'true', '2012-05-20', '글']], 'sex'); assert.deepEqual(p.set.map((x) => x.col), ['sex', 'sch', 'birth', 'memo']); assert.deepEqual([p.set[0].v, p.set[2].v, p.pick, p.miss], ['남', '2012.05.20', 1, 0]); const z = put([['', '']], 'sex'); assert.deepEqual([z.set.length, z.pick, z.miss], [0, 0, 0]);
  const q = put([['남자', '셋중']], 'sex'); assert.deepEqual([q.set.length, q.miss, q.pick], [0, 2, 0], '비슷한 이름은 받지 않음'); assert.deepEqual([named({ key: 'k', input: '고르기', opts: [{ v: 'a', t: '가' }, { v: 'b', t: '가' }, { v: 'c', t: ' 나 ' }] }, '가'), named({ key: 'k', input: '고르기', opts: [{ v: 'c', t: '나' }] }, ' 나 '), named({ key: 'k', input: '고르기', many: true, opts: ['가'] }, '가'), named({ key: 'k', input: '고르기', opts: ['가'], id: () => '' }, '가')], [undefined, 'c', undefined, undefined], '같은 이름이 둘 · 여럿 고르기 · 가릴 수 없는 이어진 값'); });
test('우리 표에서 복사한 것: 같은 종류의 칸끼리 받음 · 빈 값은 비움 · 다른 종류는 뺌 · 글 칸에는 이름 글자로', () => {
  const p = put(own(cellFor(SEX, '여', '여'), cellFor(SCH, '하나중', '하나중'), cellFor(HOLD, true, true), cellFor(BIRTH, '2012.05.20', '2012.05.20', '')), 'sex'); assert.deepEqual(p.set.map((x) => x.v), ['여', '하나중', true, '2012.05.20']); assert.equal(p.pick, 0);
  assert.deepEqual(put(own(cellFor(SEX, '', ''), cellFor(SCH, '', ''), cellFor(HOLD, false, false)), 'sex').set.map((x) => x.v), ['', '', false]); const q = put(own(cellFor(SEX, '여', '여')), 'sch'); assert.deepEqual([q.set.length, q.pick], [0, 1]);
  assert.equal(put(own(cellFor(SCH, '하나중', '하나중')), 'memo').set[0].v, '하나중'); assert.deepEqual([put(own(cellFor(HOLD, true, true)), 'memo').pick, put(own(cellFor(HOLD, false, false)), 'memo').pick], [1, 0]);
});
test('표시를 믿지 않음: 지금 목록에 없는 값 · 가릴 수 없는 값 · 꼴이 틀린 표시', () => {
  assert.equal(take(SCH, { t: '하나중', k: '고르기:sch', v: 'other' }), undefined); assert.equal(take(SCH, cellFor(SCH, '둘중', '둘중')), undefined); assert.equal(take(SCH, cellFor(SCH, '모름중', '모름중')), undefined); assert.equal(put(own(cellFor(SCH, '모름중', '모름중')), 'sch').pick, 1);
  ['', 'x', '{}', '{"rows":[]}', '{"rows":[[1]]}', '{"rows":[[{"t":1,"k":"","v":""}]]}', 'null'].forEach((t) => assert.equal(unpack(t), null, t));
});
test('추정 날짜: 추정인 채로 · 글 칸에는 보이는 글로 · 추정 표시가 없는 날짜 칸은 뺌', () => {
  const c = cellFor(BIRTH, '2012.01.01', '2012.01.01', '2012'); assert.equal(put(own(c), 'birth').set[0].v, '2012(추정)'); assert.equal(put(own(c), 'memo').set[0].v, '2012(추정)'); assert.equal(take({ key: 'd', input: '날짜' }, c), undefined);
});

test("딸린 목록에 들어갈 값(side): 못 고치는 칸이어도 버리지 않고 따로 모음 · 꼴이 틀리면 뺀 수만", () => {
  const cols = [{ key: "이름", label: "이름", input: "글" }, { key: "번호", label: "보호자 연락처", input: "글", ro: "잠김", side: {} }];
  const p = plan([["가", "010-0000-0001"], ["나", "x"], ["다", "010-0000-0003"]], { cols, order: ["이름", "번호"], rows: ["r1"], at: { row: "r1", col: "이름" }, need: ["이름"], value: () => "", have: [], check: (c, t) => (t === "x" ? { err: "꼴" } : { v: t }) });
  assert.deepEqual([p.side, p.bad, p.ro, p.add.length], [[{ row: "r1", col: "번호", v: "010-0000-0001" }, { n: 1, col: "번호", v: "010-0000-0003" }], 1, 0, 2]);
});

test('태그 칸(free): 밖에서 온 글은 목록에 없어도 받음 — 쉼표로 여럿 · 같은 것은 한 번', () => {
  const p = plan([['등록, 상담,등록']], { cols: [{ key: 'tag', label: '태그', input: '고르기', opts: [], free: true }], order: ['tag'], rows: ['r1'], at: { row: 'r1', col: 'tag' }, need: [], value: () => '', check: (c, t) => ({ v: t, err: '' }), have: [] });
  assert.deepEqual([p.set, p.miss], [[{ row: 'r1', col: 'tag', v: '등록, 상담' }], 0]);
});
