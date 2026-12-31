// 밀려 나오고 들어가는 움직임 한 곳(대표 261223) — 보조창 · 서브 메뉴 · 학원 칸 · 채팅이 같이 씀
//   slideIn(칸, 쪽) = 이미 놓인 칸이 제자리로 밀려 나옴 · slideOut(칸, 바탕 상자, 쪽) = 칸을 지우기 직전에 부름: 그 모습의 사본이 들어가고 사라짐(나머지 화면은 바로 넓어짐)
//   쪽 = 'r' 오른쪽 끝(보조창 · 채팅 — 같은 움직임, 대표 261230) · 'l' 왼쪽 끝 · 'w' 제자리에서 오른쪽부터 가려짐(서브 메뉴 폭만큼 — 학원 칸). 늘 자기 자리 안에서만 보임(옆 칸을 덮지 않음). 움직임 줄이기를 켠 기기에서는 없음(still)
import { css, style } from "./dom.js?v=2519d3a4";
const moveCss = css`
.mv-in{animation:var(--시간-서랍) var(--시간-곡선)}
.mv-out{z-index:var(--층-팝오버-밑);pointer-events:none;animation:var(--시간-서랍) var(--시간-곡선) reverse forwards}
.mv-r{animation-name:mv-r}.mv-l{animation-name:mv-l}.mv-w{animation-name:mv-w}
@keyframes mv-r{from{transform:translateX(100%);clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes mv-l{from{transform:translateX(-100%);clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
@keyframes mv-w{from{clip-path:inset(0 var(--크기-200) 0 0)}to{clip-path:inset(0)}}
`;
export const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const run = (el, names, done) => { style(moveCss); el.classList.add(...names); el.addEventListener("animationend", function end(e) { if (e.target === el) { el.removeEventListener("animationend", end); done(); } }); };
export function slideIn(el, side, since) { if (!el || still() || el.classList.contains("mv-in")) return; const n = ["mv-in", "mv-" + side]; if (since) el.style.animationDelay = -since + "ms";   /* since = 이미 지난 시간(ms) — 움직이는 사이 다시 그려진 칸이 그 자리부터 이어 감 */ run(el, n, () => { el.classList.remove(...n); el.style.animationDelay = ""; }); }
export const slideMs = (el) => parseFloat(getComputedStyle(el).getPropertyValue("--시간-서랍")) * (/ms\s*$/.test(getComputedStyle(el).getPropertyValue("--시간-서랍")) ? 1 : 1000) || 0;
/* 옆 칸이 열리고 닫혀 바탕 폭이 바뀔 때(대표 261230 "본문이 흔들려"): 오른쪽에 붙어 자리만 옮겨지는 것들(머리의 도구 · 하단 바 안내)이 한 번에 튀지 않고 패널과 같은 시간 · 곡선으로 미끄러짐.
   spots(바탕, 빼는 곳) = 바꾸기 전에 자리를 적어 둠 → 바꾼 뒤 glide(바탕, 적어 둔 것). 크기가 바뀐 것 · 빼는 곳 안(굴리는 본문 — 보조창처럼 바로 바뀜) · 움직이는 조상을 따라가는 것은 건드리지 않음 */
export function spots(root, skip) { if (still()) return null; const m = new Map(); root.querySelectorAll("*").forEach((e) => { if (e.closest(skip)) return; const b = e.getBoundingClientRect(); if (b.width && b.height) m.set(e, b); }); return m; }
export function glide(root, was) {
  if (!was) return; const moved = new Map(), cs = getComputedStyle(root);
  was.forEach((a, e) => { if (!e.isConnected) return; const b = e.getBoundingClientRect(), dx = Math.round(a.left - b.left); if (dx && Math.abs(a.width - b.width) < 1 && Math.abs(a.top - b.top) < 1) moved.set(e, dx); });
  moved.forEach((dx, e) => { let p = e.parentElement; while (p && p !== root && !moved.has(p)) p = p.parentElement; const by = dx - (moved.get(p) || 0); if (by) e.animate([{ transform: "translateX(" + by + "px)" }, { transform: "none" }], { duration: slideMs(root), easing: cs.getPropertyValue("--시간-곡선").trim() || "ease" }); });
}
export function slideOut(el, host, side) {
  if (!el || still()) return;
  const g = el.cloneNode(true), a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), G = g.querySelectorAll("*");
  el.querySelectorAll("*").forEach((x, i) => { if (x.value !== undefined && G[i].value !== x.value) G[i].value = x.value; });   /* 적던 글 · 굴린 자리는 사본에 옮겨 줘야 따라옴 */
  Object.assign(g.style, { position: "absolute", gridArea: "auto", left: a.left - b.left + "px", top: a.top - b.top + "px", width: a.width + "px", height: a.height + "px" });
  g.classList.remove("mv-in"); g.setAttribute("aria-hidden", "true"); g.inert = true; host.append(g);
  el.querySelectorAll("*").forEach((x, i) => { if (x.scrollTop) G[i].scrollTop = x.scrollTop; });
  run(g, ["mv-out", "mv-" + side], () => g.remove());
}
