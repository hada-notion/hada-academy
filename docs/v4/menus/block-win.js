// 수강의 시간표 창 — 수강 하나가 들어갈 시간표 블록을 주간 캘린더에서 고르거나 새로 만든다(대표 261226 — 서버 저장소 docs/결정/화면/수강-추가에서-시간표도.md).
//   blockWin(X { call 창구, branch() 지금 관 }, o { home, at, notice, id 수강 id, more [{ id, of }] 같이 추가한 같은 클래스의 수강들(고른 시간을 모두에게), of(칸) 그 수강 줄의 글, cfg 구성의 blocks { op, by, list 블록 보기, mine 수강의 블록 보기, eq 그 보기를 거를 칸, cls 수강 줄의 클래스 id 칸, name 클래스 이름 칸, who 학생 칸, from 시작일 칸 }, done(답) 저장된 뒤 }) → 가운데 창(view/sub-win.js)
//   왼쪽 = 학생 · 클래스 · 수업 요일(고른 것) · 시작일(보기만) + [저장] · 오른쪽 = 날짜 없는 한 주(cal/draw.js — 시간표와 같은 그림)
//   그 클래스의 블록 = 또렷하게, 누르면 고름 · 다른 클래스의 블록 = 흐리게(겹침만 보임) · 빈 칸을 끌면 새 시간(점선 — 다시 누르면 없어짐). 저장 = 창구 말 하나(cfg.op)로 한 번에
import { css, style } from "../core/dom.js?v=eb02f395";
import { calCss, weekHtml } from "../cal/draw.js?v=eb02f395";
import { DEF, WEEK } from "../cal/look.mjs?v=eb02f395";
import { HOUR, clock, weekOf } from "../cal/logic.mjs?v=eb02f395";
import { weekday, ymd } from "../core/span.mjs?v=eb02f395";
import { blockTone } from "../inputs/pick-board/draw.js?v=eb02f395";
import { cellText, say } from "../server/rows.mjs?v=eb02f395";
import { ask } from "../core/ask.js?v=eb02f395";
import { stepIn, subWin } from "../view/sub-win.js?v=eb02f395";

const winCss = css`
.bw{display:flex;flex-direction:column}
.bw>.cx{flex:1;min-height:0}
.bw .cx-ev.faint{opacity:.45;cursor:default}
.bw .cx-ev.picked{box-shadow:inset 0 0 0 var(--선-굵게) var(--강조)}
.bw .cx-ev.fresh,.bw-g{background:var(--강조-연한바탕);color:var(--강조);outline:var(--간격-1) dashed var(--강조);outline-offset:calc(-1 * var(--간격-1))}
.bw .cx-x{cursor:crosshair}
.bw-a{display:flex;flex-direction:column;gap:var(--간격-기본);min-height:100%}
.bw-a>.bw{flex:1;min-height:var(--크기-420)}
.bw-a>.sw-go{position:sticky;bottom:0;flex:none}
.bw-s{color:var(--회색-6);font-size:var(--글자-12)}
.bw-s>b{display:block;padding-top:var(--간격-붙임);color:var(--회색-9);font-size:var(--글자꼴-본문-크기);font-weight:var(--굵기-500)}
.bw-g{position:absolute;left:var(--간격-2);right:var(--간격-2);top:calc(var(--s) * 100%);height:calc((var(--e) - var(--s)) * 100%);border-radius:var(--모서리-4);padding:var(--간격-2) var(--간격-붙임);font-size:var(--글자-12);pointer-events:none}
`;
const DOW = ["일", "월", "화", "수", "목", "금", "토"], STEP = 30, mins = (t) => { const m = /^(\d+):(\d+)/.exec(String(t || "")); return m ? +m[1] * HOUR + +m[2] : null; }, hm = (m) => String(Math.floor(m / HOUR)).padStart(2, "0") + ":" + String(m % HOUR).padStart(2, "0");
const v = (c) => (!c ? "" : c.v == null ? "" : String(c.v)), ids = (c) => (!c ? [] : c.many ? (c.items || []).map((x) => String(x.v)) : String(c.v || "").replace(/[{}]/g, "").split(",").map((x) => x.trim()).filter(Boolean));
export async function blockWin(X, o) {
  style(calCss); style(winCss);
  const C = o.cfg, read = (q) => Promise.resolve(X.call(Object.assign({ op: "slice", branch: X.branch() }, q))).then((r) => (r && r.ok ? r.rows || [] : null), () => null);
  const ALL = [o].concat(o.more || []), who = o.of(C.who) + (ALL.length > 1 ? " 외 " + (ALL.length - 1) + "명" : ""), [all, mine, took] = await Promise.all([read({ name: C.list }), read({ name: C.mine, eq: { [C.eq]: o.id } }), Promise.all([o].concat(o.more || []).map((x) => (C.sid && x.of(C.sid) ? read({ name: C.mine, eq: { [C.sid]: x.of(C.sid) } }) : []))).then((L) => L.flatMap((q) => q || []))]);
  const now0 = ymd(new Date()), end0 = o.of("끝"), today = end0 && end0 < now0 ? end0 : now0;   /* 끝난 수강(지난 특강)에 처음 시간을 정할 때 = 그 수강이 끝나던 날의 시간표 */
  if (!all || !mine) return o.notice("시간표를 읽지 못했습니다");
  const OTHER = new Set((took || []).filter((r) => !ALL.some((x) => x.id === v(r.cells[C.eq])) && (!v(r.cells.연결끝) || v(r.cells.연결끝) >= today)).map((r) => v(r.cells.시간표id)));
  const cls = o.of(C.cls), days = weekOf(now0, 7), dayAt = (n) => days.find((d) => weekday(d) === n);
  const B = all.map((r) => ({ id: r.start, d: Number(v(r.cells.요일)), s: mins(v(r.cells.시작)), e: mins(v(r.cells.끝)), name: cellText(r.cells.클래스), mine: ids(r.cells.클래스ids).concat(v(r.cells.클래스id)).includes(cls), off: v(r.cells.보강시간) === "true", end: v(r.cells.적용끝) })).filter((b) => b.s != null && b.e != null && !b.off && (!b.end || b.end >= today)).filter((b) => b.mine || OTHER.has(b.id));   /* 보이는 블록 = 이 클래스의 것(고름) + 이 학생이 지금 듣는 다른 클래스의 것(흐리게 — 겹침만 봄, 대표 261227) */
  const live = mine.filter((r) => { const t = v(r.cells.연결끝); return !t || t >= today; }).map((r) => v(r.cells.시간표id)), on = new Set(live.filter((id) => B.some((b) => b.id === id))), made = [];
  const picked = () => B.filter((b) => on.has(b.id)).concat(made).sort((a, b) => a.d - b.d || a.s - b.s), text = () => picked().map((b) => DOW[b.d] + " " + clock(b.s)).join(" · ");
  let busy = false, redraw = () => {};
  const title = [who, "시간표"].filter(Boolean).join(" · "), NOTE = "블록을 눌러 선택하거나, 빈 칸을 끌어 새 시간을 만듭니다";
  const drawCal = (box, api) => {
      box.classList.add("bw");
      redraw = () => {
        const tone = blockTone("파랑"), gray = blockTone("회색");
        const E = B.map((b) => ({ id: b.id, from: dayAt(b.d), to: dayAt(b.d), s: b.s, e: b.e, title: b.name, tone: b.mine ? tone : gray })).concat(made.map((b, i) => ({ id: "new" + i, from: dayAt(b.d), to: dayAt(b.d), s: b.s, e: b.e, title: "새 시간", more: who, tone })));
        box.innerHTML = weekHtml({ day: days[0], today: "", at: "", now: 0, E, max: 2, L: Object.assign({}, DEF, { cal: WEEK, wd: 7, gap: HOUR }), bare: true, still: true });
        box.querySelectorAll(".cx-ev").forEach((el) => { const id = el.dataset.id, b = B.find((x) => x.id === id); el.classList.add(!b ? "fresh" : !b.mine ? "faint" : on.has(id) ? "picked" : "plain"); if (b && b.mine) el.setAttribute("aria-pressed", on.has(id)); });
        api.refresh();
      };
      box.addEventListener("click", (e) => { const el = e.target.closest(".cx-ev"); if (!el) return; const id = el.dataset.id, b = B.find((x) => x.id === id); if (!b) made.splice(+id.slice(3), 1); else if (!b.mine) return; else if (on.has(id)) on.delete(id); else on.add(id); redraw(); });
      box.addEventListener("pointerdown", (e) => {
        const col = e.target.closest(".cx-x"); if (!col || e.target.closest(".cx-ev") || e.button) return;
        const T = box.querySelector(".cx-t"), h0 = +T.dataset.from, h1 = +T.dataset.to, r = col.getBoundingClientRect(), snap = (y) => Math.max(h0, Math.min(h1, h0 + Math.round((((y - r.top) / r.height) * (h1 - h0)) / STEP) * STEP)), s = Math.min(snap(e.clientY), h1 - STEP), g = Object.assign(document.createElement("div"), { className: "bw-g" }); let end = s + HOUR;
        const move = (m) => { end = Math.max(s + STEP, snap(m.clientY)); g.style.setProperty("--s", (s - h0) / (h1 - h0)); g.style.setProperty("--e", (end - h0) / (h1 - h0)); g.textContent = clock(s) + "–" + clock(end); };
        col.append(g); move(e); col.setPointerCapture(e.pointerId);
        const up = () => { col.removeEventListener("pointermove", move); col.removeEventListener("pointerup", up); col.removeEventListener("pointercancel", up); made.push({ d: weekday(col.dataset.day), s, e: Math.min(end, h1) }); redraw(); };
        col.addEventListener("pointermove", move); col.addEventListener("pointerup", up); col.addEventListener("pointercancel", up);
      });
      redraw(); return { refresh() {} };
  };
  /* 저장: 이 학생이 듣는 다른 클래스의 시간과 겹치면 한 번만 묻고(막지는 않음 — 대표 261227) 창구 말 하나로 */
  let warned = false;
  async function save(close) {
    if (busy) return; const hit = B.filter((x) => !x.mine && picked().some((p) => p.d === x.d && p.s < x.e && x.s < p.e));
    if (hit.length && !warned) { warned = true; if (!(await ask({ title: "다른 수강 시간과 겹칩니다", lines: [...new Set(hit.map((x) => x.name + " · " + DOW[x.d] + " " + clock(x.s)))], ok: "그대로 저장" }))) return; }
    if (!on.size && !made.length && !mine.length) {   /* 처음 정하는 시간을 비운 채 저장 = 수업 · 수강료가 안 잡히므로 한 번 물음 */
      const M = B.filter((b) => b.mine), a = await ask({ title: "선택한 수업 시간이 없습니다", lines: ["시간이 없으면 수업에 배정되지 않습니다"].concat(M.map((b) => DOW[b.d] + " " + clock(b.s))), ok: M.length ? "모두 선택" : "시간 없이 저장", alt: M.length ? "시간 없이 저장" : "" });
      if (!a) return; if (a === true && M.length) { M.forEach((b) => on.add(b.id)); redraw(); return save(close); }
    }
    busy = true;
    const r = await Promise.resolve(X.call({ op: C.op, [C.by]: o.id, timetables: [...on], blocks: made.map((b) => ({ weekday: String(b.d), start_time: hm(b.s), end_time: hm(b.e) })) })).catch(() => null);
    /* 같이 추가한 수강들: 첫 수강에 들어간 시간(새로 만든 것까지)을 그대로 */
    let bad = r && r.ok ? 0 : null; if (bad === 0 && ALL.length > 1) { const T = r.timetables; for (const x of ALL.slice(1)) { const z = T && (await Promise.resolve(X.call({ op: C.op, [C.by]: x.id, timetables: T, blocks: [] })).catch(() => null)); if (!z || !z.ok) bad++; } }
    busy = false; if (bad == null) return o.notice(say(r ? r.why : "net")); if (bad) o.notice(bad + "명에게는 시간을 넣지 못했습니다. 수강의 「시간표」에서 다시 넣어 주세요");
    close(); o.done(r);
  }
  /* 놓는 자리: 보조창 안 = 한 단계 들어감 · 본문 = 오른쪽 보조창(o.pane) · 둘 다 없으면 가운데 창(대표 261227 "알림창 말고 보조창에서") */
  const sheet = (home, close) => {
    const el = Object.assign(document.createElement("div"), { className: "bw-a" }); el.innerHTML = '<div class="bw-s">' + NOTE + '<b></b></div><div></div><button type="button" class="sw-go">저장</button>'; home.append(el);
    const say1 = el.querySelector("b"); drawCal(el.children[1], { refresh() { say1.textContent = [o.of(C.name), text() || "선택한 시간 없음"].filter(Boolean).join(" · "); } });
    el.lastChild.addEventListener("click", (e) => { e.stopPropagation(); save(close); });
  };
  const st = stepIn(o.at, { title, back: () => st.close() });
  if (st) { sheet(st.home, () => st.close()); return { close: () => st.close() }; }
  if (o.pane) { o.pane({ title }, (b) => { sheet(b.home, () => b.over()); return { close() {} }; }); return null; }
  const w = subWin(o.home, { title, stay: true, notice: o.notice, over: o.over || (() => {}),
    rows: [{ key: "who", label: "학생", input: "글", kind: "글", ro: "수강의 학생입니다" }, { key: "cls", label: "클래스", input: "글", kind: "글", ro: "수강의 클래스입니다" }, { key: "when", label: "수업 요일", input: "글", kind: "글", ro: "오른쪽 캘린더에서 고릅니다" }, { key: "from", label: "수강 시작일", input: "글", kind: "글", ro: "수강에 적힌 시작일입니다" }],
    value: (k) => (k === "when" ? text() : k === "who" ? who : k === "cls" ? o.of(C.name) : String(o.of(C.from) || "").replace(/-/g, ".")), save: () => {},
    side: { title: "수업 요일", note: NOTE, wide: true, draw: drawCal },
    done: { label: "저장", run: () => save(() => w.close()) } });
  w.at(o.at); return w;
}
