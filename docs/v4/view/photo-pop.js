// 머리의 그림을 눌러 여는 작은 창 — 정보 줄의 사진 칸과 같은 입력기(올리기 · 위치 조정 · 지우기)를 누른 그림 옆에 띄운다. 누구의 그림인지 모른다.
//   photoPop(누른 요소, { label, square|round, url() 지금 그림 주소(받는 중 = 빈 글), has 그림이 있는가, watch(fn) → 그만, up(파일) → Promise{ ok, file | why }, off() 지우기, notice(글) })
//     바깥을 누르거나 Esc = 닫힘. 자르기 창이 떠 있는 동안은 닫지 않음
import { css, style } from "../core/dom.js?v=8e4f408a";
import { place } from "../core/pop.js?v=8e4f408a";
import { INPUTS } from "./inputs.js?v=8e4f408a";
const popCss = css`
.pp{box-sizing:border-box;width:var(--크기-320);padding:var(--간격-묶음);border-radius:var(--모서리-4);background:var(--회색-1);box-shadow:var(--그림자-팝오버);font-family:var(--글꼴-기본)}
.pp.all .in-f-pic img{object-fit:contain}   /* 틀이 없는 그림(교재 표지)은 잘리지 않게 */
.pp-at{position:fixed;pointer-events:none}
`;
export function photoPop(from, o) {
  style(popCss); const stop = new AbortController(), el = document.createElement("div"); el.className = "pp" + (o.round || o.square ? "" : " all"); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", o.label); document.body.appendChild(el);
  const close = () => { stop.abort(); off(); inp.destroy(); el.remove(); seat.remove(); if (from.isConnected) from.focus({ preventScroll: true }); };
  const inp = INPUTS["사진"].open(el, { v: o.url(), label: o.label, name: o.name, square: !!o.square, round: !!o.round, up: o.up }, (f) => { if (f.t === "save" && !f.v) o.off(); else if (f.t === "notice") o.notice(f.text); });
  const off = o.has && !o.url() ? o.watch(() => { const u = o.url(); if (u) { off(); inp.send({ type: "set", v: u }); } }) : () => {};
  const R = from.getBoundingClientRect(), seat = document.createElement("div"); seat.className = "pp-at"; ["left", "top", "width", "height"].forEach((k) => (seat.style[k] = R[k] + "px")); document.body.appendChild(seat);   /* 올리면 머리가 다시 그려져 누른 그림이 바뀜 — 창은 누른 자리에 둠 */
  place(seat, el); inp.send({ type: "open" });
  const cutting = () => !!document.querySelector(".ak");
  ["mousedown", "click"].forEach((k) => el.addEventListener(k, (e) => e.stopPropagation()));
  el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); close(); } });
  document.addEventListener("pointerdown", (e) => { if (!el.contains(e.target) && !cutting()) close(); }, { capture: true, signal: stop.signal });
}
