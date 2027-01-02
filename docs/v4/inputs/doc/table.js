// 글 안의 표 하나 — <hada-table data-t="table" data-r 줄마다 칸 글(JSON) · data-e 머리줄 있음 · edit 고침>. 칸을 누르면 위에 표 막대(＋줄 · ＋칸 · −줄 · −칸 · 머리줄 · 굵게 · 표 지우기)
//   Tab = 다음 칸(끝 칸이면 줄을 더함) · Shift+Tab = 앞 칸 · Enter = 칸 안 다음 줄 · Esc = 표를 통째로 고름
//   el.value = { t: 'table', r, e? } · el.at(줄, 칸) = 그 칸에 커서 · 사건 table-change · table-esc · card-off(지우기 — 편집기가 받음)
// 규칙: 서버 저장소 docs/기준/화면/편집기-261219.md 2장
import { css, esc } from "../../core/dom.js?v=9ceedcc8";
import { clean } from "./clean.js?v=9ceedcc8";
import { inkCss, tableFit } from "./logic.mjs?v=9ceedcc8";
const CSS = css`
:host{display:block;position:relative;margin:var(--간격-6) 0;font-size:var(--글자-14);line-height:1.6;color:var(--회색-9)}
.s{overflow-x:auto}
table{width:100%;border-collapse:collapse}
td{min-width:var(--크기-52);padding:var(--간격-6) var(--간격-10);border:var(--선-구분);vertical-align:top;outline:none;overflow-wrap:anywhere;word-break:keep-all}
:host([data-e]) tr:first-child td{background:var(--편집기-바탕-회색);font-weight:var(--굵기-600)}
td:focus{box-shadow:var(--편집기-고리-고름)}
:host([data-bs]) table{box-shadow:var(--편집기-고리-고름)}
a{color:var(--강조)}
.fill{padding:0 var(--간격-6);border-radius:var(--모서리-4);background:var(--편집기-칩-바탕);color:var(--편집기-칩-글);font-weight:var(--굵기-600)}
.b{display:none;flex-wrap:wrap;gap:var(--간격-붙임);margin-bottom:var(--간격-붙임)}
:host([edit]:focus-within) .b{display:flex}
.b button{height:var(--크기-28);padding:0 var(--간격-기본);border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);font:inherit;font-size:var(--글자-12);color:var(--회색-8);cursor:pointer}
.b button:hover{background:var(--회색-2)}
.b button[aria-pressed="true"]{background:var(--강조-연함);color:var(--강조-진함)}
` + inkCss("td span");
const DO = [["row", "＋ 줄"], ["col", "＋ 칸"], ["rowOff", "− 줄"], ["colOff", "− 칸"], ["head", "머리줄"], ["bold", "굵게"], ["off", "표 지우기"]];
class HadaTable extends HTMLElement {
  constructor() {
    super(); const R = this.attachShadow({ mode: "open", delegatesFocus: false });
    ["keydown", "beforeinput", "input", "paste"].forEach((k) => R.addEventListener(k, (e) => { e.stopPropagation(); this["_" + k](e); }));   /* 칸에서 일어난 일은 바깥 편집기가 받지 않음 */
    R.addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); }); R.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) this._do(b.dataset.do); });
  }
  connectedCallback() { this._draw(); }
  get value() { const r = this.cells().map((L) => L.map((d) => clean(d).replace(/<br>$/, ""))); return Object.assign({ t: "table", r }, this.dataset.e ? { e: 1 } : {}); }
  cells() { return [...this.shadowRoot.querySelectorAll("tr")].map((x) => [...x.children]); }
  at(r, c) { const d = (this.cells()[r] || [])[c]; if (!d) return; d.focus(); const s = getSelection(), g = document.createRange(); g.selectNodeContents(d); g.collapse(!d.textContent); s.removeAllRanges(); s.addRange(g); }
  _here() { const d = this.shadowRoot.activeElement, C = this.cells(), r = C.findIndex((L) => L.includes(d)); return r < 0 ? [C.length - 1, C[0].length - 1] : [r, C[r].indexOf(d)]; }
  _draw() { const on = this.hasAttribute("edit"), T = tableFit(JSON.parse(this.dataset.r || "[]"));
    this.shadowRoot.innerHTML = "<style>" + CSS + "</style>" + (on ? '<div class="b" role="toolbar" aria-label="표 막대">' + DO.map(([k, n]) => '<button type="button" tabindex="-1" data-do="' + k + '"' + (k === "head" ? ' aria-pressed="' + !!this.dataset.e + '"' : "") + ">" + n + "</button>").join("") + "</div>" : "")
      + '<div class="s"><table>' + T.map((L, r) => "<tr>" + L.map((h, c) => "<td" + (on ? ' contenteditable="true" aria-label="' + esc(r + 1 + "줄 " + (c + 1) + "칸") + '"' : "") + ">" + (/<br>$/.test(h) ? h + "<br>" : h) + "</td>").join("") + "</tr>").join("") + "</table></div>"; }
  _keep() { this.dataset.r = JSON.stringify(this.value.r); this.dispatchEvent(new CustomEvent("table-change", { bubbles: true, composed: true })); }
  _input() { this._keep(); }
  _beforeinput() {}
  _paste(e) { e.preventDefault(); const t = e.clipboardData.getData("text/plain").replace(/\r/g, "").replace(/\t/g, " ").replace(/\n+$/, ""); document.execCommand("insertHTML", false, esc(t).replace(/\n/g, "<br>")); }
  _keydown(e) {
    if (e.isComposing || e.keyCode === 229) return; const [r, c] = this._here(), C = this.cells(), n = C[0].length;
    if (e.key === "Escape") { e.preventDefault(); this.dispatchEvent(new CustomEvent("table-esc", { bubbles: true, composed: true })); }
    else if (e.key === "Tab") { e.preventDefault(); const i = r * n + c + (e.shiftKey ? -1 : 1); if (i < 0) return; if (i >= C.length * n) return this._do("row"); this.at(Math.floor(i / n), i % n); }
    else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); document.execCommand("insertLineBreak"); }
  }
  _do(k) {
    if (k === "off") { this.dispatchEvent(new CustomEvent("card-off", { bubbles: true, composed: true })); return; } if (k === "bold") { document.execCommand("bold"); this._keep(); return; }
    let [r, c] = this._here(); const T = this.value.r, n = T[0].length;
    if (k === "row") T.splice(++r, 0, Array(n).fill("")), c = 0; else if (k === "col") c++, T.forEach((L) => L.splice(c, 0, "")); else if (k === "rowOff") { if (T.length < 2) return; T.splice(r, 1); r = Math.min(r, T.length - 1); } else if (k === "colOff") { if (n < 2) return; T.forEach((L) => L.splice(c, 1)); c = Math.min(c, n - 2); }
    else if (this.dataset.e) delete this.dataset.e; else this.dataset.e = "1";
    this.dataset.r = JSON.stringify(T); this._draw(); this.at(r, c); this._keep();
  }
}
if (!customElements.get("hada-table")) customElements.define("hada-table", HadaTable);
