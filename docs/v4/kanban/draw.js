// 보드 보기 — 줄 목록을 '열(그룹화 1) × 줄 띠(그룹화 2)'의 칸에 카드로 놓고, 카드를 끌어 다른 칸에 놓으면 그 두 속성 값이 바뀐다. 어느 메뉴 · 어떤 속성인지 모른다.
//   kanbanHtml(o) → 글 · o = { more { x, y } 머리에서 바로 더할 수 있는 축의 말(「+ 단계」 — 머리에 data-ax · data-k, 더하기에 data-more: menus/map-edit.js 가 받음), xs [{ v 값, t 머리 글, id }] 열, ys [{ v, t }] | null 줄 띠(없으면 한 줄), x · y 축 이름(머리 모서리), at(줄) → { x, y }, face(줄) → { cls, img, html } 줄 보기 부품이 그린 카드 한 장 · cls 칸의 이름(그 부품의 모양이 걸리는 자리) · (옛) { title, sub, img 표지 주소, tone 표지가 없을 때의 색 이름 }, rows, dim(줄) 흐리게, none 열이 없을 때의 글, tray 아직 칸에 놓지 않은 줄(값이 빈 줄) 묶음의 이름, noY 줄 띠 값이 하나도 없을 때의 글 }
//   nest = 줄 띠를 표 전체가 아니라 열마다 따로 세움(그 열에 있는 2단 묶음만 그 열 안에 차례로 — 대표 261226 "영어는 영어대로 수학은 수학대로"). 축을 고치는 지도(코스 × 단계)가 아닌 보드에 씀
//   아직 칸에 놓지 않은 줄은 보드에 그리지 않고 아래에 몇 건인지만(탭의 숫자와 어긋나 보이지 않게) — 부르는 쪽(view/page.js)이 칸을 누르면 보조창에 같은 목록의 갤러리 보기로 펼침(.kb-z = 그 자리 · 놓으면 비움, 대표 261226)
//   kanbanDrag(box, { can() 끌 수 있는가, move(줄, { x, y }) }) → { destroy, add(다른 자리) → 떼기 } — 카드(data-id)를 칸(data-kx · data-ky)에 놓음. add = 보조창의 묶음에서도 끌고 놓음
//   갤러리 묶음의 보기 하나(page/viewpop.js GROUPS) · 이음새는 view/plain.js(누름 = 보조창 · 방향키 · 줄 메뉴)
// 정한 것: 서버 저장소 docs/결정/화면/커리큘럼은-진행-라인.md(대표 261226 — 그룹화 1 = 열 · 그룹화 2 = 줄, 표지 카드, 끌어 놓기)
import { josa } from "../core/josa.mjs?v=da333217";
import { css, esc, style } from "../core/dom.js?v=da333217";

export const kanbanCss = css`
.kb{align-self:flex-start;max-width:100%;box-sizing:border-box;overflow:auto;font-family:var(--글꼴-기본);font-size:var(--글자-13);color:var(--회색-9)}
.kb table{border-collapse:separate;border-spacing:0}
.kb th,.kb td{border-bottom:var(--선-구분);vertical-align:top;text-align:left}
.kb tbody tr:last-child>*,.kb tbody .kb-a,.kb .kb-e{border-bottom:0}
/* 열 머리 = 표 머리(table/draw.js .tb-hr · .tb-hc)와 같은 높이 · 선 · 글씨(대표 261226) */
.kb thead th{vertical-align:middle;position:sticky;top:0;z-index:var(--층-겹침-위);height:var(--크기-44);padding:0 var(--간격-묶음);background:var(--회색-1);font-size:var(--글자-12);font-weight:var(--굵기-500);color:var(--회색-6);white-space:nowrap}
.kb-w small{margin-left:var(--간격-붙임);font-weight:var(--굵기-400);color:var(--회색-6)}
.kb tbody th{position:sticky;left:0;min-width:var(--크기-120);padding:var(--간격-칸여백) var(--간격-묶음);background:var(--회색-1);font-weight:var(--굵기-600)}
.kb td{min-width:var(--크기-120);padding:var(--간격-칸여백) var(--간격-묶음)}
.kb td.over{background:var(--강조-연한바탕)}
.kb-c{display:flex;flex-wrap:wrap;align-content:flex-start;gap:var(--간격-기본);min-height:var(--크기-160)}
.kb .bd{height:auto;overflow:visible}   /* 카드의 모양은 줄 보기 부품(board/draw.js)의 것 그대로 — 여기서는 폭과 끌기만(대표 261231 "보드의 디자인을 기존 카드, 갤러리와 동일하게") */
.kb-k{user-select:none}
:root[data-mode="edit"] .kb-k[draggable="true"]{cursor:grab}
.kb-k.drag,.kb-k.dm{opacity:.4}
/* 움직임: 집을 수 있는 표지는 올리면 살짝 뜨고 · 놓일 자리와 방금 놓은 표지는 작게 나타남 · 칸 바탕은 부드럽게(대표 261226) */
.kb td{transition:background var(--시간-빠름)}
.kb-k{transition:opacity var(--시간-빠름)}
:root[data-mode="edit"] .kb-k[draggable="true"] .bd-cv{transition:transform var(--시간-빠름) var(--시간-곡선)}
:root[data-mode="edit"] .kb-k[draggable="true"]:hover .bd-cv{transform:translateY(calc(var(--크기-1) * -2))}
.kb-k.drag .bd-cv{transform:scale(.96)}
.kb-g,.kb-k.in{animation:kb-in var(--시간-서랍) var(--시간-곡선)}
@keyframes kb-in{from{opacity:0;transform:scale(.85)}}
/* 폭 = 갤러리와 같음(작게 · 보통 · 크게): 세로형 120 · 160 · 240, 가로형 160 · 200 · 280 · 카드 240 · 280 · 340 · 목록 340 · 380 · 480 */
.kb :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-120);width:var(--w);flex:none}
.kb.m :is(.kb-k,.kb-g,.kb-p),.kb.wide :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-160)}
.kb.wide.m :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-200)}
.kb.l :is(.kb-k,.kb-g,.kb-p),.kb.cd :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-240)}
.kb.wide.l :is(.kb-k,.kb-g,.kb-p),.kb.cd.m :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-280)}
.kb.cd.l :is(.kb-k,.kb-g,.kb-p),.kb.ls :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-340)}
.kb.ls.m :is(.kb-k,.kb-g,.kb-p){--w:var(--크기-380)}
.kb.ls.l :is(.kb-k,.kb-g,.kb-p){--w:calc(var(--크기-240) * 2)}
.kb.wide :is(.kb-g,.kb-p){aspect-ratio:16/9}
/* 카드 · 목록 꼴 = 열 안에 아래로 쌓임 */
.kb:is(.ls,.cd) .kb-c{flex-direction:column;flex-wrap:nowrap}
.kb.ls .kb-c{gap:0}
.kb:is(.ls,.cd) .kb-p{aspect-ratio:auto;height:var(--크기-32)}
.kb:is(.ls,.cd) .kb-g{aspect-ratio:auto;height:var(--크기-64)}
.kb th .hd{display:inline-flex;vertical-align:middle}   /* 열 머리도 그 옵션의 색으로 — 묶음 머리와 같게 */
/* 끄는 동안 놓일 자리 */
.kb-g{aspect-ratio:3/4;box-sizing:border-box;border:var(--선-점선);border-radius:var(--모서리-4);pointer-events:none}
.kb-n{padding:var(--간격-틀);color:var(--회색-6)}
/* 열마다 따로 세운 2단 묶음 */
.kb-col{display:flex;flex-direction:column;gap:var(--간격-묶음);min-height:var(--크기-160)}
.kb-s .kb-c{min-height:0}
.kb-sh{padding-bottom:var(--간격-기본);font-size:var(--글자-12);font-weight:var(--굵기-600);color:var(--회색-8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:0;min-width:100%;box-sizing:border-box}   /* 묶음 이름은 한 줄(열 너비는 표지가 정함) — 열마다 줄 수가 달라 표지 높이가 어긋나지 않게(대표 261226) */
.kb-s.over,.kb-col.over{background:var(--강조-연한바탕)}
.kb .kb-a{position:relative;min-width:var(--크기-120);font-weight:var(--굵기-500);color:var(--회색-6);cursor:pointer;white-space:nowrap}
.kb .kb-a:hover,.kb .kb-a:focus-visible{color:var(--강조);outline:none}
/* 줄 띠 이름을 적는 동안에도 다른 줄과 같은 높이 — 안 적으면 그만둠(대표 261226) */
.kb .kb-a[data-on][data-more="y"]{height:calc(var(--크기-160) + var(--간격-칸여백) * 2)}
.kb tbody th[data-on] .in-t{height:var(--크기-44)}
/* 열 이름을 적는 동안에도 그 열이 다른 열처럼 — 줄 사이 선이 이어짐 */
.kb thead .kb-a[data-on][data-more="x"],.kb table:has(.kb-a[data-on][data-more="x"]) tbody tr:not(:last-child) .kb-e{border-bottom:var(--선-구분)}
.kb th[data-on] .in-t{padding:0 var(--간격-칸여백);box-shadow:none;background:var(--회색-1);font-weight:var(--굵기-600);color:var(--회색-9)}
/* 열 머리 · 첫 열 고정(대표 261226): 보드가 제 틀 안에서 위아래 · 좌우로 굴러야 머리가 붙음 — 틀은 남은 높이만큼 */
.kb-w{display:flex;flex-direction:column;gap:var(--간격-틀);min-width:0;flex:1 1 auto;min-height:0;max-height:100%}
.kb thead th:first-child{left:0;z-index:var(--층-고정)}
.kb tbody th{z-index:var(--층-겹침)}
/* 빈 보드의 추가 단추 — 표 끝의 「+ 추가」와 같은 말 */
.kb-new{height:var(--크기-32);padding:0 var(--간격-기본);border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);font:inherit;font-size:var(--글자-13);cursor:pointer}
.kb-w:has(+.kb-new){flex:0 1 auto;height:auto}
.kb-w+.kb-new{align-self:flex-start;margin-left:var(--간격-기본)}
.kb-new:hover,.kb-new:focus-visible{color:var(--강조);outline:none}
/* 등록 중(대표 261226): 띠 한 줄 · 넣은 것은 진하게 — 안 넣은 것은 흐리게(.dm) */
.kb-pm{display:flex;align-items:center;gap:var(--간격-묶음);padding:var(--간격-기본) var(--간격-묶음);border-radius:var(--모서리-4);background:var(--강조-연한바탕);font-size:var(--글자-13);color:var(--회색-8)}
.kb-done{margin-left:auto;flex:none;white-space:nowrap;height:var(--크기-28);padding:0 var(--간격-묶음);border:0;border-radius:var(--모서리-4);background:var(--강조);color:var(--회색-1);font:inherit;font-weight:var(--굵기-600);cursor:pointer}
/* 넣을 자리(대표 261226): 칸에 올리면 표지 크기의 자리 표시가 서고 — 그것을 눌러야 넣을 것을 고르는 보조창이 열림(칸의 다른 빈 곳은 아무 일 없음) */
.kb-p{display:none;align-self:flex-start;align-items:center;justify-content:center;aspect-ratio:3/4;box-sizing:border-box;padding:0;border:var(--선-점선);border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);font:inherit;cursor:pointer}
:root[data-mode="edit"] .kb td[data-kx]:hover:not(.over) .kb-p{display:flex}   /* 읽기 모드에서는 넣을 자리가 서지 않음(대표 261229) */
.kb-p:hover,.kb-p:focus-visible{color:var(--강조);outline:none}
/* 보조창에 끼운 같은 목록의 갤러리: 경로 · 제목 줄 없이 탭 · 도구만, 표지는 좁은 자리에 맞게 작게(크기를 고르면 그대로) */
/* 보조창 본문의 둘레 여백을 되가져감 — 끼운 페이지가 제 여백을 따로 가져서 겹치면 안이 덜 차 보임(대표 261226) */
.kb-z{position:relative;height:calc(100% + var(--간격-틀) * 2);min-height:var(--크기-200);margin:calc(var(--간격-틀) * -1)}
.kb-z :is(.pg-path,.pg-title){display:none}
/* 표지 크기는 고정 — 보조창을 넓히면 칸 수만 늘어남(대표 261226) */
.kb-z .bd.gal:not(.kb-z):not(.kb) .bd-gr{grid-template-columns:repeat(auto-fill,var(--크기-120));justify-content:start}
.kb-z.over{background:var(--강조-연한바탕)}
`;
/* 카드 하나 — 얼굴은 부르는 쪽이 줄 보기 부품에서 받아 건넴(o.face) */
const cardHtml = (o, row) => { const f = o.face(row); return '<div class="bd-r kb-k' + f.cls + (o.dim && o.dim(row) ? " dm" : "") + (o.just === row ? " in" : "") + '" data-id="' + esc(row) + '" draggable="' + !!o.drag + '"' + (f.img ? ' style="--img:url(&quot;' + esc(encodeURI(f.img)) + '&quot;)"' : "") + ">" + f.html + "</div>"; };
/* 줄 보기 부품이 없는 줄(등록 중의 전체 지도 — 다른 자료의 줄)의 표지 */
export const kanbanCover = (title, img, over) => ({ cls: img ? " pic" : "", img, html: '<span class="bd-cv">' + (over || !img ? '<span class="bd-t">' + esc(title) + "</span>" : "") + "</span>" + (over ? "" : '<span class="bd-ut"><span class="bd-t">' + esc(title) + "</span></span>") });
const outOf = (o) => { const P = new Map(o.rows.map((r) => [r, o.at(r)])); return { P, out: (r) => !o.blank && (P.get(r).x === "" || (!!o.ys && P.get(r).y === "")) }; };   /* blank = 값이 빈 줄도 「없음」 칸에 놓음(축을 고치는 지도가 아닌 보드 — 대표 261228) */
export const kanbanNew = (word) => { style(kanbanCss); return '<button type="button" class="kb-new">+ ' + esc(word || "추가") + "</button>"; };
/* 등록 중 띠: 무엇을 하는 중인지 한 줄 + 끝내는 단추 */
export const kanbanPick = (word) => '<div class="kb-pm"><span>' + esc(word) + ' 중 · 표지를 누르면 넣고, 다시 누르면 뺍니다</span><button type="button" class="kb-done">완료</button></div>';
const hd = (x) => (x.h ? '<span class="hd">' + x.h + "</span> " : esc(x.t));
export function kanbanHtml(o) {
  style(kanbanCss); const M = o.more || {}, ax = (a, h) => (M[a] && h.id ? ' data-ax="' + a + '" data-k="' + esc(h.id) + '" tabindex="0"' : ""), plus = (a) => '<th class="kb-a" role="button" tabindex="0" data-more="' + a + '">+ ' + esc(M[a]) + "</th>";
  const lack = [o.ys && M.y && !o.ys.length ? M.y : "", M.x && !o.xs.length ? M.x : ""].filter(Boolean);   /* 축을 고치는 지도인데 줄 · 열이 아직 없음 — 읽기 모드에서는 「+ 코스」가 안 보여 빈 화면만 남던 것(실사용 261231) */
  if (!o.xs.length && !M.x) return '<div class="kb-n">' + esc(o.none) + "</div>";
  const kb = '<div class="kb' + (o.size === "보통" ? " m" : o.size === "크게" ? " l" : "") + (o.ratio === "가로" ? " wide" : "") + (o.shape === "목록" ? " ls" : o.shape === "카드" ? " cd" : "") + '">'; const { P, out } = outOf(o), IN = o.rows.filter((r) => !out(r)), OUT = o.rows.filter(out), of = (x, y) => IN.filter((r) => P.get(r).x === x && (y === null || P.get(r).y === y)), n = (L) => "<small>" + L.length + "</small>";
  const ys = o.ys || [{ v: null, t: "" }], cell = (x, y) => '<td data-kx="' + esc(x) + '"' + (y === null ? "" : ' data-ky="' + esc(y) + '"') + '><div class="kb-c ' + (o.cls || "") + '">' + of(x, y).map((r) => cardHtml(o, r)).join("") + (o.pick ? "" : '<button type="button" class="kb-p" aria-label="' + esc(o.tray || "") + '">+</button>') + "</div></td>";
  if (o.nest && o.ys) return '<div class="kb-w">' + kb + '<table><thead><tr>' + o.xs.map((x) => '<th scope="col">' + hd(x) + n(of(x.v, null)) + "</th>").join("") + "</tr></thead><tbody><tr>" +
    o.xs.map((x) => '<td><div class="kb-col" data-kx="' + esc(x.v) + '">' + o.ys.map((y) => [y, of(x.v, y.v)]).filter((p) => p[1].length).map(([y, L]) => '<div class="kb-s" data-kx="' + esc(x.v) + '" data-ky="' + esc(y.v) + '"><div class="kb-sh" title="' + esc(y.t) + '">' + esc(y.t) + n(L) + '</div><div class="kb-c ' + (o.cls || "") + '">' + L.map((r) => cardHtml(o, r)).join("") + "</div></div>").join("") + "</div></td>").join("") + "</tr></tbody></table></div></div>";
  return '<div class="kb-w">' + kb + '<table><thead><tr>' + (o.ys ? '<th aria-label="' + esc(o.y + " \\ " + o.x) + '"></th>' : "") + o.xs.map((x) => '<th scope="col"' + ax("x", x) + ">" + hd(x) + n(of(x.v, null)) + "</th>").join("") + (M.x ? plus("x") : "") + "</tr></thead><tbody>" +
    ys.map((y) => "<tr>" + (o.ys ? '<th scope="row"' + ax("y", y) + ">" + esc(y.t) + n(IN.filter((r) => P.get(r).y === y.v)) + "</th>" : "") + o.xs.map((x) => cell(x.v, y.v)).join("") + (M.x ? '<td class="kb-e"></td>' : "") + "</tr>").join("") + (ys.length || (o.ys && M.y) ? "" : '<tr><td class="kb-n" colspan="' + (o.xs.length + 2) + '">' + esc(o.noY) + "</td></tr>") + (o.ys && M.y ? "<tr>" + plus("y") + '<td colspan="' + (o.xs.length + 1) + '"></td></tr>' : "") + "</tbody></table></div>" + (lack.length ? '<div class="kb-n">' + esc(lack.join(" · ") + josa(lack[lack.length - 1], "을", "를")) + " 먼저 추가하면 여기에 놓을 수 있습니다</div>" : "") + ((M.x || M.y) && OUT.length ? '<div class="kb-n">아직 칸에 놓지 않은 것 ' + OUT.length + "건</div>" : "") +
    "</div>";
}
/* 끌기: 카드를 집어 칸 위에 놓음. 놓는 곳이 제자리면 아무 일도 없음 */
export function kanbanDrag(box, o) {
  let id = null; const ALL = [box], zone = (e) => e.target.closest && e.target.closest("[data-kx]"), clear = () => ALL.forEach((b) => { b.querySelectorAll(".over").forEach((x) => x.classList.remove("over")); b.querySelectorAll(".kb-g").forEach((x) => x.remove()); });
  /* 놓은 표지가 놓은 곳에서 제자리로 날아감 — 다시 그려진 뒤의 그 칸에서 찾음(몇 장면 기다림) */
  const fly = (row, to, x, y, n = 30) => { if (to.x === "") return; const c = [...box.querySelectorAll(".kb-k,.bd-r")].find((k) => { const td = (k.dataset.id || k.dataset.row) === row && k.closest("[data-kx]"); return td && td.dataset.kx === to.x && (to.y == null || td.dataset.ky === to.y); });
    if (!c) { if (n) requestAnimationFrame(() => fly(row, to, x, y, n - 1)); return; } const r = c.getBoundingClientRect(); c.animate([{ transform: "translate(" + (x - r.left - r.width / 2) + "px," + (y - r.top - r.height / 2) + "px) scale(1.08)", opacity: 0.7 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); };
  const H = {
    dragstart(e) { const c = e.target.closest && e.target.closest(".kb-k,[data-row][draggable=true]"); if (c && o.mine && !o.mine(c)) return; if (!c || !o.can()) { e.preventDefault(); return; } id = c.dataset.id || c.dataset.row; c.classList.add("drag"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); },
    dragover(e) { const z = id && zone(e); if (!z) return; e.preventDefault(); if (!z.classList.contains("over")) { clear(); z.classList.add("over"); const c = z.tagName === "TD" ? z.querySelector(".kb-c") : z.classList.contains("kb-s") ? z.querySelector(".kb-c") : null; if (c && !c.querySelector('.kb-k[data-id="' + CSS.escape(id) + '"]')) c.insertAdjacentHTML("beforeend", '<div class="kb-g"></div>'); } },
    drop(e) { const z = id && zone(e); if (!z) return; e.preventDefault(); const row = id, to = { x: z.dataset.kx, y: z.dataset.ky }; id = null; clear(); o.move(row, to); fly(row, to, e.clientX, e.clientY); },
    dragend() { id = null; clear(); ALL.forEach((b) => b.querySelectorAll(".drag").forEach((x) => x.classList.remove("drag"))); },
  };
  const on = (b) => Object.keys(H).forEach((k) => b.addEventListener(k, H[k])), off = (b) => { Object.keys(H).forEach((k) => b.removeEventListener(k, H[k])); ALL.splice(ALL.indexOf(b), 1); }; on(box);
  return { destroy: () => ALL.slice().forEach(off), add: (b) => { ALL.push(b); on(b); return () => off(b); } };
}
