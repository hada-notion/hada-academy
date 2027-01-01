// 현황 카드 안의 보기 — 다른 메뉴의 줄을 목록 · 카드 · 갤러리 · 피드 · 표 · 월간 · 주간으로 읽기만 하는 그림. 그림은 메뉴의 보기와 같은 부품(board · table · cal-part)이고, 여기는 그 메뉴의 명세(menus/server-list.js)를 부품의 이음새로 옮기는 일만 한다.
//   cardBoard(놓을 자리, 보기 이름, o) → { redraw(), destroy() } · o = { L 그 메뉴의 명세, cols 읽은 열, rows 보일 줄, day() 보는 날, title 첫 글로 쓸 열, show 같이 보일 열, wide 칸 수, look 캘린더의 자리(그 메뉴의 것 대신), open(줄) 그 줄을 엶 }
//   person(명세, 줄, 첫 글 열) → 사람 이름(얼굴을 그릴 줄)이면 그 이름, 아니면 "" — 갤러리 · 피드에서만 씀. 목록 · 카드에는 얼굴도 아이콘도 없음(대표 261231)
// 규칙: 서버 저장소 docs/결정/화면/현황-카드-보기.md
import { board } from "../board/draw.js?v=eb02f395";
import { calPart } from "./cal-part.js?v=eb02f395";
import { cellAlign, cellHtml, cellWidth } from "./cell.js?v=eb02f395";
import { table } from "../table/draw.js?v=eb02f395";
import { inputOf } from "./inputs.js?v=eb02f395";
import { blockTone, pickCell } from "../inputs/pick-board/draw.js?v=eb02f395";
import { clock, minutes } from "../cal/logic.mjs?v=eb02f395";
import { dayOf, ymd } from "../core/span.mjs?v=eb02f395";
import { esc } from "../core/dom.js?v=eb02f395";
import { KINDS, canPlace, slotsOf } from "../board/logic.mjs?v=eb02f395";
import { arrange } from "../table/logic.mjs?v=eb02f395";
import { sortInfo } from "./col-rules.mjs?v=eb02f395";

const val = (x) => (typeof x === "function" ? x() : x), none = () => {}, FEW = [0, 3, 4, 5, 7];   /* 표 = 카드 폭(1 ~ 4칸)마다 보일 열 수 */
export const sayIn = (L, col, row) => { const say = inputOf(col).say; return say ? say(col, L.value(row, col.key)) : L.text(row, col.key); };   /* 표의 글과 같게(금액의 쉼표 · 원) */
const nameAt = (L, cols, row, key) => { const c = key && cols.find((x) => x.key === key); return (c && sayIn(L, c, row)) || L.rowTitle(row); };
export const person = (L, cols, row, key) => (L.people && L.people(key || "") ? nameAt(L, cols, row, key) : "");
export const stateHtml = (x) => (x ? pickCell({ opts: [{ v: x.t, t: x.t, c: x.c, dot: true }] }, x.t) : "");   /* 이름 옆 상태 배지 — 표의 상태 칸과 같은 점 + 글자 */
/* 카드가 정한 열(show)을 줄의 자리로: 상태 · 금액 · 날짜는 오른쪽, 나머지는 이름 아래 */
/* only = 사람이 「보이기 · 숨기기」에서 정한 것 — 정하지 않은 것을 저절로 더하지 않음 */
function seats(kind, cols, hint0, show, slim, only) { const hint = only ? Object.assign({}, hint0, { sub: [] }) : hint0, at = { state: only ? null : cols.find((c) => c.key === hint.state) };
  if (only && SEATS[kind]) return Object.fromEntries(KINDS[kind].slots.map((x) => [x.k, ""]).concat(SEATS[kind].map((k, i) => [k, show[i] || ""])));
  if (!show || !["목록", "카드"].includes(kind)) return null; const L = show.map((k) => cols.find((c) => c.key === k)).filter(Boolean), end = (c) => c.input === "상태" || c.input === "날짜" || ["숫자", "금액", "단위"].includes(c.kind) || (c.input === "고르기" && c.key === hint.state), back = L.filter(end).slice(0, 2), info = L.filter((c) => !back.includes(c)), sub = (hint.sub || []).filter((k) => cols.some((c) => c.key === k) && !show.includes(k)), i = info.map((c) => c.key).concat(info.length ? [] : sub);
  const last = back.find((c) => c.key !== hint.state) || back[0], first = back.find((c) => c !== last); if (last && back.length < 2 && at.state && last !== at.state) return { i1: i[0] || "", i2: i[1] || "", i3: i[2] || "", b1: last.key, b2: at.state.key }; const st = back.find((c) => c.key === hint.state); if (slim && st) { const o = back.filter((c) => c !== st).map((c) => c.key), n = info.length ? i.concat(o) : o.concat(i); return { i1: n[0] || "", i2: n[1] || "", i3: "", b1: st.key, b2: "" }; }   /* 좁은 카드(한 칸)는 오른쪽에 상태 하나만, 날짜 · 금액은 이름 아래 */ return { i1: i[0] || "", i2: i[1] || "", i3: i[2] || "", b1: last ? last.key : "", b2: first ? first.key : "" };
}
/* 보이기 · 숨기기: 이 카드에 지금 보이는 열(shownIn) · 더 보일 수 있는 열(showable) · 한 카드에 들어가는 수(roomFor) */
const SEATS = { "갤러리": ["bt", "p1", "p2", "p3"], "피드": ["x1", "x2"] };
const leadOf = (cols, title) => title || (cols.find((c) => c.lead === true) || cols[0]).key, fewOf = (cols, pick) => pick.concat(cols.filter((c) => !pick.includes(c) && !c.hidden && !c.sub && !c.act && !["사진", "파일", "긴글", "체크"].includes(c.input)));
export const showable = (cols, title) => cols.filter((c) => c.key !== leadOf(cols, title) && !c.hidden && !c.act && !c.extra && canPlace(c));
export const roomFor = (kind, wide) => (kind === "표" ? (FEW[wide] || FEW[2]) - 1 : SEATS[kind] ? SEATS[kind].length : 5);
export function shownIn(L, kind, cols, { title, show, wide }) {
  const can = showable(cols, title).map((c) => c.key); if (show) return show.filter((k) => can.includes(k)); const own = kind === "표" ? fewOf(cols, cols.filter((c) => c.key === leadOf(cols, title))).slice(1, FEW[wide] || FEW[2]).map((c) => c.key) : Object.values(slotsOf(kind, cols, L.hint || {}));
  return [...new Set(own)].filter((k) => can.includes(k));
}
/* group = { by 묶을 열, rank 묶음 순서 } */
export function cardBoard(el, kind, o) {
  const g = o.group && o.cols.find((c) => c.key === o.group.by); if (!g || !(kind === "표" || (KINDS[kind] || {}).group)) return boardIn(el, kind, o);
  const R = arrange(o.rows, { sort: [], group: [g.key], rank: o.group.rank === "asc" ? "" : o.group.rank || "", cols: { [g.key]: sortInfo(g) }, text: (row, k) => { const v = o.L.value(row, k); return v == null ? "" : Array.isArray(v) ? v.join(", ") : String(v); } }), B = boardIn(el, kind, Object.assign({}, o, { rows: R.rows, by: g.key })), slots = B.state().slots;
  B.send({ type: "viewLoad", value: Object.assign({ group: [g.key] }, slots ? { slots } : {}) }); B.send({ type: "rowsChanged", rows: R.rows, heads: R.heads, dim: new Set() }); return B;
}
function boardIn(el, kind, { L, cols, rows, day, title, show, wide, open, look, only, by, days }) {
  const hint = Object.assign({}, L.hint, look && { cal: Object.assign({}, (L.hint || {}).cal, look) }), at = (k) => cols.concat(L.lent || []).find((c) => c.key === k), text = (row, k) => (at(k) ? String(L.text(row, k) || "") : ""), noun = L.noun, unit = L.unit || "건", lead = (cols.find((c) => c.lead === true) || cols[0]).key;
  const say = (row, k) => { const c = at(k) || (L.loose || []).find((x) => x.key === k); return c ? sayIn(L, c, row) : ""; }, links = () => [] /* 카드의 줄은 어디를 눌러도 그 줄 — 이어진 이름을 따로 누르지 않음 */, onSel = (s) => { if (s && s.row) open(s.row); };
  const html = (row, k) => { const c = at(k); if (!c) return ""; const own = L.draw ? L.draw(row, k) : null; return own != null ? own : cellHtml(c, L.value(row, k), { text: L.text(row, k), icon: c.lead === true ? L.rowIcon(row) : null, links: 0 }); };
  const plain = cols.map((c) => Object.assign({}, c, { lead: c.lead === true, group: c.key === by, filter: "", ro: true }));
  if (kind === "표") { const pick = [title || lead].concat(show || []).map(at).filter(Boolean), few = pick.concat(show ? [] /* 카드가 정한 열이면 그것만 */ : cols.filter((c) => !pick.includes(c) && !c.hidden && !c.sub && !c.act && !["사진", "파일", "긴글", "체크"].includes(c.input))).slice(0, FEW[wide] || FEW[2]).map((c) => c.key); if (by && !few.includes(by)) few.splice(1, 0, by);
    const W = few.map((k) => plain.find((c) => c.key === k)).map((c) => cellWidth(Object.assign(c, { align: cellAlign(c), slim: true /* 글 폭만큼만 — 빈 열이 자리를 차지해 금액 · 날짜가 잘리지 않게 */, hidden: false }), rows.map((row) => String(html(row, c.key) || L.text(row, c.key) || "").replace(/<[^>]*>/g, "") /* 보이는 글 그대로 잼(1,200,000원) */))), all = W.reduce((a, c) => a + c.w, 0), room = el.clientWidth, over = all - room;
    if (room) { if (over > 0) W[0].w = Math.max(Math.floor(room / W.length), W[0].w - over); /* 모자라면 이름 열부터 줄임 — 날짜 · 금액은 잘리지 않게 */ const k = room / W.reduce((a, c) => a + c.w, 0); W.forEach((c) => { c.w = Math.floor(c.w * k); c.minW = Math.min(c.minW || 0, c.w); }); }   /* 열을 카드 폭에 꼭 맞춤 — 카드 안에는 옆 스크롤도 없음 */
    return table(el, { rows, cols: W, text: L.text, html, none: () => "", hold: () => "", open: none, fx: none, onSel }); }
  if (kind === "월간" || kind === "주간") {
    const H = hint.cal || {}, hue = [H.fill, hint.kind, hint.state].map(at).find((c) => c && val(c.opts)), ink = (row) => (!hue ? "" : L.paint ? L.paint(row, hue.key) : ((val(hue.opts) || []).find((x) => x.v === L.value(row, hue.key)) || {}).c) || "기본";
    const event = (row, S, w) => { const one = (from) => { const to = dayOf(text(row, H.to)), s = minutes(text(row, H.s)) ?? minutes(text(row, H.date)), e = minutes(text(row, H.e)); return { id: row, from, to: to > from ? to : from, s, e, title: text(row, H.title) || H.none || L.rowTitle(row) || noun, more: text(row, H.more), pri: 0, off: !!hint.off && L.value(row, hint.off) === true, tone: blockTone(ink(row)), ...(L.about && L.about(row)) }; }; if (L.daysOn) return L.daysOn(row, w).map(one); const from = dayOf(text(row, H.date)); return from ? one(from) : null; };
    const P = calPart(el, { rows, cols: plain, noun, kind, lead, free: L.free, day: L.free ? () => ymd(new Date()) : day, start: day(), event, value: (row, k) => String(say(row, k) || ""), week: () => null, fx: none, onSel, pick: open, busy: () => false, now: none }); if (days) P.send({ type: "slots", value: { [kind === "주간" ? "wd" : "md"]: days } }); return P;
  }
  const cs = plain.concat(L.loose || [], L.lent || []), who = (row) => person(L, cols, row, title);
  const B = board(el, { kind, rows, cols: cs, noun, unit, hint, tight: true, title: (row) => nameAt(L, cols, row, title), titleNote: title ? null : L.titleNote, badge: !at(hint.state) && L.tag && L.rowState ? (row) => stateHtml(L.rowState(row)) : null, icon: (row) => { const n = who(row); return n ? { face: n } : L.rowIcon(row); }, note: () => "", off: (row) => !!hint.off && L.value(row, hint.off) === true, cover: (row) => (L.cover ? L.cover(row) : ""),
    say, value: L.value, editing: () => false, can: () => false, html: (row, k) => html(row, k) ?? esc(L.text(row, k)), opts: (k) => val((at(k) || {}).opts) || [], links, go: none, acts: () => [], none: () => "", add: false, open: none, set: none, talk: null, notice: none, fixable: () => false, stack: true, fix: null, write: null, fx: none, onSel });
  const own = only && SEATS[kind] ? Object.assign(seats(kind, cs, hint, show, false, true), rows.some((row) => L.cover && L.cover(row)) ? { size: "작게" } : { ratio: "가로" }) : kind === "갤러리" ? (rows.some((row) => L.cover && L.cover(row)) ? { size: "작게" } : { ratio: "가로" }) /* 카드 높이에 표지와 이름이 다 들어가게 */ : ["목록", "카드"].includes(kind) ? Object.assign({}, seats(kind, cs, hint, show, wide === 1, only), { fr: "" }) /* 현황의 목록 · 카드는 아이콘 없이 이름부터(대표 261231 "카드랑 목록 둘다 아이콘 빼자") */ : null; if (own) B.send({ type: "slots", value: kind === "갤러리" || kind === "피드" ? own : slotsOf(kind, cs, hint, own) }); return B;
}
