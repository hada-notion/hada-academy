// 많이 선택 부품 — 구성의 many { 부품 이름: P } 를 읽어 딸린 목록 선언으로(그리기 = cells/draw.js, 계산 = many.mjs). 어느 메뉴인지 모른다.
//   manyParts(many, X) → { 부품 이름: 선언 } 있는 줄의 것 — 이어진 것의 목록(view/sub-list.js) · 빼기와 추가는 바로 저장 · 되돌리기
//   manyNew(P, X, 처음부터 고를 묶음 id(없어도 됨)) → { part 아직 없는 줄의 것(추가 창에 끼움), picked() → [id], save(줄의 칸 값) → 서버 답 }
//     X = { call 창구, id(줄, 열) 서버가 준 값, sync(줄), branch(), lists(보기) → 읽어 둔 줄, face(보기, 줄) → { c, mark } }
//     P(many.mjs 에 더해) = { on { view, by 이 줄의 id 로 거르는 열, id, from, to 이어진 기간(없어도 됨), group 묶음 이름의 열 }, go 줄을 누르면 갈 메뉴, day 이 줄이 시작하는 날의 열, branch 이 줄의 관 열, first 먼저 놓을 묶음 id 들의 열, save { op, by 이 줄의 id, ids 고른 것 모두, day 이날부터, make 새 줄의 칸 값 }, blank 하나도 없어도 됨, none · empty · need · keep(다 뺄 때 덧붙임) · lock 안내 글 }
//     저장은 고른 것 모두를 한 번에(무엇이 늘고 줄었는지는 서버가 셈)
import { cellBoard } from "../cells/draw.js?v=b80e95f3";
import { dayOf, ymd } from "../core/span.mjs?v=b80e95f3";
import { cellText, idsOf } from "../server/rows.mjs?v=b80e95f3";
import { shared, sideRows } from "../server/side-rows.mjs?v=b80e95f3";
import { sender } from "./cell-parts.js?v=b80e95f3";
import { askForm } from "./form.js?v=b80e95f3";
import { ON, adds, apply, cells, edits, picked, pool, regrow, took } from "./many.mjs?v=b80e95f3";

const at = (x, k) => cellText(x.cells[k]), today = () => ymd(new Date());
/* 고를 것 모두 → { list, groups } 또는 null */
const reader = (P, X, send) => async (day, branch) => {
  const r = await send({ op: "slice", name: P.from.view }), G = P.group; if (!r.ok) return null;
  const groups = new Map(G ? X.lists(G.view).filter((x) => !G.branch || at(x, G.branch) === branch).map((x) => [x.row, Object.assign({ v: x.row, t: at(x, "이름") }, X.face(G.view, x))]) : []);
  return { groups, list: pool(P, r.rows, { groups, at, day, branch, face: X.face }) };
};
const texts = (P) => { return { ways: [ON], ph: (P.group ? P.group.name + " 또는 " : "") + P.name + " 추가", none: () => P.none || "", empty: (R) => (!R || R.list.length ? "" : P.empty || "선택할 것이 없습니다"), say: (R, D) => picked(D).length + P.unit }; };
export function manyNew(P, X, first) {
  const send = sender(X.call), read = reader(P, X, send), T = texts(P); let D = [];
  const make = () => {
    let R = null; const m = sideRows({ fetch: () => read(today(), X.branch()), take(r) { const ks = () => new Set(first ? r.list.filter((x) => x.g === first).map((x) => x.k) : []); R = Object.assign(r, { on: ks(), seen: ks() }); }, reset() { D = cells(R); } });
    return Object.assign(m, { ways: T.ways, cells: () => D, say: () => T.say(R, D), none: T.none, set(E) { D = apply(D, E); m.draw(); }, adds: { ph: T.ph, empty: () => T.empty(R), opts: () => (R ? adds(P, R, D) : []), pick(v) { const ks = took(R, v); D = regrow(R, D); m.set(edits(D, ks)); } } });
  };
  return { part: { key: "새 줄의 " + P.name, title: P.name, live: shared(make), draw(host, o) { return cellBoard(host, this, o); } }, picked: () => picked(D),
    save: (values) => (picked(D).length || P.blank ? send({ op: P.save.op, [P.save.make]: values, [P.save.ids]: picked(D) }) : Promise.resolve({ ok: false, why: P.need })) };
}
/* 이어진 것의 목록(대표 270102 「체크 목록 대신 추가 → 선택 창」): 줄 = 이름 · 둘째 줄 묶음 이름과 이어진 기간, 누르면 바로 건너편(go), 줄 끝 × = 빼기, 「추가」 = 선택 창 */
const dot = (d) => d.replace(/-/g, ".");
const one = (key, P, X) => {
  const send = sender(X.call), read = reader(P, X, send), S = P.save, O = P.on;
  const make = (row) => {
    let R = null, D = [];
    const span = (x) => (x.from || x.to ? dot(x.from) + " ~" + (x.to ? " " + dot(x.to) : "") : ""), till = (x) => x.to || "";
    const side = sideRows({ async fetch() {
      const day = [today(), P.day ? dayOf(X.id(row, P.day)) : ""].sort().pop(), [a, b] = await Promise.all([read(day, (P.branch && X.id(row, P.branch)) || X.branch()), send({ op: "slice", name: O.view, eq: { [O.by]: row.slice(4) } })]); if (!a || !b.ok) return null;   /* 아직 시작하지 않은 줄은 시작하는 날의 것 */
      const L = b.rows.map((x) => ({ k: at(x, O.id), name: at(x, P.from.name), g: O.group ? at(x, O.group) : "", from: O.from ? dayOf(at(x, O.from)) : "", to: O.to ? dayOf(at(x, O.to)) : "" })).filter((x) => !till(x) || till(x) >= day).sort((x, y) => x.g.localeCompare(y.g, "ko", { numeric: true }) || x.name.localeCompare(y.name, "ko", { numeric: true }));
      return Object.assign(a, { day, links: L, lock: P.lock && L.some((x) => till(x) || x.from > day) ? P.lock : "" });
    }, take(r) { R = r; }, reset() { D = R.links; } });
    const put = async (ks) => { if (!ks.length && !P.blank) return { ok: false, why: [P.need, P.keep].filter(Boolean).join(" · ") }; const r = await send(Object.assign({ op: S.op, [S.by]: row.slice(4), [S.ids]: ks }, S.day && { [S.day]: R.day })); await side.read(); if (r.ok) X.sync(row); return r; };
    /* 저장은 이어진 것 모두를 한 번에(무엇이 늘고 줄었는지는 서버가 셈) → 못 넣었으면 그 까닭 */
    const turn = (next, done, run) => { let why = ""; const was = D.map((x) => x.k), ks = next.map((x) => x.k), plus = ks.filter((k) => !was.includes(k)), minus = was.filter((k) => !ks.includes(k)), on = (a, b) => [...new Set(R.links.map((x) => x.k).filter((k) => !b.includes(k)).concat(a))] /* 보내는 때의 서버 값에서 내가 바꾼 것만 더하고 뺌 — 그 사이 다른 사람이 더한 것 · 앞에서 거절된 것을 덮지 않음 */; D = next; return side.commit(run, { done, turn: true, run: async () => { const r = await put(on(plus, minus)); if (!r.ok) why = r.why; return r.ok ? { ok: true, items: [{ k: key }], n: 1 } : r; }, back: (items, rows, undo) => side.read().then(() => put(undo ? on(minus, plus) : on(plus, minus))).then((r) => { side.again(); return r; }) }).then(() => why); };
    const of = (k) => D.find((x) => x.k === k) || {};
    return Object.assign(side, { direct: true, rows: () => D.map((x) => x.k), now: (k) => k, value: () => "", opts: () => null, none: P.name + "이 없습니다",
      line: (k) => ({ t: of(k).name, s: [of(k).g, span(of(k))].filter(Boolean).join(" · ") }), go: P.go ? (k) => ({ label: P.name + " 열기", to: { key: P.go, row: "srv:" + k, tab: "" } }) : null, leave: () => "", change: () => false,
      out: { tip: "빼기", run(k, run, notice) { if (R.lock) return notice(R.lock); turn(D.filter((x) => x.k !== k), of(k).name + " 뺌", run); } },
      start(b, run, notice, pane, over) {
        if (R.lock) return notice(R.lock); const on = new Set(D.map((x) => x.k)), C = adds(P, R, [...on].map((k) => ({ k, state: ON }))); if (!C.length) return notice(P.empty || "선택할 것이 없습니다");
        const row1 = (x) => ({ row: x.v, cells: { 이름: { v: x.t + (x.meta ? " · " + x.meta : "") } }, x }), H = { face: (v, q) => ({ c: q.x.c, mark: q.x.mark }), list: () => [] };
        const field = { key: "who", name: P.name, input: "고르기", pick: P.from.view, many: true, need: true, loose: true, fixed: true, rows: () => C.map(row1) };
        const go = (w) => askForm(H, Object.assign({ fields: [field], title: P.name + " 추가", note: P.none || "", label: "추가", of: () => "", home: b.closest(".as-body") || document.body, at: b, notice, async run(v) {
          const ks = new Set(idsOf(String(v.v.who || "")).flatMap((z) => R.list.filter((x) => x.k === z || (x.g && x.g === z)).map((x) => x.k)).filter((k) => !on.has(k))), L = R.list.filter((x) => ks.has(x.k)).map((x) => ({ k: x.k, name: x.name, g: x.g ? R.groups.get(x.g).t : "", from: R.day, to: "" }));
          const why = await turn(D.concat(L), (L.length === 1 ? L[0].name : L.length + P.unit) + " 추가", run); return why ? { ok: false, why } : { ok: true };
        } }, w));
        return pane ? pane({ title: P.name + " 추가" }, go) : go({});
      } });
  };
  return { key, title: "", noun: P.name, cols: [], edits: true, live: shared(make) };
};
export const manyParts = (many, X) => Object.fromEntries(Object.entries(many || {}).map(([k, P]) => [k, one(k, P, X)]));
