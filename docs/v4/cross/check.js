// 체크 교차표 — 줄 × 열 칸을 눌러 켜고 끄는 표. 무엇의 표인지 모른다(수업의 루틴이 씀).
//   checkBoard(host, D, o) — 칸 격자(cells/draw.js cellBoard)와 같은 이음새: D = { live(주인 줄) → { m, off() }, lock } · o = { row, run, notice }
//     m = { state(), load(), watch(fn), ways, none(), grid() → { label 표 이름, corner, ys [{ k, t, s 작은 글, lock 적을 수 없는 까닭 }], xs [{ k, t }], all 머리 단추의 글, end 끝 열의 이름 }, cells() [{ k: 줄 + "|" + 열, state, name }](없는 칸 = 그 줄에는 없는 열), set([{ k, was, v }], run) }
//   누름 · Space · Enter = 켜고 끔 · 화살표 = 옆 칸 · 머리의 단추 = 그 열을 적을 수 있는 줄 모두 켬(모두 켜져 있으면 모두 끔)
import { stay } from "../core/stay.mjs?v=40a13de8";
import { css, esc, put, style } from "../core/dom.js?v=40a13de8";
import { icon } from "../icons/icon.js?v=40a13de8";
import { loadingBox, stateBox, stateCss } from "../page/state.js?v=40a13de8";
import { crossCss, crossHtml, framed } from "./draw.js?v=40a13de8";

const checkCss = css`
.ck-b.ck-b{max-width:none}   /* 개별 페이지의 정보 줄 너비에 갇히지 않게 — 루틴이 많으면 끝 열까지 보임 */
.ck-b .cr-f{width:fit-content;min-width:min(100%,var(--크기-520))}
.ck-b .cr{width:100%}
.ck-b .cr.live thead th{height:auto;padding-block:var(--간격-기본);white-space:normal;vertical-align:top}
.ck-b .cr.live thead th:first-child{vertical-align:middle}
.ck-b .cr.live tr>th:first-child{min-width:var(--크기-80);padding-inline:var(--간격-기본)}   /* 보조창 기본 폭에서 루틴 셋과 끝 열이 다 보이게 */
.ck-b .cr.live .x{min-width:var(--크기-64);padding-inline:var(--간격-붙임)}
.ck-b .cr.live tbody th{white-space:nowrap}
.ck-b .cr.live tbody th small{display:inline;margin-left:var(--간격-붙임);font-weight:var(--굵기-400)}
.ck-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}   /* 긴 이름 = 단어에서 줄을 바꿔 두 줄까지, 나머지는 올리면 보임 */
.ck-c{display:flex;align-items:center;justify-content:center;width:100%;height:100%;margin:0;padding:0;border:0;background:transparent;cursor:pointer;outline:none}
.ck-c i{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:var(--크기-20);height:var(--크기-20);border:var(--선-테두리);border-radius:var(--모서리-4);color:var(--초록-6)}
.ck-c:hover i,.ck-c:focus-visible i{border-color:var(--강조)}
.ck-c.no{cursor:default}
.ck-c.no i{border-color:var(--회색-3);background:var(--회색-2)}
.ck-a{display:block;margin:var(--간격-붙임) auto 0;padding:0;border:0;white-space:nowrap;border-radius:var(--모서리-4);background:transparent;font:inherit;font-size:var(--글자-12);color:var(--강조);cursor:pointer}
.ck-a:hover,.ck-a:focus-visible{background:var(--강조-연한바탕);outline:none}
`;
const GO = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
export function checkBoard(host, D, o) {
  [stateCss, crossCss, checkCss].forEach(style); host.classList.add("ck-b"); const live = D.live(o.row), m = live.m; let dead = false, G = null, at = new Map();
  const why = (y) => D.lock || y.lock || "", on = (c) => !!(c && c.state), box = (r, c) => host.querySelector('[data-r="' + r + '"][data-c="' + c + '"]');
  const open = (x) => G.ys.filter((y) => !why(y) && at.has(y.k + "|" + x.k)).map((y) => at.get(y.k + "|" + x.k));
  function draw() {
    if (dead) return; const st = m.state(); if (st !== "ok") return void put(host, st === "no" ? stateBox({ icon: "info", title: "표를 읽지 못했습니다" }) : loadingBox());
    const f = host.contains(document.activeElement) ? document.activeElement.dataset : null, had = f && Object.assign({}, f); G = m.grid(); at = new Map(m.cells().map((c) => [c.k, c])); if (!G.xs.length || !G.ys.length) return void put(host, stateBox({ icon: "check", title: m.none() }));
    const YS = G.ys.map((y, r) => Object.assign({ r }, y)), XS = G.xs.map((x, c) => Object.assign({ c }, x));
    put(host, framed(crossHtml({ name: G.label, live: true, corner: G.corner, ys: YS, xs: XS,
      cell: (y, x) => { const c = at.get(y.k + "|" + x.k), no = why(y); return c ? '<button type="button" role="checkbox" class="ck-c' + (no ? " no" : "") + '" data-r="' + y.r + '" data-c="' + x.c + '" aria-checked="' + on(c) + '" aria-label="' + esc(y.t + " · " + x.t) + '"' + (no ? ' aria-disabled="true" title="' + esc(no) + '"' : "") + "><i>" + (on(c) ? icon("check", 14, 2) : "") + "</i></button>" : "–"; },
      ends: [{ k: "n", t: G.end, at: (y) => { const L = G.xs.map((x) => at.get(y.k + "|" + x.k)).filter(Boolean); return why(y) && !L.some(on) ? "" : L.filter(on).length + "/" + L.length; } }] })));
    [...host.querySelectorAll("thead th.x")].forEach((th, c) => { const b = document.createElement("span"); b.className = "ck-t"; b.textContent = th.title = G.xs[c].t; th.replaceChildren(b); });
    if (G.all) [...host.querySelectorAll("thead th.x")].forEach((th, c) => { if (!open(G.xs[c]).length) return; const b = document.createElement("button"); b.type = "button"; b.className = "ck-a"; b.dataset.all = c; b.textContent = G.all; b.setAttribute("aria-label", G.xs[c].t + " " + G.all); th.appendChild(b); });
    const back = had && (had.all != null ? host.querySelector('[data-all="' + had.all + '"]') : box(had.r, had.c)); if (back) back.focus({ preventScroll: true });
  }
  const set = (L, v) => { const E = L.filter((c) => c.state !== v).map((c) => ({ k: c.k, was: c.state, v })); if (E.length) m.set(E, o.run); };
  const H = {
    click(e) {
      const a = e.target.closest(".ck-a"), b = e.target.closest(".ck-c"); if (a) { const L = open(G.xs[+a.dataset.all]); return set(L, L.every(on) ? "" : m.ways[0]); }
      if (!b) return; const y = G.ys[+b.dataset.r], c = at.get(y.k + "|" + G.xs[+b.dataset.c].k), no = why(y); if (no) return o.notice(no); set([c], on(c) ? "" : m.ways[0]);
    },
    keydown(e) { const b = e.target.closest(".ck-c"), d = b && !e.ctrlKey && !e.metaKey && !e.altKey && GO[e.key]; if (b && /^( |Enter)$/.test(e.key)) e.stopPropagation(); if (!d) return; e.preventDefault(); e.stopPropagation(); let r = +b.dataset.r + d[0], c = +b.dataset.c + d[1]; while (G.ys[r] && G.xs[c] && !box(r, c)) { r += d[0]; c += d[1]; } const n = box(r, c); if (n) n.focus(); },
  };
  Object.keys(H).forEach((k) => host.addEventListener(k, H[k])); const off = m.watch(draw); draw(); const rest = stay(() => m.load());
  return { editing: () => false, destroy() { dead = true; rest(); off(); live.off(); Object.keys(H).forEach((k) => host.removeEventListener(k, H[k])); } };
}
