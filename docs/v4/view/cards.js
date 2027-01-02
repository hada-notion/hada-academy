// 요약 화면 — 메뉴 구성의 카드(cards)를 격자에 놓음. 카드 구성(차례 · 폭 · 높이 · 차트 종류 · 빼기 · 다시 넣기)은 대시보드와 같은 판(dash/pop.js)으로 고치고 계정의 보기 설정(자리 = 메뉴 key + "/대시보드")에 저장 — 처음 구성은 메뉴 구성 그대로. 카드마다 다른 메뉴의 줄을 읽어 세고(숫자 · 원 · 막대 · 선), 누르면 같은 조건으로 그 메뉴를 연다. 세는 법(cardIs)이 없는 카드는 준비 중. viewSet 과 같은 약속(show · left · editing · back · destroy)이라 앱은 구별하지 않는다.
//   cardsView(host, spec, env): spec = { group, cards { m 메뉴 구성, listOf(메뉴 key) → 그 메뉴의 명세(menus/server-list.js) 또는 null, now 보던 달 { day } } } · env = 보기 묶음(set.js)과 같음
//     cardIs { 카드: { menu, when 조건, sum 더할 열(없으면 줄 수), unit, t 종류(없으면 숫자), w 폭 1~4칸, h 높이, by 나눌 열(원 · 막대 · 선), on 보는 달만 셀 날짜 열, less [이 카드들의 수를 뺌](menu 대신 of 카드), per 이 카드의 수에서 차지하는 비율(%), term "올해" = 보는 달 대신 그 해(on 과 같이),
//       as [열, 값] 선으로 그릴 때 쓸 색(그 상태의 색) · lines [카드] 달마다 견주는 선 여럿(menu 대신 — 모두 on 이 있는 카드), months 몇 달(없으면 여섯) · 목록 카드: sort [열, "asc" | "desc"] · show [오른쪽에 보일 열] } }
//       term 오늘 · 이번 주 · 두 주 = 진짜 오늘 기준(보는 달과 상관없이) · note 숫자 아래 덧글 { pre, of 이 카드의 수 | next 이 열의 가장 이른 앞날 시각, unit } · aid 셈에만 쓰는 카드 · go 누르면 여는 메뉴 · badge 상태로 보일 열 · due 며칠 지났나 · gauge [수, 끝] 막대 · look 캘린더의 자리 · all 줄을 자르지 않고 카드가 길어짐 · mine 주인 id 열(현황 탭) · rows + cols 창구 숫자를 표로
//     화면은 세기만 하고 숫자를 지어내지 않음. 그림 = 메뉴마다의 대시보드와 같은 것(dash/face.js · num.js)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 160 · docs/기준/화면/명세-약속표.md 5장
import { inputOf } from "./inputs.js?v=84a95104";
import { condOf } from "../core/cond.mjs?v=84a95104";
import { css, esc, on, put, style } from "../core/dom.js?v=84a95104";
import { span, step, ymd } from "../core/span.mjs?v=84a95104";
import { faceCss, faces, lines, percent, pieceOf } from "../dash/face.js?v=84a95104";
import { band, calc, COLS, fits, gridOf, HALF, HEIGHTS, hop, isBoard, isCal, isChart, isRows, isSplit, SEC, TYPES, YEAR } from "../dash/logic.mjs?v=84a95104";
import { cardBoard, roomFor, sayIn, showable, shownIn } from "./card-view.js?v=84a95104";
import { canGroup, sortInfo } from "./col-rules.mjs?v=84a95104";
import { filterPop } from "./filter-pop.js?v=84a95104";
import { byIds, filterTest, kindOf, live, pinIds } from "../table/filter.mjs?v=84a95104";
import { dueText, factList, lend, loose, needOf, nowSpan, order, union } from "./sum-read.mjs?v=84a95104";
import { boardCss } from "../board/draw.js?v=84a95104";
import { segCss } from "../board/seg.js?v=84a95104";
import { numBody, numCss } from "../dash/num.js?v=84a95104";
import { toneOf } from "../inputs/pick-board/draw.js?v=84a95104";
import { addBtn, card as popCard, cardPop, foot, numAt, popCss, secHead, setBtn, sizes, undoKeys } from "../dash/pop.js?v=84a95104";
import { fit } from "../dash/fit.js?v=84a95104";
import { allCss, allDraw, allNum, allUnder, HALLS, hallCards, hallTag, ofHalls } from "./all-cards.js?v=84a95104";
import { MODE } from "../info/mode.mjs?v=84a95104";
import { groupPop, hidePop, slotLine, sortPop, viewPopCss, vpPick } from "../page/viewpop.js?v=84a95104";
import { toolRow, toolsCss } from "../page/tools.js?v=84a95104";
import { helpPop, pageCss, pageFrame, pageHead } from "../page/frame.js?v=84a95104";
import { spanCss, spanMini, spanNav } from "../page/span.js?v=84a95104";
import { icon } from "../icons/icon.js?v=84a95104";
import { SOON, stateBox, stateCss } from "../page/state.js?v=84a95104";
import { waitBox, waitCards } from "./wait.js?v=84a95104";
import { N } from "../values/values.js?v=84a95104";
import { withUnit } from "../inputs/text/logic.mjs?v=84a95104";
import { SORT_MAX, arrange, init as tableState } from "../table/logic.mjs?v=84a95104";

const cardsCss = css`
.ds.sum{flex:1;min-width:0}
.ds.sum .ds-in{padding:var(--간격-묶음) var(--간격-틀)}
.ds.sum .ds-c[data-pg],[data-mode="edit"] .ds.sum :is(.ds-c,.ds-sec){cursor:pointer}
.ds.sum .ds-c[data-pg]:hover{background:var(--바탕-종이)}
.ds.sum :is(.ds-c[data-pg],[data-open]):focus-visible{outline:none;border-color:var(--강조)}
.ds.sum :is([data-open],[data-mo]){cursor:pointer}
.ds.sum [data-open]:hover>span{text-decoration:underline}
.ds.sum .ds-b>span{margin:auto 0;color:var(--회색-6)}
`;
const MANY = 12;   /* 카드가 그리는 줄 수 — 보이는 것은 들어가는 만큼(dash/fit.js) */
const val = (x) => (typeof x === "function" ? x() : x);
/* 페이지 한 장으로: 틀 · 머리(경로 · 제목 · 달 넘기기)만 맡고 격자는 sumDash */
export function cardsView(host, spec, env) {
  [pageCss, spanCss].forEach(style);
  const { m, now } = spec.cards, tone = m.tone || ["강조-연함", "강조-진함"]; let fold = false; if (!now.day) now.day = ymd(new Date());
  host.innerHTML = '<div class="vs">' + pageFrame() + "</div>"; const headEl = host.querySelector('[data-pslot="head"]'), D = sumDash(host.querySelector(".pg-body"), Object.assign({ env }, spec.cards));
  const head = () => put(headEl, pageHead({ path: [{ label: spec.group, up: true }, { label: m.name }], fold, icon: m.icon, tone, title: m.name, help: m.help, row: m.nav === "month" ? spanNav({ unit: "month", label: span("month", now.day).label }) : "" }));
  on(host.firstChild, "click", "data-pg", { fold: () => { fold = !fold; head(); }, help: (el) => helpPop(el, m.help), span: (el) => { D.move(+el.dataset.d ? step("month", now.day, +el.dataset.d) : ymd(new Date())); head(); } });
  head(); return { show: D.show, save: D.save, left: D.left, editing: () => false, hist: D.steps, back: D.back, destroy() { D.destroy(); host.innerHTML = ""; } };
}
/* 요약 격자 — 대시보드(dash/draw.js)와 같은 이음새(el · send · redraw · focus · show · state · slots · chips · first · destroy)라 페이지 틀의 대시보드 자리에도 그대로 놓임.
   sumDash(놓을 자리, { m, listOf, now, env { prefs, notice, go } }) — 더: move(날) 보는 달 수정 · save() */
export function sumDash(body, { m, listOf, facts, profit, now, env, nav, day, navTold, part, menus, told }) {   /* told() = 되돌릴 것이 생기거나 없어짐(상단 바 단추) */   /* part({ title, key 그 메뉴, groups [{ name, rows [{ id, t, s }] }] }) = 그림의 한 부분을 누르면 그 줄들을 보조창에(놓인 페이지가 줌 — 없으면 그 메뉴를 엶) */   /* nav = 달 넘기기를 격자 맨 위에(페이지 틀의 대시보드 자리 — 머리에 놓을 곳이 없을 때) · day() = 놓인 페이지가 보는 날(그 페이지의 달 넘기기를 따름) */
  [spanCss, stateCss, viewPopCss, toolsCss, segCss, boardCss, faceCss, numCss, popCss, cardsCss, allCss].forEach(style);
  const S0 = tableState({ rows: [], cols: [], groupMax: 0 });   /* 페이지 틀이 읽는 보기 상태 — 줄 · 열이 없는 빈 것 */
  const IS0 = m.cardIs || {}, IS = Object.assign({}, IS0), names = m.cards || Object.keys(IS0); let dead = false, seq = 0, look = null, kept = "null", pop = null, late = false, grid = 4, grid0 = 4, off = false, off0 = false; if (!now.day) now.day = ymd(new Date());
  /* 카드 구성: look = 고친 것 [{ k 카드 이름, w, h, t 차트 종류 }] 또는 null(메뉴 구성 그대로) · kept = 저장해 둔 것 */
  const prefAt = m.key + "/대시보드", KIND = ["원", "막대", "선"], LAY = ["숫자"].concat(KIND, ["목록", "표", "월간", "주간", "카드", "갤러리", "피드", "보드"]) /* 대표 261231 — 메뉴 대시보드와 같은 카드 보기 모두 */, isView = (t) => isRows(t) || isCal(t), isSec = (x) => typeof x.s === "string", own = (c) => !!c && typeof c === "object" && typeof c.menu === "string" && LAY.includes(c.t), known = (x) => isSec(x) || !!IS0[x.k] || names.includes(x.k) || own(x.c);
  /* 더한 카드 · 바꾼 카드: 구성 줄에 c { menu 데이터베이스, t 레이아웃, by 기준 … } 를 같이 저장 — 있으면 메뉴 구성의 세는 법 대신 그것으로(대표 261230 "DB도 선택할수 있고 레이아웃도 선택하고") */
  const MENUS = () => (menus ? menus() : []), menuName = (key) => (MENUS().find((x) => x.key === key) || {}).label || key || "", layName = (t) => t + (KIND.includes(t) ? " 차트" : isCal(t) ? " 캘린더" : "");
  const syncIs = () => { Object.keys(IS).forEach((k) => { if (!IS0[k]) delete IS[k]; }); Object.assign(IS, IS0); (look || []).forEach((x) => { if (x.c) IS[x.k] = x.c; }); };
  const datedAt = (key) => { const x = last && last[key]; return !!x && !!(x.L.daysOn || (x.L.hint && x.L.hint.date)); }, splitBy = (c) => byCols(c.menu).filter((q) => !isBoard(c.t) || q.input !== "날짜");   /* 캘린더 = 날짜가 있는 메뉴만 · 보드 = 날짜가 아닌 고르는 열로만 */
  const byCols = (key) => { const x = last && last[key]; return x && x.r.ok ? x.r.cols.filter((q) => ["고르기", "상태", "여러 선택"].includes(q.input) || (q.input === "날짜" && !x.L.span)) : []; };
  /* 카드 이름: 적은 이름(n) → 구성의 이름 → 데이터베이스나 기준을 바꿨거나 더한 카드면 하는 일 그대로("학교별 학생"). 적은 이름은 무엇을 바꿔도 그대로(대표 261231) */
  const autoName = (k) => { const c = IS[k] || {}, o = IS0[k]; if (!c.menu || c === o) return k; const by = isSplit(c.t) && byCols(c.menu).find((q) => q.key === c.by); if (o && o.menu === c.menu && (!o.by || !by || o.by === c.by)) return k + (by && !o.by ? " · " + by.label : "");
    const s = last && source(k, last); return s ? s.F.nameOf(Object.assign({}, s.c, { name: "" })) : menuName(c.menu).split(" › ").pop(); };
  const nameOf = (k) => (list().find((x) => x.k === k && !isSec(x)) || {}).n || autoName(k);
  const tidy = (v) => { const L = Array.isArray(v && v.cards) ? v.cards.filter((x) => x && known(x)).map((x) => isSec(x) ? Object.assign({ k: String(x.k || SEC), s: x.s }, x.n ? { n: String(x.n) } : {}) : Object.assign({ k: x.k }, own(x.c) ? { c: x.c } : {}, x.n ? { n: String(x.n) } : {}, x.w >= 1 && x.w <= COLS ? { w: +x.w } : {}, HEIGHTS.includes(x.h) ? { h: x.h } : {}, KIND.includes(x.t) ? { t: x.t } : {}, x.v && typeof x.v === "object" ? { v: x.v } : {})) : null; return L && L.length ? L : null; };
  const list = () => look || names.flatMap((k) => (m.sects || []).filter((q) => q.at === k).map((q) => ({ k: SEC + ":" + q.name, s: q.name, n: q.note || "" })).concat({ k })),   /* 구역 = 구성의 sects [{ name, note, at 이 카드 앞에 }] */ moved = () => JSON.stringify(look) !== kept || grid !== grid0 || off !== off0, spare = () => [...new Set(names.concat(Object.keys(IS0)))].filter((k) => !(IS0[k] || {}).aid && !list().some((x) => x.k === k) && !(PM && PM.no && isMoney(k)));
  const term = () => span("month", now.day), year = () => span("year", now.day);
  const cardOf = (k) => { const c = IS[k] || {}, x = list().find((q) => q.k === k) || {}, t = TYPES[c.t] ? c.t : "숫자"; if (c.t === HALLS) return Object.assign({}, c, { w: COLS, h: HEIGHTS[0], name: k }); return fits(Object.assign({}, c, { t: isChart(t) && !c.lines && x.t ? x.t : t, name: k, agg: c.sum ? "합계" : "", num: c.sum }, x.v && x.v.h ? { show: x.v.h } : {}, x.v && x.v.s ? { sort: x.v.s[0] } : {}, x.w ? { w: x.w } : {}, x.h ? { h: x.h } : {})); }, back = (c) => (c.months || HALF) - 1, NOW = () => ymd(new Date()), dates = (c) => nowSpan(c.term, NOW()) || (c.term === YEAR ? year() : term()), dayFor = (c) => (nowSpan(c.term, NOW()) ? NOW() : now.day);
  /* 숫자 카드가 여는 조건 = 센 조건 그대로(그 달만 세면 그 달까지) */
  const whenOf = (c) => { const L = [].concat(c.when || [], c.on ? { col: c.on, from: dates(c).from, to: dates(c).to } : []); return L.length > 1 ? { and: L } : L[0]; };
  /* 카드 하나가 읽는 것: 그 메뉴의 줄 가운데 조건에 맞는 것과 그림에 넘길 열. 모르는 메뉴 · 열이면 null(준비 중). 한 달씩 읽는 메뉴는 그 달 줄만 있어 달끼리 견주는 그림도 null */
  /* 카드마다의 기본 도구(대표 270101): 구성 줄의 v { f 필터, s 정렬 [[열, 차례]], h 보일 열, g 묶을 열 · gr 묶음 순서, d 캘린더에 보일 요일 }. 필터는 그 카드에만 — 그 카드의 수를 가져다 쓰는 다른 카드(비율 · 선)는 그대로 */
  const extra = (k) => (list().find((q) => q.k === k && !isSec(q)) || {}).v || {}, optsIn = (x) => (key) => val((x.r.cols.find((q) => q.key === key) || {}).opts) || [], kindIn = (x) => (key) => { const q = x.r.cols.find((c) => c.key === key); return q ? kindOf(q) : ""; };
  const siftOf = (k, x) => { const f = extra(k).f; return (f && x && x.r.ok && filterTest(byIds(f, optsIn(x)), kindIn(x), (get, key) => get(key), NOW())) || null; }, sifted = (k, x) => { const t = siftOf(k, x); return t ? (row) => t((key) => x.L.value(row, key)) : () => true; };
  const withSift = (k, when) => { const t = siftOf(k, last && last[(IS[k] || {}).menu]); return !t ? when : when ? { and: [].concat(when, t) } : t; }, sifts = (k) => ((extra(k).f || {}).rules || []).filter(live).length;
  function source(k, got, own) {
    const c = cardOf(k), x = got[c.menu], col = (key) => x.r.cols.find((q) => q.key === key); if (!x || (isSplit(c.t) ? !col(c.by) || ((x.L.span || isBoard(c.t)) && col(c.by).input === "날짜") : !LAY.includes(c.t)) || [c.sum, c.on, c.title, c.badge, c.due, (c.sort || [])[0], (c.sort || [])[2]].concat(c.show || [], c.gauge || []).some((q) => q && !col(q))) return null;
    const hit = condOf(c.when, ymd(new Date())), month = keepMonth(c, x), mine = own ? sifted(k, x) : () => true, rows = x.r.rows.filter((row) => hit((q) => x.L.value(row, q)) && month(row) && mine(row)), D = x.r.cols.map((q) => Object.assign({}, q, { opts: q.input === "고르기" ? val(q.opts) || [] : null, time: q.input === "날짜" }));
    return { c, rows, D, whole: !x.L.span, F: faces({ rows, noun: x.L.noun, unit: (!c.sum && c.unit) || x.L.unit || "건", hint: {}, value: x.L.value, title: (row) => (c.title && sayIn(x.L, col(c.title), row)) || x.L.rowTitle(row), sub: (row) => under2(x, c, row), sayNum: (q, n) => n.toLocaleString("ko-KR") + (c.unit || ""), day: () => now.day }, D), value: x.L.value };
  }
  /* 다른 카드 때문에 보는 달보다 넓게 읽은 메뉴: 기간을 안 정한 카드는 보는 달의 줄만 */
  const keepMonth = (c, x) => { const at = x.wide && !c.on && !loose(c) && !isCal(c.t) && x.L.hint && x.L.hint.date, hit = at && condOf({ col: at, ...term() }); return hit ? (row) => hit((q) => x.L.value(row, q)) : () => true; };
  /* 줄의 둘째 글: 카드가 정한 열(show), 없으면 그 자료의 둘째 줄 */
  const under2 = ({ L, r }, c, row) => (c.show ? c.show.filter((q) => !isBoard(c.t) || q !== c.by /* 칸 머리에 이미 있는 값 */).map((q) => { const o = r.cols.find((x) => x.key === q); return o ? sayIn(L, o, row) : ""; }) : L.rowSubs ? L.rowSubs(row).map((x) => x.label) : []).filter(Boolean).join(" · ");
  /* 손익의 숫자(카드의 profit = sales 매출 · spend 비용 · profit 손익) — 서버가 달마다 셈한 값(창구 profitView). 손익을 볼 수 없는 직책이면 no: 그 카드는 안 보임(대표 261231) */
  let PM = profit ? null : { no: true }; const won = (c, r) => { const x = PM && PM.months && PM.months.find((q) => q.month === (r || term()).from.slice(0, 7)); return !PM || !PM.months ? null : x && !x.empty ? x[c.profit] : r ? null : 0; }, isMoney = (k) => { const c = IS[k] || {}; return !!c.profit || (c.lines || []).some((q) => (IS[q] || {}).profit); }, shut = (k) => { const c = IS[k] || {}; if (c.see && (FM && FM.see ? !FM.see[c.see] : c.see === "money" && !!PM && !!PM.no)) return true; /* 손익 · 수강료를 못 보는 직책 */ const L = (c.lines || []).map((q) => (IS[q] || {}).menu).concat(c.menu || []).filter(Boolean); return L.length > 0 && !!listOf && L.every((q) => !listOf(q)); } /* 이 직책에게 숨긴 메뉴의 카드(대표 261231) */, hidden = (x) => (!!PM && !!PM.no && isMoney(x.k)) || shut(x.k), hush = (x, i, L) => (isSec(x) ? !!L && ((z) => { const own = L.slice(i + 1, z < 0 ? L.length : i + 1 + z); return own.length > 0 && own.every(hidden); })(L.slice(i + 1).findIndex(isSec)) /* 카드가 모두 숨은 구역은 이름도 숨김 */ : hidden(x));
  /* 카드의 수 하나(보는 달, r 을 주면 그 기간) — less 가 있으면 다른 카드들의 수를 뺌 */
  /* facts = 주인 하나의 숫자(창구 personBoard — 놓인 페이지가 줌): 카드의 fact = 달마다의 값 · fee = 이번 달 수강료의 값(per 이 있으면 그 몫) · rows = 줄 목록 */
  let FM = null; const factOf = (c, r) => { if (ofHalls(c)) return r || !FM ? null : FM.sum[c.all] ?? null; const x = FM && FM.months.find((q) => q.month.slice(0, 7) === (r || term()).from.slice(0, 7)); if (c.rows) return FM && !r ? (FM[c.rows] || []).length : null; if (c.fact) return x && x[c.fact] != null ? x[c.fact] : null; const f = FM && FM.fee; return !f || r ? null : c.per ? (f[c.per] ? Math.round((f[c.fee] / f[c.per]) * 1000) / 10 : null) : f[c.fee]; };
  const isFact = (c) => !!(c.fact || c.fee || c.rows || c.all), tag = ([k, pre, unit], v) => (v == null || v === "" ? "" : (pre ? pre + " " : "") + (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v.slice(5).replace("-", ".") : typeof v === "number" ? v.toLocaleString("ko-KR") : v) + (unit || ""));
  function count(k, got, r, own) {
    const c = IS[k]; if (c && isFact(c)) return factOf(c, r); if (c && c.profit) return won(c, r); if (!c || (r && !c.on && !c.of)) return null; if (c.of) return (c.less || []).reduce((a, q) => { const b = count(q, got, r); return a == null || b == null ? null : a - b; }, count(c.of, got, r));
    const s = source(k, got, own); if (!s) return null; const month = condOf(c.on ? { col: c.on, from: (r || dates(c)).from, to: (r || dates(c)).to } : null); return calc(s.rows.filter((row) => month((q) => s.value(row, q))), s.c, s.value) || 0;
  }
  /* 그림 · 목록 머리에 넣을 줄: on 이 있으면 보는 달만(날짜로 나눈 그림은 달끼리 견주므로 모두) */
  const drawn = (c, s) => { const by = s.D.find((q) => q.key === c.by); if (!c.on || (by && by.time)) return s.rows; const hit = condOf({ col: c.on, ...dates(c) }); return s.rows.filter((row) => hit((q) => s.value(row, q))); };
  /* 달마다 견주는 선 여럿 */
  function trend(c, got) {
    const M = Array.from({ length: back(c) + 1 }, (_, i) => span("month", step("month", term().from, i - back(c)))), L = c.lines.map((name) => ({ name, n: M.map((r) => count(name, got, r)), say: (n) => (n == null ? "–" : n.toLocaleString("ko-KR") + ((IS[name] || {}).unit || "")) }));
    /* as [열, 값] = 선의 색은 그 상태의 색(원 · 배지와 같게) — 하나라도 없거나 겹치면 모두 정한 차례 */
    const own = c.lines.map((k) => { const [key, v] = (IS[k] || {}).as || [], q = v && got[IS[k].menu] && got[IS[k].menu].r.cols.find((x) => x.key === key), o = q && (val(q.opts) || []).find((x) => x.v === v); return o ? toneOf(o.c)[2] : null; });
    if (new Set(own.filter(Boolean)).size === L.length) L.forEach((x, i) => { x.c = own[i]; });
    const money = c.lines.some((k) => (IS[k] || {}).profit), tag = (r) => r.from.slice(0, 7).replace("-", ".");
    const inner = part && profit && c.lines.some((k) => (IS[k] || {}).inside);
    return !c.lines.every((k) => isFact(IS[k] || {})) && (money ? !PM || !PM.months : L.some((x) => x.n.includes(null))) ? null : lines(M.map((r, i) => (money ? { t: Number(tag(r).slice(5)) + "월", tip: tag(r), on: inner && L.some((x) => x.n[i] != null) } /* 자료 없는 달은 빈 자리(누를 것도 없음) */ : tag(r))), L);
  }
  const sorted = (R, x, S) => { const V = S.filter((q) => x.r.cols.some((c) => c.key === q[0])); return arrange(R, { sort: V, group: [], cols: Object.fromEntries(V.map(([key]) => [key, sortInfo(x.r.cols.find((c) => c.key === key))])), text: (row, key) => { const t = x.L.value(row, key); return t == null ? "" : Array.isArray(t) ? t.join(", ") : String(t); } }).rows; };
  /* 줄 · 캘린더 카드가 그릴 줄: 열둘 · 캘린더는 모두(칸이 알아서 줄임) */
  function listing(k, c, all, got = last) {   /* got = 지금까지 읽은 것 — 다 오기 전에 그리는 카드(partly)는 last 가 아직 없음 */
    const hit = condOf(isCal(c.t) ? IS[k].when : whenOf(IS[k]), ymd(new Date())), x = readAt(k, got), { L, r } = x, month = keepMonth(c, x), mine = sifted(k, x), v = extra(k), R0 = r.rows.filter((row) => hit((q) => L.value(row, q)) && month(row) && mine(row)), by = v.s ? null : order(L.value, c.sort), R = v.s ? sorted(R0, x, v.s) : R0; if (by) R.sort(by);
    return all || isCal(c.t) || v.g /* 묶음 머리의 수가 맞게 */ ? R : R.slice(0, MANY);
  }
  const factNum = (c) => { const v = factOf(c), x = FM.months.find((q) => q.month.slice(0, 7) === term().from.slice(0, 7)) || {}, was = c.fact && factOf(c, span("month", step("month", term().from, -1))), d = v != null && was != null ? Math.round((v - was) * 10) / 10 : null, won = (n) => n.toLocaleString("ko-KR");
    const base = c.of && v != null ? (c.of[1] ? won(x[c.of[1]] || 0) + c.of[2] + " 중 " + won(x[c.of[0]] || 0) + c.of[2] : c.of[0] + " " + won(x[c.of[0]] || 0) + c.of[2]) : c.per && v != null ? "청구 " + won(FM.fee[c.per]) + "원 중 " + won(FM.fee[c.fee]) + "원" : c.n && FM.fee ? "수강료 " + won(FM.fee[c.n]) + "건" : "", diff = d == null ? "" : d ? (d > 0 ? "▲\u00a0" : "▼\u00a0") + won(Math.abs(d)) + (c.unit === "%" ? "%p" : c.unit) : "지난달과 같음";
    return numBody(v == null ? "–" : won(v) + c.unit, { t: [base, diff].filter(Boolean).join(" · ") }); };
  const factSort = (c) => { const L = (FM[c.rows] || []).filter((x) => !c.in || x[c.in]).slice(), by = order((x, k) => x[k], c.sort); return by ? L.sort(by) : L; };
  /* 숫자 아래 덧글: 다른 카드의 수(휴강 1개 · 정원 160명 중) 또는 가장 이른 앞날 시각(다음 상담 15:00) */
  function noteOf(k, got) {
    const c = IS[k] || {}, n = c.note; if (!n) return null; if (n.of) { const v = count(n.of, got); return v == null ? null : { t: v || /중$/.test(n.unit || "") /* 정원 0명 중 */ ? n.pre + " " + v.toLocaleString("ko-KR") + (n.unit || "") : n.pre + " 없음" }; }
    const x = got[c.menu], col = x && x.r.cols.find((q) => q.key === n.next); if (!col) return null; const hit = condOf(c.when, NOW()), d = new Date(), at = NOW() + " " + d.toTimeString().slice(0, 5), L = x.r.rows.filter((row) => hit((q) => x.L.value(row, q))).map((row) => String(sayIn(x.L, col, row) || "").replace(/^(\d{4})\.(\d\d)\.(\d\d)(?:\([^)]*\))?/, "$1-$2-$3")).filter((t) => t >= at).sort();
    return { t: !L.length ? n.pre + " 없음" : n.pre + " " + (L[0].slice(0, 10) === NOW() ? L[0].slice(11) : L[0].slice(5).replace("-", ".")) };
  }
  /* 카드가 정한 상태(badge · due) · 막대(gauge) — 그 메뉴의 명세에 열만 빌려줌 */
  function dressed(c, L) {
    const F = {}, C = [], state = c.due ? "+due" : c.badge || "", hint = Object.assign({}, L.hint, state && { state }), show = (c.show || []).slice(); let paint = null;
    if (c.due) { const by = (row) => dueText(L.text(row, c.due), NOW()); F["+due"] = { value: (row) => (by(row) || {}).t || "" }; paint = by; C.push({ key: "+due", label: "청구일", input: "고르기", ro: true, opts: () => [...new Map(listing2(c).map(by).filter(Boolean).map((x) => [x.t, { v: x.t, t: x.t, c: x.c, dot: true }])).values()] }); show.push("+due"); }
    if (c.gauge) { const [a, b] = c.gauge; F["+gauge"] = { value: (row) => Number(L.value(row, a)) || 0 }; F["+word"] = { value: (row) => (L.value(row, a) || 0) + "/" + L.value(row, b) }; hint.state = ""; F["+rate"] = { value: (row) => { const t = Number(L.value(row, b)); return t ? (Number(L.value(row, a)) / t) * 100 : ""; } }; C.push({ key: "+gauge", label: "자리", input: "글", kind: "단위", rateAt: "+rate", wordAt: "+word", ro: true }, { key: "+word", label: "", input: "글", hidden: true, ro: true }, { key: "+rate", label: "", input: "글", hidden: true, ro: true }); show.push("+gauge"); }
    return { L: C.length || state ? lend(L, F, { hint, lent: C }) : L, show: c.show || C.length ? show : c.show };
  }
  const listing2 = (c) => (last && last[c.menu] ? last[c.menu].r.rows : []);
  const factRows = (c) => { const L = factSort(c); return L.length ? L.map((x) => { const V = c.in ? x[c.in] : x, u = c.rows === "late" && x.range && /\d$/.test(x.range) ? withUnit(x.range, x.unit || "") : null; return '<div class="ds-l pr" tabindex="0" role="button" data-open="srv:' + esc(x.id) + '" data-day="' + esc(x.date || x.on || "") + '">' + '<span class="ds-pm"><b>' + esc(x.name) + "</b><small>" + esc(c.show.map((q) => tag(q, q[0] === "range" && u ? u : V[q[0]])).filter(Boolean).join(" · ")) + "</small></span>" + (x.관id ? '<div class="ac-tag">' + hallTag(x.관id, x.관) + "</div>" : "") + "</div>"; }).join("") : '<div class="ds-no">보일 것이 없습니다</div>'; };
  /* 전체 현황의 카드: 숫자 = 합과 관마다 · 그림 = 관마다 한 색 · 관마다의 카드 */
  function allFace(k, i, b) {
    const c = cardOf(k), pic = isChart(c.t), wide = c.t === HALLS, inner = !FM ? "<span>" + SOON + "</span>" : wide ? hallCards(c, IS, FM, nameOf, (q) => !!IS[q] && !shut(q)) : pic ? allDraw(c, FM, part && profit && Array.isArray(c.all) && c.all.some((q) => (IS[q] || {}).inside)) : allNum(k, c, FM);
    return "<div" + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (wide ? " halls" : pic ? "" : " num" + numAt(b) + (c.warn && factOf(c) > 0 ? " warm" : "")) + '" data-card="' + esc(k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t' + (pic || wide ? "" : " nu-t") + '">' + esc(nameOf(k)) + "</span></div>" + (pic && FM ? '<div class="ds-u">' + esc(allUnder(c, FM)) + "</div>" : "") + '<div class="ds-b">' + inner + "</div>" + setBtn + "</div>";
  }
  /* 카드 하나가 잘못돼도 나머지 카드와 스크롤은 살아 있게 — 오류는 콘솔에 남김 */
  function face(q, i, got, b) {
    try { return faceOf(q, i, got, b); } catch (e) { console.error(e); return '<div data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(cardOf(q.k).h) + '" data-card="' + esc(q.k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t">' + esc(nameOf(q.k)) + '</span></div><div class="ds-b"><div class="ds-no">이 카드를 보이지 못했습니다</div></div>' + setBtn + "</div>"; }
  }
  function faceOf(q, i, got, b) {
    if (isSec(q)) return secHead(i, q.s, q.n); if (ofHalls(IS[q.k])) return allFace(q.k, i, b); if (isFact(IS[q.k] || {})) { const k = q.k, c = cardOf(k), list = isView(c.t); return "<div" + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (list ? "" : " num" + numAt(b) + (IS[k].hot && factOf(c) > 0 ? " hot" : "")) + (list ? (b.tall ? " tall" : " all") + (c.rows === "halls" ? " low" : "") : "") + '" data-card="' + esc(k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t' + (list ? "" : " nu-t") + '">' + esc(nameOf(k)) + "</span></div>" + (list && FM && c.rows !== "halls" ? '<div class="ds-u">' + (FM[c.rows] || []).length + (["students", "asks"].includes(c.rows) ? "명" : c.rows === "classes" ? "개" : "건") + "</div>" : "") + '<div class="ds-b' + (c.t === "표" ? " rows" : "") + '">' + (!list ? factNum(c) : c.t === "표" && (FM[c.rows] || []).length ? '<div data-part="' + i + '" data-sig="' + esc(JSON.stringify([c.t, c.rows, body.clientWidth])) + '"></div>' : factRows(c)) + "</div>" + (b.tall && list ? '<button type="button" class="ds-m all" data-pg="card" data-k="' + esc(k) + '">더 보기 ›</button>' : "") + setBtn + "</div>"; }
    const k = q.k, c = cardOf(k), lone = b.join || b.tail ? false : !i, s = source(k, got, true), n = c.t === "숫자" ? count(k, got, null, true) : null, memo = noteOf(k, got), all = c.per && count(c.per, got), many = c.lines && trend(c, got), view = isView(c.t), chart = isSplit(c.t) || view, ok = c.lines ? !!many : chart ? !!s : n != null && all !== null, num = c.t === "숫자", key = ' data-pg="card" data-k="' + esc(k) + '"';
    const inner = !ok ? "<span>" + SOON + "</span>" : many || (view ? (listing(k, c, false, got).length || isCal(c.t) ? '<div data-part="' + i + '" data-sig="' + esc(JSON.stringify([c.t, c.menu, c.t === "표" ? body.clientWidth : 0, (shift(k) || {}).day, (shift(k) || {}).wait])) + '"></div>' : s.F.none) : chart ? s.F.chart(c, isBoard(c.t) ? listing(k, c, true, got) /* 카드의 정렬대로 */ : drawn(c, s)) : c.per ? numBody(all ? percent(n / all) : "–", { t: all.toLocaleString("ko-KR") + (c.unit || "") + " 중 " + n.toLocaleString("ko-KR") + (c.unit || "") }, lone) : memo ? numBody(n.toLocaleString("ko-KR") + (c.unit || ""), memo, lone) : s && c.on && s.whole && !nowSpan(c.term, NOW()) ? s.F.number(c, s.rows, lone ? 0 : 1) : numBody(n.toLocaleString("ko-KR") + (c.unit || ""), s && c.sum ? { t: s.F.under(Object.assign({}, c, { t: "선" }), s.rows.filter((row) => Number(String(s.value(row, c.sum) || 0).replace(/,/g, "")))) /* 그 금액이 있는 줄만 — 결제 금액 아래에 안 낸 사람까지 세지 않게 */ } : null, lone));
    return "<div" + (num && ok && s ? ' role="button" tabindex="0"' + key : "") + ' data-i="' + i + '" class="ds-c h' + HEIGHTS.indexOf(c.h) + (isCal(c.t) ? " cal" : b.tall ? " tall" : "") + (c.all ? " all" : "") + (num ? " num" + numAt(b) + ((IS[k] || {}).hot && n > 0 ? " hot" : "") : "") + '" data-card="' + esc(k) + '" style="--w:' + b.span + '"><div class="ds-h"><span class="ds-t' + (num ? " nu-t" : "") + '">' + esc(nameOf(k)) + "</span>" + calNav(k, c) + "</div>" +
      (chart && ok ? '<div class="ds-u">' + esc(many ? "최근 " + (back(c) + 1) + "달" : s.F.under(Object.assign({}, c, { sort: isRows(c.t) && c.sort ? [c.sort] : null }), chart ? drawn(c, s) : s.rows) + (sifts(k) ? " · 필터 " + sifts(k) + "개" : "")) + "</div>" : "") + '<div class="ds-b' + (view && ok && inner !== s.F.none /* 빈 카드의 글은 가운데 */ ? " rows" : "") + '">' + inner + "</div>" + (chart && ok && !many && !(FM && FM.places) /* 전체 관에는 갈 한 메뉴가 없음 */ ? '<button type="button" class="ds-m all"' + key + ">더 보기 ›</button>" : "") + setBtn + "</div>";
  }
  /* 그 메뉴를 어느 달부터 읽을까: 선 여럿 = 그 몇 달 · 올해 = 1월 · 그 밖 = 보는 달. 카드가 가리키는 카드(of · less · per · lines)까지 따라감 */
  const reach = (k) => { const c = IS[k] || {}; return [k].concat(...[c.of, c.per].concat(c.less || [], c.lines || [], (c.note || {}).of || []).filter((q) => q && q !== k).map(reach)); };
  const need = (key) => union(list().flatMap(({ k }) => { const c = IS[k] || {}, E = { term: term(), year: year(), today: NOW() }; return reach(k).filter((q) => (IS[q] || {}).menu === key && !IS[q].profit /* 손익은 서버가 셈 — 그 메뉴의 줄을 여러 달 읽지 않음 */).map((q) => (c.lines ? { from: step("month", term().from, -back(c)), to: term().to } : needOf(IS[q], E, now.day))); })) || term();
  let last = null, parts = [], html = "", from = null; const clear = () => { parts.forEach((x) => x.v.destroy()); parts = []; html = ""; };
  /* 글이 같으면 다시 그리지 않고 꽂은 보기만 자리에 맞춤(폭이 바뀔 때마다 다시 꽂지 않게) */
  const show = (h) => { if (h === html && from === last && parts.length) return parts.forEach((x) => x.v.redraw()); clear(); put(body, h); html = h; from = last; plug(); };
  const plug = () => {
    body.querySelectorAll("[data-part][data-sig]").forEach((el) => { const i = +el.dataset.part, k = list()[i].k, c = cardOf(k), v = extra(k), put1 = (x) => parts.push({ i, v: cardBoard(el, c.t, Object.assign({ only: !!v.h, days: v.d, group: v.g ? { by: v.g, rank: v.gr } : null, day: () => dayIn(k), title: c.title, wide: c.w, open: (row) => goRow(k, row) }, x)) }); el.removeAttribute("data-part"); el.removeAttribute("data-sig");
      if (isFact(IS[k] || {})) { const T = factList(factSort(c).slice(0, MANY), c.cols); return put1({ L: T.L, cols: T.cols, rows: T.rows, show: c.cols.slice(1).map((q) => q[0]) }); }
      if ((shift(k) || {}).wait) { el.innerHTML = waitBox({ mode: c.t, cols: [], day: dayIn(k) }); return; }
      const { L, r } = readAt(k); put1(Object.assign({ cols: r.cols, rows: listing(k, c), look: c.look }, dressed(c, L))); }); };
  /* 캘린더 카드는 저마다 기간을 넘김(대표 270101): 다른 카드의 숫자가 따라 움직이지 않게 그 카드만의 명세로 따로 읽음. SH = 카드 → { day 보는 날, at 메뉴와 보기, x 읽은 것, from · to 읽은 기간 } · 위의 달을 넘기면 모두 처음으로 */
  const SH = new Map(), sigOf = (c) => c.menu + "|" + c.t, unitAt = (c) => (c.t !== "주간" ? "month" : extra(c.name).d === 1 ? "day" : "week"), shift = (k) => { const s = SH.get(k); return s && s.at === sigOf(IS[k] || {}) ? s : null; };
  const readAt = (k, got = last) => { const s = shift(k); return (s && s.x) || got[IS[k].menu]; }, dayIn = (k) => (shift(k) || { day: dayFor(cardOf(k)) }).day;
  const calNav = (k, c) => { const x = last && last[c.menu]; if (!isCal(c.t) || !x || x.L.free) return ""; const r = span(unitAt(c), dayIn(k)), t = NOW(); return spanMini({ name: nameOf(k), at: k, unit: unitAt(c), label: r.label, now: r.from <= t && t <= r.to }); };
  /* 그 명세가 이 기간을 읽게 함(한 해를 넘거나 하루씩 읽는 메뉴는 기간을 넓힘) → 넓혔는가 */
  const aim = (L, want, at, base) => { L.span.go(at); const has = L.span.now(), wide = want.from < base.from || want.to > base.to; if (want.from < has.from || want.to > has.to || (wide && L.span.unit === "day")) L.span.wide(want.from, want.to); return wide; };
  async function fetchAt(k) {
    const s = shift(k); if (!s) return; const c = cardOf(k), L = listOf(c.menu, "|" + k), base = span("month", s.day); if (!L || !L.span) { s.x = null; s.wait = false; return; }
    const want = needOf({ t: c.t }, { term: base, year: base, today: NOW() }, s.day), no = (s.no = (s.no || 0) + 1); aim(L, want, s.day, base); const r = await L.load().catch(() => ({ ok: false })); if (dead || shift(k) !== s || s.no !== no) return;
    s.wait = false; if (!r.ok) { SH.delete(k); return env.notice("일정을 읽지 못했습니다" + (r.why ? " · " + r.why : "")); } s.x = { L, r }; s.from = want.from; s.to = want.to;
  }
  async function turnAt(k, n) {
    if (!last) return; const c = cardOf(k), u = unitAt(c), day = n ? step(u, dayIn(k), n) : NOW(), r = span(u, day), home = span(u, dayFor(c)); if (r.from === home.from) { SH.delete(k); return draw(); }
    const was = shift(k), s = { day, at: sigOf(c), x: was && was.x, from: was && was.from, to: was && was.to }; SH.set(k, s); if (!last[c.menu].L.span || (s.x && s.from <= r.from && s.to >= r.to)) return draw();
    s.x = null; s.wait = true; draw(); await fetchAt(k); if (!dead) draw();
  }
  const draw = () => { syncIs(); note(); now.draft = moved() ? { look, grid, off, ed } : null;   /* 저장 전 구성 — 달을 넘겨 다시 그려도 남게 */ if (!last) return; const L9 = list(), L0 = L9.filter((x, i, L) => !hush(x, i, L)), small = body.clientWidth && body.clientWidth < N["대시보드-좁음"], cols = small ? 2 : grid; CP.close(); show('<div class="ds sum' + (small ? " nar" : "") + '"><div class="ds-in">' + (nav && m.nav === "month" ? '<div class="ds-end">' + spanNav({ unit: "month", label: term().label }) + "</div>" : "") + (moved() && !ed ? '<div class="ds-end">' + toolRow({ dirty: true, chips: [], was: {}, on: {}, only: [] }) + "</div>" : "") + ((L, B) => L.map((x, i) => face(x, L9.indexOf(x), last, B[i])).join(""))(L0, (BANDS = band(L0.map((x) => { if (isSec(x)) return { t: SEC }; return cardOf(x.k); }), cols).map((b) => (small ? Object.assign(b, { slim: true }) : b)))) +
    '<div class="ds-end ds-new">' + (MENUS().length ? addBtn("카드 추가", "new") : "") + addBtn("구역 추가", "sec") + spare().map((k) => addBtn(k)).join("") + (look ? addBtn("처음 구성으로", "first", false) : "") + "</div></div></div>"); };
  /* 카드 하나만 다시 그림 — 열어 둔 설정 판은 그대로 */
  let BANDS = [];
  function renew(i) {
    const el = body.querySelector('.ds-c[data-i="' + i + '"]'), L9 = list(), at = L9.filter((x, n, L) => !hush(x, n, L)).indexOf(L9[i]); if (!el || at < 0) return; const t = document.createElement("template"); t.innerHTML = face(L9[i], i, last, BANDS[at]); const fresh = t.content.firstElementChild, set = el.querySelector(":scope>.ds-set");
    parts = parts.filter((p) => p.i !== i || (p.v.destroy(), false)); [...el.children].forEach((x) => { if (x !== set) x.remove(); }); [...fresh.children].forEach((x) => { if (!x.matches(".ds-set")) set.before(x); }); el.className = fresh.className; html = ""; plug();
  }
  /* 카드 설정 판(대시보드와 같은 것): 차트면 종류 · 폭 · 높이 · 차례 · 빼기. 뺀 카드는 격자 끝의 단추로 다시 넣음 */
  const CP = cardPop(body, { at: (i) => body.querySelector('[data-i="' + i + '"]>.ds-set'), now: (p) => { pop = p; }, panel: () => panel(), busy: () => (FP && FP.inner()) || (!!pop.name && pop.name.view().mode === "edit"), leave: (t) => { if (FP) FP.leave(t); }, shut: (p) => { if (FP) { FP.destroy(); FP = null; } if (p.name) p.name.destroy(); if (late) { late = false; queueMicrotask(() => { if (!dead && !pop) draw(); }); } }, back: () => { if (FP && FP.back()) return true; if (!pop.at) return false; if (pop.pick != null) pop.pick = null; else pop.at = null; panel(); return true; } });
  const feet = () => { const L = list(), i = pop.i; return foot(!!hop(L, i, -1, isSec), !!hop(L, i, 1, isSec), isSec(L[i]) ? SEC : "카드"); };
  /* 이름 칸: 제자리에서 바꾸고 판을 닫을 때 다시 그림 — 이어서 누른 단추가 사라지지 않게 */
  const nameRow = '<div class="vp-slot"><span>이름</span><span class="ds-nm"></span></div>', nameIn = (o, put1, el) => { const at = pop.i; pop.name = inputOf({}).open(pop.host.querySelector(".ds-nm"), o, (f) => { if (f.t !== "save") return; look = list().map((q, n) => (n === at ? Object.assign({}, q, put1(f.v)) : q)); late = true; const e = body.querySelector(el(at)); if (e) e.textContent = f.v || o.ph; note(); }); };
  /* 기본 도구 — 메뉴의 보기 설정과 같은 판(정렬 · 그룹화 · 보이기 · 숨기기 · 필터). 고르면 그 카드에 바로 보임. 여러 메뉴의 수를 모은 카드 · 서버가 센 카드에는 없음 */
  let FP = null; const toolIn = (k) => { const c = IS[k] || {}, x = last && last[c.menu]; return x && x.r.ok && !isFact(c) && !c.of && !c.per && !c.lines && !c.profit ? x : null; };
  const WEEKS = [[7, "7일"], [5, "5일(평일)"], [1, "1일"]], daysOf = (t) => (t === "주간" ? WEEKS : WEEKS.slice(0, 2));
  const setV = (d) => { const i = pop.i; look = list().map((q, n) => { if (n !== i) return q; const v = Object.fromEntries(Object.entries(Object.assign({}, q.v, d)).filter(([, x]) => x != null)), z = Object.assign({}, q, { v }); if (!Object.keys(v).length) delete z.v; return z; }); renew(i); note(); };
  const TOOLS = ["filter", "sort", "hide", "group", "days"], groupable = (t) => ["표", "목록", "카드", "갤러리"].includes(t), nameIn2 = (x, key) => (x.r.cols.find((c) => c.key === key) || { label: key }).label, named = (x) => x.r.cols.filter((c) => c.label && !c.hidden && !c.extra && !c.act);
  const nowShown = (k, x) => { const c = cardOf(k); return shownIn(x.L, c.t, x.r.cols, { title: c.title, show: c.show, wide: c.w }); };
  function toolLines(k, c) {
    const x = toolIn(k), v = extra(k); if (!x) return ""; const S = v.s || (c.sort ? [c.sort] : []), rows = isRows(c.t), h = rows ? nowShown(k, x) : [];
    return slotLine("필터", sifts(k) ? sifts(k) + "개" : "없음", "filter") + (rows || isBoard(c.t) ? slotLine("정렬", S.length ? S.map((q) => nameIn2(x, q[0])).join(" · ") : "기본 순서", "sort") : "") + (rows ? slotLine("보이기 · 숨기기", h.length ? h.length + "개 보임" : "이름만", "hide") : "") + (groupable(c.t) ? slotLine("그룹화", v.g ? nameIn2(x, v.g) : "없음", "group") : "") + (isCal(c.t) && !x.L.free ? slotLine("보이는 요일", daysOf(c.t).find((q) => q[0] === (v.d || 7))[1], "days") : "");
  }
  function toolPanel(k) {
    const c = cardOf(k), x = toolIn(k), v = extra(k), at = pop.at, one = (q) => ({ key: q.key, label: q.label }); if (FP) { FP.destroy(); FP = null; }
    if (at === "filter") { pop.host.innerHTML = ""; FP = filterPop(pop.host, { chips: false, cols: () => named(x).filter((q) => kindOf(q)), note: () => "", get: () => (extra(k).f ? byIds(extra(k).f, optsIn(x)) : NO_RULE), set: (f) => setV({ f: f && f.rules.length ? pinIds(f, optsIn(x)) : null }), close: () => { FP.destroy(); FP = null; pop.at = null; panel(); CP.inView(); } }); return; }
    const S = v.s || (c.sort ? [c.sort.slice(0, 2)] : []), on = at === "hide" ? nowShown(k, x) : [], can = at === "hide" ? showable(x.r.cols, c.title) : [], lead = x.r.cols.find((q) => q.key === c.title) || x.r.cols.find((q) => q.lead === true) || x.r.cols[0];
    const h = at === "sort" ? sortPop({ pick: pop.pick != null, rows: S.map(([key, dir]) => ({ label: nameIn2(x, key), dir: dir || "asc" })), cols: named(x).filter((q) => q.input !== "파일" && !S.some((y, n) => y[0] === q.key && n !== pop.pick)).map(one), max: SORT_MAX })
      : at === "group" ? groupPop({ rank: v.gr || "asc", cur: [v.g].filter(Boolean), max: 1, cols: named(x).filter(canGroup).map(one) })
      : at === "hide" ? hidePop({ rows: [{ key: lead.key, label: lead.label, on: true, fixed: true }].concat(on.map((key) => can.find((q) => q.key === key)), can.filter((q) => !on.includes(q.key))).filter(Boolean).map((q) => Object.assign({ on: on.includes(q.key) }, q.fixed ? q : one(q))) })
      : vpPick("보이는 요일", "보이는 요일", daysOf(c.t).map(([key, label]) => ({ key: String(key), label })), "days");
    const y = pop.host.firstChild ? pop.host.firstChild.scrollTop : 0; pop.host.innerHTML = popCard('<button type="button" class="vp-fb ds-bk" data-ds="back">' + icon("left", 14, 2) + "카드 설정</button>" + h); pop.host.firstChild.scrollTop = y;
  }
  const NO_RULE = { any: false, rules: [] };
  /* 판 안의 누름 — 이름은 메뉴의 보기 설정과 같음 */
  function toolPick(act, el) {
    const k = list()[pop.i].k, c = cardOf(k), x = toolIn(k), v = extra(k), key = el.dataset.k, i = +el.dataset.i, S = (v.s || (c.sort ? [[c.sort[0], c.sort[1] || "asc"]] : [])).map((q) => q.slice()), shown = isRows(c.t) ? nowShown(k, x) : [], sortSet = (L) => setV({ s: L.length ? L : null }), max = roomFor(c.t, c.w);
    const F = { sortadd: () => { pop.pick = S.length; }, sortcol: () => { pop.pick = i; }, sortdir: () => { S[i][1] = S[i][1] === "desc" ? "asc" : "desc"; sortSet(S); }, sortdel: () => sortSet(S.filter((_, n) => n !== i)), sortclear: () => sortSet([]), sortpick: () => { const n = pop.pick; pop.pick = null; S[n] = [key, S[n] ? S[n][1] : "asc"]; sortSet(S); },
      group: () => setV(key && key !== v.g ? { g: key } : { g: null, gr: null }), rank: () => setV({ gr: key === "asc" ? null : key }), showall: () => setV({ h: showable(x.r.cols, c.title).map((q) => q.key).slice(0, max) }), hideall: () => setV({ h: [] }), days: () => { SH.delete(k); pop.at = null; setV({ d: +key === 7 ? null : +key }); },
      eye: () => { if (shown.includes(key)) return setV({ h: shown.filter((q) => q !== key) }); if (shown.length >= max) return env.notice("이 카드에는 " + max + "개까지 보입니다 · 하나를 숨기고 선택해 주세요"); setV({ h: shown.concat(key) }); } }[act];
    if (F) { F(); panel(); CP.inView(); }
  }
  function panel() { const x = list()[pop.i]; if (TOOLS.includes(pop.at)) { if (pop.name) { pop.name.destroy(); pop.name = null; } return toolPanel(x.k); } if (pop.name) { pop.name.destroy(); pop.name = null; } if (isSec(x)) { pop.host.innerHTML = popCard(nameRow + feet()); return nameIn({ v: x.s, label: "구역 이름", ph: SEC }, (v) => ({ s: v || SEC }), (n) => '.ds-sec[data-i="' + n + '"]>b'); } const c = cardOf(x.k), raw = IS[x.k] || {}, by = splitBy({ menu: raw.menu, t: c.t }), P = { kind: ["레이아웃", LAY.filter((k) => (isCal(k) ? datedAt(raw.menu) : !isSplit(k) || splitBy({ menu: raw.menu, t: k }).length)).map((k) => ({ key: k, label: layName(k) }))], db: ["데이터베이스", MENUS()], by: ["기준", by.map((q) => ({ key: q.key, label: q.label }))] }[pop.at];
    pop.host.innerHTML = popCard(P ? vpPick(P[0], P[0], P[1], "set") : nameRow + (MENUS().length ? slotLine("데이터베이스", raw.menu ? menuName(raw.menu) : "여러 메뉴를 셈", "db") : "") + (isFact(raw) || (raw.lines || []).some((q) => isFact(IS[q] || {})) ? "" : slotLine("레이아웃", layName(c.t), "kind")) + (isSplit(c.t) && raw.menu && by.length ? slotLine("기준", (by.find((q) => q.key === raw.by) || { label: "고르기" }).label, "by") : "") + toolLines(x.k, c) + (c.t === HALLS ? "" : sizes(c)) + feet()); if (!P) nameIn({ v: x.n || "", label: "카드 이름", ph: autoName(x.k) }, (v) => ({ n: v || undefined }), (n) => '.ds-c[data-i="' + n + '"] .ds-t'); }
  /* 카드의 데이터베이스 · 레이아웃 · 기준을 바꿈 — 메뉴 구성의 카드도 바꾸면 그 줄에 c 가 생김. 데이터베이스를 바꾸면 앞 메뉴의 조건 · 셈은 버림. 그림의 기준이 없으면 나눌 수 있는 첫 열 */
  const KEEP = ["menu", "when", "on", "sum", "unit", "show", "sort", "by", "term"];
  function change(d) { const at = pop.i, x = list()[at], o = IS[x.k] || {}; let c = Object.assign({ t: cardOf(x.k).t }, x.c || Object.fromEntries(KEEP.filter((q) => o[q] != null).map((q) => [q, o[q]])));
    if (d.menu && d.menu !== c.menu) c = { menu: d.menu, t: c.t }; else Object.assign(c, d); if (!c.menu) c.menu = d.menu || (MENUS()[0] || {}).key; if (!c.menu) return; if (!isSplit(c.t)) delete c.by; if (c.t !== "숫자") delete c.sum;
    const fresh = !last || !last[c.menu]; fill(c); turn(list().map((q, n) => (n === at ? Object.assign({ k: q.k, c }, q.n ? { n: q.n } : {}, q.w || o.w ? { w: q.w || o.w } : {}, q.h || o.h ? { h: q.h || o.h } : {} /* 처음 구성의 크기도 그대로 */, q.v && !d.menu ? { v: q.v } : {}) : q)), at); if (fresh) load().then(() => { if (!dead && !pop && body.querySelector('.ds-c[data-i="' + at + '"]')) CP.open(at); }); }
  const fill = (c) => { if (isSplit(c.t) && !splitBy(c).some((q) => q.key === c.by)) { const q = splitBy(c)[0]; if (q) c.by = q.key; } };
  const turn = (L, i) => { late = false; CP.close(); look = L; draw(); if (i != null) CP.open(i); }, patch = (x) => turn(list().map((q, n) => (n === pop.i ? Object.assign({}, q, x) : q)), pop.i);
  const base = () => (Object.values(IS0).find((c) => c.menu && !c.aid && MENUS().some((x) => x.key === c.menu)) || {}).menu || (MENUS()[0] || {}).key;
  const ACT = { back: () => { pop.at = pop.pick = null; panel(); CP.inView(); }, new: () => { const L = list().concat({ k: "카드-" + Date.now().toString(36), c: { menu: base(), t: "숫자" } }); turn(L, L.length - 1); }, set: (b) => CP.open(+b.closest("[data-i]").dataset.i), wide: (b) => patch({ w: +b.dataset.k }), tall: (b) => patch({ h: b.dataset.k }), kind: (b) => patch({ t: b.dataset.k }), sec: () => { const L = list().concat({ k: SEC + "-" + Date.now().toString(36), s: "새 구역" }); turn(L, L.length - 1); }, move: (b) => { const r = hop(list(), pop.i, +b.dataset.k, isSec); turn(r.L, r.at); },
    del: () => turn(list().filter((q, n) => n !== pop.i)), add: (b) => turn(list().concat({ k: b.dataset.k })), first: () => turn(null) };
  /* 저장 · 취소 · 되돌리기(대표 261231): 고친 구성은 편집 모드에서 모았다가 하단 바의 [저장]에 한 번에 — [취소]는 편집을 시작한 때로, Ctrl+Z 는 한 걸음씩 */
  let ed = MODE.on(), cur = null, base0 = null; const was = [], next = [], state = () => JSON.stringify({ look, grid, off });
  function note() { const v = state(); if (cur === null || v === cur) return; was.push(cur); next.length = 0; cur = v; tellSteps(); }
  const tellSteps = () => { if (told) told(); if (ed) MODE.touch(); }, dirty = () => ed && base0 !== null && state() !== base0;
  function turnTo(v) { const o = off; ({ look, grid, off } = JSON.parse(v)); cur = v; late = false; CP.close(); if (o !== off && navTold) navTold(); draw(); if (last && Object.values(IS).some((c) => c.menu && !last[c.menu])) load(); tellSteps(); }
  function backTo(k) { const [from, to] = k === "was" ? [was, next] : [next, was]; if (!from.length) return false; to.push(cur); turnTo(from.pop()); return true; }
  const join = MODE.join({ count: () => (dirty() ? Math.max(1, was.length) : 0), save: async () => { if (dirty()) await save(); was.length = next.length = 0; }, drop: () => { if (dirty()) turnTo(base0); was.length = next.length = 0; } });
  const watch = MODE.watch(() => { if (dead || ed === MODE.on()) return; ed = MODE.on(); was.length = next.length = 0; base0 = ed ? state() : null; CP.close(); draw(); if (told) told(); });
  const unkey = undoKeys(body, backTo), FT = fit(body);
  function save() { if (!env.prefs || !moved()) return; const v = JSON.stringify(look), g = grid, f = off; return env.prefs.set(prefAt, Object.assign({ cards: look }, g === 3 ? { grid: 3 } : {}, f ? { nav: "0" } : {})).then((r) => { if (dead) return; if (!r.ok) return env.notice(r.why); kept = v; grid0 = g; off0 = f; draw(); env.notice("설정 저장"); }, () => env.notice("저장하지 못했어요 · 인터넷 연결을 확인해 주세요")); }
  function reset() { look = JSON.parse(kept); grid = grid0; if (off !== off0) { off = off0; if (navTold) navTold(); } CP.close(); draw(); env.notice("설정 초기화"); }
  const ready = env.prefs ? env.prefs.get(prefAt).catch(() => null).then((v) => { if (dead) return; look = tidy(v); kept = JSON.stringify(look); grid = grid0 = gridOf(v && v.grid); off = off0 = !!v && v.nav === "0"; base0 = ed ? state() : null; if (now.draft && (!now.draft.ed || ed)) ({ look, grid, off } = now.draft); cur = state(); if (off && navTold) navTold(); }) : Promise.resolve().then(() => { cur = state(); base0 = ed ? cur : null; });
  /* 첫 그림: 답이 온 숫자 · 그림 카드부터 뼈대 자리에 놓음(목록 · 캘린더 카드와 누르기는 다 온 뒤 draw 가) */
  const has = (k, got) => !isView(cardOf(k).t) && reach(k).every((q) => { const c = IS[q] || {}; return ofHalls(c) || isFact(c) ? !!FM : c.profit ? !!PM : !c.menu || !!(got[c.menu] && got[c.menu].r.ok); });
  function partly(got) {
    const L9 = list(), L0 = L9.filter((x, i, L) => !hush(x, i, L)), E = body.querySelectorAll(".wt .ds-in>*"), small = body.clientWidth && body.clientWidth < N["대시보드-좁음"]; if (last || ed || E.length !== L0.length) return;
    const B = band(L0.map((x) => (isSec(x) ? { t: SEC } : cardOf(x.k))), small ? 2 : grid); body.firstChild.inert = true;
    L0.forEach((x, i) => { if (isSec(x) || E[i].dataset.card || !has(x.k, got)) return; const t = document.createElement("template"); t.innerHTML = face(x, L9.indexOf(x), got, small ? Object.assign(B[i], { slim: true }) : B[i]); E[i].replaceWith(t.content.firstElementChild); });
  }
  async function load() {
    syncIs(); const n = ++seq, keys = [...new Set(Object.values(IS).map((c) => c.menu))].filter(Boolean), got = {}; if (!body.firstChild) body.innerHTML = waitCards(list().filter((x, i, L) => !hush(x, i, L)).map((x) => (isSec(x) ? { sec: x.s, note: x.n } : Object.assign({}, cardOf(x.k), { label: nameOf(x.k) }))), body.clientWidth && body.clientWidth < N["대시보드-좁음"] ? 2 : grid); const asked = facts && Object.values(IS).some(isFact) ? facts(now.day) : null, won1 = profit && Object.keys(IS).some(isMoney) ? profit(step("month", term().from, -Math.max(0, ...Object.values(IS).filter((c) => c.lines).map(back))).slice(0, 7), term().from.slice(0, 7)).catch(() => null) : null;   /* 서버가 세는 값은 목록과 함께 물음 */
    const soon = (f) => { if (!dead && n === seq && !last) { f(); partly(got); } }; if (!last) { FM = PM = null; if (asked) asked.then((r) => soon(() => { if (r && r.ok) FM = r; })); if (won1) won1.then((p) => soon(() => { PM = p && p.ok ? p : { no: !!p }; })); }
    await Promise.all(keys.map(async (key) => { const L = listOf && listOf(key); let wide = false; if (!L || !L.load) return; if (L.span) wide = aim(L, need(key), now.day, term());
      const r = await L.load().catch(() => ({ ok: false })); if (L.span && n === seq) L.span.go(now.day); got[key] = { L, r, wide }; soon(() => {}); })); if (dead || n !== seq) return;
    if (asked) { const r = await asked; if (dead || n !== seq) return; FM = r && r.ok ? r : null; if (!FM) got.facts = { r: { ok: false, why: (r && r.why) || "" } }; }
    if (won1) { const p = await won1; if (dead || n !== seq) return; PM = p && p.ok ? p : { no: !!p }; }
    const bad = Object.values(got).find((x) => !x.r.ok); if (bad) { last = null; clear(); body.innerHTML = '<div role="status">' + stateBox({ icon: "info", title: "숫자를 읽지 못했습니다", sub: bad.r.why, act: { do: "again", label: "다시 읽기" } }) + "</div>"; return; }
    last = got; (look || []).forEach((x) => { if (x.c) fill(x.c); }); draw(); const S = [...SH.keys()].filter(shift); if (S.length) { await Promise.all(S.map(fetchAt)); if (!dead && n === seq) draw(); }
  }
  const move = (day) => { now.day = day; SH.clear(); load(); };
  const open = (c, label, when, k) => { const t = NOW(), s = k && shift(k), same = (!c.go || c.go === c.menu) && !(last && last[c.menu] && last[c.menu].L.away); env.go({ key: c.go || c.menu, row: null, tab: "", day: s ? s.day : nowSpan(c.term, t) || (term().from <= t && t <= term().to) ? t : now.day, only: when && same /* 다른 메뉴로 보내면 그 메뉴의 열이 아니라 조건은 두고 감 */ ? { label, when } : null }); };
  /* 원 조각 · 막대 하나를 누름 = 그 값의 줄만(날짜로 나눈 것이면 그 달) */
  const items = (key, R, c) => { const { L, r } = last[key], at = (q, row) => { const col = r.cols.find((x) => x.key === q); return col ? sayIn(L, col, row) : ""; };   /* 줄의 첫 글은 카드의 목록과 같은 말(title), 보일 정보를 안 정한 카드는 보조창 둘째 줄(누구의 · 무엇)을 같이 */
    return R.map((row) => { const t = (c.title && at(c.title, row)) || L.rowTitle(row); return { id: row, t, s: (c.show ? c.show.map((q) => at(q, row)) : L.rowSubs ? L.rowSubs(row).map((x) => x.label) : []).filter((x) => x && x !== t).join(" · ") }; }); };
  const piece = (el) => { const k = el.closest("[data-card]").dataset.card, c = IS[k], s = source(k, last, true), p = pieceOf(s.D.find((q) => q.key === c.by), el.dataset.v); if (!part) return open(c, p.label, withSift(k, c.when ? { and: [].concat(c.when, p.when) } : p.when));
    const hit = condOf(p.when, ymd(new Date())), R = drawn(cardOf(k), s).filter((row) => hit((q) => s.value(row, q))); part({ title: nameOf(k) + " · " + p.label, key: c.menu, groups: [{ name: p.label, rows: items(c.menu, R, c) }] }); };
  /* 달마다의 선: 점 하나 = 그 달 그 선의 줄 · 점 밖의 그 달 자리 = 그 달의 선 모두 */
  /* 서버가 셈한 금액의 점(매출 · 비용 · 손익 — 대표 270102): 그 달의 내역을 그때 읽음. 더하면 점의 금액 · 손익 = 매출과 비용을 함께, 맨 위에 손익 */
  let asks = 0;
  async function inside(k, M, names) {
    const n = ++asks, mo = M.from.slice(0, 7), r = await profit(mo, mo, mo).catch(() => null); if (dead || n !== asks) return; const D = r && r.ok && r.detail; if (!D) return void (env.notice && env.notice((r && r.why) || "내역을 읽지 못했습니다"));
    const won = (x) => x.toLocaleString("ko-KR") + "원", both = names.find((q) => (IS[q].inside || {}).of), hall = (id) => (r.branches.find((b) => b.id === id) || {}).name, when = (d) => Number(d.slice(5, 7)) + "월 " + Number(d.slice(8, 10)) + "일";
    const G = (both ? IS[both].inside.of : names).map((name) => { const I = IS[name].inside, L = D[I.list]; return { name, sum: won(L.reduce((a, x) => a + x.amount, 0)), rows: L.map((x) => ({ id: "srv:" + x.id, t: x.name, s: [r.all ? hall(x.branch) : "", x.note, when(x.on)].filter(Boolean).join(" · "), c: won(x.amount), key: I.go[x.what] || "", day: x.day, branch: r.all ? x.branch : undefined })) }; });
    part({ title: nameOf(k) + " · " + M.label, key: "", groups: (both ? [{ name: both, sum: won(D.head.profit || 0), rows: [] }] : []).concat(G) });
  }
  const dot = (el, one) => { const k = el.closest("[data-card]").dataset.card, c = cardOf(k), all = Array.isArray(c.all) ? c.all : c.lines /* 전체 현황 = 모든 관의 합 */, M = span("month", all === c.all ? FM.months[+el.dataset.mo].month.slice(0, 7) + "-01" : step("month", term().from, +el.dataset.mo - back(c))), names = one ? [all[+one.dataset.s]] : all; if (profit && names.some((q) => (IS[q] || {}).inside)) return inside(k, M, names);
    const G = names.map((name) => { const q = IS[name], s = q && q.menu && q.on && source(name, last); if (!s) return null; const hit = condOf({ col: q.on, from: M.from, to: M.to }), R = s.rows.filter((row) => hit((x) => s.value(row, x))); return { name, key: q.menu, rows: items(q.menu, R, q).map((x) => Object.assign(x, { key: q.menu })) }; }).filter(Boolean);
    if (G.length) part({ title: nameOf(k) + " · " + M.label, key: G[0].key, groups: G }); };
  /* 이어진 값을 누른 것과 같음 — 그 메뉴에서 그 줄의 보조창 */
  const goRow = (k, id) => { if (ed) return; const c = IS[k], L = c.menu && last[c.menu] && readAt(k).L; if (isFact(c)) return goFact(c, id, ""); if (L && L.away) { const to = L.goTo(id); if (!to) return; if (to.run) return to.run(env.notice); const branch = L.hall && L.hall(id); return env.go(to.row ? { branch, key: to.key, row: null, tab: "", day: to.day || now.day, spot: { row: to.row, aside: true } } : to); } if (env.side) return env.go({ key: c.menu, row: id, tab: "" }); return goMenu(k, id); };
  const goHall = (id, k) => { const c = IS[k] || {}, when = k && whenOf(c); env.go({ key: c.go || (Object.values(IS).find((x) => x.t === HALLS) || {}).go, branch: id, row: null, tab: "", day: k ? (term().from <= NOW() && NOW() <= term().to ? NOW() : now.day) : null, only: when ? { label: nameOf(k), when } : null }); };
  const goFact = (c, id, day) => c.rows === "halls" ? id.slice(4) && env.go({ key: c.go, branch: id.slice(4), row: null, tab: "", day: now.day }) : env.go(env.side ? { key: c.go, row: id, tab: "" } /* 보조창 안 = 그 안에서 한 단계 더 */ : { key: c.go, row: null, tab: "", day: day || now.day, spot: { row: id, aside: true } });
  const goMenu = (k, id) => env.go({ key: IS[k].menu, row: null, tab: "", day: shift(k) ? dayIn(k) : now.day, spot: { row: id, aside: true } });
  const row = (el) => isFact(IS[el.closest("[data-card]").dataset.card] || {}) ? goFact(IS[el.closest("[data-card]").dataset.card], el.dataset.open, el.dataset.day) : goRow(el.closest("[data-card]").dataset.card, el.dataset.open);
  const PG = { cardspan: (el) => turnAt(el.closest("[data-k]").dataset.k, +el.dataset.d), span: (el) => move(+el.dataset.d ? step("month", now.day, +el.dataset.d) : ymd(new Date())), again: load, card: (el) => { const k = el.dataset.k; open(IS[k], nameOf(k), withSift(k, whenOf(IS[k])), k); }, view: (el) => ({ save, reset })[el.dataset.k]() };   /* 격자 안의 단추는 여기서 끝냄 — 놓인 페이지의 같은 이름 단추로 넘기지 않음 */
  body.addEventListener("click", (e) => { const v = e.target.closest(".vp.card [data-vp]"), d = e.target.closest("[data-ds]");   /* 카드 설정은 여기서 끝 — 카드를 누른 것(그 메뉴 열기)으로 넘기지 않음 */
    if (v || d || e.target.closest(".ds-set")) { e.stopPropagation(); if (v && pop) { if (TOOLS.includes(pop.at)) return toolPick(v.dataset.vp, v); if (pop.at) { const k = pop.at; pop.at = null; change(k === "db" ? { menu: v.dataset.k } : k === "by" ? { by: v.dataset.k } : { t: v.dataset.k }); } else { pop.at = v.dataset.k; panel(); CP.inView(); } } else if (d) ACT[d.dataset.ds](d); return; }
    if (ed && !e.target.closest("[data-pg=span],[data-pg=cardspan],[data-pg=again]")) { const c = e.target.closest("[data-i]"); if (c) { e.stopPropagation(); CP.open(+c.dataset.i); return; } }   /* 편집 중에는 카드를 누르면 그 카드의 설정 — 다른 메뉴로 떠나지 않음 */
    if (e.target.closest(".ds-b.rows") || (e.target.closest(".pd.mini") && !e.target.closest("[data-pg]"))) return e.stopPropagation();   /* 꽂은 보기 안의 누름은 그 보기가 맡음 */
    const mo = part && e.target.closest("[data-mo]"); if (mo) return dot(mo, e.target.closest("i[data-s]"));
    const hl = e.target.closest("[data-hall]"); if (hl) { e.stopPropagation(); return goHall(hl.dataset.hall, hl.dataset.k); }
    const el = e.target.closest("[data-v],[data-open]"); if (el) return (el.dataset.open ? row : piece)(el);
    const g = e.target.closest("[data-pg]"); if (g && body.contains(g) && PG[g.dataset.pg]) { e.stopPropagation(); PG[g.dataset.pg](g); } });
  body.addEventListener("keydown", (e) => { if (e.key !== "Enter" || ed) return; const el = e.target.closest("[data-open]"); if (el) row(el); else if (e.target.matches(".ds-c[data-pg]")) e.target.click(); });
  const size = new ResizeObserver(draw); size.observe(body);
  const sync = () => { const d = day && day(); if (d && d !== now.day) { move(d); return true; } return false; }; if (day) now.day = day();
  return { still: true /* 접속한 사람이 바뀌어도 다시 그릴 것이 없음 — 그리면 열어 둔 카드 설정이 닫힘 */, el: body, grid: () => grid, setGrid(n) { grid = gridOf(n); draw(); }, navOff: () => off, setNavOff(x) { off = !!x; draw(); }, show() { ready.then(() => { if (!dead && !sync()) load(); }); }, save, move, redraw() { if (!sync()) draw(); }, send() { sync(); return []; }, focus() {}, state: () => S0, slots: () => ({}), chips: () => [], first: () => ({}), left: () => (dirty() ? 1 : 0), steps: () => ({ undo: was.length > 0, redo: next.length > 0 }), back: backTo, destroy() { dead = true; join(); watch(); unkey(); FT.destroy(); clear(); CP.close(); size.disconnect(); body.innerHTML = ""; } };
}
