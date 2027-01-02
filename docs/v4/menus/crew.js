// 추가 창에서 주인 줄에 든 여럿에게 한 번에 적기 — 메뉴 구성의 add.crew. 어느 메뉴인지 모른다(고를 보기 · 주인 열 · 이미 적은 것을 셀 보기가 모두 구성에 있음).
//   crewOf(C 구성, { id 주인 줄(수업), day 그 줄의 날짜, read(보기, 기간, 더 보낼 것) → Promise({ ok, rows }) }) → Promise(null 못 읽음 | { fields 추가 창에 끼울 칸, after 그 칸을 끼울 자리(이 칸 뒤), out 선택에서 뺄 것, rows(적은 값) → 적을 줄 id들, items(적은 값) → 저장할 값들 })
//     o.me = 한 사람 줄(출석)에서 열었을 때 그 줄 — 주인 줄(수업)은 C.at 열에서 읽음. 창은 같고 처음 골라진 사람만 다름
//     C = { name 고르는 칸의 이름, ask 묶을지 묻는 체크의 이름, at 한 사람 줄에서 주인 줄을 읽을 열, unit, view 고를 보기, face 표지를 가져올 보기, day 날짜 열, label 보일 열, of 주인 열(이 값이 주인 줄인 것만), to 저장할 때 그 줄을 적을 칸, where 조건,
//           own { field 추가 칸, view 그 칸이 고르는 보기, same 열, mine [열], where } = 그 칸을 골랐으면 같은 것을 가진 줄만 · 저장할 때 저마다 제 것으로 · 고르는 것은 주인 줄에 든 사람들의 것만(같은 것은 하나), done { view, by 줄 열, id 열 } = 이미 적은 것은 뺌, last { view, days, who 사람 열, same 열, day 날짜 열, show [열] } = 그 사람이 지난번에 적은 것을 이름 옆에(같은 것을 골랐으면 그것만 — 대표 261226 "이전에 어디까지 했는지"),
//           parts { name, view, of 열(고른 것과 같은 것), ord 차례 열, label 보일 열, to 적을 칸 } = 고른 것에 딸린 줄(교재의 단원)을 골라 그 이름을 to 칸에 — to 칸을 직접 적었으면 그대로 }
//   학생을 먼저 고르지 않는다 — 교재를 고르면 그 교재를 쓰는 학생이 모두 골라져 나오고 뺄 학생만 뺀다(mates.js와 같은 규칙 · 출발점만 주인 줄)
// 정한 것: 서버 저장소 docs/결정/화면/수업에서-학습기록-적기.md
import { condOf } from "../core/cond.mjs?v=9ceedcc8";
import { dayOf, step } from "../core/span.mjs?v=9ceedcc8";
import { cellText, idsOf } from "../server/rows.mjs?v=9ceedcc8";

const at = (x, k) => cellText(x.cells[k]), CREW = "crew", PARTS = "parts", TOGETHER = "together", on = (x) => x === true || x === "true";
export async function crewOf(C, o) {
  const span = { from: o.day, to: o.day }, O = C.own, R = await Promise.all([o.read(C.view, null, { eq: { [C.of]: o.id }, plans: true }) /* 저장 전 수업의 학생도 — 주인 줄로 걸러 읽음 */, o.read(C.done.view, span), o.read(O.view)]), Z = C.last, past = !Z ? [] : await o.read(Z.view, { from: step("day", o.day, -Z.days), to: step("day", o.day, -1) }).then((r) => (r.ok ? r.rows : [])); if (R.some((r) => !r.ok)) return null;
  const [all, done, owns] = R.map((r) => r.rows), fits = condOf(C.where), okOwn = condOf(O.where), used = new Set(done.map((x) => at(x, C.done.by) + " " + at(x, C.done.id)));
  const near = all.filter((x) => at(x, C.of) === o.id && fits((k) => at(x, k))).sort((a, b) => at(a, C.label).localeCompare(at(b, C.label), "ko"));
  const mineOf = (x) => { const col = O.mine.find((k) => at(x, k)); return col ? owns.filter((q) => at(q, col) === at(x, col) && okOwn((k) => at(q, k))) : []; };
  /* 고른 것과 같은 것(교재) 가운데 그 학생의 것 */
  const ownOf = (x, pick) => { const p = owns.find((q) => q.row === pick); return p && mineOf(x).find((q) => at(q, O.same) === at(p, O.same)); };
  const list = (pick, free) => (!pick ? near : near.filter((x) => { const q = ownOf(x, pick); return q && (free || !used.has(x.row + " " + q.row)); })), freeOf = (get) => !!(o.free && o.free(get));   /* free = 이미 적은 것을 따지지 않음(다른 구분) */
  /* 고를 것 = 주인 줄에 든 사람들의 것, 같은 것은 하나만 */
  const seen = new Set(), keep = new Set(near.flatMap(mineOf).filter((q) => !seen.has(at(q, O.same)) && seen.add(at(q, O.same))).map((q) => q.row));
  /* 지난 기록: 그 사람의 가장 가까운 앞 기록 한 줄(고른 것이 있으면 같은 것만) → "최근 학습 12/23, 12~15쪽"(대표 261229) */
  const md = (x) => { const d = dayOf(at(x, Z.day)).split("-"); return Number(d[1]) + "/" + Number(d[2]); }, newest = (L) => L.reduce((a, b) => (!a || dayOf(at(b, Z.day)) > dayOf(at(a, Z.day)) ? b : a), null);
  const tail = (row, get) => { const x = Z && near.find((q) => q.row === row), p = owns.find((q) => q.row === get(O.field)); if (!x) return "";
    const r = newest(past.filter((q) => at(q, Z.who) === at(x, Z.who) && (!p || at(q, Z.same) === at(p, O.same)))), t = r && Z.show.map((k) => at(r, k)).filter(Boolean).join(" "); return r ? "최근 학습 " + md(r) + (t ? ", " + t : "") : ""; };
  const rows = (v) => idsOf(String(v[CREW] || ""));
  /* 고른 것에 딸린 줄(단원): 주인 줄 사람들의 것에 딸린 것만 읽음 · 차례대로 · 처음엔 아무것도 안 골라 둠 */
  const T = C.parts, sames = [...seen], U = !T || !sames.length ? [] : await o.read(T.view, null, { eq: { [T.of]: sames } }).then((r) => (r.ok ? r.rows : [])), id = (x) => String(x.row).replace(/^srv:/, "");
  const units = (pick) => { const p = owns.find((q) => q.row === pick); return p ? U.filter((u) => at(u, T.of) === at(p, O.same)).sort((a, b) => at(a, T.ord) - at(b, T.ord)) : []; };
  const partField = T ? [{ key: PARTS, name: T.name, input: "고르기", pick: T.view, label: T.label, many: true, loose: true, fixed: true, when: { and: [{ col: O.field, has: true }] }, rows: (get) => units(get(O.field)) }] : [];
  return {
    /* 묶어서 적기(대표 261229 "수업에서든 출결에서든 동일한 구조"): 켜면 고른 사람 모두를 한 기록으로 · 끄면 사람마다 따로. 주인 줄에서 열면 켜져 있고 모두 체크, 한 사람 줄(o.me)에서 열면 꺼져 있고 그 사람 하나만 적음 — 켜면 사람 목록이 나오고 그 사람만 체크돼 있음. 두 칸은 추가 창 맨 아래(last) */
    fields: partField,
    last: [{ key: TOGETHER, name: C.ask || "묶어서 적기", input: "체크", ...(o.me ? {} : { start: { is: true } }) }, { key: CREW, when: (get) => on(get(TOGETHER)) /* 사람 목록은 묶어서 적을 때만 */, name: C.name, input: "고르기", pick: C.view, face: C.face, label: C.label, many: true, need: true, check: true, unit: C.unit, tail: Z ? tail : null, group: C.group ? (row) => { const x = near.find((q) => q.row === row), n = x ? at(x, C.group) : ""; return n ? { g: n, head: { v: n, t: n } } : {}; } : null /* 목록 위에 묶음 머리(클래스 이름 · 고른 수/모두) */, rows: (get) => list(get(O.field), freeOf(get)), first: o.me ? (L) => L.filter((x) => x.row === o.me).map((x) => x.row).join(", ") : null /* 한 사람 줄에서 열면 그 사람만 체크(목록은 모두 — 대표 261229 "입구에 따라 체크만 다르게") */, none: (get) => { const p = get(O.field); return !p ? "" : near.some((x) => ownOf(x, p)) ? "이 수업의 " + C.name + "은 모두 이미 적었습니다 — 아래 목록의 그 줄에서 수정합니다" : "선택한 것을 쓰는 " + C.name + "이 없습니다"; } }], after: O.field, under: T ? T.to : null /* 딸린 줄(단원)을 고르는 칸은 그 값이 적히는 칸(범위) 아래에 — 대표 261229 "범위 → 단원" */, out: owns.filter((q) => !keep.has(q.row)).map((q) => q.row),
    rows: (v) => (on(v[TOGETHER]) ? rows(v) : o.me ? [o.me] : list(v[O.field], freeOf((k) => v[k])).map((x) => x.row)),   /* 묶지 않으면: 한 사람 줄에서 열었으면 그 사람 하나 · 주인 줄에서 열었으면 모두에게 저마다 따로 */
    all: (v) => { const L = list(v[O.field], freeOf((k) => v[k])); return L.length > 0 && (on(v[TOGETHER]) ? rows(v) : o.me ? [o.me] : L).length >= L.length; },   /* 고를 수 있는 사람을 모두 골랐나 */
    apart: (v) => !on(v[TOGETHER]) && rows(v).length > 1,   /* 따로 = 사람마다 한 건씩 저장(서버는 한 번에 온 같은 기록만 한 묶음으로 묶음) */
    /* 적은 값에서 창의 칸(사람 · 단원 · 묶기)을 덜고 단원 이름을 to 칸에 · flat = 거기에 고른 것의 같은 것(교재 id · 이름)을 "~own" · "~ownName" 으로 — 다른 구분(과제 · 테스트)이 같은 칸을 제 칸으로 옮길 때 씀 */
    body(v) { const { [CREW]: a, [PARTS]: b, [TOGETHER]: c, ...body } = v; if (T && b && !body[T.to]) { const L = idsOf(String(b)).map((k) => U.find((u) => id(u) === k.replace(/^srv:/, ""))).filter(Boolean).map((u) => at(u, T.label)).filter(Boolean); if (L.length) body[T.to] = L.join(", "); } return body; },
    flat(v) { const body = this.body(v), p = owns.find((q) => q.row === body[O.field]); return Object.assign(body, p ? { "~own": at(p, O.same), "~ownName": O.name ? at(p, O.name) : "" } : {}); },
    items(v) { const body = this.body(v); return this.rows(v).map((id) => Object.assign({ [C.to]: id }, body, body[O.field] ? { [O.field]: ownOf(near.find((x) => x.row === id), body[O.field]).row } : {})); },
  };
}
