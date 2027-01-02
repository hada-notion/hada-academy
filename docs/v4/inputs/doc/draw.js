// 입력기 — 본문(공용 편집기). 긴 글 칸 가운데 구성에 doc 이 있는 것(공지 · 기록장 · 상담 · 메모 · 일정의 기록). 저장 값은 긴 글과 같은 글(마크다운) — 서버 칸은 그대로다.
//   docInput(host, o, cb) → 다른 입력기와 같은 약속 { send, value, view, el, destroy } — 치다가 멈추면 · 벗어나면 저장(save), Ctrl+Enter = enter
//     o = { v 글, ph 자리 글, label, ro 보기만 }
//   docCell(값) → 표 · 목록에 보이는 글(꾸밈 기호를 뺌)
import { css, style } from "../../core/dom.js?v=4a5f2ed3";
import { fromMd, plain, toMd } from "./logic.mjs?v=4a5f2ed3";
import "./hada-doc.js?v=4a5f2ed3";
const docInCss = css`
hada-doc{display:block;min-width:0;cursor:text}
hada-doc[readonly]{cursor:auto}
.if-v>hada-doc{width:100%;padding:var(--간격-기본) var(--간격-묶음);box-sizing:border-box}
`;
export const docCell = (v) => plain(v);
/* 본문 아래 상태 줄 — 「작성 중 · 작성 완료」와 「임시저장 · 저장」 단추(서버 설계 242, 대표 261228 "임시저장이면 작성중인 상태고 저장을 하면 작성 완료").
   글은 치다가 멈추면 늘 저장됨 — 단추는 상태만 바꿈. o = { on() 지금 작성 완료인가, set(완료인가) 그 칸에 저장, flush() 적던 글부터 저장 } */
const docStCss = css`
.dw{display:flex;align-items:center;gap:var(--간격-기본);margin-top:var(--간격-기본);font-size:var(--글자-12);line-height:1.5;color:var(--회색-5);cursor:default}
.dw-s{display:inline-flex;align-items:center;gap:var(--간격-붙임)}
.dw-s::before{content:"";width:var(--크기-5);height:var(--크기-5);border-radius:50%;background:var(--회색-4)}
.dw-s.on{color:var(--회색-9)}
.dw-s.on::before{background:var(--강조)}
.dw-b{display:flex;gap:var(--간격-붙임);margin-left:auto}
.dw .st-b{height:var(--크기-28);margin-left:0;font-size:var(--글자-12)}
.dw .st-b.go{border-color:var(--강조);color:var(--강조);font-weight:var(--굵기-600)}
`;
export function docState(host, o) {
  style(docStCss); const el = document.createElement("div"); el.className = "dw"; host.append(el);
  const draw = () => { const on = !!o.on(); el.innerHTML = '<span class="dw-s' + (on ? " on" : "") + '">' + (on ? "작성 완료" : "작성 중") + '</span><span class="dw-b">' + (on ? '<button type="button" class="st-b" data-dw="0" title="작성 중으로 돌림 — 이미 보낸 알림톡은 거둘 수 없습니다">임시저장으로 되돌리기</button>' : '<button type="button" class="st-b" data-dw="0" title="작성 중으로 둠">임시저장</button><button type="button" class="st-b go" data-dw="1" title="작성 완료로 바꿈">저장</button>') + "</span>"; };
  el.addEventListener("mousedown", (e) => { if (e.target.closest("[data-dw]")) e.preventDefault(); });   /* 누르는 사이 글에서 커서가 빠지면 글이 먼저 저장되어 줄이 다시 그려지고 누름이 사라짐 — 커서를 두고 한 번에 */
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-dw]"); if (!b) return; e.stopPropagation(); o.flush(); const to = b.dataset.dw === "1"; if (to !== !!o.on()) o.set(to); draw(); });
  draw(); return { el, draw, destroy() { el.remove(); } };
}
/* 작성 상태가 없는 본문을 줄마다 이어 적을 때 — 「저장하고 다음」 하나(Ctrl+Enter 와 같음) */
export function docNext(host, go) {
  style(docStCss); const el = document.createElement("div"); el.className = "dw"; el.innerHTML = '<span class="dw-b"><button type="button" class="st-b go" data-dw="next">저장하고 다음</button></span>'; host.append(el);
  el.addEventListener("mousedown", (e) => e.preventDefault()); el.addEventListener("click", (e) => { e.stopPropagation(); if (e.target.closest("[data-dw]")) go(); });
  return { el, draw() {}, destroy() { el.remove(); } };
}
export function docInput(host, o, cb) {
  style(docInCss); const el = document.createElement("hada-doc"), md = () => toMd(el.value).replace(/\s+$/, ""), mine = () => document.activeElement === el; let was = String(o.v == null ? "" : o.v), dead = false;
  el.setAttribute("bare", ""); el.setAttribute("grip", "") /* 블록 앞 :: 손잡이 — 잡고 옮김(대표 261228 "노션처럼") */; el.setAttribute("placeholder", o.ph && o.ph !== "비어 있음" ? o.ph : "내용을 입력하세요 · / 로 블록 선택"); if (o.label) el.setAttribute("aria-label", o.label); if (o.ro) el.setAttribute("readonly", ""); host.append(el); el.value = fromMd(was);
  let base = md(); const save = () => { const v = md(); if (v === base) return; base = was = v; cb({ t: "save", v }); };   /* base = 읽은 글을 편집기가 다시 적은 꼴 — 손대지 않았으면 저장하지 않음 */
  el.addEventListener("doc-change", save); el.addEventListener("focusout", () => el.flush()); el.addEventListener("doc-submit", () => { save(); cb({ t: "enter" }); });
  el.addEventListener("keydown", (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation(); });   /* 글을 쓰는 키(Enter · 화살표 …)는 여기서만 */
  el.focus = () => { if (!mine()) el.focusEnd(); };
  return { el, value: () => { el.flush(); return was; }, now: () => md(), view: () => ({ mode: mine() ? "edit" : "", clearOn: false }), destroy() { if (!dead) { el.flush(); dead = true; el.remove(); } },
    send(ev) { if (ev.type === "set") { const v = String(ev.v == null ? "" : ev.v); if (v === was || mine()) return; was = v; el.value = fromMd(v); base = md(); } else if (["open", "press", "focus"].includes(ev.type) && !o.ro) el.focus(); } };
}
