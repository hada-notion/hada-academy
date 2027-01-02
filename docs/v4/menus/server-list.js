// 서버 구성 한 장 → 보기 묶음(view/set.js)의 명세. 줄 읽기 · 고치기 · 추가 · 삭제 · 옵션 · 줄 선택 · 줄 아이콘 색까지 모든 목록 메뉴가 이것 하나로 돈다.
//   serverList(m, own, SPEC, whose) → 명세. SPEC = { all, at, own }(menus/index.js) · whose = 주인 하나의 것만(개별 페이지의 탭) { by 주인 id 열, id, row 주인 줄, key 주인 메뉴, range 서버에 알릴 기간 }. m = 메뉴 구성(server/menu-spec.mjs 의 하위 메뉴) · own(H) → 이 메뉴만 가진 것(없으면 구성만으로 돎). H = { STU 줄(server/rows.mjs), option(열, 목록), picks { 보기: [줄] } 고를 줄들, call }
//     own 이 줄 수 있는 것: cols { 열: 얹을 값 } · picks [더 읽을 보기] · meta { 보기: 흐린 글로 보일 열 } · base() 새 줄에 늘 붙는 값 · subs { 부품 이름: 딸린 목록 } · acts { 부품 이름: (열) → 정보 줄 단추 } · jobs · est · save(보내기를 감쌈) · make { keys, have, find } · took() 읽은 뒤
// 원본: menus/student-list.js 가 학생 목록 하나로 하던 일을 메뉴와 상관없는 꼴로 옮김
import { imageLine } from "../server/image-line.mjs?v=9ceedcc8";
import { SLOW } from "../server/reads.mjs?v=9ceedcc8";
import { dayOf, span, step, ymd } from "../core/span.mjs?v=9ceedcc8";
import { holiday } from "../cal/holidays.mjs?v=9ceedcc8";
import { josa } from "../core/josa.mjs?v=9ceedcc8";
import { once } from "../core/once.mjs?v=9ceedcc8";
import { LOGO, PERSON, SLOGO, toneOf } from "../inputs/pick-board/draw.js?v=9ceedcc8";
import { STUDENT, hues, needsOf, ownerOf } from "./hues.mjs?v=9ceedcc8";
import { dayList } from "./day-list.js?v=9ceedcc8";
import { openLink } from "./open-link.js?v=9ceedcc8";
import { daysOn, linked, weekly } from "./weekly.mjs?v=9ceedcc8";
import { FACE, GRIDS, LINK, PICKS } from "./grids.js?v=9ceedcc8";
import { cashList } from "./cash-list.js?v=9ceedcc8";
import { isCash, paperOf } from "./papers.js?v=9ceedcc8";
import { BRANCH } from "../server/branch.js?v=9ceedcc8";
import { issuer } from "./issue.js?v=9ceedcc8";
import { FOUND, finder } from "./found.js?v=9ceedcc8";
import { mapEdit } from "./map-edit.js?v=9ceedcc8";
import { optionLists, shut } from "../server/options.mjs?v=9ceedcc8";
import { rowTone, tableRules } from "../server/row-tone.mjs?v=9ceedcc8";
import { trendBand } from "../dash/trend.js?v=9ceedcc8";
import { cellText, idsOf, listCodec, say, serverRows } from "../server/rows.mjs?v=9ceedcc8";
import { withUnit } from "../inputs/text/logic.mjs?v=9ceedcc8";
import { photos } from "../server/photos.js?v=9ceedcc8";
import { FACES } from "../icons/faces.js?v=9ceedcc8";
import { linkMark } from "../icons/rowicon.js?v=9ceedcc8";
import { LOGOS, SCHOOL, SCHOOLS } from "../icons/logos.js?v=9ceedcc8";
import { iconPop } from "../inputs/icon-board/draw.js?v=9ceedcc8";
import { photoPop } from "../view/photo-pop.js?v=9ceedcc8";
import { SRV } from "../server/server.js?v=9ceedcc8";
import { withExtra } from "./extra-cols.mjs?v=9ceedcc8";
import { threads } from "../server/thread.mjs?v=9ceedcc8";
import { talk } from "../talk/draw.js?v=9ceedcc8";
import { actJobs } from "./acts.js?v=9ceedcc8";
import { cellParts } from "./cell-parts.js?v=9ceedcc8";
import { tabSeat } from "../core/seat.mjs?v=9ceedcc8";
import { noticeParts } from "./notice-part.js?v=9ceedcc8";
import { askForm, startOf } from "./form.js?v=9ceedcc8";
import { ask } from "../core/ask.js?v=9ceedcc8";
import { manyNew, manyParts } from "./many-pick.js?v=9ceedcc8";
import { STUDENTS, twins, said } from "./twins.mjs?v=9ceedcc8";
import { partList } from "./part-list.js?v=9ceedcc8";
import { noticeLook, noticeVars } from "./notice-look.js?v=9ceedcc8";
import { feeStatement } from "./fee-statement.js?v=9ceedcc8";
import { ACA } from "../entry/gate.js?v=9ceedcc8";
import { bulkSend, noticeJob, sendJob } from "./bulk-send.js?v=9ceedcc8";
import { inlineRows, withFolds } from "./folds.mjs?v=9ceedcc8";
import { counts } from "./counts.mjs?v=9ceedcc8";
import { condOf } from "../core/cond.mjs?v=9ceedcc8";
import { frame, lookOf, turn } from "../cal/look.mjs?v=9ceedcc8";
import { editor } from "../cal/source.mjs?v=9ceedcc8";
import { rowLooks } from "../server/row-looks.mjs?v=9ceedcc8";
import { columns, cuts, every, frozen, groups, headKey, look, pages, rowViews, way } from "./fields.mjs?v=9ceedcc8";

const SCH = "학교목록", BR = ["관목록", "전체관"];   /* 한 줄이 관 하나인 보기 = 표지가 그 관의 로고 */
const LOCK = () => ((window.hadaMe || {}).open ? { ro: "아직 화면에서 수정할 수 없습니다" } : { ro: "권한이 없습니다", roKind: "권한" }) /* 서버가 고칠 자리를 주지 않은 칸 — 권한 구분이 없는 학원이면 권한 탓이 아님 */, TONE = ["강조-연함", "강조-진함"], INFO = { icon: "doc" }, TABLE = { icon: "table" };
const HALL = ["관id", "소속관", "관연결"];   /* 그 줄이 어느 관의 것인지 적힌 열 — 하나이거나 여럿 */
const call = (op) => SRV.call(op), slice = (name) => call({ op: "slice", name }).catch(() => null);
/* 관마다 사용 여부가 다른 선택 목록(설계 203 사용 관) — 지금 관을 같이 보내야 그 관에서 사용하는 줄만 옴. 전체 관에서는 모두 */
const SHY = new Set(["영역목록", "과목목록", "커리큘럼목록", "단계줄목록"]), pickOf = (name, here) => (SHY.has(name) && !BRANCH.isAll() && here ? call({ op: "slice", name, branch: here }).catch(() => null) : slice(name));
const rules = tableRules(call), ROOM = threads(call);
/* 줄의 방(표 + 줄 id) — 머리의 말풍선 · 보조창 말풍선 · 채팅 목록이 모두 이 하나로 채팅 칸에 엶 */
export const rowRoom = (table, id, count = 0) => ({ key: table + "|" + id, count, mount: (host, o) => talk(host, { at: ROOM(table, id), count: 0, me: o.me, notice: o.notice, full: true, dock: true }) });
const at = (x, k) => cellText(x.cells[k]);
const noAdd = () => (BRANCH.isAll() ? "전체 관에서는 추가할 수 없습니다 · 관을 먼저 선택해 주세요" : BRANCH.list().length ? "" : "볼 수 있는 관이 없어 추가하지 못했습니다");

/* 금전출납부 탭 = 인쇄와 같은 서버 답을 보이는 목록 */
const cashOf = (m) => { const branch = () => ((window.hadaMe.branches || [])[BRANCH.cur()] || {}).id; return cashList(m, { call, branch, paper: paperOf(m, { call, branch }) }); };
/* 탭마다 표가 따로인 메뉴 */
export function sheetSet(m, parts, SPEC) {
  const tone = m.tone || TONE, S = parts.filter((t) => SPEC.all || !t.wait).map((t) => Object.assign({ key: t.key, label: t.label }, TABLE, t.wait ? { wait: true } : { spec: isCash(t.menu) ? cashOf(t.menu) : t.home ? Object.assign({}, serverList(t.menu, null, SPEC), { homeView: t.home }) : serverList(t.menu, null, SPEC) }));
  return { key: m.key, title: m.name, icon: m.icon, tone, noun: m.noun, tabs: S, expand: () => false, item: { tabs: [], groups: [], hide: [], acts: {} } };
}
/* 줄 하나만 읽을 수 있는 보기 → 그 id 열. 저장 전 수업도 이 길로 옴(목록에는 저장된 것만) */
const ONE = { "수업목록": "수업id", "한마디": "한마디id" };
/* 그 자료의 보조창 = 그 메뉴 그대로(보고 · 고치고 · 딸린 목록까지). inside(줄, 갈 자리(없으면 이 줄의 자리)) → { spec 그 줄 하나만 읽는 명세, row, to, fix 고치러 가는 단추의 글(없으면 여기서 고침) } 또는 null(그 자리에서 못 폄)
     이어진 값을 누른 것도 이 길로(대표 261224 「보조창이 먼저 … 그다음 확대로 개별페이지까지」): 어느 메뉴에서든 그 자료의 보조창이 먼저. can(갈 자리) = 여기서 펼 수 있는가
     같은 페이지는 어디서 열어도 똑같이 고침(대표 261225 "같은 페이지면 똑같이 작동하도록") — 주인 칸 · 내려온 값은 그 페이지에서도 잠겨 있어 그대로. 홈의 통합일정 · 오늘 수업에서 연 것도 같음(대표 261225 "그 자리에서 수정"). 전체 관과 보기만 하는 탭에서 연 것만 보기만(전체 관의 관은 insideEdit 로 고침) */
let freshAt = 0; window.addEventListener("hada-fresh", () => { freshAt = Date.now(); });   /* 다른 직원이 저장함 → 그 앞에 읽어 둔 보조창 자료는 다시 읽음(대표 270101) */
export function boxes(m, SPEC, goTo = () => null) {
  const BOX = new Map(), can = (to) => { const x = to && to.key && !to.only && !to.five && !to.out && SPEC.at(to.key); return !!x && !!x.view && x.fields.length > 0 && !!(x.self ? to.branch : to.row); };
  function inside(row, to = goTo(row)) {
    const x = to && (to.branch || !m.inside) && !to.only && SPEC.at(to.key), id = x && (x.self ? "srv:" + to.branch : to.row); if (!id || !x.view || !x.fields.length) return null;
    const own = m.insideEdit ? !m.seal : !m.inside && !m.seal && (!BRANCH.isAll() || x.fields.some((f) => f.halls) /* 여러 관이 같이 쓰는 줄(일정)은 전체 관에서도 그대로 고침 — 대표 270101 */) /* insideEdit = 전체 관에서도 그 관의 메뉴를 그대로 고침(관 정보, 대표 261229) */, lock = own ? "" : (m.inside ? "그 관의 " : "") + x.name + "에서 수정합니다";
    const k = [x.key, to.branch || BRANCH.cur(), lock, ONE[x.view] ? id : ""].join("|"); let b = BOX.get(k); if (!b) { const n = b = { id, at: 0 }; n.s = serverList(x, SPEC.own(x), Object.assign({}, SPEC, { lock, one: ONE[x.view] ? () => n.id.slice(4) : null }, to.branch ? { branch: () => to.branch } : {})); BOX.set(k, n); if (BOX.size > 24) BOX.delete(BOX.keys().next().value); }   /* 줄 하나만 읽는 자료는 줄마다 제 목록 — 닫은 창에서 고친 것을 되돌릴 때 그 줄이 남아 있게 */
    const s = b.s; if (s.span && to.day) { const now = s.span.now(); if (to.day < now.from || to.day > now.to) { s.span.go(to.day); b.at = 0; } }
    const load = async () => { const old = Date.now() - b.at <= 20000 && b.at > freshAt; if (!old) { b.at = Date.now(); b.got = s.load().then((r) => { if (!r.ok) b.at = 0; return r; }); } const r = await b.got; if (!r.ok) return r; const rows = r.rows.filter((y) => y === id); if (!rows.length && old) { b.at = 0; return load(); }   /* 읽어 둔 뒤에 생긴 줄 */ return Object.assign({}, r, { rows }); };
    return { row: id, to, fix: lock && (m.inside ? "이 관에서 수정" : x.name + "에서 수정"), spec: Object.assign({}, s, { load, self: true, nar: true, cuts: [], span: null, group: "", panels: s.item.tabs, item: Object.assign({ tabs: [Object.assign({ key: "info", label: "정보" }, INFO)] }, s.aside) }), stale() { b.at = 0; } };
  }
  return { inside, can, stale: () => BOX.forEach((b) => { b.at = 0; }) };   /* stale = 다음에 열 때 다시 읽음 */
}
export function serverList(m, own, SPEC, whose) {
  if (whose && whose.say && m.fields.some((f) => /\{.+\}/.test(f.name || ""))) m = Object.assign({}, m, { fields: m.fields.map((f) => Object.assign({}, f, { name: String(f.name || "").replace(/\{(.+?)\}/g, (_, k) => whose.say(k) || k) })) });   /* 열 이름의 {단위} = 주인 줄의 그 값(교재의 목차: 시작 쪽 · 시작 unit · 시작 차시 — 대표 261227) */
  const ONLY = SPEC.one; if (ONLY) SPEC = Object.assign({}, SPEC, { one: null });   /* 줄 하나만 읽기는 이 목록에만 — 그 줄의 탭들은 제 목록 */
  if (SPEC.lock) m = frozen(m, SPEC.lock); const SEAL = m.seal || "" /* 서버 구성의 shut(조건 잠금)과 다른 말 */, DEEP = SEAL && !m.weak /* 직책이 보기만인 메뉴 — 탭은 여는 메뉴의 단계대로 */ ? Object.assign({}, SPEC, { lock: SEAL }) : SPEC;   /* SEAL = 보기만인 까닭 · DEEP = 그 줄의 탭들도 같이 잠금 */
  if (!BRANCH.isAll() && m.fields.some((f) => f.across)) m = Object.assign({}, m, { fields: m.fields.filter((f) => !f.across) });   /* across = 전체 관에서만 보이는 열(사용 관 — 대표 261226) */
  /* halls = 줄 하나를 같이 쓰는 관들(일정의 사용 관 — 대표 270101): 관이 하나인 학원에는 칸이 없고(서버가 그 관으로 채움), 추가할 때의 처음 값 "halls" = 지금 관 · 전체 관에서는 볼 수 있는 모든 관 */
  if (m.fields.some((f) => f.halls || f.hall)) {   /* hall = 줄의 관 하나(읽기만) — 관이 하나인 학원에는 이 칸도 없음(대표 270102) */
    const B = BRANCH.list(), one = B.length < 2, H1 = m.fields.filter((f) => f.halls || f.hall).map((f) => f.key), gone = (k) => one && H1.includes(k), K = m.make;
    m = Object.assign({}, m, one && { fields: m.fields.filter((f) => !gone(f.key)), need: (m.need || []).filter((k) => !gone(k)) }, K && { make: Object.assign({}, K, K.ask && { ask: K.ask.filter((k) => !gone(k)) }, { start: Object.fromEntries(Object.entries(K.start || {}).filter(([k]) => !gone(k)).map(([k, x]) => [k, x === "halls" ? { is: B.filter((b) => BRANCH.isAll() || b.i === BRANCH.cur()).map((b) => b.name).join(", ") } : x])) }) });
  }
  if (SPEC.branch && BRANCH.isAll()) m = Object.assign({}, m, { fields: m.fields.map((f) => (f.sub && !f.ro ? Object.assign({}, f, { ro: "아래 목록에서 적는 값입니다" }) : f)) });   /* 전체 관의 보조창: 관이 여럿일 수 있어 어느 관의 값인지 목록에서 골라 적음(sub) */
  m = withFolds(m, SPEC.at);   /* 접는 칸 = 그 줄의 딸린 목록 */
  const ITEMS = optionLists(call), NAMED = new Set(), picks = {}, HERE = SPEC.branch || (() => (window.hadaMe.branches[BRANCH.cur()] || {}).id), H = { call, picks, branch: HERE }, wide = () => !SPEC.branch && BRANCH.isAll(), coverOf = (view) => (SPEC.coverOf ? SPEC.coverOf(view) : ""), homeView = (key) => (SPEC.coverView ? SPEC.coverView(key) : ""), homeOf = (view) => coverOf(view) || (SPEC.homeOf ? SPEC.homeOf(view) : ""), trait = (view, k) => { const x = view === m.view ? m : SPEC.at(homeOf(view), true); return !!(x && x[k]); } /* 그 자료의 줄 그림 종류(명세의 face · logo — 보기 이름으로 가르지 않음) */, faced = (view) => trait(view, "face"), blocked = () => (SPEC.branch || (BRANCH.isAll() && ((m.make || {}).ask || []).some((k) => m.fields.some((f) => f.key === k && f.halls))) /* 추가 창에서 사용 관을 고르는 메뉴는 전체 관에서도 추가 */ ? "" : noAdd());   /* HERE = 이 목록의 관(전체 관의 보조창은 그 줄의 관) */
  if (!SPEC.homeOf || !SPEC.coverOf) SPEC = Object.assign({ homeOf: () => "", coverOf: () => "", coverView: () => "", whole: () => "" }, SPEC);
  /* NAMED = 옵션 이름이 바뀌면 부를 곳(걸린 필터 · 탭이 따라가게) */
  let RULE = {}, LISTS = {};
  /* 옵션 칸: 선택지 · 고르기 판에서 바로 고치기(손잡이 · ⋯ · 새 값) = 서버의 옵션 목록 한 곳 */
  const option = H.option = (col, key) => ({ opts: () => ITEMS.of(key), edit: (done) => ITEMS.edit(key, shut(LISTS[key]), (from, to) => { if (from !== to) NAMED.forEach((f) => f(col, from, to)); H.STU.swap(col, from, to); if (done) done(from, to); }) });
  /* 줄 선택 칸: 이름으로 고르고 id 로 저장. 차례가 있는 목록은 그 차례 · 사용을 끈 줄은 고르는 판에만 없음 */
  const nounOf = (view) => view.replace(/목록$/, ""), all = (view) => picks[view] || [];
  const mineOf = (view) => { const b = !wide() && !BR.includes(view) && HERE(); return b ? (x) => { const k = HALL.find((c) => x.cells[c]), t = k ? at(x, k) : ""; return !t || t.includes(b); } : () => true; };   /* 고르는 목록은 어디서나 지금 관의 것만(대표 261224) — 표의 칸 · 필터 칩 · 작은 창이 모두 여기를 거침. 관이 안 적힌 자료(학교 · 과목 …)와 전체 관은 모두 */
  const live = (view) => { const L = all(view).filter((x) => at(x, "사용") !== "false").filter(mineOf(view)); return L.some((x) => x.cells["순서"]) ? L.sort((a, b) => at(a, "순서") - at(b, "순서")) : trait(view, "asIs") ? L : L.sort((a, b) => at(a, "이름").localeCompare(at(b, "이름"), "ko", { numeric: true })); };
  function idOf(view, name) {
    if (all(view).some((x) => x.row === name)) return { v: name };   /* 물은 창(form.js)은 이름이 아니라 id 로 고름 */
    const S = all(view).filter((x) => at(x, "이름") === name), M = S.length > 1 ? S.filter(mineOf(view)) : S, L = M.length ? M : S /* 이름이 같으면 지금 관의 것 — 고르는 목록과 같은 범위(시즌 · 강의실은 관마다 같은 이름을 씀) */, n = nounOf(view);
    return L.length === 1 ? { v: L[0].row } : { why: L.length ? "이름이 같은 " + n + josa(n, "이", "가") + " 여럿이라 선택할 수 없습니다" : n + " 목록에 없는 " + n + "입니다" };
  }
  /* 줄의 색: 자기 색, 비면 넘겨받은 색(hues.mjs) */
  const colorOf = (list, v) => (ITEMS.of(list).find((x) => x.v === v) || {}).c;
  const HUE = hues({ all, at, option: colorOf, student: (get) => { const x = m.view === STUDENT ? m : SPEC.at(homeOf(STUDENT), true); return x && x.color ? rowTone(RULE[x.table], (k) => get(k).split(", "), x.color.by, ITEMS.of(x.color.list)) : ""; } }), hue = (view, x) => HUE.of(view, (k) => at(x, k));
  const whoIs = (id) => { const x = all(STUDENTS).find((q) => q.row === id); return x ? { id, name: at(x, "이름"), say: ["학년", "학교"].map((k) => at(x, k)) } : null; };
  /* 고르는 줄들 가운데 이름이 같은 학생: 줄 id → 학년 · 학교 */
  H.twin = (view, L) => { const of = (x) => (view === STUDENTS ? x.row : at(x, "학생id")), M = L.some((x) => view === STUDENTS || x.cells["학생id"]) ? said(L.map((x) => whoIs(of(x))).filter(Boolean)) : new Map(); return (x) => M.get(of(x)) || ""; };
  /* 이어진 값의 표지: 그림 = 사는 메뉴의 아이콘 · 색 = 주인의 색 · 직원 = 사람 동그라미 */
  /* 그 줄의 그림(교재 표지) 주소를 받는 함수 — 그림 칸이 없거나 비면 null. 고르기 창이 줄에 마우스를 올릴 때 부름 */
  H.pic = (x) => { const c = x.cells["그림"], path = c && at(x, "그림"); return !path ? null : () => (/^https:/.test(path) ? Promise.resolve(path) : c.src ? imageLine(call)({ t: c.src.t, id: c.src.id, col: c.src.c }).then((r) => (r.ok ? r.url : "")) : Promise.resolve("")); };
  const face = H.face = (view, x) => { const art = HUE.art(view, (k) => at(x, k)), home = SPEC.icon(homeOf(view)); return { c: hue(view, x), mark: faced(view) ? PERSON : home && (BR.includes(view) ? LOGO : view === SCH ? SLOGO : "") + (art || home), art, icon: at(x, "아이콘") }; };
  const logoOf = (view, name) => (BR.includes(view) ? name : view === SCH && name ? SCHOOL + name : "");
  /* 이어진 자료의 색 · 순서도 고르는 자리에서 고침 · 학교는 학교 구분의 색을 같이 씀 · 학년은 색을 고르지 않음(학교 구분 색을 따라감 — 대표 261229) */
  const LEVELED = { "학교목록": true, "학년목록": false };   /* 학교 구분의 색을 쓰는 목록 — 참이면 그 색을 여기서 고칠 수 있음 */
  const pickEdit = H.pickEdit = (view, done) => {
    const L = live(view), E = rowLooks(call, L, done); const tint = LEVELED[view]; if (tint == null) return E;
    const V = ITEMS.edit("school_level", true, () => done && done()), no = (why) => Promise.resolve({ ok: false, why }); const order = E && E.order ? E.order : () => no("이 목록은 순서를 따로 정하지 않습니다"); if (!tint) return { order }; return V && { color: (v, c) => { const x = L.find((y) => y.row === v) || L.find((y) => at(y, "이름") === v); return x ? V.color(at(x, "학교구분"), c) : no("목록에 없는 값입니다"); }, order };
  };
  const UNDER = {};   /* under 로 좁혀 고르는 칸: 마지막으로 좁힌 값(그 영역) — 다른 영역에 같은 이름이 있어도 그 안에서 찾음 */
  function pick(view, col, many) {
    const U = m.fields.find((f) => f.key === col && f.under), idIn = (t) => { if (U && UNDER[col] != null) { const L = all(view).filter((x) => at(x, "이름") === t && at(x, U.under) === UNDER[col]).filter(mineOf(view)); if (L.length === 1) return { v: L[0].row }; } return idOf(view, t); };
    const meta = (X.meta || {})[view], opts = () => once(picks, view, () => { const L = live(view), two = view === STUDENTS ? H.twin(view, L) : () => ""; return L.map((x) => ({ v: at(x, "이름"), t: at(x, "이름"), ...face(view, x), meta: (meta ? at(x, meta) : "") || two(x) })); });
    const nameOf = (id) => { const x = all(view).find((q) => q.row === id); return x ? at(x, "이름") : ""; };
    return Object.assign({ opts, edit: () => pickEdit(view, () => H.STU.swap(col, null, null)) }, many ? { as: listCodec(nameOf, (t) => idOf(view, t)), by: { name: nameOf, id: (t) => idOf(view, t) } } : { to: idIn, id: (t) => idIn(t).v || "" });
  }
  /* 고를 줄이 그 관의 것만(항목의 pickAt = 그 보기에서 소속 관이 든 열): 관의 줄이면 그 줄의 관, 아니면 지금 관. 닫힌 칸은 모든 줄에서 이름을 찾음 */
  /* 학생의 날짜(등록일)가 지났는지로 갈리는 선택지(split { by 학생 칸, at 그 id 열, of 학생의 보기, col 가르는 날짜, names 목록마다의 이름 }): 아직인 학생이 있으면 lists 의 첫째만, 모두 지났으면 둘째 · 첫째 둘 다(대표 261225 "등록학생은 사후 기록을 위해 등록상담까지"). 학생이 없으면 모두. get(열) = 아직 저장 안 된 값까지 읽는 길 · side = 먼저 고른 쪽(통합일정의 추가 — 그쪽만, 둘째 쪽이면 학생도 지난 학생만) */
  /* 분류 → 세부(HEAD = heads 를 가진 칸): 분류는 저장하지 않음 — 값 = 세부가 든 목록의 자리, 고르면 세부를 그 목록의 첫 값으로(저장 · 되돌리기는 세부만), 세부를 고르면 분류가 따라감(대표 261225) */
  const HEAD = m.fields.find((f) => f.heads), SUB = HEAD && m.fields.find((f) => f.key === HEAD.heads), topOf = (v) => { const n = v ? SUB.lists.findIndex((k) => ITEMS.of(k).concat(ITEMS.off(k)).some((x) => x.v === v)) : -1; return n < 0 ? "" : HEAD.opts[n]; };
  const heads = (k, v) => { if (!HEAD || (k !== HEAD.key && k !== SUB.key)) return null; if (k === SUB.key) return { [HEAD.key]: topOf(v) }; if (!v) return {}; const x = ITEMS.of(SUB.lists[HEAD.opts.indexOf(v)])[0]; return { [SUB.key]: x ? x.v : "" }; };
  const noHead = (v) => (HEAD ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== HEAD.key)) : v);
  const subSave = async (items, back) => { const I = items.map((x, n) => n).filter((n) => items[n].col !== HEAD.key), r = I.length ? await STU.save(I.map((n) => items[n]), back) : { ok: true }; return r.lost ? Object.assign({}, r, { lost: r.lost.map((n) => I[n]) }) : r; };
  const halves = (f, row, get) => {
    if (f.split.head) { const n = HEAD.opts.indexOf(String(get(f.split.head) || "")); return n < 0 ? f.lists : [f.lists[n]]; }
    const Z = f.split, t = String(get(Z.by) || ""), ids = whose && whose.by === Z.at ? [whose.id] : row && t === words(row, Z.by) ? idsOf(cellOf(row, Z.at)) : t.split(", ");
    const L = all(Z.of).filter((x) => ids.includes(x.row) || ids.includes(at(x, "이름"))); return !L.length ? f.lists : L.every((x) => past(Z, x)) ? f.lists.slice().reverse() : f.lists.slice(0, 1);
  };
  const past = (Z, x) => { const d = dayOf(at(x, Z.col)); return !!d && d <= now(); };
  const listsIn = (L, key) => ({ opts: () => L.flatMap((k) => dotted(k, key).opts()), edit: (done) => editor(ITEMS, L, (from, to) => { if (from !== to) NAMED.forEach((f) => f(key, from, to)); H.STU.swap(key, from, to); if (done) done(from, to); }, !!m.fields.find((f) => f.key === key).grow) });
  const UNIT_AT = Object.fromEntries(m.fields.filter((f) => f.unitAt).map((f) => [f.key, f.unitAt]));
  /* near { day, from, to, span } = 이 줄의 자료와 같은 때에 놓인 다른 자료들이 쓰는 값 → { 색: "중1 영어" }(고르는 판의 흐린 글 — 겹치지 않게 고르도록) */
  function beside(row, f) {
    const N = f.near, idAt = (r) => idsOf(cellOf(r, f.same.at))[0] || "", me = idAt(row), [s, e] = N.span || [], meet = (a, b, x, y) => (!words(a, y) || words(a, y) >= words(b, x)) && (!words(b, y) || words(b, y) >= words(a, x));
    const R = STU.rows(), mine = R.filter((r) => idAt(r) === me), out = {};
    R.forEach((r) => {
      const id = idAt(r), c = id && id !== me && words(r, f.key); if (!c || !mine.some((a) => words(a, N.day) === words(r, N.day) && words(a, N.from) < words(r, N.to) && words(r, N.from) < words(a, N.to) && (!s || meet(a, r, s, e)))) return;
      const x = all(f.same.view).find((q) => q.row === id), n = x ? at(x, "이름") : ""; if (n) (out[c] = out[c] || new Set()).add(n);
    });
    return Object.fromEntries(Object.entries(out).map(([c, L]) => [c, [...L][0] + (L.size > 1 ? " 외 " + (L.size - 1) : "")]));
  }
  function narrow(row, col, get = (k) => words(row, k), side = null) {
    const F = m.fields.find((x) => x.key === col), Q = side == null ? null : m.fields.find((x) => x.split && x.split.by), half = () => (Q === F && Q ? [F.lists[side]] : halves(F, row, get)), named = (k, many) => (many && F.split.names ? { group: F.split.names[F.lists.indexOf(k)] } : {});
    if (Q && side && col === Q.split.by) return { opts: () => { const ok = new Set(all(Q.split.of).filter((x) => past(Q.split, x)).map((x) => at(x, "이름"))); return COLS[col].opts().filter((o) => ok.has(o.v)); } };
    if (F && F.split) return { opts: () => { const H2 = half(), L = H2.flatMap((k) => listsIn([k], col).opts().map((o) => Object.assign({}, o, named(k, H2.length > 1)))), v = get(col), was = v && !L.some((o) => o.v === v) && COLS[col].opts().find((o) => o.v === v); return was ? L.concat([was]) : L; },   /* 이미 적힌 값은 다른 쪽 것이어도 보임 */
      /* 두 목록이 함께 나오면: 새 값은 첫 목록에 · 묶음 머리 너머로 끌면 그 목록으로(대표 261225 — 결정 상담-종류-구분선으로-옮기기) */
      edit: () => { const H2 = half(), E = listsIn(H2, col).edit(), E0 = H2.length > 1 && F.split.names && E && E.shift && listsIn(H2.slice(0, 1), col).edit(); return E0 ? Object.assign(E, { add: E0.add, move: (v, g, n) => E.shift(v, F.lists[F.split.names.indexOf(g)], n) }) : E; } };
    const own = X.narrow && X.narrow(row, col); if (own) return own;
    { const fs = row != null && m.fields.find((x) => x.key === col && x.same && x.near); if (fs) return { said: beside(row, fs) }; }
    { const fd = row != null && m.fields.find((x) => x.key === col && x.days); if (fd) return { only: () => call({ op: fd.days.op, [fd.days.by]: String(row).slice(4) }).then((r) => (r && r.ok ? r[fd.days.list] : null), () => null) }; }   /* days { op, by, list } = 그 줄에서 고를 수 있는 날을 창구에 물음(과제 마감일 — 수업이 있는 날만) */
    { const fu = m.fields.find((x) => x.key === col && x.unitAt); if (fu) return { unit: row == null ? "" : String(val(row, fu.unitAt) || "") }; }   /* 범위: 그 줄 교재의 진도 단위가 칸 밖에 붙음 — 적는 것은 숫자만(대표 261229 "단위 입력창으로") */
    const f = m.fields.find((x) => x.key === col), c = COLS[col];
    if (f && f.under && c && c.opts && !(f.grow == null && !String(get(f.under) || ""))) /* 그 자리에서 늘리지 않는 칸(과목)은 좁힐 값이 비면 모두 보임 */ { const u = String(get(f.under) || ""), ok = new Set(all(f.pick).filter((x) => at(x, f.under) === u).map((x) => at(x, "이름"))); UNDER[col] = u; return { opts: () => { const had = new Set(); return c.opts().filter((o) => ok.has(o.v) && !had.has(o.v) && had.add(o.v)); } }; }   /* under = 고를 것을 이 줄의 그 열 값이 같은 것으로 좁힘(코스 = 그 영역의 코스) */
    if (!f || !f.pickAt || !c || !c.opts) return null;
    const b = m.table === "branches" ? row.slice(4) : HERE(), ok = new Set(all(f.pick).filter((x) => at(x, f.pickAt).includes(b)).map((x) => at(x, "이름"))); return { opts: () => c.opts().filter((o) => ok.has(o.v)) };
  }
  /* 날짜로 넘기는 메뉴: 지금 보는 하루 · 한 주 · 한 달. 다른 메뉴에 다녀와도 그대로 */
  let held = "", unit = m.nav === "tab" || ONLY ? null : m.nav; const home = unit, now = () => ymd(new Date()), FIXED = !!(whose && whose.range && whose.range.fixed); let day = FIXED ? whose.range.from : now();
  const rows = { view: m.view, eq: m.idcol || m.self, self: m.self, table: m.table, tableBy: (m.go || {}).col && (m.go || {}).from && !SPEC.lock ? { col: m.go.col, from: Object.fromEntries(Object.entries(m.go.from).map(([k, key]) => [k, (SPEC.at(key) || {}).table]).filter(([, t]) => t)) } : null, where: whose && whose.by ? Object.assign({}, m.where, { [whose.by]: whose.id }, whose.with) : m.where, range: whose && whose.range, date: m.date, span: unit && span(unit, day), only: ONLY ? { get [ONE[m.view]]() { return ONLY(); } } : whose && m.eqBy && { [m.eqBy]: whose.id }, plans: ONE[m.view] && home !== "day" && !(whose && whose.by) /* 다른 자료의 탭(클래스의 수업)은 예정 수업까지 모두 */ ? "one" : !!ONE[m.view] || !!m.plans /* 하루를 보는 오늘 수업은 저장 전 수업까지 모두 */, hold: ONE[m.view] && !ONLY && !whose ? () => (held ? { [ONE[m.view]]: held } : null) : null, branch: HERE, base: () => Object.assign({}, m.set, X.base ? X.base() : {}, whose && m.own ? { [m.own]: m.ownMany ? "{" + whose.id + "}" : whose.id } : {}), tie: whose && m.tie && Object.assign({ id: whose.id }, m.tie), cols: {} };
  /* 보기에 맞춘 기간: 주간 = 한 주 · 월간 = 그 달이 걸친 주 모두 · 그 밖 = 메뉴가 정한 단위 */
  let view = "", calL = null; const DAYS4 = ["주간", "월간", "일정목록", "연간"], lookAt = (v, S) => (DAYS4.includes(v) ? lookOf(v, S) : null), spanAt = (u) => (calL ? frame(calL, day) : span(u, day)), stepAt = (u, n) => (calL ? turn(calL, day, n) : step(u, day, n));   /* 달력으로 보면 기간은 그 보기 설정을 따름(하루 · 4주 …) */
  const termOf = () => { const s = spanAt(unit); return view === "월간" && s.unit === "month" ? { from: span("week", s.from).from, to: span("week", s.to).to, label: s.label } : s; };
  /* 다른 자료로 가는 자리(env.go) — 볼 수 있는 메뉴이고 id 가 있을 때만. 개별 페이지가 없는 메뉴면 여는 쪽(view/set.js)이 그 줄의 보조창을 펼침 */
  /* OUT = 여러 관을 한 번에 보는 메뉴: 줄마다 제 관(go.branch 열)이 있어 어디로 가든 그 관으로 바꾼 다음 엶 */
  const GATHER = !SPEC.lock && (!!m.readonly || !!m.into /* into = 고칠 수 있는 목록이지만 줄을 누르면 이어진 자료의 페이지(클래스의 커리큘럼 → 교재) */) && (m.go || {}).page && !!m.page && m.page !== m.key && !!SPEC.at(m.page);   /* 다른 메뉴의 자료를 모아 보는 메뉴(홈의 오늘 수업) — 줄을 누르면 그 메뉴의 보조창에서 수정 */
  const VIA = !SPEC.lock && !!(m.go || {}).col && !!(m.go || {}).from;   /* 고칠 수 있는 모은 목록(학습 줄의 본문을 펼쳐 적음)이어도 줄을 누르면 그 자료의 보조창 */   /* 모아 보는 목록(수업의 학습 · 과제 · 테스트) — 줄을 누르면 그 자료의 보조창이 그대로(대표 261228) */
  const OUT = (m.go || {}).branch || "", into = (row, to) => { const b = to && !to.branch && (OUT ? cellOf(row, OUT) : SPEC.branch && BRANCH.isAll() ? SPEC.branch() : null); return b ? Object.assign(to, { branch: b }) : to; };   /* 전체 관에서 연 보조창 안의 목록 = 그 관으로(대표 261225 — 「○○에서 수정」이 전체 현황으로 가지 않게) */
  H.home = homeOf; const goOf = H.goOf = (key, id, day) => (!key || !id || !SPEC.at(key) ? null : SPEC.at(key).self ? { key, row: null, tab: "", branch: id } : { key, row: "srv:" + id, tab: "", day });
  const STU = H.STU = serverRows(call, rows); H.mine = (row) => { const v = (k) => cellText(STU.cell(row, k)); return { c: HUE.of(m.view, v), mark: HUE.art(m.view, v) || m.icon }; };   /* 이 메뉴의 줄을 고를 값으로 쓸 때의 표지 */
  const X = own ? own(H) : {};
  const dotted = (list, key) => { const o = option(key, list), f = m.fields.find((x) => x.key === key); return f.dot ? Object.assign(o, { dotted: true /* 옵션 목록에서 오는 상태 배지 — 읽기 모드에서도 바로 바꿈(info/modes.js quick, 대표 261227 진도의 진행 상태) */, opts: () => ITEMS.of(list).map((x) => Object.assign({ dot: true }, x)) }) : o; };
  /* 숫자를 세어 주는 열(nums): 누르면 그 메뉴를 같은 조건으로 · warn = 0 이 아니면 눈에 띄게 · 합은 서버가 센 것 */
  const NUMS = m.nums || [], numAt = (k) => NUMS.find((n) => n.key === k);
  const COLS = Object.assign(rows.cols, columns(m, { opts: dotted, lists: listsIn, tags: (f) => [...new Set(STU.rows().flatMap((row) => words(row, f.key).split(", ")).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko", { numeric: true })).map((t) => ({ v: t, t })) /* 이 메뉴의 줄들에 적힌 태그(메뉴마다 따로) */, had: (f) => had(f), linked: (f) => !!(f.link && f.at && SPEC.at(f.link)) || (OUT && f.key === headKey(m)) || !!(numAt(f.key) && SPEC.at(numAt(f.key).menu)), pick, more: Object.assign(Object.fromEntries(NUMS.map((n) => [n.key, { warn: !!n.warn }])), X.cols) }));
  const OWNER = ownerOf(m, SPEC.at), kin = (m.path || []).map((p) => p.menu).concat(m.fields.filter((f) => (f.key === headKey(m) && f.key !== m.title)).map((f) => f.link)).map((k) => k && SPEC.at(k)).filter((x) => x && x.key !== m.key).map((x) => x.view).concat(m.fields.filter((f) => f.at && !f.pick && f.link !== m.key).map((f) => homeView(f.link)).filter(Boolean)).filter((v) => !faced(v));   /* 경로 · 첫 열 · 이어진 칸에 그림이 나오는 주인들 */
  /* 탭 대신 한 주씩(weekly.mjs) */
  const wkUnit = "week", WK = !whose && m.weekly, week = () => spanAt(wkUnit), TWIN = WK && SPEC.at(WK.twin), FREE = !!m.weekly && m.weekly.dated === false;   /* FREE = 날짜 없는 한 주 */
  const views = needsOf(m.fields.filter((f) => f.pick && (f.many || !f.ro || f.chip)).map((f) => f.pick).concat(m.fields.filter((f) => f.grow && f.under).map((f) => (m.fields.find((x) => x.key === f.under) || {}).pick).filter(Boolean) /* 머리에서 더하는 축: 새 줄에 적을 그 탭 값의 id */, m.fields.filter((f) => f.split && f.split.of).map((f) => f.split.of), X.picks || [], PICKS[m.part] || [], Object.values(m.subs || {}).map((P) => P.add && (P.add.crew || P.add.mates || {}).face).filter(Boolean) /* 추가 창에서 고를 사람의 표지 · 학교 학년 */, Object.values(m.subs || {}).map((P) => P.face && P.face.view).concat(Object.values(m.many || {}).map((P) => P.group && P.group.view)).filter(Boolean), WK ? WK.filters.map((f) => f.view).filter(Boolean) : [])), dyes = needsOf(kin.concat(OWNER ? (OWNER.by && !faced(OWNER.view) ? OWNER.view : needsOf([OWNER.view]).slice(1)) : [])).filter((v) => !views.includes(v)), later = dyes.filter((v) => SLOW.includes(v)), late = m.fields.some((f) => f.pick && f.many && !f.rel);   /* late = 줄을 읽기 전에 고를 줄부터 알아야 함(id 여럿 → 이름) */
  /* dyes = 줄의 색 · 그림을 찾으려고만 읽는 주인들. 그 가운데 오래 걸리는 것(later)은 줄을 먼저 보인 뒤에, 보일 줄이 있을 때만 읽음 */
  const PH = photos(call, { path: (row, k) => cellOf(row, k), src: STU.src, sync: (row) => STU.sync([row]) }), KIN = { staff: FACES, branches: LOGOS, schools: SCHOOLS }[m.table], SHOT = !KIN ? PH : Object.assign({}, PH, Object.fromEntries(["up", "off"].map((k) => [k, (...a) => PH[k](...a).then((r) => { if (r.ok) KIN.load(call); return r; })]))), isPic = (k) => !!COLS[k] && COLS[k].input === "사진";
  const FILLED = new Set();
  function load() {
    if (m.self && wide()) return Promise.resolve({ ok: true, rows: [], cols: [] });
    const take = (L) => Promise.all(L.map((v) => pickOf(v, HERE()).then((r) => { picks[v] = r && r.ok ? r.rows : []; if (faced(v)) FACES.take(call, picks[v]); if (trait(v, "logo") && r && r.ok) LOGOS.take(call, r.rows); if (v === SCH && r && r.ok) SCHOOLS.take(call, r.rows); }))), got = take(views.concat(dyes.filter((v) => !later.includes(v))));
    const S = rows.span || ((whose && whose.with) || (m.fill && m.fill.span === false) /* 기간 없는 메뉴(수료보고서) */ ? {} : null), key = S && S.from + "~" + S.to, own = m.fill && (m.fill.own ? whose && Object.assign({ [m.fill.own]: whose.id }, HERE() && { branch: HERE() }, whose.with && { with: whose.with }, m.fill.args) : !whose && !wide() && HERE() && Object.assign({ branch: HERE() }, m.fill.args)) /* 주인 줄의 탭이면 그 줄, 메뉴면 지금 관 */, fill = own && !SEAL && S && (m.fill.span === false /* 기간이 없으면 읽을 때마다 — 그 사이 완료한 진도의 줄이 바로 생김 */ || !FILLED.has(key)) ? call(Object.assign({ op: m.fill.op, from: S.from, to: S.to }, own)).then((r) => { if (r && r.ok) FILLED.add(key); }, () => {}) : Promise.resolve();   /* 보는 기간의 빈 줄을 먼저 마련(구성의 fill) — 기간마다 한 번 */
    return fill.then(() => Promise.all([late ? (STU.warm(), got.then(STU.read)) : STU.read(), slice("옵션항목"), rules(), got])).then(([r, o, ru]) => {
      if (!r.ok) return r; if (r.rows.length && later.length) take(later).then(STU.redraw);
      if (m.view === SCH) SCHOOLS.take(call, r.rows.map((row) => ({ row, cells: { 이름: STU.cell(row, "이름"), 로고: STU.cell(row, "로고") } })));
      RULE = ru.tone; LISTS = ru.lists; ITEMS.take(o && o.ok ? o.rows : []); if (X.took) X.took();
      const names = Object.keys(COLS).filter((k) => COLS[k].btn ? !!acts[k] /* 단추뿐인 속성(전송) = 할 일이 있을 때만 · 서버가 주는 값은 없음 */ : !r.rows.length || r.names.includes(HEAD && k === HEAD.key ? SUB.key : k));
      const say = (n) => { const v = (r.sum || {})[n.key]; return { label: n.name, text: v == null ? "" : Number(v).toLocaleString("ko-KR") + (n.unit || ""), hot: !!n.warn && Number(v) > 0 }; };
      return { ok: true, nums: m.sum ? NUMS.map(say) : null, rows: r.rows, cols: names.map((k) => { const c = COLS[k], p = (!c.ro || c.sub) && m.fields.find((f) => f.key === k).pick; return Object.assign({ key: k }, c, p && all(p).length && (c.link || !all(p).some((x) => x.cells["순서"])) ? { kind: nounOf(p) } : {}, r.locked.includes(HEAD && k === HEAD.key ? SUB.key : k) && !c.ro && !c.sub ? LOCK() : {}); }).concat(JOIN.map((j) => ({ key: j.key, label: j.name, input: "고르기", multi: true, hidden: true, extra: true, ro: "학생의 수강에서 정해지는 값이라 여기서 수정할 수 없습니다", opts: j.opts }))) };
    });
  }
  /* 못 고치는 칸의 거를 값 = 지금 줄에 있는 것(합반 이름은 가운뎃점에서 나눔) · 얼굴은 그 자료의 것 */
  function had(f) { const v = homeView(f.link), L = STU.rows().flatMap((row) => words(row, f.key).split(trait(v, "dot") ? /, | · / : ", ")).filter(Boolean); return [...new Set(L)].sort((a, b) => a.localeCompare(b, "ko", { numeric: true })).map((t) => { const x = v && all(v).find((y) => at(y, "이름") === t); return Object.assign({ v: t, t, c: "없음" }, x && face(v, x)); }); }
  /* 다른 보기로 이어진 열(시간표의 수강학생) — 처음에는 숨겨 두고 필터 칩으로 씀 */
  const WH = WK && { val: (row, k) => words(row, k), has: (id) => STU.rows().includes("srv:" + id), id: (row) => row.slice(4), at, all, field: (k) => m.fields.find((f) => f.key === k), week: FREE ? () => ({ from: now(), to: "9999-12-31" }) : week, more: (f, id) => { const x = f.face && all(f.face).find((q) => q.row === id), w = x && f.face === STUDENTS && whoIs(id); return x ? Object.assign({}, face(f.face, x), { meta: w ? [w.say[1], w.say[0]].filter(Boolean).join(" ") : "" }) : null; } }, JOIN = WK ? WK.filters.filter((f) => typeof f !== "string").map((f) => linked(WH, f)) : [], joinOf = (k) => JOIN.find((j) => j.key === k);
  const val = (row, k) => (HEAD && k === HEAD.key ? topOf(String(STU.val(row, SUB.key) || "")) : joinOf(k) ? joinOf(k).ids(row) : isPic(k) ? PH.url(row, k) : STU.val(row, k)), words = (row, k) => (joinOf(k) ? joinOf(k).names(row) : String(val(row, k)));
  /* 줄 아이콘: 모양 = 이 메뉴 아이콘 · 색 = 주인의 색(hues.mjs) — 주인이 없는 자료는 자기 색 → 세부 종류의 색 → 초록(대표 261223) */
  const tone = m.tone || TONE;
  const hint = Object.assign(look(m), { lines: NUMS.map((n) => n.key), tap: m.tap || "", next: !!m.next /* 이어 적는 목록(학생별 점수) */ }), own1 = (row) => HUE.of(m.view, (k) => cellOf(row, k)), kindTone = (row) => hint.kind && (optsOf(hint.kind).find((x) => x.v === words(row, hint.kind)) || {}).c;
  /* 주인의 이름이 제목인 달력(근무)을 그 사람 것만 볼 때는 칸마다 같은 이름 대신 시각을 제목으로 */
  if (whose && hint.cal && hint.cal.s && (m.fields.find((f) => f.key === hint.cal.title) || {}).at === whose.by) hint.cal = Object.assign({}, hint.cal, { hour: true });
  /* 직원 자신의 줄 = 사람 동그라미(줄-아이콘 결정) — 직원 목록과 직원 페이지를 여는 곳 모두 */
  const isStaff = [m, SPEC.at(m.page)].some((x) => x && ["직원목록", "전체직원"].includes(x.view));   /* 전체직원 = 직원 목록 메뉴가 아직 꺼져 있어도 사람 */
  const nameOf = (row) => { const t = words(row, m.title); return (COLS[m.title] || {}).multi ? t.split(", ").join(" · ") : t; }, NM = m.named || {}, labelOf = (row) => (NM.by ? words(row, NM.by) : "");
  /* named = 이름 짓는 법(시간표): 구분 → 클래스가 하나면 클래스명 → 여럿이면 '세션', 뒤에 (요일) 시작시간. 아직 아무것도 안 적었으면 비움 */
  const tail = (row) => NM.add.map((k) => { const q = /^\((.+)\)$/.exec(k), v = words(row, q ? q[1] : k); return v && q ? "(" + v + ")" : v; });
  const titleOf = (row) => { if (!m.named) return nameOf(row); const t = words(row, m.title), head = labelOf(row) || (t.includes(", ") ? NM.many : t); return head && [head, ...tail(row)].filter(Boolean).join(" "); };   /* 이름이 여럿인 줄(합반 시간표)은 가운뎃점 — 수업일정의 이름과 같게(넘김 뒤 91) */
  /* 머리의 아이콘을 누름(대표 261224): 클래스 = 아이콘 선택(비우면 영역의 아이콘) · 학교 = 로고 올리기 · 위치 조정 · 지우기(정보 줄에는 없음, 대표 270102) */
  const PIC = m.fields.find((f) => f.face) /* 머리의 그림 칸(사진 · 표지 · 로고) — 정보 줄에는 없고 머리에서 올리고 지움(대표 270102) */, markCol = { "클래스목록": "아이콘", "영역목록": "아이콘", "라이브러리목록": "아이콘" /* 프로그램만 고름(아래 rowIcon) */ }[m.view] || "";   /* 영역 = 과목 메뉴의 영역 탭(대표 261226) */
  const artOn = (row) => !!markCol && (!m.iconIf || m.iconIf.is.includes(words(row, m.iconIf.col)));   /* 그림이 아니라 아이콘을 고르는 줄(클래스 · 영역 · 프로그램) */
  function faceEdit(row, el, notice) {
    const told = (r) => { if (!r.ok) notice(r.why); };
    if (!PIC || artOn(row)) return iconPop(el, { v: cellOf(row, markCol), none: m.iconFrom ? m.iconFrom + "의 아이콘으로" : "기본 아이콘으로" }, (k) => { const x = { row, cells: { 색: STU.cell(row, "색"), 아이콘: Object.assign({}, STU.cell(row, markCol)) } }, E = rowLooks(call, [x]); if (E && E.icon) E.icon(row, k).then((r) => { told(r); return STU.sync([row]); }); });
    const k = PIC.key; photoPop(el, { square: !!PIC.square, round: !!PIC.round, label: PIC.name, name: PIC.round ? words(row, m.title) : "", url: () => SHOT.url(row, k), has: !!cellOf(row, k), watch: SHOT.watch, up: (file) => SHOT.up(row, k, file), off: () => SHOT.off(row, k).then(told), notice });
  }
  const rowIcon = (row) => ({ pic: BR.includes(m.view) ? LOGOS.of(cellOf(row, "관id") || row) : m.view === SCH ? SCHOOLS.of(row) : "", edit: !SEAL && artOn(row) && (STU.cell(row, markCol) || {}).src ? "아이콘 수정" : !SEAL && PIC && !PIC.ro && (STU.cell(row, PIC.key) || {}).src ? PIC.name + " 수정" : "", face: isStaff ? words(row, m.title) : "", ...(iconIs && !faced(iconIs.view) ? { icon: HUE.artBy(iconIs.view, cellOf(row, headIs.at)) || iconIs.icon, tone: kinTone(iconIs, cellOf(row, headIs.at)) } : { icon: HUE.art(m.view, (k) => cellOf(row, k)) || SPEC.icon(coverOf(m.view)) || m.icon, tone: toneOf(m.weekly && words(row, m.title).includes(", ") ? "회색" /* 클래스가 여럿인 시간표 = 달력 블록과 같은 회색 */ : HUE.learn(m.view, (k) => cellOf(row, k)) /* 학습기록 = 구분 색 */ || (!OWNER ? own1(row) || kindTone(row) || "초록" : (!OWNER.by ? own1(row) : faced(OWNER.view) ? "파랑" : HUE.by(OWNER.view, cellOf(row, OWNER.by))) || "회색")) }) });   /* 제목이 이어진 값(출결 · 보강의 학생)이면 줄 아이콘도 그 자료의 것 — 표 첫 열과 같이(대표 261225) */
  /* 댓글: 구성의 talk(또는 댓글 묶음) — 피드의 글 밑과 머리의 말풍선이 같은 방 */
  const TALK = "댓글", roomOf = (host, o, full) => talk(host, { at: ROOM(m.table, o.row.slice(4)), count: Number(cellOf(o.row, "댓글수")) || 0, me: o.me, notice: o.notice, full }), talks = !!m.table && !!(m.talk || (m.sections || []).some((s) => (s.part || []).includes(TALK)));
  const branch = HERE, me = () => [].concat((window.hadaMe || {}).staff || [])[0] || "";
  /* 고르기 판에 없는 이름 = 그 메뉴의 표에 한 줄 더함(처음 값은 그 메뉴의 make.start). 관의 칸이면 그 관에 */
  async function newOf(row, col, name) {
    const F0 = m.fields.find((f) => f.key === col); if (F0 && F0.tags) { const L = words(row, col).split(", ").filter(Boolean); return { ok: true, v: (L.includes(name) ? L : L.concat(name)).join(", ") }; }   /* 태그 = 표가 따로 없는 값 — 지금 값에 이어 붙임(대표 261227 "있으면 선택하고 없으면 추가") */
    const F = m.fields.find((f) => f.key === col), view = F.pick, M = SPEC.at(F.link); if (!M) return { ok: false, why: "추가할 수 있는 메뉴가 없습니다" };
    const cf = (k) => M.fields.find((f) => f.key === k) || {}, st = Object.entries((M.make || {}).start || {}).map(([k, x]) => [cf(k).c, x === "today" ? ymd(new Date()) : x && x.is]).filter(([c, x]) => c && x != null);
    const r = await call({ op: "create", branch: m.table === "branches" ? row.slice(4) : branch(), items: [{ t: M.table, values: Object.assign(Object.fromEntries(st), { [cf(M.title).c]: name }) }] }).catch(() => null); if (!r || !r.ok) return { ok: false, why: say(r ? r.why : "net") };
    const now = await pickOf(view, HERE()); if (now && now.ok) { picks[view] = now.rows; if (faced(view)) FACES.take(call, now.rows); } return { ok: true };
  }
  const { inside, can } = boxes(m, SPEC, (row) => goTo(row)), peek = Object.assign((row, to) => inside(row, to), { can, base: (row) => ({ key: m.key, row }) });
  /* 다른 자료의 탭에 끼운 목록(학생의 상담 · 수강의 출결)에서 연 줄 = 그 메뉴의 보조창 그대로. 탭의 표에서는 뺀 주인 열(학생)도 보조창에는 있음(대표 261225 "같은 페이지인데 그럼 둘다 동일하게") */
  const whole = whose && SPEC.at(m.key) && ((row, to) => inside(row, to || into(row, { key: m.key, row, tab: "", day: dayAt(row) })));
  /* 물을 창(form.js)의 재료 */
  const HF = { list: (key) => ITEMS.of(key), edit: (key) => ITEMS.edit(key, shut(LISTS[key]), (from, to) => { if (from !== to) NAMED.forEach((f) => f(null, from, to)); }), face, twin: H.twin, pickEdit: (view) => pickEdit(view), go: (key, id) => { if (SPEC.at(key)) location.hash = "#/" + key + "/srv:" + id; }, get me() { return me(); }, async rows(view, range) { const r = await call(Object.assign({ op: "slice", name: view }, range ? { range, month: range.from.slice(0, 7), branch: branch() } : {})).catch(() => null); if (!r || !r.ok) return null; if (!range) picks[view] = r.rows; await Promise.all(needsOf([view]).filter((v) => v !== view && !picks[v]).map((v) => slice(v).then((q) => { picks[v] = q && q.ok ? q.rows : []; }))); const here = !range && !wide() && !BR.includes(view) && r.rows.length && !r.rows.some((x) => HALL.some((k) => x.cells[k])) && branch(), mine = here ? await call({ op: "slice", name: view, branch: here }).catch(() => null) : null; /* 줄에 관이 안 적힌 자료(진도)는 줄만 보고 못 거름 — 서버가 지금 관의 것만(1관 수업에서 2관 학생의 교재가 나오던 것, 실사용 261231) */ if (here && (!mine || !mine.ok)) return null; return (mine ? mine.rows : r.rows).filter(mineOf(view)); } };
  const MX = { call, id: (row, k) => cellOf(row, k), sync: (row) => STU.sync([row]), branch, lists: all, face };   /* 칸 격자 부품들의 재료 */
  /* 한 탭에 이어 놓는 부품들(구성 side 의 more) = 한 목록 — 줄마다 구분 표지(학습 · 과제 · 테스트), 추가 단추는 첫 부품 것 하나(대표 261227 "나누지 말고 배지만") */
  const KIND_ART = { 학습: "book", 과제: "check", 테스트: "edit" }, kindMark = (k) => { const x = ITEMS.of("record_kind").find((q) => (q.v || q.t) === k); return linkMark({ icon: KIND_ART[k] || "edit", tone: toneOf((x && x.c) || "회색") }); };
  (m.side || []).filter((x) => (x.more || []).length && m.subs && m.subs[x.part]).forEach((x) => { const P = m.subs[x.part], K = P.add && P.add.kinds; m.subs = Object.assign({}, m.subs, { [x.part]: Object.assign({}, P, { kindTag: K ? K.first : P.noun }) }, Object.fromEntries(x.more.filter((k) => m.subs[k]).map((k) => [k, Object.assign({}, m.subs[k], { kindTag: m.subs[k].noun, add: null, title: "", name: "" })]))); });
  const subs = Object.assign(talks ? { [TALK]: { key: TALK, draw: (host, o) => roomOf(host, o, true) } } : {}, (m.side || []).some((x) => x.part === "알림톡미리보기") ? { 알림톡미리보기: noticeLook({ call }), 알림톡변수: noticeVars({ call }) } : {}, (m.side || []).some((x) => x.part === "수강료명세") ? { 수강료명세: feeStatement({ call, branch: HERE, watch: (f) => STU.watch(f), place: () => [ACA.name(), ((window.hadaMe.branches || []).find((b) => b.id === HERE()) || {}).name].filter(Boolean).join(" "), who: (row) => { const N = notesOf(row, "학생"); return { name: cellText(STU.cell(row, "학생")), sub: (N && Object.values(N)[0]) || "" }; } }) } : {}, Object.fromEntries(Object.entries(m.subs || {}).map(([k, P]) => [k, partList(k, P, { call, H: HF, branch, kindMark, iconOf: (key) => (key && SPEC.icon(key)) || "", inline: (row, Q) => foldRows(row, Q), cell: (row, k) => cellOf(row, k), sync: (L) => STU.sync([].concat(L).filter((r, i) => !i || STU.rows().includes(r))), watch: (f) => STU.watch(f), face: (view, id) => { const x = all(view).find((q) => q.row === id); return linkMark({ icon: (x && HUE.art(view, (k) => at(x, k))) || SPEC.icon(homeOf(view)), tone: toneOf((x && hue(view, x)) || "회색") }); }, logo: (name) => linkMark({ icon: SPEC.icon(homeOf(BR[0])), tone: toneOf("파랑"), logo: name }) })])), cellParts(MX), noticeParts(MX), manyParts(m.many, MX), X.subs); if (SEAL) Object.keys(subs).filter((k) => k !== TALK).forEach((k) => { subs[k] = Object.assign({}, subs[k], { lock: SEAL }); });   /* 댓글은 값이 아니라 말이라 어디서나 적음 */
  /* 모은 목록(VIA)의 줄 메뉴 = 그 줄이 가리키는 자료의 일 — 창구 일만(구분 수정 · 복사, 서버 설계 238). 다리 화면은 제 일을 갖지 않으므로 자료의 메뉴에 적힌 일을 빌려 옴 */
  const viaJobs = !VIA ? [] : Object.entries(m.go.from).flatMap(([kind, key]) => { const T = SPEC.at(key); return actJobs(((T && T.acts) || []).filter((q) => q.op && !q.make), { STU, call, H: HF, branch }).map((j) => Object.assign({}, j, { fits: (row) => cellText(STU.cell(row, m.go.col)) === kind && (!j.fits || j.fits(row)) })); });
  /* 알림 · 삭제 물음에서 그 줄을 부르는 말 — 제목만으로 누구 것인지 모르는 줄(휴가 「연차」)은 사람 이름을 같이(실사용 261231) */
  const whoCol = (m.sub || []).find((k) => ["직원", "학생", "수강"].includes(k) && k !== m.title), apart = (L) => L.filter(Boolean).reduce((A, t) => (A.join(" · ").split(" · ").includes(t) ? A : A.concat(t)), []) /* 제목에 이미 든 말은 한 번만 */, callOf = (row) => apart([titleOf(row), whoCol && words(row, whoCol)]).join(" · ");
  const jobs0 = actJobs(m.acts, { STU, call, H: HF, branch, unit: m.unit, who: (row) => apart([m.title].concat(m.sub || []).filter((k) => !(COLS[k] && COLS[k].kind === "금액")) /* 금액은 창의 칸에 */.map((k) => words(row, k))).slice(0, 2).join(" · ") /* 창에 적는 대상 */ }).concat(viaJobs, (!SEAL && X.jobs) || [], m.send && m.send.row && (!SEAL || m.weak) ? sendJob(m.send, { call, here: HERE, span: () => null, val: (row, col) => cellText(STU.cell(row, col)) }) : [], SEAL && !m.weak ? [] : (m.notice || []).map((d) => noticeJob(d, { call, val: (row, col) => (col ? cellText(STU.cell(row, col)) : row.slice(4)) })));   /* 끝 = 줄의 전송 단추(서버 선언 send.row) · 줄의 안내(notice) */
  const plan = (jobs0.find((j) => j.plan) || {}).plan, jobs = jobs0.filter((j) => !j.plan);   /* plan = 단추 대신 탭에서 바로 정하는 일(수강의 시간표, 대표 270103) */
  const press = whose && m.press && !SEAL ? actJobs([m.press], { STU, call, H: HF, branch, owner: whose.id, say: whose.say })[0] : null;   /* 줄을 누르면 여는 대신 이 일을(고를 것을 늘어놓는 탭) */
  /* 추가할 때의 처음 값(make.start) · 다른 항목을 따라가는 값 · 겹침 알림(same) · 창구 말로 추가(op) */
  (m.need || []).concat(m.must || []).forEach((k) => { if (COLS[k]) COLS[k].must = true; });   /* must = 추가는 다른 곳에서 하지만 꼭 있어야 하는 칸(수강의 학생 · 클래스 · 시작일) — 별표만 */   /* 꼭 적어야 줄이 생기는 칸 — 정보 줄 이름에 별표(대표 261227) */
  const MK = m.make || {}, need = m.need || [], follow = Object.fromEntries(Object.entries(MK.start || {}).filter(([k, x]) => x && x.of && COLS[k]).map(([k, x]) => [k, x.of]));
  const dayNow = () => (WK && FREE ? now() : WK ? (week().from > now() ? week().from : now()) : !unit || (now() >= rows.span.from && now() <= rows.span.to) ? now() : spanAt(unit).from);
  function fit() {
    const V = when ? { [m.date]: dayNow().replace(/-/g, ".") } : {}, name = () => { const x = all("직원목록").find((q) => q.row === me()); return x ? at(x, "이름") : ""; };
    Object.entries(MK.start || {}).forEach(([k, x]) => { const c = COLS[k], v = c && (!c.ro || c.sub) ? startOf(x, c, { me: name, day: dayNow() }) : ""; if (v !== "") V[k] = v; }); Object.entries(follow).forEach(([k, of]) => { if (V[of]) V[k] = V[of]; }); Object.keys(V).forEach((k) => { if (COLS[k] && COLS[k].snap) V[k] = COLS[k].snap(V[k]); }); return HEAD && V[SUB.key] ? Object.assign(V, heads(SUB.key, V[SUB.key])) : V;
  }
  const twin = MK.same && ((row) => { const get = (r) => MK.same.map((k) => words(r, k)), mine = get(row); return mine.every(Boolean) && STU.rows().some((r) => r !== row && get(r).join("|") === mine.join("|")) ? "같은 " + MK.same.map((k) => COLS[k].label).join(" · ") + "의 " + m.noun + josa(m.noun, "이", "가") + " 이미 있습니다" : ""; });
  const adder = MK.op && { name: MK.name || m.noun + " 추가", why: () => ((MK.fields || []).some((f) => f.key === "branch") && BRANCH.list().length ? "" : blocked()) /* 관을 창에서 고르면 전체 관에서도 추가 */, open: (o) => askForm(HF, Object.assign({ fields: MK.fields, title: MK.name || m.noun + " 추가", note: MK.note, label: "추가", numbers: true, of: (k) => (whose && whose.say ? whose.say(k) : "") /* 물을 칸의 조건 · 날짜 범위는 주인 줄의 값으로(보강일정: 결석한 날 뒤) */, day: dayNow(), unit: m.unit }, MK.many === "items" ? { many: async (items) => { const r = await call(Object.assign({ op: MK.op, branch: branch() }, MK.args, { items })).catch(() => null); if (r && r.ok) o.done(); return r && r.ok ? r : { ok: false, why: say(r ? r.why : "net") }; } } : {} /* 엑셀의 여러 줄을 한 번에 */, o, { run: async ({ v }) => { const r = await call(Object.assign({ op: MK.op, branch: branch() }, MK.own && whose ? { [MK.own]: whose.id } : {} /* own = 주인 줄의 id 를 보낼 이름 */, MK.args, v)).catch(() => null); if (r && r.ok) o.done(typeof r.id === "string" ? "srv:" + r.id : undefined); return r && r.ok ? r : { ok: false, why: say(r ? r.why : "net") }; } })) };
  /* 여러 날을 한 번에(구성의 make.days { op, from 시작일 칸, end · on 물을 칸 이름, note } — 근무): 추가 창에 「마지막 날」 · 「요일」이 더 생기고, 마지막 날을 적으면 고른 사람 × 날을 서버 일 하나로 넣음. 건너뛴 날은 수로 알림 */
  const DY = MK.days, DAYS_IN = DY && { from: DY.from, note: DY.note, end: "~end", on: "~on", cols: (() => { const C = columns({ key: "", fields: [{ key: "~end", name: DY.end, input: "날짜", kind: "날짜" }, { key: "~on", name: DY.on, input: "고르기", opts: [..."일월화수목금토"], many: true }] }, {}); return Object.keys(C).map((k) => Object.assign({}, C[k], { key: k })); })(),
    async run(L, { end, on }) {
      const Z = L.map((v) => STU.pack(v)), no = Z.find((z) => z.why); if (no) return { ok: false, why: no.why }; const from = dayOf(L[0][DY.from]), to = dayOf(end), off = []; for (let d = from, n = 0; d <= to && n < 62; d = step("day", d, 1), n++) if (holiday(d)) off.push(d);
      const r = await call({ op: DY.op, branch: branch(), items: Z.map((z) => z.v), to, weekdays: String(on || "").split(", ").filter(Boolean).map((x) => "일월화수목금토".indexOf(x)), off }).catch(() => null); if (!r || !r.ok) return { ok: false, why: say(r ? r.why : "net") };
      if (r.n) STU.touch(); const out = Object.entries(r.skip || {}).filter(([, n]) => n).map(([k, n]) => (k === "이미" ? "이미 있는 날 " : k === "쉬는날" ? "공휴일 " : k + " ") + n); return { ok: true, n: r.n, rows: (r.items || []).map((x) => STU.rowOf(x.id)), out: out.length ? out.join(" · ") + " 제외" : "" };
    } };
  /* 읽기만 하는 자리의 추가(관 추가) = 물을 칸을 창에서 적어 그 표에 한 줄. 관이 늘면 앱이 관 목록을 다시 읽음 */
  const asked = m.readonly && MK.ask && need.length ? MK.ask.map((k) => m.fields.find((f) => f.key === k)).filter(Boolean).map((f) => Object.assign({}, f, { need: need.includes(f.key), start: (MK.start || {})[f.key] })) : null;
  /* 수업 하나에서 여러 학생 것을 한꺼번에(menus/issue.js). 수업 페이지의 탭이면 그 수업 */
  const issue = MK.issue && issuer(MK.issue, { call, form: HF, branch, noun: m.noun, lesson: () => (whose && whose.by === "수업id" && whose.range ? { id: whose.id, day: whose.range.from } : null) });
  const newOne = asked && { name: MK.name, why: () => "", open: (o) => askForm(HF, Object.assign({ fields: asked, title: MK.name, note: MK.note, label: "추가", of: () => "" }, o, { run: async ({ v }) => { const r = await call({ op: "create", items: [{ t: m.table, values: Object.fromEntries(Object.entries(v).map(([k, x]) => [asked.find((f) => f.key === k).c, x])) }] }).catch(() => null); if (!r || !r.ok) return { ok: false, why: say(r ? r.why : "net") }; if (m.table === "branches") window.dispatchEvent(new CustomEvent("hada-branches", { detail: ((r.made || [])[0] || {}).id })); o.done(); return r; } })) };
  /* 많이 선택를 새 줄과 한 번에 저장하는 메뉴(시간표)의 추가 = 칸을 적고 고름(한 요청). 고른 것에서 나오는 칸(first)은 묻지 않음 — 시간표의 클래스는 고른 학생에서 나옴(서버 저장소 docs/결정/제품/같은시간-여러클래스-블록.md) */
  const NEW = m.table && !m.readonly && Object.values(m.many || {}).find((P) => P.save.make), block = NEW && { name: MK.name || m.noun + " 추가", why: blocked, open(o) {
    const N = manyNew(NEW, MX, whose && whose.id), P0 = info("panel"), F = [...new Set((MK.ask || need).concat(Object.keys(MK.start || {}), Object.keys(o.at0 || {}), o.flat ? m.fields.filter((f) => f.c && !f.same && !f.many && !f.doc).map((f) => f.key) : [] /* 보조창 안 = 적을 수 있는 칸 모두(대표 270103) */))].map((k) => m.fields.find((f) => f.key === k)).filter((f) => f && COLS[f.key] && !COLS[f.key].ro && (f.at || f.key) !== NEW.first).map((f) => Object.assign({}, f, { need: need.includes(f.key), start: (MK.start || {})[f.key] }));
    return askForm(HF, Object.assign({ fields: F, title: block.name, label: "추가", of: () => "", day: dayNow(), subs: [N.part], panel: { cols: m.fields.filter((f) => COLS[f.key]).map((f) => Object.assign({ key: f.key }, COLS[f.key])), groups: P0.groups, hide: P0.hide } }, o, { run: async ({ v }) => { const r = await N.save(Object.fromEntries(Object.entries(v).map(([k, x]) => [F.find((f) => f.key === k).c, x]))); if (r.ok) o.done(); return r; } }));
  } };
  /* 칩 → 조건(chipIs). 모두 같은 항목의 값이면 그 항목의 이름 · 색 */
  const CH = m.chipIs ? (m.chips || []).filter((k) => m.chipIs[k]) : [], CH1 = CH.filter((k) => m.chipIs[k].is && !m.chipIs[k].and), chCol = CH1.length && CH1.every((k) => m.chipIs[k].col === m.chipIs[CH1[0]].col) && CH.every((k) => CH1.includes(k) || m.chipIs[k].any) ? m.chipIs[CH1[0]].col : "";   /* any = 여러 항목을 보는 칩(정리 필요) — 이름 · 색을 정할 때는 빼고 봄 */
  /* chipBy = 그 열의 값마다 칩 하나(관 = 볼 수 있는 관 모두) */
  const chips = m.chipBy ? { name: COLS[m.chipBy].label, list: () => BRANCH.list().map((b) => ({ v: b.name, t: b.name, kind: "관", c: "파랑", mark: LOGO + SPEC.icon(homeOf(BR[0])), when: { col: m.chipBy, is: [b.name] } })) } : m.chipOf && COLS[m.chipOf] ? { name: COLS[m.chipOf].label, list: () => [...new Set(STU.rows().map((row) => words(row, m.chipOf)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko", { numeric: true })).map((v) => ({ v, t: v, c: "없음", when: { col: m.chipOf, is: [v] } })) } /* chipOf = 읽어 온 줄에 있는 그 열의 값마다(출석부의 클래스 — 대표 261230 "필터칩을 두는건 어때") */ : CH.length ? { name: COLS[chCol] ? (COLS[chCol].input === "체크" ? "상태" : COLS[chCol].label) : "구분", list: () => CH.map((k) => ({ v: k, t: k, c: (chCol && m.chipIs[k].is && optsOf(chCol).find((x) => x.v === m.chipIs[k].is[0]) || {}).c || "없음", when: m.chipIs[k] })) } : null;
  const badge = m.badge && m.fields.find((f) => f.key === m.badge), rowState = badge && ((row) => { const v = words(row, m.badge); return v ? { t: v, c: (optsOf(m.badge).find((x) => x.v === v) || {}).c } : null; });
  /* 정보 줄 단추(⟳)는 항목이 적은 부품 이름으로 */
  const acts = Object.fromEntries(m.fields.filter((f) => !SEAL && f.part && COLS[f.key] && (X.acts || {})[f.part]).map((f) => [f.key, X.acts[f.part](f.key)]));
  jobs.filter((j) => j.at && COLS[j.at]).forEach((j) => { (acts[j.at] = acts[j.at] || { list: [] }).list.push(j); });   /* 항목 줄에 글자 단추로 보일 일(acts 의 at) — 그 줄에 맞는 것 하나 */
  const info = (place) => { const G = groups(m, place, subs); return Object.assign(G, { hide: G.hide.concat(JOIN.map((j) => j.key)), acts }); }, parts = WK ? [] : cuts(m).filter((t) => BRANCH.isAll() || !t.use || t.use.includes(HERE())) /* 지금 관에서 사용하지 않는 영역 · 과목의 탭은 뺌(설계 203 사용 관) */, FULL = (whose && SPEC.at(m.key)) || m, ofs = pages(FULL, SPEC.at).filter((p) => SPEC.all || !p.wait);
  /* 줄에 실려 온 목록(접는 칸)을 다시 읽음: 그 주인의 줄들 → 없으면(청구 없는 지난달) 그 달 전체 */
  const foldRows = async (row, P) => { const id = row.slice(4), find = (r) => r && r.ok && r.rows.find((q) => q.row === id), a = find(await call({ op: "slice", name: m.view, eq: { [P.inline.eq]: cellOf(row, P.inline.eq) } })) || find(await call({ op: "slice", name: m.view, branch: HERE(), month: id.slice(id.lastIndexOf("|") + 1) })); return a ? inlineRows(P, a[P.inline.rows]) : null; };
  const cellOf = (row, k) => cellText(STU.cell(row, k)), dayAt = (row) => (m.date ? dayOf(cellOf(row, m.date)) : "");
  /* 그 메뉴를 이 줄로 거른 채 엶(시즌 → 시간표): 한 주씩 넘기는 메뉴면 그 필터 칩에 */
  const sifted = (row) => { const G = m.go || {}, x = G.self && G.by && SPEC.at(G.menu), f = x && x.weekly && x.fields.find((q) => q.at === G.by); return f ? { key: x.key, row: null, tab: "", day: dayOf(cellOf(row, "시작")), five: { [f.key]: [words(row, m.title)] } } : null; };
  const goTo = (row) => toWay(row) || (SEAL && !m.weak && SPEC.at(m.key) && row.startsWith("srv:") ? into(row, { key: m.key, row, tab: "", day: dayAt(row) }) : null), toWay = (row) => { const by = sifted(row); if (by) return by; const G = m.go || {}, to = way(FULL, SPEC.at, row, (k) => cellOf(row, k), !!m.into) || (OUT && G.menu && !G.by ? { key: SPEC.at(G.menu) ? G.menu : "", row: null, tab: "" } : null); /* 여러 관을 보는 메뉴의 관 줄 = 그 관으로 들어가 그 메뉴 */ return to && !(whose && to.key === whose.key && to.row === whose.row) ? into(row, Object.assign(to, { day: dayAt(row) })) : null; };
  /* 이동경로의 앞 마디 · 아랫줄의 소속(서버 구성 path): 볼 수 있는 메뉴이고 id 가 있으면 그 개별 페이지로, 아니면 글자만 */
  const markOf = (row, k) => { const f = m.fields.find((y) => y.key === k), v = f && f.link && (homeView(f.link) || (SPEC.at(f.link) || {}).view); return v ? { icon: HUE.artBy(v, f.at && idsOf(cellOf(row, f.at))[0]) || SPEC.icon(f.link), tone: toneOf(HUE.by(v, f.at && idsOf(cellOf(row, f.at))[0]) || (BR.includes(v) ? "파랑" : "회색")), logo: logoOf(v, cellOf(row, k)) } : null; };   /* 못 고치는 이어진 값의 표지 */
  const kinTone = (x, id) => (faced(x.view) ? TONE : toneOf(HUE.by(x.view, id) || "회색"));
  const node = (row, p) => { const key = (p.per && p.per.to[words(row, p.per.col)]) || p.menu /* 이어 붙인 줄은 구분마다 가는 메뉴가 다름 */, to = key && SPEC.at(key), id = p.by && cellOf(row, p.by); return { label: p.text ? (id ? p.text : "") /* 이름을 정해 둔 마디(학습활동 위의 「학습기록」) */ : p.col ? words(row, p.col) : "", icon: to && id ? HUE.artBy(to.view, id) || to.icon : "", tone: to && kinTone(to, id), go: goOf(key, id, dayAt(row)), up: !!p.text }; };
  const trail = (row) => (m.path ? m.path.map((p) => node(row, p)).filter((x) => x.label && (x.go || !x.up)) : [{ label: m.key.split("/")[0], up: true }]).concat({ label: words(row, m.title) }).map((x, i, L) => (i && i === L.length - 1 && x.label === L[i - 1].label ? { label: (m.sub || []).map((k) => words(row, k)).find((s) => s && s !== x.label) || x.label } : x));   /* 앞 마디와 같은 말이면 아랫줄 값(수업 = 일시) */
  /* 그 칸이 가리키는 자료들 [갈 자리 | null] — 이름과 같은 차례. 항목의 link · at, 항목에 없으면 이동경로의 마디. 고친 값을 보내는 중이면 고른 이름에서 id 를 앎 */
  /* 이름마다 뒤에 붙는 글(항목의 with = 같은 차례의 글이 든 열 — 소속 관 뒤의 직책): { 이름: 글 } */
  /* 이 목록에 이름이 같은 다른 학생이 있으면 이름 뒤에 학년 · 학교(대표 261224). 학생 목록에는 학년 열이 있어 붙이지 않음 */
  let TW = {}, SY = {}; STU.watch(() => { TW = {}; SY = {}; }); const isStu = (f) => !!(f && f.at && f.link && f.link !== m.key && homeView(f.link) === STUDENTS && m.view !== STUDENTS);
  const twinAt = (k) => TW[k] || (TW[k] = twins(STU.rows().flatMap((row) => { const f = m.fields.find((x) => x.key === k); return idsOf(cellOf(row, f.at)).map(whoIs); }).filter(Boolean)));
  const sayAt = (k) => SY[k] || (SY[k] = said(STU.rows().flatMap((row) => { const f = m.fields.find((x) => x.key === k); return idsOf(cellOf(row, f.at)).map(whoIs); }).filter(Boolean), !!whose && whose.by === "학교id"));   /* 학생 칸 옆의 흐린 글 = 학교 학년(모두) · 학교의 탭에서는 학년만 */
  const headTwin = m.fields.find((f) => f.key === m.title && isStu(f)) || m.fields.find(isStu), titleNow = (row) => { const t = titleOf(row), id = t && headTwin && cellOf(row, headTwin.at), x = id && twinAt(headTwin.key).get(id), n = x && whoIs(id).name; return x && (t === n || t.startsWith(n + " · ")) ? n + " · " + x + t.slice(n.length) : t; };   /* 학생으로 시작하는 제목만(수강 = 학생 · 클래스) */
  const notesOf = (row, k) => { const f = m.fields.find((y) => y.key === k); if (isStu(f)) { const M = sayAt(k); if (!M.size) return null; const L = idsOf(cellOf(row, f.at)).filter((id) => M.has(id)).map((id) => [whoIs(id).name, M.get(id)]); return L.length ? Object.fromEntries(L) : null; } const c = f && f.with && STU.cell(row, f.with); if (!c) return null; const L = c.items || [], ids = idsOf(cellOf(row, k)); return Object.fromEntries(ids.map((id, i) => { const x = all(f.pick).find((q) => q.row === id); return [x ? at(x, "이름") : "", String((L[i] || {}).v || "")]; }).filter((x) => x[0] && x[1])); };
  function linksOf(row, k) {
    if (k && typeof k === "object") { if (!SPEC.at(k.menu)) return []; return k.at || k.self ? (k.self ? (row.startsWith("srv:") ? [row.slice(4)] : []) : idsOf(cellOf(row, k.at) || "")).map((id) => goOf(k.menu, id, dayAt(row))).filter(Boolean).map((to) => into(row, to)) : [into(row, { key: k.menu, row: null, tab: "" })]; }   /* via { menu, at } = 그 값을 고치는 메뉴의 그 줄로(at 이 없으면 메뉴만) */
    const f = m.fields.find((x) => x.key === k); if (f && f.open) return !words(row, k) ? [] : [{ run: (notice) => openLink(call, Object.assign({ op: f.open.op, branch: branch() }, Object.fromEntries(Object.entries(f.open.args).map(([a, c]) => [a, c === "id" ? row.slice(4) : cellOf(row, c)]))), notice) }];   /* 인자 칸 "id" = 이 줄 자신의 id(학생 보고서 줄 → 그 주 · 달 보고서로) */
    const p = f && f.link ? null : (m.path || []).find((x) => x.col === k), c = COLS[k]; if (p) return [node(row, p).go].filter(Boolean); if (OUT && f && !f.link && k === headKey(m)) return [goTo(row)].filter(Boolean);
    const n = numAt(k); if (n) return words(row, k) !== "" && SPEC.at(n.menu) ? [into(row, { key: n.menu, row: null, tab: "", only: n.when ? { label: n.name, when: n.when } : null })] : [];
    if (!f || !c || !c.link) return [];
    const v = STU.busy(row, k) && c.tie ? words(row, k).split(", ").map((n) => c.tie.id(n).v).filter(Boolean).join(", ") : STU.busy(row, k) && c.multi && c.as.to ? c.as.to(words(row, k)).v : STU.busy(row, k) && c.id ? c.id(words(row, k)) : cellOf(row, f.at), day = c.input === "날짜" ? dayOf(cellOf(row, k)) : dayAt(row);
    return idsOf(v || "").map((id) => into(row, goOf((f.per && f.per.to[words(row, f.per.col)]) || f.link /* 이어 붙인 줄은 구분마다 가는 메뉴가 다름 */, id, day)));
  }
  /* 머리(개별 페이지 · 보조창)의 제목 = 경로에 이미 있는 말(주인 이름)을 빼고, 날짜가 있는 기록이면 「12월 21일 출결」처럼 언제 + 무엇(대표 261227 — 아이콘 = 종류 · 제목 = 어느 것 · 경로 = 주인). 목록의 줄 이름은 그대로(rowTitle) */
  const pathWords = (row) => (m.path || []).map((p) => node(row, p).label).filter(Boolean).flatMap((s) => [s].concat(s.split(" · "))), dayKey = m.date || (m.sub || []).find((k) => /일시|날짜/.test(k)), headDay /* 머리에 붙일 「12월 21일」 — core/span 의 dayOf(값 → 날짜)와 다른 일이라 이름을 달리함 */ = (row) => { const d = dayKey && /(\d{4})[-.](\d{1,2})[-.](\d{1,2})/.exec(words(row, dayKey)); return d ? Number(d[2]) + "월 " + Number(d[3]) + "일" : ""; };
  const monthly = (s) => String(s || "").replace(/^\d{4}\.(\d{2}) /, (_, mm) => Number(mm) + "월 ");   /* 달마다 생기는 자료(수강료 · 보고서)의 머리 = 「12월 수강료」(대표 261227 시안) */
  const headTitle = (row) => (m.headTerm && rows.span && rows.span.label ? titleNow(row) + " · " + rows.span.label + " " + m.headTerm /* 구성의 headTerm = 줄 이름 · 보는 기간 + 그 말(「중3 수학 · 2026년 12월 학습계획」, 대표 261228) */ : monthly(headRaw(row)).replace(/^\d{4}\.(\d{2})\.(\d{2})(?:\([^)]*\))? /, (_, mm, dd) => Number(mm) + "월 " + Number(dd) + "일 ") /* 근무 · 보강처럼 이름이 날짜로 시작하는 자료도 같은 꼴 */);
  const headRaw = (row) => { const t = (m.headName && words(row, m.headName)) || titleNow(row) /* headName = 머리에서만 쓰는 이름(시간표 = 화 19:00 시간표 — 줄 이름은 클래스) */, P = pathWords(row); if (!t) return t; if (!P.length) { const d0 = m.dated ? headDay(row) : ""; return d0 && !/^\d/.test(t) ? d0 + " " + t : t; /* dated = 날짜로 부르는 자료(수업 · 출결 · 근무 · 상담)만 언제 + 무엇, 나머지는 제 이름만(대표 270102) */ } let rest = t.split(" · ").filter((x) => !P.includes(x)).join(" · "); P.forEach((w) => { if (rest.startsWith(w + " ")) rest = rest.slice(w.length + 1); }); const d = headDay(row), own = !!rest; if (!rest) { if (!d) return t; /* 날짜 없는 이어 주는 자료(수강)는 이름 그대로 */ rest = m.noun || t; } return d && (m.dated || !own) && !/^\d/.test(rest) ? d + " " + rest : rest; };
  /* 제목에 날짜가 붙었으면 둘째 줄의 같은 날짜는 시각만 남김(없으면 뺌) */
  const dayCut = (row, S) => { const D = headDay(row); if (!D || !headTitle(row).startsWith(D + " ")) return S; return S.map((x) => { const d = /^(\d{4})[-.](\d{1,2})[-.](\d{1,2})\.?\s*(.*)$/.exec(x.label); const k = /^(\d{1,2})월 (\d{1,2})일(?:\([^)]*\))?\s*(.*)$/.exec(x.label); /* 「1월 4일(월) 14:00」 꼴의 일시도 시각만 */ return d && Number(d[2]) + "월 " + Number(d[3]) + "일" === D ? Object.assign({}, x, { label: d[4] }) : k && Number(k[1]) + "월 " + Number(k[2]) + "일" === D ? Object.assign({}, x, { label: k[3] }) : x; }).filter((x) => x.label); };
  const headSub = (row) => { const P = pathWords(row); return dayCut(row, subOf(row)).map((x) => x.label).filter((s) => !P.includes(s)).join(" · "); };
  /* 보조창 머리의 둘째 줄 = 제목에서 빠진 주인(누르면 그 자료로) + 나머지 — 보조창에는 경로가 없어서 */
  const asideSubs = (row) => { const S = dayCut(row, subOf(row)), T = headTitle(row); return (m.path || []).filter((p) => p.menu /* 글자만인 마디(그날의 출결)는 제목의 날짜가 말함 */).map((p) => node(row, p)).filter((n) => n.label && (n.go || !n.up) && !T.includes(n.label) && !S.some((s) => s.label === n.label || s.label.split(" · ").includes(n.label) /* 둘째 줄의 묶은 말(학생 · 클래스)에 이미 든 주인은 되풀이하지 않음 */)).map((n) => ({ label: n.label, go: n.go || null, up: n.up })).concat(S).filter((x, i, A) => A.findIndex((y) => y.label === x.label) === i).filter((x, i, A) => !A.some((y, j) => j !== i && y.label.split(" · ").length > 1 && y.label.split(" · ").includes(x.label)) /* 묶은 말(학생 · 클래스)에 이미 든 말은 되풀이하지 않음 */); };
  const subOf = (row) => (m.sub || []).flatMap((k) => { const L = linksOf(row, k), w = UNIT_AT[k] ? cellOf(row, k) /* 범위 = 단위까지(P.12~15) */ : words(row, k), t = COLS[k] && COLS[k].kind === "금액" && /^-?\d+$/.test(w) ? Number(w).toLocaleString("ko-KR") + "원" : w; return (L.length > 1 ? t.split(/ · |, /) : [t]).map((label, i) => ({ label, go: L[i] || null })); }).filter((x) => x.label && x.label !== titleNow(row));   /* 타이틀과 같은 말은 되풀이하지 않음(이름이 클래스인 수업) */
  /* 표 첫 열의 표지 = 그 열이 다른 자료(주인)면 주인 메뉴의 아이콘 */
  /* 켜기 전에 한 번 묻는 체크(항목 sure { title, note, ok }): 그만두면 옛 값 그대로 · 저장되면 같은 칸이 켜져 있던 줄도 다시 읽음(하나만 켜지는 값) */
  const SURE = Object.fromEntries(m.fields.filter((f) => f.sure).map((f) => [f.key, f.sure]));
  /* same = 이어진 자료의 칸(클래스 색): 저장되면 그 자료를 읽어 둔 것과, 같은 자료를 가리키는 줄이 모두 같이 바뀜 */
  const SAME = m.fields.filter((f) => f.same);
  async function saveRows(items, back) {
    const r = await STU.save(items, back), mine = r.ok ? items.filter((q) => SAME.some((f) => f.key === q.col)) : []; if (!mine.length) return r;
    const ids = new Set(); mine.forEach((q) => { const S = SAME.find((f) => f.key === q.col).same, id = idsOf(cellOf(q.row, S.at))[0], x = all(S.view).find((y) => y.row === id); ids.add(S.at + id); if (x) x.cells[S.col] = Object.assign({}, x.cells[S.col], { v: STU.val(q.row, q.col), text: undefined }); });
    await STU.sync(STU.rows().filter((row) => SAME.some((f) => ids.has(f.same.at + idsOf(cellOf(row, f.same.at))[0])))); return r;
  }
  const told = (r) => { if (r.ok && m.table === "branches") window.dispatchEvent(new Event("hada-branches")); return r; };   /* 관을 고치면(이름 · 순서 · 숨김) 틀의 관 목록도 새로 읽음 */
  async function sureSave(items, back) {
    const x = back ? null : items.find((q) => SURE[q.col] && q.v === true); if (!x) return told(await STU.save(items, back));
    const Q = SURE[x.col], was = STU.rows().filter((row) => row !== x.row && STU.val(row, x.col) === true);
    if (!(await ask({ title: Q.title, sub: [words(x.row, m.title), Q.note].filter(Boolean).join(" · "), ok: Q.ok }))) return { ok: false, why: "", lost: items.map((_, n) => n) };
    const r = await STU.save(items); if (r.ok) await STU.sync([x.row].concat(was)); return told(r);
  }
  const headIs = m.fields.find((f) => f.key === (m.iconBy || headKey(m))) /* iconBy = 줄 아이콘을 따올 이어진 칸(진도 = 교재) */, ownIs = headIs && headIs.link && SPEC.at(headIs.link), iconIs = m.iconBy ? ownIs : null;   /* 줄 · 머리 아이콘 = 그 자료 종류의 것(무슨 페이지인지 아이콘이 말함 — 주인은 경로가 말함, 대표 261227). 주인을 따라가는 것은 서버가 iconBy 로 적은 메뉴만 */   /* 첫 열이 이어진 값(출결의 학생)이면 제목이어도 그 자료의 아이콘 — 대표 261225 */
  /* 개별 페이지의 탭: 정보 · 이 줄의 것만 담은 다른 메뉴의 표 */
  /* 일정 탭의 추가: 그 메뉴(상담 · 운영일정)의 추가 창을 이 주인의 것으로 */
  const dayAdds = (p, row) => p.adds.map(({ menu, by }) => { let s = null; return { key: menu.key, label: menu.name, icon: menu.icon, form: () => (s = s || serverList(menu, SPEC.own(menu), SPEC, { by, id: row.slice(4) })) }; });
  const asideTab = (key, label, D) => D && { key, label, panel: D.title === label ? Object.assign({}, D, { title: "" }) : D };   /* 보조창의 정보 옆에 부품 하나를 그리는 탭(구성의 side · 글로 온 panel) */
  /* 보조창에만 있던 부품 탭(구성의 side)은 개별 페이지에도 같은 이름의 탭으로 — 같은 페이지는 어디서 열어도 똑같이(대표 261224). 페이지에서만 보이는 탭(변경이력) 앞에 놓음 */
  const SIDE = (m.side || []).map((x) => { const t = asideTab("side:" + x.name, x.name, subs[x.part]), M = (x.more || []).map((k) => subs[k]).filter(Boolean); if (t && x.after) t.after = x.after; return t && M.length ? Object.assign(t, { panel: [t.panel].concat(M) }) : t; }).filter(Boolean);   /* more = 같은 탭 아래에 이어 놓는 부품(수업의 학습기록 아래 과제 · 테스트, 대표 261226) */
  const withSide = (T) => { if (!T.length || !SIDE.length) return T; const n = T.findIndex((t) => t.alone), at = n < 0 ? T.length : n; return tabSeat(T, SIDE, at); };
  /* 본문(구성의 doc 칸) = 정보 바로 다음 탭 — 보조창과 개별 페이지에 같은 이름으로(대표 270102) */
  const DOC = m.fields.filter((f) => f.doc && COLS[f.key]).slice(0, 1).map((f) => ({ key: "doc", label: typeof f.doc === "string" ? f.doc : "본문", icon: "edit", doc: f.key }));
  const withDoc = (T) => { if (!T.length || !DOC.length) return T; const n = ofs.findIndex((p) => p.info) + 1; return T.slice(0, n).concat(DOC, T.slice(n)); };
  /* 탭의 추가 = 주인의 딸린 선언에서 추가 창만 빌림(구성의 탭 adder — 목록은 레이아웃이 그림, 대표 261228 "정보탭 말고는 딸린 부품은 없을거야") */
  const lend = (p, row) => { const D = p.adder && !SEAL && subs[p.adder]; return D && D.live ? { name: D.noun + " 추가", why: () => "", open: async (o) => { const L = D.live(row); await L.m.load(); const end = () => L.off(); if (!L.m.start) return end(), null; return L.m.start(o.at, (job) => job.run(), o.notice, (meta, go) => go({ over: () => { end(); if (o.over) o.over(); }, flat: o.flat, home: o.home, at: o.at, now: o.now }), (said) => { if (o.done) o.done(said); }   /* said = 다른 구분으로 적었을 때의 알림 글(과제를 추가했습니다) */); } } : null; };
  /* 현황 탭의 메뉴 카드(mine = 주인 id 가 든 열) = 그 메뉴를 이 주인의 것만 — 탭마다 한 번만 만듦 */
  const mineOnly = (b, row) => { const K = new Map(), C = Object.values(b.cardIs || {}); return (key, apart = "") => { const at = key + apart, c = C.find((x) => x.menu === key && x.mine), x = c && SPEC.at(key); if (!x) return null; if (!K.has(at)) K.set(at, serverList(x, SPEC.own(x), DEEP, { by: c.mine, id: row.slice(4), row, key: m.key, say: (k) => words(row, k) })); return K.get(at); }; };
  /* 탭 아이콘 = 그 탭이 여는 DB의 아이콘(대표 270102) — 메뉴의 것 · 구성에 적은 것 · 이음 줄이면 건너편 자료의 것 */
  const tabIcon = (p) => { const M = p.menu, to = M && M.page && SPEC.at(M.page), d = p.icon || (to && to.icon) || (M && M.icon); return !p.info && d ? { icon: d } : {}; };
  const itemTab = (p) => Object.assign({ key: p.key, label: p.label }, plan && plan.tab === p.label && { plan: plan.open }, p.alone && { alone: true }, p.info ? INFO : TABLE, tabIcon(p), p.wait ? { wait: true } : p.board ? { icon: "grid" /* 대시보드 보기의 아이콘(page/viewpop.js LAY) */, board: (row) => ({ m: Object.assign({ key: m.key + "#" + p.label, name: p.label, nav: "month" }, p.board), now: {}, listOf: mineOnly(p.board, row), facts: (day) => call({ op: "personBoard", branch: HERE() || String(cellOf(row, "관id") || "").split(",")[0], who: p.board.who, id: row.slice(4), month: day.slice(0, 7) + "-01" }).catch(() => ({ ok: false })) }) } : p.days ? { spec: (row) => dayList(p.days, DEEP, { by: p.by, id: row.slice(4), adds: SEAL ? [] : dayAdds(p, row) }, { call, branch }) } : p.menu ? { spec: (row) => { const d = dayAt(row); return serverList(p.menu, SPEC.own(p.menu), DEEP, { by: p.by, id: p.idBy ? String(cellOf(row, p.idBy) || "") : row.slice(4), with: p.match ? Object.fromEntries(Object.entries(p.match).map(([k, c]) => [k, cellOf(row, c)])) : null /* 구성의 match { 탭의 열: 주인 줄의 열 } = 주인 줄의 값(기간 · 구분)을 이어받아 거름 · idBy = 주인 줄의 그 열 값으로 이음(학습보고서의 학생 탭 — 대표 261228) */, row, key: m.key, say: (k) => words(row, k), range: p.term === "owner" && rows.span ? { from: rows.span.from, to: rows.span.to, fixed: true } /* 주인 목록의 기간(달)에 묶임 — 탭 안에서는 넘기지 않음 */ : p.term === "row" && d ? Object.assign({ fixed: true }, span("month", d)) /* 주인 줄의 달에 묶임 */ : !p.free && d ? { from: d, to: d } : null, free: !!p.free, adder: lend(p, row) }); } } : {});
  /* 추가할 수 있는가: 서버가 꼭 있어야 할 칸을 알려 주고 · 그 칸을 모두 여기서 적을 수 있고 · 늘 거는 조건의 값을 새 줄에 넣을 수 있을 때 */
  const adds = m.add !== false && (!whose || m.own || m.tie) && m.table && need.length && need.every((k) => COLS[k] && !COLS[k].ro) && Object.keys(m.where || {}).every((k) => k === "not" || m.set || (COLS[k] && COLS[k].c));
  /* 달력 블록의 색으로 쓸 칸 값의 색 이름 — 값이 여럿이거나 비면 "" · 체크는 켬 · 끔 두 색(시간표의 보강 = 수업 구분의 보강 · 정규 색) */
  const paint = (row, k) => { const own = m.fields.find((f) => f.key === k); if (own && own.link && own.at && !COLS[k].opts) return HUE.by(homeView(own.link), idsOf(cellOf(row, own.at))[0]) || ""; const V = words(row, k).split(", ").filter(Boolean); if (COLS[k].input !== "체크") return V.length === 1 ? (optsOf(k).find((x) => x.v === V[0]) || {}).c : ""; const on = val(row, k) === true; return m.weekly && /^보강/.test(k) ? colorOf("lesson_event_kind", on ? "보강" : "정규") : on ? "파랑" : "회색"; };
  const optsOf = (k) => { const c = COLS[k], L = c && c.opts; return ((typeof L === "function" ? L() : L) || []).map((x) => (typeof x === "object" ? x : { v: x })); };
  /* 등록(대표 261226): 주인(클래스)의 탭에서 다른 메뉴의 줄(교재)을 눌러 넣고 뺌 — 구성의 enroll { menu 고를 메뉴, at 이 목록에서 그 줄의 id 열, same 주인과 같아야 하는 열(영역), t · own · c 새 줄의 표 · 주인 칸 · 고른 것 칸 }. 보드(view/page.js)가 받아 「등록」 단추로 씀 */
  const EN = whose && !SPEC.lock && !SEAL && m.enroll && SPEC.at(m.enroll.menu) && SPEC.at(whose.key) ? m.enroll : null; let POOL_LIST = null, POOL_OWNER = null;
  const pool = EN && { name: EN.name || "등록", by: EN.same || "", list: () => POOL_LIST || (POOL_LIST = serverList(SPEC.at(EN.menu), SPEC.own(SPEC.at(EN.menu)), DEEP)), idOf: (row) => idsOf(cellOf(row, EN.at))[0] || "",
    same: async () => { if (!EN.same) return ""; POOL_OWNER = POOL_OWNER || serverList(SPEC.at(whose.key), SPEC.own(SPEC.at(whose.key)), DEEP); const r = await POOL_OWNER.load(); return r && r.ok ? String(POOL_OWNER.text(whose.row, EN.same) || "") : ""; },
    add: async (id) => { const r = await call({ op: "create", branch: branch(), items: [{ t: EN.t, values: { [EN.own]: whose.id, [EN.c]: id } }] }).catch(() => null); return r && r.ok ? { ok: true } : { ok: false, why: say(r ? r.why : "net") }; } };
  const mapped = m.part === "과목지도" && !whose && m.table && !m.readonly, GR = { edits: mapped, branch, val: words, id: cellOf, at, lists: all, opts: (k) => optsOf(k).map((x) => x.v), tone: (k, v, c) => toneOf(c || (optsOf(k).find((x) => x.v === v) || {}).c) }, grid = GRIDS[m.part] && GRIDS[m.part](GR);
  const when = COLS[m.date] && !COLS[m.date].ro && COLS[m.date].input === "날짜";
  /* 자기 칸이 없거나 조건으로만 읽는(숨은) 값(휴가 종류의 단위) = 지금 고른 줄(구성의 sets)에서 바로 — 아직 저장 전인 줄도 같게 */
  const pull = (get) => (k) => { const f = (!COLS[k] || COLS[k].hidden) && m.fields.find((x) => x.pick && x.sets && x.sets[k]); if (!f) return get(k); const x = all(f.pick).find((q) => at(q, "이름") === get(f.key)); return x ? at(x, f.sets[k]) : ""; };
  /* 고르면 다른 칸도 채움(구성의 sets · clears) — 시즌 → 기간. 저장과 되돌리기는 한 묶음 */
  const fills = (k, v) => { const T = heads(k, v); if (T) return T; const f = m.fields.find((x) => x.key === k); if (!f || !f.sets) return {}; if (!v) return Object.fromEntries((f.clears || []).map((c) => [c, ""])); const x = all(f.pick).filter(mineOf(f.pick)).find((q) => at(q, "이름") === v); return !x ? {} : Object.fromEntries(Object.entries(f.sets).map(([c, from]) => [c, dayOf(at(x, from)).replace(/-/g, ".")])); };
  return withExtra({
    key: m.key, title: m.name, icon: m.icon, tone, noun: m.noun, cuts: parts.map((c) => Object.assign({ count: counts(m, c.label) }, TABLE, c)), tabs: [Object.assign({ key: "list", label: m.name }, TABLE)],
    heads: () => Object.keys(COLS).map((k) => Object.assign({ key: k }, COLS[k])) /* 읽기 전에 아는 열 — 불러오는 중의 화면(view/wait.js) */, load, text: (row, k) => { if (joinOf(k)) return words(row, k); const v = val(row, k), fu = UNIT_AT[k], u = fu && v !== "" && /\d$/.test(String(v)) ? String(val(row, fu) || "") : ""; return u ? withUnit(v, u) : v; } /* 단위가 붙는 칸(범위)은 보일 때만 단위를 붙임 — 숫자로 끝나는 값에만 */, value: val, fixed: (row, k) => !(STU.cell(row, k) || {}).src || SAME.some((f) => f.key === k && idsOf(cellOf(row, f.same.at)).length > 1) /* 여러 자료가 붙은 줄은 어느 것의 색인지 알 수 없음 */ /* 이 줄의 이 칸은 고칠 주소가 없음 — 여러 자료를 이어 붙인 목록의 남의 줄(과제 · 테스트) */, save: X.save || (Object.keys(SURE).length ? sureSave : HEAD ? subSave : SAME.length ? saveRows : STU.save), show: STU.show, unshow: STU.unshow, preview: STU.preview, trash: STU.trash, restore: STU.restore, watch: (f) => { const A = [STU.watch(f), PH.watch(f)].concat(BR.includes(m.view) ? [LOGOS.watch(() => f([]))] : m.view === SCH ? [SCHOOLS.watch(() => f([]))] : []); return () => A.forEach((x) => x()); }, photo: SHOT, newOf, narrow, inside: m.inside || GATHER || VIA ? inside : whole || false, peek, self: !!m.self, renamed: (f) => { NAMED.add(f); return () => NAMED.delete(f); },
    over: m.chart ? (rows) => trendBand(rows, m.chart, STU.cell && ((row, k) => cellText(STU.cell(row, k))), ((o) => (typeof o === "function" ? o() : o))((COLS[m.chart.by] || {}).opts)) : null,
    callOf,
    make: adds && !m.self && !block ? Object.assign({ need, free: (k, get) => { const f = m.fields.find((x) => x.key === k); return !!f && !!f.when && !condOf(f.when, now())(pull(get)); }, unit: m.unit, fills, add: (L) => STU.add(L.map(noHead)), sync: STU.sync, why: blocked, fit, sure: (m.acts || []).flatMap((a) => Object.keys(a.set || {})).filter((k) => MK.start && (MK.start[k] || {}).is) /* 줄 단추로만 옮기는 상태(공지 중 ↔ 이전 공지)는 어느 탭에서 써도 정해진 처음 값 */, follow, twin, ask: MK.ask, direct: MK.direct, one: !!(whose && whose.by && MK.one && m.fields.some((f) => MK.one.includes(f.key) && (f.at || f.key) === whose.by)) /* 이 주인의 탭에서는 한 번에 하나(학생의 수강) — 새 줄의 보조창이 바로 열림(대표 270102) */, owned: whose && whose.by ? m.fields.filter((f) => (f.at || f.key) === whose.by).map((f) => f.key) : [] /* 주인이 정해 주는 칸(학생의 상담 탭 › 학생) — 새 줄에서 묻지 않음 */, many: MK.many, days: DAYS_IN, name: MK.name, seek: FOUND[MK.find] && finder(MK.find, { call, form: HF, noun: m.noun }) }, X.make) : null, adder: (whose && whose.adder) /* 탭이 주인에게서 빌린 추가 창은 그 메뉴가 「추가 없음」이어도 엶(수업의 학습기록 탭 — 모아 보는 메뉴 자체에는 추가가 없음) */ || (m.add === false ? null : issue || (block && SPEC.at(m.key) ? block : null) || adder || newOne), chips, sort: m.sort, todo: m.todo, get bare() { return !BRANCH.list().length; }, empty: m.self && wide() ? "관을 하나 선택해 주세요" : m.empty, help: m.help,
    /* 요일만 있는 줄(시간표): 달력에서는 보는 기간의 그 요일마다, 색 = 클래스(여럿이면 회색) */
    fills, pull, free: FREE, paint, tintOf: (row, k) => paint(row, k) || (k === "구분" ? HUE.learn(m.view, (c) => cellOf(row, c)) : "") /* 뒷칸 칩의 색 — 고르기 값의 색, 학습기록의 구분은 구분 색 */, ...(m.weekly && { daysOn: (row, w) => (whose && Object.entries(m.weekly.past || {}).some(([k, V]) => V.includes(words(row, k))) ? [] : daysOn(m.weekly, words, row, w)), about: (row) => { const V = words(row, m.title).split(", ").filter(Boolean); const lab = labelOf(row) || (V.length > 1 && NM.many); /* 클래스가 여럿이면 「세션」, 클래스명은 둘째 줄(대표 261224) */ return { title: lab || nameOf(row), more: [lab && nameOf(row), ...["강사", "강의실"].map((k) => COLS[k] && words(row, k))].filter(Boolean).join(" · ") }; } }),
    /* 그 주부터 시간 수정(서버 splitTimetable): 그 주보다 먼저 시작한 줄이면 서버가 줄을 가르고 한 줄기로 묶음 — need(줄) 갈라야 하는가 · go(줄, { 열: 값 }) · undo(새 줄 id) */
    split: WK && WK.split && !FREE ? { need: (row) => { const a = dayOf(cellOf(row, WK.period[0])); return !!a && a < week().from; },
      go: (row, V) => call({ op: WK.split.op, id: String(row).replace(/^srv:/, ""), week: week().from, values: Object.fromEntries(Object.entries(V).filter(([k]) => WK.split.cols[k]).map(([k, v]) => [WK.split.cols[k], k === "요일" ? "일월화수목금토".indexOf(v) : v])) }).catch(() => ({ ok: false, why: "연결을 확인해 주세요" })),
      undo: (id) => call({ op: WK.split.op, id, undo: true }).catch(() => ({ ok: false, net: true, why: "연결을 확인해 주세요" })) } : null,
    weekly: WK && Object.assign(weekly(WK, WH), { twin: TWIN ? { key: TWIN.key, name: TWIN.name } : null }),
    span: WK ? { get unit() { return week().unit || wkUnit; }, fit(v, S) { const was = JSON.stringify(week()); calL = lookAt(v, S); return JSON.stringify(week()) !== was; }, now: week, day: () => day, label: () => week().label, go(n) { day = typeof n === "string" ? n : n ? stepAt(wkUnit, n) : now(); } } : unit && { fixed: FIXED /* 주인이 정한 기간 — 넘기는 단추가 없고 넘겨지지도 않음 */, get unit() { return (calL && rows.span.unit) || unit; }, now: () => rows.span, day: () => day, label: () => rows.span.label, go(n) { if (FIXED) return; day = typeof n === "string" ? n : n ? stepAt(unit, n) : now(); rows.span = termOf(); }, wide(from, to) { rows.span = { from, to, label: "" }; } /* 요약 화면이 여러 달을 한 번에 읽을 때만 — 읽은 뒤 go 로 되돌림 */, fit(v, S) { const was = JSON.stringify(rows.span); view = v; calL = lookAt(v, S); unit = { "주간": "week", "월간": "month", "일정목록": "month", "연간": "year", "교차": home === "day" ? "month" : home }[v] || m.long /* 달력이 아닌 보기에서 넘기는 단위(학사일정 = 한 학년도) */ || home; rows.span = termOf(); return JSON.stringify(rows.span) !== was; } }, expand: (row) => !!toWay(row), goTo, fix: SEAL && SPEC.at(m.key) ? SPEC.at(m.key).name + "에서 수정" : "",
    /* 목록에 없는 줄(저장 전 수업 · 다른 기간)도 그 줄의 페이지를 열 수 있게 같이 읽음 → 다시 읽어야 하는가 */
    room: m.table ? (row) => rowRoom(m.table, row.slice(4), COLS["댓글수"] ? Number(cellOf(row, "댓글수")) || 0 : 0) : null,   /* 줄마다 방 하나 — 머리의 말풍선이 채팅 칸에 엶 */
    send: m.send && m.send.bar !== false && !SEAL ? bulkSend(m.send, { call, here: HERE, span: () => rows.span }) : null,   /* 도구모음의 전송 단추(서버 선언 send) */
    hold: rows.hold ? (row) => { const id = row.slice(4); if (held === id || STU.rows().includes(row)) return false; held = id; return true; } : null,
    axes: (get) => Object.fromEntries(m.fields.filter((f) => f.grow && f.pick && f.under && COLS[f.key] && !COLS[f.key].ro).map((f) => { const U = m.fields.find((x) => x.key === f.under), u = () => String(get(f.under) || ""); return [f.key, { t: f.grow.table, name: f.name || f.key, keep: true, own: () => { const x = U && U.pick && all(U.pick).find((q) => at(q, "이름") === u()); return x ? { [f.grow.by]: x.row } : null; }, rows: () => all(f.pick).filter((x) => at(x, f.under) === u() && at(x, "사용") !== "false").sort((a, b) => at(a, "순서") - at(b, "순서")).map((x) => ({ id: x.row, name: at(x, "이름"), ord: Number(at(x, "순서")) })) }]; })),   /* 보드의 머리에서 바로 더하는 축(항목의 grow { table, by }) — get(열) = 지금 탭의 값 */
    axisTool: mapEdit({ call, lists: all, at, branch, form: HF }), pool, first: m.first,
    groupBy: m.groupBy, views: rowViews(m), every: every(m), viewFrom: parts.length ? null : m.viewFrom, grid, paper: paperOf(m, { id: cellOf, call, branch: HERE }) /* 법정 서식으로 인쇄(menus/papers.js) */, face: FACE[m.view], gridLink: LINK[m.part], gridTool: mapped ? mapEdit({ call, lists: all, at, branch, form: HF }) : null, hint, talk: talks ? roomOf : null, loose: (m.sub || []).filter((k) => !COLS[k]).map((key) => ({ key, label: key, input: "글", ro: LOCK, loose: true })), owner: headKey(m) !== m.title, cover: m.image && ((row) => { const v = val(row, m.image); return /^(https?|blob):/.test(v) ? v : ""; }), unit: m.unit, drop: m.table && !m.readonly && !m.keep ? { label: "삭제", sub: "휴지통으로", done: "휴지통으로 이동했습니다" } : null,
    jobs, plan, press, est: X.est, rowTitle: titleNow, titleNote: (row) => { const t = titleOf(row), id = t && headTwin && cellOf(row, headTwin.at), x = id && sayAt(headTwin.key).get(id); return x && t === whoIs(id).name && !twinAt(headTwin.key).get(id) ? x : ""; },   /* 제목이 학생 이름 그대로일 때 그 옆의 흐린 글 = 학교 학년(이름이 같은 학생은 제목에 이미 붙음) */
    people: (k) => { if ((!k || k === m.title) && (isStaff || m.view === STUDENTS)) return true; const f = m.fields.find((x) => x.key === (k || m.title)), x = f && f.link && SPEC.at(f.link); return !!x && (x.view === STUDENTS || faced(x.view)); } /* 이 줄(또는 이 열이 가리키는 자료)이 사람인가 — 목록 · 카드의 얼굴(대표 261231) */,
    rowSub: (row) => subOf(row).map((x) => x.label).join(" · "), rowSubs: asideSubs, headTitle, headSub, trail: (row) => { const L = trail(row); return m.path && L.length ? L.slice(0, -1).concat({ label: headTitle(row) || L[L.length - 1].label }) : L; }, rowIcon, headIcon: (row) => { const I = rowIcon(row), u = PIC && !I.face && !I.pic && !artOn(row) ? SHOT.url(row, PIC.key) : ""; return u ? Object.assign(I, { pic: u, whole: !PIC.square }) : I; }, rowBlank: (iconIs && !faced(iconIs.view) && iconIs.icon) || SPEC.icon(coverOf(m.view)) || m.icon /* 아직 저장 안 된 줄의 그림 = 저장되면 쓸 그 자료의 아이콘 */, faceEdit, markOf, notesOf, follow: !!m.follow, linksOf, tag: !!m.tag, leadIcon: ownIs && ((row) => ({ face: faced(ownIs.view) ? words(row, headIs.key) : "", icon: HUE.artBy(ownIs.view, cellOf(row, headIs.at)) || ownIs.icon, tone: kinTone(ownIs, cellOf(row, headIs.at)) })), rowState,
    sole: ofs.length > 0 && !ofs.some((p) => p.info) /* 구성에 정보 탭이 없음 = 딸린 탭만 */, aside: info("panel"), side: SIDE.concat(DOC), item: Object.assign({ tabs: m.self && !ofs.length ? [Object.assign({ key: "info", label: ((m.tabs || [])[0] || { name: "정보" }).name }, INFO)] : withDoc(withSide(ofs.map(itemTab))) }, info("page")),
  }, m, call);   /* 학원이 추가한 칸(menus/extra-cols.mjs) — 이 표를 보는 모든 입구에 같게 */
}
