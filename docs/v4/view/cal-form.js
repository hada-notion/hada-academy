// 캘린더에서 일정 하나를 더하거나 고치는 작은 창 — 그 자료의 메뉴 구성(칸 · 저장 길)을 그대로 쓴다(창 = sub-win.js). 어느 메뉴인지 모른다.
//   addWin(home, from, { form 명세(server-list.js), day 처음 값 { 칸: 글 }, notice, done(새 줄 id, 함께 생긴 줄들), back() 알림의 되돌리기(없으면 여기서 휴지통으로), at0 더 채울 값, seat 달력에서 고른 빈 칸 { day, s, e }, who 주인 이름(위에 「대상」으로 보임), flat 창틀 없이 그 자리에, seatAt 날짜 · 시각을 적을 칸 { date, s, e }(없으면 달력 모양의 것), side 갈리는 목록에서 고른 쪽, over 닫힌 뒤 }) · editWin(home, from, { form, row 줄 열쇠, notice, done(), gone() 지운 뒤 }) → Promise(연 창 또는 null)
//   더하기 = 꼭 적는 칸을 모두 적고 [추가]를 눌러야 서버로 감(바깥을 눌러도 닫히지 않음) · 고치기 = 칸마다 바로 저장
import { clock } from "../cal/logic.mjs?v=b80e95f3";
import { condOf } from "../core/cond.mjs?v=b80e95f3";
import { ask } from "../core/ask.js?v=b80e95f3";
import { josa } from "../core/josa.mjs?v=b80e95f3";
import { allCols, newGroups, sideTabs } from "./side-tabs.mjs?v=b80e95f3";
import { subWin } from "./sub-win.js?v=b80e95f3";

/* 이 칸을 보일 때인가 — 표 · 보조창과 같은 조건(form.pull = 자기 칸이 없는 조건 값을 고른 줄에서) */
const fits = (F, c, get) => condOf(c.when)(F.pull ? F.pull(get) : get);
async function read(o) { const r = await o.form.load(); if (!r.ok) { o.notice(r.why); return null; } const L = r.cols.filter((c) => !c.ro && !o.form.aside.hide.includes(c.key)); L.doc = r.cols.find((c) => c.doc && !c.ro); L.cols = r.cols; return L; }
/* 달력의 빈 칸 { day, s, e 분 } → 그 메뉴의 날짜 · 시각 칸 값 { 칸: 글 }. col(칸) → 적을 수 있는 열 선언(없으면 그 칸은 뺌), was = 처음 값(시각을 안 고른 날짜시각은 처음 값의 시각 그대로) */
export function seatIn(H, col, z, was = {}) {
  const V = {}, C = H && H.date && col(H.date); if (!C) return V; const d = z.day.replace(/-/g, "."), t = z.s != null ? clock(z.s) : (/\d{1,2}:\d{2}/.exec(was[H.date] || "") || ["00:00"])[0];
  V[H.date] = d + (C.kind === "날짜시각" ? " " + t : ""); if (z.s != null) [[H.s, z.s], [H.e, z.e]].forEach(([k, m]) => { if (k && m != null && col(k)) V[k] = clock(m); }); return V;
}
export async function addWin(home, from, o) {
  const F = o.form, no = F.make ? F.make.why() : "여기서는 추가할 수 없습니다"; if (no) { o.notice(no); return null; }
  const all = await read(o); if (!all || !from.isConnected) return null; const Q = F.make.ask, cols = o.flat ? (Q || []).concat(all.map((c) => c.key)).filter((k, i, A) => A.indexOf(k) === i && !(F.make.owned || []).includes(k)).map((k) => all.find((c) => c.key === k)).filter((c) => c && !c.btn) /* 보조창 안의 추가 = 있던 자료의 보조창과 같은 칸 모두(대표 270103) */ : Q ? Q.concat(F.make.need).filter((k, i, A) => A.indexOf(k) === i).map((k) => all.find((c) => c.key === k)).filter(Boolean) : all.slice(), SEAT = o.seat ? seatIn(o.seatAt || F.hint.cal, (k) => all.find((c) => c.key === k), o.seat, F.make.fit()) : {}, V = Object.assign(F.make.fit(), o.day, o.at0, ...Object.entries(o.at0 || {}).map(([k, v]) => (F.make.fills ? F.make.fills(k, v) : {})), SEAT, Object.fromEntries(Object.entries(F.make.follow || {}).filter(([k, of]) => SEAT[of] && !SEAT[k]).map(([k, of]) => [k, SEAT[of]]))), empty = (k) => V[k] == null || String(V[k]).trim() === "", on = (c) => fits(F, c, (x) => V[x]), off = (k) => { const c = all.find((x) => x.key === k); return !!c && !on(c); };   /* off = 감춘 칸 — 묻지도 보내지도 않음 */
  const MANY = (F.make.many || []).filter((k) => cols.some((c) => c.key === k)); cols.forEach((c, n) => { if (MANY.includes(c.key)) cols[n] = c = Object.assign({}, c, { multi: true }); if (c.split || o.side != null) cols[n] = Object.assign({}, c, F.narrow(null, c.key, (k) => V[k], o.side)); }); let busy = false;
  const DY = F.make.days, seatN = DY ? cols.findIndex((c) => c.key === DY.from) : -1; if (seatN >= 0) cols.splice(seatN + 1, 0, ...DY.cols);
  /* 있던 자료의 보조창과 같은 묶음 — 적는 칸은 위에서 다듬은 것으로, 나머지(저절로 정해지는 칸 · 주인)는 보기만 */
  const own = F.make.owned || [], G = o.flat ? newGroups(allCols(all.cols.filter((c) => c !== all.doc), cols), F.aside.groups, F.aside.hide, own) : null;
  if (G) { const put = (c, after) => { const g = G.find((x) => x.rows.some((r) => r.key === after)) || G[0], n = g.rows.findIndex((r) => r.key === after); g.rows.splice(n < 0 ? g.rows.length : n + 1, 0, c); }; (DY ? DY.cols : []).reduce((a, c) => (put(c, a), c.key), DY && DY.from); cols.filter((c) => c !== all.doc && !G.some((g) => g.rows.some((r) => r.key === c.key))).forEach((c) => put(c)); }
  const w = subWin(home, { groups: G, title: F.make.name || F.noun + " 추가", note: [o.who && !(G && own.length) /* 주인 칸이 보이면 그 칸이 말함 */ && "대상 · " + o.who, DY && DY.note].filter(Boolean).join(" · "), flat: o.flat, tabs: sideTabs(F).map((x) => x.t.label), doc: all.doc && { label: typeof all.doc.doc === "string" ? all.doc.doc : "본문", value: () => V[all.doc.key] || "", save: (v) => { V[all.doc.key] = v; } }, stay: true, rows: all.doc ? cols.filter((c) => c !== all.doc) : cols, value: (k) => (own.includes(k) ? o.who || "" : V[k] == null ? "" : V[k]), shows: on, save: (k, v) => { const old = V[k], G = F.make.follow || {}; V[k] = v; if (F.make.fills) Object.assign(V, F.make.fills(k, v)); Object.keys(G).forEach((x) => { if (G[x] === k && (empty(x) || V[x] === old)) V[x] = v; }); w.refresh(); }, notice: o.notice, over: o.over || (() => {}), done: { label: "추가", run() {
    const miss = F.make.need.filter((k) => empty(k) && !off(k)).map((k) => cols.find((c) => c.key === k).label); if (busy) return; if (miss.length) return o.notice(miss.join(" · ") + josa(miss[miss.length - 1], "을", "를") + " 적어야 추가할 수 있습니다");
    /* many = 여럿 고를 수 있는 칸(수강 추가의 학생 · 클래스) — 고른 것마다 한 줄씩 한 번에 */
    const one = Object.fromEntries(Object.entries(V).filter(([k]) => !empty(k) && !off(k) && !(DY && [DY.end, DY.on].includes(k)))), all = MANY.reduce((L, k) => (one[k] == null ? L : L.flatMap((x) => String(x[k]).split(", ").map((v) => Object.assign({}, x, { [k]: v })))), [one]);
    if (DY && !empty(DY.end)) {   /* 여러 날 = 고른 사람마다, 그 기간의 요일에(구성의 make.days) */
      busy = true; return void F.make.days.run(all, { end: V[DY.end], on: V[DY.on] }).then((r) => { busy = false; if (!r.ok) return o.notice(r.why); if (!r.n) return o.notice("추가할 날이 없습니다" + (r.out ? " · " + r.out : "")); const say = F.noun + " " + r.n + (F.unit || "건"); w.close(); o.done(null, r.rows || []); o.notice(say + "을 추가했습니다" + (r.out ? " · " + r.out : ""), r.rows && r.rows.length ? o.back || (() => F.trash(r.rows, true).then((z) => { o.notice(z.ok ? say + "을 휴지통으로 이동했습니다" : z.why); o.done(); })) : undefined); });
    }
    busy = true; (async () => { const made = []; for (let n = 0; n < all.length; n += 10) { const r = await F.make.add(all.slice(n, n + 10)); if (!r.ok) return made.length ? { ok: true, rows: made, why: r.why } : r; made.push(...r.rows); } return { ok: true, rows: made }; })().then(async (r) => {   /* 한 번에 10줄까지(server/rows.mjs add) */
      busy = false; if (!r.ok) return o.notice(r.why); const { row, left } = r.rows[0]; w.close(); if (all.length > 1) { o.notice(F.noun + " " + r.rows.length + (F.unit || "건") + "을 추가했습니다" + (r.why ? " · 나머지 " + (all.length - r.rows.length) + (F.unit || "건") + "은 넣지 못했습니다: " + r.why : "")); return o.done(row, r.rows.map((x) => x.row)); }
      if (left && left.length) { const z = await F.save(left.map((col) => ({ row, col, v: V[col] }))); if (!z.ok) o.notice(z.why); }
      o.notice(F.noun + josa(F.noun, "을", "를") + " 추가했습니다" + ((t) => (t ? " · " + t : ""))(F.make.twin && F.make.twin(row))); o.done(row);
    });
  } } }); w.at(from); return w;
}
export async function editWin(home, from, o) {
  const F = o.form, cols = await read(o); if (!cols || !from.isConnected) return null;
  const drop = async () => { let r = await F.trash([o.row]); if (r.ask && (await ask(r.ask))) r = await F.trash([o.row], true); else if (r.ask) return; if (!r.ok) return o.notice(r.why); o.notice(F.drop.done); o.gone(); };
  const w = subWin(home, { title: F.noun + " 수정", flat: o.flat, rows: cols.map((c) => (c.split ? Object.assign({}, c, F.narrow(o.row, c.key, (k) => F.value(o.row, k))) : c)), shows: (c) => fits(F, c, (k) => F.value(o.row, k)), value: (k) => F.value(o.row, k), save: (k, v) => F.save([{ row: o.row, col: k, v }]).then((r) => { if (!r.ok) o.notice(r.why); w.refresh(); o.done(); }), notice: o.notice, over: o.over || (() => {}), drop }); w.at(from); return w;
}
