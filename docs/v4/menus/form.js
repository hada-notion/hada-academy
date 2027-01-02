// 적어서 보내는 작은 창 — 메뉴 구성의 물을 칸(acts 의 ask.fields · make.fields · subs 의 add.fields)을 정보 줄로 그리고, 다 적으면 창구에 보낼 값으로 바꾼다. 어느 메뉴인지 모른다(창 = view/sub-win.js).
//   askForm(H, { fields, title, note, label, of(열) → 고른 줄의 값, day 누른 날짜, at0 { 열: 화면 글 } 처음부터 적힌 값, subs [딸린 목록 선언] 칸 아래에 놓을 것, home, at 창을 놓을 요소, notice, run({ v 창구 값 { key: 값 }, t 화면 글 { key: 글 } }) → Promise{ ok, why } }) → Promise(연 창 | null 못 읽음). 됐다는 답이면 닫히고, 아니면 적은 채로 남음
//     many([창구 값]) → Promise{ ok, why } = 엑셀의 여러 줄을 붙이면 한 번에 추가(없으면 받지 않음), unit = 셈말
//     H = { rows(보기, 기간) → Promise([줄] | null), list(목록) → 선택지, face(보기, 줄) → 표지, me 내 직원 id }
//   startOf(처음 값, 열 선언, { me(열) , day }) → 화면 값. 말: today · yesterday(어제) · now · me · tab · at(누른 날짜, 없으면 보는 날) · { is 값 } — { of 다른 항목 }은 부르는 쪽이 따라가게 함
// 꼴의 원본: 서버 저장소 docs/화면-창구-연결.md 판 160(ask · make) · 161(start · list · opts · 금액)
import { condOf } from "../core/cond.mjs?v=9ceedcc8";
import { ask } from "../core/ask.js?v=9ceedcc8";
import { manyCells } from "../core/many-cells.mjs?v=9ceedcc8";
import { check as checkText } from "../inputs/text/logic.mjs?v=9ceedcc8";
import { plan } from "../paste/logic.mjs?v=9ceedcc8";
import { textRows } from "../paste/read.mjs?v=9ceedcc8";
import { josa } from "../core/josa.mjs?v=9ceedcc8";
import { dayOf, step, ymd } from "../core/span.mjs?v=9ceedcc8";
import { cellText, codec } from "../server/rows.mjs?v=9ceedcc8";
import { cellBoard } from "../cells/draw.js?v=9ceedcc8";
import { subWin } from "../view/sub-win.js?v=9ceedcc8";
import { allCols, newGroups } from "../view/side-tabs.mjs?v=9ceedcc8";
import { columns } from "./fields.mjs?v=9ceedcc8";

const at = (x, k) => cellText(x.cells[k]), nameOf = (x) => at(x, "제목") || at(x, "이름"), z2 = (n) => String(n).padStart(2, "0"), WON = /금액|숫자/;
const dated = (f, x) => { const n = (f.label && at(x, f.label)) || nameOf(x), d = f.dates && dayOf(at(x, f.dates.col)).replace(/-/g, "."); return !d || n.includes(d) ? n : d + " " + n; };   /* 날짜로 고르는 줄은 언제인지 보이게 */
export function startOf(x, c, X) {
  if (x == null) return ""; if (typeof x === "object") return x.is == null ? "" : x.is;
  if (x === "me") return X.me(c); if (c.input !== "날짜" || x === "tab") return "";
  const d = new Date(), day = (x === "at" && X.day ? X.day : x === "yesterday" ? step("day", ymd(d), -1) : ymd(d)).replace(/-/g, "."), t = z2(d.getHours()) + ":" + z2(d.getMinutes());
  return c.kind === "시각" ? (x === "now" ? t : "") : c.kind === "달" ? day.slice(0, 7) : c.kind === "날짜시각" ? day + " " + t : day;
}
/* 고를 줄: 조건(when · where)에 맞는 것만 · dates = 그 줄의 날짜(after) 다음 날부터 days 일 */
async function choices(H, f, of) {
  const D = f.dates, from = D && step("day", dayOf(of(D.after)), 1), span = D && { from, to: step("day", from, D.days - 1) }, R = await H.rows(f.pick, span); if (!R) return null;
  const ok = [f.when && f.when.col ? f.when : null, f.where].map((w) => condOf(w, ymd(new Date())));
  return R.filter((x) => ok.every((hit) => hit((k) => at(x, k))) && at(x, "사용") !== "false" && !(f.out || []).includes(String(x.row).replace(/^srv:/, "")) && (!D || (dayOf(at(x, D.col)) >= span.from && dayOf(at(x, D.col)) <= span.to)))
    .sort((a, b) => at(a, "순서") - at(b, "순서") || nameOf(a).localeCompare(nameOf(b), "ko", { numeric: true }));
}
export async function askForm(H, o) {
  const F = o.fields, picked = {}, got = await Promise.all(F.map((f) => (f.rows ? [] : f.pick ? choices(H, f, o.of) : []))); if (got.includes(null)) { o.notice("선택할 목록을 읽지 못했습니다"); return null; } if (!o.at.isConnected) o.at = document.body;   /* 누른 사이 표가 다시 그려져 단추가 바뀌었어도 창은 엶 */
  F.forEach((f, i) => { if (f.pick) picked[f.key] = got[i]; });
  const COLS = columns({ key: "", fields: F }, { opts: (list) => ({ opts: () => H.list(list), edit: H.edit && (() => H.edit(list)) }), pick: (view, key) => ({ opts: () => picked[key].map((x) => Object.assign({ v: x.row, t: [dated(F.find((f) => f.key === key), x), H.twin && !(F.find((f) => f.key === key) || {}).fixed /* 걸러 놓은 고를 줄(이 수업 학생들의 교재)도 사람 글 없이 */ && !(F.find((f) => f.key === key) || {}).mine /* 주인(이 학생)의 것만 고르는 칸 = 누구 것인지 덧붙이지 않음(대표 261227) */ && H.twin(view, picked[key])(x)].filter(Boolean).join(" · ") }, H.face((F.find((f) => f.key === key) || {}).face || view, x), H.pic && H.pic(x) && { pic: H.pic(x) })), edit: H.pickEdit && !(F.find((f) => f.key === key) || {}).fixed /* fixed = 걸러 놓은 고를 줄(이 수업 학생들의 교재 · 그 교재의 단원) — 여기서는 선택만, 손잡이 · ⋯ 없음(대표 261227) */ && (() => H.pickEdit(view)), ...(H.go && (F.find((f) => f.key === key) || {}).go ? { go: (v) => { const f = F.find((q) => q.key === key), x = picked[key].find((q) => q.row === v), id = x && at(x, f.go[1]); if (id) { w.close(); H.go(f.go[0], id); } } } : {}) /* go [메뉴, id 열] = ⋯ 가 그 자료의 페이지를 엶 */ }) });
  const V = {}, cols = F.filter((f) => COLS[f.key]).map((f) => { const { lead, pinned, when, max, ...c } = COLS[f.key]; if (typeof max === "number") c.max = max; if (!(f.pick && when && when.col)) c.when = when; if (f.need === true) { c.req = true; c.must = true; /* 이름 옆 * — 보조창의 꼭 적을 칸과 같은 표시 */ } if (f.fixed) c.sys = false;   /* 고르기만 하는 줄 — 손잡이 · ⋯ 없음 */ if (f.none) c.empty = () => f.none((k) => V[k]);   /* none(값 읽기) = 고를 것이 없을 때 알릴 까닭 */ if (f.unitBy) c.unit = () => { const x = (picked[f.unitBy.col] || []).find((q) => q.row === V[f.unitBy.col]); return x ? at(x, f.unitBy.cell) : ""; };   /* unitBy = 다른 칸에서 고른 줄의 단위가 값에 붙어 보임(범위 ← 고른 교재의 단위) */ return Object.assign(c, { key: f.key }); });
  cols.forEach((c) => { const x = F.find((f) => f.key === c.key).start; V[c.key] = startOf(x, c, { me: (q) => (H.me && picked[q.key] && picked[q.key].some((r) => r.row === H.me) ? H.me : ""), day: o.day }); }); F.forEach((f) => { if (f.start && f.start.of) V[f.key] = V[f.start.of]; });
  Object.entries(o.at0 || {}).forEach(([k, v]) => { const x = picked[k] ? picked[k].find((q) => nameOf(q) === v) : { row: v }; if (k in V && x) V[k] = x.row; });
  /* rows(값 읽는 함수) = 다른 칸에 따라 달라지는 고를 줄 — 줄이 바뀌면 모두 골라 놓음(뺄 것만 뺌) */
  const lastOf = {}, fill = () => F.filter((f) => f.rows).forEach((f) => { const L = f.rows((k) => V[k]), all = L.map((x) => x.row).join(", "); picked[f.key] = L; if (lastOf[f.key] !== all) { lastOf[f.key] = all; V[f.key] = f.loose ? "" : f.first ? f.first(L) : all; }   /* loose = 골라 두지 않음(고를 것만 바뀜) */ }); fill();
  const get = (k) => V[k], shows = (c) => condOf(c.when)(get), seen = () => cols.filter(shows), field = (k) => F.find((f) => f.key === k), empty = (k) => String(V[k] == null ? "" : V[k]).trim() === "" || V[k] === false;
  /* 고른 줄에서 오는 값: fill = 고르면 넣어 주는 값 · max = 넘을 수 없는 값 */
  const from = (col) => { const f = seen().map((c) => field(c.key)).find((q) => q.pick && picked[q.key].some((x) => x.cells[col])), x = f && picked[f.key].find((r) => r.row === V[f.key]); return x ? { t: at(x, col), name: nameOf(x) } : null; };
  function save(k, v) { const was = F.filter((f) => f.fill).map((f) => [f, (from(f.fill) || {}).t]), old = V[k]; V[k] = v; const S = field(k), got = S && S.sets && v && picked[k] && picked[k].find((x) => x.row === v); if (S && S.sets) Object.entries(got ? S.sets : Object.fromEntries((S.clears || []).map((c) => [c, ""]))).forEach(([c, x]) => { if (c in V) V[c] = got ? at(got, x).replace(/-/g, ".") : ""; }); was.forEach(([f, t]) => { const n = from(f.fill); if (n && f.key !== k && (empty(f.key) || V[f.key] === t)) V[f.key] = n.t; }); F.forEach((f) => { if (f.start && f.start.of === k && (empty(f.key) || V[f.key] === old)) V[f.key] = v; }); fill(); w.refresh(); }
  function out(V1 = V) {
    const v = {}, t = {};
    for (const c of seen()) { const f = field(c.key), x = V1[c.key], a = codec(c); if (String(x == null ? "" : x).trim() === "" || x === false) { if (c.as === "bool" && f.start) v[c.key] = "false"; continue; } const z = a && a.to ? a.to(x) : { v: x }; if (z.why) return { why: c.label + " · " + z.why }; v[c.key] = o.numbers && WON.test(f.kind || "") ? Number(z.v) : z.v; t[c.key] = x; }
    return { v, t };
  }
  /* check = 여럿을 고르는 칸을 오른쪽 칸의 체크 목록으로(시간표의 학생 등록과 같은 부품 cells/draw.js — 대표 261226). 값은 왼쪽 칸과 같은 V 에 */
  const CK = F.find((f) => f.check && f.rows && COLS[f.key]) /* 보조창 안(flat)에서도 같은 체크 목록 — 적는 칸 아래에(대표 261229 "시간표에서 사용하는 부품과 동일하게") */, ckCol = CK && cols.find((c) => c.key === CK.key), ON = "체크"; let ckDraw = () => {};
  const ckIds = () => String(V[CK.key] || "").split(",").map((x) => x.trim()).filter(Boolean), ckM = CK && { state: () => "ok", load() {}, watch(fn) { ckDraw = fn; return () => { ckDraw = () => {}; }; }, ways: [ON],
    cells() { if (!shows(ckCol)) return []; const on = new Set(ckIds()); return ckCol.opts().map((x) => ({ k: x.v, t: "", name: x.t, note: (CK.tail && CK.tail(x.v, get)) || "" /* tail = 줄 끝의 흐린 덧글(최근 학습 — 이름과 섞지 않음, 대표 261229) */, ...(CK.group ? CK.group(x.v) : {}) /* 묶음 머리(클래스 n/n — 시간표의 학생 등록과 같음) */, state: on.has(x.v) ? ON : "", tip: "" })); },
    say: () => ckIds().length + (CK.unit || "명"), none: () => "",
    set(E) { const on = new Set(ckIds()); E.forEach((x) => (x.v ? on.add(x.k) : on.delete(x.k))); V[CK.key] = picked[CK.key].map((x) => x.row).filter((k) => on.has(k)).join(", "); ckDraw(); } };
  const ckSide = CK && { title: CK.name, note: "", plain: true, shown: () => shows(ckCol), draw(at) { const b = cellBoard(at, { title: "", live: () => ({ m: ckM, off() {} }) }, { row: null, first: true, run: null, notice: o.notice }); return { refresh: () => ckDraw(), destroy: () => b.destroy() }; } };
  let busy = false; const none = F.find((f) => f.pick && !f.rows && f.need && !picked[f.key].length && shows(cols.find((c) => c.key === f.key) || {}));   /* 처음에 보이는 칸만 — 할증일 때만 묻는 청구 항목은 할인을 넣는 데 상관없음 */
  /* top = 주인 줄에서 온 읽기 줄 묶음(기본: 클래스 · 수업일 · 수업시간) + 적는 칸 묶음의 제목 — 정보 탭과 같은 모양(대표 261229) */
  const TOP = o.top && o.top.rows.length ? o.top.rows.map((r, i) => ({ key: "~" + i, label: r.label, input: "글", ro: true, t: r.t })) : null, main = CK ? cols.filter((c) => c !== ckCol) : cols;
  const w = subWin(o.home, { title: o.title, note: [o.note, none && "선택할 수 있는 " + none.name + josa(none.name, "이", "가") + " 없습니다"].filter(Boolean).join(" · "), stay: true, flat: o.flat, tabs: o.tabs, subs: o.subs, side: ckSide || undefined, rows: main, groups: o.flat && o.panel ? newGroups(allCols(o.panel.cols, main), o.panel.groups, o.panel.hide, []) /* 그 자료의 보조창과 같은 묶음(대표 270103) */ : TOP ? [{ title: o.top.title, rows: TOP }, { title: o.top.name, rows: main }] : null, shows, value: (k) => (k[0] === "~" ? TOP[+k.slice(1)].t : V[k] == null ? "" : V[k]), save, notice: o.notice, over: o.over || (() => {}), done: { label: o.label, async run() {
    if (busy) return; const must = (f) => f.need === true || (!!f.need && condOf(f.need)(get)), miss = seen().filter((c) => must(field(c.key)) && empty(c.key)), none1 = miss.map((c) => (field(c.key).none ? field(c.key).none(get) : "")).find(Boolean); if (none1) return o.notice(none1); /* 고를 것이 없어서 빈 칸은 그 까닭을("학생을 선택해 주세요"만으로는 왜인지 모름) */ if (miss.length) return o.notice(miss.map((c) => c.label).join(" · ") + josa(miss[miss.length - 1].label, "을", "를") + (miss.every((c) => ["고르기", "날짜"].includes(c.input)) ? " 선택해 주세요" : " 적어 주세요"));
    const over = seen().map((c) => [c, typeof field(c.key).max === "string" && from(field(c.key).max)]).find(([c, m]) => m && m.t !== "" && Number(V[c.key]) > Number(m.t)); if (over) return o.notice(over[1].name + "의 신고 금액 " + Number(over[1].t).toLocaleString("ko-KR") + "원까지 적을 수 있습니다");
    const x = out(); if (x.why) return o.notice(x.why); busy = true; const r = await o.run(x); busy = false; if (r && r.ok) w.close(); else if (r && r.why) o.notice(r.why);
  } } }); w.at(o.at);
  /* many(적은 것들) = 엑셀에서 복사한 여러 줄을 이 창에 붙이면 한 번에 추가(대표 261223 붙여넣기 약속 그대로 — 밖에서 온 것은 직접 적는 칸과 이름이 똑같은 고르기 칸만, 한 번 묻고 넣음). 하나라도 틀리면 아무것도 넣지 않고 몇째 줄인지 알림 */
  if (o.many) w.el.addEventListener("paste", async (e) => {
    const text = e.clipboardData ? e.clipboardData.getData("text/plain") : ""; if (!manyCells(text)) return; e.preventDefault(); e.stopPropagation(); if (busy) return;
    const must = seen().filter((c) => field(c.key).need === true).map((c) => c.key), p = plan(textRows(text), { cols: seen(), order: seen().map((c) => c.key), rows: [], at: null, fresh: true, need: must, value: () => "", check: (c, t) => (c.input === "날짜" ? { v: t, err: "" } : checkText(c, t)), have: [] }); if (p.why) return o.notice(p.why);
    const L = p.add.map((x, n) => { const bad = Object.keys(x).find((k) => x[k] && x[k].err), V1 = Object.assign({}, ...cols.filter((c) => field(c.key).start).map((c) => ({ [c.key]: V[c.key] })), x), miss = must.find((k) => !(k in V1) || String(V1[k]).trim() === ""), name = (k) => cols.find((c) => c.key === k).label; if (bad) return { why: n + 1 + "번째 줄 " + name(bad) + " · " + x[bad].err }; if (miss) return { why: n + 1 + "번째 줄 · " + name(miss) + josa(name(miss), "이", "가") + " 비어 있습니다" }; const z = out(V1); return z.why ? { why: n + 1 + "번째 줄 " + z.why } : z; });
    const bad = L.filter((x) => x.why); if (bad.length) return o.notice(bad[0].why + (bad.length > 1 ? " (수정할 줄 " + bad.length + "개)" : "") + " · 아무것도 넣지 않았습니다"); if (!L.length) return o.notice("넣을 줄이 없습니다");
    const won = seen().find((c) => field(c.key).kind === "금액"), sum = won && L.reduce((a, x) => a + (Number(x.v[won.key]) || 0), 0), unit = o.unit || "줄";
    if (!(await ask({ title: L.length + unit + " 새로 추가할까요?", lines: [won && won.label + " 합계 " + sum.toLocaleString("ko-KR") + "원", p.miss && "목록에 없는 이름이라 뺀 값 " + p.miss + "개", p.pick && "선택하는 칸이라 뺀 값 " + p.pick + "개", p.skip.length && "넣지 않은 열: " + p.skip.join(", ")].filter(Boolean), ok: "추가" }))) return;
    busy = true; const a = await o.many(L.map((x) => x.v)); busy = false; if (a && a.ok) { w.close(); o.notice(L.length + unit + " 추가"); } else o.notice((a && a.why) || "추가하지 못했습니다");
  }, true);
  return w;
}
