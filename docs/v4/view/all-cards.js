// 전체 관 현황의 카드 — 모든 관의 합과 관마다의 값(창구 personBoard 의 who 「전체」 답)을 그림. 관마다 한 색(BRANCH.hue)을 일정 · 그림 · 이름표에 같이 씀. 카드를 놓고 누르는 일은 view/cards.js.
//   카드(서버 메뉴 구성의 cardIs) = { all 값 이름, t 없으면 숫자 · "선"(값이 여럿이면 모든 관의 합을 선 여럿으로, 하나면 관마다 한 선) · "막대"(all "학년" — 관 색으로 쌓음) · HALLS(관마다 카드 한 장, cells = 숫자 카드 이름들), unit, warn }
//   allNum(카드, 답, 관 수를 적을 폭인가) · allDraw(카드, 답) · hallCards(카드, 카드들, 답, 이름 → 글) → 글 · hallTag(관 id, 이름) → 이름표 글
//   누를 자리: data-hall 관 id · data-k 카드 이름(없으면 그 관의 첫 화면)
// 규칙: 서버 저장소 docs/결정/화면/전체-관-현황-대시보드.md
import { css, esc } from "../core/dom.js?v=9ceedcc8";
import { lines, stacks } from "../dash/face.js?v=9ceedcc8";
import { numBody } from "../dash/num.js?v=9ceedcc8";
import { pickCell, toneOf } from "../inputs/pick-board/draw.js?v=9ceedcc8";
import { BRANCH } from "../server/branch.js?v=9ceedcc8";

export const ofHalls = (c) => !!c && !!c.all && c.all !== true;   /* all 이 글자 · 목록 = 모든 관의 값을 그리는 카드 · true = 줄을 자르지 않는 보통 카드 */
export const HALLS = "관", FEW_HALLS = 4;   /* 이보다 많으면 숫자 아래는 관 수만, 관마다는 한 줄에 한 관 */
export const allCss = css`
.ds-c.halls{height:auto;padding:0;border:0;background:none}
.ds-c.halls>.ds-h{display:none}
.ds-c.halls>.ds-b{overflow:visible}
.ds-c.low{min-height:0}
.ds-c.warm .nu-n{color:var(--주황-7)}
.ac-tag{flex:none;margin-left:auto}
.ac-p{display:flex;gap:var(--간격-묶음);height:var(--크기-18);margin-top:var(--간격-붙임);overflow:hidden}
.ac-p>button{display:flex;align-items:center;gap:var(--간격-6);min-width:0;padding:0;border:0;background:none;font:inherit;font-size:var(--글자-12);color:var(--회색-6);white-space:nowrap;cursor:pointer}
.ac-p>button:hover>span,.ac-n:hover>span{text-decoration:underline}
.ac-p b{font-weight:var(--굵기-600);color:var(--회색-9)}
.ac-p i{flex:none;width:var(--크기-10);aspect-ratio:1;border-radius:var(--모서리-2);background:var(--c)}
.ds.nar .ac-p{height:auto;flex-direction:column;gap:0}
.ds.nar .ds-c.num:has(.ac-p){height:auto;min-height:var(--크기-130)}
.ac-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--간격-묶음)}
.ds.nar .ac-g{grid-template-columns:minmax(0,1fr)}
.ac-c{min-width:0;padding:var(--간격-묶음) var(--간격-틀);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1)}
.ac-h{display:flex;align-items:center;gap:var(--간격-칸여백);width:100%;padding:0 0 var(--간격-칸여백);border:0;border-bottom:var(--선-구분);background:none;font:inherit;text-align:left;color:var(--회색-9);cursor:pointer}
.ac-h>i{flex:none;width:var(--간격-붙임);height:var(--크기-36);border-radius:var(--모서리-2);background:var(--c)}
.ac-h>span{flex:1;min-width:0;display:grid;line-height:1.4}
.ac-h>span>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ac-h b{font-size:var(--글자-16);font-weight:var(--굵기-700)}
.ac-h small{font-size:var(--글자-12);color:var(--회색-6)}
.ac-h em{flex:none;font-size:var(--글자-12);font-style:normal;font-weight:var(--굵기-600);color:var(--강조)}
.ac-s{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--간격-칸여백);padding-top:var(--간격-칸여백)}
.ac-n{display:flex;flex-direction:column;align-items:flex-start;min-width:0;padding:0;border:0;background:none;font:inherit;font-size:var(--글자-12);color:var(--회색-6);text-align:left;cursor:pointer}
.ac-n>b{font-size:var(--글자-18);font-weight:var(--굵기-700);color:var(--회색-9)}
.ac-n>b>small{margin-left:var(--간격-2);font-size:var(--글자-12);font-weight:var(--굵기-400);color:var(--회색-6)}
.ac-n.hot>b{color:var(--주황-7)}
.ac-t{border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);overflow-x:auto}
.ac-r{display:grid;grid-template-columns:minmax(var(--크기-130),1.6fr) repeat(var(--n),minmax(var(--크기-90),1fr));align-items:center;min-height:var(--크기-44);padding:0 var(--간격-틀);border-bottom:var(--선-구분)}
.ac-r:last-child{border-bottom:0}
.ac-r.h{min-height:var(--크기-36);font-size:var(--글자-12);color:var(--회색-6)}
.ac-r.h>span:not(:first-child){text-align:right}
.ac-r .ac-n{align-items:flex-end}
.ac-r .ac-n>span{display:none}
.ac-r .ac-n>b{font-size:var(--글자-14);font-weight:var(--굵기-500)}
.ac-r .ac-h{padding:0;border:0}
.ac-r .ac-h>i{width:var(--크기-10);height:var(--크기-10)}
.ac-r .ac-h b{font-size:var(--글자-14);font-weight:var(--굵기-600)}
`;
const dot = (id) => toneOf(BRANCH.hue(id))[2], ink = (id) => '<i style="--c:var(--' + dot(id) + ')"></i>', num = (n) => n.toLocaleString("ko-KR"), say = (n, unit) => (n == null ? "–" : num(n) + (unit || ""));
export const hallTag = (id, name) => pickCell({ opts: [{ v: id, t: name, c: BRANCH.hue(id) }] }, id);
const at = (id, k) => ' type="button" data-hall="' + esc(id) + '"' + (k ? ' data-k="' + esc(k) + '"' : "");
/* 숫자 하나: 큰 수 = 모든 관(사람은 한 번만), 아래 = 관마다 — 누르면 그 관의 그 메뉴 */
export function allNum(name, c, F) {
  const P = F.places, big = numBody(say(F.sum[c.all], c.unit), null, false).replace(/<div class="nu-s"><\/div>$/, "");
  return big + (P.length > FEW_HALLS ? '<div class="nu-s">관 ' + P.length + "곳의 합</div>" : '<div class="ac-p">' + P.map((b) => "<button" + at(b.id, name) + ">" + ink(b.id) + "<span>" + esc(b.name) + "</span><b>" + say(b[c.all], c.unit === "%" ? "%" : "") + "</b></button>").join("") + "</div>");
}
const tick = (m) => ({ t: Number(m.slice(5)) + "월", tip: m.replace("-", ".") });
export function allDraw(c, F, on) {
  const say1 = (n) => say(n, c.unit), P = F.places;
  if (c.t === "막대") return stacks(F.grades.map((g) => ({ t: g.name, tip: g.name + " · " + say1(g.n) })), P.map((b) => ({ name: b.name, n: F.grades.map((g) => g.by[b.id] || 0), c: dot(b.id), say: say1 })));
  return lines(F.months.map((m) => Object.assign({}, tick(m.month), { on: !!on /* 점을 누르면 그 달 내역 */ })), Array.isArray(c.all) ? c.all.map((k) => ({ name: k, n: F.months.map((m) => m.sum[k]), say: say1 })) : P.map((b) => ({ name: b.name, n: F.months.map((m) => m.by[c.all][b.id]), c: dot(b.id), say: say1 })));
}
export const allUnder = (c, F) => (c.t === "막대" ? say(F.sum.재원생, c.unit) + (F.places.length > 1 ? " · 관마다 색" : "") : "최근 " + F.months.length + "달 · " + (Array.isArray(c.all) ? "모든 관의 합" : "관마다"));
/* 관마다: 카드 한 장(많으면 한 줄) — 이름 = 그 관의 첫 화면, 숫자 = 그 관의 그 메뉴 */
export function hallCards(c, IS, F, title, shown) {
  const K = c.cells.filter(shown), cell = (b, k) => { const x = IS[k], v = b[x.all]; return "<button" + at(b.id, k) + ' class="ac-n' + (x.warn && v > 0 ? " hot" : "") + '"><span>' + esc(title(k)) + "</span><b>" + (v == null ? "–" : num(v)) + "<small>" + esc(x.unit || "") + "</small></b></button>"; };
  const head = (b, go) => "<button" + at(b.id) + ' class="ac-h">' + ink(b.id) + "<span><b>" + esc(b.name) + "</b>" + (go ? "<small>" + esc([b.owner && "원장 " + b.owner, b.address].filter(Boolean).join(" · ")) + "</small>" : "") + "</span>" + (go ? "<em>들어가기 ›</em>" : "") + "</button>";
  if (F.places.length <= FEW_HALLS) return '<div class="ac-g">' + F.places.map((b) => '<div class="ac-c">' + head(b, true) + '<div class="ac-s">' + K.map((k) => cell(b, k)).join("") + "</div></div>").join("") + "</div>";
  return '<div class="ac-t" style="--n:' + K.length + '"><div class="ac-r h"><span>관</span>' + K.map((k) => "<span>" + esc(title(k)) + "</span>").join("") + "</div>" + F.places.map((b) => '<div class="ac-r">' + head(b) + K.map((k) => cell(b, k)).join("") + "</div>").join("") + "</div>";
}
