// 도구 단추(탭 줄 오른쪽) + 보기 설정 줄(탭 줄 아래 — 설정 단추로 여닫음).
//   toolBtns({ lead 맨 앞에 놓을 글(개별 페이지에 끼운 표의 기간 전환), keys [단추 이름 …], on { settings, aside, search }, dirty 저장한 꼴에서 바뀐 도구 수(단추 오른쪽 위 숫자), filter 걸린 필터가 있음(보기 설정 단추의 아이콘만 강조 — 서버 저장소 docs/결정/화면/보기설정-단추-색.md), find 찾기 칸이 펼쳐짐(돋보기 단추 대신 그 자리에 섬), chips [{ i, t 풀어 쓴 글, name 열 이름, face 고른 값(그린 글 — 첫 값 하나 · 없으면 '전체'), more 나머지 수, dirty, cut 탭이 거는 조건(누르면 빼고 다시 누르면 걺 — ▾ 대신 ×) · on 걸려 있음 }] 필터 칩(이름 회색 + 값 칩 + ▾ — 서버 저장소 docs/기준/화면/보기-어긋남-261219.md 18장), add 추가 단추 이름표 }) → 글 · 단추 이름: search · settings · print · add · more · aside(늘 맨 끝) · 돋보기 왼쪽 = 필터 칩 · 펼친 찾기 칸의 자리(.pl-find — 칸은 부르는 쪽이 그 위에 놓음)
//   toolRow({ dirty 처음 꼴에서 바뀜(초기화 · 저장이 보임), still 바뀐 것이 저장하지 않는 것뿐(초기화만 보임 — 캘린더 필터), chips [{ k, t, col, i }] 켜진 것 칩, on { filter, sort, group } 걸린 도구, was { 도구 이름: 저장한 꼴에서 바뀜 }, open 판이 열린 도구 이름, only [이 도구만 — 대시보드는 레이아웃 하나] }) → 보기 설정 줄 글: 초기화 · 저장 | 켜진 것 칩 | 필터 · 정렬 · 그룹화 · 숨기기 · 레이아웃(글자 없이 아이콘만 — 레이아웃 선택는 레이아웃 단추 안)
//   주황 = 저장한 꼴에서 바뀐 도구(그 단추 · 그 칩 · 머리의 보기 설정 단추)와 찾는 글이 있는 돋보기 · 강조 = 걸려 있음(서버 저장소 docs/결정/화면/보기설정-줄-아이콘.md · 원본 core/05-js.txt headTools · sbTools)
//   눌림 이름(data-pg): tool(data-k = 단추 이름) · view(data-k = reset · save · filter · sort · group · hide · layout) · chipx(data-k = 칩 이름 · data-c = 그 칩의 열(그룹화 칩) · data-i = 몇째 조건(필터 칩) — 그 칩을 끔) · fchip(data-i = 몇째 조건 — 머리의 필터 칩) · cut(탭 조건 칩)
// 원본: tools/menus/parts/title-row.html 도구 단추(36 · 아이콘 18 · 사이 4 · 눌린 꼴 = 강조 연한 바탕 + 강조 글자) · tools/parts/tpl/tool-sbrow.html(보기 설정 줄 높이 42 · 단추 32 · 아이콘 16 · 초기화 · 저장 · 가름선)
// 자리 기준: 서버 저장소 docs/결정/화면/머리접기-보조창-단추.md(보조창 단추 = 도구 단추 맨 끝) · 보기설정-줄-아이콘.md(아이콘만 · 초기화 · 저장과 도구 단추가 한 줄)
//   켜진 것 칩 = tools/menus/parts/core/02-markup.txt 설정 줄의 칩(높이 28 · 강조 연한 바탕 · 강조 글자 · × 24) — 초기화 · 저장과 도구 단추 사이 같은 줄(좁으면 말줄임)
// 지금 일이 있는 단추: search(찾기 칸) · settings(보기 설정 줄 여닫기) · add(새 줄 등록) · aside(보조창 여닫기) · 보기 설정 줄의 초기화 · 저장 · 필터 · 정렬 · 그룹화 · 숨기기. 나머지는 단추만 제자리에 있다.
import { N } from "../values/values.js?v=b80e95f3";
import { css, esc } from "../core/dom.js?v=b80e95f3";
import { icon } from "../icons/icon.js?v=b80e95f3";
export const toolsCss = css`
.pl{flex:0 1 auto;min-width:0;margin-left:auto;display:flex;align-items:center;gap:var(--간격-붙임);padding-bottom:var(--간격-붙임)}
.pl-b[aria-pressed="true"],.pl-b[aria-pressed="true"]:hover{background:var(--강조-연한바탕);color:var(--강조)}
.pl-b.has{color:var(--강조)}
.pl-b.dty,.pl-b.dty:hover,.pl-b.dty[aria-pressed="true"],.pl-b.dty[aria-pressed="true"]:hover{background:var(--주황-2);color:var(--주황-7)}
.pl-b:not([aria-pressed="true"],.dty):is(:hover,:active){background:transparent}   /* 이전 화면과 같게 — 마우스를 올려도 그대로 */
.pl-b:active{transform:none}
.pl-b{position:relative}
.pl-n{position:absolute;right:0;top:0;min-width:var(--크기-14);height:var(--크기-14);box-sizing:border-box;padding:0 var(--간격-3);border-radius:var(--모서리-둥근);background:var(--주황-5);color:var(--회색-1);display:flex;align-items:center;justify-content:center;font-size:var(--글자꼴-꼬리표-크기);font-weight:var(--글자꼴-꼬리표-굵기);line-height:1}
.pl-find{flex:0 99 auto;width:var(--크기-200);min-width:var(--크기-120);height:var(--크기-36)}
.pl-c{flex:0 1 auto;min-width:0;max-width:var(--크기-240);height:var(--크기-32);box-sizing:border-box;padding:0 var(--간격-기본) 0 var(--간격-칸여백);border:var(--선-구분);border-radius:var(--모서리-4);background:var(--회색-1);display:flex;align-items:center;gap:var(--간격-기본);font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-600);color:var(--회색-9);white-space:nowrap;cursor:pointer}
.pl-cn{flex:none;color:var(--회색-6)}
.pl-c.pick{flex:none}
.pg-row>.pl-c.pick{margin-bottom:var(--간격-6)}   /* 기간 넘기기 옆 — 「오늘」과 같은 줄 */
.pl-cv{flex:0 1 auto;min-width:0;display:flex;align-items:center}
[data-vw="phone"] .pl{flex-wrap:wrap;justify-content:flex-end;gap:var(--간격-2)}
[data-vw="phone"] .pl-c+:not(.pl-c){margin-left:auto}   /* 칩은 왼쪽 시작선 · 단추는 오른쪽 끝 */
[data-vw="phone"] .pl-b{width:var(--크기-32)}
[data-vw="phone"] .pl-b:is([data-k="print"],[data-k="aside"]){display:none}   /* 휴대폰: 인쇄할 일이 없고 보조창은 줄을 누르면 화면 가득 열림(대표 261224) */
[data-vw="phone"] .pl-find{flex:1 1 var(--크기-120);width:auto}   /* 찾기를 열어도 한 줄 */
[data-vw="phone"] .pl-c{padding:0 var(--간격-붙임);gap:var(--간격-붙임)}
[data-vw="phone"] .pl:has(.pl-c~.pl-c~.pl-c){justify-content:flex-start;row-gap:var(--간격-붙임)}   /* 칩이 많으면 다음 줄로 */
.pl-cv:empty{display:none}
/* 칩은 개수 제한이 없음(대표 261224) — 칩은 늘 이름 + 값(고르기 전 = 전체), 셋부터 자리가 모자라면 자르지 않고 다음 줄로 */
.pl.many{flex-wrap:wrap;justify-content:flex-end;row-gap:var(--간격-붙임)}
.pl.many .pl-c{flex-shrink:0}
.pl-k{display:flex;align-items:center;gap:inherit}   /* 넘어갈 때 단추들은 한 덩어리로 */
.tall .pg-row>.pl{flex-shrink:1;flex-wrap:wrap;justify-content:flex-end;row-gap:var(--간격-붙임)}   /* 탭을 접어도 모자라면 단추를 다음 줄로 — 오른쪽 밖으로 밀려 못 누르지 않게 */
.tall .pg-row>.pl>.pl-c{flex-shrink:0}
.tall .pg-row:has(>.pd){flex-wrap:wrap-reverse}
.tall .pg-row>.pd~.pl{flex:1 1 100%}   /* 기간이 있는 줄: 칩과 단추가 윗줄, 기간이 아랫줄(휴대폰과 같은 차례) */
.pg-row:has(.pl.many),.tall .pg-row{height:auto;min-height:calc(var(--크기-44) - var(--선-1))}
/* 칩이 많고 폭이 좁으면 여백을 줄임 */
@container (width < 72em){.pl:has(.pl-c~.pl-c~.pl-c) .pl-c{padding:0 var(--간격-붙임);gap:var(--간격-2)}}
.pl-cv *{font-size:inherit;font-weight:inherit}
.pl-cv .pk-chip{height:var(--크기-20)}
.pl-c>svg{flex:none;color:var(--회색-8)}
.pl-c.cut{padding-right:var(--간격-칸여백)}
.pl-c.dty{border-color:var(--주황-5)}   /* 바뀐 칩은 테두리만 주황(대표 261223) */
.ps{height:var(--크기-42);box-sizing:border-box;margin:calc(var(--간격-칸여백) * -1) calc(var(--간격-틀) * -1) 0;padding:0 var(--간격-틀);border-top:var(--선-구분);display:flex;align-items:center;justify-content:flex-end;gap:var(--간격-붙임)}
.ps-b{width:var(--크기-32);height:var(--크기-32);flex:none;padding:0;border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-8);display:flex;align-items:center;justify-content:center;cursor:pointer}
.ps-b.on,.ps-b[aria-pressed="true"]{color:var(--강조)}
.ps-b[aria-pressed="true"]{background:var(--강조-연한바탕)}
.ps-b.dty,.ps-b.dty[aria-pressed="true"]{background:var(--주황-2);color:var(--주황-7)}
.ps-on{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:var(--간격-붙임);overflow:hidden;margin-right:var(--간격-기본)}
.ps-chip{flex:0 1 auto;min-width:0;display:inline-flex;align-items:center;gap:var(--간격-2);height:var(--크기-28);box-sizing:border-box;padding:0 var(--간격-붙임) 0 var(--간격-10);border-radius:var(--모서리-4);background:var(--강조-연한바탕);color:var(--강조);font-size:var(--글자꼴-세부설명-강조-크기);font-weight:var(--글자꼴-세부설명-강조-굵기);white-space:nowrap}
.ps-chip.dty{box-shadow:inset 0 0 0 var(--선-1) var(--주황-5)}
.ps-ct{min-width:0;overflow:hidden;text-overflow:ellipsis}
.ps-x{flex:none;width:var(--크기-24);height:var(--크기-24);padding:0;border:0;border-radius:var(--모서리-4);background:transparent;color:inherit;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.ps-t{height:var(--크기-32);box-sizing:border-box;padding:0 var(--간격-칸여백);border:0;border-radius:var(--모서리-4);background:transparent;font-family:inherit;font-size:var(--글자-14);color:var(--회색-6);white-space:nowrap;cursor:pointer}
.ps-t.main{padding:0 var(--간격-묶음);background:var(--강조);font-weight:var(--굵기-600);color:var(--회색-1)}
.ps-bar{width:var(--선-1);height:var(--크기-20);flex:none;background:var(--틀-고리);margin:0 var(--간격-기본)}
`;
const BTN = {
  search: (o) => ["search", "검색 (Ctrl+F)", !!o.find, o.on.search],
  settings: (o) => ["sliders", "보기 설정" + (o.dirty || o.filter ? " (" + [o.filter && "필터 걸림", o.dirty && "저장 안 한 변경 있음"].filter(Boolean).join(" · ") + ")" : ""), o.on.settings, o.dirty, o.filter],
  print: (o) => ["print", "인쇄", ""],
  add: (o) => ["plus", o.add || "추가", ""],
  send: (o) => ["send", o.send || "일괄 전송", ""],   /* 추가 대신 보내는 메뉴(가정통신문 · 학습보고서 — 서버 선언 send, 대표 261228) */
  more: (o) => ["more", "더 보기", ""],
  aside: (o) => ["panel", (o.on.aside ? "보조창 닫기" : "보조창 열기") + " (Alt+])", o.on.aside],
};
const KEPT = ["search", "add", "send"];
/* 보내는 메뉴(서버 선언 send)의 단추 열쇠 — 추가 자리에 전송, 추가가 없던 탭이면 보조창 단추 앞에 */
export const sendKeys = (keys, on) => { if (!on) return keys; const K = keys.filter((k) => k !== "add" && k !== "send"), at = keys.includes("add") ? keys.indexOf("add") : K.includes("more") ? K.indexOf("more") : K.includes("aside") ? K.indexOf("aside") : K.length; return K.slice(0, at).concat("send", K.slice(at)); };   /* 접어도 남는 단추 — 나머지(보기 설정 · 인쇄 · 더 보기 · 보조창)는 접기 단추 뒤로(대표 261227) */
const foldable = (o) => o.fold != null && o.keys.some((k) => !KEPT.includes(k));
const foldBtn = (o) => { const label = o.fold ? "도구 펼치기" : "도구 접기"; return '<button type="button" class="tbn mid pl-b pl-f' + (o.fold && (o.dirty || o.filter) ? " has" : "") + '" data-pg="toolfold" aria-label="' + label + '" title="' + label + '" aria-expanded="' + !o.fold + '">' + icon(o.fold ? "unfold" : "fold", 18) + "</button>"; };
const MANY = 3;   /* 칩이 이만큼이면 줄이 넘어갈 수 있음 */
const many = (o) => (o.chips || []).length >= MANY;
/* 도구 줄이 모자라면(단추가 기간을 덮음 · 오른쪽 밖으로 나감 · 칩 값이 잘림) 다음 줄로 넘김 — 목록 · 달력 · 현황이 같이 씀(대표 270102) */
export function foldTools(headEl) {
  headEl.classList.remove("tall"); const b = headEl.querySelector(".pg-row>.pl"), d = headEl.querySelector(".pg-row>.pd"); if (!b || !b.parentNode.clientWidth || document.documentElement.dataset.vw === "phone") return;
  /* 자리 = 배치된 자리(offset) — 채팅 · 메뉴를 여닫을 때 미끄러지는 움직임(core/move.js) 중간의 자리를 재면 넘치지 않는데도 넘친 것으로 보임(대표 270102) */
  const left = (x) => { let n = 0; for (let e = x; e; e = e.offsetParent) n += e.offsetLeft; return n; }, right = (x) => left(x) + x.offsetWidth, over = !!d && [...b.children].some((x) => x.clientWidth && left(x) < right(d) - 1);
  headEl.classList.toggle("tall", over || !b.classList.contains("many") && (right(b) > right(b.parentNode) + 1 || b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll(".pl-c")].some((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth < N["크기-200"])));
}
const chipBtn = (name, face, at, more = "", end = icon("down", 12, 2.4)) => '<button type="button" class="pl-c' + at + '><span class="pl-cn">' + esc(name) + '</span><span class="pl-cv">' + face + "</span>" + more + end + "</button>";
/* 하나만 고르는 칩(캘린더의 「보기 학습」) — 필터 칩과 같은 모양(대표 270103 "세그먼트탭은 다른 곳에는 없는 규칙") */
export const pickChip = (name, value, pg) => chipBtn(name, esc(value), ' pick" data-pg="' + pg + '" aria-haspopup="menu" title="' + esc(name + " · " + value) + '"');
export const toolBtns = (o) => '<div class="pl' + (many(o) ? " many" : "") + '" data-part="도구 단추">' + (o.lead || "") + (o.chips || []).map((c) => chipBtn(c.name, c.face, (c.dirty ? " dty" : "") + (c.all ? " all" : "") + (c.cut ? ' cut" data-pg="cut" aria-pressed="' + !!c.on + '"' : '" data-pg="fchip" data-i="' + c.i + '" aria-haspopup="listbox"') + ' title="' + esc(c.t) + '"', c.more ? '<span class="pl-cn">외 ' + c.more + "</span>" : "", c.cut ? (c.on ? icon("x", 12, 2.4) : "") : undefined)).join("") + (many(o) ? '<span class="pl-k">' : "") + (foldable(o) ? foldBtn(o) : "") + o.keys.filter((k) => !(foldable(o) && o.fold) || KEPT.includes(k)).map((k) => { const [ic, label, on, dty, has] = BTN[k](o);
  return k === "search" && o.find ? '<span class="pl-find"></span>' : '<button type="button" class="tbn mid pl-b' + (dty ? " dty" : has ? " has" : "") + '" data-pg="tool" data-k="' + k + '" aria-label="' + esc(label) + '" title="' + esc(label) + '"' + (on === "" ? "" : ' aria-pressed="' + (on ? "true" : "false") + '"') + ">" + icon(ic, 18) + (k === "settings" && o.dirty ? '<span class="pl-n">' + o.dirty + "</span>" : "") + "</button>"; }).join("") + (many(o) ? "</span>" : "") + "</div>";
const VIEW = [["filter", "filter", "필터"], ["sort", "sort", "정렬"], ["group", "layers", "그룹화"], ["hide", "eye", "숨기기"], ["layout", "table", "레이아웃"]];
const POP = { filter: true, sort: true, group: true, hide: true, layout: true };   /* 누르면 판이 뜨는 도구 */
export const toolRow = (o) => '<div class="ps" role="toolbar" aria-label="보기 설정">' +
  (o.dirty ? '<button type="button" class="ps-t" data-pg="view" data-k="reset" aria-label="변경된 도구 모두 초기화">초기화</button>' + (o.still ? "" : '<button type="button" class="ps-t main" data-pg="view" data-k="save" aria-label="변경된 도구 모두 저장">저장</button>') + '<span class="ps-bar" aria-hidden="true"></span>' : "") +
  (o.chips.length ? '<div class="ps-on" aria-label="켜진 보기 설정">' + o.chips.map((c) => '<span class="ps-chip' + (o.was[c.k] ? " dty" : "") + '" data-chip="' + c.k + '" title="' + esc(c.t) + '"><span class="ps-ct">' + esc(c.t) + '</span><button type="button" class="ps-x" data-pg="chipx" data-k="' + c.k + '"' + (c.col ? ' data-c="' + esc(c.col) + '"' : "") + (c.k === "filter" ? ' data-i="' + c.i + '"' : "") + ' aria-label="' + esc(c.t) + ' 풀기" title="' + esc(c.t) + ' 풀기">' + icon("x", 12, 2) + "</button></span>").join("") + "</div>" : "") +
  VIEW.filter(([k]) => !o.only || o.only.includes(k)).map(([k, ic, label]) => '<button type="button" class="ps-b' + (o.on[k] ? " on" : "") + (o.was[k] ? " dty" : "") + '" data-pg="view" data-k="' + k + '" aria-label="' + label + '" title="' + label + '" aria-pressed="' + (o.open === k ? "true" : "false") + '"' + (POP[k] ? ' aria-haspopup="dialog"' : "") + ">" + icon((k === "layout" && o.icon) || ic, 16) + "</button>").join("") + "</div>";
