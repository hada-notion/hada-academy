// 표 위의 변화 선 — 줄(성적)들을 시험 차례로 이어 과목마다 선 하나로 그림(학생의 성적 탭). 무엇의 표인지 모른다.
//   trendBand(줄 열쇠들, c 구성의 chart { name 이름, by 나눌 열, value 수의 열, x 아래 글의 열, on 날짜 열, apart [이 낱말이 든 것은 따로], unit }, cell(줄, 열) → 글, opts 나눌 열의 옵션 — 선 색 = 그 옵션 색) → HTML(그릴 것이 둘보다 적으면 빈 글)
import { css, esc, style } from "../core/dom.js?v=51344734";
import { faceCss, lines } from "./face.js?v=51344734";
import { tones } from "./logic.mjs?v=51344734";
import { trend } from "./trend.mjs?v=51344734";
import { toneOf } from "../inputs/pick-board/draw.js?v=51344734";

const trendCss = css`
.tr-b{flex:none;display:flex;flex-direction:column;height:var(--크기-200);padding:var(--간격-묶음) var(--간격-칸여백);border-bottom:var(--선-구분)}
.tr-b>h3{flex:none;margin:0;padding-bottom:var(--간격-붙임);font-size:var(--글자-12);font-weight:var(--굵기-500);color:var(--회색-6)}
`;
export function trendBand(rows, c, cell, opts) {
  style(faceCss); style(trendCss);
  return trend(rows.map((row) => ({ g: cell(row, c.by), n: cell(row, c.value), t: cell(row, c.x), d: cell(row, c.on) })), c.apart).map((G) => '<section class="tr-b"><h3>' + esc(c.name + (G.apart ? " · 모의고사" : "")) + "</h3>" + lines(G.xs, G.L.map((x, i, L) => Object.assign({ c: opts && opts.length ? tones([], opts, (n) => toneOf(n)[2], L.map((y) => y.name))[x.name] : "", say: (n) => (n == null ? "–" : n + (c.unit || "")) }, x))) + "</section>").join("");
}
