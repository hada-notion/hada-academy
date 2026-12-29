// 추가 창 맨 위에서 구분을 골라 저장할 표를 가름 — 메뉴 구성의 add.kinds. 어느 메뉴인지 모른다(구분 이름 · 표 · 칸이 모두 구성에 있음).
//   kindsOf(K, has(열) 주인 줄에 그 값이 있나) — 구분의 own 열이 주인 줄에 비었으면 그 구분은 없음(보강 출석일 때만 「놓친 기록」) · 남은 구분이 없으면 구분 칸도 없음
//   kindsOf(K = { key 구분 칸, name, first 처음 구분(= 원래 칸들), of { 구분: { t 표, by 주인 칸, noun, crew 함께 고른 사람들을 적을 칸(있으면 그 사람들에게만 — 과제), then { op, arg } 만든 뒤 부를 말, fields } } })
//     share { 저장할 칸: 원래 칸 | [원래 칸들 — 먼저 적힌 것] } = 그 구분도 원래 칸을 같이 씀(세 구분이 같은 칸 · 같은 순서 — 대표 261229) · 원래 칸 자리에 "~이름" 을 적으면 pick 의 둘째 값(창이 풀어 준 값)에서 읽음
//     → { fields(원래 칸들) → 구분 칸 + 구분마다 보일 칸(다른 구분의 칸은 숨음), pick(적은 값) → { v 저장할 값, kind 그 구분의 선언(처음 구분이면 없음) } }
// 정한 것: 서버 저장소 docs/결정/화면/수업에서-학습기록-적기.md
const SEP = "__", arr = (x) => (Array.isArray(x) ? x : [x]), blank = (x) => x == null || String(x).trim() === "";
export function kindsOf(K, has) {
  const OF = Object.fromEntries(Object.entries(K.of).filter(([, Q]) => !Q.own || (has && has(Q.own)))), any = Object.keys(OF).length > 0;
  const gate = (f, L) => Object.assign({}, f, { when: { and: [f.when || {}, { col: K.key, is: L }] } }), users = Object.entries(OF).filter(([, Q]) => Q.share).map(([n]) => n);   /* 원래 칸들을 같이 쓰는 구분들(share 가 있으면 원래 칸 모두가 보임 — 같은 칸 · 같은 순서) */
  return {
    fields: (base) => !any ? base : [{ key: K.key, name: K.name, input: "고르기", opts: [K.first].concat(Object.keys(OF)), start: { is: K.first }, need: true, ...(K.colors ? { colors: K.colors } : {}) /* 색 · 순서를 읽고 고칠 옵션 목록(값은 그대로) */ }]
      .concat(base.map((f) => gate(f, [K.first].concat(users))), Object.entries(OF).flatMap(([n, Q]) => Q.fields.map((f) => gate(Object.assign({}, f, { key: n + SEP + f.key }, f.unitBy ? { unitBy: Object.assign({}, f.unitBy, { col: n + SEP + f.unitBy.col }) } : {} /* 단위를 주는 칸도 같은 구분의 칸 */), [n])))),
    free: (get) => any && get(K.key) !== K.first,   /* 처음 구분이 아니면 「이미 적은 것」을 따지지 않음(학습을 적은 교재로 과제 · 테스트도 냄) */
    pick(v, flat) {
      const n = v[K.key], Q = OF[n], pre = n + SEP;
      if (!Q) { const { [K.key]: a, ...rest } = v; return { v: rest }; }
      const F = flat || v, same = Object.entries(Q.share || {}).map(([col, s]) => [col, arr(s).map((k) => F[k]).find((x) => !blank(x))]).filter(([, x]) => !blank(x));
      return { kind: Q, v: Object.fromEntries(same.concat(Object.entries(v).filter(([k]) => k.startsWith(pre)).map(([k, x]) => [k.slice(pre.length), x]))) };
    },
  };
}
