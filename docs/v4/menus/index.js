// 메뉴 key → 그 화면의 명세. 목록 메뉴는 서버 구성만으로 열리고(server-list.js), 여기에는 그 메뉴만 가진 부품이 있는 것만 적는다.
//   cal.form(메뉴 key) → 그 메뉴의 줄을 더하고 고칠 명세(캘린더의 [추가] · 고치기) 또는 null
//   screenOf(메뉴 구성, 큰 메뉴 이름, SPEC(server/menu-spec.mjs — 다른 메뉴를 끼우고 · ⤢ 로 옮겨 갈 때)) → 명세 또는 null(아직 그릴 수 없는 메뉴 — fields.mjs drawable). 같은 구성이면 같은 명세. cal 이 있으면 캘린더 메뉴(view/cal.js) · cards 가 있으면 요약 화면(view/cards.js) · across 가 있으면 관마다의 숫자(view/across.js) · doc 이 있으면 글 한 장(view/doc.js) · skin 이 있으면 환경 설정(view/skin.js)
import { calViews, drawable, sheets, sums } from "./fields.mjs?v=9ceedcc8";
import { CLASS } from "./hues.mjs?v=9ceedcc8";
import { DASH } from "../dash/logic.mjs?v=9ceedcc8";
import { span, step, ymd } from "../core/span.mjs?v=9ceedcc8";
import { dayList } from "./day-list.js?v=9ceedcc8";
import { boxes, serverList, sheetSet } from "./server-list.js?v=9ceedcc8";
import { acrossStudents } from "./first-contact.js?v=9ceedcc8";
import { studentParts } from "./student-list.js?v=9ceedcc8";
import { examList } from "./exam-list.js?v=9ceedcc8";
import { keyList } from "./key-list.js?v=9ceedcc8";
import { optionList } from "./option-list.js?v=9ceedcc8";
import { roleList } from "./role-list.js?v=9ceedcc8";
import { ROLE } from "../server/role.js?v=9ceedcc8";
import { trashList } from "./trash-list.js?v=9ceedcc8";
import { SRV } from "../server/server.js?v=9ceedcc8";
import { BRANCH } from "../server/branch.js?v=9ceedcc8";
import { ofHalls } from "../view/all-cards.js?v=9ceedcc8";

const OWN = { student: studentParts, acrossStudent: acrossStudents } /* 명세의 parts = 그 메뉴만의 화면 부품 */, KEEP = new Map(), PART = { "휴지통": trashList, "옵션표": optionList, "시험표": examList, "연동": keyList, "직책표": roleList };   /* 보기(slice) 하나로 그리지 않는 메뉴 */
export function screenOf(m, group, SPEC, apart = "") {   /* apart = 같은 메뉴라도 따로 읽는 명세(기간을 따로 넘기는 현황의 캘린더 카드) */
  if (m && m.doc) return { group, key: m.key, doc: { m, call: (op) => SRV.call(op) } };
  if (m && m.part === "환경설정") return { group, key: m.key, skin: { m, call: (op) => SRV.call(op) } };
  const parts = m && sheets(m, SPEC.at); if (!m || (!PART[m.part] && !parts && !drawable(m) && !calViews(m).length && !sums(m))) return null;
  const others = [...(m.pages || []).map((p) => p.open), (m.go || {}).menu, m.page].filter(Boolean).map((k) => SPEC.at(k, true)), t = JSON.stringify([m, group, others, SPEC.twinOf(m.key) || 0, m.weekly && !!SPEC.at(m.weekly.twin)]), env = { all: SPEC.all, at: SPEC.at, icon: SPEC.icon, homeOf: SPEC.homeOf, coverOf: SPEC.coverOf, coverView: SPEC.coverView, whole: SPEC.whole, own: (x) => OWN[(x || {}).parts] /* 그 메뉴만의 부품 — 어디서 열어도 같게(다른 메뉴에서 연 학생의 학적 · 보호자 · 형제자매) */ }, was = KEEP.get(m.key + apart); if (was && was.t === t) return was.spec;
  if (PART[m.part]) { const spec = Object.assign(PART[m.part](m, { call: (op) => SRV.call(op), auth: (...a) => SRV.auth(...a) }), { group }); KEEP.set(m.key + apart, { t, spec }); return spec; }
  /* 현황 = 레이아웃에서 대시보드를 고른 결과(대표 261229): 카드가 세는 메뉴의 목록 명세를 바탕(데이터베이스)으로 하고 처음 레이아웃만 대시보드. 바탕을 못 그리면 요약 한 장(view/cards.js) */
  if (sums(m)) { const HERE = () => (window.hadaMe.branches[BRANCH.cur()] || {}).id, DAYS = new Map(), whole = (x) => x && x.view === "통합캘린더" && calViews(x).length > 0 /* 여러 자료를 모은 캘린더 = 학원 전체 일정 */, cards = { m, listOf: (key, apart = "") => { const x = SPEC.at(key), id = key + apart; return !x ? null : whole(x) ? DAYS.get(id) || DAYS.set(id, dayList(x, env, null, { call: (op) => SRV.call(op), branch: HERE, halls: () => (BRANCH.isAll() ? BRANCH.list().map((b) => { const x = window.hadaMe.branches[b.i]; return { id: x.id, name: b.name, hue: BRANCH.hue(x.id) }; }) : null) })).get(id) : screenOf(x, "", SPEC, apart); }, now: {}, profit: !ROLE.sees("손익") ? null : (from, to, month) => SRV.call({ op: "profitView", branch: BRANCH.isAll() ? "전체" : (window.hadaMe.branches[BRANCH.cur()] || {}).id, from, to, ...(month ? { month } : {}) }) /* 매출 · 비용 · 손익(손익을 볼 수 있는 직책만) · month = 그 달의 내역까지 */, facts: Object.values(m.cardIs || {}).some(ofHalls) ? (day) => SRV.call({ op: "personBoard", who: "전체", month: day.slice(0, 7) }).catch(() => ({ ok: false })) /* 모든 관의 값(전체 현황) */ : Object.values(m.cardIs || {}).some((c) => c.rows || c.fact) ? (day) => (BRANCH.isAll() ? Promise.resolve({ ok: false, why: "관을 선택하면 보입니다" }) : SRV.call({ op: "personBoard", branch: HERE(), who: "관", id: HERE(), month: day.slice(0, 7) + "-01" }).catch(() => ({ ok: false }))) : null /* 클래스마다의 숫자 */, menus: () => (BRANCH.isAll() ? SPEC.across() : SPEC.menus()).flatMap((g) => g.menus.filter((x) => (plain(x) || whole(x)) && !sums(x)).map((x) => ({ key: x.key, label: g.name + " › " + x.name }))) /* 카드에 올릴 수 있는 데이터베이스 = 목록으로 그릴 수 있는 메뉴 */ }, plain = (x) => x && drawable(x) && !calViews(x).length && !sheets(x, SPEC.at), B = [m.base].concat((m.cards || []).map((k) => ((m.cardIs || {})[k] || {}).menu || ((m.go || {}).from || {})[k])).filter(Boolean).map((k) => SPEC.at(k)).find(plain) /* 바탕 = 구성이 정한 메뉴(base), 없으면 카드가 세는 메뉴 가운데 그릴 수 있는 첫째 */, base = B ? serverList(B, OWN[B.parts], env) : null;
    if (!cards.now.day) cards.now.day = ymd(new Date());
    /* 바탕에 기간이 없고 현황이 달을 넘기면(nav month) 그 달 넘기기를 페이지 틀의 것으로 — 탭이 하나면 탭 자리, 여럿이면 도구모음 옆(공용 규칙) */
    const term = base && !base.span && m.nav === "month" ? { unit: "month", label: () => span("month", cards.now.day).label, now: () => span("month", cards.now.day), day: () => cards.now.day, go(n) { cards.now.day = typeof n === "string" ? n : n ? step("month", cards.now.day, n) : ymd(new Date()); }, fit: () => false } : null;
    const spec = base ? Object.assign({}, base, term ? { span: term } : {}, { group, key: m.key, title: m.name, icon: m.icon, cuts: [], tabs: base.tabs.map((x, n) => (n ? x : Object.assign({}, x, { label: m.name }))), homeView: DASH, tally: cards }) : { group, key: m.key, cards }; KEEP.set(m.key + apart, { t, spec }); return spec; }
  const forms = new Map(), form = (key) => { const x = SPEC.at(key); if (!x || !x.view || !x.fields.length || !x.table) return null; if (!forms.has(x)) forms.set(x, serverList(x, env.own(x), env)); return forms.get(x); };
  const spec = Object.assign(parts ? sheetSet(m, parts, env) : drawable(m) ? serverList(m, OWN[m.parts], env) : {}, { group }, calViews(m).length ? { cal: { m, at: SPEC.at, box: boxes(m, env), classIcon: SPEC.icon(SPEC.coverOf(CLASS)), home: SPEC.homeOf, whole: SPEC.whole(), form, twin: SPEC.twinOf(m.key), now: {} } } : {}); KEEP.set(m.key + apart, { t, spec }); return spec;
}
