// @ 목록 — 채팅 입력 칸에서 @ 를 누르면 Claude · 직원 · 페이지를 골라 넣는다(대표 261230 "@를 활용한 페이지 멘션, 직원 멘션 · @클로드").
//   atPop(입력 칸, { ask(글) → Promise<[{ kind, rows [{ t, s, to }] }]>(전체 검색과 같은 결과), url(to) → 주소 }) → { out(글) → { body 저장할 글, mentions [직원 id], claude 불렀나 }, load(저장된 글) → 입력 칸에 보일 글, clear(), open() 열려 있나 }
//   고른 것은 입력 칸에 「@이름 」으로 들어가고, 보낼 때: 직원 = mentions 로 + 글 안에 @[이름](@) · 페이지 = 글 안의 누르는 링크 @[제목](주소) 로 · Claude = 글에 @클로드 가 있으면 부름
//   rich(글) → 댓글에 보일 글(링크는 단추 data-tk="go" data-u) · plain(글) → 목록의 한 줄(링크 꼴을 벗김) · CALL = Claude 를 부르는 말
//   키: ↑ ↓ 고르기 · Enter · Tab 넣기 · Esc 닫기(목록이 열려 있을 때만 — 닫혀 있으면 Enter 는 보내기)
import { css, esc, style } from "../core/dom.js?v=290d48e4";
import { icon } from "../icons/icon.js?v=290d48e4";
import { filePlain } from "./files.js?v=290d48e4";
export const CALL = "@클로드";
const LINK = /@\[([^\]\n]{1,80})\]\((#[^)\s]{1,400}|@)\)/g, MAX = 8, WORD = /(^|\s)@([^\s@]{0,20})$/;
export const plain = (s) => filePlain(String(s == null ? "" : s).replace(LINK, "@$1"));
export const rich = (s) => { let out = "", at = 0; const T = String(s == null ? "" : s); T.replace(LINK, (all, t, u, i) => { out += esc(T.slice(at, i)) + (u === "@" ? '<b class="tk-mn">@' + esc(t) + "</b>" : '<button type="button" class="tk-at" data-tk="go" data-u="' + esc(u) + '">@' + esc(t) + "</button>"); at = i + all.length; return all; }); return (out + esc(T.slice(at))).split(CALL).join('<b class="tk-ai">' + CALL + "</b>"); };
const atCss = css`
.tk-in{position:relative}
.tk-ap2{position:absolute;left:0;right:0;bottom:calc(100% + var(--간격-붙임));z-index:var(--층-고정);max-height:var(--크기-280);overflow:auto;padding:var(--간격-붙임);border-radius:var(--모서리-4);background:var(--회색-1);box-shadow:var(--그림자-팝오버)}
.tk-ap2>small{display:block;padding:var(--간격-붙임) var(--간격-기본);font-size:var(--글자-12);color:var(--회색-6)}
.tk .tk-ar{width:100%;display:flex;align-items:center;gap:var(--간격-기본);height:var(--크기-32);padding:0 var(--간격-기본);border-radius:var(--모서리-4);font-size:var(--글자-13);color:var(--회색-9);text-align:left}
.tk .tk-ar.on,.tk .tk-ar:hover{background:var(--회색-2)}
.tk-ar>span{flex:1;min-width:0;overflow:hidden;white-space:nowrap}
.tk-ar>small{flex:none;color:var(--회색-6)}
.tk-ar>svg{flex:none;color:var(--회색-6)}
.tk-ar.ai>svg,.tk .tk-t .tk-ai{color:var(--주황-7)}
/* 멘션 = 파랑(직원 · 페이지) · 클로드만 주황(대표 261230) */
.tk .tk-t .tk-mn{font-weight:var(--굵기-500);color:var(--강조)}
.tk .tk-at{display:inline;padding:0;font:inherit;color:var(--강조);text-decoration:underline;cursor:pointer}
`;
export function atPop(inp, o) {
  style(atCss); const staff = new Map(), pages = new Map(); let pop = null, items = [], on = 0, seq = 0, q = null;
  const shut = () => { if (pop) pop.remove(); pop = null; items = []; q = null; };
  const draw = (wait) => { if (!pop) { pop = document.createElement("div"); pop.className = "tk-ap2"; pop.setAttribute("role", "listbox"); pop.setAttribute("aria-label", "@ 넣을 것 고르기"); inp.parentNode.appendChild(pop); pop.addEventListener("mousedown", (e) => { e.preventDefault(); const b = e.target.closest("[data-n]"); if (b) pick(+b.dataset.n); }); }
    pop.innerHTML = items.map((x, n) => '<button type="button" class="tk-ar' + (x.kind === "claude" ? " ai" : "") + (n === on ? " on" : "") + '" role="option" aria-selected="' + (n === on) + '" data-n="' + n + '">' + icon(x.kind === "claude" ? "spark" : x.kind === "staff" ? "user" : "doc", 16) + "<span>" + esc(x.t) + "</span>" + (x.s ? "<small>" + esc(x.s) + "</small>" : "") + "</button>").join("") + (wait ? "<small>찾는 중…</small>" : !q ? "<small>이름을 적으면 직원 · 페이지를 찾습니다</small>" : items.length ? "" : "<small>찾은 것이 없습니다</small>"); };
  const word = () => { const m = WORD.exec(inp.value.slice(0, inp.selectionStart)); return m ? m[2] : null; };
  const me = (w) => (!w || "클로드".startsWith(w) || "claude".startsWith(w.toLowerCase()) ? [{ kind: "claude", t: "클로드", s: "자료를 읽어 답합니다" }] : []);
  async function look() {
    const w = word(); if (w == null) return shut(); if (w === q) return; q = w; on = 0; items = me(w); const n = ++seq; draw(!!w); if (!w) return;
    const G = await Promise.resolve(o.ask(w)).catch(() => []); if (n !== seq || q !== w) return;
    const R = (G || []).flatMap((g) => g.rows.filter((x) => x.to && x.to.row).map((x) => ({ kind: g.kind === "staff" && x.to.table === "staff" ? "staff" : "page", t: x.t, s: g.kind === "staff" && x.to.table === "staff" ? "직원" : g.label || "", to: x.to })));
    items = me(w).concat(R.filter((x) => x.kind === "staff"), R.filter((x) => x.kind !== "staff")).slice(0, MAX); draw(false);
  }
  function pick(n) {
    const x = items[n]; if (!x) return; const at = inp.selectionStart, head = inp.value.slice(0, at).replace(/@[^\s@]{0,20}$/, ""), say = "@" + x.t + " ";
    if (x.kind === "staff") staff.set(x.t, x.to.id); else if (x.kind === "page") pages.set(x.t, o.url(x.to));
    inp.value = head + say + inp.value.slice(at); inp.selectionStart = inp.selectionEnd = (head + say).length; shut(); inp.dispatchEvent(new Event("input", { bubbles: true })); inp.focus();
  }
  inp.addEventListener("input", look); inp.addEventListener("click", look); inp.addEventListener("blur", () => setTimeout(shut, 150));
  inp.addEventListener("keydown", (e) => {
    if (!pop || e.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); if (items.length) { on = (on + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length; draw(false); } }
    else if ((e.key === "Enter" || e.key === "Tab") && items.length) { e.preventDefault(); e.stopPropagation(); pick(on); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); shut(); }
  });
  return {
    open: () => !!pop,
    out(v) { let body = v; [...pages].sort((a, b) => b[0].length - a[0].length).forEach(([t, u]) => { if (u) body = body.split("@" + t).join("@[" + t + "](" + u + ")"); });
      [...staff].sort((a, b) => b[0].length - a[0].length).forEach(([t]) => { body = body.split("@" + t).join("@[" + t + "](@)"); });
      return { body, mentions: [...staff].filter(([t]) => v.includes("@" + t)).map(([, id]) => id).filter(Boolean), claude: v.includes(CALL) }; },
    load(text) { return String(text || "").replace(LINK, (all, t, u) => { if (u === "@") { if (!staff.has(t)) staff.set(t, ""); } else pages.set(t, u); return "@" + t; }); },   /* 수정하려고 불러온 글: 링크 · 멘션 꼴을 @이름 으로 보이고, 보낼 때 다시 그 꼴로 */
    clear() { staff.clear(); pages.clear(); shut(); },
  };
}
