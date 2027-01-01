// 채우는 교차표 — 줄 × 열 칸을 눌러 바로 적는 표. 무엇의 표인지 모른다(시험 성적이 씀).
//   fillBoard(host, { label 표 이름, corner, ys [{ k, t }], xs [{ k, t }], text(y, x) 칸의 글, lock(y, x) 적을 수 없는 까닭(없으면 빈 글), input 글 입력기에 넘길 값(kind · check), put(y, x, 글) 저장, seal(y, x) 참이면 지금은 안 열림(읽기 모드의 적힌 칸), name(y) 있으면 줄 이름을 눌러 부름, paste(들어갈 칸들 — cross/logic.mjs landing) 여러 칸 붙여넣기, notice }) → { draw(), editing(), destroy() }
//   누름 · Enter = 적기, 적고 Enter = 아래 칸 · Tab = 옆 칸(이어서 적음), Esc = 버림. 화살표로 칸을 옮기고 글자를 치면 바로 적힘
import { css, esc, put, style } from "../core/dom.js?v=00688f53";
import { textInput } from "../inputs/text/draw.js?v=00688f53";
import { manyCells } from "../core/many-cells.mjs?v=00688f53";
import { textRows } from "../paste/read.mjs?v=00688f53";
import { crossCss, crossHtml } from "./draw.js?v=00688f53";
import { landing } from "./logic.mjs?v=00688f53";

const fillCss = css`
.cf{overflow:auto}
.cf .cr{width:100%}
.cf .cr td.x{position:relative;min-width:var(--크기-60)}
.cf .cr tr>th:first-child{min-width:var(--크기-96);padding:0 var(--간격-기본) 0 0}
.cf-c{box-sizing:border-box;width:100%;height:100%;margin:0;padding:0 var(--간격-붙임);border:0;background:transparent;font:inherit;color:inherit;cursor:pointer;outline:none}
.cf-c:hover{background:var(--바탕-종이)}
.cf-c:focus{box-shadow:inset 0 0 0 var(--선-1) var(--강조)}
.cf-n{margin:0;padding:0;border:0;background:transparent;font:inherit;color:inherit;text-align:left;cursor:pointer}
.cf-n:hover,.cf-n:focus-visible{text-decoration:underline;outline:none}
.cf-c.no{color:var(--회색-5);cursor:default}
.cf-i{position:absolute;inset:0;background:var(--회색-1)}
`;
const GO = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
export function fillBoard(host, o) {
  style(crossCss); style(fillCss); host.classList.add("cf"); let inp = null, dead = false;
  const cell = (r, c) => host.querySelector('[data-r="' + r + '"][data-c="' + c + '"]'), at = (b) => [+b.dataset.r, +b.dataset.c], ys = () => o.ys(), xs = () => o.xs();
  function draw() {
    if (dead || inp) return; const f = host.contains(document.activeElement) && document.activeElement.dataset.r ? at(document.activeElement) : null;
    put(host, crossHtml({ name: o.label, corner: o.corner, ys: ys().map((y, r) => Object.assign({ r }, y, o.name && typeof o.name === "function" ? { face: '<button type="button" class="cf-n" data-y="' + esc(y.k) + '" title="' + esc(y.t) + ' 자세히">' + esc(y.t) + "</button>" } : {})), xs: xs().map((x, c) => Object.assign({ c }, x)), cell: (y, x) => { const why = o.lock(y.k, x.k); return '<button type="button" class="cf-c' + (why ? " no" : "") + '" data-r="' + y.r + '" data-c="' + x.c + '" aria-label="' + esc(y.t + " " + x.t) + '"' + (why ? ' title="' + esc(why) + '"' : "") + ">" + esc(why ? "–" : o.text(y.k, x.k)) + "</button>"; } }));
    if (f && cell(...f)) cell(...f).focus({ preventScroll: true });
  }
  const move = (r, c) => { const b = cell(r, c); if (b) b.focus(); return b; };
  /* 이어 적을 때 적을 수 없는 칸(그 과목을 듣지 않는 학생)은 건너뜀 — 끝까지 없으면 바로 다음 칸 */
  const past = (r, c, [dr, dc, on]) => { for (let n = 1; cell(r + dr * n, c + dc * n); n++) if (!o.lock(ys()[r + dr * n].k, xs()[c + dc * n].k)) return [dr * n, dc * n, on]; return [dr, dc, on]; };
  function open(r, c, text) {
    const b = cell(r, c), y = ys()[r].k, x = xs()[c].k, why = o.lock(y, x); if (why) return o.notice(why); if (o.seal && o.seal(y, x)) return;
    const box = document.createElement("div"); box.className = "cf-i"; b.parentNode.appendChild(box); let keep = null;
    const over = (step) => { if (!inp) return; const v = keep; inp.destroy(); inp = null; box.remove(); if (v != null && v !== o.text(y, x)) o.put(y, x, v); draw(); if (step) { if (step[2]) step = past(r, c, step); const n = move(r + step[0], c + step[1]); if (n && step[2] && !o.lock(ys()[r + step[0]].k, xs()[c + step[1]].k) && !(o.seal && o.seal(ys()[r + step[0]].k, xs()[c + step[1]].k))) open(r + step[0], c + step[1]); else if (!n) move(r, c); } };
    inp = textInput(box, Object.assign({ v: o.text(y, x), size: "칸", label: ys()[r].t + " " + xs()[c].t }, o.input()), (f) => {
      if (f.t === "save") keep = f.v; else if (f.t === "enter") setTimeout(() => over([1, 0, true])); else if (f.t === "next") setTimeout(() => over([0, 1, true])); else if (f.t === "prev") setTimeout(() => over([0, -1, true])); else if (f.t === "drop") setTimeout(() => over()); else if (f.t === "cancel") setTimeout(() => { keep = null; over([0, 0]); }); else if (f.t === "notice") o.notice(f.text);
    });
    inp.send({ type: "open", text });
  }
  const H = {
    click(e) { const n = e.target.closest(".cf-n"), b = e.target.closest(".cf-c"); if (n) o.name(n.dataset.y); else if (b) open(...at(b)); },
    /* 엑셀에서 여러 칸: 입력 중이던 칸은 버리고 그 칸부터 */
    paste(e) { const td = e.target.closest("td.x"), b = td && td.querySelector(".cf-c"), t = e.clipboardData && e.clipboardData.getData("text/plain"); if (!b || !o.paste || !t || (inp && !manyCells(t))) return; e.preventDefault(); e.stopPropagation(); const [r, c] = at(b); if (inp) { const box = td.querySelector(".cf-i"); inp.destroy(); inp = null; box.remove(); } o.paste(landing(textRows(t), r, c, ys(), xs())); draw(); move(r, c); },
    keydown(e) { const b = e.target.closest(".cf-c"); if (!b || e.ctrlKey || e.metaKey || e.altKey) return; const [r, c] = at(b); if (GO[e.key]) { e.preventDefault(); e.stopPropagation(); move(r + GO[e.key][0], c + GO[e.key][1]); } else if (/^\d$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); open(r, c, e.key); } },
  };
  Object.keys(H).forEach((k) => host.addEventListener(k, H[k])); draw();
  return { draw, editing: () => !!inp, destroy() { dead = true; if (inp) inp.destroy(); Object.keys(H).forEach((k) => host.removeEventListener(k, H[k])); } };
}
