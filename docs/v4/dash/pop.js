// 카드 설정 판 — 한 메뉴의 대시보드(dash/draw.js)와 여러 메뉴를 세는 요약 화면(view/cards.js)이 같이 쓰는 껍데기와 조각. 판 안에 무엇을 놓을지는 쓰는 쪽이 정한다.
//   cardPop(box, o) → { open(i), close(), inView() } — 그 카드의 설정 단추 아래에 판을 띄움. 같은 카드를 다시 누르면 닫고, 바깥을 누르거나 Esc 로도 닫음
//     o = { at(i) → 그 카드의 .ds-set, now(판 | null) 지금 판 { i, host, at 판 안에서 연 선택, slot, name }, panel() 판 안 그리기, busy() Esc 를 안쪽 입력이 먹는가, back() → 한 겹 뒤로 갔으면 true, shut(판) 닫을 때 치울 것, leave(누른 곳) }
//   setBtn 카드 오른쪽 위 설정 단추 · addBtn(글, act, 더하기 아이콘) 격자 끝 단추 · card(HTML) 판 껍데기 · seg(이름, act, [[key, 글, 못 고름]], 지금 값) · sizes(카드) 폭 · 높이 · foot(앞으로 됨, 뒤로 됨, 무엇) 앞으로 · 뒤로 · 삭제 · secHead(차례, 이름, 설명) 구역의 제목 줄 · numAt(자리 band) 숫자 줄의 꼴 · undoKeys(box, back) → 떼기
// 규칙: 서버 저장소 docs/결정/화면/설정-단추-순서.md · 격자-카드-최소-크기.md · 현황도-대시보드-그릇으로.md
import { css, esc } from "../core/dom.js?v=c4bd0948";
import { icon } from "../icons/icon.js?v=c4bd0948";
import { N } from "../values/values.js?v=c4bd0948";
import { HEIGHTS, TYPES } from "./logic.mjs?v=c4bd0948";

export const popCss = css`
.ds-end{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:var(--간격-6)}
.ds-sec{position:relative;grid-column:1/-1;display:flex;align-items:center;gap:var(--간격-칸여백);min-height:var(--크기-28);padding-right:var(--크기-44)}
.ds-c~.ds-sec{margin-top:var(--간격-묶음)}
.ds-sec>b{font-size:var(--글자-18);font-weight:var(--굵기-700);line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ds-sec>small{flex:1;min-width:0;font-size:var(--글자-13);color:var(--회색-6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ds-sec>.ds-set{top:0}
/* 나란한 숫자 카드는 한 줄로 이음 — 사이 틈까지 당겨 붙이고 가는 선 하나 */
.ds-c.join{margin-left:calc(-1 * var(--간격-묶음));border-left:var(--선-구분);border-top-left-radius:0;border-bottom-left-radius:0}
.ds-c.tail{border-right:0;border-top-right-radius:0;border-bottom-right-radius:0}
.ds-c.hot .nu-n{color:var(--빨강-7)}
/* 카드 · 구역은 편집 모드에서만 수정 · 추가 · 삭제(대표 261231) */
[data-mode="read"] .ds :is(.ds-set,.ds-new){display:none}
.ds-set .vp.card{max-width:none}   /* 자리의 기준이 작은 단추라, 보조창의 폭 제한(판 = 자리 폭까지)은 받지 않음 */
.ds-nm{flex:1;min-width:0;height:var(--크기-32);border:var(--선-테두리);border-radius:var(--모서리-4)}
.vp.card{width:var(--크기-320);gap:var(--간격-6);cursor:default}
.vp.card .bd-sg{flex:1}
.ds-bk{align-self:flex-start;display:flex;align-items:center;gap:var(--간격-붙임);padding:0}
.vp.card .bd-sg>button{flex:1;padding:0}
.vp.card button:disabled{color:var(--회색-3);cursor:default}
`;
export const setBtn = '<span class="ds-set"><button type="button" class="ds-m" data-ds="set" aria-label="카드 설정" title="카드 설정" aria-haspopup="dialog" aria-expanded="false">' + icon("more", 16) + "</button></span>";
export const addBtn = (t, act = "add", plus = true) => '<button type="button" class="ds-m ds-add" data-ds="' + act + '" data-k="' + esc(t) + '">' + (plus ? icon("plus", 16, 2) : "") + esc(t) + "</button>";
export const card = (h) => '<div class="vp card" role="dialog" aria-label="카드 설정">' + h + "</div>";
export const seg = (name, act, L, cur) => '<div class="vp-slot"><span>' + name + '</span><span class="bd-sg" role="group" aria-label="' + name + '">' + L.map(([k, t, off]) => '<button type="button" data-ds="' + act + '" data-k="' + k + '" aria-pressed="' + (k === cur) + '"' + (off ? " disabled" : "") + ' style="--bg:var(--강조-연한바탕);--ink:var(--강조)">' + t + "</button>").join("") + "</span></div>";
/* 가장 작은 크기보다 작게는 못 고름 */
export const sizes = (c) => seg("폭", "wide", [1, 2, 3, 4].map((n) => [String(n), n + "칸", n < TYPES[c.t].w]), String(c.w)) + seg("높이", "tall", HEIGHTS.map((h) => [h, h, HEIGHTS.indexOf(h) < HEIGHTS.indexOf(TYPES[c.t].h)]), c.h);
export const secHead = (i, name, note) => '<div class="ds-sec" data-i="' + i + '" data-sec="' + esc(name) + '"><b role="heading" aria-level="2">' + esc(name) + "</b><small>" + esc(note || "") + "</small>" + setBtn + "</div>";
export const numAt = (b) => (b.join ? " join" : "") + (b.tail ? " tail" : "");
export const foot = (up, down, what = "카드") => '<div class="vp-foot"><button type="button" class="vp-fb" data-ds="move" data-k="-1"' + (up ? "" : " disabled") + '>앞으로</button><button type="button" class="vp-fb" data-ds="move" data-k="1"' + (down ? "" : " disabled") + '>뒤로</button><button type="button" class="vp-fb clr" data-ds="del">' + what + " 삭제</button></div>";

/* 되돌리기 키 — 판이 닫혀 초점이 빈 자리에 있어도 받음. back("was" | "now") → 한 일이 있으면 true. 글을 적는 칸에서는 그 칸의 되돌리기 */
export function undoKeys(box, back) {
  const f = (e) => { const t = e.target; if (e.defaultPrevented || e.altKey || !(e.ctrlKey || e.metaKey) || !/^Key[ZY]$/.test(e.code) || !(t === document.body || box.contains(t)) || t.closest("input,textarea,[contenteditable]") || !box.offsetParent) return; if (back(e.code === "KeyY" || e.shiftKey ? "now" : "was", e)) e.preventDefault(); };
  window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
}
export function cardPop(box, o) {
  let pop = null;
  const away = (e) => { if (o.leave) o.leave(e.target); if (!e.target.closest || (!pop.host.contains(e.target) && !e.target.closest("[popover]"))) { const p = pop; window.addEventListener("pointerup", () => setTimeout(() => { if (pop === p) close(); }), { once: true, capture: true }); } };   /* 누름이 끝난 뒤 닫음 — 판이 먼저 사라져 화면이 밀리면 누르던 단추를 놓침 */
  /* Esc = 한 겹씩: 입력 중인 칸 → 판 안에서 연 선택 → 판 */
  const onKey = (e) => { if (e.key !== "Escape" || e.isComposing || (o.busy && o.busy())) return; e.preventDefault(); e.stopPropagation(); if (o.back && o.back()) return; const b = pop.host.previousElementSibling; close(); b.focus(); };
  function close() { if (!pop) return; if (o.shut) o.shut(pop); const b = pop.host.previousElementSibling; pop.host.parentNode.classList.remove("open"); b.setAttribute("aria-expanded", "false"); pop.host.remove(); pop = null; o.now(null); window.removeEventListener("pointerdown", away, true); window.removeEventListener("keydown", onKey, true); }
  const inView = () => pop.host.firstChild.scrollIntoView({ block: "nearest" });
  function open(i) {
    const same = pop && pop.i === i; close(); if (same) return; const at = o.at(i), host = document.createElement("div"); at.append(host); at.classList.add("open"); at.firstChild.setAttribute("aria-expanded", "true");
    pop = { i, host, at: null, slot: null, name: null }; o.now(pop); const b = at.getBoundingClientRect(), g = box.getBoundingClientRect(); host.style.setProperty("--pop-x", Math.min(0, Math.round(b.right - g.left - N["크기-320"])) + "px"); host.style.setProperty("--pop-y", Math.round(Math.min(b.bottom, window.innerHeight - N["크기-320"])) + "px"); /* 화면 아래쪽에서 열어도 판이 그만큼은 높고, 이어서 보이게 굴림 */ window.addEventListener("pointerdown", away, true); window.addEventListener("keydown", onKey, true); o.panel(); inView();
  }
  return { open, close, inView };
}
