// 탭 줄 — 탭 이름 + 탭 아이콘(보조창은 아이콘도 없음) + 메뉴 위 탭에만 숫자. tabs({ tabs [{ label, icon?, num? 줄 수(0은 흐리게) }], cur }) → 글 · 눌림 이름(data-pg): tab(data-i)
// 원본: tools/menus/parts/title-row.html 보기 탭(role=tablist — 높이 44 · 사이 4 · 아이콘 16 · 고른 탭 굵게 + 아래 2 굵기 강조 줄) · 숫자 = 서버 저장소 docs/결정/화면/탭-숫자-없음.md
import { css, esc } from "../core/dom.js?v=00688f53";
import { icon } from "../icons/icon.js?v=00688f53";
export const tabsCss = css`
.pt{position:relative;display:flex;gap:var(--간격-붙임);min-width:0;overflow:hidden}
.pt-b{position:relative;flex:none;height:var(--크기-44);box-sizing:border-box;margin:0 0 calc(var(--선-1) * -1);padding:0 var(--간격-칸여백);border:0;border-bottom:var(--선-굵게) solid transparent;background:transparent;display:flex;align-items:center;gap:var(--간격-기본);font-family:inherit;font-size:var(--글자-14);font-weight:var(--굵기-500);color:var(--회색-6);white-space:nowrap;cursor:pointer}
.pt-b[aria-selected="true"]{font-weight:var(--굵기-700);color:var(--회색-9)}
.pt-b[aria-selected="true"]::after{content:"";position:absolute;left:0;right:0;bottom:calc(var(--선-1) - var(--선-굵게));height:var(--선-굵게);background:var(--강조)}
.pt-n{font-size:var(--글자-12);font-weight:var(--굵기-500);color:var(--회색-6)}
.pt-n.zero{color:var(--회색-4)}
/* 탭 차례 끌기 — 잡은 탭은 손을 바로 따라오고(움직임 시간 없음) 비켜 주는 탭만 미끄러짐 */
.pt.drag{user-select:none;touch-action:none}
.pt.drag>.pt-b{cursor:grabbing}
.pt-b.shift{transition:transform var(--시간-보통) var(--시간-곡선)}
.pt-b.held{z-index:var(--층-겹침);background:var(--회색-1);box-shadow:var(--그림자-작게);border-radius:var(--모서리-4)}
/* 도구 줄이 다음 줄로 넘어갈 만큼 좁으면 고른 탭 하나만 남기고 누르면 나머지가 펼쳐짐(대표 261224) — 접을지는 페이지가 재서 머리에 one 을 붙임 */
.pt-dn{display:none}
.one :is(.pg-row,.as-tabs)>.pt>.pt-b:not([aria-selected="true"]){display:none}
.one :is(.pg-row,.as-tabs)>.pt .pt-dn{display:flex;color:var(--회색-6)}
.one :is(.pg-row,.as-tabs)>.pt>.pt-b{height:var(--크기-36);margin:0 0 var(--간격-붙임);border:var(--선-테두리);border-radius:var(--모서리-4)}   /* 접힌 탭은 누르는 단추로 보이게 */
.one :is(.pg-row,.as-tabs)>.pt>.pt-b::after{display:none}
.one :is(.pg-row,.as-tabs)>.pt>.pt-b:hover{background:var(--회색-2)}
[data-vw="phone"] .pt-b{padding:0 var(--간격-붙임);gap:var(--간격-붙임)}   /* 휴대폰: 탭 다섯이 한 폭에 — 아이콘만 뺌 */
[data-vw="phone"] .pt-b>svg{display:none}
`;
const num = (n) => (n == null ? "" : '<span class="pt-n' + (n ? "" : " zero") + '">' + n.toLocaleString("ko-KR") + "</span>");
/* 탭 차례 끌어 수정(대표 261228 "모든 탭들은 원하면 순서 드래그로") — ord = 그 탭 줄의 자리 글자. 차례는 이 브라우저에 탭 이름으로 저장하고, data-i(원래 번호)는 그대로라 누름 · 주소는 안 바뀜 */
const AT = "hada.tabs.", kept = (k) => { try { return JSON.parse(localStorage.getItem(AT + k)) || []; } catch (e) { return []; } };
const inOrder = (o) => { const L = o.tabs.map((t, i) => [t, i]), K = o.ord ? kept(o.ord) : []; if (!K.length) return L; const at = (t) => { const n = K.indexOf(t.label); return n < 0 ? K.length : n; }; return L.slice().sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]); };
/* 끄는 동안: 잡은 탭은 가로로만(탭 줄 안에서) 따라오고, 지나친 탭들은 잡은 탭 너비만큼 옆으로 비켜 줌. 놓으면 그 자리로. 조금도 안 끌었으면 그냥 누름 */
let held = null;
if (typeof document !== "undefined") {
  const tabOf = (e) => (e.target.closest ? e.target.closest(".pt[data-ord]>.pt-b") : null), SLOP = 4;
  const clear = (H) => { for (const b of H.all) { b.style.transform = ""; b.classList.remove("held", "shift"); } H.box.classList.remove("drag"); };
  document.addEventListener("pointerdown", (e) => { const b = tabOf(e); if (!b || e.button !== 0 || b.closest(".one")) return;
    const box = b.parentNode, all = [...box.querySelectorAll(":scope>.pt-b")].filter((x) => x.offsetParent), R = all.map((x) => x.getBoundingClientRect()), n = all.indexOf(b);
    if (all.length < 2) return; held = { b, box, all, R, n, to: n, x: e.clientX, on: false, step: R[n].width + (all[1] ? R[1].left - R[0].right : 0), id: e.pointerId }; });
  document.addEventListener("pointermove", (e) => { const H = held; if (!H || e.pointerId !== H.id) return;
    if (!H.on) { if (Math.abs(e.clientX - H.x) < SLOP) return; H.on = true; H.box.classList.add("drag"); H.b.classList.add("held"); for (const x of H.all) if (x !== H.b) x.classList.add("shift"); try { H.b.setPointerCapture(H.id); } catch (x) {} }
    const me = H.R[H.n], dx = Math.max(H.R[0].left - me.left, Math.min(H.R[H.R.length - 1].right - me.right, e.clientX - H.x)), mid = me.left + me.width / 2 + dx;
    let to = H.n; H.all.forEach((x, k) => { const r = H.R[k], c = r.left + r.width / 2; if (k < H.n && mid < c) to = Math.min(to, k); if (k > H.n && mid > c) to = Math.max(to, k); }); H.to = to;
    H.b.style.transform = "translateX(" + dx + "px)";
    H.all.forEach((x, k) => { if (x !== H.b) x.style.transform = k >= to && k < H.n ? "translateX(" + H.step + "px)" : k <= to && k > H.n ? "translateX(" + -H.step + "px)" : ""; }); e.preventDefault(); });
  const drop = (e, keep) => { const H = held; if (!H || e.pointerId !== H.id) return; held = null; if (!H.on) return; clear(H);
    if (keep && H.to !== H.n) { const at = H.all[H.to]; H.box.insertBefore(H.b, H.to < H.n ? at : at.nextSibling); try { localStorage.setItem(AT + H.box.dataset.ord, JSON.stringify([...H.box.querySelectorAll(":scope>.pt-b")].map((x) => x.dataset.l))); } catch (x) {} }
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; document.addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => document.removeEventListener("click", stop, true), 0); };   /* 끈 뒤의 누름은 탭 수정가 아님 */
  document.addEventListener("pointerup", (e) => drop(e, true)); document.addEventListener("pointercancel", (e) => drop(e, false));
}
/* 탭을 안 고르고 열 때의 처음 탭 = 바꾼 차례의 맨 왼쪽(대표 261229) — firstOf(자리 글자, 탭 이름들) → 원래 번호 */
export const firstOf = (ord, labels) => (labels.length ? inOrder({ ord, tabs: labels.map((label) => ({ label })) })[0][1] : 0);
export const tabs = (o) => '<div class="pt" role="tablist" aria-label="보기 탭"' + (o.ord ? ' data-ord="' + esc(o.ord) + '"' : "") + ">" + inOrder(o).map(([t, i]) => '<button type="button" class="pt-b" role="tab" data-pg="tab" data-i="' + i + '"' + (o.ord ? ' data-l="' + esc(t.label) + '"' : "") + ' aria-selected="' + (i === o.cur ? "true" : "false") + '">' + (t.icon ? icon(t.icon, 16, 2) : "") + esc(t.label) + num(t.num) + '<span class="pt-dn" aria-hidden="true">' + icon("down", 14, 2) + "</span></button>").join("") + "</div>";
