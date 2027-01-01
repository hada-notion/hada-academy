// 기간 전환 — ‹ 기간 › 오늘. 탭이 없는 날짜 메뉴에서 탭 줄 왼쪽(탭 자리)에 놓인다.
//   spanMini({ name, at 카드, unit, label, now }) → 카드 머리의 작은 기간 넘기기(data-pg = cardspan · data-d)
//   spanNav({ label 지금 기간, unit day · week · month · year · weeks(여러 주), seg 보기 선택 { list [[값, 이름]], cur }(캘린더 메뉴만) }) → 글 · 눌림 이름(data-pg): span(data-d = -1 앞 · 1 다음 · 0 오늘) · spanpick(기간 글 — 날짜 선택) · seg(data-k = 보기 이름)
// 원본: tools/menus/parts/title-row.html data-pernav(단추 32 · 글 가운데 굵게 · 오늘 단추) · 자리 = 서버 저장소 docs/결정/화면/머리줄-본문전환.md
import { css, esc } from "../core/dom.js?v=1f998062";
import { icon } from "../icons/icon.js?v=1f998062";
import { segChip, segCss } from "./seg.js?v=1f998062";
export const spanCss = segCss + css`
.pd{flex:none;margin-left:calc(var(--간격-기본) * -1);display:flex;align-items:center;gap:var(--간격-붙임);padding-bottom:var(--간격-붙임)}
.pd-t{min-width:var(--크기-160);height:var(--크기-36);padding:0 var(--간격-칸여백);border:0;border-radius:var(--모서리-4);background:transparent;font-family:inherit;text-align:center;font-size:var(--글자-16);font-weight:var(--굵기-700);color:var(--회색-9);white-space:nowrap;cursor:pointer}
[data-vw="phone"] .pd{gap:0}
[data-vw="phone"] .pd-t{min-width:var(--크기-120);padding:0;font-size:var(--글자-14)}
[data-vw="phone"] .pd .pg-pb{width:var(--크기-32)}
.pd .pg-pb{width:var(--크기-36);height:var(--크기-36);color:var(--회색-8)}
.pl>.pd{padding:0;margin:0 var(--간격-기본) 0 0}
.pl>.sg,.pl>.sg-c{margin-right:var(--간격-기본)}
.pl:has(>.pd){flex-shrink:0}
@container (width < 72em){.pd:has(~.pl .pl-c~.pl-c~.pl-c) .pd-t{min-width:0;padding:0}.pd:has(~.pl .pl-c~.pl-c~.pl-c) .st-b{padding:0 var(--간격-기본)}}   /* 칩이 많은 줄은 날짜 여백을 줄여 자리를 냄 */
.pd>.sg,.pd>.sg-c{margin-left:var(--간격-붙임)}
.pd.mini{margin:0 0 0 auto;padding:0;gap:var(--간격-2);align-self:center}
.pd.mini .pg-pb{width:var(--크기-28);height:var(--크기-28)}
.pd-l{min-width:var(--크기-120);text-align:center;font-size:var(--글자-14);font-weight:var(--굵기-600)}
.pd .st-b{margin-left:var(--간격-붙임);font-size:var(--글자-14);font-weight:var(--굵기-600)}
.pd.mini .st-b{height:var(--크기-28);margin:0 var(--간격-붙임) 0 0;padding:0 var(--간격-기본);font-size:var(--글자-12)}
`;
const NAME = { day: ["전날", "다음 날"], week: ["지난주", "다음 주"], month: ["지난달", "다음 달"], weeks: ["앞 기간", "다음 기간"], year: ["지난해", "다음 해"] };
const step = (d, tip, act = "span", size = 20) => '<button type="button" class="pg-pb" data-pg="' + act + '" data-d="' + d + '" aria-label="' + tip + '" title="' + tip + '">' + icon(d < 0 ? "left" : "right", size, 1.8) + "</button>";
/* 카드 머리에 놓는 작은 것: ‹ 기간 › 오늘 — 그 카드의 캘린더만 넘김. 기간 글은 누르지 않음 · at = 그 카드, now = 오늘이 든 기간(「오늘」을 눌러도 그대로) */
export const spanMini = (o) => '<span class="pd mini" role="group" aria-label="' + esc(o.name) + ' 기간" data-k="' + esc(o.at) + '"><button type="button" class="st-b" data-pg="cardspan" data-d="0"' + (o.now ? " disabled" : "") + ">오늘</button>" + step(-1, NAME[o.unit][0], "cardspan", 16) + '<span class="pd-l" aria-live="polite">' + esc(o.label) + "</span>" + step(1, NAME[o.unit][1], "cardspan", 16) + "</span>";
export const spanNav = (o) => '<div class="pd" role="group" aria-label="기간" data-part="기간 전환">' + step(-1, NAME[o.unit][0]) + '<button type="button" class="pd-t" data-pg="spanpick" aria-haspopup="dialog" title="날짜 선택"><span aria-live="polite">' + esc(o.label) + "</span></button>" + step(1, NAME[o.unit][1]) + '<button type="button" class="st-b" data-pg="span" data-d="0">오늘</button>' + (o.seg ? segChip({ label: "보기", list: o.seg.list, cur: o.seg.cur, act: 'data-pg="seg"' }) : "") + "</div>";
