// 요약 화면 — 메뉴 구성의 카드(cards)를 격자에 놓음. 카드 구성(차례 · 폭 · 높이 · 차트 종류 · 빼기 · 다시 넣기)은 대시보드와 같은 판(dash/pop.js)으로 고치고 계정의 보기 설정(자리 = 메뉴 key + "/대시보드")에 저장 — 처음 구성은 메뉴 구성 그대로. 카드마다 다른 메뉴의 줄을 읽어 세고(숫자 · 원 · 막대 · 선), 누르면 같은 조건으로 그 메뉴를 연다. 세는 법(cardIs)이 없는 카드는 준비 중. viewSet 과 같은 약속(show · left · editing · back · destroy)이라 앱은 구별하지 않는다.
//   cardsView(host, spec, env): spec = { group, cards { m 메뉴 구성, listOf(메뉴 key) → 그 메뉴의 명세(menus/server-list.js) 또는 null, now 보던 달 { day } } } · env = 보기 묶음(set.js)과 같음
//     cardIs { 카드: { menu, when 조건, sum 더할 열(없으면 줄 수), unit, t 종류(없으면 숫자), w 폭 1~4칸, h 높이, by 나눌 열(원 · 막대 · 선), on 보는 달만 셀 날짜 열, less [이 카드들의 수를 뺌](menu 대신 of 카드), per 이 카드의 수에서 차지하는 비율(%), term "올해" = 보는 달 대신 그 해(on 과 같이),
//       lines [카드] 달마다 견주는 선 여럿(menu 대신 — 모두 on 이 있는 카드), months 몇 달(없으면 여섯) · 목록 카드: sort [열, "asc" | "desc"] · show [오른쪽에 보일 열] } }
//     화면은 세기만 하고 숫자를 지어내지 않음. 그림 = 메뉴마다의 대시보드와 같은 것(dash/face.js · num.js)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 160 · docs/기준/화면/명세-약속표.md 5장
import { inputOf } from "./inputs.js?v=b4e5693d";
import { condOf } from "../core/cond.mjs?v=b4e5693d";
import { css, esc, on, put, style } from "../core/dom.js?v=b4e5693d";
import { span, step, ymd } from "../core/span.mjs?v=b4e5693d";
import { faceCss, faces, lines, percent, pieceOf } from "../dash/face.js?v=b4e5693d";
import { calc, COLS, fits, gridOf, HALF, HEIGHTS, isChart, TYPES, YEAR } from "../dash/logic.mjs?v=b4e5693d";
import { boardCss } from "../board/draw.js?v=b4e5693d";
import { numBody, numCss } from "../dash/num.js?v=b4e5693d";
import { addBtn, card as popCard, cardPop, foot, popCss, setBtn, sizes } from "../dash/pop.js?v=b4e5693d";
import { slotLine, viewPopCss, vpPick } from "../page/viewpop.js?v=b4e5693d";
import { toolRow, toolsCss } from "../page/tools.js?v=b4e5693d";
import { helpPop, pageCss, pageFrame, pageHead } from "../page/frame.js?v=b4e5693d";
import { spanCss, spanNav } from "../page/span.js?v=b4e5693d";
import { SOON, loadingBox, stateBox, stateCss } from "../page/state.js?v=b4e5693d";
import { N } from "../values/values.js?v=b4e5693d";
import { init as tableState } from "../table/logic.mjs?v=b4e5693d";

const cardsCss = css`
.ds.sum .ds-in{padding:var(--간격-묶음) var(--간격-틀)}
.ds.sum .ds-c[data-pg]{cursor:pointer}
.ds.sum .ds-c[data-pg]:hover{background:var(--바탕-종이)}
.ds.sum :is(.ds-c[data-pg],[data-open]):focus-visible{outline:none;border-color:var(--강조)}
.ds-end{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:var(--간격-6)}
.ds.sum [data-open]{cursor:pointer}
.ds.sum [data-open]:hover>span{text-decoration:underline}
.ds.sum .ds-b>span{margin:auto 0;color:var(--회색-6)}
`;
const ROWS = { "작게": 2, "보통": 7, "크게": 12 };
const val = (x) => (typeof x === "function" ? x() : x);
/* 페이지 한 장으로: 틀 · 머리(경로 · 제목 · 달 넘기기)만 맡고 격자는 sumDash */
export function cardsView(host, spec, env) {
  [pageCss, spanCss].forEach(style);
  const { m, now } = spec.cards, tone = m.tone || ["강조-연함", "강조-진함"]; let fold = false; if (!now.day) now.day = ymd(new Date());
  host.innerHTML = '<div class="vs">' + pageFrame() + "</div>"; const headEl = host.querySelector('[data-pslot="head"]'), D = sumDash(host.querySelector(".pg-body"), Object.assign({ env }, spec.cards));
  const head = () => put(headEl, pageHead({ path: [{ label: spec.group, up: true }, { label: m.name }], fold, icon: m.icon, tone, title: m.name, help: m.help, row: m.nav === "month" ? spanNav({ unit: "month", label: span("month", now.day).label }) : "" }));
  on(host.firstChild, "click", "data-pg", { fold: () => { fold = !fold; head(); }, help: (el) => helpPop(el, m.help), span: (el) => { D.move(+el.dataset.d ? step("month", now.day, +el.dataset.d) : ymd(new Date())); head(); } });
  head(); return { show: D.show, save: D.save, left: () => 0, editing: () => false, back() {}, destroy() { D.destroy(); host.innerHTML = ""; } };
}
/* 요약 격자 — 대시보드(dash/draw.js)와 같은 이음새(el · send · redraw · focus · show · state · slots · chips · first · destroy)라 페이지 틀의 대시보드 자리에도 그대로 놓임.
   sumDash(놓을 자리, { m, listOf, now, env { prefs, notice, go } }) — 더: move(날) 보는 달 바꾸기 · save() */
export function sumDash(body, { m, listOf, now, env, nav, day, navTold }) {   /* nav = 달 넘기기를 격자 맨 위에(페이지 틀의 대시보드 자리 — 머리에 놓을 곳이 없을 때) · day() = 놓인 페이지가 보는 날(그 페이지의 달 넘기기를 따름) */
  [spanCss, stateCss, viewPopCss, toolsCss, boardCss, faceCss, numCss, popCss, cardsCss].forEach(style);
  const S0 = tableState({ rows: [], cols: [], groupMax: 0 });   /* 페이지 틀이 읽는 보기 상태 — 줄 · 열이 없는 빈 것 */
  const IS = m.cardIs || {}, names = m.cards || Object.keys(IS); let dead = false, seq = 0, look = null, kept = "null", pop = null, grid = 4, grid0 = 4, off = false, off0 = false; if (!now.day) now.day = ymd(new Date());
  /* 카드 구성: look = 고친 것 [{ k 카드 이름, w, h, t 차트 종류 }] 또는 null(메뉴 구성 그대로) · kept = 저장해 둔 것 */
  const prefAt = m.key + "/대시보드", KIND = ["원", "막대", "선"], known = (k) => !!IS[k] || names.includes(k);
  const tidy = (v) => { const L = Array.isArray(v && v.cards) ? v.cards.filter((x) => x && known(x.k)).map((x) => Object.assign({ k: x.k }, x.w >= 1 && x.w <= COLS ? { w: +x.w } : {}, HEIGHTS.includes(x.h) ? { h: x.h } : {}, KIND.includes(x.t) ? { t: x.t } : {})) : null; return L && L.length ? L : null; };
  const list = () => look || names.map((k) => ({ k })), moved = () => JSON.stringify(look) !== kept || grid !== grid0 || off !== off0, spare = () => [...new Set(names.concat(Object.keys(IS)))].filter((k) => !list().some((x) => x.k === k));
  const term = () => span("month", now.day), year = () => span("year", now.day);
  const cardOf = (k) => { const c = IS[k] || {}, x = list().find((q) => q.k === k) || {}, t = TYPES[c.t] ? c.t : "숫자"; return fits(Object.assign({}, c, { t: isChart(t) && !c.lines && x.t ? x.t : t, name: k, agg: c.sum ? "합계" : "", num: c.sum }, x.w ? { w: x.w } : {}, x.h ? { h: x.h } : {})); }, back = (c) => (c.months || HALF) - 1, dates = (c) => (c.term === YEAR ? year() : term());
  /* 숫자 카드가 여는 조건 = 센 조건 그대로(그 달만 세면 그 달까지) */
  const whenOf = (c) => { const L = [].concat(c.when || [], c.on ? { col: c.on, from: dates(c).from, to: dates(c).to } : []); return L.length > 1 ? { and: L } : L[0]; };
  /* 카드 하나가 읽는 것: 그 메뉴의 줄 가운데 조건에 맞는 것과 그림에 넘길 열. 모르는 메뉴 · 열이면 null(준비 중). 한 달씩 읽는 메뉴는 그 달 줄만 있어 달끼리 견주는 그림도 null */
  function source(k, got) {
    const c = cardOf(k), x = got[c.menu], col = (key) => x.r.cols.find((q) => q.key === key); if (!x || (isChart(c.t) ? !col(c.by) || (x.L.span && col(c.by).input === "날짜") : !["숫자", "목록"].includes(c.t)) || [c.sum, c.on, (c.sort || [])[0]].concat(c.show || []).some((q) => q && !col(q))) return null;
    const hit = condOf(c.when, ymd(new Date())), rows = x.r.rows.filter((row) => hit((q) => x.L.value(row, q))), D = x.r.cols.map((q) => Object.assign({}, q, { opts: q.input === "고르기" ? val(q.opts) || [] : null, time: q.input === "날짜" }));
    return { c, rows, D, whole: !x.L.span, F: faces({ rows, noun: x.L.noun, unit: (!c.sum && c.unit) || x.L.unit || "건", hint: {}, value: x.L.value, sayNum: (q, n) => n.toLocaleString("ko-KR") + (c.unit || ""), day: () => now.day }, D), value: x.L.value };
  }
  /* 카드의 수 하나(보는 달, r 을 주면 그 기간) — less 가 있으면 다른 카드들의 수를 뺌 */
  function count(k, got, r) {
    const c = IS[k]; if (!c || (r && !c.on && !c.of)) return null; if (c.of) return (c.less || []).reduce((a, q) => { const b = count(q, got, r); return a == null || b == null ? null : a - b; }, count(c.of, got, r));
    const s = source(k, got); if (!s) return null; const month = condOf(c.on ? { col: c.on, from: (r || dates(c)).from, to: (r || dates(c)).to } : null); return calc(s.rows.filter((row) => month((q) => s.value(row, q))), s.c, s.value) || 0;
  }
  /* 그림 · 목록 머리에 넣을 줄: on 이 있으면 보는 달만(날짜로 나눈 그림은 달끼리 견주므로 모두) */
  const drawn = (c, s) => { const by = s.D.find((q) => q.key === c.by); if (!c.on || (by && by.time)) return s.rows; const hit = condOf({ col: c.on, ...dates(c) }); return s.rows.filter((row) => hit((q) => s.value(row, q))); };
  /* 달마다 견주는 선 여럿 */
  function trend(c, got) {
    const M = Array.from({ length: back(c) + 1 }, (_, i) => span("month", step("month", term().from, i - back(c)))), L = c.lines.map((name) => ({ name, n: M.map((r) => count(name, got, r)), say: (n) => n.toLocaleString("ko-KR") + ((IS[name] || {}).unit || "") }));
    return L.some((x) => x.n.includes(null)) ? null : lines(M.map((r) => r.from.slice(0, 7).replace("-", ".")), L);
  }
  const sayIn = (L, col, row) => { const say = inputOf(col).say; return say ? say(col, L.value(row, col.key)) : L.text(row, col.key); };   /* 표의 글과 같게(금액의 쉼표 · 원) */
  /* 목록 카드 — 카드 높이에 드는 만큼 */
  function listing(k, c, s) {
    const hit = condOf(whenOf(IS[k]), ymd(new Date())), { L, r } = last[c.menu], [by, way] = c.sort || [], R = r.rows.filter((row) => hit((q) => L.value(row, q))); if (by) R.sort((a, b) => String(L.value(a, by) || "").localeCompare(String(L.value(b, by) || ""), "ko", { numeric: true }) * (way === "desc" ? -1 : 1));
    return R.length ? R.slice(0, ROWS[c.h]).map((row) => '<div class="ds-l" tabindex="0" role="button" data-open="' + esc(row) + '"><span>' + esc(L.rowTitle(row)) + "</span><small>" + esc((c.show || []).map((q) => sayIn(L, r.cols.find((x) => x.key === q), row)).filter(Boolean).join(" · ")) + "</small></div>").join("") : s.F.none;
  }
  function face(k, i, got, cols) {
    const c = cardOf(k), s = source(k, got), n = c.t === "숫자" ? count(k, got) : null, all = c.per && count(c.per, got), many = c.lines && trend(c, got), chart = isChart(c.t) || c.t === "목록", ok = c.lines ? !!many : chart ? !!s : n != null && all !== null, num = c.t === "숫자", key = ' data-pg="card" data-k="' + esc(k) + '"';
    const inner = !ok ? "<span>" + SOON + "</span>" : many || (c.t === "목록" ? listing(k, c, s) : chart ? s.F.chart(c, drawn(c, s)) : c.per ? numBody(all ? percent(n / all) : "–", { t: c.per + " " + all.toLocaleString("ko-KR") + (c.unit || "") + " 중 " + n.toLocaleString("ko-KR") + (c.unit || "") }, !i) : s && c.on && s.whole ? s.F.number(c, s.rows, i) : numBody(n.toLocaleString("ko-KR") + (c.unit || ""), s && c.sum ? { t: s.F.under(Object.assign({}, c, { t: "선" }), s.rows) } : null, !i));
    return "<div" + (num && ok && s ? ' role="button" tabindex="0"' + key : "") + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (num ? " num" : "") + '" data-card="' + esc(k) + '" style="--w:' + Math.min(cols, c.w) + '"><div class="ds-h"><span class="ds-t' + (num ? " nu-t" : "") + '">' + esc(k) + "</span>" + (chart ? '<span class="ds-k">' + c.t + "</span>" : "") + "</div>" +
      (chart && ok ? '<div class="ds-u">' + esc(many ? "최근 " + (back(c) + 1) + "달" : s.F.under(Object.assign({}, c, { sort: null }), chart ? drawn(c, s) : s.rows)) + "</div>" : "") + '<div class="ds-b">' + inner + "</div>" + (chart && ok && !many ? '<button type="button" class="ds-m all"' + key + ">모두 보기 ›</button>" : "") + setBtn + "</div>";
  }
  /* 그 메뉴를 어느 달부터 읽을까: 선 여럿 = 그 몇 달 · 올해 = 1월 · 그 밖 = 보는 달. 카드가 가리키는 카드(of · less · per · lines)까지 따라감 */
  const reach = (k) => { const c = IS[k] || {}; return [k].concat(...[c.of, c.per].concat(c.less || [], c.lines || []).filter((q) => q && q !== k).map(reach)); };
  const first = (key) => list().map((x) => x.k).reduce((a, k) => { const c = IS[k] || {}, mine = reach(k).filter((q) => (IS[q] || {}).menu === key), from = c.lines ? step("month", term().from, -back(c)) : mine.some((q) => IS[q].term === YEAR) ? year().from : a; return mine.length && from < a ? from : a; }, term().from);
  let last = null; const draw = () => { now.draft = moved() ? { look, grid, off } : null;   /* 저장 전 구성 — 달을 넘겨 다시 그려도 남게 */ if (!last) return; const small = body.clientWidth && body.clientWidth < N["대시보드-좁음"], cols = small ? 2 : grid; CP.close(); put(body, '<div class="ds sum' + (small ? " nar" : cols === 3 ? " g3" : "") + '"><div class="ds-in">' + (nav && m.nav === "month" ? '<div class="ds-end">' + spanNav({ unit: "month", label: term().label }) + "</div>" : "") + (moved() ? '<div class="ds-end">' + toolRow({ dirty: true, chips: [], was: {}, on: {}, only: [] }) + "</div>" : "") + list().map((x, i) => face(x.k, i, last, cols)).join("") +
    '<div class="ds-end">' + spare().map((k) => addBtn(k)).join("") + (look ? addBtn("처음 구성으로", "first", false) : "") + "</div></div></div>"); };
  /* 카드 설정 판(대시보드와 같은 것): 차트면 종류 · 폭 · 높이 · 차례 · 빼기. 뺀 카드는 격자 끝의 단추로 다시 넣음 */
  const CP = cardPop(body, { at: (i) => body.querySelector('.ds-c[data-i="' + i + '"] .ds-set'), now: (p) => { pop = p; }, panel: () => panel(), back: () => { if (!pop.at) return false; pop.at = null; panel(); return true; } });
  function panel() { const x = list()[pop.i], c = cardOf(x.k); pop.host.innerHTML = popCard(pop.at ? vpPick("종류", "종류", KIND.map((k) => ({ key: k, label: k + " 차트" })), "set") : (isChart(c.t) && !(IS[x.k] || {}).lines ? slotLine("종류", c.t + " 차트", "kind") : "") + sizes(c) + foot(pop.i, list().length)); }
  const turn = (L, i) => { CP.close(); look = L; draw(); if (i != null) CP.open(i); }, patch = (x) => turn(list().map((q, n) => (n === pop.i ? Object.assign({}, q, x) : q)), pop.i);
  const ACT = { set: (b) => CP.open(+b.closest("[data-i]").dataset.i), wide: (b) => patch({ w: +b.dataset.k }), tall: (b) => patch({ h: b.dataset.k }), kind: (b) => patch({ t: b.dataset.k }), move: (b) => { const L = list().slice(), i = pop.i, j = i + +b.dataset.k; L.splice(j, 0, L.splice(i, 1)[0]); turn(L, j); },
    del: () => turn(list().filter((q, n) => n !== pop.i)), add: (b) => turn(list().concat({ k: b.dataset.k })), first: () => turn(null) };
  function save() { if (!env.prefs || !moved()) return; const v = JSON.stringify(look), g = grid, f = off; env.prefs.set(prefAt, Object.assign({ cards: look }, g === 3 ? { grid: 3 } : {}, f ? { nav: "0" } : {})).then((r) => { if (dead) return; if (!r.ok) return env.notice(r.why); kept = v; grid0 = g; off0 = f; draw(); env.notice("설정 저장"); }, () => env.notice("저장하지 못했어요 · 인터넷 연결을 확인해 주세요")); }
  function reset() { look = JSON.parse(kept); grid = grid0; if (off !== off0) { off = off0; if (navTold) navTold(); } CP.close(); draw(); env.notice("설정 초기화"); }
  const ready = env.prefs ? env.prefs.get(prefAt).catch(() => null).then((v) => { if (dead) return; look = tidy(v); kept = JSON.stringify(look); grid = grid0 = gridOf(v && v.grid); off = off0 = !!v && v.nav === "0"; if (now.draft) ({ look, grid, off } = now.draft); if (off && navTold) navTold(); }) : Promise.resolve();
  async function load() {
    const n = ++seq, keys = [...new Set(Object.values(IS).map((c) => c.menu))].filter(Boolean), got = {}; if (!body.firstChild) body.innerHTML = loadingBox();
    await Promise.all(keys.map(async (key) => { const L = listOf(key); if (!L || !L.load) return; if (L.span) { L.span.go(now.day); const from = first(key); if (from < term().from) L.span.wide(from, term().to); }
      const r = await L.load().catch(() => ({ ok: false })); if (L.span && n === seq) L.span.go(now.day); got[key] = { L, r }; })); if (dead || n !== seq) return;
    const bad = Object.values(got).find((x) => !x.r.ok); if (bad) { last = null; body.innerHTML = '<div role="status">' + stateBox({ icon: "info", title: "숫자를 읽지 못했습니다", sub: bad.r.why, act: { do: "again", label: "다시 읽기" } }) + "</div>"; return; }
    last = got; draw();
  }
  const move = (day) => { now.day = day; load(); };
  const open = (c, label, when) => { const t = ymd(new Date()); env.go({ key: c.menu, row: null, tab: "", day: term().from <= t && t <= term().to ? t : now.day, only: when ? { label, when } : null }); };
  /* 원 조각 · 막대 하나를 누름 = 그 값의 줄만(날짜로 나눈 것이면 그 달) */
  const piece = (el) => { const k = el.closest("[data-card]").dataset.card, c = IS[k], p = pieceOf(source(k, last).D.find((q) => q.key === c.by), el.dataset.v); open(c, p.label, c.when ? { and: [].concat(c.when, p.when) } : p.when); };
  const row = (el) => env.go({ key: IS[el.closest("[data-card]").dataset.card].menu, row: null, tab: "", day: now.day, spot: { row: el.dataset.open, aside: true } });   /* 이어진 값을 누른 것과 같음 — 그 메뉴에서 그 줄의 보조창 */
  const PG = { span: (el) => move(+el.dataset.d ? step("month", now.day, +el.dataset.d) : ymd(new Date())), again: load, card: (el) => { const k = el.dataset.k; open(IS[k], k, whenOf(IS[k])); }, view: (el) => ({ save, reset })[el.dataset.k]() };   /* 격자 안의 단추는 여기서 끝냄 — 놓인 페이지의 같은 이름 단추로 넘기지 않음 */
  body.addEventListener("click", (e) => { const v = e.target.closest(".vp.card [data-vp]"), d = e.target.closest("[data-ds]");   /* 카드 설정은 여기서 끝 — 카드를 누른 것(그 메뉴 열기)으로 넘기지 않음 */
    if (v || d || e.target.closest(".ds-set")) { e.stopPropagation(); if (v && pop) { if (pop.at) ACT.kind(v); else { pop.at = v.dataset.k; panel(); CP.inView(); } } else if (d) ACT[d.dataset.ds](d); return; }
    const el = e.target.closest("[data-v],[data-open]"); if (el) return (el.dataset.open ? row : piece)(el);
    const g = e.target.closest("[data-pg]"); if (g && body.contains(g) && PG[g.dataset.pg]) { e.stopPropagation(); PG[g.dataset.pg](g); } });
  body.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const el = e.target.closest("[data-open]"); if (el) row(el); else if (e.target.matches(".ds-c[data-pg]")) e.target.click(); });
  const size = new ResizeObserver(draw); size.observe(body);
  const sync = () => { const d = day && day(); if (d && d !== now.day) { move(d); return true; } return false; }; if (day) now.day = day();
  return { el: body, grid: () => grid, setGrid(n) { grid = gridOf(n); draw(); }, navOff: () => off, setNavOff(x) { off = !!x; draw(); }, show() { ready.then(() => { if (!dead && !sync()) load(); }); }, save, move, redraw() { if (!sync()) draw(); }, send() { sync(); return []; }, focus() {}, state: () => S0, slots: () => ({}), chips: () => [], first: () => ({}), destroy() { dead = true; CP.close(); size.disconnect(); body.innerHTML = ""; } };
}
