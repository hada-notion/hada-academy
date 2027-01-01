// 나란한 단추 — 옵션이 적은 고르기 칸을 한 번 눌러 고르는 모양(출석 · 지각 · 결석). 목록의 뒷 칸(board/draw.js)과 표의 칸(table/draw.js)이 같이 씀.
//   자리가 좁으면 segOne — 지금 값 하나와 화살표, 누르면 목록(대표 270102 "좁을때는 드롭다운")
//   segHtml({ label, opts [{ v, t, c 색 }], v 지금 값, at 단추마다 붙는 속성 }) → 글
import { css, esc } from "../core/dom.js?v=a097f5f6";
import { icon } from "../icons/icon.js?v=a097f5f6";
import { toneOf } from "../inputs/pick-board/draw.js?v=a097f5f6";
export const segCss = css`
.bd-sg{display:flex;flex:none;height:var(--크기-32);box-sizing:border-box;border:var(--선-테두리);border-radius:var(--모서리-4);overflow:hidden}
.bd-sg>button{padding:0 var(--간격-칸여백);border:0;background:var(--회색-1);font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-500);color:var(--회색-7);white-space:nowrap;cursor:pointer}
.bd-sg>.one{display:flex;align-items:center;gap:var(--간격-붙임);padding-right:var(--간격-6)}
.bd-sg>button+button{border-left:var(--선-구분)}
.bd-sg>button[aria-pressed="true"]{background:var(--bg);color:var(--ink);font-weight:var(--굵기-700)}
.bd-sg>button:hover:not([aria-pressed="true"]){background:var(--바탕-종이)}
`;
export const segHtml = (o) => '<span class="bd-sg" role="group" aria-label="' + esc(o.label) + '">' + o.opts.map((x) => { const t = toneOf(x.c); return '<button type="button" tabindex="-1" ' + o.at + ' data-v="' + esc(x.v) + '" aria-pressed="' + (o.v === x.v) + '" style="--bg:var(--' + t[0] + ");--ink:var(--" + t[1] + ')">' + esc(x.t) + "</button>"; }).join("") + "</span>";
export const segOne = (o) => { const x = o.opts.find((y) => y.v === o.v), t = toneOf(x ? x.c : "회색"); return '<span class="bd-sg"><button type="button" class="one" tabindex="-1" aria-haspopup="menu" aria-label="' + esc(o.label + " " + (x ? x.t : "선택")) + '" aria-pressed="' + !!x + '" style="--bg:var(--' + t[0] + ");--ink:var(--" + t[1] + ')">' + esc(x ? x.t : "선택") + icon("down", 14, 2) + "</button></span>"; };
