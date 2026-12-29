// 키오스크 등 · 하원의 흐름(화면 없이 — 순수 계산). 대표 261228:
//   번호 뒷 4자리 → 학생 고르기(같은 번호를 쓰는 형제 · 끝 번호가 겹친 학생이 있으면) → 오늘 수업이 둘 이상이면 수강 고르기 → 등원 = 출석 + 등원 시각 · 하원 = 하원 시각. 수업마다 따로 체크.
//   명단 roster = [{ student, name, tails ["1234", …] 학생 · 보호자 번호의 끝 4자리, lessons [{ id 출결 줄, enrollment, class, start "16:00", end "17:30", in "16:02" | null, out | null }] }]
export const DIGITS = 4;
export const tail = (v) => String(v == null ? "" : v).replace(/\D/g, "").slice(-DIGITS);
/* 이름 가운데 가림(여러 글자면 가운데 모두): 끝 4자리만으로 다른 집 학생 이름이 다 보이지 않게 */
export const mask = (n) => { const s = [...String(n || "")]; return s.length < 2 ? s.join("") : s.length === 2 ? s[0] + "*" : s[0] + "*".repeat(s.length - 2) + s[s.length - 1]; };
/* 그 번호의 학생들(이름 순) */
export const matches = (roster, digits) => (String(digits).length !== DIGITS ? [] : (roster || []).filter((s) => (s.tails || []).includes(String(digits))).sort((a, b) => String(a.name).localeCompare(String(b.name), "ko")));
/* 오늘 수업을 시작 시각 순으로 */
export const lessonsOf = (s) => ((s && s.lessons) || []).slice().sort((a, b) => String(a.start || "").localeCompare(String(b.start || "")) || String(a.class || "").localeCompare(String(b.class || ""), "ko"));
/* 지금에 가장 가까운 수업(등원 = 아직 등원 안 한 것, 하원 = 등원했고 하원 안 한 것 먼저) — 목록에서 먼저 가리킬 줄. 고르는 것은 사람이 함 */
const mins = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export function nearest(L, type, now) {
  const n = mins(now), todo = L.filter((x) => (type === "in" ? !x.in : x.in && !x.out)), P = todo.length ? todo : L;
  if (!P.length) return -1;
  let best = P[0], gap = Infinity;
  for (const x of P) { const a = mins(type === "in" ? x.start : x.end), g = a == null || n == null ? Infinity : Math.abs(a - n); if (g < gap) { gap = g; best = x; } }
  return L.indexOf(best);
}
/* 다음에 보일 것: { step: "none" 번호 없음 | "student" 학생 고르기 | "empty" 오늘 수업 없음 | "lesson" 수강 고르기 | "go" 바로 기록, … } */
export function next(roster, digits, type, picked = {}, now = "") {
  const M = matches(roster, digits);
  if (!M.length) return { step: "none" };
  const s = picked.student ? M.find((x) => x.student === picked.student) : M.length === 1 ? M[0] : null;
  if (!s) return { step: "student", students: M };
  const L = lessonsOf(s);
  if (!L.length) return { step: "empty", student: s };
  const l = picked.lesson ? L.find((x) => x.id === picked.lesson) : L.length === 1 ? L[0] : null;
  if (!l) return { step: "lesson", student: s, lessons: L, at: nearest(L, type, now) };
  return { step: "go", student: s, lesson: l };
}
/* 기록: 이미 찍힌 시각은 덮지 않는다(같은 수업에 두 번 눌러도 처음 시각 그대로). 돌려줌 { ok, done 이미 처리, at 시각, lesson 바뀐 줄 } */
export function stamp(lesson, type, now) {
  const k = type === "in" ? "in" : "out";
  if (lesson[k]) return { ok: true, done: true, at: lesson[k], lesson };
  return { ok: true, done: false, at: now, lesson: Object.assign({}, lesson, { [k]: now }, type === "in" ? { result: "출석" } : {}) };
}
