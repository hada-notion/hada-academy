// 나란한 단추 — 옵션이 적은 고르기 칸을 한 번 눌러 고르는 모양(출석 · 지각 · 결석). 목록의 뒷 칸(board/draw.js)만 씀 — 표의 칸은 기본 선택 입력창(대표 270102).
//   segHtml({ label, opts [{ v, t, c 색 }], v 지금 값, at 단추마다 붙는 속성 }) → 글
import { css, esc } from "../core/dom.js?v=b80e95f3";
import { toneOf } from "../inputs/pick-board/draw.js?v=b80e95f3";
export const segCss = css`
.bd-sg{display:flex;flex:none;height:var(--크기-32);box-sizing:border-box;border:var(--선-테두리);border-radius:var(--모서리-4);overflow:hidden}
.bd-sg>button{padding:0 var(--간격-칸여백);border:0;background:var(--회색-1);font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-500);color:var(--회색-7);white-space:nowrap;cursor:pointer}
.bd-sg>button+button{border-left:var(--선-구분)}
.bd-sg>button[aria-pressed="true"]{background:var(--bg);color:var(--ink);font-weight:var(--굵기-700)}
.bd-sg>button:hover:not([aria-pressed="true"]){background:var(--바탕-종이)}
`;
export const segHtml = (o) => '<span class="bd-sg" role="group" aria-label="' + esc(o.label) + '">' + o.opts.map((x) => { const t = toneOf(x.c); return '<button type="button" tabindex="-1" ' + o.at + ' data-v="' + esc(x.v) + '" aria-pressed="' + (o.v === x.v) + '" style="--bg:var(--' + t[0] + ");--ink:var(--" + t[1] + ')">' + esc(x.t) + "</button>"; }).join("") + "</span>";
