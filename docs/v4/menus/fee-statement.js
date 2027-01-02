// 수강료 줄의 「명세서」 탭 — 금액이 어떻게 나왔는지 위에서 아래로, 영수증처럼(대표 261231). 보기와 인쇄만 하고 수정 · 결제 취소는 「정보」에서.
//   feeStatement({ call, branch() 관 id, place() 관 이름, who(줄) → { name, sub 학교 학년 }, watch(fn) 줄이 바뀜 → 끊기 }) → 딸린 부품 { key, draw(자리, { row }) → { destroy, editing } } — 구성의 side { part: "수강료명세" } 가 이 부품
//   인쇄 = 보고 있는 것 그대로. 확정하지 않은 달은 인쇄하지 않음. 종이에서는 '수강료'를 '교습비'로 적음(서류 표기)
// 셈 = fee-statement.mjs · 정한 것: 서버 저장소 docs/결정/화면/수강료-명세서-탭.md · 화면은-수강료-서류는-교습비.md
import { css, esc, style } from "../core/dom.js?v=c4bd0948";
import { BAR } from "../info/bar.mjs?v=c4bd0948";
import { seg, segCss } from "../page/seg.js?v=c4bd0948";
import { stateBox, stateCss } from "../page/state.js?v=c4bd0948";
import { printOut } from "../view/print.js?v=c4bd0948";
import { billsOf, feeLines } from "./fee-statement.mjs?v=c4bd0948";

const KEY = "수강료명세", ALL = "all";
const feeCss = css`
.fs>.sg{margin-bottom:var(--간격-칸여백)}
.fs-p{padding:var(--간격-묶음);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);font-size:var(--글자-14);line-height:1.5}
.pr-b .fs-p{max-width:calc(var(--크기-320) * 1.5);margin:0 auto;border:0}
.fs-h{padding-bottom:var(--간격-칸여백);border-bottom:var(--선-강조);text-align:center;font-size:var(--글자-17);font-weight:var(--굵기-600)}
.fs-h>small{display:block;font-size:var(--글자-13);font-weight:var(--굵기-500);color:var(--회색-6)}
.fs-i{padding:var(--간격-칸여백) 0;border-bottom:var(--선-점선);font-size:var(--글자-13)}
.fs-i>div{display:flex;gap:var(--간격-기본);padding:var(--간격-2) 0}
.fs-i span{flex:none;width:var(--크기-64);color:var(--회색-6)}
.fs-i small{font-size:inherit;color:var(--회색-6)}
.fs-r{display:flex;align-items:baseline;justify-content:space-between;gap:var(--간격-칸여백);padding:var(--간격-6) 0}
.fs-r small{display:block;font-size:var(--글자-12);color:var(--회색-6)}
.fs-r>b{flex:none;font-weight:var(--굵기-400);font-variant-numeric:tabular-nums}
.fs-t{padding-top:var(--간격-칸여백);font-size:var(--글자-13);font-weight:var(--굵기-600);color:var(--회색-7)}
.fs-r.sub{border-top:var(--선-구분)}
.fs-r.sum{margin-top:var(--간격-붙임);border-top:var(--선-강조);font-size:var(--글자-16)}
.fs-r.left{margin-top:var(--간격-붙임);border-top:var(--선-점선)}
.fs-r:is(.sum,.left),.fs-r:is(.sub,.sum,.left)>b{font-weight:var(--굵기-600)}
.fs .fs-r.due>b{color:var(--빨강-7)}
.fs-w{padding-top:var(--간격-칸여백);text-align:center;font-size:var(--글자-13);color:var(--회색-6)}
.fs-e{display:flex;justify-content:space-between;margin-top:var(--간격-틀);font-size:var(--글자-13)}
`;
const won = (n) => (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("ko-KR") + "원", line = (t, s, n, cls = "", plus) => '<div class="fs-r ' + cls + '"><span>' + esc(t) + (s ? "<small>" + esc(s) + "</small>" : "") + "</span><b>" + (plus && n > 0 ? "+" : "") + won(n) + "</b></div>";
const add = (L, k) => L.reduce((a, x) => a + x[k], 0), one = (L, k) => (new Set(L.map((x) => x[k])).size === 1 ? L[0][k] : "");
/* B = 클래스마다의 셈(하나면 그 클래스만). paper = 종이에 적을 발행일(없으면 화면) */
function sheet(B, o, paper) {
  const law = (t) => (paper ? t.replace("클래스 수강료", "교습비").replace("수강료", "교습비") : t), many = B.length > 1, fixed = B.every((x) => x.fixed), due = add(B, "left"), pays = B.flatMap((x) => x.pays.map((p) => Object.assign({ c: x.name }, p))).sort((a, b) => a.d.localeCompare(b.d)), item = ([k, h]) => (h ? "<div><span>" + k + "</span><div>" + h + "</div></div>" : "");
  const lines = (x) => x.lines.map((l, i) => line(law(l.t), law(l.s), l.n, "", i > 0)).join("");
  return '<div class="fs-p"><div class="fs-h"><small>' + esc(o.place) + "</small>" + law(o.month + " 수강료 명세서") + '</div><div class="fs-i">' + [["학생", esc(o.who.name) + (o.who.sub ? " <small>" + esc(o.who.sub) + "</small>" : "")], ["클래스", many ? "" : esc(B[0].name)], ["청구기간", esc(one(B, "term"))], ["청구일", esc(one(B, "due"))]].map(item).join("") + "</div>" +
    B.map((x) => (many ? '<div class="fs-t">' + esc(x.name + (one(B, "term") ? "" : " · " + x.term)) + "</div>" : "") + lines(x) + (many ? line("소계", "", x.total, "sub") : "")).join("") + line("청구 금액", "", add(B, "total"), "sum") +
    (pays.length ? '<div class="fs-t">결제</div>' + pays.map((p) => line(p.d, [p.t, many ? p.c : ""].filter(Boolean).join(" · "), p.n)).join("") : "") +
    (fixed ? line(due < 0 ? "더 받은 금액" : "남은 금액", "", Math.abs(due), "left" + (due ? " due" : "")) : '<div class="fs-w">아직 확정하지 않은 금액입니다</div>') + (paper ? '<div class="fs-e"><span>발행일 ' + paper + "</span><span>" + esc(o.place) + "</span></div>" : "") + "</div>";
}
export const feeStatement = (X) => ({ key: KEY, draw(host, o) {
  [segCss, stateCss, feeCss].forEach((c) => style(c)); let dead = false, L = [], cur = "", seq = 0; const el = document.createElement("div"), row = String(o.row || "").slice(4), me = {}; el.className = "fs"; el.dataset.part = "수강료 명세서"; host.appendChild(el);
  const month = Number(row.slice(-2)) + "월", shown = () => (cur === ALL ? L : L.slice(0, 1)), info = () => ({ place: X.place(), month, who: X.who(o.row) }), today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }).replace(/-/g, ".");
  const print = () => printOut({ tall: true, bare: true, sheets: [{ name: month + " 교습비 명세서", title: "", html: sheet(shown(), info(), today()) }], sign: { place: "", name: "" } });
  function draw() {
    if (L.length < 2) cur = "";
    el.innerHTML = (L.length > 1 ? seg({ label: "명세서에 넣을 클래스", list: [["", L[0].name], [ALL, "이번 달 모두"]], cur, act: 'data-fs="cut"' }) : "") + sheet(shown(), info());
    BAR.acts(me, shown().every((x) => x.fixed) ? [{ label: "명세서 인쇄", run: print }] : []);
  }
  async function read() {
    const n = ++seq, ask = (q) => Promise.resolve(X.call(Object.assign({ op: "slice", name: "수강료" }, q))).catch(() => null), has = (r) => (r && r.ok ? billsOf(r.rows, row) : []); let r = X.branch() ? await ask({ branch: X.branch(), month: row.slice(-7) }) : null, B = has(r);
    if (!B.length) { r = await ask({ eq: { 수강id: row.slice(0, row.lastIndexOf("|")) } }); B = has(r); } if (dead || n !== seq) return;
    if (!B.length) { el.innerHTML = stateBox({ icon: "info", title: "명세서를 읽지 못했습니다", sub: (r && r.why) || "" }); BAR.acts(me, []); return; } L = B.map(feeLines); draw();
  }
  el.onclick = (e) => { const b = e.target.closest("[data-fs]"); if (b) { cur = b.dataset.k; draw(); } };
  const off = X.watch ? X.watch(() => { if (!dead) read(); }) : null; read();
  return { destroy() { dead = true; if (typeof off === "function") off(); BAR.acts(me, []); el.remove(); }, editing: () => false };
} });
