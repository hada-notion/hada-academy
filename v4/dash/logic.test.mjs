import test from 'node:test';
import assert from 'node:assert/strict';
import { SEC, band, hop, calc, clean, firstCards, fits, monthly, scale, slices, tally, tones } from './logic.mjs';
const COLS = [{ key: '이름', label: '이름' }, { key: '상태', label: '상태', by: true, opts: [{ v: '등록', c: '파랑' }, { v: '퇴원', c: '회색' }] }, { key: '날짜', label: '날짜', by: true, time: true }, { key: '금액', label: '금액', num: true, won: true }];
const ROWS = [['등록', '2026.11.03', 100], ['퇴원', '2027.01.10', null], ['등록', '2027.01.11', 50], ['', '', 30]].map(([상태, 날짜, 금액]) => ({ 상태, 날짜, 금액 })), val = (r, k) => r[k];
test('최소 크기보다 작게 못 고르고 네 칸을 넘지 않음 · 없는 종류 · 없는 열은 버림', () => {
  assert.deepEqual(fits({ t: '막대', w: 1, h: '작게' }), { t: '막대', w: 2, h: '보통' }); assert.equal(fits({ t: '숫자', w: 9 }).w, 4);
  assert.deepEqual(clean([{ t: '없음' }, null, { t: '원', by: '사라진 열' }, { t: '숫자', agg: '합계', num: '사라진 열' }], COLS), [{ t: '원', by: '상태', w: 1, h: '보통' }, { t: '숫자', w: 1, h: '작게' }]); assert.deepEqual(clean([{ t: '원', by: 'x' }], [COLS[0]]), []); assert.deepEqual(clean(null, COLS), []);
});
test('처음 카드 = 줄 수 · 금액 합계 · 상태별 · 달별 · 새 줄 목록, 있는 열로만', () => {
  assert.deepEqual(firstCards(COLS, { state: '상태', date: '날짜' }).map((c) => [c.t, c.by || c.num || '']), [['숫자', ''], ['숫자', ''], ['숫자', '금액'], ['숫자', '금액'], ['원', '상태'], ['선', '날짜'], ['목록', '']]); assert.deepEqual(firstCards([COLS[0]], {}).map((c) => c.t), ['숫자', '목록']);
});
test('셈: 줄 수 · 합계 · 평균(빈 값은 빼고) · 셀 것이 없으면 null', () => {
  assert.equal(calc(ROWS, {}, val), 4); assert.equal(calc(ROWS, { agg: '합계', num: '금액' }, val), 180); assert.equal(calc(ROWS, { agg: '평균', num: '금액' }, val), 60); assert.equal(calc([ROWS[1]], { agg: '합계', num: '금액' }, val), null);
});
test('나누기: 옵션 차례 · 빈 값은 맨 뒤 · 날짜는 달로 묶고 빈 달도 채움 · 여러 값은 값마다', () => {
  assert.deepEqual(tally(ROWS, { by: '상태' }, val, COLS[1]), [{ k: '등록', n: 2 }, { k: '퇴원', n: 1 }, { k: '', n: 1 }]); assert.deepEqual(tally(ROWS, { by: '날짜' }, val, COLS[2]), [{ k: '2026.08', n: 0 }, { k: '2026.09', n: 0 }, { k: '2026.10', n: 0 }, { k: '2026.11', n: 1 }, { k: '2026.12', n: 0 }, { k: '2027.01', n: 2 }]);
  assert.deepEqual(tally([{ a: ['가', '나'] }, { a: ['가'] }], { by: 'a' }, val, {}), [{ k: '가', n: 2 }, { k: '나', n: 1 }]);
});
test('나누기: 보는 날의 달까지만 · 그 달에 줄이 없어도 0', () => {
  assert.deepEqual(tally(ROWS, { by: '날짜' }, val, COLS[2], '2026-12-10').slice(-2), [{ k: '2026.11', n: 1 }, { k: '2026.12', n: 0 }]); assert.equal(tally(ROWS, { by: '날짜' }, val, COLS[2], '2027-02-01').at(-1).k, '2027.02');
});
test('원: 다섯 조각까지 · 나머지는 그 밖 하나 · 색은 값에 매임(옵션 색이 겹치면 정한 차례)', () => {
  assert.deepEqual(slices([5, 4, 3, 2, 1, 1, 0].map((n, i) => ({ k: 'k' + i, n }))).slice(-2), [{ k: 'k4', n: 1 }, { k: null, n: 1 }]); const dot = (c) => c + '-점';
  assert.deepEqual(tones(['퇴원'], COLS[1].opts, dot), { 등록: '파랑-점', 퇴원: '회색-점' }); assert.deepEqual(tones([], [{ v: 'a', c: '파랑' }, { v: 'b', c: '파랑' }], dot), { a: '파랑-5', b: '초록-5' }); assert.deepEqual(tones([], [{ v: '미납', c: '주황' }, { v: '부분', c: '주황' }, { v: '완납', c: '초록' }], dot), { 미납: '주황-점', 부분: '파랑-5', 완납: '초록-점' }); /* 겹치는 것만 다른 색 */
  const FEE = [{ v: '청구 전', c: '회색' }, { v: '완납', c: '초록' }, { v: '취소', c: '회색' }]; assert.deepEqual(tones([], FEE, dot, ['청구 전', '완납']), { '청구 전': '회색-점', 완납: '초록-점' }); assert.deepEqual(tones([], FEE, dot, ['청구 전']), { '청구 전': '회색-점' }); assert.deepEqual(tones([], [{ v: 'a' }, { v: 'b', c: '초록' }], (c) => (c || '회색') + '-점', ['a', 'b']), { a: '파랑-5', b: '초록-점' }); /* 정한 회색은 그대로 · 안 정한 값만 다른 색 */
});
test('이번 달 · 지난달(해가 바뀌어도) · 눈금은 1 · 2 · 5 의 배수, 줄 수는 1 아래로 안 나눔', () => {
  assert.deepEqual(monthly(ROWS, { on: '날짜' }, val, '2027.01.20'.replaceAll('.', '-')), { now: 2, was: 0 }); assert.deepEqual(monthly(ROWS, { on: '날짜', agg: '합계', num: '금액' }, val, '2026-12-05'), { now: 0, was: 100 });
  assert.deepEqual(scale(3, true), [0, 1, 2, 3]); assert.deepEqual(scale(18, true), [0, 5, 10, 15, 20]); assert.deepEqual(scale(1, false), [0, 0.5, 1]);
});
test('눈금은 음수면 0 아래로도 · 0 은 늘 눈금 · 올해는 지난해와 견줌 · 비율은 숫자 카드만', () => {
  assert.deepEqual(scale(3, true, -2), [-2, 0, 2, 4]); assert.deepEqual(scale(0, true, -3), [-3, -2, -1, 0]); assert.deepEqual(scale(100, false, -300), [-300, -200, -100, 0, 100]);
  assert.deepEqual(monthly(ROWS, { on: '날짜', term: '올해' }, val, '2027-06-01'), { now: 2, was: 1 }); assert.deepEqual(clean([{ t: '숫자', agg: '비율' }, { t: '원', by: '상태', agg: '비율' }], COLS).map((c) => c.agg), ['비율', undefined]);
});
test('구역: 다음 구역 전까지가 한 구역 · 통째로 옮김 · 이름만 남김', () => {
  const n = (w, h) => ({ t: '숫자', w: w || 1, h: h || '작게' }), c = (w) => ({ t: '목록', w, h: '보통' }), S = (name) => ({ t: SEC, name });
  assert.deepEqual(clean([{ t: SEC, name: '학생', w: 9 }, { t: '없음' }], []), [S('학생')]);
  const B = (L, k = 4) => band(L, k).map((x) => x.span + (x.join ? 'j' : '') + (x.tail ? 't' : ''));
  assert.deepEqual(B([S('가'), n(), n(), n(), n(), c(2), c(2)]), ['12', '3t', '3jt', '3jt', '3j', '6', '6']);
  assert.deepEqual(B([S('가'), n(), n(), n(), S('나'), n(), c(2)]), ['12', '4t', '4jt', '4j', '12', '3', '6']);   /* 셋이면 폭을 나눠 채움 · 하나는 그대로 */
  assert.deepEqual(B([n(), n(), c(2)]), ['3t', '3j', '6']); assert.deepEqual(B([n(), n(1, '보통')]), ['6', '6']); assert.deepEqual(B([n(), n(), n()], 2), ['6t', '6j', '12']) /* 두 칸(좁은 폭)에서 혼자 남으면 한 줄을 다 씀 */; assert.deepEqual(B([n(), n(), c(2)], 3), ['6t', '6j', '8']);
  const is = (x) => x.length > 1, go = (t, i, d) => { const r = hop(t.split(' '), i, d, is); return r && [r.L.join(' '), r.at]; };
  assert.deepEqual(go('가가 a b 나나 c', 3, -1), ['나나 c 가가 a b', 0]); assert.deepEqual(go('가가 a b 나나 c', 0, 1), ['나나 c 가가 a b', 2]); assert.equal(go('가가 a', 0, 1), null); assert.deepEqual(go('z 가가 a 나나 b 다다', 1, 1), ['z 나나 b 가가 a 다다', 3]); assert.deepEqual(go('a b', 0, 1), ['b a', 1]); assert.equal(go('a b', 1, 1), null);
});
test('좁은 화면(두 칸): 숫자만 나란히 · 차트와 목록은 한 줄에 하나(대표 261231)', () => {
  const n = { t: '숫자', w: 1, h: '작게' }, pie = { t: '원', w: 1, h: '보통' }, list = { t: '목록', w: 1, h: '보통' };
  assert.deepEqual(band([n, n, pie, list], 2).map((x) => x.span), [6, 6, 12, 12]); assert.deepEqual(band([n, pie, n], 2).map((x) => x.span), [12, 12, 12]); assert.deepEqual(band([pie, list], 4).map((x) => x.span), [3, 3]);
});
test('보드 카드도 나눌 열이 있어야 하고, 줄을 보이는 카드는 최소 크기를 지킴(대표 261231)', () => {
  const [b] = clean([{ t: '보드', by: '상태' }], COLS); assert.equal(b.t, '보드'); assert.equal(b.by, '상태'); assert.deepEqual(clean([{ t: '표' }, { t: '카드' }, { t: '피드' }], COLS).map((c) => c.t), ['표', '카드', '피드']);
});
