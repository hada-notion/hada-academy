// 카드에 다 못 들어가는 것 — 카드 안에는 스크롤을 두지 않는다(대표 261231). 들어가는 줄까지만 보이고 나머지는 「더 보기」가 그 메뉴를 연다. 반쯤 잘린 줄도 보이지 않게 감춤.
//   fit(격자를 둔 자리) → { destroy } — 카드의 내용이 바뀌거나 폭이 달라질 때마다 다시 맞춤. 줄 하나도 못 들어가면 첫 줄은 둠
// 규칙: 서버 저장소 docs/결정/화면/카드에는-스크롤이-없다.md
import { css, style } from "../core/dom.js?v=dbd033a1";

const fitCss = css`
.ds-cut{visibility:hidden}
.ds-kb>.ds-cut{display:none}
`;
const ROWS = ".bd-r,.tb-row,.ds-l,.ds-kc", GAP = 1;   /* px — 소수 자리 높이가 어긋난 만큼은 봐줌 */
export function fit(root) {
  style(fitCss);
  const one = (b) => {
    b.querySelectorAll(".ds-cut").forEach((x) => x.classList.remove("ds-cut")); const kb = b.querySelector(":scope>.ds-kb");
    if (kb) for (let i = kb.children.length - 1; i > 0 && kb.scrollWidth > kb.clientWidth + GAP; i--) kb.children[i].classList.add("ds-cut");   /* 보드의 열 */
    const L = [...b.querySelectorAll(ROWS)]; if (L.length < 2) return; const end = b.getBoundingClientRect().bottom + GAP, gone = L.map((r, i) => i > 0 && r.getBoundingClientRect().bottom > end); L.forEach((r, i) => { if (gone[i]) r.classList.add("ds-cut"); });
    b.querySelectorAll(".bd-g").forEach((h) => { const g = h.nextElementSibling, R = g ? [...g.querySelectorAll(ROWS)] : []; if (R.length && R.every((r) => r.matches(".ds-cut"))) h.classList.add("ds-cut"); });   /* 줄이 하나도 안 보이는 묶음은 머리도 감춤 */
  };
  const all = () => root.querySelectorAll(".ds-c:not(.cal,.num,.all)>.ds-b").forEach(one), mo = new MutationObserver(all), ro = new ResizeObserver(all);
  mo.observe(root, { childList: true, subtree: true }); ro.observe(root); all();
  return { destroy() { mo.disconnect(); ro.disconnect(); } };
}
