// 현황 카드가 읽을 기간과 만들어 쓰는 열 — 계산만(그리기는 view/cards.js · card-view.js).
//   nowSpan(기간 이름, 오늘) → { from, to } 또는 null: "오늘" · "이번 주" · "두 주"(이번 주와 다음 주) — 보는 달과 상관없이 늘 진짜 오늘 기준
//   needOf(카드, { term 보는 달 { from, to }, year, today }) → 그 카드가 읽을 기간 · union(기간들) → 모두를 담는 기간 · loose(카드) → 보는 달로 거르지 않는 카드인가
//   dueText(날짜, 오늘) → { t: "12일 지남" | "오늘까지" | "3일 남음", c 색 } · order(값 읽기, [열, 차례, 뺄 열]) → 견주는 함수(빈 값은 늘 맨 뒤)
//   lend(명세, { 열: { value, text } }) → 그 열만 더 가진 같은 명세(원래 것은 그대로) · factList(줄들, 열들, 낱말) → 창구가 준 줄 목록을 표가 읽는 명세로
// 약속 원본: 서버 저장소 docs/기준/화면/명세-약속표.md 5장 · docs/결정/화면/현황-메뉴-구성.md
import { esc } from "../core/dom.js?v=a097f5f6";
import { dayOf, span, step } from "../core/span.mjs?v=a097f5f6";
export const TODAY = "오늘", THIS = "이번 주", TWO = "두 주", AHEAD = 14;   /* AHEAD = 다음 상담 시각을 찾을 날 수 */
export const nowSpan = (term, today) => (term === TODAY ? { from: today, to: today } : term === THIS ? pick(span("week", today)) : term === TWO ? { from: span("week", today).from, to: span("week", step("week", today, 1)).to } : null);
const pick = (r) => ({ from: r.from, to: r.to }), conds = (w) => (!w ? [] : Array.isArray(w) ? w.flatMap(conds) : [w].concat((w.and || []).flatMap(conds)));
const ahead = (c) => Math.max(0, ...conds(c.when).map((x) => x.soon || 0), c.note && c.note.next ? AHEAD : 0);
export const union = (L) => L.reduce((a, r) => (!a ? pick(r) : { from: r.from < a.from ? r.from : a.from, to: r.to > a.to ? r.to : a.to }), null);
export const loose = (c) => !!nowSpan(c.term, "2026-01-01") || conds(c.when).some((x) => x.soon != null || x.days != null || x.older != null);
export function needOf(c, { term, year, today }, now = term.from) {
  const own = nowSpan(c.term, today), far = ahead(c), L = [own || (c.term === "올해" ? year : loose(c) ? { from: today, to: today } : term)];
  if (far) L.push({ from: today, to: step("day", today, far) }); if (c.t === "월간") L.push(span("week", term.from), span("week", term.to)); if (c.t === "주간" && !own) L.push(span("week", now)); return union(L);
}
export function dueText(day, today) {
  const d = dayOf(day); if (!d) return null; const n = Math.round((Date.parse(d) - Date.parse(today)) / 864e5); return n < 0 ? { t: -n + "일 지남", c: "빨강" } : n ? { t: n + "일 남음", c: "회색" } : { t: "오늘까지", c: "주황" };
}
const num = (v) => (v == null || v === "" ? NaN : Number(String(v).replace(/,/g, "")));
export function order(value, [by, way, less] = []) {
  if (!by) return null; const at = (r) => (less ? num(value(r, by)) - num(value(r, less)) : value(r, by)), none = (v) => v == null || v === "" || (typeof v === "number" && isNaN(v)), d = way === "desc" ? -1 : 1;
  return (a, b) => { const x = at(a), y = at(b); return none(x) || none(y) ? none(x) - none(y) : (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "ko", { numeric: true })) * d; };
}
export const lend = (L, F, more) => Object.assign(Object.create(L), more, { value: (row, k) => (F[k] ? F[k].value(row) : L.value(row, k)), text: (row, k) => (F[k] ? String(F[k].value(row) ?? "") : L.text(row, k)) });
export function factList(rows, cols, { noun = "", unit = "" } = {}) {
  const M = new Map(rows.map((x) => ["srv:" + x.id, x])), lead = cols[0][0], value = (row, k) => { const v = (M.get(row) || {})[k]; return v == null ? "" : v; }, U = Object.fromEntries(cols.map(([k, , u]) => [k, u || ""])), say = (v) => (typeof v === "number" ? v.toLocaleString("ko-KR") : String(v));
  const say2 = (row, k) => { const v = value(row, k); return v === "" ? "" : say(v) + (typeof v === "number" ? U[k] : ""); };
  return { L: { noun, unit, hint: {}, loose: [], value, text: say2, draw: (row, k) => esc(say2(row, k)), rowTitle: (row) => String(value(row, lead)), rowIcon: () => null }, rows: [...M.keys()], cols: cols.map(([key, label]) => ({ key, label, input: "글", kind: rows.some((x) => typeof x[key] === "number") ? "숫자" : "글", lead: key === lead, ro: true })) };
}
