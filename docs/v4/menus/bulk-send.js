// 일괄 전송 — 도구모음의 단추가 여는 알림톡 창(view/notice-win.js — 모든 알림톡이 같은 창). 학생목록에서 체크로 빼고 보내고, 누른 학생에게 나갈 값을 오른쪽에서 본다.
//   「보내기」를 눌러야만 나간다(담당자가 누르지 않고 나가는 발송은 없다). 작성 완료인 글이 있는 학생에게만 보내고, 이미 보낸 학생은 건너뛴다.
//   bulkSend(spec, X) → { name, run({ home, notice }) } — spec = 서버 메뉴 선언의 send { name, kind 무엇을(letter 가정통신문 · report 보고서 · daily 그 날 수업의 일일 보고서 · bill 수강료 안내), cycle 보고서 구분 }
//     X = { call 창구, here() 지금 관, span() 지금 보는 기간 { from, to }, id 줄 단추면 그 줄 }
//   noticeJob(def, X) → 줄의 일 — 서버 선언 notice [{ name, kind 발송 구분, id 그 줄의 id 열(없으면 줄 자신), student 학생 id 열 }]: 그 줄 하나의 안내를 미리 보고 보냄(rowNoticePreview · sendRowNotice). X.val(줄, 열) → 글
//   sendJob(spec, X) → 줄의 일(view/page.js jobs) — spec.row { at 단추가 붙을 열, name, kind } 가 있을 때 그 줄 하나의 확인 창을 엶
// 약속 원본: 서버 저장소 docs/결정/화면/전송은-도구모음-단추와-확인-창.md
import { docCell } from "../inputs/doc/draw.js?v=07ea50a0";
import { noticeWin } from "../view/notice-win.js?v=07ea50a0";
import { sender } from "./cell-parts.js?v=07ea50a0";
import { condOf } from "../core/cond.mjs?v=07ea50a0";
import { ymd } from "../core/span.mjs?v=07ea50a0";

const has = (v) => typeof v === "string" && v.trim() !== "", sent = (r) => r.state === "발송 완료" || r.state === "발송됨", MAX = 100 /* 창구가 한 번에 받는 수 */;
const monthOf = (S) => { const d = new Date(S.from + "T00:00:00"); d.setDate(d.getDate() + 6); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };   /* 달 보기의 첫 날이 앞 달 끝에 걸려도 그 달 */
const md = (v) => { const p = String(v || "").slice(5, 10).split("-"); return p.length === 2 ? Number(p[0]) + "." + Number(p[1]) : ""; };
const parts = (L) => { const out = []; for (let i = 0; i < L.length; i += MAX) out.push(L.slice(i, i + MAX)); return out; };
/* 한 요청에 한 학생 한 장(서버 규칙 — 같은 학생이 두 번 들면 묶음 전체를 거절): 같은 학생의 둘째 장부터는 다음 요청으로 나눔. who(줄) = 학생을 가리는 값 */
const once = (L, who) => { const R = [], n = new Map(); for (const x of L) { const k = who(x), i = n.get(k) || 0; n.set(k, i + 1); (R[i] = R[i] || []).push(x); } return R.flatMap(parts); };
const won = (n) => (n == null ? "" : Number(n).toLocaleString("ko-KR") + "원");
const BILL = { same: "이미 보낸 그대로", failed: "앞 발송 실패", wait: "확정 안 된 클래스 있음", none: "연락처 없음" };
const DONE = "작성 완료인 글이 있고 아직 안 보낸 학생에게만 보냅니다";
const KIND = {
  bill: {   /* 수강료 안내 — 서버가 보낼 사람(처음 · 금액이 바뀜)과 빠지는 까닭을 가려 줌(billNoticeCheck) */
    ask: (K, X) => ({ op: "billNoticeCheck", branch: X.here(), month: monthOf(X.span()) }),
    rows: (r) => [].concat(r.first.map((x) => Object.assign({ why: "" }, x)), r.again.map((x) => Object.assign({ why: "" }, x)), ...Object.keys(BILL).map((k) => r[k].map((x) => Object.assign({ why: BILL[k] }, x))), r.block.map((x) => Object.assign({}, x, { why: x.why || "보낼 수 없음" }))),
    stop: (r) => (r.enabled ? "" : "알림톡 전송이 꺼져 있거나 발신 번호가 없습니다"),
    who: (r) => r.name || "", unit: "명", hint: "처음 보내거나 금액이 바뀐 학생에게만 보냅니다",
    send: (K, X, L) => parts(L).map((P) => ({ op: "sendBillNotices", branch: X.here(), month: monthOf(X.span()), students: P.map((r) => r.student) })),
    show: (r) => [["안내 금액", won(r.now)], ["앞서 안내한 금액", r.was != null && r.was !== r.now ? won(r.was) : ""]],
  },
  letter: {
    ask: (K, X) => (X.id ? { op: "letterList", letter: X.id } : { op: "letterList", branch: X.here(), month: monthOf(X.span()) }),   /* 줄 단추면 그 통신문 한 건(서버 설계 251 — 통신문마다 따로 보냄) */
    who: (r) => r.student || "", unit: "명", hint: DONE,
    skip: (r) => (sent(r) ? "이미 보냄" : !has(r.body) && !has(r.memo) ? "본문이 작성 중" : ""),
    send: (K, X, L) => parts(L).map((P) => Object.assign(X.id ? { op: "sendLetters", letter: X.id } : { op: "sendLetters", branch: X.here(), month: monthOf(X.span()) }, { students: P.map((r) => r.student_id) })),
    show: (r) => [["제목", r.title], ["전달사항", docCell(r.memo)], ["본문", docCell(r.body)], ["학생 안내", docCell(r.note)], ["일정", (r.events || []).map((e) => md(e.from) + " " + e.title).join("\n")]],
  },
  daily: {   /* 그 날 수업의 일일 보고서 — 학생 × 날짜로 묶여 옴(dailyReports), 보낼 때는 수업 줄마다 */
    ask: (K, X) => ({ op: "dailyReports", branch: X.here(), from: X.span().from, to: X.span().from }),
    who: (r) => [r.student].concat(r.classes || []).filter(Boolean).join(" · "), unit: "명", hint: "출결을 다 넣었고 아직 안 보낸 학생에게만 보냅니다",
    skip: (r) => (sent(r) ? "이미 보냄" : !r.attendance_done ? "출결 입력 전" : ""),   /* 서버의 보낼 줄 기준 그대로(toSend) */
    send: (K, X, L) => once(L.flatMap((r, n) => r.items.filter((i) => !sent(i)).map((i) => ({ n, v: { enrollment: i.enrollment, cycle: "일일", period: null, attendance: i.attendance, progress: null } }))), (x) => x.n).map((P) => ({ op: "sendReports", items: P.map((x) => x.v) })),   /* 하루에 수업이 둘인 학생은 수업마다 한 장 — 요청을 나눔 */
    show: (r) => [["날짜", md(r.date)], ["오늘 수업 내용", r.items.map((i) => docCell(i.lesson_note)).filter(has).join("\n")], ["학습기록", r.items.map((i) => docCell(i.memo)).filter(has).join("\n")]],
  },
  lesson: {   /* 수업 한 건의 일일 보고서(줄 단추) — X.id = 그 수업 */
    ask: (K, X) => ({ op: "reportList", branch: X.here(), cycle: "일일", period: null, lesson: X.id }),
    who: (r) => r.student || "", unit: "명", hint: "아직 안 보낸 학생에게만 보냅니다",
    skip: (r) => (sent(r) ? "이미 보냄" : ""),
    send: (K, X, L) => parts(L).map((P) => ({ op: "sendReports", items: P.map((r) => ({ enrollment: r.enrollment, cycle: "일일", period: null, attendance: r.attendance || null, progress: null })) })),
    show: (r) => [["클래스", r.class], ["출결", (r.summary || {}).출결 || ""], ["학습기록", docCell(r.memo)]],
  },
  report: {
    ask: (K, X) => ({ op: "reportList", branch: X.here(), cycle: K.cycle, period: K.cycle === "수료" ? null : K.cycle === "월간" ? monthOf(X.span()) + "-01" : X.span().from }),
    who: (r) => [r.student, r.class].filter(Boolean).join(" · "), unit: "건" /* 학생 × 클래스 */, hint: DONE,
    skip: (r) => (sent(r) ? "이미 보냄" : !has(r.memo) && !has(r.class_memo) ? "작성 완료한 글 없음" : ""),
    send: (K, X, L) => once(L, (r) => sid(r) || r.student || r.enrollment).map((P) => ({ op: "sendReports", items: P.map((r) => ({ enrollment: r.enrollment, cycle: r.cycle, period: r.period || null, attendance: r.attendance || null, progress: r.progress || null })) })),
    show: (r) => [["클래스", r.class], ["기간", r.from && r.to ? md(r.from) + " ~ " + md(r.to) : ""], ["반 본문", docCell(r.class_memo)], ["학생 본문", docCell(r.memo)]],
  },
};
const NAME = { bill: () => "수강료 안내", letter: () => "가정통신문", daily: () => "일일 보고서", lesson: () => "일일 보고서", report: (s) => (s.cycle || "") + " 보고서" };
const AGAIN = { report: true, lesson: true };   /* 이미 보낸 사람을 체크해 다시 보낼 수 있는 것(보고서는 다시 보내면 새 줄) */
/* 줄 하나 → 알림톡 창의 한 사람: 서식 글 대신 그 줄의 값을 이름과 함께 늘어놓은 글(서식 글은 서버가 보낼 때 끼움) */
const person = (spec, K, r) => { const F = K.show(r).filter((x) => has(x[1])), vars = {}; for (const x of F) vars[x[0]] = x[1];
  return { who: K.who(r), sub: Array.isArray(r.to) && r.to.length > 1 ? "받는 사람 " + r.to.length + "명" : "", why: r.why || "", again: r.why === "이미 보냄" && !!AGAIN[spec.kind], vars, tpl: "[" + NAME[spec.kind](spec) + "]" + F.map((x) => "\n\n■ " + x[0] + "\n#{" + x[0] + "}").join(""), raw: r }; };
/* 보내기 전 미리 보기(창구 sendPreview — 발송 준비만 돌리고 되돌림): 보낼 사람마다 서식 글 · 변수 · 받는 사람. 못 읽으면(설정이 꺼짐 등) 위의 값 목록 그대로 */
const WHAT = { sendReports: "report", sendLetters: "letter", sendBillNotices: "bill" }, UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;
const sid = (r) => r.student_id || (UUID.test(String(r.student || "")) ? r.student : "");
const keysOf = (r) => [r.key].concat((r.items || []).map((i) => i.key)).filter(Boolean);
const plainOf = (kind, vars) => "[" + kind + "]" + Object.keys(vars || {}).map((k) => "\n  • " + k + "  #{" + k + "}").join("");
function withPreview(ask, bodies, P) {
  return bodies.reduce((q, b) => q.then((A) => ask(Object.assign({}, b, { op: "sendPreview", what: WHAT[b.op] }, P.some((p) => p.again) ? { again: true } : {})).then((z) => A.concat(z))), Promise.resolve([])).then((A) => {
    if (!A.length || A.some((z) => !z.ok)) return null;
    const rows = A.flatMap((z) => z.rows || []), tpls = Object.assign({}, ...A.map((z) => z.tpls || {})); let first = null;
    for (const p of P) { if (p.why && !p.again) continue; const K = keysOf(p.raw), V = rows.filter((x) => (x.key && K.includes(x.key)) || (!K.length && x.student === sid(p.raw))), v = V[0]; if (!v) continue;   /* 한 줄에 여러 통(일일 보고서 = 반마다 한 통) — 미리 보기는 모두(more) */
      const t = tpls[v.kind] || {}; first = first || t;
      Object.assign(p, { more: V.slice(1).filter((x) => x.action === "send").map((x) => ({ vars: x.vars || {}, tpl: (tpls[x.kind] || {}).body || plainOf(x.kind, x.vars) })), vars: v.vars || {}, tpl: t.body || plainOf(v.kind, v.vars), why: p.again ? p.why : v.action === "send" ? "" : v.why || "보낼 수 없음",   /* 이미 보낸 사람(다시 체크하면 다시 보냄)도 나갈 글을 미리 봄 */
        sub: (V.length > 1 ? V.length + "통 · " : "") + ((v.to || []).length > 1 ? "받는 사람 " + v.to.length + "명" : (v.to || []).length ? [v.to[0].relation, "끝 번호 " + (v.to[0].last4 || "")].filter(Boolean).join(" · ") : "") }); }
    return first;
  }, () => null);
}
const GOOD = ["보냄", "발송 완료"];   /* 서버가 주는 성공 글자(판 70 뒤로는 발송 완료) */
/* 보낸 뒤 사람별 결과: 창구 답의 results [{ student, result }] 를 보낸 순서대로 사람에 맞춤 */
const resultRows = (A, P) => { const Q = new Map(), M = new Map(); for (const z of A) for (const x of (z.ok && z.results) || []) { if (!Q.has(x.student)) Q.set(x.student, []); Q.get(x.student).push(x.result); }
  for (const p of P) { const L = Q.get(sid(p.raw)); if (L && L.length) { const R = L.splice(0, 1 + (p.more || []).length), bad = R.find((r) => !GOOD.includes(r)); M.set(p, { ok: !bad, why: bad || R[0] }); } } return M; };   /* 한 사람에게 여러 통이면 그 통들의 결과를 모두 — 하나라도 못 가면 못 보냄 */
export function bulkSend(spec, X) {
  const K = KIND[spec.kind], ask = sender(X.call); if (!K) return null;
  return { name: spec.name || "일괄 전송", run(o) {
    if (!X.here() || (!X.id && spec.cycle !== "수료" && !(X.span() && X.span().from))) return o.notice("관과 기간을 선택한 뒤에 보낼 수 있습니다");
    ask(K.ask(spec, X)).then((r) => {
      if (!r.ok) return o.notice(r.why);
      const L = K.rows ? K.rows(r) : (r.rows || []).map((x) => Object.assign({}, x, { why: K.skip(x) })), stop = K.stop ? K.stop(r) : "", P = L.map((x) => person(spec, K, x)), go = P.filter((p) => !p.why), see = P.filter((p) => !p.why || p.again);
      (stop || !see.length ? Promise.resolve(null) : withPreview(ask, K.send(spec, X, see.map((p) => p.raw)), P)).then((T) => {
        const P2 = P.map((p) => Object.assign({}, p));   /* 창이 받는 사람(복사) ↔ 원래 줄 */
        noticeWin(o.home, { title: spec.name || "일괄 전송", notice: o.notice, why: stop, many: true, unit: K.unit, hint: K.hint, from: (T && T.channel) || "", buttons: (T && T.buttons) || [],
          sideNote: T ? (T.body ? "" : "서식 글을 선택 전 — 변수만") : "나갈 값(서식 글은 알림톡 설정의 것)", people: P2,
          send: (S) => K.send(spec, X, S.map((x) => x.raw)).reduce((q, body) => q.then((A) => ask(Object.assign({ request: crypto.randomUUID() }, body)).then((z) => A.concat(z))), Promise.resolve([])).then((A) => {
            const bad = A.find((z) => !z.ok), M = resultRows(A, S), sum = (k) => A.reduce((n, z) => n + (z.ok ? z[k] || 0 : 0), 0), hit = (ok) => [...M.values()].filter((r) => r.ok === ok).length;
            return { ok: A.some((z) => z.ok), sent: M.size ? hit(true) : sum("sent"), failed: M.size ? hit(false) : sum("failed"), why: bad ? bad.why : "", rows: M }; }) });   /* 사람별 결과가 오면 창의 줄 수로 셈 — 한 학생에게 두 장이 나가도 1명 */
      });
    });
  } };
}
const JOB = { many: false, adds: false, danger: false, numbers: false, icon: "send", run: () => Promise.resolve({ ok: false, why: "" }) };   /* 줄의 전송 단추 둘이 같이 쓰는 꼴 — 창을 여는 일이라 run 은 빈 답 */
export const sendJob = (spec, X) => Object.assign({}, JOB, { key: "send", at: spec.row.at, label: spec.row.name, done: spec.row.name, fits: (row) => condOf(spec.row.when, ymd(new Date()))((k) => (X.val ? X.val(row, k) : "")),
  open: (rows, o) => bulkSend({ name: spec.row.name, kind: spec.row.kind }, Object.assign({}, X, { id: rows[0].slice(4) })).run({ home: document.body, notice: o.notice }) });
export const noticeJob = (def, X) => Object.assign({}, JOB, { key: "notice:" + def.kind, at: "", label: def.name, done: def.name, fits: (row) => !!X.val(row, def.id) && (!def.student || !!X.val(row, def.student)),
  open(rows, o) {
    const ask = sender(X.call), A = { kind: def.kind, id: X.val(rows[0], def.id), student: def.student ? X.val(rows[0], def.student) : null };
    ask(Object.assign({ op: "rowNoticePreview" }, A)).then((P) => {
      if (!P.ok) return o.notice(P.why);
      noticeWin(document.body, { title: def.name, notice: o.notice, from: P.channel || "", tpl: P.tpl || plainOf(def.kind, P.vars) /* 서식 버전을 아직 안 고른 관 = 변수만 */, buttons: P.buttons || [], why: P.ready ? "" : P.why || "", edit: P.edit || [], vars: P.vars || {} /* 받는 사람이 없어도 나갈 글은 보임 */,
        people: (P.to || []).map((t) => ({ who: [t.relation, t.name].filter(Boolean).join(" · "), sub: "끝 번호 " + (t.last4 || ""), vars: P.vars || {} })),
        send: (L, said) => ask(Object.assign({ op: "sendRowNotice", request: crypto.randomUUID() }, A, has(said["전달사항"]) ? { msg: said["전달사항"] } : {})) });
    });
  } });
