// 불러오는 중의 화면(스켈레톤) — 다 읽은 뒤와 같은 틀에서 값 자리만 막대. 열 이름 · 요일 · 날짜 · 카드 이름처럼 이미 아는 글은 바로 적는다.
//   waitBox({ mode 보기 이름, cols [열 — 표에 넘기는 것과 같은 꼴], pref 저장한 보기 값, day 보는 날, slots }) → 글 · waitCards([{ sec 구역 이름, note } | { label 카드 이름, t 레이아웃, w, h }], 칸 수) → 글(현황 · 대시보드) · waitDays(캘린더 자리) 일정 자리 막대를 얹음 · waitFill(자리, 글) 이미 있는 틀은 두고 안만 바꿈
// 어느 메뉴인지 모른다. 크기는 표(table/draw.js) · 줄 보기(board/draw.js) · 캘린더(cal/draw.js) · 현황(dash/face.js)과 같은 값 이름.
// 규칙: 서버 저장소 docs/결정/화면/기다리는-화면은-실제-틀로.md
import { css, esc, style } from "../core/dom.js?v=4e2858db";
import { ymd } from "../core/span.mjs?v=4e2858db";
import { boardCss } from "../board/draw.js?v=4e2858db";
import { calCss, monthHtml, weekHtml } from "../cal/draw.js?v=4e2858db";
import { DEF } from "../cal/look.mjs?v=4e2858db";
import { faceCss } from "../dash/face.js?v=4e2858db";
import { band, fits, HEIGHTS, isCal, isChart, SEC, TYPES } from "../dash/logic.mjs?v=4e2858db";
import { popCss } from "../dash/pop.js?v=4e2858db";
import { loadingRows, stateCss } from "../page/state.js?v=4e2858db";
import { cellAlign, cellWidth } from "./cell.js?v=4e2858db";

const waitCss = css`
.wt{flex:1;align-self:stretch;min-width:0;height:100%;overflow:hidden;animation:st-late var(--시간-느림) var(--시간-느림) both}
.wt :where(i[style]:not(.wt-e)){flex:none;width:var(--w);max-width:100%;height:var(--간격-12);border-radius:var(--모서리-4);background:var(--회색-2);animation:wt-b calc(var(--시간-느림) * 5) ease-in-out infinite}
.wt i{display:block}
@keyframes wt-b{50%{opacity:.5}}
@media (prefers-reduced-motion:reduce){.wt,.wt i,.wt-e{animation:none}}
.wt i.o{width:var(--크기-20);height:var(--크기-20);border-radius:var(--모서리-둥근)}
.wt i.c{height:var(--크기-24)}
.wt i.d{width:var(--크기-120);height:var(--크기-120);align-self:center;border-radius:var(--모서리-둥근)}
.wt i.n{height:var(--크기-32)}
.wt i.f{width:100%;height:100%}
.wt-t{display:grid;grid-template-columns:var(--w);width:max-content;height:calc(var(--간격-칸여백) * 2 + var(--줄-21));border-bottom:var(--선-구분)}
.wt-t.h{height:var(--크기-44);box-sizing:border-box;font-size:var(--글자-12);font-weight:var(--굵기-500);color:var(--회색-6);white-space:nowrap}
.wt-t>span{display:flex;align-items:center;gap:var(--간격-붙임);min-width:0;box-sizing:border-box;padding:0 var(--간격-묶음);border-right:var(--선-구분);overflow:hidden}
.wt-t:not(.h)>.right{justify-content:flex-end}
.wt-c{display:flex;flex-direction:column;gap:var(--간격-칸여백);box-sizing:border-box;padding:var(--간격-칸여백);border:var(--선-구분);border-radius:var(--모서리-4)}
.wt-c>.p{height:var(--크기-120)}
.wt-c>.b{display:flex;justify-content:space-between;padding-top:var(--간격-기본);border-top:var(--선-구분)}
.wt-f>.wt-c{border:0;padding:var(--간격-틀)}
.wt-f>.wt-c+.wt-c{border-top:var(--선-구분)}
.wt-k{display:grid;grid-template-columns:repeat(4,var(--크기-240));gap:var(--간격-틀)}
.wt-k>div{display:flex;flex-direction:column;gap:var(--간격-칸여백)}
.wt .cx-t{height:calc(var(--hours) * var(--크기-56));flex:none}
.wt-e{display:block;box-sizing:border-box;border-radius:var(--모서리-4);background:var(--회색-2);pointer-events:none;animation:st-late var(--시간-느림) var(--시간-느림) both}
.cx-w>.wt-e{grid-row:2;grid-column:var(--i);height:var(--크기-20);margin:0 var(--간격-기본)}
.cx-x>.wt-e{position:absolute;left:var(--간격-붙임);right:var(--간격-붙임);top:calc(var(--s) * 100%);height:var(--크기-64)}
.wt-d{display:flex;flex-direction:column;gap:var(--간격-묶음);max-width:var(--크기-520);padding:var(--간격-틀)}
.wt-y{display:grid;grid-template-columns:var(--크기-56) 1fr;align-items:center;height:var(--크기-56);border-bottom:var(--선-구분);font-weight:var(--굵기-600)}
.wt .ds-c{cursor:default}
.wt .ds-b{justify-content:flex-end;gap:var(--간격-기본)}
.wt .ds-b.top{justify-content:flex-start;gap:0}
.wt .ds-b.bars{flex-direction:row;align-items:flex-end;gap:var(--간격-틀);border-bottom:var(--선-테두리)}
.wt .ds-b.bars>i{flex:1;height:var(--h)}
.wt-x{display:flex;align-items:center;justify-content:space-between;height:var(--크기-44);flex:none;border-bottom:var(--선-구분)}
`;
const ROWS = 16, sizeAt = (n, lo, hi) => lo + ((n * 37 + 11) % (hi - lo));   /* 줄마다 조금씩 다른 길이(늘 같은 차례라 다시 그려도 그대로) */
const bar = (w, cls) => "<i" + (cls ? ' class="' + cls + '"' : "") + ' style="--w:' + w + '%"></i>', many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

/* 표에 보일 열 = 저장한 차례 · 숨김 · 폭 그대로 */
function shown(cols, pref) {
  const p = pref || {}, hid = p.hidden || cols.filter((c) => c.hidden).map((c) => c.key), at = (k) => { const i = (p.order || []).indexOf(k); return i < 0 ? cols.length : i; };
  return cols.filter((c) => !c.extra && !hid.includes(c.key)).sort((a, b) => at(a.key) - at(b.key)).map((c) => { const x = cellWidth(c); return Object.assign({}, x, { w: (p.width || {})[c.key] || x.w }); });
}
function cell(c, r, n) {
  const w = sizeAt(r * 5 + n * 3, 45, 85), right = cellAlign(c) === "right";
  return "<span" + (right ? ' class="right"' : "") + ">" + (c.who || c.lead ? bar(0, "o") + bar(w * 0.7) : c.input === "고르기" && !c.link && !c.kind ? bar(Math.min(60, w), "c") : c.input === "체크" ? bar(16) : (c.input === "긴글" || !(c.lead || c.ro || c.input !== "글")) && r % 3 ? "" : bar(right ? 50 : w)) + "</span>";
}
function table(cols, pref) {
  const L = shown(cols, pref), at = ' style="--w:' + L.map((c) => c.w + "px").join(" ") + '"'; if (!L.length) return loadingRows(ROWS);
  return '<div class="wt-t h"' + at + ">" + L.map((c) => "<span>" + esc(c.label) + "</span>").join("") + "</div>" + many(ROWS, (r) => '<div class="wt-t"' + at + ">" + L.map((c, n) => cell(c, r, n)).join("") + "</div>");
}
const card = (i, pic) => '<div class="wt-c">' + (pic ? '<div class="p">' + bar(100, "f") + "</div>" : "") + bar(sizeAt(i, 45, 75)) + bar(sizeAt(i + 4, 30, 60)) + (pic ? "" : '<div class="b">' + bar(22, "c") + bar(18, "c") + "</div>") + "</div>";
const grid = (cls, f) => { style(boardCss); return '<div class="bd ' + cls + '"><div class="bd-gr">' + many(12, f) + "</div></div>"; };   /* 카드가 놓이는 격자 = 줄 보기와 같은 것 */
/* 캘린더: 요일 · 날짜 · 시간 눈금은 진짜, 일정이 놓일 자리만 막대 */
export function waitDays(el) {
  [stateCss, waitCss].forEach(style); const at = (where, k, v) => { const i = document.createElement("i"); i.className = "wt-e"; i.style.setProperty(k, v); where.appendChild(i); };
  el.querySelectorAll(".cx-s~.cx-w").forEach((w, n) => [0, 2, 4].forEach((d) => at(w, "--i", 1 + ((n * 3 + d) % w.querySelectorAll(".cx-c").length)))); el.querySelectorAll(".cx-x").forEach((x, n) => [0, 1].forEach((d) => at(x, "--s", ((n * 3 + d * 5) % 9) / 10)));
}
const days = (draw) => (o) => { const t = document.createElement("div"), now = ymd(new Date()); style(calCss); t.innerHTML = draw({ day: o.day || now, L: DEF, today: now, at: "", still: true, E: [], max: 1, cap: 1 }); waitDays(t); return t.innerHTML; };
const DRAW = {
  목록: () => loadingRows(ROWS),
  카드: () => grid("card", (i) => card(i)), 갤러리: () => grid("gal", (i) => card(i, true)), 피드: () => (style(boardCss), '<div class="bd feed"><div class="bd-in"><div class="bd-fd wt-f">' + many(4, (i) => card(i)) + "</div></div></div>"),
  보드: () => '<div class="wt-k">' + many(4, (n) => "<div>" + bar(sizeAt(n, 30, 50)) + many(3, (i) => card(n * 3 + i)) + "</div>") + "</div>",
  일정목록: () => loadingRows(ROWS), 글: () => '<div class="wt-d">' + bar(34, "n") + many(14, (i) => bar(i % 5 === 4 ? sizeAt(i, 30, 60) : sizeAt(i, 80, 100))) + "</div>", 월간: days(monthHtml), 주간: days(weekHtml), 연간: () => many(12, (m) => '<div class="wt-y">' + (m + 1) + "월" + (m % 3 ? bar(sizeAt(m, 15, 60)) : "") + "</div>"),
};
const box = (h) => { [stateCss, waitCss].forEach(style); return '<div class="wt" role="status" aria-label="불러오는 중">' + h + "</div>"; };
export const waitBox = (o) => box((DRAW[o.mode] || (() => table(o.cols || [], o.pref)))(o));
const PLAIN = ["숫자", "숫자", "숫자", "숫자", "목록", "목록"].map((t) => ({ t, w: t === "숫자" ? 1 : 2 }));   /* 어떤 카드가 놓일지 아직 모를 때 */
const face = (c, i) => (c.t === "숫자" ? '<div class="ds-b">' + bar(26, "n") + bar(sizeAt(i, 35, 60)) + "</div>" : isChart(c.t) && c.t !== "원" ? '<div class="ds-b bars">' + many(6, (n) => '<i style="--h:' + sizeAt(n + i, 35, 90) + '%"></i>') + "</div>" : '<div class="ds-b top">' + (c.t === "원" ? bar(0, "d") : isCal(c.t) ? (DRAW[c.t] || DRAW.월간)({}) : many(9, (n) => '<div class="wt-x">' + bar(sizeAt(n + i, 40, 65)) + bar(12, "c") + "</div>")) + "</div>");
export function waitCards(list, cols) {
  [faceCss, popCss].forEach(style); const L = (list || PLAIN).map((c) => (c.sec != null ? Object.assign({ t: SEC }, c) : Object.assign({}, c, fits(TYPES[c.t] ? c : Object.assign({}, c, { t: "숫자" }))))), B = band(L, cols);
  return box('<div class="ds"><div class="ds-in">' + L.map((c, i) => (c.t === SEC ? '<div class="ds-sec"><b>' + esc(c.sec) + "</b><small>" + esc(c.note || "") + "</small></div>" : '<div class="ds-c h' + HEIGHTS.indexOf(c.h) + (isCal(c.t) ? " cal" : B[i].tall ? " tall" : "") + (c.t === "숫자" ? " num" : "") + '" style="--w:' + B[i].span + '"><div class="ds-h"><span class="ds-t">' + esc(c.label || "") + "</span></div>" + face(c, i) + "</div>")).join("") + "</div></div>");
}
/* 보기 · 저장한 열을 알게 되면 안만 바꿈 — 나타나는 움직임이 처음부터 다시 돌지 않게 */
export function waitFill(el, h) { const was = el.querySelector(":scope>.wt"), t = document.createElement("div"); t.innerHTML = h; if (was) was.innerHTML = t.firstChild.innerHTML; else el.innerHTML = h; }
