// 줄 보기 — 그리기 층. 목록 · 카드 · 갤러리 · 피드 네 보기를 이 부품 하나가 그린다(보기마다 다른 것은 줄 하나의 모양뿐). 표(table/draw.js)와 같은 이음새라 페이지는 어느 쪽인지 몰라도 된다.
//   board(box, o) → { send(ev), redraw(), focus(), show(줄), state(), chips(), destroy() } — 상태(정렬 · 필터 · 묶음 · 자리 · 고른 줄)는 표의 작동 층(table/logic.mjs)
//     o = { kind 보기 이름(logic.mjs KINDS), rows, cols(표에 넘기는 것과 같은 꼴 + 열 선언), noun, unit 세는 말, hint 처음 자리의 힌트(logic.mjs slotsOf),
//       links(줄, 열) → 그 칸의 이름마다 갈 자리, go(자리) 그리로 감, title(줄), badge(줄) → 이름 옆 배지(그린 글, 없으면 빈 글), icon(줄) → { icon, tone }, note(줄) → 아직 저장 안 된 까닭 글, off(줄) → 취소된 줄인가, say(줄, 열) → 보이는 글, value(줄, 열), html(줄, 열) → 표 칸과 같은 모습, opts(열) → [{ v, t, c }], cover(줄) → 표지 그림 주소,
//       set([줄], 열, 값) 값 수정, open(req) 그 자리에 입력기 열기(표와 같은 req), write(놓을 자리) → { destroy } 피드 맨 위 쓰기 상자(추가할 수 있을 때만), talk(놓을 자리, 줄) → { destroy } | null 피드의 글 밑 댓글(댓글이 있는 자료만 · 저장 안 된 줄은 null), add 끝에 '+ 추가'를 둘지, none() 줄이 없을 때의 글, onSel(고른 것), fx(효과, 일) }
//   누름: 줄 어디든 한 번 = 보조창 · 뒷 칸의 단추 · 체크 = 바로 바뀜 · 칩 = 고르는 목록. 키: 방향키 = 줄 옮김 · Space · Enter = 보조창 · Delete = 지우기 물음 · Ctrl+Z · Ctrl+Y · 메뉴 키 = 줄 메뉴 · 숫자 = 뒷 칸 1 의 단추를 차례대로(0 = 비움) · Esc = 고른 줄 풀기
//   묶음 머리 = 값 · n건 + 뒷 칸 1 이 단추 · 체크면 모두 바꾸는 단추(목록 = 오른쪽 끝, 카드 = 글 바로 옆 · 갤러리는 없음)
// 규칙 · 모양 원본: 서버 저장소 docs/기준/화면/조립-넘김-목록-카드-261219.md · 보기-어긋남-261219.md 15 · 16 · 19장 · 시안/보기-시안-41판.html
//   피드의 틀(한 판 안에 선으로 이어짐)은 이전 보드 · 갤러리의 표지 아래 줄(이름 + 값)도 이전 보드(대표 261223)
import { plain as docPlain } from "../inputs/doc/logic.mjs?v=00688f53";
import { css, esc, put, style } from "../core/dom.js?v=00688f53";
import { docCss, docHtml } from "../report/doc.js?v=00688f53";
import "../inputs/doc/card.js?v=00688f53";
import { docInput, docNext, docState } from "../inputs/doc/draw.js?v=00688f53";
import { fromMd, isCard } from "../inputs/doc/logic.mjs?v=00688f53";
/* 피드 글 아래에 작게 — 앞의 넷, 나머지는 개수 */
const CUT = 4, cardsOf = (L) => (L.length ? '<div class="bd-cd">' + L.slice(0, CUT).map((b) => "<hada-card small" + ["t", "f", "n", "u", "d", "g"].map((k) => (b[k] ? " data-" + k + '="' + esc(b[k]) + '"' : "")).join("") + "></hada-card>").join("") + (L.length > CUT ? "<span>+" + (L.length - CUT) + "</span>" : "") + "</div>" : "");
import { linkAt, linkWords } from "../core/links.js?v=00688f53";
import { icon } from "../icons/icon.js?v=00688f53";
import { people } from "../icons/avatar.js?v=00688f53";
import { rowIcon, rowIconCss } from "../icons/rowicon.js?v=00688f53";
import { pickCell, toneOf } from "../inputs/pick-board/draw.js?v=00688f53";
import { unitOf } from "../inputs/text/logic.mjs?v=00688f53";
import { checkCell } from "../inputs/check/draw.js?v=00688f53";
import { kanbanDrag } from "../kanban/draw.js?v=00688f53";
import * as T from "../table/logic.mjs?v=00688f53";
import { ICON, KINDS, bar, ratioOf, sizeOf, shape, slotsOf, thin, when, rateTone } from "./logic.mjs?v=00688f53";

export const boardCss = css`
.bd{height:100%;overflow-y:auto;outline:none;font-family:var(--글꼴-기본);font-size:var(--글자-14);color:var(--회색-9);--칸-왼:0}
.bd-in{min-height:100%;box-sizing:border-box;padding-bottom:var(--간격-틀)}
.bd .ri.pic{width:var(--크기-40);height:var(--크기-40)}
.bd .ri>svg{width:var(--크기-20);height:var(--크기-20)}
.bd-r{position:relative;display:flex;box-sizing:border-box;cursor:pointer}
.bd-r.dm{opacity:.5}
.bd-m,.bw-f{flex:1;min-width:0;display:flex;flex-direction:column;gap:var(--간격-붙임)}   /* .bw-f = 피드 쓰기 상자(write.js)의 같은 칸 */
.bd-lk{display:contents}
.bd [data-ln]{text-decoration:none}
.bd-r [data-ln]:hover{text-decoration:underline;text-underline-offset:var(--간격-2)}
.bd-t,.bd-i{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-tl{display:flex;align-items:center;gap:var(--간격-기본);min-width:0;font-size:var(--글자-13)}
.bd-tl>:not(.bd-t){flex:none}
.bd-t{font-size:var(--글자-15);font-weight:var(--굵기-600)}
.bd-n{margin-left:var(--간격-6);font-size:var(--글자꼴-세부설명-크기);font-weight:var(--글자꼴-세부설명-굵기);color:var(--회색-7)}
.bd-r.no .bd-t{text-decoration:line-through;color:var(--회색-6)}
.bd-i{color:var(--회색-6)}
.bd-i:empty{display:none}   /* 놓인 것이 없는 정보 줄은 자리도 없음 — 이름 줄이 줄 가운데에 */
.bd-i>span+span::before{content:" · "}
.bd.list .bd-i:not(:empty){display:flex;flex-wrap:wrap;height:1lh}.bd.list .bd-i>span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:pre}   /* 정보 1 · 2 · 3 = 들어가는 것만 통째로 — 넘친 것은 다음 줄로 가서 안 보임 */
.bd-i .bad{color:var(--빨강-7)}
.bd-fr{font-size:var(--글자-13);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bd-fr small{display:block;font-size:var(--글자-12);color:var(--회색-6)}
.bd-bk{flex:none;display:flex;flex-direction:row-reverse;align-items:center;gap:var(--간격-묶음)}
.bd-ab{all:unset;box-sizing:border-box;cursor:pointer;height:var(--크기-24);padding:0 var(--간격-기본);border:var(--선-1) solid var(--회색-3);border-radius:var(--모서리-6);font-size:var(--글자-12);font-weight:var(--굵기-500);color:var(--회색-8);background:var(--바탕-종이)}
[data-bk="fix"]{flex:none}
.bd-fc[hidden]{display:none}
.bd-fx .bw-in{padding:0 0 var(--간격-기본)}   /* 줄 안의 쓰기 상자 = 줄의 여백을 그대로 씀 */
.bd-fx .bw-b{padding:0}
.bd-ab:hover{background:var(--회색-1)}
.bd-v{position:relative;display:flex;align-items:center;gap:var(--간격-6);min-height:var(--크기-24);max-width:var(--크기-200);font-size:var(--글자-13);white-space:nowrap}
.bd-v.ed{width:var(--크기-240);height:var(--크기-32)}   /* 열린 상자 = 아래 선택 창과 같은 폭 — 양 끝이 한 선(대표 261228) */
.bd-v.ed.num{width:var(--크기-96)}   /* 숫자를 적는 칸은 좁게 — 좁은 보조창에서 줄의 이름을 덮지 않게 */
.bd-v.ed>.bd-vv{visibility:hidden}
.bd-vv{min-width:0;display:flex;align-items:center;gap:var(--간격-붙임);overflow:hidden;text-overflow:ellipsis}
.bd-v[data-ed]{padding:0 var(--간격-기본);border-radius:var(--모서리-4);cursor:pointer;min-width:var(--크기-56);min-height:var(--크기-32);justify-content:flex-end;box-sizing:border-box}   /* 빈 칸(–)도 누르기 쉬운 크기로 */
.bd-v[data-ed]:hover,.bd-ck[data-bk]:hover{background:var(--회색-3);border-radius:var(--모서리-4)}   /* 줄의 올림 배경(회색-2)보다 한 단계 진하게 — 고를 수 있는 칸임이 보이게(대표 261228) */
.bd-ck{display:flex;align-items:center;gap:var(--간격-6);height:var(--크기-32);padding:0 var(--간격-6);font-size:var(--글자-14);font-weight:var(--굵기-400);cursor:pointer}
.bd-ck[aria-disabled]{cursor:default}
.bd-sg{display:flex;flex:none;height:var(--크기-32);box-sizing:border-box;border:var(--선-테두리);border-radius:var(--모서리-4);overflow:hidden}
.bd-sg>button{padding:0 var(--간격-칸여백);border:0;background:var(--회색-1);font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-500);color:var(--회색-7);white-space:nowrap;cursor:pointer}
.bd-sg>button+button{border-left:var(--선-구분)}
.bd-sg>button[aria-pressed="true"]{background:var(--bg);color:var(--ink);font-weight:var(--굵기-700)}
.bd-sg>button:hover:not([aria-pressed="true"]){background:var(--바탕-종이)}
.bd-br{width:var(--크기-64);height:var(--크기-6);border-radius:var(--모서리-둥근);background:var(--회색-2);overflow:hidden}
.bd-br::before{content:"";display:block;width:var(--w);height:100%;background:var(--강조)}
.bd-br[data-c="초록"]::before{background:var(--초록-6)}.bd-br[data-c="주황"]::before{background:var(--주황-5)}.bd-br[data-c="빨강"]::before{background:var(--빨강-6)}
.bd-v small{font-size:var(--글자-12);color:var(--회색-6)}
.bd-g{display:flex;align-items:center;gap:var(--간격-기본);padding:var(--간격-붙임) 0 var(--간격-기본);font-weight:var(--굵기-700);color:var(--회색-8)}
[role="group"]+.bd-g{margin-top:var(--간격-묶음)}
:is(.bd-gr,.bd-ls).over{background:var(--강조-연한바탕);border-radius:var(--모서리-4)}
.bd-r{transition:opacity var(--시간-빠름)}
.bd-r.drag{opacity:.4}
.bd-g small{font-size:var(--글자-13);font-weight:var(--굵기-400);color:var(--회색-6)}
.bd-end>span:empty{display:none}
.bd-end>span{display:block;padding:var(--간격-칸여백) var(--간격-틀) var(--간격-칸여백) 0}
.bd-new{box-sizing:border-box;border:0;background:transparent;display:flex;align-items:center;font-family:inherit;font-size:var(--글자-14);cursor:pointer}   /* 끝의 새 줄 · 새 카드 — 서버 저장소 docs/결정/화면/추가-단추-하나.md */
.bd-new:hover{background:var(--갤러리-올림)}
.shut .bd-new{display:none}
.bd-new>svg{flex:none}
.bd.list .bd-in{padding-right:var(--간격-틀)}
.bd.list .bd-new{width:100%;height:var(--크기-64);padding:0 var(--간격-기본);gap:var(--간격-칸여백);font-weight:var(--굵기-500);color:var(--회색-6)}
.bd.list .bd-r{align-items:center;gap:var(--간격-칸여백);min-height:var(--크기-64);padding:var(--간격-칸여백) var(--크기-40) var(--간격-칸여백) var(--간격-기본);border-bottom:var(--선-구분)}
.bd.list .bd-r:hover{background:var(--회색-2)}
.bd-r.on{box-shadow:inset 0 0 0 var(--선-1) var(--강조)}   /* 고른 것의 선 = 표의 고른 칸과 같음 */
.bd.list .bd-fr{flex:none;width:var(--크기-112)}
.bd.list .bd-g{box-sizing:border-box;min-height:var(--크기-44);padding:var(--간격-붙임) var(--크기-40) var(--간격-붙임) var(--간격-기본);background:var(--바탕-종이);border-bottom:var(--선-1) solid var(--틀-고리)}
.bd.list .bd-g>.bd-sg{background:var(--회색-1)}
.bd.list .bd-g>.bd-sg,.bd.list .bd-g>.bd-ck{margin-left:auto}
.bd.t2 .bd-bk{flex-direction:column;align-items:flex-end;gap:0}
.bd.t2 .bd-br,.bd.card .bd-br{width:var(--크기-36)}
.bd-gr{display:grid;gap:var(--간격-칸여백) var(--간격-기본);grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-240)),1fr));padding:var(--간격-붙임) var(--간격-틀) 0 0}
.bd-g+.bd-gr{padding-top:0}
.bd.card .bd-r,.bd-fd:has(>:not(:empty)){border:var(--선-구분);border-radius:var(--모서리-4);background:var(--회색-1)}
.bd.card .bd-r{flex-direction:column;gap:var(--간격-칸여백);min-width:0;padding:var(--간격-칸여백)}
.bd.card .bd-r:hover{border-color:var(--회색-3)}
.bd-gr>.bd-new{min-height:var(--크기-80);justify-content:center;gap:var(--간격-기본);border:var(--선-점선);border-radius:var(--모서리-4);font-weight:var(--굵기-600);color:var(--회색-9)}
.bd.card .bd-fr{font-size:var(--글자-12);color:var(--회색-6)}
.bd-h{display:flex;align-items:center;min-width:0;gap:var(--간격-칸여백)}
.bd.card .bd-bk{flex-direction:row;justify-content:space-between;margin-top:auto;padding-top:var(--간격-기본);border-top:var(--선-구분);min-height:var(--크기-32)}
.bd.card .bd-bk>.bd-v{max-width:50%}
.bd.list.t3 .bd-fr{width:auto}
/* 눌러 펼치기(대표 261228 "목록인데 클릭하면 아래에 본문이 열리는"): 본문 칸이 있는 목록의 줄 앞 화살표 — 펼치면 줄 아래에 본문 전체 */
.bd-fo{flex:none;width:var(--크기-28);height:var(--크기-28);padding:0;border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);display:grid;place-items:center;cursor:pointer}
.bd-fo:hover{background:var(--회색-2)}
span.bd-fo,span.bd-fo:hover{background:transparent;cursor:inherit}
.bd.solo .bd-r.op{flex-wrap:wrap}
/* 펼쳐도 첫 줄은 접힌 줄과 똑같이 놓임(대표 261228 "타이틀의 위치가 조금씩 움직이는게") — 줄바꿈 배치로 바꾸지 않고, 줄 아래 여백과 최소 높이를 본문 높이(그려진 높이를 잼 — obFit)만큼 늘려 본문을 그 자리에 붙임 */
.bd.list:not(.solo) .bd-r.op>.bd-ob{position:absolute;left:0;right:0;bottom:var(--간격-칸여백);padding-right:inherit}
.bd.list:not([class*=" t"]) .bd-bk>.bd-v{max-width:none}   /* 넓은 목록의 뒷칸은 글만큼 — 자리가 남는데 잘리지 않게(대표 261228) */
.bd-r.op .bd-fo{color:var(--강조)}
.bd.solo .bd-r{cursor:default;border:0;background:transparent;outline:0;box-shadow:none}.bd.solo .bd-r>.bd-fo,.bd.solo .bd-r>.ri,.bd.solo .bd-r>.bd-m,.bd.solo .bd-r>.bd-fr{display:none}.bd.solo .bd-r>.bd-bk{flex:1 0 100%;justify-content:flex-start;margin:0}.bd.solo .bd-body.bd-ob{padding-left:0}   /* 줄이 곧 편집기(구성의 tap: open) — 제목 줄 없이 뒷칸과 본문만 */
.bd-body.bd-oe{cursor:text}
.bd-body.bd-ob{flex:1 0 100%;display:block;overflow:visible;box-sizing:border-box;padding-left:var(--크기-40)}
.bd.list.t3 .bd-r{padding-right:var(--간격-기본)}   /* 좁으면 시각 칸은 글만큼 · 오른쪽 여백도 줄여 이름 자리를 남김 */
.bd.list.t2 .bd-r .bd-sg{height:var(--크기-24)}
.bd.list.t2 .bd-r .bd-sg>button{font-size:var(--글자-12);padding:0 var(--간격-기본)}
.bd.card .bd-g .bd-sg{height:var(--크기-24)}
.bd.card .bd-g .bd-sg>button{font-size:var(--글자-12);padding:0 var(--간격-기본)}
/* 갤러리 폭: 가로형 160 · 200 · 280, 세로형 120 · 160 · 240(대표 261225: 세로형은 그대로, 가로형은 200) */
.bd.gal .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-200)),1fr))}
.bd.gal.s .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-160)),1fr))}
.bd.gal.l .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-280)),1fr))}
.bd.gal.tall .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-160)),1fr))}
.bd.gal.tall.s .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-120)),1fr))}
.bd.gal.tall.l .bd-gr{grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--크기-240)),1fr))}
.bd.gal .bd-r{flex-direction:column;gap:var(--간격-칸여백);min-width:0;padding:var(--간격-기본);border-radius:var(--모서리-4)}
.bd.gal .bd-r:hover{background:var(--갤러리-올림)}
.bd-cv{position:relative;box-sizing:border-box;aspect-ratio:16/9;display:flex;flex-direction:column;justify-content:flex-end;gap:var(--간격-붙임);padding:var(--간격-칸여백);border-radius:var(--모서리-4);background:var(--회색-2);box-shadow:var(--그림자-작게);overflow:hidden}
.bd-cv>.bd-t{font-size:var(--글자-16);font-weight:var(--굵기-700);line-height:1.35;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.bd-cv>.bd-i{font-size:var(--글자-12)}
.bd-pl{display:flex;flex-direction:column;gap:var(--간격-붙임);padding-top:var(--간격-붙임);border-top:var(--선-구분);font-size:var(--글자-12);line-height:1.5;color:var(--회색-6)}
.bd-pl>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-pl small{margin-right:var(--간격-기본);font-size:inherit}
.bd.card .bd-pl{gap:var(--간격-칸여백);padding-top:var(--간격-칸여백);font-size:var(--글자-14);color:var(--회색-9)}
.bd.card .bd-pl>span{display:flex;justify-content:space-between}
.bd.card .bd-pl small{color:var(--회색-6)}
.bd.gal.tall .bd-cv{aspect-ratio:3/4}
.bd.gal.tall :not(.pic)>.bd-cv>.bd-t{-webkit-line-clamp:4}   /* 표지 그림이 없는 세로 카드는 제목이 곧 표지 — 두 줄에서 자르면 1-1 과 2-1 을 못 가림(실사용 261231) */
/* 제목 자리 = 표지 아래(대표 261226): 표지에는 배지만 · 제목과 제목 아래 줄은 표지 밑 */
.bd-ut{display:flex;flex-direction:column;gap:var(--간격-붙임);min-width:0}
.bd-ut>.bd-t{font-weight:var(--굵기-500);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-ut>.bd-i{font-size:var(--글자-12);color:var(--회색-6)}
.bd.gal.ut .pic>.bd-cv{background:var(--img) center/cover}
.bd.gal .pic>.bd-cv{background:var(--그늘-사진-아래),var(--img) center/cover;color:var(--회색-1)}
.bd.gal .pic>.bd-cv .bd-i{color:var(--회색-1)}
.bd-bg{position:absolute;top:var(--간격-기본);max-width:45%;height:var(--크기-20);box-sizing:border-box;padding:0 var(--간격-6);border-radius:var(--모서리-4);background:var(--회색-1);display:flex;align-items:center;font-size:var(--글자-12);color:var(--회색-9);white-space:nowrap;overflow:hidden}
.bd-bg.tl{left:var(--간격-기본)}
.bd-bg.tr{right:var(--간격-기본)}
.bd.feed .bd-in{padding:0 var(--간격-틀) var(--간격-88) 0}
.bd-fd,.bd.feed .bd-end>span{width:100%;max-width:calc(var(--크기-320) * 2);box-sizing:border-box;margin:0 auto}
.bd.feed .bd-r{flex-direction:column;gap:var(--간격-칸여백);padding:var(--간격-묶음) var(--간격-틀)}
.bd.feed .bd-r+.bd-r,.bd-fd>:not(:empty)+.bd-ls{border-top:var(--선-구분)}
.bd.feed .bd-r:hover{background:var(--편집기-올림)}
.bd.feed .bd-r.on{background:var(--피드-고름);box-shadow:none}
.bd.feed .bd-r:last-child{border-radius:0 0 var(--모서리-4) var(--모서리-4)}
.bd-fc{display:flex;gap:var(--간격-칸여백)}
.bd-fc>.ri:not(.pic){align-self:flex-start;height:var(--크기-24)}   /* 아이콘은 제목 줄 옆(대표 261225) */
.bd-tk{margin-left:calc(var(--크기-20) + var(--간격-칸여백))}
.bd.feed.t5 .bd-tk{margin-left:0}
.bd.feed .bd-t{font-size:var(--글자-16);font-weight:var(--굵기-700);line-height:1.5}
.bd-top{display:flex;align-items:center;gap:var(--간격-칸여백)}
.bd-top>.bd-t{flex:1;min-width:0}
.bd-who{flex:none;display:flex;align-items:center;gap:var(--간격-기본);color:var(--회색-6)}
.bd-meta{display:flex;flex-wrap:wrap;align-items:center;gap:var(--간격-붙임) var(--간격-기본);font-size:var(--글자-12);line-height:1.5;color:var(--회색-5)}
.bd-meta b{font-weight:var(--굵기-500);color:var(--회색-9)}
.bd-body.doc{white-space:normal}
.bd-body.doc:has(>.rd:empty){display:none}
.bd-cd{display:flex;flex-wrap:wrap;align-items:center;gap:var(--간격-기본);margin-top:var(--간격-기본);font-size:var(--글자-13);color:var(--회색-6)}
.bd-body .rd{font-size:inherit;line-height:inherit}
.bd-body .rd>*{margin:0}
.bd-body{line-height:calc(1.7em + var(--간격-붙임));color:var(--회색-8);white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.bd.feed.t3 .bd-r{padding:var(--간격-묶음)}
.bd.feed.t3 .bd-who .av-n{display:none}
.bd.feed.t5 .bd-r>.ri{display:none}
`;
const CLS = { "목록": "list", "카드": "card", "갤러리": "gal", "피드": "feed" };
const MOVE = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }, STEP = 40;   /* 한 번에 그리는 줄 수 — 끝이 가까워지면 그만큼 더(표의 40줄과 같은 값) */

export function board(box, o) {
  style(docCss); style(boardCss); style(rowIconCss);
  const K = KINDS[o.kind], C = Object.fromEntries(o.cols.map((c) => [c.key, c])), lead = (o.cols.find((c) => c.lead) || o.cols[0]).key, small = () => o.tight || o.kind === "카드" || size >= 2, chipped = () => small();   /* 뒷칸의 고르는 단추: 고를 것이 적고 넓으면 단추, 좁은 자리에서는 칩 — 고르는 설정은 두지 않음(대표 261229) */
  let s = T.init({ rows: o.rows, cols: o.cols, groupMax: K.group }), size = 0, edit = null, els = new Map(), W = null, sig = "", dead = false, cap = STEP;
  const GRID = o.kind === "카드" || o.kind === "갤러리", plus = (size, w) => '<button type="button" class="bd-new" data-bk="add">' + icon("plus", size, w) + "새 " + esc(o.noun) + "</button>";
  box.className += " bd " + CLS[o.kind]; box.tabIndex = 0; box.setAttribute("role", "listbox"); box.setAttribute("aria-label", o.noun + " " + o.kind);
  box.innerHTML = '<div class="bd-in">' + (o.kind === "피드" ? '<div class="bd-fd"><div></div><div class="bd-ls"></div></div>' : "<div></div>") + '<div class="bd-end"><span role="status"></span>' + (o.add && !GRID ? plus(16, 2) : "") + "</div></div>";
  const body = o.kind === "피드" ? box.querySelector(".bd-fd>.bd-ls") : box.firstChild.firstChild, none = box.querySelector(".bd-end>span");
  if (o.write) W = o.write(body.previousElementSibling);

  // ── 줄 하나 ──
  const slots = (all) => slotsOf(o.kind, o.cols, o.hint, s.slots, all ? [] : s.group);   /* all = 묶는 동안 비운 자리까지 */
  const optsOf = (k) => (C[k].input === "고르기" ? o.opts(k) : []);
  const form = (k) => (C[k].act ? "값" : shape(C[k], optsOf(k).map((x) => x.t)));   /* act = 줄 단추 속성 — 값이 없음 */
  const seg = (k, v, at) => '<span class="bd-sg" role="group" aria-label="' + esc(C[k].label) + '">' + optsOf(k).map((x) => { const t = toneOf(x.c); return '<button type="button" tabindex="-1" data-bk="' + at + '" data-c="' + esc(k) + '" data-v="' + esc(x.v) + '" aria-pressed="' + (v === x.v) + '" style="--bg:var(--' + t[0] + ");--ink:var(--" + t[1] + ')">' + esc(x.t) + "</button>"; }).join("") + "</span>";
  /* 상자는 체크 입력기의 닫힌 모습 그대로(안에 단추가 있어 겉은 span) */
  const tick = (k, on, at, ro) => '<span class="bd-ck" role="button"' + (ro ? ' aria-disabled="true"' : ' data-bk="' + at + '"') + ' data-c="' + esc(k) + '" aria-pressed="' + on + '">' + checkCell({}, on) + esc(C[k].label) + "</span>";
  /* 다른 자료의 이름 = 누르면 그 자료로(한 번) */
  /* 날짜는 요일까지(2027.01.01(금)) — 앞 칸 · 피드와 같은 글 */
  const daySay = (k, t) => { if (C[k].input !== "날짜") return t; const d = when(t); return [d.d, d.t].filter(Boolean).join(" "); };
  const lk = (k, h) => '<span class="bd-lk" data-lk="' + esc(k) + '">' + h + "</span>", linked = (row, k) => o.links(row, k).length, name = (row, k) => { const n = linked(row, k), t = daySay(k, o.say(row, k)); return n && t ? lk(k, linkWords(t, n)) : esc(t); };
  const face = (row, k) => { const h = o.html(row, k); return h && linked(row, k) ? lk(k, h) : h; };
  const vTag = (c, k, on, tap) => '<span class="bd-v" title="' + esc(c.label) + '"' + (on ? ' data-bk="edit" data-ed="' + esc(k) + '"' + (tap ? " data-tap" : "") : "") + ">";   /* 뒷칸 값의 여는 꼬리표 — on = 그 자리에서 고침 */
  /* 이어 적는 목록(구성의 next — 학생별 점수): 아직 비어 있는 뒷칸은 읽기 모드에서도 그 자리에서 적음(읽기 모드의 예외 「새 값 추가」) · 적고 Enter = 다음 줄의 같은 칸 · 줄을 고르고 숫자를 치면 바로 적힘 */
  const blankAt = (row, k) => { const v = o.value(row, k); return !!o.hint.next && (v == null || v === ""); }, typesAt = (row, k) => (!!o.editing && o.editing()) || blankAt(row, k);
  /* 줄의 일(구성의 at — 수업 줄의 전송): 목록 줄 끝에 제 칸으로 · 읽기 모드에서도 눌림(예외 「줄의 단추」) */
  const jobs = (row, k) => (o.acts ? o.acts(row) : []).filter((x) => x.k === k).map((x) => '<span class="bd-v"><button type="button" class="bd-ab" tabindex="-1" data-bk="act" data-c="' + esc(x.k) + '">' + esc(x.label) + "</button></span>").join("");
  let top = {};   /* 막대의 기준 = 보이는 줄 가운데 가장 큰 값 */
  function back(row, k, first) {
    if (!k) return ""; if (C[k].act) return jobs(row, C[k].act);   /* 줄 단추 속성 — 뒷 칸에 둔 것만 그림 */
    const c = C[k], f = form(k), v = o.value(row, k);
    if (f === "체크") return '<span class="bd-v">' + tick(k, v === true, "tick", !!c.ro) + "</span>";
    if (f === "단추" && first && !chipped()) return seg(k, v, "pick");   /* 좁은 목록(보조창의 딸린 목록 · 휴대폰)도 한 번에 체크 — 수업 페이지 = 학생 목록에서 출결 바로(대표 261221). 좁으면 작은 단추 */
    if (f === "막대") { const R = c.rateAt ? Number(o.value(row, c.rateAt)) : NaN, b0 = bar(v, c.full != null ? c.full : c.kind === "숫자" ? c.max : 0, top[k]), b = c.rateAt && b0.t !== "–" && isFinite(R) ? { w: Math.max(0, Math.min(100, Math.round(R))), t: b0.t, r: "%" } : b0, U = unitOf(c), hide = (s.slots || {}).bar === "0" /* 보기 설정의 막대 = 숨김 */, w = !c.ro && o.can(row, k) && typesAt(row, k);   /* 편집 모드 = 고칠 수 있는 숫자는 그 자리에서 적음 */ return vTag(c, k, w) + '' + (hide ? "" : '<span class="bd-br"' + (b.r && !c.wordAt ? ' data-c="' + rateTone(b.w) + '"' : "") + ' style="--w:' + b.w + '%"></span>') + esc(c.wordAt ? o.value(row, c.wordAt) /* 막대 옆 글을 다른 열이 정함(9/12) */ : b.t === "–" ? b.t : U[0] + b.t + U[1]) + (b.r && !c.wordAt && !U[0] && !U[1] ? "<small>" + b.r + "</small>" : "") + "</span>"; }   /* 단위 칸(점 · 문항)은 숫자 + 단위만 · 색 = 만점에 견준 비율 */
    if (((s.slots || {}).chip === "1" || f === "단추") && o.tint && c.input !== "체크" && v != null && v !== "" && !linked(row, k)) { const t = o.say(row, k), tc = o.tint(row, k), w = !c.ro && o.can(row, k) && c.input === "고르기"; if (t && tc) return vTag(c, k, w, f === "단추" /* 단추가 좁아서 칩이 된 것 — 읽기 모드에서도 바로 고름(대표 261231) */) + '<span class="bd-vv">' + pickCell({ opts: [{ v: t, t, c: tc }] }, t) + "</span></span>"; }   /* 보기 설정의 뒷칸 값 = 칩: 색이 있는 값은 칩으로 */
    const h = face(row, k), can = !c.ro && o.can(row, k) && (c.input === "고르기" || (c.input === "글" && typesAt(row, k) && !linked(row, k))) /* 편집 모드에서는 뒷칸의 글 · 숫자도 그 자리에서 적음(테스트의 맞은 수 — 대표 261228) */; if (!h && !can && o.hint.tap !== "open") return "";   /* 줄이 곧 편집기면 빈 뒷칸도 이름을 보임 */
    return vTag(c, k, can, f === "단추") + '<span class="bd-vv">' + (h || "<small>" + esc(c.label) + "</small>") + "</span></span>";
  }
  const info = (row, L) => { const bad = o.note(row); return '<span class="bd-i">' + (bad ? '<span class="bad">' + esc(bad) + "</span>" : L.map((k) => (k && o.say(row, k) !== o.title(row) /* 타이틀과 같은 말은 한 번만 */ ? (C[k].input === "체크" ? (o.value(row, k) === true ? esc(C[k].label) : "") : name(row, k)) : "")).filter(Boolean).map((h) => "<span>" + h + "</span>").join("")) + "</span>"; };
  /* 펼친 목록 줄에서 바로 적기(대표 261228 "기록도 바로 할수 있어?"): 본문 칸이 고칠 수 있는 본문이면 펼친 자리에 편집기를 둠 — 줄을 다시 그려도 남도록 줄 글(face) 밖에 따로 붙임 */
  const foldKey = () => (o.kind === "목록" && !o.tight ? ((o.hint.look || {})["목록"] || {}).body : ""), writes = (k, row) => !!(k && C[k] && (C[k].doc || (o.hint.tap === "fold" && C[k].input === "긴글")) && !C[k].ro && (!o.can || o.can(row, k)));   /* 줄마다 물음 — 고칠 주소가 없는 줄(이어 붙인 과제 · 테스트)은 적는 자리가 없음 */
  /* 펼친 본문은 제목 글자와 같은 선에서 시작(대표 261228 "본문은 타이틀과 라인을 맞추는게") — 앞 칸 · 아이콘 폭이 줄마다 달라 그려진 자리를 재서 맞춤 */
  const obFit = (b) => { const row = b.closest(".bd-r"); if (row && row.classList.contains("op") && !box.classList.contains("solo")) { const h = b.offsetHeight + "px"; row.style.paddingBottom = "calc(2 * var(--간격-칸여백) + " + h + ")"; row.style.minHeight = "calc(var(--크기-64) + var(--간격-칸여백) + " + h + ")"; } }, obRo = new ResizeObserver((L) => L.forEach((e) => obFit(e.target)));   /* 펼친 본문의 높이 → 줄 아래 여백 · 최소 높이 */
  function lineUp(r) {
    const t = r.el.querySelector(".bd-t"), b = r.el.querySelector(".bd-ob"); if (!t || !b || o.hint.tap === "open") return; b.style.paddingLeft = "0px";
    const d = b.querySelector("hada-doc"), w = (d && d.shadowRoot && d.shadowRoot.querySelector(".ed")) || b, x = (w.firstElementChild || w).getBoundingClientRect().left;
    b.style.paddingLeft = Math.max(0, t.getBoundingClientRect().left - x) + "px"; obRo.observe(b); obFit(b);
  }
  /* 이어 적는 목록(next): 저장하고 접은 뒤 다음 줄을 펼쳐 커서까지(수업의 「보고서」 탭 — 대표 270101) */
  const nextOf = (row) => setTimeout(() => { if (dead) return; open.delete(row); const n = s.rows[s.rows.indexOf(row) + 1]; if (n !== undefined) open.add(n); draw(); if (n === undefined) return focus(); pick(n); show(n); const r = els.get(n); if (r && r.ob) r.ob.send({ type: "focus" }); }, 0);
  function inline(r, row) {
    const k = foldKey(), on = writes(k, row) && open.has(row);
    const dk = C[k] && C[k].done && C[C[k].done] ? C[k].done : ""; r.orow = row;
    if (!on) { if (r.ob) { if (r.os) r.os.destroy(); r.ob.destroy(); r.obEl.remove(); r.ob = r.obEl = r.os = null; } return; }
    if (!r.ob) { r.obEl = document.createElement("div"); r.obEl.className = "bd-body bd-ob bd-oe"; r.el.append(r.obEl) /* 편집기는 화면에 붙은 뒤에 값을 받음 */; r.ob = docInput(r.obEl, { v: o.value(row, k), label: C[k].label }, (f) => { if (f.t === "save") o.set([r.el.dataset.row], k, f.v); else if (f.t === "enter" && o.hint.next) nextOf(r.el.dataset.row); }); if (!dk && o.hint.next) r.os = docNext(r.obEl, () => { r.ob.value(); nextOf(r.el.dataset.row); }); if (dk) r.os = docState(r.obEl, { on: () => o.value(r.orow, dk) === true, flush: () => r.ob.value(), set: (v) => o.set([r.el.dataset.row], dk, v) }); }   /* 본문 아래 「임시저장 · 저장」 */
    else { r.ob.send({ type: "set", v: o.value(row, k) }); if (r.os) r.os.draw(); }
    if (r.obEl.parentNode !== r.el) r.el.append(r.obEl);
  }
  const title = (row) => { const n = o.titleNote && o.titleNote(row), t = '<span class="bd-t">' + esc(o.title(row)) + (n ? '<span class="bd-n">' + esc(n) + "</span>" : "") + "</span>", b = o.badge && (o.kind === "카드" || !small()) ? o.badge(row) : "";   /* 좁은 목록은 오른쪽에 상태 글이 있어 한 번만 */ return b ? '<span class="bd-tl">' + t + b + "</span>" : t; }, at = (row, k) => when(o.say(row, k));
  /* 이름 + 값 줄들 — 갤러리의 표지 아래 · 카드의 숫자 줄(힌트 lines) */
  const pairs = (row, L, say) => (L.length ? '<span class="bd-pl">' + L.map((k) => "<span><small>" + esc(C[k].label) + "</small>" + say(row, k) + "</span>").join("") + "</span>" : ""), lines = (o.hint.lines || []).filter((k) => C[k]);
  const open = new Set();   /* 펼친 줄 */
  const DRAW = {
    "목록": (row, P) => { const d = P.fr && P.fr !== ICON ? at(row, P.fr) : null, keep = size >= 5 && !o.stack /* 설명이 이름 아래 줄이면 좁아도 그대로 */ ? [] : [P.i1, P.i2, P.i3] /* 좁으면 들어가는 만큼만 통째로 보임(.bd.list .bd-i) */, bk = o.tight ? "" /* 대시보드 카드 · 보드의 줄에는 펼치는 단추가 없음 — 본문은 보조창에서(대표 261231) */ : ((o.hint.look || {})["목록"] || {}).body, bl = bk && C[bk] ? docPlain(o.say(row, bk)).split("\n").map((x) => x.trim()).filter(Boolean)[0] || "" : "", up = !!bk && !!C[bk] && open.has(row), full = up ? String(o.value(row, bk) || "") : "";   /* 구성의 look.목록.body = 본문 칸 — 그 첫 줄을 이름 아래에(좁아도 남김: 학습활동 탭, 대표 261227) */
      return (!(bk && C[bk]) ? "" : writes(bk, row) || String(o.value(row, bk) || "").trim() ? '<button type="button" class="bd-fo" data-bk="fold" aria-expanded="' + up + '" aria-label="본문 ' + (up ? "접기" : "펼치기") + '">' + icon(up ? "down" : "right", 16, 2) + "</button>" : '<span class="bd-fo" aria-hidden="true"></span>' /* 펼칠 것이 없는 줄(적을 수 없고 글도 없음) — 자리만 두어 제목 선이 맞게 */) + (d ? '<span class="bd-fr' + (d.now ? " now" : "") + '">' + esc(o.tight ? d.near : d.d) + (d.t ? "<small>" + esc(d.t) + "</small>" : "") + "</span>" : "") + (P.fr ? rowIcon(o.icon(row)) : "") + '<span class="bd-m">' + title(row) + info(row, keep) + '</span><span class="bd-bk">'   /* 접힌 줄에는 본문을 안 보임 — 펼쳤을 때만(대표 261228 "펼쳤을때 보여야 맞아") */ + back(row, P.b1, true) + (size >= 4 ? "" : back(row, P.b2)) + "</span>" + (up && !writes(bk, row) ? '<div class="bd-body bd-ob' + (C[bk].doc ? ' doc">' + docHtml(fromMd(full)) : '">' + esc(full)) + (full.trim() ? "" : "<small>본문 없음</small>") + "</div>" : ""); },
    "카드": (row, P) => { const d = P.fr && P.fr !== ICON ? at(row, P.fr) : null, b = [back(row, P.b1, true), back(row, P.b2)];
      return (d ? '<span class="bd-fr">' + esc([d.d, d.t].filter(Boolean).join(" ") || "–") + "</span>" : "") + '<span class="bd-h">' + (P.fr ? rowIcon(o.icon(row)) : "") + '<span class="bd-m">' + title(row) + info(row, [P.i1, P.i2, P.i3]) + "</span></span>" + pairs(row, lines, face) + (P.b1 || P.b2 ? '<span class="bd-bk">' + b.map((x) => x || "<span></span>").join("") + "</span>" : ""); },
    "갤러리": (row, P) => { const under = (s.slots || {}).titleAt === "아래", tb = title(row) + (P.bt || o.note(row) ? info(row, [P.bt]) : ""); return '<span class="bd-cv">' + ["tl", "tr"].map((k) => { const h = P[k] && (C[P[k]].input === "체크" ? (o.value(row, P[k]) === true ? esc(C[P[k]].label) : "") : face(row, P[k])); return h ? '<span class="bd-bg ' + k + '">' + h + "</span>" : ""; }).join("") + (under ? (o.cover(row) ? "" : '<span class="bd-t">' + esc(o.title(row)) + "</span>") /* 그림이 없으면 제목이 곧 표지 — 빈 회색 판만 서지 않게 */ : tb) + "</span>" + (under ? '<span class="bd-ut">' + tb + "</span>" : "") +
      pairs(row, [P.p1, P.p2, P.p3].filter(Boolean), (row, k) => (C[k].input === "체크" ? (o.value(row, k) === true ? "예" : "") : name(row, k)) || "–"); },
    "피드": (row, P) => { const H = o.hint, who = H.who && o.say(row, H.who), d = H.date && at(row, H.date), part = (k) => k && C[k] && face(row, k), used = [H.who, H.date, H.kind, H.state], X = [P.x1, P.x2].filter((k) => k && !used.includes(k)) /* 머리에 이미 보이는 값(종류 칩)은 되풀이하지 않음 */, text = H.body && C[H.body] ? String(o.value(row, H.body) || "") : "";
      const meta = [part(H.kind)].concat((H.sub || []).filter((k) => C[k] && !used.includes(k)).map(part), part(H.state)).filter(Boolean), line = (L) => (L.length ? '<span class="bd-meta">' + L.map((h) => "<span>" + h + "</span>").join("") + "</span>" : "");
      return rowIcon(o.icon(row)) + '<span class="bd-m"><span class="bd-top">' + title(row) + (who ? '<span class="bd-who">' + people(who, true) + "</span>" : "") + (o.fix && o.fixable(row) ? '<button type="button" class="bd-ab" tabindex="-1" data-bk="fix">수정</button>' : "") + "</span>" + line(d && d.d ? [esc([d.d, d.t].filter(Boolean).join(" "))] : []) +
        line(meta.concat(X.map((k) => esc(C[k].label) + " <b>" + (C[k].input === "체크" ? (o.value(row, k) === true ? "예" : "아니오") : name(row, k) || "–") + "</b>"))) + (o.note(row) ? info(row, []) : "") + (text ? '<div class="bd-body' + (C[H.body].doc ? ' doc">' + docHtml(fromMd(text).filter((b) => !isCard(b.t))) : '">' + esc(text)) + "</div>" + cardsOf(C[H.body].doc ? fromMd(text).filter((b) => isCard(b.t)) : []) : "") + "</span>"; },
  };
  /* 묶음 머리: 모두 수정는 바로 바꿀 수 있는 뒷 칸 1 에만 */
  function headHtml(rows, P) {
    const g = s.group[0], k = P.b1, f = k && !C[k].ro && !C[k].alone /* 한 번 누르면 반 전체의 구분이 바뀌던 것(실사용 261231) */ && o.kind !== "갤러리" ? form(k) : "", all = (v) => rows.every((row) => o.value(row, k) === v), same = f && optsOf(k).find((x) => all(x.v));
    return '<span title="' + esc(C[g].label) + '">' + (face(rows[0], g) || esc(C[g].label + " 없음")) + "</span><small>· " + rows.length + esc(o.unit) + "</small>" + (f === "단추" ? (chipped() ? "" /* 칩일 때 묶음 머리에는 단추가 없음 */ : seg(k, same ? same.v : null, "all")) : f === "체크" ? tick(k, all(true), "alltick") : "");
  }

  // ── 그리기: 줄마다 바뀐 것만 다시 ──
  function draw() {
    if (dead) return; const P = slots(), G = s.group.length && s.heads && s.heads[0].length ? s.heads[0] : null, live = new Set();
    if (edit && !s.rows.includes(edit.row)) return close("blur");
    if (o.hint.tap === "open") { s.rows.forEach((r) => open.add(r)); box.classList.add("solo"); }   /* 늘 펼쳐 둠 — 달에 한 건뿐인 자료는 열자마자 적음(대표 261228 "바로 편집기가 나오면") */
    top = {}; [P.b1, P.b2].forEach((k) => { if (k && form(k) === "막대") top[k] = Math.max(0, ...s.rows.map((r) => Number(o.value(r, k)) || 0)); });
    [1, 2, 3, 4, 5].forEach((n) => box.classList.toggle("t" + n, size >= n)); if (o.kind === "갤러리") { const z = sizeOf(s.slots); box.classList.toggle("tall", ratioOf(s.slots) === "세로"); box.classList.toggle("ut", (s.slots || {}).titleAt === "아래"); box.classList.toggle("s", z === "작게"); box.classList.toggle("l", z === "크게"); }
    const parts = !G ? [s.rows] : G.map((first, i) => { const a = s.rows.indexOf(first), b = i + 1 < G.length ? s.rows.indexOf(G[i + 1]) : s.rows.length; return s.rows.slice(a, b); });
    const shapeSig = parts.length + "|" + !!G; if (shapeSig !== sig) { sig = shapeSig; els.forEach((r) => r.el.remove()); body.innerHTML = parts.map(() => (G ? '<div class="bd-g"></div>' : "") + '<div class="' + (GRID ? "bd-gr" : "bd-ls") + '" role="group"></div>').join(""); }
    let seen = 0; parts.forEach((rows, i) => {
      if (G) { const h = body.children[i * 2], t = headHtml(rows, P); h.dataset.g = i; if (h.innerHTML !== t) h.innerHTML = t; }
      const host = body.children[G ? i * 2 + 1 : i];
      if (G && o.regroup) host.dataset.kx = h0(rows[0]);
      rows.forEach((row, n) => {
        if (seen++ >= cap) return;   /* 보이는 만큼만 — 나머지는 끝이 가까워질 때(near) */
        live.add(row); let r = els.get(row);
        if (!r) { r = { el: document.createElement("div"), sig: "" }; r.face = r.el; if (o.kind === "피드") { r.face = document.createElement("div"); r.face.className = "bd-fc"; r.el.append(r.face); } r.el.setAttribute("role", "option"); els.set(row, r); }
        if (host.children[n] !== r.el) host.insertBefore(r.el, host.children[n] || null);
        r.el.dataset.row = row; const on = !!s.sel && s.sel.row === row, img = o.kind === "갤러리" ? o.cover(row) : "";
        r.el.className = "bd-r" + (open.has(row) ? " op" : "") + (on ? " on" : "") + (s.dim && s.dim.has(row) ? " dm" : "") + (o.off(row) ? " no" : "") + (img ? " pic" : ""); r.el.setAttribute("aria-selected", String(on)); if (!open.has(row) && r.el.style.paddingBottom) r.el.style.paddingBottom = r.el.style.minHeight = ""; if (img) r.el.style.setProperty("--img", 'url("' + encodeURI(img) + '")');
        if (edit && edit.row === row) return; const h = DRAW[o.kind](row, P); if (h !== r.sig) { r.sig = h; r.face.innerHTML = h; }
        inline(r, row); if (open.has(row)) lineUp(r);
        if (o.talk && !r.talk) { const at = document.createElement("div"); at.className = "bd-tk"; r.el.append(at); r.talk = o.talk(at, row); if (!r.talk) at.remove(); }
      });
    });
    if (o.add && GRID) { const G1 = body.lastElementChild; if (!G1.querySelector(":scope>.bd-new")) G1.insertAdjacentHTML("beforeend", plus(24, 1.6)); }
    els.forEach((r, row) => { if (!live.has(row)) { if (fixing && fixing.r === r) { const x = fixing; fixing = null; x.w.destroy(); } if (r.talk) r.talk.destroy(); if (r.ob) r.ob.destroy(); r.el.remove(); els.delete(row); } });
    put(none, s.rows.length ? "" : o.none()); if (cap < s.rows.length) { near.unobserve(none.parentNode); near.observe(none.parentNode); }   /* 다시 봄: 더 그려도 끝이 아직 가까우면 또 */
  }
  /* 줄을 더 그림: 끝이 가까워졌거나(near), 아직 안 그린 줄로 갈 때(reach) */
  const h0 = (row) => String(o.say(row, s.group[0]) || "");
  /* 묶음 사이로 끌기(대표 261231 "그룹을 이동하면 옵션값 바뀌게"): 놓은 묶음의 값이 그 줄의 값이 됨 — 움직임은 보드와 같은 것 */
  const drags = () => !!o.regroup && s.group.length > 0 && !edit && o.regroup.can(s.group[0]);
  const DG = o.regroup && kanbanDrag(box, { can: drags, mine: (c) => "dg" in c.dataset, move: (row, to) => { const first = s.heads[0].find((r) => h0(r) === to.x); if (first !== undefined && h0(row) !== to.x) o.regroup.move(row, s.group[0], first); } });
  /* 다른 보기(보드)의 카드도 이 얼굴로(대표 261231 "보드의 디자인을 기존 카드, 갤러리와 동일하게"): faces(줄들, { slots, group }) → { cls 그릇의 이름, of(줄) → { cls, img, html } } · hit(누른 곳, 줄, 끝나면) = 그 카드의 단추 · 이어진 이름을 누름 → 처리했는가 */
  function faces(rows, look) {
    s = Object.assign({}, s, look); size = 3; top = {}; const P = slots(), gal = o.kind === "갤러리", z = sizeOf(s.slots); [P.b1, P.b2].forEach((k) => { if (k && form(k) === "막대") top[k] = Math.max(0, ...rows.map((r) => Number(o.value(r, k)) || 0)); });
    return { cls: "bd " + CLS[o.kind] + (gal ? (ratioOf(s.slots) === "세로" ? " tall" : "") + ((s.slots || {}).titleAt === "아래" ? " ut" : "") + (z === "작게" ? " s" : z === "크게" ? " l" : "") : " t1 t2 t3"), of: (row) => { const img = gal ? o.cover(row) : ""; return { cls: (img ? " pic" : "") + (o.off(row) ? " no" : ""), img, html: DRAW[o.kind](row, P) }; } };
  }
  function hit(at, row, over) {
    const b = at.closest("[data-bk]"), g = at.closest("[data-lk]"), to = g && !(b && b.dataset.bk === "edit") ? o.links(row, g.dataset.lk)[Math.max(0, linkAt(at))] : null; if (to) { o.go(to, row); return true; }
    if (!b) return false; if (b.dataset.bk === "tick") o.set([row], b.dataset.c, b.getAttribute("aria-pressed") !== "true"); else if (b.dataset.bk === "act") o.onAct(row, b.dataset.c, b); else if (b.dataset.bk === "edit") { b.classList.add("ed"); o.open({ row, col: b.dataset.ed, how: "enter", host: b, tap: "tap" in b.dataset, close: () => { b.classList.remove("ed"); over(); } }); return "open"; } return true;
  }
  const reach = (n) => { if (n >= cap && cap < s.rows.length) { cap = n + STEP; draw(); } };
  const near = new IntersectionObserver((L) => { if (!dead && L.some((x) => x.isIntersecting)) reach(cap); }, { root: box, rootMargin: "0px 0px 800px 0px" });

  // ── 상태 · 효과 ──
  function send(ev, e) {
    const a = s.sel, r = T.on(s, ev); s = r.s;
    if (ev.was) Object.keys(ev.was).forEach((k) => { const x = els.get(k); if (x) { els.delete(k); els.set(ev.was[k], x); } if (edit && edit.row === k) edit.row = ev.was[k]; });
    draw(); for (const f of r.fx) { if (f.t === "eat") { if (e) e.preventDefault(); } else if (f.t === "scrollTo") show(f.row); else if (f.t !== "open") o.fx(f, e); }
    if (o.onSel && (a ? !s.sel || a.row !== s.sel.row : !!s.sel)) o.onSel(s.sel); return r.fx;
  }
  const focus = () => { if (!edit && !box.contains(document.activeElement)) box.focus({ preventScroll: true }); };
  function show(row) { reach(s.rows.indexOf(row)); const r = els.get(row); if (r) r.el.scrollIntoView({ block: "nearest" }); }
  const pick = (row) => send({ type: "pick", row, col: lead }), aside = (row) => { pick(row); o.fx({ t: "aside", row, col: lead }); };
  /* 그 자리에서 고르는 목록 열기 — 표 칸과 같은 약속(req) */
  function openAt(row, col, host, text) { pick(row); if (edit) return; const r = els.get(row); host = r.el.querySelector('[data-ed="' + CSS.escape(col) + '"]') || host; if (!host) return; host.classList.add("ed"); host.classList.toggle("num", !!C[col] && ["숫자", "금액", "단위"].includes(C[col].kind)); edit = { row, col, host }; o.open(Object.assign({ row, col, how: text == null ? "enter" : "type", host, close, fresh: blankAt(row, col) /* 읽기 모드에서도 여는 빈 칸 */, tap: "tap" in host.dataset }, text == null ? {} : { text })); }
  function close(how) { if (!edit) return; const was = edit, r = els.get(was.row); was.host.classList.remove("ed", "num"); edit = null; if (r) r.sig = ""; draw(); focus();
    if (how === "enter" && o.hint.next) { const n = s.rows[s.rows.indexOf(was.row) + 1]; if (n !== undefined) setTimeout(() => { if (dead || edit) return; pick(n); show(n); const h = els.get(n) && els.get(n).el.querySelector('[data-ed="' + CSS.escape(was.col) + '"]'); if (h) openAt(n, was.col, h); }, 0); } }
  /* 고른 줄에서 숫자를 치면 그 줄의 뒷칸(적는 숫자 칸)에 바로 적힘 */
  function typeSet(e) { const k = slots(true).b1; if (!o.hint.next || !/^[0-9]$/.test(e.key) || !k || k === ICON || !C[k] || C[k].ro || form(k) === "단추") return false; const h = els.get(s.sel.row) && els.get(s.sel.row).el.querySelector('[data-ed="' + CSS.escape(k) + '"]'); if (!h) return false; e.preventDefault(); openAt(s.sel.row, k, h, e.key); return true; }

  /* 숫자 = 고른 줄의 단추를 놓인 차례대로(1 · 2 · 3 …, 0 = 비움) 누르고 다음 줄로 — 값의 이름이 아니라 차례(대표 261224). 숫자 키패드도 */
  function digitSet(e) {
    const n = (/^(?:Digit|Numpad)([0-9])$/.exec(e.code) || [])[1], k = slots(true).b1; if (n == null || e.shiftKey || !k || k === ICON || C[k].ro || form(k) !== "단추") return false;
    const x = n === "0" ? { v: "" } : optsOf(k)[n - 1], row = s.sel.row, next = s.rows[s.rows.indexOf(row) + 1]; e.preventDefault(); if (!x) return true;
    if (String(o.value(row, k) || "") !== x.v) o.set([row], k, x.v); if (next !== undefined) { pick(next); show(next); o.fx({ t: "follow", row: next, col: lead }); } return true;   /* 열린 보조창도 다음 줄로 */
  }
  /* 올린 글 고치기(대표 261231): 그 글 자리가 쓰기 상자로 바뀜 — 한 번에 하나 */
  let fixing = null;
  function fixEnd() { const x = fixing; if (!x) return; fixing = null; x.w.destroy(); x.el.remove(); x.r.face.hidden = false; focus(); }
  function fix(row) {
    if (!o.fix || !o.fixable(row)) return; if (fixing) { if (fixing.row === row) return fixing.w.focus(); if (fixing.w.dirty()) { show(fixing.row); return o.notice("수정하던 글을 먼저 게시하거나 취소해 주세요"); } fixEnd(); }
    pick(row); show(row); const r = els.get(row), el = document.createElement("div"); el.className = "bd-fx"; r.face.hidden = true; r.face.after(el); fixing = { row, r, el, w: null }; fixing.w = o.fix(el, row, fixEnd); fixing.w.focus(); show(row);
  }
  const rowAt = (el) => { const r = el.closest && el.closest("[data-row]"); return r ? s.rows.find((k) => k === r.dataset.row) : undefined; };   /* 카드 밖(빈 자리) = 줄 없음 */
  const groupAt = (el) => { const i = +el.closest("[data-g]").dataset.g, G = s.heads[0], a = s.rows.indexOf(G[i]); return s.rows.slice(a, i + 1 < G.length ? s.rows.indexOf(G[i + 1]) : s.rows.length); };
  const ACT = {
    add: () => o.fx({ t: "addRow" }), fix: (b, row) => fix(row), pick: (b, row) => { pick(row); o.set([row], b.dataset.c, b.dataset.v); }, tick: (b, row) => { pick(row); o.set([row], b.dataset.c, b.getAttribute("aria-pressed") !== "true"); },
    act: (b, row) => o.onAct(row, b.dataset.c, b), all: (b) => o.set(groupAt(b), b.dataset.c, b.dataset.v, true), alltick: (b) => o.set(groupAt(b), b.dataset.c, b.getAttribute("aria-pressed") !== "true"), edit: (b, row) => openAt(row, b.dataset.ed, b), fold: (b, row) => { if (o.hint.tap === "open") return; const up = !open.has(row); if (up) open.add(row); else open.delete(row); draw(); const k = foldKey(), r = els.get(row); if (up && r && r.ob && !String(o.value(row, k) || "").trim()) r.ob.send({ type: "focus" }); /* 비어 있는 줄을 펼치면 바로 적음 — 커서가 없으면 띄어쓰기가 보조창을 염(실사용 261231) */ },
  };
  const H = {
    pointerdown(e) { const r = o.regroup && e.target.closest(".bd-r"); if (!r) return; if (drags() && !e.target.closest("input,textarea,[contenteditable],.ed,.bd-oe,.bw,hada-doc")) { r.draggable = true; r.dataset.dg = ""; } else if ("dg" in r.dataset) { r.draggable = false; delete r.dataset.dg; } },   /* 보드의 보조창에 끼운 갤러리는 보드가 끎 — 거기서 켠 것은 건드리지 않음 */
    click(e) {
      if (e.target.closest(".bw,.tk,.bd-oe")) return; const b = e.target.closest("[data-bk]"), row = rowAt(e.target); if (edit && edit.host.contains(e.target)) return;
      const g = e.target.closest("[data-lk]"), to = g && !(b && b.dataset.bk === "edit") && row !== undefined ? o.links(row, g.dataset.lk)[Math.max(0, linkAt(e.target))] : null; if (to) return o.go(to, row);
      if (b) { if (b.dataset.bk !== "edit") box.focus({ preventScroll: true }); else focus(); return ACT[b.dataset.bk](b, row); } if (row !== undefined) { focus(); if (e.target.closest(".bd-body,.bd-bl")) { pick(row); return o.fx({ t: "aside", row, col: e.target.closest(".bd-bl,.bd-ob") ? ((o.hint.look || {})["목록"] || {}).body : o.hint.body }); }   /* 본문 글을 누르면 바로 본문 탭(피드의 본문 · 목록의 본문 첫 줄) */ { const LK = (o.hint.look || {})["목록"] || {}; if ((o.hint.tap === "fold" || o.hint.tap === "open") && o.kind === "목록" && !o.tight && LK.body && C[LK.body]) { pick(row); return ACT.fold(null, row); } }   /* 구성의 tap "fold" = 줄을 누르면 여는 대신 그 자리에서 펼침(학습계획의 주차 — 대표 261228 "목록 클릭하면 펼쳐져서") */ return aside(row); } if (!e.target.closest(".bd-g")) send({ type: "away" });
    },
    contextmenu(e) { const row = e.target === box && s.sel ? s.sel.row : rowAt(e.target); if (!els.has(row) || edit || e.target.closest(".tk,.bw")) return; e.preventDefault(); pick(row); const q = els.get(row).el.getBoundingClientRect(), key = e.target === box; o.fx({ t: "rowMenu", row, col: lead, x: key ? q.left : e.clientX, y: key ? q.bottom : e.clientY }); },
    keydown(e) {
      if (e.target !== box || edit || e.isComposing) return; const mod = e.ctrlKey || e.metaKey;
      if (mod && /^[zZyY]$/.test(e.key)) return send({ type: "key", key: e.key, ctrl: true, shift: e.shiftKey }, e); if (mod || e.altKey) return;
      if (e.key === "Escape" && s.sel) { e.preventDefault(); return send({ type: "away" }); }
      if (s.sel && (digitSet(e) || typeSet(e))) return;
      if (MOVE[e.key] && s.rows.length) {   /* 목록 · 피드 = 위아래로 한 줄 · 카드 · 갤러리 = 놓인 자리대로 */
        const side = /Left|Right/.test(e.key); if (side && !GRID) return; e.preventDefault(); const i = s.sel ? s.rows.indexOf(s.sel.row) : -1;
        let n = i < 0 ? 0 : i + MOVE[e.key]; if (i >= 0 && GRID && !side) { const q = (k) => { reach(k); return els.get(s.rows[k]).el.getBoundingClientRect(); }, a = q(i); n = i + MOVE[e.key]; while (s.rows[n] !== undefined && (Math.abs(q(n).left - a.left) > 1 || Math.abs(q(n).top - a.top) < 1)) n += MOVE[e.key]; }
        if (s.rows[n] !== undefined) { pick(s.rows[n]); show(s.rows[n]); } return;
      }
      if (!s.sel) return; if (e.key === " " || e.key === "Enter") { e.preventDefault(); aside(s.sel.row); } else if (e.key === "Delete") { e.preventDefault(); o.fx({ t: "rowDelete", rows: [s.sel.row] }); }
    },
  };
  Object.keys(H).forEach((k) => box.addEventListener(k, H[k]));
  const ro = new ResizeObserver(() => { const n = thin(box.clientWidth); if (n !== size) { size = n; draw(); } }); size = thin(box.clientWidth); ro.observe(box); draw();
  return { el: box, faces, hit, fix: o.fix ? fix : null, fixable: (row) => !!o.fix && o.fixable(row), send, redraw: draw, focus, show, state: () => s, slots, chips: () => T.chips(s, (k) => C[k].label).filter((c) => c.k !== "hide"), destroy() { dead = true; ro.disconnect(); obRo.disconnect(); near.disconnect(); if (DG) DG.destroy(); if (W) W.destroy(); if (fixing) fixing.w.destroy(); els.forEach((r) => { if (r.talk) r.talk.destroy(); }); Object.keys(H).forEach((k) => box.removeEventListener(k, H[k])); } };
}
