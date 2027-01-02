// 작은 창 — 목록의 한 줄을 더하거나 고치는 창. 화면 가운데에 뜨고 뒤를 가린다(대표 261226 — 서버 저장소 docs/결정/화면/작은-창은-가운데-두-칸.md).
//   높이는 하나(정해진 몇 줄뿐인 창 = 내용만큼 — 대표 261231), 폭 = 왼쪽(적는 칸, 보조창 폭) + 오른쪽(side 가 있을 때 — 보통은 왼쪽과 같은 폭, wide 면 넓게). 열린 뒤에는 크기가 바뀌지 않는다.
//   side = { title, note 흐린 글, wide, plain 상자 · 바탕 없이, draw(자리, { value(칸), refresh() 왼쪽 줄을 다시 }) → { refresh() 왼쪽 값이 바뀜, destroy() } } 왼쪽에서 고른 것의 결과(주간 캘린더 · 알림톡 미리 보기 · 더하는 목록의 지금 모습)
// 안은 정보 줄(info/rows.js, 좁은 꼴) 그대로라 칸마다 바로 저장되고 저장 단추가 없다. 무엇의 줄인지 모른다.
//   subWin(home, { title, note 제목 아래 흐린 글, shows(열 선언) 지금 보일 칸인가(info/rows.js), rows [열 선언](또는 body(자리) → { focus, editing, refresh, destroy } 안을 직접 그림), value(칸), save(칸, 값), notice(글) 알림, drop 지울 수 있으면 함수, link { label, run } 맨 아래 단추(다른 페이지로), over() 닫힌 뒤, stay 바깥을 눌러도 닫지 않음, twice() 창을 연 누름에 이어 막을 또 누름(두 번 누름), subs [딸린 목록 선언(draw)] 정보 줄 아래에 놓을 것, done { label, run } 맨 아래 단추(적던 칸을 받은 뒤 부름 — 닫는 것은 부르는 쪽) }) → { at(요소) 그 요소 아래(모자라면 위)에 놓음, refresh(), editing(), close() }
//     처음 고르는 칸 = start(칸) — 없으면 고칠 수 있는 첫 칸(대표 261224) · enter(칸) = 그 칸에서 Enter로 저장한 뒤
//     flat = 뜨지 않고 home 안에 그대로 놓음(보조창에서 적는 추가 — 제목 · 닫기는 보조창 머리 것)
//     home = 창이 딸릴 자리(목록 상자). 닫기 = X · Esc(입력 중이면 그 칸의 Esc가 먼저) · 바깥 누름(입력 중이던 값은 저장하고 닫음 · 틀린 글이면 그대로)
// 모양 원본: 서버 저장소 test/screen/aside-window.html(대표 261223 — 결정 정보-탭-학적-가족은-목록과-작은창)
import { css, esc, style } from "../core/dom.js?v=b80e95f3";
import { icon } from "../icons/icon.js?v=b80e95f3";
import { infoRows } from "../info/rows.js?v=b80e95f3";
import { docInput } from "../inputs/doc/draw.js?v=b80e95f3";
import { MODE } from "../info/mode.mjs?v=b80e95f3";
import { asideHead, tabsInto } from "../page/aside.js?v=b80e95f3";
import { inputOf } from "./inputs.js?v=b80e95f3";

const winCss = css`
.sw{box-sizing:border-box;width:calc(var(--보조창-폭-기본) - 2 * var(--간격-틀));padding:var(--간격-칸여백) var(--간격-묶음);background:var(--회색-1);border-radius:var(--모서리-4);box-shadow:var(--그림자-팝오버);overflow:visible;font-family:var(--글꼴-기본);font-size:var(--글자-14)}
.sw-v{position:fixed;inset:0;width:auto;height:auto;margin:0;padding:0;border:0;background:var(--그림자-회색9-32);align-items:center;justify-content:center;color:var(--회색-9)}
.sw-v:popover-open{display:flex}
.sw:not(.flat){display:flex;flex-direction:column;width:auto;max-width:calc(100vw - 2 * var(--간격-묶음));height:min(var(--창높이),calc(100dvh - 2 * var(--간격-묶음)));padding:0;box-shadow:var(--그림자-창);overflow:hidden}
.sw.fit:not(.flat){height:auto;max-height:min(var(--창높이),calc(100dvh - 2 * var(--간격-묶음)))}   /* 줄이 늘거나 바뀔 일이 없는 창 = 내용만큼. 연 뒤에는 그 높이로 고정(at) */
.sw:not(.flat)>.sw-h{padding:var(--간격-칸여백) var(--간격-칸여백) var(--간격-칸여백) var(--간격-묶음);border-bottom:var(--선-테두리)}
.sw-m{flex:1 1 auto!important;min-height:0;display:flex}
.sw-l{flex:none;box-sizing:border-box;width:var(--보조창-폭-기본);max-width:100%;display:flex;flex-direction:column;padding:var(--간격-칸여백) var(--간격-묶음) var(--간격-묶음)}
.sw-l>*{flex:none}
.sw-l>.sw-in{flex:1 1 auto;min-height:0;overflow-y:auto;margin-inline:calc(-1 * var(--간격-묶음));padding-inline:var(--간격-묶음)}
.sw-r{flex:none;box-sizing:border-box;width:var(--보조창-폭-기본);min-width:0;display:flex;flex-direction:column;border-left:var(--선-테두리);background:var(--바탕-종이)}
.sw-r.wide{width:var(--창폭-옆넓은)}
.sw-rh{flex:none;display:flex;align-items:baseline;gap:var(--간격-기본);padding:var(--간격-칸여백) var(--간격-묶음)}
.sw-rh b{flex:none;white-space:nowrap;font-weight:var(--굵기-600)}
.sw-rh span{font-size:var(--글자-12);color:var(--회색-6)}
.sw-rb{flex:1;min-height:0;display:flex;flex-direction:column;margin:0 var(--간격-묶음) var(--간격-묶음);background:var(--회색-1);border:var(--선-테두리);border-radius:var(--모서리-4);overflow:hidden}
.sw-rb>*{flex:1;min-height:0}
.sw-r.plain{background:transparent}
.sw-r.plain .sw-rb{display:block;overflow-y:auto;margin:0;padding:0 var(--간격-묶음) var(--간격-묶음);background:transparent;border:0;border-radius:0}   /* plain = 상자 없이 칸을 그대로 채움(체크 목록 — 대표 261227) */
@media (max-width:51em){.sw-m{flex-direction:column;overflow-y:auto}.sw-l,.sw-r,.sw-r.wide{width:100%}.sw-l>.sw-in{flex:none;overflow:visible}.sw-r{border-left:0;border-top:var(--선-테두리);min-height:var(--크기-420)}.sw-l>.sw-go{position:sticky;bottom:0}}   /* 칸이 많으면 가운데만 밀림 — 제목과 단추는 늘 보임 */
.sw:not(.flat)>*{flex:none}
.sw:not(.flat)>.sw-in{flex:0 1 auto;min-height:0;overflow-y:auto;margin-inline:calc(-1 * var(--간격-묶음));padding-inline:var(--간격-묶음)}
.sw.flat{width:auto;padding:0;background:transparent;box-shadow:none}
.sw.flat .sw-h{display:none}
.sw.flat .sw-u{margin-top:var(--간격-기본)}.sw.flat .sw-u[hidden]{display:none}.sw.flat .sw-u .sw-rh{display:none}.sw.flat .sw-u .sw-rb{display:block;margin:0;padding:0;background:transparent;border:0;border-radius:0;overflow:visible}   /* 보조창 안의 체크 목록 = 시간표의 학생 등록과 같은 모양 — 상자 · 제목 없이 칸 폭 그대로(대표 261229) */
.sw-h{display:flex;align-items:center;gap:var(--간격-붙임);padding-bottom:var(--간격-기본)}
.sw-t{flex:1;min-width:0;font-weight:var(--굵기-600)}
.sw-n{padding-bottom:var(--간격-기본);font-size:var(--글자-12);color:var(--회색-6)}
.sw-b{height:var(--크기-28);padding:0 var(--간격-6);border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);display:flex;align-items:center;gap:var(--간격-붙임);font:inherit;cursor:pointer}
.sw-b:hover,.sw-b:focus-visible{background:var(--회색-2);color:var(--회색-9);outline:none}
.sw-go{box-sizing:border-box;width:100%;height:var(--크기-36);margin-top:var(--간격-칸여백);padding:0 var(--간격-칸여백);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);color:var(--회색-9);display:flex;align-items:center;justify-content:center;gap:var(--간격-붙임);font:inherit;font-weight:var(--굵기-500);cursor:pointer}.sw-go kbd{font-family:inherit;font-size:var(--글자꼴-세부설명-강조-크기);font-weight:var(--글자꼴-세부설명-강조-굵기);color:var(--회색-6)}
.sw-go:hover{background:var(--회색-2)}
.sw-go:focus-visible{border-color:var(--강조);outline:none}
.as-body:has(>.sl-step){display:flex;flex-direction:column;padding:0;overflow:hidden}   /* 보조창 안에서 한 단계 들어감 — 앞 단계는 숨고 [돌아가기]로 나옴(대표 261227) */
.as-body:has(>.sl-step)>:not(.sl-step),.sl-step:has(~.sl-step){display:none}
.as-body.as-body>.sl-step:not(:has(~.sl-step)){display:flex}
.sl-step{flex:1;min-height:0;flex-direction:column}
.as:has(>.as-body>.sl-step)>.as-slot{display:none}   /* 단계 = 새 보조창 통째로(돌아가기 · 제목) — 앞 보조창의 머리와 탭은 보이지 않음(대표 270102) */
.as-body:has(>.sl-step){scrollbar-gutter:auto}
:root:has([data-bb="save"]) .as .sw.flat.end>.sw-go[data-sw="done"]{display:none}   /* 보조창의 추가는 모두 하단 바의 「완료」로 끝냄(대표 270102 "다 동일하게 규칙으로") — 하단 바가 없는 좁은 화면에서만 창 안의 단추 */
.sl-sh{flex:none}.sl-sh .as-id{padding-bottom:var(--간격-칸여백)}.sl-sh .as-btns>.sw-b{white-space:nowrap}
.sw-doc{min-height:var(--크기-200);cursor:text}
.sw.onpart .if-g>.if-r,.sw.ondoc>.sw-in,.sw.ondoc>.sw-n,.sw.ondoc>.sw-u,.sw:not(.ondoc)>.sw-doc{display:none}
.sl-sb{flex:1;min-height:0;overflow-y:auto;padding:var(--간격-틀)}
.sl-sb:empty::before{content:"불러오는 중";color:var(--회색-7);animation:st-late var(--시간-느림) var(--시간-느림) both}   /* 고를 것을 읽는 동안 빈 채로 두지 않음(270101) */
`;
const TWICE = 600;   /* 창이 뜬 뒤 이 안의 두 번째 누름은 창을 연 두 번 누름(ms) */
export const ADD_TONE = ["강조-연한바탕", "강조"];   /* 추가하는 창의 머리 그림 = 아직 제 색이 없으므로 어디서나 메뉴와 같은 색 */
export const LATER = " 탭은 추가한 뒤에 열 수 있습니다";
export const LATE = 90;   /* 입력 중이던 칸이 저장될 틈(ms) */
/* 보조창 안에서 한 단계 들어감: stepIn(그 안의 요소, { title, icon, back() 돌아가기, edit() · drop() 있으면 단추 · dropSay 「삭제」 대신 적을 말 }) → { home 안을 놓을 자리, close() } · 보조창 밖이면 null(가운데 창으로).
   줄을 열거나 더할 때 가운데 창 대신 이것 — 보조창에서는 계속 보조창(대표 261227). 단계 안에서 또 열면 그 위에 쌓임 */
export function stepIn(from, o) {
  const body = from && from.closest && from.closest(".as-body"); if (!body) return null; style(winCss);
  const el = document.createElement("div"), own = body.closest(".as"), T = own ? [...own.querySelectorAll(".as-t")].filter((x) => x.closest(".as") === own).pop() : null, who = T && T.firstChild ? T.firstChild.textContent : ""; el.className = "sl-step"; el.dataset.part = "보조창 단계";   /* who = 앞 보조창의 이름(무엇에 딸린 것인지 — 제목 아래 흐린 글) */
  const extra = (o.edit ? '<button type="button" class="sw-b" data-st="edit">' + icon("edit", 16, 2) + "편집</button>" : "") + (o.drop ? '<button type="button" class="sw-b" data-st="drop" title="' + esc(o.dropSay || "휴지통으로") + '">' + (o.dropSay ? "" : icon("trash", 16, 2)) + esc(o.dropSay || "삭제") + "</button>" : "");
  el.innerHTML = '<div class="sl-sh">' + asideHead({ title: o.title, sub: who && who !== o.title ? [{ label: who }] : [], icon: o.icon || "docText", tone: o.tone || ["회색-3", "회색-7"], back: true, expand: !!o.go, more: false, tab: "" }).replace('data-pg="asideback"', 'data-st="back"').replace('<div class="as-btns">', '<div class="as-btns">' + extra) + '</div><div class="sl-sb"></div>';
  el.stepGo = o.go || null;   /* 보조창 머리의 「확대」가 이 단계의 줄이 가진 개별 페이지로 가는 길 */ body.append(el); el.addEventListener("click", (e) => { const b = e.target.closest("[data-st]"); if (!b) return; e.stopPropagation(); o[b.dataset.st](); });
  return { home: el.lastChild, close() { el.remove(); } };
}
/* 열려 있는 추가 창들 — 하단 바의 「완료」가 맨 나중 것을 끝냄. finishAdd() → 끝낼 창이 있었나 */
const DONES = new Set();
export const finishAdd = () => { const el = [...DONES].filter((x) => x.isConnected && x.offsetWidth).pop(); if (el) el.dispatchEvent(new CustomEvent("sw-done")); return !!el; };
export function subWin(home, o) {
  style(winCss);
  const el = document.createElement("div"); el.className = "sw" + (o.flat ? " flat" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", o.title); el.dataset.part = "작은 창";
  const head = '<div class="sw-h"><span class="sw-t">' + esc(o.title) + "</span>" + (o.edit ? '<button type="button" class="sw-b" data-sw="edit">' + icon("edit", 16, 2) + "편집</button>" : "") + (o.drop ? '<button type="button" class="sw-b" data-sw="drop" title="' + esc(o.dropSay || "휴지통으로") + '">' + (o.dropSay ? "" : icon("trash", 16, 2)) + esc(o.dropSay || "삭제") + "</button>" : "") + '<button type="button" class="sw-b" data-sw="x" aria-label="닫기" title="닫기 (Esc)">' + icon("x", 16, 2) + "</button></div>";
  const goBtn = o.link ? '<button type="button" class="sw-go" data-sw="go">' + esc(o.link.label) + icon("right", 16, 2) + "</button>" : o.done ? '<button type="button" class="sw-go" data-sw="done">' + esc(o.done.label) + " <kbd>Ctrl S</kbd></button>" : "", up = !!(o.done && o.done.up);   /* done.up = 단추가 적는 칸 바로 아래(지금 적힌 목록보다 위 — 대표 261229 보호자 · 형제 추가) */
  const left = (o.note ? '<div class="sw-n">' + esc(o.note) + "</div>" : "") + '<div class="sw-in"></div>' + (up ? goBtn : "") + (o.flat && o.side ? '<div class="sw-u"><div class="sw-rh"><b>' + esc(o.side.title || "") + '</b></div><div class="sw-rb"></div></div>' : "") /* 보조창 안에서는 옆 칸이 적는 칸 아래에 놓임(대표 261229 "학생 선택을 가장 아래로") */ + (up ? "" : goBtn);   /* 저장 단추 = Ctrl+S(편집의 저장과 같은 키) */
  el.innerHTML = o.flat ? head + left : head + '<div class="sw-m"><div class="sw-l">' + left + "</div>" + (o.side ? '<div class="sw-r' + (o.side.wide ? " wide" : "") + (o.side.plain ? " plain" : "") + '"><div class="sw-rh"><b>' + esc(o.side.title || "") + "</b><span>" + esc(o.side.note || "") + '</span></div><div class="sw-rb"></div></div>' : "") + "</div>";
  /* 머리의 탭 = 그 자료의 보조창과 같은 탭(대표 270102 "탭도 그대로" · 270103): tabs [정보 다음의 탭 이름] · doc 본문 칸 { label, value(), save(글) } = 추가하면서 바로 적음. 딸린 자료의 탭은 추가한 뒤에 열림 */
  let DI = null, TB = null; const heads = () => { const D = o.doc, T = [...new Set((D ? [D.label] : []).concat(o.tabs || []))]; if (!o.flat || !(D || o.tabs)) return; const dbox = D && Object.assign(document.createElement("div"), { className: "sw-doc" });
    if (D) { el.querySelector(".sw-in").after(dbox); dbox.addEventListener("click", (e) => { if (e.target === dbox && DI) DI.el.focus(); }); }
    TB = tabsInto(el, ["정보"].concat(T), (n) => { const doc = n > 0 && !!D && T[n - 1] === D.label, part = n > 0 && (o.subs || []).some((x) => x.title === T[n - 1]) /* 같이 적는 목록(시간표의 학생) = 그 탭에서는 그것만 */; if (n > 0 && !doc && !part) { o.notice(T[n - 1] + LATER); return false; } el.classList.toggle("ondoc", doc); el.classList.toggle("onpart", part); if (doc) { if (!DI) DI = docInput(dbox, { v: D.value(), label: D.label, ph: "" }, (f) => { if (f.t === "save") D.save(f.v); }); setTimeout(() => DI && DI.el.focus(), 0); } return true; }); };
  /* 하단 바의 「완료」 · Ctrl+S 로 끝낸 추가 = 저장되어 창이 닫히면 편집 모드도 끝냄(줄에 바로 적는 추가와 같게). 막혀서 창이 남았으면 다음 누름부터 새로 */
  let ending = false; const doneRun = () => { if (DI) o.doc.save(DI.value()); ending = bar; o.done.run(); };
  const veil = o.flat ? null : Object.assign(document.createElement("div"), { className: "sw-v" });   /* 가운데 창의 가림 막 — 뒤 화면은 눌리지 않고, 막을 누르면 닫힘 */
  if (veil) { veil.append(el); home.append(veil); } else home.append(el); heads();
  if (veil && o.twice) { const born = performance.now(); veil.addEventListener("click", (e) => { if (e.detail > 1 && performance.now() - born < TWICE) { e.stopPropagation(); o.twice(); } }, true); }   /* 창을 연 누름에 바로 이은 두 번째 누름(막이나 창에 닿음) = 부른 쪽의 두 번 누름 */
  const bar = !!(o.flat && o.done && !o.done.own && el.closest(".as")); if (bar) el.classList.add("end"); let shut = false, side = null; if (bar) { DONES.add(el); if (!MODE.on()) MODE.set(true); } const under = () => { const u = el.querySelector(".sw-u"); if (u && o.side.shown) u.hidden = !o.side.shown(); };   /* shown() = 아래 칸을 보일 때(묶어서 적기를 켰을 때만 학생 목록) */
  /* groups = 정보 탭과 같은 묶음 모양(제목 + 줄 — 추가 창도 편집 화면과 같은 꼴, 대표 261229). 없으면 묶음 하나 */
  const G = o.groups ? o.groups.map((g, i) => ({ title: g.title, rows: g.rows, subs: (g.subs || []).concat(i === o.groups.length - 1 ? o.subs || [] : []) })) : [{ title: "", rows: o.rows, subs: o.subs || [] }], ALL = G.flatMap((g) => g.rows);
  const fit = !o.flat && !o.side && !o.body && !(o.subs || []).length && !ALL.some((r) => r.when); if (fit) el.classList.add("fit");
  const box = el.querySelector(".sw-in"), saved = (k, v) => { const r = o.save(k, v), re = () => { under(); if (side && side.refresh && !shut) side.refresh(); }; if (r && r.then) r.then(re, () => {}); else re(); return r; };
  const info = o.body ? o.body(box) : infoRows(box, { nar: true, quick: true, enter: o.enter, shows: o.shows, groups: G, sub: (host, D, first) => D.draw(host, { row: "", first, notice: o.notice }), value: o.value, save: saved, notice: o.notice, input: (h, io, cb) => inputOf(io).open(h, io, cb) });
  const soon = () => setTimeout(() => { if (!info.editing()) close(); }, LATE);   /* 입력 중이던 칸이 저장된 다음에 · 틀린 글로 붙잡혀 있으면 닫지 않음 */
  const out = (e) => { ending = false; if (o.step && e.target.closest && e.target.closest(".sl-step,.bb")) return;   /* 단계 안(위에 쌓인 단계 포함)과 하단 바(「편집」 · 「완료」)를 누른 것은 바깥이 아님 — Ctrl+S 와 같게 그 단계에 머묾 */ if (!o.stay && !el.contains(e.target) && !e.target.closest(".ak")) soon(); };   /* 확인 창(core/ask.js)은 바깥이 아님 */
  const esc1 = (e) => { if (e.key !== "Escape" || e.isComposing || info.editing() || document.querySelector(".ak") || el.querySelector(".sw") || (o.step && el.closest(".sl-step") && el.closest(".sl-step").nextElementSibling)) return;   /* 안에 연 작은 창이 있으면 그것부터 */ ending = false;   /* 막힌 「완료」 뒤에 Esc 로 그만두면 다른 곳에 모아 둔 값까지 저장하지 않음 */ e.preventDefault(); e.stopPropagation(); close(); };
  function close() { if (shut) return; shut = true; DONES.delete(el); if (ending) setTimeout(() => MODE.save(), 0); window.removeEventListener("pointerdown", out, true); window.removeEventListener("keydown", esc1, true); window.removeEventListener("keydown", save1, true); if (side && side.destroy) side.destroy(); if (DI) DI.destroy(); DI = null; if (TB) TB.off(); info.destroy(); if (veil) { if (veil.matches(":popover-open")) veil.hidePopover(); veil.remove(); } else el.remove(); o.over(); }
  /* Ctrl+S = 맨 아래 단추(추가 · 저장) — 적던 칸은 먼저 저장하고(LATE), 안에 연 작은 창이 있으면 그것이 받음 */
  const save1 = (e) => { if (!o.done || !(e.ctrlKey || e.metaKey) || e.altKey || !/^[sS]$/.test(e.key) || e.isComposing || el.querySelector(".sw")) return; e.preventDefault(); e.stopPropagation(); const a = document.activeElement; if (a && el.contains(a) && a.blur && info.editing()) a.blur(); setTimeout(() => { if (!shut && !info.editing()) doneRun(); }, LATE); };
  window.addEventListener("pointerdown", out, true); window.addEventListener("keydown", esc1, true); window.addEventListener("keydown", save1, true);
  el.addEventListener("sw-done", () => setTimeout(() => { if (!shut && !info.editing()) doneRun(); }, LATE));
  el.addEventListener("click", (e) => { e.stopPropagation(); const b = e.target.closest("[data-sw]"); if (!b) return; if (b.dataset.sw === "go") { close(); o.link.run(); } else if (b.dataset.sw === "edit") o.edit(); else if (b.dataset.sw === "drop") { o.drop(); close(); } else if (b.dataset.sw === "done") setTimeout(() => { if (!shut && !info.editing()) doneRun(); }, LATE); else if (o.stay) close(); else soon(); });
  return {
    at() { const first = !el.dataset.up; el.dataset.up = "1"; if (!first) return; if (veil) { veil.setAttribute("popover", "manual"); veil.showPopover(); if (fit) el.style.height = el.offsetHeight + "px"; } if (o.side) { side = o.side.draw(el.querySelector(".sw-rb"), { value: o.value, refresh: () => info.refresh() }) || null; under(); } if (o.body) return info.focus(); if (o.link) return el.querySelector('[data-sw="go"]').focus({ preventScroll: true }); const n = Math.max(0, ALL.findIndex((r) => (o.start ? r.key === o.start : !r.ro))); if (ALL[n]) info.mark(ALL[n].key); /* 적을 칸이 하나도 없는 창(여러 줄 일 — 값이 모두 줄마다) */ const f = el.querySelector('[data-if="' + n + '"] input,[data-if="' + n + '"] [tabindex]') || el.querySelector(".if-r input,.if-r [tabindex]"); if (f) f.focus({ preventScroll: true }); },
    refresh: info.refresh, editing: info.editing, close, el,
  };
}
