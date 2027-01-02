// 접는 칸(메뉴 구성의 항목 fold — 수강료의 수강료 조정 · 청구금액 조정) → 그 줄의 딸린 목록(subs). 칸을 누르면 보조창의 그 목록으로 감
//   withFolds(m, at 메뉴 찾기) → 딸린 목록을 더한 메뉴 구성(접는 칸이 없으면 그대로)
//   같은 표를 이미 딸린 목록으로 가진 윗자료(경로의 메뉴 — 수강)가 있으면 그 선언을 그대로(같은 창은 같은 로직), 없으면 줄에 실려 온 목록(inline)을 그림
//   own = 목록의 주인 id 가 든 열(줄 id 가 "수강|달"처럼 겹친 메뉴) · inline { rows 줄에 온 목록 이름, eq 다시 읽을 때 거를 열, fields } · add.set { 서버 칸: 이 줄의 열 }
// 규칙: 서버 저장소 docs/화면-창구-연결.md 판 155 · 158(fold), docs/결정/화면/보조창-한-단계-들어가기.md
export function withFolds(m, at) {
  const F = (m.fields || []).filter((f) => f.fold && !f.hide); if (!F.length) return m;
  const above = (m.path || []).map((p) => p.menu && at(p.menu)).filter(Boolean).flatMap((x) => Object.values(x.subs || {})), subs = Object.assign({}, m.subs);
  F.forEach((f) => { const d = f.fold, own = Object.values(d.set).find((c) => /id$/.test(c)) /* 주인 id 열(서버가 준 차례는 믿지 않음) */, twin = above.find((P) => P.table === d.table && P.view);
    subs[f.key] = twin ? Object.assign({}, twin, { own }) : { name: f.name, noun: d.noun, unit: "개", table: d.table, own, inline: { rows: d.rows, eq: own, fields: d.fields }, cols: d.fields.map((x) => x.name), add: { set: d.set, fields: d.fields.map((x) => (x.c ? Object.assign({}, x, { key: x.c }) : x)) }, edit: true, drop: true, empty: f.name + "이 없습니다" }; if (m.shut && (m.shut.cols || []).includes(f.key)) subs[f.key].shut = m.shut; /* 그 칸이 잠긴 줄(확정한 달)에서는 추가를 누를 때 바로 까닭을 알림 */ });
  const placed = new Set((m.sections || []).flatMap((s) => s.part || [])), keys = (s) => F.filter((f) => f.section === s.key && !placed.has(f.key) /* 메뉴 구성이 제 섹션을 준 목록(수강료 조정 · 청구금액 조정, 대표 270102) */).map((f) => f.key);
  return Object.assign({}, m, { subs, fields: m.fields.map((f) => (f.fold ? Object.assign({}, f, { sub: f.key }) : f)), sections: (m.sections || []).map((s) => (keys(s).length ? Object.assign({}, s, { part: (s.part || []).concat(keys(s)) }) : s)) });
}
/* 줄에 실려 온 목록 → 딸린 목록이 읽는 꼴(줄마다 { row, cells }). 이름으로 보이는 칸(text)은 보기만, 나머지는 그 표의 제 칸 */
export const inlineRows = (P, L) => (L || []).map((a) => ({ row: a.id, cells: Object.fromEntries(P.inline.fields.map((f) => [f.name, f.text ? { v: a[f.text] } : { v: a[f.key], src: { t: P.table, id: a.id, c: f.c || f.key } }])) }));
