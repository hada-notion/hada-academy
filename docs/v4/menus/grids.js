// 메뉴의 본문 부품(part) → 격자 · 교차표 한 장. 모양은 마스터(cross/draw.js 교차표)가, 여기는 어느 열이 어느 자리인지만.
//   GRIDS[part](h) → (줄들, 탭이 거는 값) → 글 또는 ""(그릴 것이 없음). h = { val(줄, 열) 보이는 글, id(줄, 열) 서버가 준 값, names(줄, 열) → [이름] 여럿이 든 칸, tone(열, 값, 색 이름(있으면 이 색)) → [바탕, 글자, 띠], opts(열) → [값], lists(보기 이름) → 읽어 둔 줄 [{ row, cells }], at(줄, 칸), face(열, 값) → 표지 + 이름, makes() 더할 수 있는가, day() 보고 있는 주의 첫날(없으면 날짜 없는 한 주), today() }
//   줄 · 칸 모양을 고르는 부품은 셋째로 { icon 아이콘으로, icons { 값: 아이콘 } }를 받음(FACE[part] = { col 어느 열의 값, icons 처음 아이콘 }) · 여러 부로 나뉘는 부품은 parts(줄들, 모양) → [{ t 부 이름, s 작은 글, html }](인쇄는 부마다 새 장)
//   PICKS[part] = 같이 읽어 둘 보기 · LINK[part] = 고른 칸을 한 번 더 누르면 그 자료로 가는 열
import { style } from "../core/dom.js?v=51344734";
import { blank, card, crossCss, crossHtml } from "../cross/draw.js?v=51344734";
export const PICKS = { "주간시간표": ["직원목록"], "과목지도": ["코스목록", "단계목록", "과목목록"] }, LINK = { "과목지도": "라이브러리" };
/* 출결 결과의 처음 아이콘(대표 261225 — 서버 저장소 docs/기준/화면/보기-어긋남-261219.md 14장 #14). 출결의 교차표는 숨기기에서 아이콘을 고르면 이 그림부터 · 법정서류의 출석부 탭은 선언(look 의 face)이 처음부터 아이콘 */
const CAME = { col: "결과", icons: { "출석": "check", "지각": "clock", "결석": "x" } };
export const FACE = { "출석목록": CAME };
export const GRIDS = {
  /* 과목마다 지도 하나: 줄 = 코스 · 열 = 단계 · 칸 = 교재 한 권 */
  "과목지도": (h) => (rows, cut) => {
    style(crossCss);
    const own = h.branch(), free = h.edits && !!cut && !!own;   /* 지도는 관 × 과목마다 하나 — 고치기도 그 하나를 볼 때만 */
    const axis = (view, no) => h.lists(view).filter((x) => (!cut || h.at(x, "과목") === cut) && (!own || h.at(x, "관id") === own)).sort((a, b) => h.at(a, "순서") - h.at(b, "순서")).map((x, i) => ({ k: x.row, t: (no ? i + 1 + ". " : "") + h.at(x, "이름"), s: cut ? "" : h.at(x, "과목") }));
    const ys = axis("코스목록"), xs = axis("단계목록", true), at = new Map(rows.map((row) => [h.id(row, "코스id") + "|" + h.id(row, "단계id"), row])); if (!free && (!ys.length || !xs.length)) return "";
    return crossHtml({ more: free ? { x: "+ 단계", y: "+ 코스" } : null, name: "과목 지도", live: true, wide: true, frame: true, corner: "코스", say: [cut && cut + " 지도", "코스 " + ys.length, "단계 " + xs.length, ys.length && xs.length ? "칸 " + ys.reduce((n, y) => n + xs.filter((x) => at.has(y.k + "|" + x.k)).length, 0) + "/" + ys.length * xs.length + " 채움" : "코스와 단계를 추가하면 칸에 교재를 넣을 수 있습니다"].filter(Boolean).join(" · "), ys, xs, cell: (y, x) => { const row = at.get(y.k + "|" + x.k); return row ? card(row, h.val(row, "라이브러리"), [h.val(row, "전체단원") && h.val(row, "전체단원") + h.val(row, "단위"), "클래스 " + (h.val(row, "클래스수") || 0) + "곳"].filter(Boolean).join(" · ")) : free ? blank(y.k + "|" + x.k, "+ 교재") : ""; } });
  },
};
