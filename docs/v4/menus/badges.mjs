// 왼쪽 메뉴의 숫자 배지 — 어느 메뉴에 무엇을 세는지 여기 표 한 곳. 늦음 · 실패 · 대기만 세고 0이면 안 보임.
//   badges({ call 창구, menus() 볼 수 있는 큰 메뉴들, branch() → 관 id(전체 관이면 빈 값), paint() }) → { num(메뉴 key) → 수, read(true 저장 뒤 — 바로 · "soon" 목록이 달라짐 — SOON 안에는 안 셈 · 없으면 REST 안에는 안 셈) }
//   그 메뉴의 탭 · 칩과 같은 조건으로 셈(menus 구성의 tabs · chipIs) — 누르면 나오는 줄 수와 같음
// 기준: 서버 저장소 docs/결정/화면/사이드-배지-여덟.md(대표 261209) · 상담 배지는 상담-진행-상태-빼기.md 로 빠짐
import { condOf, whereOf } from "../core/cond.mjs?v=2519d3a4";
import { dayOf, span, ymd } from "../core/span.mjs?v=2519d3a4";
import { cellText } from "../server/rows.mjs?v=2519d3a4";

const REST = 60000, SOON = 15000;   /* 다시 셀 때까지(ms) · SOON = 목록이 달라졌다는 알림(메뉴를 오갈 때마다 옴)에 다시 세는 사이 */
const due = (today) => (get) => { const d = dayOf(get("날짜")); return !!d && d <= today; }, past = (now) => (get) => !get("결과") && !!get("끝") && get("끝").slice(0, 5) <= now;
/* 무엇을 세는지는 메뉴 명세의 alarm(서버 선언 data-decl.mjs ALARMS)에 있다 — 메뉴 이름으로 가르지 않음. alarm = { is 그 메뉴의 탭 또는 칩 이름 · unit 세는 기간(그 메뉴가 처음 보이는 기간) · hit 더 거르는 규칙의 이름 }
   HITS: due = 날짜가 오늘까지인 것 · past = 결과가 없고 끝 시각이 지난 것 */
const HITS = { due: (today) => due(today), past: (today, now) => past(now) };
/* 줄들 가운데 셀 줄의 수. x = 그 메뉴의 alarm(hit 은 이름 또는 함수) · m = 메뉴 구성 */
export function countIn(m, x, rows, today, now) {
  const tabs = [].concat(x.is || []).map((n) => (m.tabs || []).find((t) => t.name === n) || (m.chipIs || {})[n]); if (tabs.some((t) => !t)) return 0;   /* is 가 여럿이면 그 가운데 하나에 맞는 줄 */
  const any = tabs.map((t) => condOf(t.col || t.and ? t : null, today));
  const sp = x.unit && span(x.unit, today), hits = [(get) => !any.length || any.some((f) => f(get)), condOf(whereOf(m.where), today), (typeof x.hit === "string" ? HITS[x.hit] : x.hit) ? (typeof x.hit === "string" ? HITS[x.hit] : x.hit)(today, now) : () => true, (get) => { const d = sp && dayOf(get(m.date)); return !sp || (d >= sp.from && d <= sp.to); }];
  return rows.filter((r) => { const get = (k) => cellText(r.cells[k]); return hits.every((f) => f(get)); }).length;
}
export function badges(H) {
  let N = new Map(), at = 0, of = "", turn = 0;
  return {
    num: (key) => (of === H.branch() && N.get(key)) || 0,
    async read(force) {
      const branch = H.branch(), L = H.menus().flatMap((g) => g.menus).filter((m) => m.alarm && m.view); if (!branch || !L.length) return; if (force !== true && of === branch && Date.now() - at < (force ? SOON : REST)) return; if (of !== branch) N = new Map();
      of = branch; at = Date.now(); const my = ++turn, d = new Date(), today = ymd(d), now = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      const got = await Promise.all(L.map(async (m) => { const x = m.alarm, sp = x.unit && span(x.unit, today), r = await Promise.resolve(H.call(Object.assign({ op: "slice", name: m.view, branch }, sp ? { range: { from: sp.from, to: sp.to }, month: sp.from.slice(0, 7) } : {}))).catch(() => null); return [m.key, r && r.ok && r.rows ? countIn(m, x, r.rows, today, now) : null]; }));
      if (my !== turn) return; const was = JSON.stringify([...N]); N = new Map(got.map(([k, n]) => [k, n == null ? N.get(k) || 0 : n]));   /* 못 읽은 것은 앞 숫자 그대로 */ if (JSON.stringify([...N]) !== was) H.paint();
    },
  };
}
