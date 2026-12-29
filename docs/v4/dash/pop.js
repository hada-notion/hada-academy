// 카드 설정 판 — 한 메뉴의 대시보드(dash/draw.js)와 여러 메뉴를 세는 요약 화면(view/cards.js)이 같이 쓰는 껍데기와 조각. 판 안에 무엇을 놓을지는 쓰는 쪽이 정한다.
//   cardPop(box, o) → { open(i), close(), inView() } — 그 카드의 설정 단추 아래에 판을 띄움. 같은 카드를 다시 누르면 닫고, 바깥을 누르거나 Esc 로도 닫음
//     o = { at(i) → 그 카드의 .ds-set, now(판 | null) 지금 판 { i, host, at 판 안에서 연 고르기, slot, name }, panel() 판 안 그리기, busy() Esc 를 안쪽 입력이 먹는가, back() → 한 겹 뒤로 갔으면 true, shut(판) 닫을 때 치울 것, leave(누른 곳) }
//   setBtn 카드 오른쪽 위 설정 단추 · addBtn(글, act, 더하기 아이콘) 격자 끝 단추 · card(HTML) 판 껍데기 · seg(이름, act, [[key, 글, 못 고름]], 지금 값) · sizes(카드) 폭 · 높이 · foot(i, 장 수) 앞으로 · 뒤로 · 삭제
// 규칙: 서버 저장소 docs/결정/화면/설정-단추-순서.md · 격자-카드-최소-크기.md · 현황도-대시보드-그릇으로.md
import { css, esc } from "../core/dom.js?v=b4e5693d";
import { icon } from "../icons/icon.js?v=b4e5693d";
import { N } from "../values/values.js?v=b4e5693d";
import { HEIGHTS, TYPES } from "./logic.mjs?v=b4e5693d";

export const popCss = css`
.ds-add{grid-column:1/-1;justify-self:start}
.vp.card{width:var(--크기-320);gap:var(--간격-6);cursor:default}
.vp.card .bd-sg{flex:1}
.vp.card .bd-sg>button{flex:1;padding:0}
.vp.card button:disabled{color:var(--회색-3);cursor:default}
`;
export const setBtn = '<span class="ds-set"><button type="button" class="ds-m" data-ds="set" aria-label="카드 설정" title="카드 설정" aria-haspopup="dialog" aria-expanded="false">' + icon("more", 16) + "</button></span>";
export const addBtn = (t, act = "add", plus = true) => '<button type="button" class="ds-m ds-add" data-ds="' + act + '" data-k="' + esc(t) + '">' + (plus ? icon("plus", 16, 2) : "") + esc(t) + "</button>";
export const card = (h) => '<div class="vp card" role="dialog" aria-label="카드 설정">' + h + "</div>";
export const seg = (name, act, L, cur) => '<div class="vp-slot"><span>' + name + '</span><span class="bd-sg" role="group" aria-label="' + name + '">' + L.map(([k, t, off]) => '<button type="button" data-ds="' + act + '" data-k="' + k + '" aria-pressed="' + (k === cur) + '"' + (off ? " disabled" : "") + ' style="--bg:var(--강조-연한바탕);--ink:var(--강조)">' + t + "</button>").join("") + "</span></div>";
/* 가장 작은 크기보다 작게는 못 고름 */
export const sizes = (c) => seg("폭", "wide", [1, 2, 3, 4].map((n) => [String(n), n + "칸", n < TYPES[c.t].w]), String(c.w)) + seg("높이", "tall", HEIGHTS.map((h) => [h, h, HEIGHTS.indexOf(h) < HEIGHTS.indexOf(TYPES[c.t].h)]), c.h);
export const foot = (i, n) => '<div class="vp-foot"><button type="button" class="vp-fb" data-ds="move" data-k="-1"' + (i ? "" : " disabled") + '>앞으로</button><button type="button" class="vp-fb" data-ds="move" data-k="1"' + (i < n - 1 ? "" : " disabled") + '>뒤로</button><button type="button" class="vp-fb clr" data-ds="del">카드 삭제</button></div>';

export function cardPop(box, o) {
  let pop = null;
  const away = (e) => { if (o.leave) o.leave(e.target); if (!e.target.closest || (!pop.host.contains(e.target) && !e.target.closest("[popover]"))) close(); };
  /* Esc = 한 겹씩: 입력 중인 칸 → 판 안에서 연 고르기 → 판 */
  const onKey = (e) => { if (e.key !== "Escape" || e.isComposing || (o.busy && o.busy())) return; e.preventDefault(); e.stopPropagation(); if (o.back && o.back()) return; const b = pop.host.previousElementSibling; close(); b.focus(); };
  function close() { if (!pop) return; if (o.shut) o.shut(pop); const b = pop.host.previousElementSibling; pop.host.parentNode.classList.remove("open"); b.setAttribute("aria-expanded", "false"); pop.host.remove(); pop = null; o.now(null); window.removeEventListener("pointerdown", away, true); window.removeEventListener("keydown", onKey, true); }
  const inView = () => pop.host.firstChild.scrollIntoView({ block: "nearest" });
  function open(i) {
    const same = pop && pop.i === i; close(); if (same) return; const at = o.at(i), host = document.createElement("div"); at.append(host); at.classList.add("open"); at.firstChild.setAttribute("aria-expanded", "true");
    pop = { i, host, at: null, slot: null, name: null }; o.now(pop); const b = at.getBoundingClientRect(), g = box.getBoundingClientRect(); host.style.setProperty("--pop-x", Math.min(0, Math.round(b.right - g.left - N["크기-320"])) + "px"); host.style.setProperty("--pop-y", Math.round(b.bottom) + "px"); window.addEventListener("pointerdown", away, true); window.addEventListener("keydown", onKey, true); o.panel(); inView();
  }
  return { open, close, inView };
}
