// 대시보드 — 격자 카드에 보기 여럿(그릇 하나). 표(table/draw.js) · 줄 보기(board/draw.js)와 같은 이음새라 페이지는 어느 쪽인지 몰라도 된다.
//   dash(box, o) → { send(ev), redraw(), focus(), show(줄), state(), chips(), destroy() } — 상태는 표의 작동 층(table/logic.mjs), 카드 목록은 그 slots.cards(보기 설정과 같이 저장)
//     o = { rows, cols(표에 넘기는 열 + by · num · won · time), noun, unit, hint, value(줄, 열), say(줄, 열), sayNum(열, 수) → 글, opts(열), icon 메뉴 아이콘 { icon, tone },
//       sift(줄들, 필터, 정렬, 묶을 열, 묶음 순서) → { rows, heads 묶음마다 첫 줄 }, groups() 묶을 수 있는 열, board(놓을 자리, 종류, 줄들, 고르면) → 줄 보기, slotsOf 자리 선택 판 글(종류, 자리들, 고르는 자리), filters() 필터에 쓸 열, input(놓을 자리, 열, cb) 입력기, more() 데이터베이스로, none(), onSel, fx, pick({ label, when }, 카드의 필터) 그 줄만 표로 }
//   카드 하나 = 머리(이름 · 종류 · 설정 ⋯, 아래 한 줄) + 보기 하나 + 줄 보기는 "더 보기 ›". 숫자 카드는 작은 이름 · 큰 수 · 아랫줄(num.js). 설정 단추 = 그 카드의 이름 · 종류 · 셈 · 필터 · 정렬 · 자리 · 크기 · 차례 · 삭제
//   칸 수 = 폭이 정함(넓으면 4 · 좁으면 2)
// 규칙: 서버 저장소 docs/결정/화면/레이아웃-이름.md · 격자-카드-최소-크기.md · 설정-단추-순서.md
import { css, style } from "../core/dom.js?v=dbd033a1";
import { icon } from "../icons/icon.js?v=dbd033a1";
import { N } from "../values/values.js?v=dbd033a1";
import { boardCss } from "../board/draw.js?v=dbd033a1";
import { segCss } from "../board/seg.js?v=dbd033a1";
import { place as slotPut, slotsOf } from "../board/logic.mjs?v=dbd033a1";
import { groupPop, hidePop, slotLine, viewPopCss, vpPick } from "../page/viewpop.js?v=dbd033a1";
import { filterPop } from "../view/filter-pop.js?v=dbd033a1";
import * as T from "../table/logic.mjs?v=dbd033a1";
import { numCss } from "./num.js?v=dbd033a1";
import { faceCss, faces, pieceOf } from "./face.js?v=dbd033a1";
import { band, clean, isBoard, isSplit, firstCards, fits, gridOf, HEIGHTS, hop, isCal, isChart, isRows, RATIO, SEC, TYPES, YEAR } from "./logic.mjs?v=dbd033a1";
import { addBtn, card as popCard, cardPop, foot, numAt, popCss, secHead, seg, setBtn, sizes, undoKeys } from "./pop.js?v=dbd033a1";
import { fit } from "./fit.js?v=dbd033a1";
import { MODE } from "../info/mode.mjs?v=dbd033a1";

const dashCss = faceCss + css`
`;
const MANY = 12;   /* 카드가 그리는 줄 수 — 보이는 것은 들어가는 만큼(fit.js) */
const AGG = ["합계", "평균"], SHARE = "전체에서의 비율", typeName = (t) => t + (isChart(t) ? " 차트" : isCal(t) ? " 캘린더" : "");

export function dash(box, o) {
  [viewPopCss, segCss, boardCss, numCss, popCss, dashCss].forEach(style);
  let s = T.init({ rows: o.rows, cols: o.cols, groupMax: 0 }), els = [], pop = null, FP = null, quiet = false, dead = false;
  const C = Object.fromEntries(o.cols.map((c) => [c.key, c])), label = (k) => C[k].label;
  const D = o.cols.map((c) => Object.assign({}, c, { opts: c.input === "고르기" ? o.opts(c.key) : null }));   /* 옵션까지 아는 열 */
  box.className += " ds"; box.tabIndex = 0; box.setAttribute("role", "group"); box.setAttribute("aria-label", o.noun + " 대시보드"); box.innerHTML = '<div class="ds-in"></div>'; const grid = box.firstChild;

  const cards = () => clean(s.slots && s.slots.cards, D);
  const gridN = () => gridOf(s.slots && s.slots.grid), save = (L, g = gridN()) => send({ type: "slots", value: Object.assign({}, s.slots, { cards: L, grid: g === 3 ? 3 : undefined }) }),   /* 날짜 전환 숨김 같은 다른 모양 값은 그대로 */ patch = (i, x) => save(cards().map((c, n) => (n === i ? (c.t === SEC ? Object.assign({}, c, x) : fits(Object.assign({}, c, x))) : c)));
  const canBy = (c) => ["표", "목록", "카드", "갤러리"].includes(c.t), byOf = (c) => (canBy(c) && c.group && C[c.group] ? c.group : "");
  const sifted = (c) => (c.filter || (c.sort && c.sort.length) || byOf(c) ? o.sift(s.rows, c.filter, c.sort, byOf(c), c.rank) : { rows: s.rows, heads: null }), rowsOf = (c) => sifted(c).rows;
  const { nameOf, under, number, chart, none } = faces(o, D, () => s.rows);

  // ── 그리기: 카드마다 바뀐 것만 ──
  function shell(c) {
    if (c.t === SEC) { const el = document.createElement("div"); el.innerHTML = secHead(0, c.name, c.note); return { el: el.firstChild, sec: true, sig: "", inst: null }; }
    const el = document.createElement("div"); el.innerHTML = '<div class="ds-h"><span class="ds-t"></span></div><div class="ds-u"></div><div class="ds-b"></div><button type="button" class="ds-m all" data-ds="more">더 보기 ›</button>' + setBtn;
    return { el, body: el.querySelector(".ds-b"), sig: "", inst: null };
  }
  const drop = (x) => { if (x.inst) x.inst.destroy(); x.el.remove(); };
  function draw() {
    if (dead) return; const L = cards(), small = box.clientWidth && box.clientWidth < N["대시보드-좁음"], cols = small ? 2 : gridN(), B = band(L, cols); box.classList.toggle("nar", !!small);
    while (els.length > L.length) drop(els.pop());
    L.forEach((c, i) => {
      if (els[i] && !!els[i].sec !== (c.t === SEC)) { const old = els[i]; els[i] = shell(c); grid.insertBefore(els[i].el, old.el); drop(old); }   /* 카드 자리에 구역이 왔으면 껍데기를 바꿈 */
      if (!els[i]) { els[i] = shell(c); grid.insertBefore(els[i].el, grid.querySelector(".ds-end")); } if (c.t === SEC) { const e = els[i].el; e.dataset.i = i; e.dataset.sec = c.name; e.firstChild.textContent = c.name; e.children[1].textContent = c.note || ""; return; }
      const x = els[i], { rows, heads } = sifted(c), by = byOf(c), put = isRows(c.t) || isCal(c.t), cut = put && (isCal(c.t) || by /* 묶음 머리의 수가 맞게 */ ? rows : rows.slice(0, MANY));
      x.el.dataset.i = i; x.el.className = "ds-c h" + HEIGHTS.indexOf(c.h) + (c.t === "숫자" ? " num" + numAt(B[i]) : isCal(c.t) ? " cal" : B[i].tall ? " tall" : ""); x.el.style.setProperty("--w", B[i].span); x.el.querySelector(".ds-t").textContent = nameOf(c); x.el.querySelector(".ds-t").title = nameOf(c); x.el.querySelector(".ds-t").classList.toggle("nu-t", c.t === "숫자"); x.el.querySelector(".ds-u").textContent = under(c, rows); x.body.classList.toggle("rows", put); x.body.className = "ds-b" + (put && cut.length ? " rows" : "");
      x.el.querySelector('[data-ds="more"]').hidden = !put || isCal(c.t) || !rows.length;
      if (put && (cut.length || isCal(c.t))) {
        const sig = c.t + JSON.stringify([c.slots || null, by, c.hide || null]);
        if (x.sig !== sig || !x.inst) { if (x.inst) x.inst.destroy(); x.body.innerHTML = "<div></div>"; x.sig = sig; x.inst = o.board(x.body.firstChild, c.t, cut, (sel) => { if (!quiet && sel) picked(sel, x); }); if (by || c.hide) { const z = c.slots || x.inst.state().slots; x.inst.send({ type: "viewLoad", value: Object.assign({ group: by ? [by] : [], hidden: c.hide || [] }, z ? { slots: z } : {}) }); } else if (c.slots) x.inst.send({ type: "slots", value: c.slots }); if (by) x.inst.send({ type: "rowsChanged", rows: cut, heads, dim: new Set() }); }
        else x.inst.send({ type: "rowsChanged", rows: cut, heads: by ? heads : null, dim: new Set() });
        return x.inst.redraw();
      }
      if (x.inst) { x.inst.destroy(); x.inst = null; } const h = put ? none : c.t === "숫자" ? number(c, rows, B[i].join || B[i].tail ? 1 : i) : chart(c, rows); if (x.sig !== h) { x.sig = h; x.body.innerHTML = h; }
    });
    if (!grid.querySelector(".ds-end")) grid.insertAdjacentHTML("beforeend", '<div class="ds-end ds-new">' + addBtn("카드 추가") + addBtn("구역 추가", "sec") + "</div>");
  }
  /* 한 카드에서 고른 줄 = 이 보기의 고른 줄. 다른 카드의 고름은 풂 */
  function mark(from) { quiet = true; els.forEach((x) => { if (x.inst && x !== from) x.inst.send(s.sel && x.inst.state().rows.includes(s.sel.row) ? { type: "pick", row: s.sel.row, col: s.sel.col } : { type: "away" }); }); quiet = false; }
  function picked(sel, from) { s = T.on(s, { type: "pick", row: sel.row, col: sel.col }).s; mark(from); o.onSel(s.sel); }

  function send(ev, e) {
    const a = s.sel, r = T.on(s, ev); s = r.s; draw(); for (const f of r.fx) { if (f.t === "eat") { if (e) e.preventDefault(); } else if (!["scrollTo", "open"].includes(f.t)) o.fx(f, e); }
    if (a ? !s.sel || a.row !== s.sel.row : !!s.sel) { mark(null); o.onSel(s.sel); } return r.fx;
  }

  // ── 카드 설정 판 ──
  /* 판 껍데기는 공용(dash/pop.js). Esc = 한 겹씩: 입력 중인 칸 → 필터 조건 더하기 → 고르기 → 판 */
  const CP = cardPop(box, { at: (i) => els[i].el.querySelector(".ds-set"), now: (p) => { pop = p; }, panel: () => panel(), leave: (t) => { if (FP) FP.leave(t); }, shut: (p) => { if (FP) { FP.destroy(); FP = null; } if (p.name) p.name.destroy(); },
    busy: () => (FP && FP.inner()) || (pop.name && pop.name.view().mode === "edit"), back: () => { if (FP && FP.back()) return true; if (!pop.at) return false; back(); return true; } });
  const close = () => CP.close(), open = (i) => CP.open(i), inView = () => CP.inView();
  const PICK = {   /* 판 안의 선택: [안내, 고를 것들, 고르면 바뀌는 것] */
    kind: () => ["종류", Object.keys(TYPES).filter((t) => (isBoard(t) ? D.some((c) => c.by && !c.time) : isChart(t) ? D.some((c) => c.by) : !isCal(t) || o.dated)).map((k) => ({ key: k, label: typeName(k) })), (k) => ({ t: k, w: TYPES[k].w, h: TYPES[k].h, slots: undefined })],
    by: () => ["나눌 항목", D.filter((c) => c.by && !(isBoard(cards()[pop.i].t) && c.time)), (k) => ({ by: k })],
    agg: () => ["무엇을 셀까요", [{ key: "", label: o.noun + " 수" }].concat(D.filter((c) => c.num).flatMap((c) => AGG.map((a) => ({ key: a + "|" + c.key, label: c.label + " " + a })))).concat(cards()[pop.i].t === "숫자" ? { key: RATIO + "|", label: SHARE } : []), (k) => (k ? { agg: k.split("|")[0], num: k.slice(k.indexOf("|") + 1) || undefined } : { agg: undefined, num: undefined })],
    on: () => ["언제 것을 셀까요", [{ key: "", label: "전체" }].concat(D.filter((c) => c.time && c.by).flatMap((c) => [{ key: c.key, label: "이번 달 " + c.label }, { key: YEAR + "|" + c.key, label: YEAR + " " + c.label }])), (k) => ({ on: k.split("|").pop() || undefined, term: k.startsWith(YEAR + "|") ? YEAR : undefined })],
    sort: () => ["정렬할 항목", [{ key: "", label: "기본 순서" }].concat(D.filter((c) => c.input !== "파일")), (k) => ({ sort: k ? [[k, "asc"]] : undefined })],
  };
  /* 그룹화 · 숨기기 = 보기 설정과 같은 판 */
  const seen = () => D.filter((c) => !c.extra && !(c.hidden && c.lead)), TOOL = { group: (c) => groupPop({ rank: c.rank || "asc", cur: [byOf(c)].filter(Boolean), max: 1, cols: o.groups().map((k) => ({ key: k, label: label(k) })) }), hide: (c) => hidePop({ rows: seen().map((x) => ({ key: x.key, label: x.label, on: !(c.hide || []).includes(x.key), fixed: x.lead || byOf(c) === x.key })) }) };
  const isSec = (c) => c.t === SEC, feet = () => { const L = cards(), i = pop.i; return foot(!!hop(L, i, -1, isSec), !!hop(L, i, 1, isSec), isSec(L[i]) ? SEC : "카드"); };
  function panel() {
    const c = cards()[pop.i], line = (name, act, t) => slotLine(name, t, act), R = (c.filter && c.filter.rules) || [], x = (c.sort || [])[0], host = pop.host; if (pop.name) { pop.name.destroy(); pop.name = null; }
    const vp = (h) => { host.innerHTML = popCard(h); };
    if (c.t === SEC) { vp('<div class="vp-slot"><span>이름</span><span class="ds-nm"></span></div>' + feet()); pop.name = o.input(host.querySelector(".ds-nm"), { v: c.name, label: "구역 이름", ph: SEC }, (f) => { if (f.t === "save") patch(pop.i, { name: f.v || SEC }); }); return; }
    if (pop.at === "filter") { host.innerHTML = ""; FP = filterPop(host, { chips: false, cols: o.filters, note: () => "", get: () => cards()[pop.i].filter || { any: false, rules: [] }, set: (v) => { patch(pop.i, { filter: v && v.rules.length ? v : undefined }); }, close: back }); return; }
    if (pop.at === "slot") return vp(o.slotsPop(c.t, c.slots, pop.slot));
    if (TOOL[pop.at]) { const y = host.firstChild ? host.firstChild.scrollTop : 0; vp(TOOL[pop.at](c)); host.firstChild.scrollTop = y; return; }
    if (pop.at) { const [t, L] = PICK[pop.at](); return vp(vpPick(t, t, L, "set")); }
    vp('<div class="vp-slot"><span>이름</span><span class="ds-nm"></span></div>' + line("종류", "kind", typeName(c.t)) + (isSplit(c.t) ? line("나눌 항목", "by", label(c.by)) : "") + (isRows(c.t) || isCal(c.t) || isBoard(c.t) ? "" : line("세는 것", "agg", c.agg === RATIO ? SHARE : c.agg ? label(c.num) + " " + c.agg : o.noun + " 수")) + (c.t === "숫자" && c.agg !== RATIO && D.some((x) => x.time && x.by) ? line("기간", "on", c.on ? (c.term === YEAR ? YEAR : "이번 달") + " " + label(c.on) : "전체") : "") + line("필터", "filter", R.length ? R.length + "개" : "없음") +
      (isRows(c.t) ? line("정렬", "sort", x ? label(x[0]) : "기본 순서") + (x ? seg("차례", "dir", [["asc", "오름차순"], ["desc", "내림차순"]], x[1]) : "") + (c.t === "표" ? line("보이기 · 숨기기", "hide", (c.hide || []).length ? c.hide.length + "개 숨김" : "모두 보임") : line("표시할 정보", "slot", "고르기")) + (canBy(c) ? line("그룹화", "group", byOf(c) ? label(byOf(c)) : "없음") : "") : "") +
      sizes(c) +
      feet());
    pop.name = o.input(host.querySelector(".ds-nm"), { v: c.name || "", label: "카드 이름", ph: nameOf(Object.assign({}, c, { name: "" })) }, (f) => { if (f.t === "save") patch(pop.i, { name: f.v || undefined }); });
  }
  function back() { if (FP) { FP.destroy(); FP = null; } if (pop.slot) pop.slot = null; else pop.at = null; panel(); inView(); }
  const set = (x) => { patch(pop.i, x); pop.at = null; panel(); inView(); };
  const ACT = {
    more: () => o.more(), set: (b) => open(+b.closest("[data-i]").dataset.i), add: () => { save(cards().concat(fits({ t: "숫자" }))); open(cards().length - 1); },
    dir: (b) => { const x = cards()[pop.i].sort[0]; set({ sort: [[x[0], b.dataset.k]] }); }, wide: (b) => set({ w: +b.dataset.k }), tall: (b) => set({ h: b.dataset.k }),
    sec: () => { save(cards().concat({ t: SEC, name: "새 구역" })); open(cards().length - 1); }, move: (b) => { const r = hop(cards(), pop.i, +b.dataset.k, isSec); close(); save(r.L); open(r.at); }, del: () => { const i = pop.i; close(); save(cards().filter((c, n) => n !== i)); },
  };
  const VP = {   /* 판 안의 줄: 고를 것 열기 · 고름 */
    set: (b) => set(PICK[pop.at]()[2](b.dataset.k)),
    group: (b) => { const k = b.dataset.k, c = cards()[pop.i]; patch(pop.i, k && k !== byOf(c) ? { group: k } : { group: undefined, rank: undefined }); panel(); }, rank: (b) => { patch(pop.i, { rank: b.dataset.k === "asc" ? undefined : b.dataset.k }); panel(); },
    eye: (b) => { const k = b.dataset.k, H = cards()[pop.i].hide || [], N = H.includes(k) ? H.filter((x) => x !== k) : H.concat(k); patch(pop.i, { hide: N.length ? N : undefined }); panel(); }, showall: () => { patch(pop.i, { hide: undefined }); panel(); }, hideall: () => { patch(pop.i, { hide: seen().filter((x) => !x.lead && x.key !== byOf(cards()[pop.i])).map((x) => x.key) }); panel(); },
    slot: (b) => { pop.slot = b.dataset.k; panel(); },
    slotpick: (b) => { const c = cards()[pop.i], now = slotsOf(c.t, o.cols, o.hint, c.slots); patch(pop.i, { slots: Object.assign({}, c.slots, slotPut(now, pop.slot, b.dataset.k)) }); pop.slot = null; panel(); },
  };
  /* 원 조각 · 막대 · 점을 누름 = 그 값의 줄만(카드의 필터까지 걸러) */
  const piece = (el) => { const c = cards()[+el.closest("[data-i]").dataset.i], v = el.dataset.v; o.pick(pieceOf(C[c.by], v), c.filter); };
  const H = {
    click(e) { const v = e.target.closest(".vp.card [data-vp]"), b = e.target.closest("[data-ds]"); if (v) { e.stopPropagation(); return pop.at ? VP[v.dataset.vp](v) : ((pop.at = v.dataset.k), panel(), inView()); } if (b) return ACT[b.dataset.ds](b); const r = e.target.closest("[data-open]"); if (r) return o.open(r.dataset.open); const p = e.target.closest("[data-v]"); if (p) return piece(p); if (!e.target.closest("[data-row],.ds-set")) send({ type: "away" }); },
  };
  Object.keys(H).forEach((k) => box.addEventListener(k, H[k]));
  const ro = new ResizeObserver(draw); ro.observe(box); draw(); const FT = fit(box), unkey = undoKeys(box, (k, e) => { send({ type: "key", key: k === "was" ? "z" : "y", ctrl: true }, e); return true; }), unmode = MODE.watch(() => { if (!MODE.on() && pop) close(); });
  return { el: box, send, redraw: draw, focus: () => { if (!box.contains(document.activeElement)) box.focus({ preventScroll: true }); }, show() {}, grid: gridN, setGrid: (n) => save(cards(), gridOf(n)), state: () => s, slots: () => ({}), chips: () => [], first: () => ({ slots: { cards: firstCards(D, o.hint) } }),
    destroy() { dead = true; close(); FT.destroy(); unkey(); unmode(); ro.disconnect(); els.forEach(drop); Object.keys(H).forEach((k) => box.removeEventListener(k, H[k])); } };
}
