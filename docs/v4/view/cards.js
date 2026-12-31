// 요약 화면 — 메뉴 구성의 카드(cards)를 격자에 놓음. 카드 구성(차례 · 폭 · 높이 · 차트 종류 · 빼기 · 다시 넣기)은 대시보드와 같은 판(dash/pop.js)으로 고치고 계정의 보기 설정(자리 = 메뉴 key + "/대시보드")에 저장 — 처음 구성은 메뉴 구성 그대로. 카드마다 다른 메뉴의 줄을 읽어 세고(숫자 · 원 · 막대 · 선), 누르면 같은 조건으로 그 메뉴를 연다. 세는 법(cardIs)이 없는 카드는 준비 중. viewSet 과 같은 약속(show · left · editing · back · destroy)이라 앱은 구별하지 않는다.
//   cardsView(host, spec, env): spec = { group, cards { m 메뉴 구성, listOf(메뉴 key) → 그 메뉴의 명세(menus/server-list.js) 또는 null, now 보던 달 { day } } } · env = 보기 묶음(set.js)과 같음
//     cardIs { 카드: { menu, when 조건, sum 더할 열(없으면 줄 수), unit, t 종류(없으면 숫자), w 폭 1~4칸, h 높이, by 나눌 열(원 · 막대 · 선), on 보는 달만 셀 날짜 열, less [이 카드들의 수를 뺌](menu 대신 of 카드), per 이 카드의 수에서 차지하는 비율(%), term "올해" = 보는 달 대신 그 해(on 과 같이),
//       lines [카드] 달마다 견주는 선 여럿(menu 대신 — 모두 on 이 있는 카드), months 몇 달(없으면 여섯) · 목록 카드: sort [열, "asc" | "desc"] · show [오른쪽에 보일 열] } }
//     화면은 세기만 하고 숫자를 지어내지 않음. 그림 = 메뉴마다의 대시보드와 같은 것(dash/face.js · num.js)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 160 · docs/기준/화면/명세-약속표.md 5장
import { inputOf } from "./inputs.js?v=909f3c75";
import { condOf } from "../core/cond.mjs?v=909f3c75";
import { css, esc, on, put, style } from "../core/dom.js?v=909f3c75";
import { span, step, ymd } from "../core/span.mjs?v=909f3c75";
import { faceCss, faces, lines, percent, pieceOf } from "../dash/face.js?v=909f3c75";
import { band, calc, COLS, fits, gridOf, HALF, HEIGHTS, hop, isChart, SEC, TYPES, YEAR } from "../dash/logic.mjs?v=909f3c75";
import { boardCss } from "../board/draw.js?v=909f3c75";
import { numBody, numCss } from "../dash/num.js?v=909f3c75";
import { addBtn, card as popCard, cardPop, foot, numAt, popCss, secHead, setBtn, sizes } from "../dash/pop.js?v=909f3c75";
import { slotLine, viewPopCss, vpPick } from "../page/viewpop.js?v=909f3c75";
import { toolRow, toolsCss } from "../page/tools.js?v=909f3c75";
import { helpPop, pageCss, pageFrame, pageHead } from "../page/frame.js?v=909f3c75";
import { spanCss, spanNav } from "../page/span.js?v=909f3c75";
import { SOON, loadingBox, stateBox, stateCss } from "../page/state.js?v=909f3c75";
import { N } from "../values/values.js?v=909f3c75";
import { withUnit } from "../inputs/text/logic.mjs?v=909f3c75";
import { init as tableState } from "../table/logic.mjs?v=909f3c75";

const cardsCss = css`
.ds.sum{flex:1;min-width:0}
.ds.sum .ds-in{padding:var(--간격-묶음) var(--간격-틀)}
.ds.sum .ds-c[data-pg]{cursor:pointer}
.ds.sum .ds-c[data-pg]:hover{background:var(--바탕-종이)}
.ds.sum :is(.ds-c[data-pg],[data-open]):focus-visible{outline:none;border-color:var(--강조)}
.ds.sum :is([data-open],[data-mo]){cursor:pointer}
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
   sumDash(놓을 자리, { m, listOf, now, env { prefs, notice, go } }) — 더: move(날) 보는 달 수정 · save() */
export function sumDash(body, { m, listOf, facts, now, env, nav, day, navTold, part, menus }) {   /* part({ title, key 그 메뉴, groups [{ name, rows [{ id, t, s }] }] }) = 그림의 한 부분을 누르면 그 줄들을 보조창에(놓인 페이지가 줌 — 없으면 그 메뉴를 엶) */   /* nav = 달 넘기기를 격자 맨 위에(페이지 틀의 대시보드 자리 — 머리에 놓을 곳이 없을 때) · day() = 놓인 페이지가 보는 날(그 페이지의 달 넘기기를 따름) */
  [spanCss, stateCss, viewPopCss, toolsCss, boardCss, faceCss, numCss, popCss, cardsCss].forEach(style);
  const S0 = tableState({ rows: [], cols: [], groupMax: 0 });   /* 페이지 틀이 읽는 보기 상태 — 줄 · 열이 없는 빈 것 */
  const IS0 = m.cardIs || {}, IS = Object.assign({}, IS0), names = m.cards || Object.keys(IS0); let dead = false, seq = 0, look = null, kept = "null", pop = null, late = false, grid = 4, grid0 = 4, off = false, off0 = false; if (!now.day) now.day = ymd(new Date());
  /* 카드 구성: look = 고친 것 [{ k 카드 이름, w, h, t 차트 종류 }] 또는 null(메뉴 구성 그대로) · kept = 저장해 둔 것 */
  const prefAt = m.key + "/대시보드", KIND = ["원", "막대", "선"], LAY = ["숫자"].concat(KIND, "목록"), isSec = (x) => typeof x.s === "string", own = (c) => !!c && typeof c === "object" && typeof c.menu === "string" && LAY.includes(c.t), known = (x) => isSec(x) || !!IS0[x.k] || names.includes(x.k) || own(x.c);
  /* 더한 카드 · 바꾼 카드: 구성 줄에 c { menu 데이터베이스, t 레이아웃, by 기준 … } 를 같이 저장 — 있으면 메뉴 구성의 세는 법 대신 그것으로(대표 261230 "DB도 선택할수 있고 레이아웃도 선택하고") */
  const MENUS = () => (menus ? menus() : []), menuName = (key) => (MENUS().find((x) => x.key === key) || {}).label || key || "", layName = (t) => (KIND.includes(t) ? t + " 차트" : t);
  const syncIs = () => { Object.keys(IS).forEach((k) => { if (!IS0[k]) delete IS[k]; }); Object.assign(IS, IS0); (look || []).forEach((x) => { if (x.c) IS[x.k] = x.c; }); };
  const byCols = (key) => { const x = last && last[key]; return x && x.r.ok ? x.r.cols.filter((q) => ["고르기", "상태", "여러 선택"].includes(q.input) || (q.input === "날짜" && !x.L.span)) : []; };
  const nameOf = (k) => { const c = IS[k] || {}; if (IS0[k] || names.includes(k)) return k; const by = isChart(c.t) && byCols(c.menu).find((q) => q.key === c.by); return menuName(c.menu).split(" › ").pop() + (by ? " · " + by.label : ""); };
  const tidy = (v) => { const L = Array.isArray(v && v.cards) ? v.cards.filter((x) => x && known(x)).map((x) => isSec(x) ? Object.assign({ k: String(x.k || SEC), s: x.s }, x.n ? { n: String(x.n) } : {}) : Object.assign({ k: x.k }, own(x.c) ? { c: x.c } : {}, x.w >= 1 && x.w <= COLS ? { w: +x.w } : {}, HEIGHTS.includes(x.h) ? { h: x.h } : {}, KIND.includes(x.t) ? { t: x.t } : {})) : null; return L && L.length ? L : null; };
  const list = () => look || names.flatMap((k) => (m.sects || []).filter((q) => q.at === k).map((q) => ({ k: SEC + ":" + q.name, s: q.name, n: q.note || "" })).concat({ k })),   /* 구역 = 구성의 sects [{ name, note, at 이 카드 앞에 }] */ moved = () => JSON.stringify(look) !== kept || grid !== grid0 || off !== off0, spare = () => [...new Set(names.concat(Object.keys(IS0)))].filter((k) => !list().some((x) => x.k === k));
  const term = () => span("month", now.day), year = () => span("year", now.day);
  const cardOf = (k) => { const c = IS[k] || {}, x = list().find((q) => q.k === k) || {}, t = TYPES[c.t] ? c.t : "숫자"; return fits(Object.assign({}, c, { t: isChart(t) && !c.lines && x.t ? x.t : t, name: k, agg: c.sum ? "합계" : "", num: c.sum }, x.w ? { w: x.w } : {}, x.h ? { h: x.h } : {})); }, back = (c) => (c.months || HALF) - 1, dates = (c) => (c.term === YEAR ? year() : term());
  /* 숫자 카드가 여는 조건 = 센 조건 그대로(그 달만 세면 그 달까지) */
  const whenOf = (c) => { const L = [].concat(c.when || [], c.on ? { col: c.on, from: dates(c).from, to: dates(c).to } : []); return L.length > 1 ? { and: L } : L[0]; };
  /* 카드 하나가 읽는 것: 그 메뉴의 줄 가운데 조건에 맞는 것과 그림에 넘길 열. 모르는 메뉴 · 열이면 null(준비 중). 한 달씩 읽는 메뉴는 그 달 줄만 있어 달끼리 견주는 그림도 null */
  function source(k, got) {
    const c = cardOf(k), x = got[c.menu], col = (key) => x.r.cols.find((q) => q.key === key); if (!x || (isChart(c.t) ? !col(c.by) || (x.L.span && col(c.by).input === "날짜") : !["숫자", "목록"].includes(c.t)) || [c.sum, c.on, c.title, (c.sort || [])[0]].concat(c.show || []).some((q) => q && !col(q))) return null;
    const hit = condOf(c.when, ymd(new Date())), rows = x.r.rows.filter((row) => hit((q) => x.L.value(row, q))), D = x.r.cols.map((q) => Object.assign({}, q, { opts: q.input === "고르기" ? val(q.opts) || [] : null, time: q.input === "날짜" }));
    return { c, rows, D, whole: !x.L.span, F: faces({ rows, noun: x.L.noun, unit: (!c.sum && c.unit) || x.L.unit || "건", hint: {}, value: x.L.value, sayNum: (q, n) => n.toLocaleString("ko-KR") + (c.unit || ""), day: () => now.day }, D), value: x.L.value };
  }
  /* 카드의 수 하나(보는 달, r 을 주면 그 기간) — less 가 있으면 다른 카드들의 수를 뺌 */
  /* facts = 주인 하나의 숫자(창구 personBoard — 놓인 페이지가 줌): 카드의 fact = 달마다의 값 · fee = 이번 달 수강료의 값(per 이 있으면 그 몫) · rows = 줄 목록 */
  let FM = null; const factOf = (c, r) => { const x = FM && FM.months.find((q) => q.month.slice(0, 7) === (r || term()).from.slice(0, 7)); if (c.fact) return x && x[c.fact] != null ? x[c.fact] : null; const f = FM && FM.fee; return !f || r ? null : c.per ? (f[c.per] ? Math.round((f[c.fee] / f[c.per]) * 1000) / 10 : null) : f[c.fee]; };
  const isFact = (c) => !!(c.fact || c.fee || c.rows), tag = ([k, pre, unit], v) => (v == null || v === "" ? "" : (pre ? pre + " " : "") + (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.slice(5).replace("-", ".") : typeof v === "number" ? v.toLocaleString("ko-KR") : v) + (unit || ""));
  function count(k, got, r) {
    const c = IS[k]; if (c && (c.fact || c.fee)) return factOf(c, r); if (!c || (r && !c.on && !c.of)) return null; if (c.of) return (c.less || []).reduce((a, q) => { const b = count(q, got, r); return a == null || b == null ? null : a - b; }, count(c.of, got, r));
    const s = source(k, got); if (!s) return null; const month = condOf(c.on ? { col: c.on, from: (r || dates(c)).from, to: (r || dates(c)).to } : null); return calc(s.rows.filter((row) => month((q) => s.value(row, q))), s.c, s.value) || 0;
  }
  /* 그림 · 목록 머리에 넣을 줄: on 이 있으면 보는 달만(날짜로 나눈 그림은 달끼리 견주므로 모두) */
  const drawn = (c, s) => { const by = s.D.find((q) => q.key === c.by); if (!c.on || (by && by.time)) return s.rows; const hit = condOf({ col: c.on, ...dates(c) }); return s.rows.filter((row) => hit((q) => s.value(row, q))); };
  /* 달마다 견주는 선 여럿 */
  function trend(c, got) {
    const M = Array.from({ length: back(c) + 1 }, (_, i) => span("month", step("month", term().from, i - back(c)))), L = c.lines.map((name) => ({ name, n: M.map((r) => count(name, got, r)), say: (n) => (n == null ? "–" : n.toLocaleString("ko-KR") + ((IS[name] || {}).unit || "")) }));
    return !facts && L.some((x) => x.n.includes(null)) ? null : lines(M.map((r) => r.from.slice(0, 7).replace("-", ".")), L);
  }
  const sayIn = (L, col, row) => { const say = inputOf(col).say; return say ? say(col, L.value(row, col.key)) : L.text(row, col.key); };   /* 표의 글과 같게(금액의 쉼표 · 원) */
  /* 목록 카드 — 카드 높이에 드는 만큼 */
  function listing(k, c, s) {
    const hit = condOf(whenOf(IS[k]), ymd(new Date())), { L, r } = last[c.menu], [by, way] = c.sort || [], R = r.rows.filter((row) => hit((q) => L.value(row, q))); if (by) R.sort((a, b) => String(L.value(a, by) || "").localeCompare(String(L.value(b, by) || ""), "ko", { numeric: true }) * (way === "desc" ? -1 : 1));
    return R.length ? R.slice(0, ROWS[c.h]).map((row) => '<div class="ds-l" tabindex="0" role="button" data-open="' + esc(row) + '"><span>' + esc((c.title && sayIn(L, r.cols.find((x) => x.key === c.title), row)) || L.rowTitle(row)) /* title = 줄의 첫 글로 쓸 열(미납 수강료 = 학생 — 달 이름만 되풀이되지 않게) */ + "</span><small>" + esc((c.show || []).map((q) => sayIn(L, r.cols.find((x) => x.key === q), row)).filter(Boolean).join(" · ")) + "</small></div>").join("") : s.F.none;
  }
  const factNum = (c) => { const v = factOf(c), x = FM.months.find((q) => q.month.slice(0, 7) === term().from.slice(0, 7)) || {}, was = c.fact && factOf(c, span("month", step("month", term().from, -1))), d = v != null && was != null ? Math.round((v - was) * 10) / 10 : null, won = (n) => n.toLocaleString("ko-KR");
    const base = c.of && v != null ? (c.of[1] ? won(x[c.of[1]] || 0) + c.of[2] + " 중 " + won(x[c.of[0]] || 0) + c.of[2] : c.of[0] + " " + won(x[c.of[0]] || 0) + c.of[2]) : c.per && v != null ? "청구 " + won(FM.fee[c.per]) + "원 중 " + won(FM.fee[c.fee]) + "원" : c.n && FM.fee ? "수강료 " + won(FM.fee[c.n]) + "건" : "", diff = d == null ? "" : d ? (d > 0 ? "▲\u00a0" : "▼\u00a0") + won(Math.abs(d)) + (c.unit === "%" ? "%p" : c.unit) : "지난달과 같음";
    return numBody(v == null ? "–" : won(v) + c.unit, { t: [base, diff].filter(Boolean).join(" · ") }); };
  const factRows = (c, slim) => { const L = (FM[c.rows] || []).filter((x) => !c.in || x[c.in]); return L.length ? L.map((x) => { const V = c.in ? x[c.in] : x, u = c.rows === "late" && x.range && /\d$/.test(x.range) ? withUnit(x.range, x.unit || "") : null; return '<div class="ds-l' + (slim ? " two" : "") + '" tabindex="0" role="button" data-open="srv:' + esc(x.id) + '" data-day="' + esc(x.date || x.on || "") + '"><span>' + esc(x.name) + "</span><small>" + esc(c.show.map((q) => tag(q, q[0] === "range" && u ? u : V[q[0]])).filter(Boolean).join(" · ")) + "</small></div>"; }).join("") : '<div class="ds-no">보일 것이 없습니다</div>'; };
  function face(q, i, got, b) {
    if (isSec(q)) return secHead(i, q.s, q.n); if (facts && isFact(IS[q.k] || {})) { const k = q.k, c = cardOf(k), list = c.t === "목록"; return "<div" + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (list ? "" : " num" + numAt(b) + (IS[k].hot && factOf(c) > 0 ? " hot" : "")) + '" data-card="' + esc(k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t' + (list ? "" : " nu-t") + '">' + esc(k) + "</span></div>" + (list ? '<div class="ds-u">' + (FM[c.rows] || []).length + (c.rows === "students" ? "명" : c.rows === "classes" ? "개" : "건") + "</div>" : "") + '<div class="ds-b">' + (list ? factRows(c, b.slim || c.w === 1) : factNum(c)) + "</div>" + setBtn + "</div>"; }
    const k = q.k, c = cardOf(k), lone = b.join || b.tail ? false : !i, s = source(k, got), n = c.t === "숫자" ? count(k, got) : null, all = c.per && count(c.per, got), many = c.lines && trend(c, got), chart = isChart(c.t) || c.t === "목록", ok = c.lines ? !!many : chart ? !!s : n != null && all !== null, num = c.t === "숫자", key = ' data-pg="card" data-k="' + esc(k) + '"';
    const inner = !ok ? "<span>" + SOON + "</span>" : many || (c.t === "목록" ? listing(k, c, s) : chart ? s.F.chart(c, drawn(c, s)) : c.per ? numBody(all ? percent(n / all) : "–", { t: c.per + " " + all.toLocaleString("ko-KR") + (c.unit || "") + " 중 " + n.toLocaleString("ko-KR") + (c.unit || "") }, lone) : s && c.on && s.whole ? s.F.number(c, s.rows, lone ? 0 : 1) : numBody(n.toLocaleString("ko-KR") + (c.unit || ""), s && c.sum ? { t: s.F.under(Object.assign({}, c, { t: "선" }), s.rows.filter((row) => Number(String(s.value(row, c.sum) || 0).replace(/,/g, "")))) /* 그 금액이 있는 줄만 — 결제 금액 아래에 안 낸 사람까지 세지 않게 */ } : null, lone));
    return "<div" + (num && ok && s ? ' role="button" tabindex="0"' + key : "") + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (num ? " num" + numAt(b) + ((IS[k] || {}).hot && n > 0 ? " hot" : "") : "") + '" data-card="' + esc(k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t' + (num ? " nu-t" : "") + '">' + esc(nameOf(k)) + "</span>" + "</div>" +
      (chart && ok ? '<div class="ds-u">' + esc(many ? "최근 " + (back(c) + 1) + "달" : s.F.under(Object.assign({}, c, { sort: c.t === "목록" && c.sort ? [c.sort] : null }), chart ? drawn(c, s) : s.rows)) + "</div>" : "") + '<div class="ds-b">' + inner + "</div>" + (chart && ok && !many ? '<button type="button" class="ds-m all"' + key + ">모두 보기 ›</button>" : "") + setBtn + "</div>";
  }
  /* 그 메뉴를 어느 달부터 읽을까: 선 여럿 = 그 몇 달 · 올해 = 1월 · 그 밖 = 보는 달. 카드가 가리키는 카드(of · less · per · lines)까지 따라감 */
  const reach = (k) => { const c = IS[k] || {}; return [k].concat(...[c.of, c.per].concat(c.less || [], c.lines || []).filter((q) => q && q !== k).map(reach)); };
  const first = (key) => list().map((x) => x.k).reduce((a, k) => { const c = IS[k] || {}, mine = reach(k).filter((q) => (IS[q] || {}).menu === key), from = c.lines ? step("month", term().from, -back(c)) : mine.some((q) => IS[q].term === YEAR) ? year().from : a; return mine.length && from < a ? from : a; }, term().from);
  let last = null; const draw = () => { syncIs(); now.draft = moved() ? { look, grid, off } : null;   /* 저장 전 구성 — 달을 넘겨 다시 그려도 남게 */ if (!last) return; const small = body.clientWidth && body.clientWidth < N["대시보드-좁음"], cols = small ? 2 : grid; CP.close(); put(body, '<div class="ds sum' + (small ? " nar" : "") + '"><div class="ds-in">' + (nav && m.nav === "month" ? '<div class="ds-end">' + spanNav({ unit: "month", label: term().label }) + "</div>" : "") + (moved() ? '<div class="ds-end">' + toolRow({ dirty: true, chips: [], was: {}, on: {}, only: [] }) + "</div>" : "") + ((L, B) => L.map((x, i) => face(x, i, last, B[i])).join(""))(list(), band(list().map((x) => { if (isSec(x)) return { t: SEC }; return cardOf(x.k); }), cols).map((b) => (small ? Object.assign(b, { slim: true }) : b))) +
    '<div class="ds-end">' + (MENUS().length ? addBtn("카드 추가", "new") : "") + addBtn("구역 추가", "sec") + spare().map((k) => addBtn(k)).join("") + (look ? addBtn("처음 구성으로", "first", false) : "") + "</div></div></div>"); };
  /* 카드 설정 판(대시보드와 같은 것): 차트면 종류 · 폭 · 높이 · 차례 · 빼기. 뺀 카드는 격자 끝의 단추로 다시 넣음 */
  const CP = cardPop(body, { at: (i) => body.querySelector('[data-i="' + i + '"]>.ds-set'), now: (p) => { pop = p; }, panel: () => panel(), busy: () => !!pop.name && pop.name.view().mode === "edit", shut: (p) => { if (p.name) p.name.destroy(); if (late) { late = false; queueMicrotask(() => { if (!dead && !pop) draw(); }); } }, back: () => { if (!pop.at) return false; pop.at = null; panel(); return true; } });
  const feet = () => { const L = list(), i = pop.i; return foot(!!hop(L, i, -1, isSec), !!hop(L, i, 1, isSec), isSec(L[i]) ? SEC : "카드"); };
  function panel() { const x = list()[pop.i]; if (isSec(x)) { const at = pop.i; pop.host.innerHTML = popCard('<div class="vp-slot"><span>이름</span><span class="ds-nm"></span></div>' + feet()); pop.name = inputOf({}).open(pop.host.querySelector(".ds-nm"), { v: x.s, label: "구역 이름", ph: SEC }, (f) => { if (f.t !== "save") return; look = list().map((q, n) => (n === at ? Object.assign({}, q, { s: f.v || SEC }) : q)); late = true; body.querySelector('.ds-sec[data-i="' + at + '"]>b').textContent = f.v || SEC; }); return; }   /* 이름은 제자리에서 바꾸고 판을 닫을 때 다시 그림 — 이어서 누른 단추가 사라지지 않게 */ const c = cardOf(x.k), raw = IS[x.k] || {}, by = byCols(raw.menu), P = { kind: ["레이아웃", LAY.map((k) => ({ key: k, label: layName(k) }))], db: ["데이터베이스", MENUS()], by: ["기준", by.map((q) => ({ key: q.key, label: q.label }))] }[pop.at];
    pop.host.innerHTML = popCard(P ? vpPick(P[0], P[0], P[1], "set") : (MENUS().length ? slotLine("데이터베이스", raw.menu ? menuName(raw.menu) : "여러 메뉴를 셈", "db") : "") + (isFact(raw) || (facts && raw.lines) ? "" : slotLine("레이아웃", layName(c.t), "kind")) + (isChart(c.t) && raw.menu && by.length ? slotLine("기준", (by.find((q) => q.key === raw.by) || { label: "고르기" }).label, "by") : "") + sizes(c) + feet()); }
  /* 카드의 데이터베이스 · 레이아웃 · 기준을 바꿈 — 메뉴 구성의 카드도 바꾸면 그 줄에 c 가 생김. 데이터베이스를 바꾸면 앞 메뉴의 조건 · 셈은 버림. 그림의 기준이 없으면 나눌 수 있는 첫 열 */
  const KEEP = ["menu", "when", "on", "sum", "unit", "show", "sort", "by", "term"];
  function change(d) { const at = pop.i, x = list()[at], o = IS[x.k] || {}; let c = Object.assign({ t: cardOf(x.k).t }, x.c || Object.fromEntries(KEEP.filter((q) => o[q] != null).map((q) => [q, o[q]])));
    if (d.menu && d.menu !== c.menu) c = { menu: d.menu, t: c.t }; else Object.assign(c, d); if (!c.menu) c.menu = d.menu || (MENUS()[0] || {}).key; if (!c.menu) return; if (!isChart(c.t)) delete c.by; if (c.t !== "숫자") delete c.sum;
    const fresh = !last || !last[c.menu]; fill(c); turn(list().map((q, n) => (n === at ? Object.assign({ k: q.k, c }, q.w ? { w: q.w } : {}, q.h ? { h: q.h } : {}) : q)), at); if (fresh) load().then(() => { if (!dead && !pop && body.querySelector('.ds-c[data-i="' + at + '"]')) CP.open(at); }); }
  const fill = (c) => { if (isChart(c.t) && !byCols(c.menu).some((q) => q.key === c.by)) { const q = byCols(c.menu)[0]; if (q) c.by = q.key; } };
  const turn = (L, i) => { late = false; CP.close(); look = L; draw(); if (i != null) CP.open(i); }, patch = (x) => turn(list().map((q, n) => (n === pop.i ? Object.assign({}, q, x) : q)), pop.i);
  const base = () => (Object.values(IS0).find((c) => c.menu) || {}).menu || (MENUS()[0] || {}).key;
  const ACT = { new: () => { const L = list().concat({ k: "카드-" + Date.now().toString(36), c: { menu: base(), t: "숫자" } }); turn(L, L.length - 1); }, set: (b) => CP.open(+b.closest("[data-i]").dataset.i), wide: (b) => patch({ w: +b.dataset.k }), tall: (b) => patch({ h: b.dataset.k }), kind: (b) => patch({ t: b.dataset.k }), sec: () => { const L = list().concat({ k: SEC + "-" + Date.now().toString(36), s: "새 구역" }); turn(L, L.length - 1); }, move: (b) => { const r = hop(list(), pop.i, +b.dataset.k, isSec); turn(r.L, r.at); },
    del: () => turn(list().filter((q, n) => n !== pop.i)), add: (b) => turn(list().concat({ k: b.dataset.k })), first: () => turn(null) };
  function save() { if (!env.prefs || !moved()) return; const v = JSON.stringify(look), g = grid, f = off; env.prefs.set(prefAt, Object.assign({ cards: look }, g === 3 ? { grid: 3 } : {}, f ? { nav: "0" } : {})).then((r) => { if (dead) return; if (!r.ok) return env.notice(r.why); kept = v; grid0 = g; off0 = f; draw(); env.notice("설정 저장"); }, () => env.notice("저장하지 못했어요 · 인터넷 연결을 확인해 주세요")); }
  function reset() { look = JSON.parse(kept); grid = grid0; if (off !== off0) { off = off0; if (navTold) navTold(); } CP.close(); draw(); env.notice("설정 초기화"); }
  const ready = env.prefs ? env.prefs.get(prefAt).catch(() => null).then((v) => { if (dead) return; look = tidy(v); kept = JSON.stringify(look); grid = grid0 = gridOf(v && v.grid); off = off0 = !!v && v.nav === "0"; if (now.draft) ({ look, grid, off } = now.draft); if (off && navTold) navTold(); }) : Promise.resolve();
  async function load() {
    if (facts) { const n = ++seq; if (!body.firstChild) body.innerHTML = loadingBox(); const r = await facts(now.day); if (dead || n !== seq) return; FM = r && r.ok ? r : null; last = FM ? {} : null; if (!FM) { body.innerHTML = '<div role="status">' + stateBox({ icon: "info", title: "숫자를 읽지 못했습니다", sub: (r && r.why) || "", act: { do: "again", label: "다시 읽기" } }) + "</div>"; return; } return draw(); }
    syncIs(); const n = ++seq, keys = [...new Set(Object.values(IS).map((c) => c.menu))].filter(Boolean), got = {}; if (!body.firstChild) body.innerHTML = loadingBox();
    await Promise.all(keys.map(async (key) => { const L = listOf(key); if (!L || !L.load) return; if (L.span) { L.span.go(now.day); const from = first(key); if (from < term().from) L.span.wide(from, term().to); }
      const r = await L.load().catch(() => ({ ok: false })); if (L.span && n === seq) L.span.go(now.day); got[key] = { L, r }; })); if (dead || n !== seq) return;
    const bad = Object.values(got).find((x) => !x.r.ok); if (bad) { last = null; body.innerHTML = '<div role="status">' + stateBox({ icon: "info", title: "숫자를 읽지 못했습니다", sub: bad.r.why, act: { do: "again", label: "다시 읽기" } }) + "</div>"; return; }
    last = got; (look || []).forEach((x) => { if (x.c) fill(x.c); }); draw();
  }
  const move = (day) => { now.day = day; load(); };
  const open = (c, label, when) => { const t = ymd(new Date()); env.go({ key: c.menu, row: null, tab: "", day: term().from <= t && t <= term().to ? t : now.day, only: when ? { label, when } : null }); };
  /* 원 조각 · 막대 하나를 누름 = 그 값의 줄만(날짜로 나눈 것이면 그 달) */
  const items = (key, R, show) => { const { L, r } = last[key]; return R.map((row) => ({ id: row, t: L.rowTitle(row), s: (show || []).map((q) => { const col = r.cols.find((x) => x.key === q); return col ? sayIn(L, col, row) : ""; }).filter(Boolean).join(" · ") })); };
  const piece = (el) => { const k = el.closest("[data-card]").dataset.card, c = IS[k], s = source(k, last), p = pieceOf(s.D.find((q) => q.key === c.by), el.dataset.v); if (!part) return open(c, p.label, c.when ? { and: [].concat(c.when, p.when) } : p.when);
    const hit = condOf(p.when, ymd(new Date())), R = drawn(cardOf(k), s).filter((row) => hit((q) => s.value(row, q))); part({ title: nameOf(k) + " · " + p.label, key: c.menu, groups: [{ name: p.label, rows: items(c.menu, R, c.show) }] }); };
  /* 달마다의 선: 점 하나 = 그 달 그 선의 줄 · 점 밖의 그 달 자리 = 그 달의 선 모두 */
  const dot = (el, one) => { const k = el.closest("[data-card]").dataset.card, c = cardOf(k), M = span("month", step("month", term().from, +el.dataset.mo - back(c))), names = one ? [c.lines[+one.dataset.s]] : c.lines;
    const G = names.map((name) => { const q = IS[name], s = q && q.menu && q.on && source(name, last); if (!s) return null; const hit = condOf({ col: q.on, from: M.from, to: M.to }), R = s.rows.filter((row) => hit((x) => s.value(row, x))); return { name, key: q.menu, rows: items(q.menu, R, q.show).map((x) => Object.assign(x, { key: q.menu })) }; }).filter(Boolean);
    if (G.length) part({ title: nameOf(k) + " · " + M.label, key: G[0].key, groups: G }); };
  const row = (el) => facts ? env.go(env.side ? { key: IS[el.closest("[data-card]").dataset.card].go, row: el.dataset.open, tab: "" } /* 보조창 안 = 그 안에서 한 단계 더 */ : { key: IS[el.closest("[data-card]").dataset.card].go, row: null, tab: "", day: el.dataset.day || now.day, spot: { row: el.dataset.open, aside: true } }) : env.go({ key: IS[el.closest("[data-card]").dataset.card].menu, row: null, tab: "", day: now.day, spot: { row: el.dataset.open, aside: true } });   /* 이어진 값을 누른 것과 같음 — 그 메뉴에서 그 줄의 보조창 */
  const PG = { span: (el) => move(+el.dataset.d ? step("month", now.day, +el.dataset.d) : ymd(new Date())), again: load, card: (el) => { const k = el.dataset.k; open(IS[k], nameOf(k), whenOf(IS[k])); }, view: (el) => ({ save, reset })[el.dataset.k]() };   /* 격자 안의 단추는 여기서 끝냄 — 놓인 페이지의 같은 이름 단추로 넘기지 않음 */
  body.addEventListener("click", (e) => { const v = e.target.closest(".vp.card [data-vp]"), d = e.target.closest("[data-ds]");   /* 카드 설정은 여기서 끝 — 카드를 누른 것(그 메뉴 열기)으로 넘기지 않음 */
    if (v || d || e.target.closest(".ds-set")) { e.stopPropagation(); if (v && pop) { if (pop.at) { const k = pop.at; pop.at = null; change(k === "db" ? { menu: v.dataset.k } : k === "by" ? { by: v.dataset.k } : { t: v.dataset.k }); } else { pop.at = v.dataset.k; panel(); CP.inView(); } } else if (d) ACT[d.dataset.ds](d); return; }
    const mo = part && e.target.closest("[data-mo]"); if (mo) return dot(mo, e.target.closest("i[data-s]"));
    const el = e.target.closest("[data-v],[data-open]"); if (el) return (el.dataset.open ? row : piece)(el);
    const g = e.target.closest("[data-pg]"); if (g && body.contains(g) && PG[g.dataset.pg]) { e.stopPropagation(); PG[g.dataset.pg](g); } });
  body.addEventListener("keydown", (e) => { if (e.key !== "Enter") return; const el = e.target.closest("[data-open]"); if (el) row(el); else if (e.target.matches(".ds-c[data-pg]")) e.target.click(); });
  const size = new ResizeObserver(draw); size.observe(body);
  const sync = () => { const d = day && day(); if (d && d !== now.day) { move(d); return true; } return false; }; if (day) now.day = day();
  return { el: body, grid: () => grid, setGrid(n) { grid = gridOf(n); draw(); }, navOff: () => off, setNavOff(x) { off = !!x; draw(); }, show() { ready.then(() => { if (!dead && !sync()) load(); }); }, save, move, redraw() { if (!sync()) draw(); }, send() { sync(); return []; }, focus() {}, state: () => S0, slots: () => ({}), chips: () => [], first: () => ({}), destroy() { dead = true; CP.close(); size.disconnect(); body.innerHTML = ""; } };
}
