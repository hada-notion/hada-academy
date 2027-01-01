// 메뉴 구성의 딸린 목록(subs) → 보조창 · 개별 페이지에 끼우는 목록 선언(view/sub-list.js). 어느 메뉴인지 모른다 — 읽을 보기 · 보일 열 · 추가 · 열기 · 삭제가 모두 구성에 있다.
//   partList(부품 이름, P 구성, { call 창구, H 물을 창의 재료(form.js), branch(), sync(주인 줄) 주인 줄을 다시 읽음, face(보기, id) 그 자료의 표지 }) → 선언
//     줄은 첫 열이 윗줄, 나머지가 아랫줄. 열의 꼴(날짜 · 금액 · 크기)은 추가 칸의 kind, 없으면 서버 칸 이름(…_on 날짜 · …_month 달 · …_at 시각)이나 값의 꼴(칸 주소가 없는 것)로 앎 — 수정할 수 있는 것은 이 표의 제 칸뿐(이어진 이름은 보기만)
//     cell(주인 줄, 열) 주인 줄의 값 — 추가 칸의 mine [열] = 고를 줄 가운데 주인의 것만
//     by 가 없으면 주인 없는 목록(설정 › 옵션의 청구 항목 · 휴가 종류) · more = 고칠 때만 있는 칸 · quiet = 줄에는 안 적는 열 · add.last = 새 줄을 맨 뒤에 놓는 순서 칸 · drop 'gone' = 휴지통 없이 삭제(먼저 묻고, 쓰는 곳이 있으면 서버가 거절)
//     kids { 이름: 딸린 목록 구성 } = 줄을 열면 작은 창 안, 칸 아래에 놓이는 목록(그 줄이 주인)
//     live { col, is, why } = 그 값인 줄만 고치고 뺄 수 있음 · fix { op, by, args { 열: 보낼 이름 }, done } = 고친 칸을 줄마다 한 번에 서버 일로 · drop { op, by, name, ask 물음 창 } = 까닭을 묻고 빼는 일(재무 › 수강료의 결제)
//     why = 고치는 곳이 다른 메뉴인 목록에서 칸을 누르면 알릴 글
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 160 · 161(subs) · 208(mine)
import { dayOf } from "../core/span.mjs?v=dbd033a1";
import { plain } from "../inputs/doc/logic.mjs?v=dbd033a1";
import { dropAsk } from "../inputs/pick-board/draw.js?v=dbd033a1";
import { sizeText } from "../inputs/file/logic.mjs?v=dbd033a1";
import { openFile, pickFile, putFile } from "../server/files.js?v=dbd033a1";
import { CODEC, cellText, codec, onTouch, say, touched } from "../server/rows.mjs?v=dbd033a1";
import { shared, sideRows } from "../server/side-rows.mjs?v=dbd033a1";
import { columns } from "./fields.mjs?v=dbd033a1";
import { askForm } from "./form.js?v=dbd033a1";
import { josa } from "../core/josa.mjs?v=dbd033a1";
import { crewOf } from "./crew.js?v=dbd033a1";
import { kindsOf } from "./kinds.mjs?v=dbd033a1";
import { matesOf } from "./mates.js?v=dbd033a1";
import { twins } from "./twins.mjs?v=dbd033a1";
import { enterNew } from "../view/sub-list.js?v=dbd033a1";

const RO = "여기서는 보기만 합니다", KIND = [[/_on$|_date$|_(start|end)$/, "날짜"], [/_month$/, "달"], [/_at$/, "날짜시각"]];
const MOVED = new Map();   /* 수정한 줄 → 새로 생긴 줄(결제 수정): 열려 있던 창이 새 줄로 따라감. 저장하면 목록이 새로 그려지므로 목록마다가 아니라 여기 하나 */
const STAMP = /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d/;
export function partList(key, P, X) {
  const A = P.add, names = P.names || {}, label = (k) => names[k] || k, fields = (A && A.fields) || P.forms || [], file = !!(P.open || (A && A.file)), fieldOf = (k) => fields.concat(P.more || []).find((f) => f.name === label(k) || f.key === k);
  const KIDS = Object.entries(P.kids || {}).map(([n, Q]) => partList(n, Q, X));
  const send = (op) => Promise.resolve(X.call(op)).then((r) => (r && r.ok ? r : { ok: false, why: say(r ? r.why : "net"), net: !r || r.why === "net" }), () => ({ ok: false, why: say("net"), net: true }));
  /* 고르는 줄 = 이 줄의 주인의 것만(구성의 mine [열] — 앞의 열이 비면 다음 열) */
  const ownOnly = (L, row) => { const col = L.find((k) => X.cell(row, k)) || L[0]; return { col, is: [X.cell(row, col)] }; };
  function make(row) {
    const ownId = () => String(X.cell(row, P.own) || ""); let id = P.own ? ownId() : row.slice(4), S = [], D = [];   /* own = 주인 id 가 든 열(접는 칸의 목록 — menus/folds.mjs) */   /* S = 서버 줄 [{ id, c { 열: 서버 칸 } }] · D = 화면의 값 [{ id, v { 열: 화면 글 } }] */
    /* 열의 선언: 추가 칸이 있으면 그 입력기, 없으면 서버 칸 이름으로 날짜인지 앎 */
    const decl = (k) => { const x = S.map((r) => r.c[k]).find((c) => c && c.src), f = fieldOf(k), v = cellText(S.map((r) => r.c[k]).find((c) => cellText(c) !== "")), time = x && /_time$/.test(x.src.c), date = x ? KIND.find(([re]) => re.test(x.src.c)) : /^\d{4}-\d\d-\d\d[ T]\d/.test(v) ? KIND[2] : null, g = f && !f.pick ? f : time ? { input: "시각" } : date ? { input: "날짜", kind: date[1] } : { input: "글" };
      const { lead, pinned, when, max, ...c } = columns({ key: "", fields: [Object.assign({}, g, { key: k, name: label(k) })] }, { opts: (list) => ({ opts: () => X.H.list(list), edit: X.H.edit && (() => X.H.edit(list)) }) })[k]; return Object.assign(c, { key: k }); };
    /* 본문인 열(P.doc): 줄에는 꾸밈을 뺀 첫 줄만. 한 줄짜리 글은 여기서 바로 고치고, 여러 줄 · 사진 · 파일이 든 본문은 「본문」 탭에서만(한 줄 입력기로 고치면 나머지가 지워짐) */
    const isDoc = (k) => (P.doc || []).includes(k), lines = (v) => String(v || "").split("\n").filter((x) => x.trim()), rich = (v) => lines(v).length > 1 || /\]\(file:/.test(String(v || "")), head1 = (v) => { const L = lines(plain(v)); return L.length ? L[0] + (rich(v) ? " …" : "") : rich(v) ? "사진 · 파일" : ""; };
    const alive = (r) => !P.live || (!!r && P.live.is.includes(cellText(r.c[P.live.col])));   /* 구성의 live = 이 값인 줄만 고치고 뺄 수 있음(취소한 결제는 보기만) */
    const dropAs = (k) => { const x = P.drop && P.drop.per && P.live && rowOf(k) && P.drop.per[cellText(rowOf(k).c[P.live.col])]; return x ? Object.assign({}, P.drop, x) : P.drop; }, drops = (k) => alive(rowOf(k)) || dropAs(k) !== P.drop;   /* per = 값마다 다른 취소(환불 줄의 「환불 취소」) */
    const own = (r, k) => { const c = r && r.c[k]; if (P.fix) return !!r && k in P.fix.args && alive(r); return !!c && !!c.src && (!P.table || (c.src.t === P.table && c.src.id === r.at)) && (P.edit === true || (P.edit || []).includes(k)) && !(isDoc(k) && rich(cellText(c))); };
    const show = (k, v) => { const c = decl(k), n = Number(v); return v === "" || (P.quiet || []).includes(k) ? "" : isDoc(k) ? head1(v) : c.as === "bool" ? (k === "사용" ? (v ? "" : "사용 중지") : v ? label(k) : "") : c.kind === "단위" && c.unit ? v + c.unit : file && k === "크기" ? sizeText(n) : c.kind === "금액" ? n.toLocaleString("ko-KR") + "원" : c.kind === "날짜시각" ? v.slice(0, 10) : STAMP.test(v) ? CODEC.stamp.as(v).slice(0, 10) : v; };   /* 선언이 없는 시각 칸(파일의 올린 때)도 다른 날짜와 같은 꼴로 */
    const first = P.sort || [], order = (a, b) => { for (const { col, desc } of first) { const x = cellText(a.c[col]), y = cellText(b.c[col]); if (x === y) continue; if (!x || !y) return x ? -1 : 1; return x.localeCompare(y, "ko", { numeric: true }) * (desc ? -1 : 1); } return 0; };
    const side = sideRows({
      async fetch() { if (P.inline) return X.inline(row, P); if (P.own && !(id = ownId())) return [];   /* 주인이 아직 없음(확정 전 수강료의 청구) = 빈 목록. 확정하면 생기므로 읽을 때마다 다시 봄 */ const r = await send({ op: "slice", name: P.view, ...(P.by && { eq: { [P.by]: id } }) }); return r.ok ? r.rows : null; },
      take(L) { S = L.map((x) => ({ id: x.key || x.row, at: x.row, c: x.cells })).sort(order); }, reset() { D = S.map((r) => ({ id: r.id, v: Object.fromEntries(P.cols.map((k) => { const t = cellText(r.c[k]), c = decl(k); return [k, t !== "" && c.as ? codec(c).as(t) : t]; })) })); },
    });
    const EL = P.else || {}, elseOf = (k, c) => (EL[c] ? cellText((rowOf(k) || { c: {} }).c[EL[c]]) : "");   /* 비었을 때 쓰이는 값이 든 열(점수의 전체 문항 = 테스트의 것) */
    const TW = P.twin, tail = (k) => { const at = (r, c) => cellText(r.c[c]), t = TW && twins(S.map((r) => ({ id: at(r, TW.id), name: at(r, TW.col), say: TW.by.map((c) => at(r, c)) }))).get(at(rowOf(k) || { c: {} }, TW.id)); return t ? " · " + t : ""; };   /* 이름이 같은 다른 사람이 있을 때만 */
    const rowOf = (k) => S.find((r) => r.id === k), val = (k, c) => { const r = D.find((x) => x.id === k); return r ? r.v[c] : ""; }, kin = new Set() /* 같이 적은 다른 주인 줄 */, after = () => side.read().then(() => { if (P.table) touched(P.table);   /* 같은 표를 보는 다른 자리(다시 그려진 목록)도 다시 읽음 — 편집 모드에서 모아 저장한 값이 줄에 안 보이던 것 */ return X.sync([row, ...kin]); });
    const put = async (op, items) => { const r = await send({ op, items }); if (r.ok) await after(); return r; };
    /* 보낸 것은 목록 하나로: 되돌리기는 주인 표와 같은 목록에 */
    /* 서버 말로 없애고 되살리는 목록(P.drop.op): 보낼 값은 그 줄의 열에서 */
    const of = (args, c) => Object.fromEntries(Object.entries(args).map(([a, col]) => [a, cellText(c[col])]).filter(([, v]) => v !== ""));
    const dropOp = (k, run) => { const c = rowOf(k).c, B = P.drop.back; D = D.filter((r) => r.id !== k); const go = async (o) => { const r = await send(Object.assign({ op: o.op }, of(o.args, c))); if (r.ok) await after(); return r; };
      side.commit(run, { done: P.noun + " 삭제", turn: true, run: async () => { const r = await go(P.drop); return r.ok ? { ok: true, items: [k], n: 1 } : r; }, back: (items, rows, undo) => go(undo ? B : P.drop).then((r) => { side.again(); return r; }) }); };
    /* 고친 칸을 모아 줄마다 한 번에 보내는 일(구성의 fix — 결제 수정은 앞 결제를 취소하고 새로 넣는 일이라 칸마다 보내면 줄이 여럿 생김) */
    const FIX = new Map(), send1 = (k, run) => { const L = FIX.get(k), at = (rowOf(k) || { at: k }).at; FIX.delete(k); side.commit(run, { done: P.fix.done, turn: true, run: async () => { const r = await send({ op: P.fix.op, [P.fix.by]: at, set: L }); if (r.ok) { if (r.id) MOVED.set(k, r.id); await after(); } return r.ok ? { ok: true, items: [k], n: 1 } : r; } }); };
    const fixed = (k, c, v, run) => { const d = decl(c), z = v == null || v === "" ? { v: null } : d.as ? codec(d).to(v) : { v: String(v) }; if (z.why) { side.draw(); return false; } D.find((r) => r.id === k).v[c] = v; if (!FIX.has(k)) { FIX.set(k, {}); setTimeout(() => send1(k, run), 0); } FIX.get(k)[P.fix.args[c]] = d.kind === "금액" && z.v != null ? Number(String(z.v).replace(/[^\d]/g, "")) : z.v; return false; };
    /* 까닭을 묻고 빼는 일(구성의 drop.ask — 결제 취소) */
    const dropAsked = (k, run, notice) => { const Q = dropAs(k), at = (rowOf(k) || { at: k }).at; askForm(X.H, { title: Q.ask.title, note: Q.ask.note, label: Q.ask.label, fields: Q.ask.fields, of: () => "", home: document.body, at: document.body, notice, run: async ({ v }) => { const r = await send(Object.assign({ op: Q.op, [Q.by]: at }, v)); if (r.ok) { await after(); side.again(); notice(Q.name + "했습니다"); } return r; } }); };
    const drop = P.drop && P.drop.ask ? dropAsked : P.drop && P.drop.op ? dropOp : (k, run) => { D = D.filter((r) => r.id !== k); side.commit(run, { done: P.noun + " 삭제", turn: true, run: async () => { const items = [{ t: P.table, id: (rowOf(k) || { at: k }).at }], r = await put("trash", items); return r.ok ? { ok: true, items, n: 1 } : r; }, back: (items, rows, undo) => put(undo ? "restore" : "trash", items).then((r) => { side.again(); return r; }) }); };
    /* 휴지통 없이 삭제: 쓰는 곳이 없는지 본 뒤 묻고 삭제(되돌릴 수 없음) */
    const gone = (k, run, notice) => { const op = { op: "dropOption", t: P.table, id: (rowOf(k) || { at: k }).at }; dropAsk({ check: () => send(Object.assign({ check: true }, op)) }, val(k, P.cols[0])).then(async (y) => { if (y !== true) return; const r = await send(op); if (r.ok) await after(); else if (notice) notice(r.why); side.again(); }); };
    const KN = A && A.kinds ? kindsOf(A.kinds, (c) => !!X.cell(row, c)) : null, kinded = (L) => (KN ? KN.fields(L) : L);   /* 맨 위에서 구분을 골라 저장할 표를 가름 */
    const OW = () => (A && A.crew && A.crew.at ? X.cell(row, A.crew.at) : id);   /* 한 사람 줄(출석)에서 연 추가 창의 주인 줄(수업) */
    async function add(v, M) {
      if (KN) { const z = KN.pick(v, M && M.flat ? M.flat(v) : v), Q = z.kind, who = Q && Q.crew && M && !(Q.whole && M.all && M.all(v)) /* whole = 모두 골랐으면 비워 둠(= 수업의 모두) */ ? { [Q.crew]: "{" + M.rows(v).map((k) => String(k).replace(/^srv:/, "")).join(",") + "}" } : {};   /* 고른 학생에게만(구분의 crew 칸) */ v = z.v; if (Q) { const r = await send({ op: "create", branch: X.branch(), items: [{ t: Q.t, values: Object.assign({ [Q.by]: Q.own ? id : OW() }, v, who) }] }); if (r.ok && Q.then && r.made && r.made[0]) await send({ op: Q.then.op, [Q.then.arg]: r.made[0].id }); if (r.ok) { await side.read(); X.sync([row]); touched(Q.t);   /* 그 표의 목록(과제 · 테스트)이 다시 읽음 */ } return r.ok ? Object.assign({}, r, { t: Q.t, noun: Q.noun }) : r; } }
      if (A.last && !M) v = Object.assign({ [A.last]: String(S.reduce((m, r) => Math.max(m, Number(cellText(r.c["순서"])) || 0), 0) + 1) }, v);   /* 새 줄은 맨 뒤 */
      if (A.op) return send(Object.assign({ op: A.op, [A.by]: id }, v)).then(async (r) => { if (r.ok) await after(); return r; });
      const its = (M ? M.items(v) : [Object.assign(A.set ? Object.fromEntries(Object.entries(A.set).map(([c, col]) => [c, X.cell(row, col)])) : A.by ? { [A.by]: id } : {}, v)]).map((values) => ({ t: A.t || P.table, values })), one = (L) => send({ op: "create", branch: X.branch(), items: L });
      const r = M && M.apart && M.apart(v) ? await its.reduce(async (was, it) => { const a = await was; if (!a.ok) return a; const z = await one([it]); return z.ok ? Object.assign({}, z, { made: (a.made || []).concat(z.made || []) }) : z; }, Promise.resolve({ ok: true, made: [] })) /* 따로 적기 = 한 사람씩 보냄 — 저마다 제 묶음 */ : await one(its); if (r.ok) { if (M && !A.crew) M.rows(v).forEach((k) => kin.add("srv:" + k)); await side.read(); X.sync([row, ...kin]); } return r;   /* 주인 줄은 창을 닫은 뒤에 맞춤 — 연달아 넣을 때 기다리지 않게 */
    }
    /* 새 줄도 되돌릴 수 있게: 이미 저장된 추가를 되돌리기 목록에만 올림(되돌리면 휴지통으로, 다시 하면 되살림) */
    const added = (r, run) => { const items = !A.op && P.drop !== "gone" && (r.made || []).map((x) => ({ t: r.t || A.t || P.table, id: x.id })); if (!items || !items.length) return false;
      side.commit(run, { done: (r.noun || P.noun) + " 추가" + (items.length > 1 ? " · 모두 " + items.length + ((A.mates || A.crew || {}).unit || "건") : ""), turn: true, run: async () => ({ ok: true, items, n: items.length }), back: (L, rows, undo) => put(undo ? "trash" : "restore", L).then((z) => { side.again(); return z; }) }); return true; };
    async function addFile(v, notice) {
      const f = await pickFile(); if (!f) return { ok: false }; notice("올리는 중 · " + f.name); const r = await putFile(X.call, Object.assign({ op: A.op, [A.by]: id }, v), f);
      if (r.lost && P.drop) await send({ op: "trash", items: [{ t: P.table, id: r.id }] });   /* 파일 없이 줄만 남지 않게 */
      if (r.ok || r.lost) await after(); side.again(); notice(r.ok ? "올렸습니다 · " + f.name : r.why); return r;
    }
    /* 주인 줄이 표에서 바뀌거나(이 목록의 칸을 표에서도 고치는 자리), 다른 자리(탭)에서 같은 표의 줄이 바뀌면 다시 읽음 */
    const off = P.table ? onTouch((t) => { if (t === P.table && !side.busy() && side.state() === "ok") side.again(); }) : !X.watch ? null : X.watch((rows) => { if (!side.busy() && side.state() === "ok" && (!rows || rows.includes(row))) side.again(); });
    return Object.assign(side, off ? { stop: off } : {}, {
      kids: KIDS.length ? (k) => { const r = rowOf(k); return r ? KIDS.map((D) => ({ D, row: "srv:" + r.at })) : []; } : null,   /* 줄을 열면 그 아래 놓일 딸린 목록(구성의 kids — 묶음 학습기록 › 학생마다 학습활동) */
      head(k) { if (!P.cols.includes("날짜")) return ""; const d = /(\d{4})[-.](\d{1,2})[-.](\d{1,2})/.exec(String(val(k, "날짜") || "")); if (!d) return ""; const n = ["주제", "이름", "제목"].map((c) => P.cols.includes(c) && val(k, c)).find(Boolean); return d[2].padStart(2, "0") + "." + d[3].padStart(2, "0") + " " + (n || P.noun); },   /* 날짜 있는 기록 줄을 열었을 때의 머리 = 언제 + 무엇(대표 261227 시안) */
      table: P.table, direct: !!P.go && !P.edit && !P.drop && !P.open, none: P.empty, rows: () => D.map((r) => r.id), now: (k) => (MOVED.has(k) && rowOf(MOVED.get(k)) ? MOVED.get(k) : k), next: !!P.next, value: (k, c) => val(k, c) + (TW && c === TW.col ? tail(k) : ""), opts: () => null, leave: () => "",
      line(k) { const B = P.badge, st = B ? val(k, B.col) : "", T = P.cols.filter((c) => !B || c !== B.col).map((c) => [c, show(c, val(k, c) == null ? "" : val(k, c)) + (TW && c === TW.col ? tail(k) : "") || elseOf(k, c) || (P.blank || {})[c] || ""]).filter(([, t]) => t !== ""), [head, ...rest] = T; return { c: P.kindTag || "", mark: P.kindTag && X.kindMark ? X.kindMark(P.kindTag) : P.logo && X.logo ? X.logo(val(k, P.logo)) : P.face && X.face ? X.face(P.face.view, cellText((rowOf(k) || { c: {} }).c[P.face.id])) : "", state: st && { t: st, c: (B.tone || {})[st] }, t: head ? head[1] : P.noun, s: rest.map(([c, t]) => (names[c] && names[c] !== t ? names[c] + " " : "") + t).join(" · ") }; },
      cols: (k) => P.cols.map((c) => Object.assign(decl(c), own(rowOf(k), c) ? (elseOf(k, c) ? { ex: "비우면 " + elseOf(k, c) } : {}) : { input: "글", as: null, ro: (P.live && !alive(rowOf(k)) && P.live.why) || P.why || RO }, own(rowOf(k), c) ? {} : { kind: decl(c).kind === "금액" ? "금액" : "" })),
      change(k, c, v, run) {
        if (P.fix) return fixed(k, c, v, run);
        const d = decl(c), z = v === "" || v == null ? { v: null } : d.as ? codec(d).to(v) : { v: String(v) }; D.find((r) => r.id === k).v[c] = v;
        side.commit(run, { done: label(c) + " 바꿈", quiet: true, turn: true, run: async () => { if (z.why) return { ok: false, why: z.why }; const x = rowOf(k).c[c], items = [{ src: x.src, value: z.v, expect: x.v == null ? null : String(x.v) }], r = await put("edits", items); if (r.ok) x.v = z.v; /* 다음 저장은 이 값에서 */ return r.ok ? { ok: true, items, n: 1 } : r; },
          back: (items, rows, undo) => put("edits", items.map((q) => (undo ? { src: q.src, value: q.expect, expect: q.value } : q))).then((r) => { side.again(); return r; }) }); return false;
      },
      start: A && (async (at, run, notice, pane, made) => { if (P.shut && String(X.cell(row, P.shut.col)) === String(P.shut.is)) return notice(P.shut.why); const G = A.mates || A.crew, read = (view, range, more) => send(Object.assign({ op: "slice", name: view, branch: X.branch() }, range ? { range } : {}, more)), M = A.crew ? await crewOf(A.crew, { id: OW(), me: A.crew.at ? id : null, day: X.cell(row, A.crew.day), read, free: KN && KN.free }) : A.mates ? await matesOf(A.mates, { id, by: A.by, day: X.cell(row, A.mates.day), read }) : null; if (G && !M) return notice("함께 적을 학생을 읽지 못했습니다"); if (!at.isConnected) return; const T = P.noun + " 추가", go = (b) => askForm(X.H, Object.assign({ fields: kinded(fields).map((f) => (f.mine ? Object.assign({}, f, { where: { and: [f.where || {}, ownOnly(f.mine, row)] } }) : f)).map((f) => (f.skip ? Object.assign({}, f, { out: S.filter((r) => !f.until || !cellText(r.c[f.until])).map((r) => cellText(r.c[f.skip])) }) : f)).flatMap((f) => (M && M.after === f.key ? [Object.assign({}, f, { out: (f.out || []).concat(M.out), fixed: true })].concat(M.under ? [] : M.fields) : M && M.under === f.key ? [f].concat(M.fields) : [f])).concat(M && !M.after ? M.fields : []).concat((M && M.last) || []) /* last = 맨 아래에 놓을 칸(묶어서 적기 · 사람 목록) */, top: A.top ? { title: A.top.title, name: A.top.name, rows: A.top.rows.map((r) => ({ label: r.name, t: String(r.col.map((c) => X.cell(row, c)).find(Boolean) || "").replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$1.$2.$3").replace(/^(\d\d:\d\d):\d\d$/, "$1") /* 정보 탭과 같은 날짜 · 시각 꼴 */ })).filter((r) => r.t) } : null /* 주인 줄의 값(클래스 · 수업일 · 수업시간)을 위 묶음에 */, title: T, label: A.file ? "파일 선택" : "추가", home: at.parentElement, at, of: () => "", numbers: !!A.op, notice, run: async ({ v }) => { const r = await (A.file ? addFile(v, notice) : add(v, M)); if (r.ok && !added(r, run)) side.again(); if (r.ok && made && !A.file) made(r.noun && r.noun !== P.noun ? r.noun + josa(r.noun, "을", "를") + " 추가했습니다" : undefined);   /* 다른 구분으로 적었으면 그 이름으로 알림(과제를 추가했습니다) */ if (r.ok && r.t && r.t !== P.table && (r.made || []).length === 1) enterNew(r.t, r.made[0].id);   /* 구분으로 다른 표에 생긴 줄 = 그 목록에서 열림 */ return A.file ? Object.assign({}, r, { why: "" }) : r; } }, b)); return !fields.length ? addFile({}, notice) : pane ? pane({ title: T }, go) : go(); }),
      tap: P.open && ((k, notice) => openFile(X.call, { op: P.open.op, [P.open.by]: k }).then((r) => { if (!r.ok) notice(r.why); })),
    }, P.go ? { go: (k) => { const c = (rowOf(k) || {}).c; const to = c && "srv:" + cellText(c[P.go.id]); return c ? { label: P.go.label, to: { key: P.go.menu, row: to, tab: "", day: P.go.day ? dayOf(cellText(c[P.go.day])) : undefined /* 날짜로 넘기는 메뉴는 그 줄이 든 때로 */, branch: cellText(c[P.go.branch]), out: to === row } } : null; /* out = 같은 줄을 다른 관에서 보는 것(소속) — 보조창이 아니라 그 관으로 */ } } : {}, P.drop ? (file ? { out: { tip: "삭제", run: drop } } : { drops, dropSay: P.drop.per ? (k) => dropAs(k).name : P.drop.name, drop: P.drop === "gone" ? gone : drop }) : {});
  }
  const live = shared(make); return { key, title: P.name, noun: P.noun, cols: [], live, fresh: !!(P.add && P.add.file), icon: (X.iconOf && X.iconOf(P.kin)) || "" };

}
