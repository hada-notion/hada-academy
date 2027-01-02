// 수강의 「시간표」 탭에서 「편집」을 누르면 그 자리에서 시간을 정하는 주간 캘린더(대표 270103 "시간표 탭에서 바로 등록" — 서버 저장소 docs/결정/화면/수강-추가에서-시간표도.md).
//   blockPlan(el 놓을 자리, X { call 창구, branch() 지금 관 }, o { notice, id 수강 id, more [{ id, of }] 같이 추가한 같은 클래스의 수강들(정한 시간을 모두에게), born 막 추가한 수강인가, of(칸) 그 수강 줄의 글, cfg 구성의 blocks { op, by, list 블록 보기, mine 수강의 블록 보기, eq 그 보기를 거를 칸, cls 수강 줄의 클래스 id 칸, name 클래스 이름 칸, who 학생 칸, from 시작일 칸 }, done() 저장된 뒤 }) → { destroy() }
//   이 클래스의 블록 = 클래스 색. 정한 것은 꽉 찬 색, 아닌 것은 흐림(대표 270103 "색깔로 활성 비활성") · 이 학생이 듣는 다른 클래스 = 회색(겹침만 보임) · 빈 칸을 끌면 새 시간(누르면 없어짐)
//   저장 · 취소 = 아래 하단 바(편집 모드에 이어 붙음 — info/mode.mjs). 탭을 옮겨도 편집을 끝낼 때까지 정한 것이 남음
import { css, style } from "../core/dom.js?v=b80e95f3";
import { calCss, weekHtml } from "../cal/draw.js?v=b80e95f3";
import { DEF, WEEK } from "../cal/look.mjs?v=b80e95f3";
import { HOUR, clock, weekOf } from "../cal/logic.mjs?v=b80e95f3";
import { weekday, ymd } from "../core/span.mjs?v=b80e95f3";
import { blockTone } from "../inputs/pick-board/draw.js?v=b80e95f3";
import { cellText, say } from "../server/rows.mjs?v=b80e95f3";
import { ask } from "../core/ask.js?v=b80e95f3";
import { MODE } from "../info/mode.mjs?v=b80e95f3";

const winCss = css`
.bp-a{display:flex;flex-direction:column;gap:var(--간격-기본);flex:1;min-height:0;height:100%}
.bp{display:flex;flex-direction:column;flex:1;min-height:var(--크기-420)}
.bp>.cx{flex:1;min-height:0}
.bp .cx-ev.plain{opacity:.4}
.bp .cx-ev.faint{opacity:.45;cursor:default}
.bp-g{position:absolute;left:var(--간격-2);right:var(--간격-2);top:calc(var(--s) * 100%);height:calc((var(--e) - var(--s)) * 100%);border-radius:var(--모서리-4);padding:var(--간격-2) var(--간격-붙임);font-size:var(--글자-12);pointer-events:none;background:var(--강조-연한바탕);color:var(--강조)}
.bp .cx-x{cursor:crosshair}
.bp-s{color:var(--회색-6);font-size:var(--글자-12)}
.bp-s>b{display:block;padding-top:var(--간격-붙임);color:var(--회색-9);font-size:var(--글자꼴-본문-크기);font-weight:var(--굵기-500)}
`;
const DOW = ["일", "월", "화", "수", "목", "금", "토"], STEP = 30, mins = (t) => { const m = /^(\d+):(\d+)/.exec(String(t || "")); return m ? +m[1] * HOUR + +m[2] : null; }, hm = (m) => String(Math.floor(m / HOUR)).padStart(2, "0") + ":" + String(m % HOUR).padStart(2, "0");
const v = (c) => (!c ? "" : c.v == null ? "" : String(c.v)), ids = (c) => (!c ? [] : c.many ? (c.items || []).map((x) => String(x.v)) : String(c.v || "").replace(/[{}]/g, "").split(",").map((x) => x.trim()).filter(Boolean));
const HELD = new Map();   /* 수강 id → 편집 중에 정한 것 */
async function load(X, o) {
  const C = o.cfg, read = (q) => Promise.resolve(X.call(Object.assign({ op: "slice", branch: X.branch() }, q))).then((r) => (r && r.ok ? r.rows || [] : null), () => null);
  const ALL = [o].concat(o.more || []), who = o.of(C.who) + (ALL.length > 1 ? " 외 " + (ALL.length - 1) + "명" : ""), [all, mine, took] = await Promise.all([read({ name: C.list }), read({ name: C.mine, eq: { [C.eq]: o.id } }), Promise.all([o].concat(o.more || []).map((x) => (C.sid && x.of(C.sid) ? read({ name: C.mine, eq: { [C.sid]: x.of(C.sid) } }) : []))).then((L) => L.flatMap((q) => q || []))]);
  const now0 = ymd(new Date()), end0 = o.of("끝"), today = end0 && end0 < now0 ? end0 : now0;   /* 끝난 수강(지난 특강)에 처음 시간을 정할 때 = 그 수강이 끝나던 날의 시간표 */
  if (!all || !mine) return null;
  const OTHER = new Set((took || []).filter((r) => !ALL.some((x) => x.id === v(r.cells[C.eq])) && (!v(r.cells.연결끝) || v(r.cells.연결끝) >= today)).map((r) => v(r.cells.시간표id)));
  const cls = o.of(C.cls), days = weekOf(now0, 7), dayAt = (n) => days.find((d) => weekday(d) === n);
  const B = all.map((r) => ({ id: r.start, d: Number(v(r.cells.요일)), s: mins(v(r.cells.시작)), e: mins(v(r.cells.끝)), name: cellText(r.cells.클래스), c: v(r.cells.클래스색), mine: ids(r.cells.클래스ids).concat(v(r.cells.클래스id)).includes(cls), off: v(r.cells.보강시간) === "true", end: v(r.cells.적용끝) })).filter((b) => b.s != null && b.e != null && !b.off && (!b.end || b.end >= today)).filter((b) => b.mine || OTHER.has(b.id));   /* 보이는 블록 = 이 클래스의 것(고름) + 이 학생이 지금 듣는 다른 클래스의 것(흐리게 — 겹침만 봄, 대표 261227) */
  const live = mine.filter((r) => { const t = v(r.cells.연결끝); return !t || t >= today; }).map((r) => v(r.cells.시간표id)), on = new Set(live.filter((id) => B.some((b) => b.id === id))), made = [];
  const picked = () => B.filter((b) => on.has(b.id)).concat(made).sort((a, b) => a.d - b.d || a.s - b.s), text = () => picked().map((b) => DOW[b.d] + " " + clock(b.s)).join(" · ");
  const was = [...on].sort().join(), dirty = () => made.length > 0 || [...on].sort().join() !== was, paint = new Set(), redraw = () => paint.forEach((f) => f()), color = (B.find((b) => b.mine && b.c) || {}).c || "파랑";
  let busy = false;
  /* 저장: 이 학생이 듣는 다른 클래스의 시간과 겹치면 한 번만 묻고(막지는 않음 — 대표 261227) 창구 말 하나로 */
  let warned = false;
  async function save() {
    if (busy || (!dirty() && (on.size || !S.o.born))) return; const o = S.o, hit = B.filter((x) => !x.mine && picked().some((p) => p.d === x.d && p.s < x.e && x.s < p.e));
    if (hit.length && !warned) { if (!(await ask({ title: "다른 수강 시간과 겹칩니다", lines: [...new Set(hit.map((x) => x.name + " · " + DOW[x.d] + " " + clock(x.s)))], ok: "그대로 저장" }))) return MODE.keep(); warned = true; }
    if (!on.size && !made.length && !mine.length) {   /* 처음 정하는 시간을 비운 채 저장 = 수업 · 수강료가 안 잡히므로 한 번 물음 */
      const M = B.filter((b) => b.mine), a = await ask({ title: "선택한 수업 시간이 없습니다", lines: ["시간이 없으면 수업에 배정되지 않습니다"].concat(M.map((b) => DOW[b.d] + " " + clock(b.s))), ok: M.length ? "모두 선택" : "시간 없이 저장", alt: M.length ? "시간 없이 저장" : "" });
      if (!a) return MODE.keep(); if (a === true && M.length) { M.forEach((b) => on.add(b.id)); redraw(); return save(); } if (!dirty()) return;
    }
    busy = true;
    const r = await Promise.resolve(X.call({ op: C.op, [C.by]: o.id, timetables: [...on], blocks: made.map((b) => ({ weekday: String(b.d), start_time: hm(b.s), end_time: hm(b.e) })) })).catch(() => null);
    /* 같이 추가한 수강들: 첫 수강에 들어간 시간(새로 만든 것까지)을 그대로 */
    let bad = r && r.ok ? 0 : null; if (bad === 0 && ALL.length > 1) { const T = r.timetables; for (const x of ALL.slice(1)) { const z = T && (await Promise.resolve(X.call({ op: C.op, [C.by]: x.id, timetables: T, blocks: [] })).catch(() => null)); if (!z || !z.ok) bad++; } }
    busy = false; if (bad == null) { MODE.keep(); return o.notice(say(r ? r.why : "net")); } if (bad) o.notice(bad + "명에게는 시간을 넣지 못했습니다. 수강의 「시간표」 탭에서 다시 넣어 주세요");
    end(); o.done(r);
  }
  const out = MODE.join({ count: () => (dirty() ? 1 : 0), save, drop: () => end() }), off = MODE.watch(() => { if (!MODE.on()) end(); });
  function end() { if (HELD.get(o.id) === S) HELD.delete(o.id); out(); off(); if (S.o.over) S.o.over(); }
  const S = { o, B, on, made, paint, redraw, dirty, end, color, dayAt, days, line: () => [who, o.of(C.name), text() || "선택한 시간 없음"].filter(Boolean).join(" · ") };
  return S;
}
export function blockPlan(el, X, o) {
  style(calCss); style(winCss); let S = null, dead = false;
  el.innerHTML = '<div class="bp-a"><div class="bp-s">블록을 눌러 선택하거나, 빈 칸을 끌어 새 시간을 추가합니다<b></b></div><div class="bp"></div></div>';
  const box = el.querySelector(".bp"), line = el.querySelector("b");
  const draw = () => {
    const { B, on, made, dayAt, days } = S, tone = blockTone(S.color), gray = blockTone("회색"), top = box.querySelector(".cx"), y = top ? top.scrollTop : 0;
    const E = B.map((b) => ({ id: b.id, from: dayAt(b.d), to: dayAt(b.d), s: b.s, e: b.e, title: b.name, tone: b.mine ? tone : gray })).concat(made.map((b, i) => ({ id: "new" + i, from: dayAt(b.d), to: dayAt(b.d), s: b.s, e: b.e, title: "새 시간", tone })));
    box.innerHTML = weekHtml({ day: days[0], today: "", at: "", now: 0, E, max: 2, L: Object.assign({}, DEF, { cal: WEEK, wd: 7, gap: HOUR }), bare: true, still: true });
    box.querySelectorAll(".cx-ev").forEach((x) => { const id = x.dataset.id, b = B.find((q) => q.id === id); x.classList.add(!b ? "picked" : !b.mine ? "faint" : on.has(id) ? "picked" : "plain"); if (!b || b.mine) x.setAttribute("aria-pressed", !b || on.has(id)); });
    line.textContent = S.line(); const t2 = box.querySelector(".cx"); if (t2) t2.scrollTop = y;
  }, turn = () => { S.redraw(); MODE.touch(); };
  box.addEventListener("click", (e) => { const x = S && e.target.closest(".cx-ev"); if (!x) return; const id = x.dataset.id, b = S.B.find((q) => q.id === id); if (!b) S.made.splice(+id.slice(3), 1); else if (!b.mine) return; else if (S.on.has(id)) S.on.delete(id); else S.on.add(id); turn(); });
  box.addEventListener("pointerdown", (e) => {
    const col = S && e.target.closest(".cx-x"); if (!col || e.target.closest(".cx-ev") || e.button) return;
    const T = box.querySelector(".cx-t"), h0 = +T.dataset.from, h1 = +T.dataset.to, r = col.getBoundingClientRect(), snap = (y) => Math.max(h0, Math.min(h1, h0 + Math.round((((y - r.top) / r.height) * (h1 - h0)) / STEP) * STEP)), s = Math.min(snap(e.clientY), h1 - STEP), g = Object.assign(document.createElement("div"), { className: "bp-g" }); let end = s + HOUR;
    const move = (m) => { end = Math.max(s + STEP, snap(m.clientY)); g.style.setProperty("--s", (s - h0) / (h1 - h0)); g.style.setProperty("--e", (end - h0) / (h1 - h0)); g.textContent = clock(s) + "–" + clock(end); };
    col.append(g); move(e); col.setPointerCapture(e.pointerId);
    const up = () => { col.removeEventListener("pointermove", move); col.removeEventListener("pointerup", up); col.removeEventListener("pointercancel", up); S.made.push({ d: weekday(col.dataset.day), s, e: Math.min(end, h1) }); turn(); };
    col.addEventListener("pointermove", move); col.addEventListener("pointerup", up); col.addEventListener("pointercancel", up);
  });
  const was = HELD.get(o.id), put = (x) => { S = x; S.o = o; HELD.set(o.id, S); S.paint.add(draw); draw(); };
  if (was) put(was); else load(X, o).then((x) => { if (!x) { if (!dead) o.notice("시간표를 읽지 못했습니다"); } else if (dead || !MODE.on()) x.end(); else put(x); });
  return { destroy() { dead = true; if (S) { S.paint.delete(draw); if (!S.dirty() && !o.born) S.end(); } } };
}
