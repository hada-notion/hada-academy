// 카드 한 장의 얼굴 — 숫자 · 원 · 막대 · 선의 그림과 이름 · 아래 한 줄. 한 메뉴의 대시보드(dash/draw.js)와 여러 메뉴를 세는 요약 화면(view/cards.js)이 같이 쓴다.
//   faces(o, D, all() 지금 모든 줄) → { nameOf(카드), under(카드, 줄들), number(카드, 줄들, 차례), chart(카드, 줄들), none } — 모두 글(HTML)을 돌려줌. 카드 = dash/logic.mjs 의 것
//     o = { rows, noun, unit, hint, value(줄, 열), sayNum(열, 수) → 글, day() 보는 날(없으면 오늘) } · D = 열들(옵션까지 아는 것)
//   조각 · 막대 · 점에는 data-v(그 값, 날짜면 'YYYY.MM')가 붙음 — 누르면 그 줄들을 여는 것은 쓰는 쪽의 일(pieceOf 로 조건을 얻어)
//   stacks(자리들, [{ name, n, say, c }]) → 쌓은 막대 · lines(달들, [{ name, n, say, c 색(없으면 정한 차례) }]) → 선 여럿 · percent(몫) → "12.5%"
// 규칙: 서버 저장소 docs/기준/화면/조립/레이아웃-확정-261215.md 5장
import { css, esc } from "../core/dom.js?v=c4bd0948";
import { line, ring } from "../icons/icon.js?v=c4bd0948";
import { span, ymd } from "../core/span.mjs?v=c4bd0948";
import { pickCell, toneOf } from "../inputs/pick-board/draw.js?v=c4bd0948";
import { numBody } from "./num.js?v=c4bd0948";
import { calc, isBoard, isChart, isSplit, monthly, ORDER, RATIO, REST, scale, slices, tally, tones, YEAR } from "./logic.mjs?v=c4bd0948";

export const faceCss = css`
.ds{height:100%;overflow-y:auto;outline:none;font-family:var(--글꼴-기본);font-size:var(--글자-14);color:var(--회색-9)}
.ds-in{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--간격-묶음);align-items:start;padding:var(--간격-묶음) var(--간격-틀) var(--간격-틀) 0}
.ds-c{position:relative;box-sizing:border-box;grid-column:span var(--w);height:var(--크기-130);display:flex;flex-direction:column;padding:var(--간격-묶음) var(--간격-틀);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1)}
[data-vw="phone"] .ds-c:is(:not(.num),:not(.num+.num,:has(+.num))){grid-column:1/-1}   /* 휴대폰: 반쪽 폭에는 글이 잘려 한 줄에 하나, 숫자 카드만 둘씩 */
.ds-c.h1{height:var(--크기-300)}
.ds-c.h2{height:var(--크기-420)}
.ds-c:is(.cal,.tall){height:var(--크기-520)}
.ds-c.all{height:auto;min-height:var(--크기-300)}   /* 갈 메뉴가 따로 없는 목록(한 사람 · 한 클래스의 숫자)은 줄 수만큼 자람 */
.ds-c.cal>.ds-u{display:none}   /* 캘린더 = 여섯 주가 다 보이는 높이 */
.ds-h{flex:none;display:flex;align-items:baseline;height:var(--크기-24);padding-right:var(--크기-28);font-size:var(--글자-16);line-height:1.5;white-space:nowrap}
.ds-t,.ds-l>span,.ds-l[data-open]:not(.two)>small,.ds-u,.ds-x>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ds-l>span,.ds-x>span{flex:1}
.ds-m[hidden],.ds-c.num .ds-u{display:none}
.ds-t{font-weight:var(--굵기-700)}
.ds-u{flex:none;height:var(--크기-18);margin:var(--간격-붙임) 0 var(--간격-칸여백);font-size:var(--글자-12);line-height:1.5;color:var(--회색-6)}
.ds-c.num .ds-h{height:auto}
.ds-h:has(>.pd){flex-wrap:wrap;height:auto;min-height:var(--크기-24);row-gap:var(--간격-붙임)}   /* 좁은 카드 = 이름 아랫줄에 기간 — 이름이 잘리지 않게 */
.ds-h:has(>.pd)>.ds-t{flex-shrink:0;max-width:100%}
.ds-c.num .ds-t{font-weight:var(--굵기-400)}
.ds-m{flex:none;height:var(--크기-28);display:flex;align-items:center;gap:var(--간격-2);padding:0 var(--간격-6);border:0;border-radius:var(--모서리-4);background:transparent;font-family:inherit;font-size:var(--글자-13);color:var(--회색-6);cursor:pointer}
.ds-m:hover,.ds-m[aria-expanded="true"]{background:var(--회색-2)}
.ds-m.all{align-self:flex-end;height:var(--크기-26);margin:var(--간격-칸여백) calc(-1 * var(--간격-기본)) 0;padding:0 var(--간격-기본);font-size:var(--글자-12);font-weight:var(--굵기-600);color:var(--강조)}
.ds-set{position:absolute;top:var(--간격-묶음);right:var(--간격-묶음)}
.ds-set>.ds-m{width:var(--크기-28);justify-content:center;padding:0;color:var(--회색-8)}
.ds-b{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}   /* 카드 안 스크롤 없음 — 못 들어가는 줄은 dash/fit.js 가 감추고 「더 보기」로 */
.ds-b.rows{display:block;overflow:hidden;margin:0 calc(-1 * var(--간격-기본))}
.ds-c:has(>.ds-b.rows)>.ds-m.all{margin-top:var(--간격-6)}
.ds-b.rows :is(.bd,.tb,.tbx){overflow:hidden}
.ds .ds-b.rows :is(.cx.week,.cx,.bd-gr,.tb-in,.bd-in>*){padding-right:0}   /* 스크롤이 없으니 스크롤 자리도 없음 */
.ds-c.cal .week .cx-ho{display:none}   /* 한 주 카드의 좁은 머리 — 쉬는 날은 빨간 날짜로 앎 */
.ds-c.cal>.ds-b.rows{margin-top:var(--간격-칸여백)}
.ds .bd-in{padding-bottom:0}
.ds .bd.list .bd-in{padding-right:0}
/* 목록 카드의 줄 = 「사람 줄」(대표 261231): 얼굴 또는 아이콘 · 이름(굵게) · 아래에 흐린 설명 · 오른쪽에 상태와 값. 카드 보기와 같은 구성, 놓는 방향만 다름 */
.ds .bd.list .bd-r{height:var(--크기-44);min-height:0;padding:0 var(--간격-기본);gap:var(--간격-10);border-bottom:var(--선-구분);border-radius:0}
.ds .bd.list .bd-m{gap:0}
.ds .bd.list .bd-t{font-size:var(--글자-14);line-height:1.4}
.ds .bd.list .bd-i{font-size:var(--글자-12);line-height:1.4}
.ds .bd.list .bd-bk{flex:none;flex-direction:row-reverse;align-items:center;gap:var(--간격-10);width:auto;font-size:var(--글자-13)}
.ds .bd.list .bd-bk:has(.bd-ck),.ds .bd.list .bd-v:has(>.bd-ck){display:contents}
.ds .bd.list .bd-ck{order:-1;flex:none;width:var(--크기-28);height:var(--크기-28);overflow:hidden;font-size:0}
.ds .bd.list .bd-fr{width:auto;color:var(--회색-6);font-size:var(--글자-12)}
.ds .bd.list .bd-fr>small{display:inline;margin-left:var(--간격-붙임);color:inherit}
.ds .bd.card .bd-r{gap:var(--간격-6);padding:var(--간격-10) var(--간격-칸여백)}   /* 대시보드의 상자는 두 줄이 들어가게 낮게 */
.ds .bd.card .bd-i{font-size:var(--글자-12)}
.ds .bd.card .bd-bk{min-height:0;padding-top:0;border-top:0;font-size:var(--글자-13)}
.ds-l.pr{flex:none;gap:var(--간격-10);height:var(--크기-44);padding:0;border-bottom:var(--선-구분)}
.ds-pm{display:flex;flex-direction:column;line-height:1.4}
.ds-pm>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ds-pm>b{font-size:var(--글자-14);font-weight:var(--굵기-600)}
.ds-pm>small{font-size:var(--글자-12);color:var(--회색-6)}
.ds-kb{flex:1;min-height:0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(var(--크기-130),1fr);gap:var(--간격-기본);overflow:hidden}
.ds-kb>div{min-width:0;padding:var(--간격-기본);border-radius:var(--모서리-4);background:var(--회색-2);overflow:hidden}
.ds-kh{display:flex;align-items:center;gap:var(--간격-6);height:var(--크기-24);margin-bottom:var(--간격-6);font-size:var(--글자-13)}
.ds-kb small{font-size:var(--글자-12);font-weight:var(--굵기-400);color:var(--회색-6)}
.ds-kc{display:flex;flex-direction:column;margin-bottom:var(--간격-6);padding:var(--간격-6) var(--간격-10);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);cursor:pointer}
.ds-kc:hover{border-color:var(--강조)}
.ds-kc>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.4}
.ds-kc>b{font-size:var(--글자-13);font-weight:var(--굵기-600)}
.ds-no{margin:auto;color:var(--회색-6)}
/* 원 = 카드 높이만큼 크게 · 옆에는 많은 순서로 셋(넷까지면 모두) · 좁은 카드는 원만 — 나머지는 조각에 마우스를 올리면 가운데 글로(대표 261231) */
.ds-pie{flex:1;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center;gap:var(--크기-28)}
.ds-ls{flex:1;min-width:0}
@container (max-width:23em){.ds-pie>.ds-ls{display:none}}
.ds.nar .ds-l:not(.two)>small{display:none}
.ds-l.two{flex:none;flex-direction:column;align-items:stretch;gap:0;padding-block:var(--간격-붙임)}   /* 좁은 칸의 목록 줄 = 이름 아래에 값 */
.ds.nar .nu-n{font-size:var(--글자-22)}
.ds.nar .ds-c.num{padding-inline:var(--간격-칸여백)}
.ds.nar .nu-n.long{font-size:var(--글자-18)}   /* 1,000만이 넘는 금액도 두 칸에 */
.ds.nar .nu-s{height:auto;max-height:var(--크기-36);white-space:normal;word-break:keep-all}
.ds-o{position:relative;flex:none;width:min(100cqw,100cqh,var(--크기-240));aspect-ratio:1}
.ds-o>svg{display:block;width:100%;height:100%}
.ds-o path{fill:var(--c);stroke:var(--회색-1)}
.ds-o>span{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;font-size:var(--글자-22);line-height:1.3;font-weight:var(--굵기-700)}
.ds-o>span[data-at]{display:none}
.ds-o>span>small{max-width:55%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@container (max-height:8em){.ds-o>span{font-size:var(--글자-13)}.ds-o>span>small{display:none}}
.ds-pie:has([data-at]:hover) path{opacity:.35}
.ds-pie:has([data-at]:hover) .ds-o>span:not([data-at]){display:none}
${[...Array(9).keys()].map((k) => { const on = '.ds-pie:has([data-at="' + k + '"]:hover) '; return on + 'path[data-at="' + k + '"]{opacity:1}' + on + 'span[data-at="' + k + '"]{display:flex}'; }).join("\n")}
.ds-o>.long{font-size:var(--글자-13);white-space:nowrap}
.ds-ar.far,.ds-x.far{margin-left:var(--크기-64)}   /* 눈금 글이 긴 그림(1,500만) */
.ds-o small{font-size:var(--글자-12);font-weight:var(--굵기-400);color:var(--회색-6)}
.ds-l{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-24)}
.ds-l>i{flex:none;width:var(--크기-10);height:var(--크기-10);border-radius:var(--모서리-원);background:var(--c)}
.ds [data-v]{cursor:pointer}
.ds .ds-l[data-v]:hover>span{text-decoration:underline}
.ds-l>small{font-size:var(--글자-12);color:var(--회색-6)}
.ds-l[data-open]:not(.two)>span{flex:1 0 auto;max-width:70%}.ds-l[data-open]:not(.two)>small{margin-left:auto}   /* 좁으면 뒤의 값이 먼저 줄어듦 — 이름이 한 글자로 잘리지 않게(실사용 261231) */
.ds-l.bar{gap:var(--간격-칸여백);min-height:var(--크기-36)}
.ds-l>.ds-w{flex:0 0 20%}
.ds-l>b,.ds-cs b{font-weight:var(--굵기-600)}
.ds-br{flex:1;height:var(--크기-12);border-radius:var(--모서리-4);background:var(--회색-2);overflow:hidden}
.ds-br>i{display:block;width:var(--w);height:100%;border-radius:var(--모서리-4);background:var(--c,var(--파랑-4))}
.ds-ar{position:relative;flex:1;margin:var(--크기-24) 0 0 var(--크기-40);color:var(--파랑-4)}
.ds-ar>svg{color:var(--c,var(--파랑-4));position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ds-g{position:absolute;left:0;right:0;bottom:var(--h);border-bottom:var(--선-구분);font-size:var(--글자-12);color:var(--회색-6)}
.ds-g.zero{border-color:var(--회색-3)}
.ds-g>span{position:absolute;right:100%;bottom:0;padding-right:var(--간격-기본);transform:translateY(50%);white-space:nowrap}
.ds-cs{position:absolute;inset:0;display:flex}
.ds-cs>div{position:relative;flex:1;min-width:0}
.ds-cs i{position:absolute;left:50%;bottom:var(--s);transform:translateX(-50%);width:var(--크기-24);max-width:70%;height:var(--h);border-radius:var(--모서리-4) var(--모서리-4) 0 0;background:var(--c,var(--회색-3))}
.ds-cs.mon i{background:var(--파랑-4);opacity:.45}
.ds-cs i.hot{background:var(--c,var(--파랑-4));opacity:1}
.ds-cs i.pi{border-radius:0}
.ds-cs i.pi:nth-last-child(1 of i){border-radius:var(--모서리-4) var(--모서리-4) 0 0}
.ds-cs .neg i{border-radius:0 0 var(--모서리-4) var(--모서리-4)}
.ds-cs b{position:absolute;left:50%;bottom:calc(var(--n) + var(--간격-붙임));transform:translateX(-50%);font-size:var(--글자-12);color:var(--회색-9);white-space:nowrap}
.ds-cs .neg b{bottom:auto;top:calc(100% - var(--n) + var(--간격-붙임))}
.ds-cs.dot i{bottom:var(--n);width:var(--크기-10);height:var(--크기-10);transform:translate(-50%,50%);box-sizing:border-box;border:var(--선-굵게) solid var(--회색-1);border-radius:var(--모서리-원);background:var(--c,var(--파랑-4));opacity:1}
.ds-cs.dot i.hot{width:var(--크기-14);height:var(--크기-14)}
.ds-cs.dot b{bottom:calc(var(--n) + var(--간격-기본))}
.ds-cs.dot .neg b{bottom:auto;top:calc(100% - var(--n) + var(--간격-기본))}
.ds-lg{flex:none;display:flex;flex-wrap:wrap;gap:0 var(--간격-묶음)}
.ds-lg>.ds-l>span{flex:none}
.ds-x{flex:none;display:flex;margin-left:var(--크기-40);padding-top:var(--간격-붙임);font-size:var(--글자-12);line-height:1.5;text-align:center;color:var(--회색-6)}
`;
const WIDE = 8;   /* 막대는 여덟까지 세로, 넘으면 가로 줄 */
const short = (n) => (Math.abs(n) >= 1e4 ? (n / 1e4).toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + "만" : n.toLocaleString("ko-KR"));
/* 누른 값(data-v)의 줄 → { label, when 조건(core/cond.mjs) } · 날짜로 나눈 것이면 그 달 */
export function pieceOf(col, v) {
  const s = col.time && span("month", v.replace(".", "-") + "-01"); return s ? { label: s.label, when: { col: col.key, from: s.from, to: s.to } } : { label: v || col.label + " 없음", when: v === "" ? { col: col.key, has: false } : { col: col.key, is: [v] } };
}
export const percent = (x) => (Math.round(x * 1000) / 10).toLocaleString("ko-KR") + "%";
const pale = (k) => "color-mix(in srgb,var(--" + (k || REST) + ") 58%,var(--회색-1))";   /* 막대의 파랑-4 와 같은 옅기 */
/* 세로 그림 하나: X = [{ t 아래 글, tip, mark 누를 값 }] · S = [{ n [수], c 색(없으면 파랑-4), cs [막대마다의 색] }] · dot 선(점) · mon 달 막대 · whole 1 아래로 안 나눔 · hot 짙은 자리. 음수면 0 줄 아래로 */
function plot(X, S, { dot, mon, whole, hot, piles }) {   /* piles = 막대 하나를 나눠 쌓을 [{ n, c }] */
  const all = S.flatMap((s) => s.n).filter((n) => n != null) /* 빈 자리(그 시험에 없는 과목)는 건너뛰고 이음 */, T = scale(Math.max(...all), whole, Math.min(...all)), lo = T[0], pct = (n) => (((n - lo) / (T[T.length - 1] - lo)) * 100).toFixed(1), zero = +pct(0);
  const at = (n, c) => ' style="--n:' + pct(n) + "%;--s:" + Math.min(zero, pct(n)) + "%;--h:" + Math.abs(pct(n) - zero).toFixed(1) + "%" + (c ? ";--c:" + c : "") + '"', pile = (i) => { let sum = 0; return piles.map((s) => { if (!s.n[i]) return ""; const a = pct(sum), b = pct((sum += s.n[i])); return '<i class="pi" style="--s:' + a + "%;--h:" + (b - a).toFixed(1) + "%;--c:" + s.c + '"></i>'; }).join(""); }, solo = S.length === 1, far = T.some((n) => short(n).length > 4) ? " far" : "";
  return '<div class="ds-ar' + far + '">' + T.map((n) => '<div class="ds-g' + (n ? "" : " zero") + '" style="--h:' + pct(n) + '%"><span>' + short(n) + "</span></div>").join("") + (dot ? S.map((s) => line(s.n.map((n, i) => (n == null ? null : [(((i + 0.5) / X.length) * 100).toFixed(2), 100 - pct(n)])).filter(Boolean), s.c)).join("") : "") +
    '<div class="ds-cs' + (dot ? " dot" : mon ? " mon" : "") + '">' + X.map((x, i) => "<div" + x.mark + ' title="' + esc(x.tip) + '"' + (solo ? (S[0].n[i] < 0 ? ' class="neg"' : "") + at(S[0].n[i], S[0].cs && S[0].cs[i]) : "") + ">" + (piles ? pile(i) : S.map((s, j) => s.n[i] == null ? "" : "<i data-s=\"" + j + "\"" + (i === hot ? ' class="hot"' : "") + (solo ? "" : at(s.n[i], s.c)) + "></i>").join("")) + (solo && S[0].n[i] != null /* 이제 막 시작한 달은 아직 값이 없음(270101 — 오류로 현황이 통째로 멈추던 것) */ && (i === hot || (!dot && S[0].n[i])) ? "<b>" + short(S[0].n[i]) + "</b>" : "") + "</div>").join("") +
    '</div></div><div class="ds-x' + far + '">' + X.map((x) => "<span>" + esc(x.t) + "</span>").join("") + "</div>";
}
/* 선 여럿 — 달마다 견줌: months ['YYYY.MM'] 또는 달이 아닌 차례 [{ t 아래 글, tip }](시험마다 — dash/trend.js) · L = [{ name, n [달마다의 수], say(수) → 글 }]. 이름과 이 달의 수는 위 한 줄에 */
export function lines(months, L) {
  if (!L.some((x) => x.n.some((n) => n))) return none; const S = L.map((x, i) => ({ n: x.n, c: pale(x.c || ORDER[i]) })), last = months.length - 1;
  return '<div class="ds-lg">' + L.map((x, i) => '<div class="ds-l"><i style="--c:' + S[i].c + '"></i><span>' + esc(x.name) + "</span><b>" + esc(x.say(x.n[last] ?? x.n.findLast((n) => n != null))) + "</b></div>").join("") + "</div>" + plot(months.map((m, i) => (typeof m === "object" ? { t: m.t, mark: m.on ? ' data-mo="' + i + '"' : "", tip: [m.tip].concat(L.filter((x) => x.n[i] != null).map((x) => x.name + " " + x.say(x.n[i]))).join(" · ") } : { t: Number(m.slice(5)) + "월", mark: ' data-mo="' + i + '"', tip: [m].concat(L.map((x) => x.name + " " + x.say(x.n[i]))).join(" · ") })), S, { dot: true, hot: last });
}
/* 쌓은 막대 — 자리마다 L 의 수를 아래부터 쌓음: X = [{ t 아래 글, tip }] · L = [{ name, n [자리마다], c 색, say }]. 색의 뜻은 위 한 줄에 */
export function stacks(X, L) {
  const all = X.map((_, i) => L.reduce((a, x) => a + x.n[i], 0)); if (!all.some((n) => n)) return none;
  return '<div class="ds-lg">' + L.map((x) => '<div class="ds-l"><i style="--c:' + pale(x.c) + '"></i><span>' + esc(x.name) + "</span><b>" + esc(x.say(x.n.reduce((a, n) => a + n, 0))) + "</b></div>").join("") + "</div>" + plot(X.map((x, i) => ({ t: x.t, mark: "", tip: [x.tip].concat(L.length > 1 ? L.filter((q) => q.n[i]).map((q) => q.name + " " + q.say(q.n[i])) : []).join(" · ") })), [{ n: all }], { whole: true, hot: -1, piles: L.map((x) => ({ n: x.n, c: pale(x.c) })) });
}
const KAN = { "보통": 2, "크게": 4 };   /* 보드 카드의 한 칸에 보일 줄 수 */
const none = '<div class="ds-no">보일 것이 없습니다</div>';
export function faces(o, D, all = () => o.rows) {
  const C = Object.fromEntries(D.map((c) => [c.key, c])), label = (k) => C[k].label, today = () => (o.day ? o.day() : ymd(new Date())), mark = (k) => (k === null ? "" : ' data-v="' + esc(k) + '"');
  /* 적은 이름이 없으면 카드가 하는 일 그대로: 거른 값 + 나눈 열 + 세는 것 */
  function nameOf(c) {
    const R = (c.filter && c.filter.rules) || [], cut = R.length === 1 && R[0][1] === "is" && Array.isArray(R[0][2]) ? R[0][2].join(" · ") + " " : "", what = c.agg === RATIO ? RATIO : c.agg ? label(c.num) + " " + c.agg : o.noun + (c.t === "숫자" ? " 수" : "");
    return c.name || (c.on ? (c.term === YEAR ? YEAR : "이번 달") + " " : "") + cut + (isSplit(c.t) ? (C[c.by].time ? "달" : label(c.by)) + "별 " : "") + what;
  }
  const say = (c, n) => (n == null ? "–" : c.agg ? o.sayNum(c.num, n) : n.toLocaleString("ko-KR") + o.unit);
  /* 머리 아래 한 줄: 몇 개인지 · 어느 차례인지 */
  const under = (c, rows) => { const x = (c.sort || [])[0]; return isSplit(c.t) ? o.noun + (c.agg ? " " + rows.length.toLocaleString("ko-KR") + o.unit : " " + say(c, rows.length)) : rows.length.toLocaleString("ko-KR") + o.unit + (x ? " · " + (C[x[0]].time ? (x[1] === "desc" ? "최근 순" : "빠른 순") : label(x[0]) + " 순") : ""); };
  function number(c, rows, i) {
    if (c.agg === RATIO) return numBody(all().length ? percent(rows.length / all().length) : "–", { t: o.noun + " " + all().length.toLocaleString("ko-KR") + o.unit + " 중 " + rows.length.toLocaleString("ko-KR") + o.unit }, !i);
    if (c.on) { const m = monthly(rows, c, o.value, today()), d = Math.round((m.now - m.was) * 100) / 100; return numBody(say(c, m.now), { t: d ? (d > 0 ? "▲ " : "▼ ") + (c.term === YEAR ? "전년" : "전월") + " 대비 " + (d > 0 ? "+" : "") + say(c, d) : (c.term === YEAR ? "지난해" : "지난달") + (c.term === YEAR ? "와" : "과") + " 같음", up: d }, !i); }
    const st = !c.agg && D.find((x) => x.key === o.hint.state && x.by), S = st ? tally(rows, { by: st.key }, o.value, st).filter((x) => x.k) : [];   /* 줄 수 = 상태마다 몇, 합계 · 평균 = 몇 줄에서 */
    return numBody(say(c, calc(rows, c, o.value)), { t: c.agg ? o.noun + " " + (c.agg === "합계" ? rows.filter((r) => Number(String(o.value(r, c.num) || 0).replace(/,/g, ""))) /* 합계에 든 줄만 — 0원인 줄은 세지 않음 */ : rows).length.toLocaleString("ko-KR") + o.unit : S.length > 1 ? S.slice(0, 3).map((x) => x.k + " " + x.n).join(" · ") : "" }, !i);
  }
  const keyName = (c, k) => (k === null ? "그 밖" : k === "" ? label(c.by) + " 없음" : k);
  /* 보드 카드(대표 261231 시안): 값마다 한 칸 · 머리 = 배지와 수 · 줄 = 이름과 둘째 글, 누르면 그 줄(data-open). 옮기기는 그 메뉴의 보드에서 */
  function columns(c, rows) {
    const col = D.find((x) => x.key === c.by), V = tally(rows, { by: c.by }, o.value, col).filter((x) => x.n > 0), few = KAN[c.h]; if (!V.length) return none;
    return '<div class="ds-kb">' + V.map((x) => { const R = rows.filter((row) => { const v = o.value(row, c.by); return Array.isArray(v) ? v.includes(x.k) : String(v ?? "") === String(x.k ?? ""); }); return '<div><div class="ds-kh">' + (x.k ? pickCell({ opts: [(col.opts || []).find((q) => q.v === x.k) || { v: x.k, t: x.k }] }, x.k) : esc(keyName(c, x.k))) + "<small>" + x.n.toLocaleString("ko-KR") + "</small></div>" + R.slice(0, few).map((row) => '<div class="ds-kc" tabindex="0" role="button" data-open="' + esc(row) + '"><b>' + esc(o.title(row)) + "</b><small>" + esc(o.sub(row)) + "</small></div>").join("") + (R.length > few ? '<small class="ds-km">그 밖 ' + (R.length - few) + o.unit + "</small>" : "") + "</div>"; }).join("") + "</div>";
  }
  function chart(c, rows) {
    if (isBoard(c.t)) return columns(c, rows);
    const col = D.find((x) => x.key === c.by), L = tally(rows, c, o.value, col, o.day && o.day()), max = Math.max(...L.map((x) => Math.abs(x.n))); if (!L.length || !max) return none;
    const inkOf = (shown) => { const ink = tones(tally(all(), c, o.value, col).map((x) => x.k), col.opts, (n) => toneOf(n)[2], shown); return (k) => pale(ink[k]); };   /* 값마다의 색 = 옵션 색 — 원 · 막대가 같이 씀 */
    if (c.t === "원") {
      const S = slices(L, 8), sum = S.reduce((a, x) => a + x.n, 0), tone = inkOf(S.map((x) => x.k)), share = (n) => Math.round((n / sum) * 100) + "%", few = S.length > 4 ? 3 : 4, more = S.slice(few); if (!S.length) return none;
      const mid = (i, t, n, s) => "<span" + (i == null ? "" : ' data-at="' + i + '"') + (n.length > 7 ? ' class="long"' : "") + "><small>" + esc(t) + "</small>" + esc(n) + (s ? "<small>" + s + "</small>" : "") + "</span>";
      return '<div class="ds-pie"><div class="ds-o">' + ring(S.map((x, i) => ({ n: x.n, c: tone(x.k), mark: mark(x.k) + ' data-at="' + i + '"' }))) + mid(null, "합계", short(sum)) + S.map((x, i) => mid(i, keyName(c, x.k), say(c, x.n), share(x.n))).join("") + "</div>" +
        '<div class="ds-ls">' + S.slice(0, few).map((x, i) => { const t = keyName(c, x.k); return '<div class="ds-l"' + mark(x.k) + ' data-at="' + i + '" title="' + esc(t) + '"><i style="--c:' + tone(x.k) + '"></i><span>' + esc(t) + "</span>" + esc(say(c, x.n)) + "<small>" + share(x.n) + "</small></div>"; }).join("") + (more.length ? '<div class="ds-u">그 밖 ' + more.length + "개 · " + esc(say(c, more.reduce((a, x) => a + x.n, 0))) + "</div>" : "") + "</div></div>";
    }
    const hue = c.t === "막대" && !col.time && (col.opts || []).some((x) => x.c) ? inkOf(L.map((x) => x.k)) : null;   /* 색이 있는 옵션으로 나눈 막대만 — 달마다 · 색 없는 값(강사 이름 …)은 파랑 한 색 */
    const hot = col.time ? L.length - 1 : L.findIndex((x) => Math.abs(x.n) === max), dot = c.t === "선", name = (x) => (col.time ? Number(x.k.slice(5)) + "월" : keyName(c, x.k)), full = (x) => ((col.time ? x.k : name(x)) + " · " + say(c, x.n));
    if (!dot && L.length > WIDE && !col.time) return L.map((x) => '<div class="ds-l bar"' + mark(x.k) + ' title="' + esc(full(x)) + '"><span class="ds-w">' + esc(name(x)) + '</span><div class="ds-br"><i style="--w:' + ((Math.abs(x.n) / max) * 100).toFixed(1) + "%" + (hue ? ";--c:" + hue(x.k) : "") + '"></i></div><b>' + short(x.n) + "</b></div>").join("");
    return plot(L.map((x) => ({ t: name(x), tip: full(x), mark: mark(x.k) })), [{ n: L.map((x) => x.n), cs: hue && L.map((x) => hue(x.k)) }], { dot, mon: col.time, whole: !c.agg, hot });
  }
  return { nameOf, under, number, chart, none };
}
