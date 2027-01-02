// 보조창의 탭(정보 다음) — sideTabs(명세) → [{ t 탭 선언, own 부품 하나를 그리는 탭인가 }] 보이는 차례대로. 본문은 정보 바로 다음(대표 261228)
// 있던 줄의 보조창(view/set.js)과 새로 추가하는 창(view/cal-form.js)이 같은 탭을 보이게 하는 한 곳(대표 270103)
import { tabSeat } from "../core/seat.mjs?v=b80e95f3";
import { josa } from "../core/josa.mjs?v=b80e95f3";
import { groupsOf } from "../info/logic.mjs?v=b80e95f3";
export function sideTabs(x) {
  const of = (own) => (t) => ({ key: t.key || t.label, label: t.label, after: t.after, t, own });
  const L = tabSeat((x.panels || (x.item || {}).tabs || []).filter((t) => !t.alone && (t.spec || t.wait || t.list || t.board)).map(of(false)), (x.side || []).map(of(true)));
  return L.filter((p) => p.t.doc).concat(L.filter((p) => !p.t.doc));
}
/* 추가하는 창의 정보 = 있던 자료의 보조창과 같은 묶음 · 같은 칸(대표 270103 "공용규칙으로 정해서 공용화면으로"). 표의 새 줄(view/page.js)과 적는 창(view/cal-form.js)이 함께 씀.
   newGroups(열 전부, 묶음, 감춘 열, own [주인이 정해 주는 칸]) → 묶음. 저절로 정해지는 칸은 빈 채로 보이고 못 고침 · 딸린 목록은 제목과 「없습니다」 한 줄 */
export const OWN = "추가하는 자리에서 정해집니다", LATE_COL = "추가한 뒤에 적을 수 있습니다";
/* 적는 창의 칸 = 그 자료의 열 전부 — 적을 수 있는 것은 창이 다듬은 열(mine), 나머지는 보기만 */
export const allCols = (cols, mine) => cols.map((c) => mine.find((x) => x.key === c.key) || (c.ro ? c : Object.assign({}, c, { ro: LATE_COL, edit: null })));
const none = (D) => ({ key: D.key, draw: (host) => { host.innerHTML = '<div class="sl-no"></div>'; const n = D.noun || D.title || "목록"; host.firstChild.textContent = n + josa(n, "이", "가") + " 없습니다"; return { editing: () => false, destroy() {} }; } });
export const newGroups = (cols, G, hide, own) => groupsOf(cols.filter((c) => !c.btn).map((c) => ((own || []).includes(c.key) ? Object.assign({}, c, { ro: OWN, edit: null }) : c)), G, hide, "정보").map((g) => Object.assign({}, g, { subs: g.subs.map((D) => (D.wait ? D : none(D))) }));
