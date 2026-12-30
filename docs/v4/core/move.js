// 밀려 나오고 들어가는 움직임 한 곳(대표 261223) — 보조창 · 서브 메뉴 · 학원 칸 · 채팅이 같이 씀
//   slideIn(칸, 쪽) = 이미 놓인 칸이 제자리로 밀려 나옴 · slideOut(칸, 바탕 상자, 쪽) = 칸을 지우기 직전에 부름: 그 모습의 사본이 들어가고 사라짐(나머지 화면은 바로 넓어짐)
//   쪽 = 'x' 넓은 꼴의 채팅: 자리만 옮김(가리지 않음 — 틀이 화면 밖을 가림). 본문은 넓은 채로 한 번만 바뀌고 패널만 그 위를 미끄러짐(틀 frame/layout.js, 대표 261230 "본문 전체가 흔들리는 게 보여" → 새로 짬) · 'r' 오른쪽 끝 · 'l' 왼쪽 끝 · 'w' 제자리에서 오른쪽부터 가려짐(서브 메뉴 폭만큼 — 학원 칸). 늘 자기 자리 안에서만 보임(옆 칸을 덮지 않음). 움직임 줄이기를 켠 기기에서는 없음(still)
import { css, style } from "./dom.js?v=51a11026";
const moveCss = css`
.mv-in{animation:var(--시간-서랍) var(--시간-곡선)}
.mv-out{z-index:var(--층-팝오버-밑);pointer-events:none;animation:var(--시간-서랍) var(--시간-곡선) reverse forwards}
.mv-r{animation-name:mv-r}.mv-x{animation-name:mv-x}.mv-out.mv-x{z-index:var(--층-팝오버)}.mv-l{animation-name:mv-l}.mv-w{animation-name:mv-w}
@keyframes mv-r{from{transform:translateX(100%);clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@keyframes mv-x{from{transform:translateX(100%)}}
@keyframes mv-l{from{transform:translateX(-100%);clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
@keyframes mv-w{from{clip-path:inset(0 var(--크기-200) 0 0)}to{clip-path:inset(0)}}
`;
export const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const run = (el, names, done) => { style(moveCss); el.classList.add(...names); el.addEventListener("animationend", function end(e) { if (e.target === el) { el.removeEventListener("animationend", end); done(); } }); };
export function slideIn(el, side, since) { if (!el || still() || el.classList.contains("mv-in")) return; const n = ["mv-in", "mv-" + side]; if (since) el.style.animationDelay = -since + "ms";   /* since = 이미 지난 시간(ms) — 움직이는 사이 다시 그려진 칸이 그 자리부터 이어 감 */ run(el, n, () => { el.classList.remove(...n); el.style.animationDelay = ""; }); }
export const slideMs = (el) => parseFloat(getComputedStyle(el).getPropertyValue("--시간-서랍")) * (/ms\s*$/.test(getComputedStyle(el).getPropertyValue("--시간-서랍")) ? 1 : 1000) || 0;
export function slideOut(el, host, side) {
  if (!el || still()) return;
  const g = el.cloneNode(true), a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), G = g.querySelectorAll("*");
  el.querySelectorAll("*").forEach((x, i) => { if (x.value !== undefined && G[i].value !== x.value) G[i].value = x.value; });   /* 적던 글 · 굴린 자리는 사본에 옮겨 줘야 따라옴 */
  Object.assign(g.style, { position: "absolute", gridArea: "auto", left: a.left - b.left + "px", top: a.top - b.top + "px", width: a.width + "px", height: a.height + "px" });
  g.classList.remove("mv-in"); g.setAttribute("aria-hidden", "true"); g.inert = true; host.append(g);
  el.querySelectorAll("*").forEach((x, i) => { if (x.scrollTop) G[i].scrollTop = x.scrollTop; });
  run(g, ["mv-out", "mv-" + side], () => g.remove());
}
