// 정보 줄의 읽기 모드 · 편집 모드 — 보조창과 개별 페이지의 정보 줄은 읽기 모드로 열리고, 「편집」을 눌러야 칸이 열린다(대표 261226).
//   infoModes(box, o) → infoRows 와 같은 것 { mark, cur, refresh, peers, editing, destroy }. o = infoRows 의 o + always(늘 편집 — 막 추가한 줄)
//   읽기 모드: 줄을 눌러도 입력이 열리지 않고 「편집을 눌러 수정합니다」를 알림. 이어진 값은 누르면 그 자료로, 줄의 단추 · 딸린 목록의 추가(가운데 창)는 그대로.
//     바로 고치는 예외(quick): 체크 칸 · 상태 배지(점이 있는 선택) · 긴 글(메모 · 한마디 · 기록) — 누르면 바로 열리고 바로 저장.
//   편집 모드: 고친 값은 모아 두었다가 「저장」에 한꺼번에 보냄 · 「취소」는 모두 버림. 저장하지 않고 닫으면 버리고 알림. 단, 표에 모아 둘 수 있는 자리(o.hold() 가 참 — 보조창)는 버리지 않고 표의 모아 둔 값으로 넘김: 다른 줄로 옮겨도 「저장」에 함께 감.
// 기준: 서버 저장소 docs/결정/화면/읽기-모드와-편집-모드.md
import { css, style } from "../core/dom.js?v=9ceedcc8";
import { askCss } from "../core/ask.js?v=9ceedcc8";
import { infoRows } from "./rows.js?v=9ceedcc8";
import { MODE } from "./mode.mjs?v=9ceedcc8";

export const modesCss = css`
.im{display:flex;flex-direction:column;min-height:100%}
.im-in{flex:1 0 auto}
`;
export const READ = "편집을 눌러 수정합니다";
/* 읽기 모드에서도 바로 고치는 줄 */
export const quick = (r) => r.input === "체크" || r.input === "긴글" || (Array.isArray(r.opts) && r.opts.some((x) => x && x.dot)) || r.dotted === true || r.now === true;

const HOLD = 500;   /* ms — 단추를 누른 것으로 볼 사이 */
export function infoModes(box, o) {
  if (o.always) return infoRows(box, o);
  style(askCss); style(modesCss);
  box.innerHTML = '<div class="im"><div class="im-in"></div></div>';   /* 단추(편집 · 취소 · 저장)는 화면 하단 바 한 곳(frame/bottombar.js) — 표와 같은 모드(info/mode.mjs) */
  const inn = box.firstChild.firstChild, draft = new Map();
  let on = MODE.on(), info = null, busy = false, dead = false;
  const same = (a, b) => String(a ?? "") === String(b ?? "");
  const paint = () => MODE.touch();   /* 바꾼 값 수가 달라짐 → 하단 바를 다시 */
  let left = null;   /* 하단 바 단추가 초점을 풀기 직전에 고른 줄 — 모드가 바뀌어 다시 그린 뒤에도 그 줄에 머물게(키로 이어서 고침) */
  let seen = null; const see = () => setTimeout(() => { if (!dead && info) seen = info.cur(); }, 0);   /* 초점을 잃는 순간에는 고름이 이미 풀려 있어, 그 앞에 고른 줄을 적어 둠 */
  ["focusin", "click", "keyup"].forEach((n) => inn.addEventListener(n, see, true));
  inn.addEventListener("focusout", () => { if (seen != null) left = { k: seen, t: performance.now() }; }, true);
  function build(turn) {
    const held = turn && left && performance.now() - left.t < HOLD ? left.k : null, cur = info && info.cur() != null ? info.cur() : held, hot = !!turn && inn.contains(document.activeElement); if (info) info.destroy();
    const groups = on ? o.groups : o.groups.map((g) => Object.assign({}, g, { rows: g.rows.map((r) => (r.ro || quick(r) ? (r.via || r.tab ? Object.assign({}, r, { via: null, tab: null }) /* 고치러 가는 길은 편집 모드에서만 */ : r) : Object.assign({}, r, { ro: READ, hush: true /* 눌러도 까닭 글을 내지 않음(대표 261227 "이런 메세지는 아예 안나와도") */, edit: null }))) }));
    info = infoRows(inn, Object.assign({}, o, { groups, sub: on || !o.sub ? o.sub : (el, D, first) => o.sub(el, D.draw ? D /* 칸 격자(진도 칸 · 루틴 체크) = 체크 칸이라 읽기 모드에서도 바로(예외 목록) */ : Object.assign({}, D, { lock: true }), first) /* 읽기 모드 = 정보에 딸린 목록(보호자 · 형제 …)은 보기만 — 추가 · 고치기 · 삭제는 편집 모드에서(대표 261227) */, value: (k) => (draft.has(k) ? draft.get(k) : o.value(k)),
      save: (k, v) => { if (!on) return o.save(k, v); if (same(v, o.value(k))) draft.delete(k); else draft.set(k, v); paint(); } }));
    if (cur != null) info.mark(cur); paint();
    if (cur != null && (hot || cur === held)) { const el = inn.querySelector(".if-r.on input,.if-r.on [tabindex]"); if (el) el.focus({ preventScroll: true }); }
  }
  const out = MODE.join({ count: () => draft.size, save: () => keep(), drop: () => { draft.clear(); } }), unwatch = MODE.watch(() => { if (!dead && MODE.on() !== on) { on = MODE.on(); if (!on) draft.clear(); build(true); } });
  async function keep() {
    if (busy || !draft.size) return; busy = true;
    if (o.saveAll) await Promise.resolve(o.saveAll(new Map(draft))).catch(() => {});   /* 여러 값을 한 번에 보내는 자리(직책의 권한) */
    else for (const [k, v] of [...draft]) { await Promise.resolve(o.save(k, v)).catch(() => {}); if (dead) return; }
    draft.clear(); busy = false;
  }
  build();
  return {
    mark: (key) => info.mark(key), cur: () => info.cur(), refresh: () => info.refresh(), peers: () => info.peers(),
    editing: () => (on && draft.size > 0) || info.editing(),
    destroy() {
      const left = on ? [...draft] : [], keepIt = !!(left.length && o.hold && o.hold()); dead = true; out(); unwatch(); info.destroy(); box.innerHTML = "";
      if (keepIt) left.forEach(([k, v]) => o.save(k, v)); else if (left.length && o.notice) o.notice("저장하지 않은 값 " + left.length + "개를 버렸습니다");
    },
  };
}
