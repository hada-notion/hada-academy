// 학교 › 시험성적의 시험표 — 첫 목록의 줄 하나 = 시험(1학기 중간고사 · 3월 모의고사 …), 한 학년도씩 늘 있음. 줄을 누르면 그 시험의 개별 페이지 = 학교 × 학년 목록(학사일정의 시험에서 저절로), 그 보조창 = 응시 학생(학생 × 과목에 점수 · 등급 · 등수 · 응시 인원) · 범위(과목마다 시험일 · 교재와 단원) · 정보
//   examList(m 메뉴 구성, { call 창구 }) → 명세(server-list.js 와 같은 꼴). 줄 열쇠 = 시험 'round:학년도~종류~회차' · 학교 학년 'exam:학교~학년~회차'
//   전국 모의고사는 서버의 날짜표(days)에서 나옴 — 학사일정에 줄이 없는 학교는 event_id 없이 오고, 처음 적을 때 openMock 이 그 줄을 만듦. 자체 모의고사 = 「모의고사 추가」(addMock)
//   어떤 시험 · 누가 응시하는가는 서버가 셈(schoolExams · examTakers) — 화면은 만들지 않고 적은 값만 보냄(saveSchoolScore · addExamSubject · addExamRange · addScoreFile)
//   읽기 모드 = 빈 칸은 바로 적음(이어 적는 목록), 적힌 칸은 편집 모드에서만. 편집 모드 = 모아 두었다가 「저장」
// 정한 것: 서버 저장소 docs/결정/db/학교시험-자동-생성.md(대표 261209) · docs/결정/db/성적-등급은-시험과-입학-연도로.md · docs/결정/화면/시험성적-화면.md(대표 261231)
import { dayOf, step, ymd } from "../core/span.mjs?v=84a95104";
import { css, esc, put, style } from "../core/dom.js?v=84a95104";
import { popMenu } from "../core/menu.js?v=84a95104";
import { fillBoard } from "../cross/fill.js?v=84a95104";
import { icon } from "../icons/icon.js?v=84a95104";
import { MODE } from "../info/mode.mjs?v=84a95104";
import { infoModes } from "../info/modes.js?v=84a95104";
import { seg, segCss } from "../page/seg.js?v=84a95104";
import { BRANCH } from "../server/branch.js?v=84a95104";
import { optionLists } from "../server/options.mjs?v=84a95104";
import { cellText, say } from "../server/rows.mjs?v=84a95104";
import { inputOf } from "../view/inputs.js?v=84a95104";
import { listCss, subList } from "../view/sub-list.js?v=84a95104";
import { stepIn } from "../view/sub-win.js?v=84a95104";
import { askForm } from "./form.js?v=84a95104";
import { cuts } from "./fields.mjs?v=84a95104";
import { WHAT, bad, percent, saved, shown } from "./exam.mjs?v=84a95104";
import { partList } from "./part-list.js?v=84a95104";

const examCss = css`
.ex-h{display:flex;align-items:center;justify-content:space-between;gap:var(--간격-기본);padding-bottom:var(--간격-기본);color:var(--회색-6)}
.ex-h>span{white-space:nowrap}
`;
const RO = "시험은 학사일정에서 저절로 만들어집니다 · 점수는 보조창에서 적어 주세요", TONE = ["강조-연함", "강조-진함"], STATE = [["대상 없음", "회색"], ["예정", "회색"], ["입력 대기", "주황"], ["입력 완료", "초록"]], KINDS = [["지필고사", "파랑"], ["모의고사", "보라"]];
/* 해마다 늘 있는 지필고사 */
const PAPER = ["1학기 중간고사", "1학기 기말고사", "2학기 중간고사", "2학기 기말고사"];
const ROUNDS = [["제목", "시험", "글", { lead: true, pinned: true }], ["종류", "종류", "고르기", { hidden: true }] /* 탭이 이미 가름 */, ["학년", "학년", "고르기", { multi: true }], ["시작", "시작일", "날짜"], ["끝", "종료일", "날짜"], ["학교", "학교", "글", { unit: "곳", align: "right" }], ["응시", "응시", "글", { unit: "명", align: "right" }], ["입력", "입력", "글", { align: "right" }], ["상태", "상태", "고르기"]];
const COLS = [["학교", "학교", "글", { lead: true, pinned: true }], ["학년", "학년", "고르기"], ["시작", "시작일", "날짜"], ["끝", "종료일", "날짜"], ["과목", "과목", "글"], ["응시", "응시", "글", { unit: "명", align: "right" }], ["입력", "입력", "글", { align: "right" }], ["상태", "상태", "고르기"]];
/* 학년도 = 3월 ~ 다음 해 2월 */
const yearOf = (d) => +d.slice(0, 4) - (+d.slice(5, 7) < 3 ? 1 : 0), term = (d) => { const y = yearOf(d); return { from: y + "-03-01", to: ymd(new Date(y + 1, 2, 0)), label: y + "학년도" }; }, dot = (d) => (d || "").replace(/-/g, ".");
const key = (s, a) => s + "|" + a, safe = (t) => t.replace(/[^\p{L}\p{N} .()-]/gu, "_") /* 주소에 놓이는 열쇠 */, cols = (L, grades) => L.map(([k, label, input, x]) => { const opts = { 종류: KINDS, 상태: STATE }[k]; return Object.assign({ key: k, label, input, ro: RO }, input === "날짜" && { kind: "날짜" }, x, opts && { opts: opts.map(([v, c]) => ({ v, t: v, c })) }, k === "학년" && { opts: grades }); });
const roundKey = (x) => "round:" + [x.year, x.kind, safe(x.round)].join("~");
export function examList(m, { call }) {
  let M = new Map(), days = [], TOP = null, fresh = 0 /* 이 학년도를 읽은 때 */, GRADES = [], day = ymd(new Date()); const eyes = new Set(), branch = () => ((((window.hadaMe || {}).branches || [])[BRANCH.cur()]) || {}).id, send = (op) => Promise.resolve(call(Object.assign({ branch: branch() }, op))).then((r) => (r && r.ok ? r : { ok: false, why: say(r ? r.why : "net") }), () => ({ ok: false, why: say("net") }));
  const line = (L) => { const now = ymd(new Date()), x = L[0], all = L.reduce((a, q) => a + q.takers, 0), done = L.reduce((a, q) => a + q.scored, 0);
    return { L, 제목: x.year + " " + x.round, 종류: x.kind, 학교: x.school, 학년: x.grade, 시작: dot(x.starts_on), 끝: x.ends_on === x.starts_on ? "" : dot(x.ends_on), 과목: L.map((q) => q.area).join(", "), 응시: String(Math.max(...L.map((q) => q.takers))), 입력: done + "/" + all, done, all, 회차: roundKey(x), 상태: STATE[x.starts_on > now ? 1 : all && done >= all ? 3 : 2][0] }; };
  async function read() {
    const r = await send(Object.assign({ op: "schoolExams" }, { from: term(day).from, to: term(day).to })); if (!r.ok) return r; const G = new Map();
    days = r.days || [];
    r.rows.forEach((x) => { let k = "exam:" + [x.school_id, x.grade_id, x.year, safe(x.round)].join("~"); if (G.has(k) && G.get(k)[0].event_id !== x.event_id) k += "~" + x.event_id;   /* 한 학교에 같은 회차가 둘 */ G.set(k, (G.get(k) || []).concat(x)); }); M = new Map([...G].map(([k, L]) => [k, line(L)])); TOP = null; fresh = Date.now(); return r;
  }
  /* 시험 하나 = 그 회차의 학교 · 학년 줄을 모은 것. 지필고사 넷과 그 학년도의 전국 모의고사는 볼 학생이 없어도 있음 */
  function tops() {
    if (TOP) return TOP; const y = yearOf(day), G = new Map(), seat = (kind, round, on) => { const x = { year: y, kind, round }, k = roundKey(x); if (!G.has(k)) G.set(k, Object.assign(x, { on: on || null, R: [] })); return G.get(k); };
    PAPER.forEach((r) => seat("지필고사", r)); days.forEach((d) => seat("모의고사", d.name, d)); M.forEach((v, k) => seat(v.종류, v.L[0].round).R.push(k));
    const now = ymd(new Date()), T = [...G].map(([k, x]) => {
      const L = x.R.map((r) => M.get(r)), S = L.map((v) => v.L[0].starts_on).concat(!L.length && x.on ? x.on.on : []).sort(), E = L.map((v) => v.L[0].ends_on).sort(), from = S[0] || "", to = E[E.length - 1] || from, sum = (c) => L.reduce((a, v) => a + Number(v[c]), 0), G2 = [...new Set(L.map((v) => v.학년))], all = sum("all"), done = sum("done");
      return [k, { x, own: L.length > 0 && L.every((v) => v.L[0].own), 제목: y + " " + x.round, 종류: x.kind, 학년: (G2.length ? G2.sort((a, b) => a.localeCompare(b, "ko")) : (x.on || {}).grades || []).join(", "), 시작: dot(from), 끝: to === from ? "" : dot(to), 학교: L.length ? String(new Set(L.map((v) => v.L[0].school_id)).size) : "", 응시: L.length ? String(sum("응시")) : "", 입력: L.length ? done + "/" + all : "", all, done, from, 상태: STATE[!L.length ? 0 : from > now ? 1 : done >= all ? 3 : 2][0] }];
    });
    /* 지필고사 넷은 학기 차례, 나머지는 날짜 차례 */
    const seq = ([, v]) => { const n = v.종류 === "지필고사" ? PAPER.indexOf(v.x.round) : -1; return n < 0 ? "9" + v.from : "0" + n; }; return (TOP = new Map(T.sort((a, b) => seq(a).localeCompare(seq(b)))));
  }
  async function load() {
    if (BRANCH.isAll()) M = new Map(); else { const [r, g, q] = await Promise.all([read()].concat(GRADES.length ? [] : ["학년목록", "옵션항목"].map((name) => send({ op: "slice", name })))); if (!r.ok) return r; if (q && q.ok) O.take(q.rows); if (g && g.ok) GRADES = g.rows.filter((x) => cellText(x.cells["사용"]) !== "false").map((x) => ({ id: String(x.row).replace(/^srv:/, ""), t: cellText(x.cells["이름"]), n: Number(cellText(x.cells["순서"])), level: cellText(x.cells["학교구분"]) })).sort((a, b) => a.n - b.n); }
    TOP = null; return { ok: true, rows: BRANCH.isAll() ? [] : [...tops().keys()], cols: cols(ROUNDS, chips) };
  }
  /* 학사일정에 줄이 없는 모의고사: 처음 적을 때 그 줄이 생김 → 없으면 까닭 글 */
  async function open(row) {
    const L = (M.get(row) || { L: [] }).L; if (!L.length || L[0].event_id) return ""; const r = await send({ op: "openMock", school: L[0].school_id, on: L[0].starts_on, grade: L[0].grade_id }); if (!r.ok) return r.why; L.forEach((q) => { q.event_id = r.id; }); return "";
  }
  const text = (row, k) => (M.has(row) ? M.get(row)[k] : ""), topText = (row, k) => { const v = tops().get(row); return v ? v[k] : ""; }, touch = (row) => { TOP = null; const up = (M.get(row) || {}).회차; eyes.forEach((f) => { f([row]); if (up) f([up]); }); };
  /* 물을 창의 재료(교재 고르기 · 파일 종류) */
  const O = optionLists(call), H = { list: (k) => O.of(k), face: () => ({}), rows: (view) => send({ op: "slice", name: view }).then((r) => (r.ok ? r.rows : null)) };
  /* 학년 칩 = 학교 구분의 색(어디서나 같음) */
  const chips = () => { const L = O.of("school_level"); return GRADES.map((g) => ({ v: g.t, t: g.t, c: (L.find((x) => x.v === g.level) || {}).c })); };
  const part = (name, P, X) => partList(name, Object.assign({}, m.subs[name], P), Object.assign({ H, branch }, X)), field = (h, io, cb) => inputOf(io).open(h, io, cb);

  /* ── 응시 학생: 학생 × 과목. 과목마다 응시 학생을 읽어 한 표로 ── */
  const takers = { key: "응시 학생", title: "", draw(host, o) {
    style(segCss); style(listCss); style(examCss); let L = M.get(o.row).L; const max = L[0].max || 9, D = new Map() /* 편집 모드에서 모아 둔 값 */; let what = "score", V = new Map(), names = [], dead = false, deep = null, areas = L.slice();
    host.innerHTML = '<div class="ex-h"></div><div data-part="응시 학생"></div><button type="button" class="sl-add" data-ex-add></button>'; const [head, body, more] = host.children; more.innerHTML = icon("plus", 16, 2) + "과목 추가"; more.hidden = true;
    const val = (k, c) => (D.has(k + "|" + c) ? D.get(k + "|" + c) : (V.get(k) || {})[c]), whole = (k) => Object.assign({}, V.get(k), Object.fromEntries(WHAT.filter(([c]) => D.has(k + "|" + c)).map(([c]) => [c, D.get(k + "|" + c)])));
    const top = (why) => put(head, "<span>" + esc(why || (names.length ? names.length + "명" : "응시하는 학생이 없습니다")) + "</span>" + (names.length ? seg({ label: "적을 것", list: WHAT.map(([k, t]) => [k, t]), cur: what, act: "data-ex" }) : "")), redraw = () => { if (dead) return; top(); B.draw(); };
    async function fetch() {
      const R = await Promise.all(areas.map((q) => send(Object.assign({ op: "examTakers", grade: q.grade_id, area: q.area_id }, q.event_id ? { event: q.event_id } : { school: q.school_id, on: q.starts_on })))); if (dead) return; const no = R.find((r) => !r.ok); if (no) return top(no.why);
      V = new Map(); const N = new Map(); R.forEach((r, i) => r.rows.forEach((x) => { N.set(x.student_id, x.name); V.set(key(x.student_id, areas[i].area_id), x); })); names = [...N].map(([k, t]) => ({ k, t })).sort((a, b) => a.t.localeCompare(b.t, "ko")); more.hidden = !names.length; redraw();
    }
    const ready = () => open(o.row), eventId = () => ((M.get(o.row) || { L }).L[0] || {}).event_id;
    /* 목록의 「입력」 수도 바로 맞춤 */
    const count = () => { if (!M.has(o.row)) return; const now = M.get(o.row).L.map((q) => Object.assign({}, q, { scored: names.filter((s) => saved(V.get(key(s.k, q.area_id)))).length })); M.set(o.row, line(now)); touch(o.row); };
    /* 바뀐 칸들 [{ k 학생|과목, c, v, was }] 을 한 묶음으로 보냄 — 되돌리기 한 번에 전부. 한 학생 · 한 과목의 것은 한 번에 */
    async function write(W, undo) {
      const G = new Map(); let why = ""; W.forEach((w) => G.set(w.k, Object.assign(G.get(w.k) || {}, { [w.c]: undo ? w.was : w.v }))); const no = await ready();
      for (const [k, x] of G) { const [s, a] = k.split("|"), r = no ? { ok: false, why: no } : await send(Object.assign({ op: "saveSchoolScore", student: s, event: eventId(), area: a }, x)), t = V.get(k); if (!r.ok) { why = r.why; if (t && !undo) W.filter((w) => w.k === k).forEach((w) => { t[w.c] = w.was; }); } else if (t) Object.assign(t, x, { score_id: r.id }); }
      redraw(); count(); return why ? { ok: false, why } : { ok: true, n: W.length, items: [] };
    }
    function commit(W) { if (!W.length) return Promise.resolve(); W.forEach((w) => { const t = V.get(w.k); if (t) t[w.c] = w.v; }); redraw(); W.forEach((w) => { const was = wait.find((x) => x.k === w.k && x.c === w.c); if (was) was.v = w.v; else wait.push(w); }); return (going = going || flow()); }
    /* 보내는 동안 적은 것은 모아 다음 한 번에 — 빨리 이어 적어도 밀리지 않음 */
    let wait = [], going = null; async function flow() { await null; while (wait.length) { const X = wait; wait = []; await o.run({ key: "score", quiet: true, turn: true, run: () => write(X), back: (items, rows, undo) => write(X, undo) }); } going = null; }
    const same = (a, b) => (a == null ? "" : String(a)) === (b == null ? "" : String(b));
    function set(L0) {   /* L0 = [{ k, c, v }] — 편집 모드면 모아 둠 */
      const W = L0.map((w) => Object.assign({ was: (V.get(w.k) || {})[w.c] == null ? null : V.get(w.k)[w.c] }, w)); if (!MODE.on() || MODE.saving()) return commit(W.filter((w) => !same(w.v, w.was)));
      W.forEach((w) => { if (same(w.v, w.was)) D.delete(w.k + "|" + w.c); else D.set(w.k + "|" + w.c, w.v); }); redraw(); MODE.touch(); return Promise.resolve();
    }
    const seal = (k, c) => c === "percent" || (!MODE.on() && !same(val(k, c), ""));
    const B = fillBoard(body, { label: "응시 학생 점수", corner: "학생", ys: () => names, xs: () => (names.length ? areas.map((q) => ({ k: q.area_id, t: q.area })) : []), text: (s, a) => (what === "percent" ? percent(whole(key(s, a))) : shown(what, val(key(s, a), what))), lock: (s, a) => (V.has(key(s, a)) ? "" : "이 과목을 듣지 않는 학생입니다"), seal: (s, a) => seal(key(s, a), what), notice: o.notice, name: detail,
      input: () => ({ kind: "숫자", neg: false, hint: what === "grade_rank" ? "1~" + max : WHAT.find(([k]) => k === what)[1] }),
      put(s, a, t) { const k = key(s, a), r = bad(what, t, max, whole(k)); if (r.why) return o.notice(r.why); set([{ k, c: what, v: r.v }]); },
      paste({ list, out, miss }) {
        if (what === "percent") return o.notice("백분율은 등수와 응시 인원으로 저절로 계산됩니다"); const W = []; let not = 0, held = 0, why = "";
        list.forEach((x) => { const k = key(x.y, x.x); if (!V.has(k)) return not++; if (seal(k, what)) return held++; const r = bad(what, x.t, max, whole(k)); if (r.why) { why = r.why; return not++; } W.push({ k, c: what, v: r.v }); });
        set(W); o.notice([W.length + "칸을 붙여 넣었습니다", held && "적혀 있던 " + held + "칸은 「편집」에서 수정할 수 있습니다", not && "맞지 않아 뺀 값 " + not + "개" + (why ? "(" + why + ")" : ""), out && "표를 벗어난 값 " + out + "개", miss.length && "못 찾은 학생 " + miss.slice(0, 3).join(", ") + (miss.length > 3 ? " 외 " + (miss.length - 3) + "명" : "")].filter(Boolean).join(" · "));
      } });
    /* 학생 한 명: 과목마다 모든 칸 · 메모 · 시험지와 성적표 */
    function detail(s) {
      const name = names.find((x) => x.k === s).t, mine = areas.filter((q) => V.has(key(s, q.area_id))), st = stepIn(host, { title: name + " · " + L[0].round, back }); if (!st) return; if (deep) deep(); let I = null; function back() { I.destroy(); st.close(); deep = null; redraw(); count(); }
      const num = { input: "글", kind: "숫자", neg: false }, files = (q) => { const k = key(s, q.area_id); return part("성적파일", { name: "시험지 · 성적표", own: "성적id" }, { cell: () => (V.get(k) || {}).score_id || "", sync: () => {}, call: async (op) => { if (op.op === "addScoreFile" && !op.score) { const no = await ready(); if (no) return { ok: false, why: no }; const r = await send({ op: "saveSchoolScore", student: s, event: eventId(), area: q.area_id }); if (!r.ok) return r; V.get(k).score_id = r.id; op = Object.assign({}, op, { score: r.id }); } return call(op); } }); };
      I = infoModes(st.home, { nar: true, notice: o.notice, input: field, groups: mine.map((q) => ({ title: q.area, rows: WHAT.map(([c, label]) => Object.assign({ key: key(q.area_id, c), label }, num, c === "percent" && { ro: "등수와 응시 인원으로 저절로 계산됩니다" })).concat({ key: key(q.area_id, "memo"), label: "메모", input: "긴글" }), subs: [files(q)] })),
        sub: (el, P, first) => subList(el, P, Object.assign({}, o, { row: "score:" + s, first })), value: (k) => { const [a, c] = k.split("|"), x = whole(key(s, a)); return c === "percent" ? percent(x) : shown(c, x[c]); },
        save(k, t) { const [a, c] = k.split("|"), r = bad(c, t == null ? "" : String(t), max, whole(key(s, a))); if (r.why) { o.notice(r.why); return; } return commit([{ k: key(s, a), c, v: r.v, was: (V.get(key(s, a)) || {})[c] == null ? null : V.get(key(s, a))[c] }]); } });
      deep = () => { I.destroy(); st.close(); deep = null; };
    }
    /* 우리 학원에 반이 없는 과목(그 학교 · 학년 학생 모두가 응시) · 잘못 더한 과목 빼기 */
    async function subject() {
      const r = await H.rows("영역목록"); if (!r || dead) return o.notice("과목을 읽지 못했습니다"); const have = new Set(areas.map((q) => q.area_id)), empty = (q) => q.added && !names.some((s) => saved(V.get(key(s.k, q.area_id))));
      const items = r.filter((x) => !have.has(String(x.row).replace(/^srv:/, "")) && cellText(x.cells["사용"]) !== "false").map((x) => ({ k: String(x.row).replace(/^srv:/, ""), label: cellText(x.cells["이름"]) })).concat(areas.filter(empty).map((q) => ({ k: "-" + q.note_id, label: q.area + " 빼기" })));
      if (!items.length) return o.notice("추가할 과목이 없습니다");
      popMenu({ label: "과목", from: more, left: true, items, async pick(k) { const no = k[0] === "-" ? "" : await ready(); if (no) return o.notice(no); const z = k[0] === "-" ? await send({ op: "trash", items: [{ t: "exam_notes", id: k.slice(1) }] }) : await send({ op: "addExamSubject", event: eventId(), grade: L[0].grade_id, area: k }); if (!z.ok) return o.notice(z.why); await read(); if (dead || !M.has(o.row)) return; L = M.get(o.row).L; areas = L.slice(); touch(o.row); fetch(); } });
    }
    head.addEventListener("click", (e) => { const b = e.target.closest("[data-ex]"); if (!b || !names.length || b.dataset.k === what) return; what = b.dataset.k; redraw(); }); more.addEventListener("click", subject);
    const out = MODE.join({ count: () => D.size, save: async () => { const W = [...D].map(([x, v]) => { const n = x.lastIndexOf("|"), k = x.slice(0, n), c = x.slice(n + 1); return { k, c, v, was: (V.get(k) || {})[c] == null ? null : V.get(k)[c] }; }); D.clear(); await commit(W); }, drop: () => { D.clear(); redraw(); } });
    put(head, ""); fetch(); return { editing: () => B.editing() || D.size > 0, destroy() { dead = true; out(); if (deep) deep(); B.destroy(); if (D.size) o.notice("저장하지 않은 점수 " + D.size + "개를 버렸습니다"); } };
  } };

  /* ── 범위: 과목마다 시험일 · 메모 · 교재와 단원 ── */
  const ranges = { key: "범위", title: "", draw(host, o) {
    const at = (a) => ((M.get(o.row) || { L: [] }).L.find((q) => q.area_id === a) || {}), again = () => read().then(() => touch(o.row)), base = (a) => { const q = at(a); return { event: q.event_id, grade: q.grade_id, area: a }; };
    const I = infoModes(host, { nar: true, notice: o.notice, input: field, groups: M.get(o.row).L.map((q) => ({ title: q.area, rows: [{ key: key(q.area_id, "exam_on"), label: "시험일", input: "날짜", kind: "날짜" }, { key: key(q.area_id, "memo"), label: "메모", input: "긴글" }],
      subs: [part("시험범위", { name: "" }, { cell: () => at(q.area_id).note_id || "", sync: again, call: async (op) => { if (op.op !== "addExamRange") return call(op); const no = await open(o.row); if (no) return { ok: false, why: no }; const { note, ...x } = op, r = await call(Object.assign(x, base(q.area_id))); if (r && r.ok) await again(); return r; } })] })),
      sub: (el, P, first) => subList(el, P, Object.assign({}, o, { row: o.row, first })), value: (k) => { const [a, c] = k.split("|"), v = at(a)[c]; return v == null ? "" : c === "exam_on" ? dot(v) : v; },
      save(k, v) { const [a, c] = k.split("|"), was = at(a)[c] == null ? null : at(a)[c], to = c === "exam_on" ? dayOf(v) || null : v || null, go = async (x) => { const no = await open(o.row); if (no) return { ok: false, why: no }; const r = await send(Object.assign({ op: "addExamSubject", [c]: x }, base(a))); if (r.ok) { await again(); I.refresh(); if (r.warn && c === "exam_on") o.notice(r.warn); } return r.ok ? { ok: true, n: 1, items: [] } : r; };
        return o.run({ key: "range", quiet: true, turn: true, run: () => go(to), back: (items, rows, undo) => go(undo ? was : to) }); } });
    return { editing: () => I.editing(), destroy: () => I.destroy() };
  } };

  /* ── 정보: 학사일정에서 온 값이라 보기만 ── */
  const about = { key: "정보", title: "", draw(host, o) {
    const FROM = "학사일정에서 온 값입니다", I = infoModes(host, { nar: true, notice: o.notice, input: field, groups: [{ title: "", subs: [], rows: COLS.filter(([k]) => !["입력", "응시"].includes(k)).map(([k, label, input]) => ({ key: k, label, input: "글", ro: FROM })).concat({ key: "등급", label: "등급", input: "글", ro: "시험 종류와 고등학교 입학 연도로 저절로 정해집니다" }) }], sub: () => null, value: (k) => (k === "등급" ? "1~" + (M.get(o.row).L[0].max || 9) + "등급" : text(o.row, k)), save() {} });
    return { editing: () => false, destroy: () => I.destroy() };
  } };
  const side = [takers, ranges, about].map((D) => ({ key: D.key, label: D.key, panel: D })), info = { groups: [{ title: "", cols: [], subs: [] }], hide: COLS.map((c) => c[0]), acts: {} }, tone = m.tone || TONE;
  const badge = (t) => { const s = STATE.find(([x]) => x === t); return s ? { t: s[0], c: s[1] } : null; }, watch = (f) => { eyes.add(f); return () => eyes.delete(f); }, still = () => Promise.resolve({ ok: true });
  /* 그 시험의 학교 · 학년 목록(개별 페이지의 탭) */
  const inside = (top) => ({
    key: "", title: "학교 · 학년", icon: "school", tone, noun: "학교 · 학년", unit: "개", text, value: text, save: still, watch, views: ["표"], sort: [{ col: "학교", desc: false }, { col: "학년", desc: false }],
    async load() { const r = Date.now() - fresh < 30000 ? { ok: true } /* 목록에서 방금 읽은 것 — 누르면 바로 */ : await read(); return r.ok ? { ok: true, rows: [...M].filter(([, v]) => v.회차 === top).map(([k]) => k), cols: cols(COLS, chips) } : r; },
    empty: "이 시험을 보는 학생이 없습니다", get emptyGo() { return m.source ? { label: "학사일정으로 이동", sub: "학교의 시험 일정이 있고 그 학년 학생이 수강하면 저절로 나옵니다", to: { key: m.source, row: null, tab: "" } } : null; },
    rowTitle: (row) => [text(row, "학교"), text(row, "학년")].join(" "), rowSub: (row) => text(row, "제목"), rowState: (row) => badge(text(row, "상태")), rowIcon: () => ({ icon: m.icon, tone }), expand: () => false, aside: info, side, sole: true, tabs: [], item: Object.assign({ tabs: [] }, info),
  });
  /* 자체 모의고사: 이름 · 시험일 · 학년만 적으면 그 학년 학생이 있는 학교마다 줄이 생김 */
  const FIELDS = () => [{ key: "title", name: "이름", kind: "글", input: "글", need: true }, { key: "on", name: "시험일", kind: "날짜", input: "날짜", need: true, start: "today" }, { key: "grades", name: "학년", kind: "여러 선택", input: "고르기", many: true, need: true, opts: GRADES.map((g) => g.t), tone: chips().map((x) => x.c) }];
  const adder = { name: "모의고사 추가", why: () => (BRANCH.isAll() ? "관을 하나 선택해 주세요" : ""), open: (b) => askForm(H, Object.assign({ fields: FIELDS(), title: "모의고사 추가", label: "추가", of: () => "", day }, b, { async run({ v, t }) {
    const has = new Set(String(t.grades || "").split(",").map((x) => x.trim())), r = await send({ op: "addMock", title: v.title, on: dayOf(t.on), grades: GRADES.filter((g) => has.has(g.t)).map((g) => g.id) }); if (r.ok && b.done) b.done("모의고사를 추가했습니다" + (yearOf(dayOf(t.on)) === yearOf(day) ? "" : " · " + yearOf(dayOf(t.on)) + "학년도에 있습니다")); return r;
  } })) };
  /* 자체 모의고사만 지움(적은 점수가 있으면 막음) · 되돌리면 되살림 */
  const events = new Map(), own = (row) => !!topText(row, "own"), bin = async (op, R) => { const r = await send({ op, items: R.flatMap((row) => events.get(row)).map((id) => ({ t: "school_events", id })) }); return Object.assign({}, r, { done: r.ok ? R : [] }); };
  const gone = { drop: { label: "삭제", sub: "자체 모의고사", done: "휴지통으로 옮겼습니다", why: (row) => (!own(row) ? "학사일정에서 저절로 나오는 시험이라 지울 수 없습니다" : topText(row, "done") ? "적은 성적이 있어 지울 수 없습니다" : "") }, preview: () => Promise.resolve({ ok: true, lines: [] }),
    trash: (R) => { R.forEach((row) => events.set(row, [...new Set(tops().get(row).x.R.map((k) => M.get(k).L[0].event_id))])); return bin("trash", R); }, restore: (R) => bin("restore", R) };
  const hold = (row) => { const y = +String(row).slice(6, 10); if (!y || y === yearOf(day)) return false; day = y + "-06-01"; fresh = 0; return true; };
  return Object.assign({
    key: m.key, title: m.name, icon: m.icon, tone, noun: "시험", unit: "개", load, text: topText, value: topText, save: still, watch, views: ["표"], help: m.help, direct: true, adder, hold,
    span: { unit: "year", now: () => term(day), day: () => day, label: () => term(day).label, go(n) { fresh = 0; day = typeof n === "string" ? n : n ? step("year", yearOf(day) + "-06-01", n) : ymd(new Date()); }, fit: () => false },
    get bare() { return BRANCH.isAll(); }, get empty() { return BRANCH.isAll() ? "관을 하나 선택해 주세요" : null; },
    todo: m.todo, cuts: cuts(m).map((c) => Object.assign({ icon: "table" }, c)), tabs: [{ key: "list", label: m.name, icon: "table" }],
    rowTitle: (row) => topText(row, "제목"), rowSub: (row) => [topText(row, "종류"), topText(row, "시작")].filter(Boolean).join(" · "), rowState: (row) => badge(topText(row, "상태")), rowIcon: () => ({ icon: m.icon, tone }), aside: info, side: [], item: Object.assign({}, info, { tabs: [{ key: "schools", label: "학교 · 학년", icon: "table", spec: inside }] }),
  }, gone);
}
