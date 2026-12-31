// 아이콘만 있는 단추에 마우스를 올리면 바로 옆에 뜨는 안내(대표 261230 "어떤 페이지인지 좀더 제대로 보이면") — 이름 한 줄 + 아랫줄(어느 메뉴 · 마지막 글)
//   tipOn(box): box 안의 [data-tip] 에 붙음. data-tip = 이름 · data-tip-sub = 아랫줄 · data-tip-at = 'l'(왼쪽, 기본) | 'r'. 누르거나 굴리면 사라짐 · 손가락 화면에서는 안 뜸
import { css, esc, style } from "./dom.js?v=d42b6428";
const tipCss = css`
.tp{position:fixed;z-index:var(--층-알림);box-sizing:border-box;max-width:var(--크기-280);padding:var(--간격-기본) var(--간격-칸여백);border-radius:var(--모서리-4);background:var(--회색-9);color:var(--회색-1);box-shadow:var(--그림자-메뉴);pointer-events:none;font-size:var(--글자-12);line-height:var(--글자꼴-세부설명-줄높이);transform:translateY(-50%)}
.tp>b{display:block;font-size:var(--글자-13);font-weight:var(--굵기-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tp>span{display:block;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
`;
const WAIT = 120, GAP = 8;
export function tipOn(box) {
  style(tipCss); let at = null, el = null, timer = 0;
  function off() { clearTimeout(timer); at = null; if (el) { el.remove(); el = null; } }
  box.addEventListener("pointerover", (e) => {
    const b = e.pointerType === "mouse" && e.target.closest("[data-tip]"); if (b === at) return; off(); if (!b) return; at = b;
    timer = setTimeout(() => {
      if (!b.isConnected) return; const r = b.getBoundingClientRect(), d = b.dataset;
      el = document.createElement("div"); el.className = "tp"; el.setAttribute("role", "tooltip"); el.innerHTML = "<b>" + esc(d.tip) + "</b>" + (d.tipSub || "").split("\n").filter(Boolean).map((t) => "<span>" + esc(t) + "</span>").join("");
      document.body.appendChild(el); el.style.top = r.top + r.height / 2 + "px";
      if (d.tipAt === "r") el.style.left = r.right + GAP + "px"; else el.style.right = innerWidth - r.left + GAP + "px";
    }, WAIT);
  });
  ["pointerleave", "pointerdown", "wheel", "keydown"].forEach((k) => box.addEventListener(k, off, { passive: true }));
  return { off };
}
