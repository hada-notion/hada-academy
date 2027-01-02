// 메뉴 구성의 실행(acts) → 줄 메뉴의 일(view/page.js jobs). 어느 메뉴인지 모른다.
//   actJobs(L, { STU 줄(server/rows.mjs), call 창구, H 물을 창의 재료(form.js), branch() 지금 관 }) → [일]. 일 = page.js 의 일 + { fits(줄) 그 줄에 맞는가, many 여러 줄도, danger 빨간 글, more 목록이 바뀔 수 있어 뒤에 다시 읽음, open(o) 물을 칸이 있으면 창을 엶 }
//     하는 일은 하나: set 칸 값(되돌리기 됨) · turn 후보 가운데 다음 값(되돌리기 됨) · op 창구 말(줄마다 한 번 · 되돌리기 없음 — make { table, as, set } 가 있으면 물은 값으로 그 표에 하나를 먼저 만들어 그 id 를 as 로 같이 보냄) · add 딸린 줄 추가(되돌리기 = 휴지통) · drop 딸린 줄 휴지통(되돌리기 됨) · blocks 수강의 시간표 블록을 캘린더 창에서 고름 · copy [열] 그 열들을 그대로 옮긴 새 줄(물은 칸이 덮어씀 · 되돌리기 = 휴지통)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 160 · 161
import { condOf } from "../core/cond.mjs?v=9ceedcc8";
import { ymd } from "../core/span.mjs?v=9ceedcc8";
import { cellText, idsOf, say, touched } from "../server/rows.mjs?v=9ceedcc8";
import { askForm } from "./form.js?v=9ceedcc8";
import { askText } from "./ask-text.mjs?v=9ceedcc8";
import { blockPlan } from "./block-win.js?v=9ceedcc8";

export function actJobs(L, X) {
  const { STU, call } = X, text = (row) => (k) => cellText(STU.cell(row, k)), send = (op) => Promise.resolve(call(op)).then((r) => r || { ok: false, why: "net" }, () => ({ ok: false, why: "net" }));
  const bad = (r) => ({ ok: false, why: say(r.why), net: r.why === "net" }), put = async (op, items) => { const r = await send({ op, items }); if (r.ok) tell(items); return r.ok ? { ok: true } : bad(r); }, tell = (L) => [...new Set(L.map((x) => x.t))].forEach(touched);   /* 그 표를 보는 다른 목록(정보의 딸린 목록)도 다시 읽음 */
  /* 줄마다 한 번씩. 연결이 끊기면 멈추고, 거절된 줄은 까닭을 모음 */
  async function each(rows, one) {
    const items = [], why = []; let n = 0;
    for (const row of rows) { const r = await one(row); if (r.ok) { n++; items.push(...(r.items || [])); } else { why.push(say(r.why)); if (r.net || r.why === "net") break; } }
    return n ? { ok: true, items, n, say: why.length ? "못 한 것 " + (rows.length - n) + " · " + why[0] : "" } : { ok: false, why: why[0] };
  }
  const KIND = {
    set: (a) => ({ icon: "check", numbers: false,
      async run(rows, x) {
        const V = Object.assign({}, a.set, x.t), list = rows.flatMap((row) => Object.entries(V).map(([col, v]) => ({ row, col, was: STU.val(row, col), v: v == null ? "" : v === "true" ? true : v === "false" ? false : v }))), r = await STU.save(list), lost = new Set((r.lost || []).map((n) => list[n].row)), n = rows.length - (r.ok ? 0 : lost.size);
        return n ? { ok: true, items: list.filter((q) => !lost.has(q.row)), n, say: r.ok ? "" : r.why } : r;
      },
      back: (items, rows, undo) => STU.save(items.map((q) => ({ row: q.row, col: q.col, v: undo ? q.was : q.v })), undo) }),
    /* turn { op, by, now, days, col } — 창구가 준 후보(days) 가운데 지금 값(now) 다음 것을 col 에 적음. 끝이면 처음으로(과제 제출일 '조정' — 서버 저장소 docs/결정/제품/과제-제출일-자동-조정.md). 되돌리기 됨 */
    turn: (a) => ({ icon: "check", numbers: false, more: true,
      async run(rows) {
        const T = a.turn, list = [], why = [];
        for (const row of rows) { const r = await send({ op: T.op, [T.by]: row.slice(4) }); if (!r.ok) { why.push(say(r.why)); if (r.why === "net") break; continue; } const D = r[T.days] || [], v = D[(D.indexOf(r[T.now]) + 1) % (D.length || 1)]; if (v) list.push({ row, col: T.col, was: STU.val(row, T.col), v }); else why.push(T.none || "선택할 날이 없습니다"); }
        if (!list.length) return { ok: false, why: why[0] };
        const r = await STU.save(list), lost = new Set((r.lost || []).map((n) => list[n].row)), n = list.length - (r.ok ? 0 : lost.size);
        return n ? { ok: true, items: list.filter((q) => !lost.has(q.row)), n, say: r.ok ? (why.length ? "못 한 것 " + (rows.length - n) + " · " + why[0] : "") : r.why } : r;
      },
      back: (items, rows, undo) => STU.save(items.map((q) => ({ row: q.row, col: q.col, v: undo ? q.was : q.v })), undo) }),
    op: (a) => ({ icon: a.make ? "plus" : "check", numbers: true, more: true,
      async run(rows, x) {
        let v = x.v, fresh = null; if (a.make) { const r = await send({ op: "create", branch: X.branch(), items: [{ t: a.make.table, values: Object.assign({}, a.make.set, v) }] }); if (!r.ok) return bad(r); fresh = [{ t: a.make.table, id: r.made[0].id }]; v = { [a.make.as]: fresh[0].id }; }
        const r = await each(rows, (row) => STU.run(([id]) => Object.assign({ op: a.op, [a.by]: a.col ? text(row)(a.col) : id /* col = 줄의 id 가 아니라 그 열의 값을 보냄(수강료 줄의 청구id) */ }, a.own && X.owner ? { [a.own]: X.owner } : {} /* own = 주인 줄의 id 를 보낼 이름 */, a.branch ? { branch: X.branch() } : {} /* branch = 지금 관을 같이 보냄(학부모 링크 재발급) */, a.args, v, x.own && x.own(row)), [row])); if (fresh && !r.ok) await put("trash", fresh); return r.ok && a.next ? Object.assign(r, { say: [r.say, a.next].filter(Boolean).join(" · ") }) : r; /* next = 이어서 할 일(클래스 이동 → 새 수강의 시간표) */   /* 한 줄도 못 하면 새로 만든 것을 거둠 */
      } }),
    add: (a) => ({ icon: "plus", more: true,
      run: (rows, x) => each(rows, async (row) => { const r = await send({ op: "create", branch: X.branch(), items: [{ t: a.add.table, values: Object.assign({ [a.add.by]: row.slice(4) }, a.add.with /* 늘 같은 값(구분 할일) */, a.add.halls && { [a.add.halls]: "{" + X.branch() + "}" } /* 관을 여럿 둘 수 있는 표 = 지금 관 하나 */, x.v, a.add.list && Object.fromEntries(a.add.list.filter((k) => (x.v || {})[k]).map((k) => [k, "{" + x.v[k] + "}"])) /* 여럿을 담는 칸에 하나를 고름(담당자) */) }] }); if (r.ok) tell(r.made); return r.ok ? { ok: true, items: r.made.map((m) => ({ t: a.add.table, id: m.id })) } : r; }),
      back: (items, rows, undo) => put(undo ? "trash" : "restore", items) }),
    drop: (a) => ({ icon: "undo", more: true,
      run: (rows) => each(rows, async (row) => { const items = idsOf(text(row)(a.drop.id)).map((id) => ({ t: a.drop.table, id })), r = await put("trash", items); return r.ok ? { ok: true, items } : r; }),
      back: (items, rows, undo) => put(undo ? "restore" : "trash", items) }),
    /* blocks { op, by, list, mine, eq, cls, name, who, from } — 그 수강이 들어갈 시간표 블록. 단추 없이 그 일의 tab(「시간표」 탭)에서 「편집」을 누르면 그 자리에서 정함(대표 270103, block-win.js) */
    blocks: () => ({ icon: "check", numbers: false, run: async () => ({ ok: false, why: "" }) }),
    copy: (a) => ({ icon: "plus", more: true,
      async run(rows, x) { const items = []; for (let n = 0; n < rows.length; n += 9) { const r = await STU.add(rows.slice(n, n + 9).map((row) => Object.assign(Object.fromEntries(a.copy.map((k) => [k, STU.val(row, k)]).filter(([, v]) => v !== "")), x.t))); if (!r.ok) return items.length ? { ok: true, items, n: items.length, say: "못 한 것 " + (rows.length - items.length) + " · " + r.why } : r; items.push(...r.rows.map((q) => q.row)); } return { ok: true, items, n: items.length }; },
      back: (items, rows, undo) => (undo ? STU.trash(items, true) : STU.restore(items)) }),
  };
  const target = (rows) => { const n = X.who && X.who(rows[0]); return n ? "대상 · " + n + (rows.length > 1 ? " 외 " + (rows.length - 1) + (X.unit || "줄") : "") : ""; };   /* 묻는 창마다 누구 것인지(실사용 261231) */
  return (L || []).map((a) => {
    const kind = Object.keys(KIND).find((k) => a[k]); if (!kind) return null;
    const J = KIND[kind](a), Q = a.ask, ask = Q && !(Q.fields || []).length, hit = (row) => condOf(a.when, ymd(new Date()))(text(row));
    const job = (x) => Object.assign({}, J, { key: a.key, at: a.at || "", cell: a.cell /* 표의 칸에 단추로 보일 때의 글(결제 입력 — 단추 속성) */, sets: a.set, label: a.name, done: a.name, many: !!a.many, adds: !!(a.add || a.copy), danger: a.tone === "danger", fits: hit, icon: a.tone === "danger" ? "x" : J.icon,
      run: (rows, sure) => (ask && !sure ? Promise.resolve({ ask: { title: Q.title, sub: [target(rows), askText(Q, X.say, rows, text)].filter(Boolean).join(" · "), ok: a.name } }) : J.run(rows, x || { v: {}, t: {} })) });
    return Object.assign(job(), a.blocks ? { plan: planOf(a, X, text) } : Q && !ask ? { open: (rows, o) => { const many = rows.length > 1, EACH = many ? Q.fields.filter((f) => f.each) : [], first = (f, r) => [].concat(f.from).map((c) => text(r)(c)).find((v) => v) || "", num = (f, r) => Number(String(first(f, r)).replace(/[^\d.-]/g, "")) || 0; return askForm(X.H, Object.assign({ at0: Object.fromEntries(Q.fields.filter((f) => f.from).map((f) => [f.key, f.over ? /^-/.test(String(first(f, rows[0]))) ? String(first(f, rows[0])).slice(1) : "" : first(f, rows[0])])) /* from = 처음 값을 줄의 그 열에서(결제 금액 = 남은 금액) · over = 그 값이 −일 때만 부호를 떼고(환불 금액 = 더 받은 금액) */, fields: Q.fields.filter((f) => !EACH.includes(f)), title: Q.title || a.name, note: [!o.named && target(rows) /* 줄 메뉴에서 열면 옆 보조창은 다른 줄일 수 있음 */, EACH.length ? [rows.length + (X.unit || "줄")].concat(EACH.map((f) => f.name + " 합계 " + rows.reduce((n, r) => n + num(f, r), 0).toLocaleString("ko-KR") + (f.kind === "금액" ? "원" : ""))).join(" · ")   : Q.note].filter(Boolean).join(" · ") /* each = 여러 줄이면 묻지 않고 줄마다 제 값(결제 금액 = 그 줄의 남은 금액) */, label: a.name, numbers: J.numbers, of: text(rows[0]) }, o, { run: (v) => o.run(job(EACH.length ? Object.assign({}, v, { own: (r) => Object.fromEntries(EACH.map((f) => [f.key, J.numbers ? num(f, r) : first(f, r)])) }) : v)) })); } } : {});
  }).filter(Boolean);
}
/* 탭에서 바로 정하는 일 → { tab 그 탭 이름, born(줄, 줄들) 막 추가한 줄(같은 클래스끼리 한꺼번에), open(줄, 놓을 자리, { notice, done }) → { destroy() }, hook 저장된 뒤 목록이 할 일 } */
const BORN = new Map();   /* 명세마다가 아니라 한 곳 — 추가한 자리(학생의 수강 탭)와 여는 자리(그 수강의 보조창)의 명세가 다름 */
function planOf(a, X, text) {
  const C = a.blocks, STU = X.STU;
  const P = { tab: a.tab, hook: null,
    born(row, rows) { const g = text(row)(C.cls); BORN.set(row, rows.filter((r) => r !== row && text(r)(C.cls) === g)); },
    open(row, el, o) {
      let w = null, dead = false; const G = BORN.get(row), rows = [row].concat(G || []);
      (async () => {
        for (let n = 0; n < 4 && rows.some((r) => !(text(r)(C.cls) && text(r)(C.who))) && STU.sync; n++) { if (n) await new Promise((ok) => setTimeout(ok, 500)); await Promise.resolve(STU.sync(rows)).catch(() => {}); }   /* 막 만든 줄은 서버 값이 아직 없음 — 읽힐 때까지 */
        if (!dead) w = blockPlan(el, X, { notice: o.notice, id: row.slice(4), born: !!G, more: rows.slice(1).map((r) => ({ id: r.slice(4), of: text(r) })), of: text(row), cfg: C, over: () => BORN.delete(row), done: async () => { STU.touch(); await Promise.resolve(STU.sync(rows)).catch(() => {}); o.done(); if (P.hook) P.hook(rows, !!G); } });
      })();
      return { destroy() { dead = true; if (w) w.destroy(); } };
    } };
  return P;
}
