// 키오스크 등 · 하원 화면(태블릿 · 손가락) — 번호 뒷 4자리 → (학생 선택) → (수강 선택) → 기록 → 결과를 잠깐 보이고 처음으로.
//   지금은 시험판(demo.html)으로만 열린다 — 서버의 키오스크 창구(명단 읽기 · 등하원 기록 · 등하원 알림)가 생기면 그 창구를 source 로 잇는 index.html · main.js 를 둔다.
//   서버와 이을 때는 명단 전체 대신 source { head() → Promise<{ academy, closed }>, find(번호) → Promise<{ rows, why }> } — 누른 번호에 맞는 학생만 받음(이름은 서버가 가려 줌)
//   start({ box, source { roster() → Promise<{ academy, roster }>, mark({ student, lesson, type "in" | "out" }) → Promise<{ ok, done, at, why }> }, now() → "HH:MM" })
//   흐름 계산은 flow.mjs. 명단은 화면 메모리에만 두고 5분마다 다시 받는다. 약속 원본: 서버 저장소 docs/결정/화면/키오스크-뒷-4자리와-수업마다-체크.md
import { css, esc, style } from "../core/dom.js?v=30a3596f";
import { avatar } from "../icons/avatar.js?v=30a3596f";
import { icon } from "../icons/icon.js?v=30a3596f";
import { LOGO } from "../icons/logo.js?v=30a3596f";
import { DIGITS, lessonsOf, mask, next } from "./flow.mjs?v=30a3596f";

const kCss = css`
html,body{margin:0;height:100%;background:var(--바탕-종이);font-family:var(--글꼴-기본);color:var(--회색-9);-webkit-tap-highlight-color:transparent;user-select:none}
.kk{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:var(--간격-틀);box-sizing:border-box}
.kk-col{width:100%;max-width:var(--크기-440);display:flex;flex-direction:column;align-items:center;gap:var(--간격-틀)}
.kk-aca{display:flex;align-items:center;gap:var(--간격-칸여백);font-size:var(--글자꼴-소제목-크기);font-weight:var(--글자꼴-소제목-굵기)}
.kk-card{box-sizing:border-box;width:100%;padding:var(--간격-틀);display:flex;flex-direction:column;gap:var(--간격-틀);border:var(--선-1) solid var(--회색-2-2);border-radius:var(--모서리-4);background:var(--회색-1)}
.kk-h{display:flex;flex-direction:column;gap:var(--간격-기본);text-align:center}
.kk-h b{font-size:var(--글자꼴-타이틀-크기);font-weight:var(--글자꼴-타이틀-굵기);line-height:1.3;letter-spacing:-0.01em}
.kk-h span{font-size:var(--글자꼴-안내글-크기);font-weight:var(--글자꼴-안내글-굵기);color:var(--회색-6);line-height:1.6}
.kk-d{display:flex;justify-content:center;gap:var(--간격-칸여백)}
.kk-d i{width:var(--크기-64);height:var(--크기-72);display:grid;place-items:center;box-sizing:border-box;border:var(--선-1) solid var(--회색-3);border-radius:var(--모서리-4);background:var(--회색-1);font-style:normal;font-size:var(--글자꼴-표지-크기);font-weight:var(--글자꼴-표지-굵기)}
.kk-d i.on{border-color:var(--브랜드);background:var(--강조-연한바탕)}
.kk-d i.next{border-color:var(--브랜드);outline:var(--선-초점);outline-offset:calc(var(--선-1) * -1)}
.kk-p{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--간격-칸여백)}
.kk button{font:inherit;color:inherit;cursor:pointer;box-sizing:border-box;border:var(--선-1) solid var(--회색-3);border-radius:var(--모서리-4);background:var(--회색-1);touch-action:manipulation;display:flex;align-items:center;justify-content:center;gap:var(--간격-칸여백)}
.kk button:hover{background:var(--회색-1-3)}
.kk button:active{background:var(--강조-연한바탕)}
.kk button:focus-visible,.kk button.at{border-color:var(--브랜드);outline:var(--선-초점);outline-offset:calc(var(--선-1) * -1)}
.kk button:disabled{cursor:default;color:var(--회색-4);background:var(--회색-2);border-color:var(--회색-2)}
.kk-p button{height:var(--크기-64);font-size:var(--글자꼴-큰제목-크기);font-weight:var(--글자꼴-큰제목-굵기)}
.kk-p button.f{font-size:var(--글자꼴-본문-강조-크기);font-weight:var(--글자꼴-본문-강조-굵기);color:var(--회색-6)}
.kk-go{display:grid;grid-template-columns:1fr 1fr;gap:var(--간격-칸여백)}
.kk-go button{height:var(--크기-64);font-size:var(--글자꼴-제목-크기);font-weight:var(--글자꼴-제목-굵기)}
.kk-go button.main:not(:disabled){background:var(--강조);border-color:var(--강조);color:var(--강조-위글자)}
.kk-go button.main:not(:disabled):active{background:var(--강조-누름)}
.kk-go button.main.at{outline-offset:var(--간격-붙임)}
.kk-l{display:flex;flex-direction:column;gap:var(--간격-칸여백);max-height:55vh;overflow-y:auto}
.kk-l button{justify-content:flex-start;gap:var(--간격-묶음);min-height:var(--크기-72);padding:var(--간격-칸여백) var(--간격-묶음);text-align:left}
.kk-l button.at{background:var(--회색-1-6)}
.kk-l .kk-t{min-width:0;flex:1}
.kk-l .kk-t b,.kk-l .kk-t small{display:block}
.kk-l b{font-size:var(--글자꼴-제목-크기);font-weight:var(--글자꼴-제목-굵기)}
.kk-l small{font-size:var(--글자꼴-본문-크기);font-weight:var(--글자꼴-본문-굵기);color:var(--회색-6)}
.kk-ic{flex:none;width:var(--크기-40);height:var(--크기-40);border-radius:var(--모서리-4);background:var(--강조-연한바탕);color:var(--강조);display:flex;align-items:center;justify-content:center}
.kk-l .av{width:var(--크기-40);height:var(--크기-40);border-radius:var(--모서리-4);font-size:var(--글자꼴-소제목-크기)}
.kk-st{flex:none;display:inline-flex;align-items:center;gap:var(--간격-기본);font-size:var(--글자꼴-본문-강조-크기);font-weight:var(--글자꼴-본문-강조-굵기)}
.kk-st::before{content:"";width:var(--크기-8);height:var(--크기-8);border-radius:var(--모서리-점);background:var(--상태-정상)}
.kk-st.out::before{background:var(--상태-끝)}
.kk-back{height:var(--크기-48);font-size:var(--글자꼴-본문-강조-크기);font-weight:var(--글자꼴-본문-강조-굵기)}
.kk-f{color:var(--회색-4)}
.kk-f svg{width:var(--크기-64);height:auto;display:block}
.kk-r{position:fixed;inset:0;display:grid;place-items:center;background:var(--오버레이-남색-45);padding:var(--간격-틀)}
.kk-r>div{width:100%;max-width:var(--크기-380);box-sizing:border-box;padding:var(--간격-틀);display:flex;flex-direction:column;align-items:center;gap:var(--간격-묶음);border-radius:var(--모서리-4);background:var(--회색-1);text-align:center}
.kk-r i{display:flex;align-items:center;justify-content:center;width:var(--크기-64);height:var(--크기-64);border-radius:var(--모서리-4);background:var(--초록-2);color:var(--초록-6)}
.kk-r.info i{background:var(--강조-연한바탕);color:var(--강조)}
.kk-r.bad i{background:var(--빨강-2);color:var(--빨강-7)}
.kk-r b{font-size:var(--글자꼴-큰제목-크기);font-weight:var(--글자꼴-큰제목-굵기);line-height:1.35}
.kk-r span{font-size:var(--글자꼴-안내글-크기);font-weight:var(--글자꼴-안내글-굵기);color:var(--회색-6);line-height:1.6}
`;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"], KEY_TEXT = { clear: "전체 지우기", back: icon("back", 28) }, MARK = { ok: "check", info: "info", bad: "x" };
const WORD = { in: "등원", out: "하원" }, FRESH = 5 * 60 * 1000 /* 명단을 다시 받는 간격 */, SHOW = 3000, SHOW_BAD = 5000, IDLE = 20000 /* 고르기 화면을 그냥 두면 처음으로 */;
const BACK = '<button type="button" class="kk-back" data-back>취소</button>';
const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const span = (l) => [l.start, l.end].filter(Boolean).map((t) => String(t).slice(0, 5)).join("~");
const stateOf = (l) => (l.out ? "하원 " + l.out : l.in ? "등원 " + l.in : "");

export function start({ box, source, now = clock }) {
  style(kCss);
  let digits = "", type = "in", view = { step: "pad" }, at = 0, R = { academy: "", roster: [] }, got = 0, busy = false, result = null, tClose = 0, tIdle = 0;
  const ask = () => (digits.length === DIGITS ? source.find(digits).then((x) => { R = { academy: R.academy, closed: R.closed, roster: (x && x.rows) || [], why: (x && x.why) || "" }; return R; }, () => { R = Object.assign({}, R, { roster: [], why: "지금은 확인하지 못했습니다 · 잠시 뒤에 다시 눌러 주세요" }); return R; }) : source.head().then((x) => { R = { academy: (x && x.academy) || "", closed: !!(x && x.closed), roster: [] }; return R; }, () => R));
  const load = (force) => (source.find ? ask() : !force && Date.now() - got < FRESH ? Promise.resolve(R) : source.roster().then((x) => { R = { academy: (x && x.academy) || "", roster: (x && x.roster) || [] }; got = Date.now(); return R; }, () => R));
  const reset = () => { clearTimeout(tIdle); digits = ""; type = "in"; view = { step: "pad" }; at = 0; draw(); };
  const idle = () => { clearTimeout(tIdle); if (view.step !== "pad") tIdle = setTimeout(reset, IDLE); };
  const say = (kind, head, sub) => { result = { kind, head, sub }; draw(); clearTimeout(tClose); tClose = setTimeout(hide, kind === "bad" ? SHOW_BAD : SHOW); };
  const hide = () => { clearTimeout(tClose); if (!result) return; result = null; reset(); };

  function draw() {
    const pad = '<div class="kk-h"><b>등 · 하원 체크</b><span>전화번호 뒷 ' + DIGITS + "자리를 눌러 주세요</span></div>"
      + '<div class="kk-d" aria-label="누른 번호">' + Array.from({ length: DIGITS }, (_, i) => '<i class="' + (digits[i] ? "on" : i === digits.length ? "next" : "") + '">' + esc(digits[i] || "") + "</i>").join("") + "</div>"
      + '<div class="kk-p">' + KEYS.map((k) => '<button type="button" data-k="' + k + '"' + (KEY_TEXT[k] ? ' class="f"' : "") + (k === "back" ? ' aria-label="한 글자 지우기"' : "") + ">" + (KEY_TEXT[k] || k) + "</button>").join("") + "</div>"
      + '<div class="kk-go">' + ["in", "out"].map((t) => '<button type="button" data-go="' + t + '" class="' + (t === "in" ? "main" : "") + (digits.length === DIGITS && type === t ? " at" : "") + '"' + (digits.length === DIGITS && !busy ? "" : " disabled") + ">" + WORD[t] + "</button>").join("") + "</div>";
    const pickS = () => '<div class="kk-h"><b>학생을 선택해 주세요</b><span>같은 번호의 학생이 ' + view.students.length + "명 있습니다</span></div>"
      + '<div class="kk-l">' + view.students.map((s, i) => '<button type="button" data-s="' + esc(s.student) + '" class="' + (i === at ? "at" : "") + '">' + avatar(mask(s.name), true) + '<span class="kk-t"><b>' + esc(mask(s.name)) + "</b><small>" + esc(lessonsOf(s).map((l) => l.class).filter(Boolean).join(" · ") || "오늘 수업 없음") + "</small></span></button>").join("") + "</div>" + BACK;
    const pickL = () => '<div class="kk-h"><b>' + esc(mask(view.student.name)) + " · 어느 수업인가요?</b><span>오늘 수업이 " + view.lessons.length + "개 있습니다 · " + WORD[type] + "할 수업을 선택해 주세요</span></div>"
      + '<div class="kk-l">' + view.lessons.map((l, i) => '<button type="button" data-l="' + esc(l.id) + '" class="' + (i === at ? "at" : "") + '"><span class="kk-ic">' + icon("clock", 20) + '</span><span class="kk-t"><b>' + esc(l.class || "수업") + "</b><small>" + esc(span(l)) + "</small></span>" + (stateOf(l) ? '<span class="kk-st' + (l.out ? " out" : "") + '">' + esc(stateOf(l)) + "</span>" : "") + "</button>").join("") + "</div>" + BACK;
    const shut = '<div class="kk-h"><b>열려 있지 않은 키오스크입니다</b><span>선생님께 말씀해 주세요</span></div>';
    const body = R.closed ? shut : view.step === "student" ? pickS() : view.step === "lesson" ? pickL() : pad;
    const pop = result ? '<div class="kk-r ' + (result.kind === "ok" ? "" : result.kind) + '" role="alertdialog" aria-live="assertive" data-hide><div><i aria-hidden="true">' + icon(MARK[result.kind], 32, 2) + "</i><b>" + esc(result.head) + "</b>" + (result.sub ? "<span>" + esc(result.sub) + "</span>" : "") + "</div></div>" : "";
    box.innerHTML = '<div class="kk"><div class="kk-col">' + (R.academy ? '<div class="kk-aca">' + avatar(R.academy, true) + "<span>" + esc(R.academy) + "</span></div>" : "") + '<div class="kk-card">' + body + '</div><div class="kk-f">' + LOGO + "</div></div></div>" + pop;
    const a = box.querySelector(".kk-l .at"); if (a && a.scrollIntoView) a.scrollIntoView({ block: "nearest" });
  }

  function press(k) { if (busy || result || view.step !== "pad") return; if (k === "clear") digits = ""; else if (k === "back") digits = digits.slice(0, -1); else if (digits.length < DIGITS) digits += k; if (digits.length < DIGITS) type = "in"; draw(); }
  /* 한 걸음: 지금까지 고른 것으로 다음 화면을 정함 */
  function step(picked) {
    const n = next(R.roster, digits, type, picked, now());
    if (n.step === "none" && R.why) return say("bad", "확인하지 못했습니다", R.why);
    if (n.step === "none") return say("bad", "번호를 찾지 못했습니다", "학생 또는 보호자 전화번호의 뒷 " + DIGITS + "자리를 다시 확인해 주세요");
    if (n.step === "empty") return say("info", mask(n.student.name) + " · 오늘 수업이 없습니다", "선생님께 말씀해 주세요");
    if (n.step === "student") { view = { step: "student", students: n.students }; at = 0; idle(); return draw(); }
    if (n.step === "lesson") { view = { step: "lesson", student: n.student, lessons: n.lessons }; at = Math.max(0, n.at); idle(); return draw(); }
    busy = true; draw();
    source.mark({ digits, student: n.student.student, lesson: n.lesson.id, type }).then((r) => r, () => ({ ok: false })).then((r) => {
      busy = false; got = 0;   /* 다음 사람은 새 명단으로(방금 찍힌 시각이 보이게) */
      const who = mask(n.student.name) + " · " + (n.lesson.class || "수업");
      if (!r || !r.ok) return say("bad", "기록하지 못했습니다", (r && r.why) || "잠시 뒤에 다시 눌러 주세요");
      if (r.done) return say("info", who, "이미 " + WORD[type] + "했습니다 · " + (r.at || ""));
      say("ok", who, WORD[type] + " " + (r.at || now()) + (type === "in" ? " · 출석" : ""));
    });
  }
  function go(t) { if (busy || result || R.closed || digits.length !== DIGITS) return; type = t; busy = true; draw(); load().then(() => { busy = false; step({}); }); }

  box.addEventListener("click", (e) => {
    const q = (a) => e.target.closest("[" + a + "]"); let el;
    if (q("data-hide")) return hide();
    if ((el = q("data-k"))) return press(el.dataset.k);
    if ((el = q("data-go"))) return go(el.dataset.go);
    if ((el = q("data-s"))) return step({ student: el.dataset.s });
    if ((el = q("data-l"))) return step({ student: view.student.student, lesson: el.dataset.l });
    if (q("data-back")) return reset();
  });
  /* 키보드(번호판 · 화살표 · Enter · Esc) — 키보드가 달린 기기에서도 같은 흐름 */
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (result) { if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); hide(); } return; }
    if (view.step === "pad") {
      if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("back"); else if (e.key === "Escape" || e.key === "Delete") press("clear");
      else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && digits.length === DIGITS) { type = type === "in" ? "out" : "in"; draw(); } else if (e.key === "Enter") go(type); else return;
      return e.preventDefault();
    }
    const L = view.step === "student" ? view.students : view.lessons;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { at = (at + (e.key === "ArrowDown" ? 1 : L.length - 1)) % L.length; idle(); draw(); }
    else if (e.key === "Enter") { const x = L[at]; if (view.step === "student") step({ student: x.student }); else step({ student: view.student.student, lesson: x.id }); }
    else if (e.key === "Escape") reset(); else return;
    e.preventDefault();
  });
  load(true).then(draw); draw();
  return { reset };
}
