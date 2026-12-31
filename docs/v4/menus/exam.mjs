// 학교 성적 한 칸의 셈 — 계산만. 등급의 끝(5 · 9)은 서버가 시험마다 줌(schoolExams 의 max)
//   WHAT 적을 것 [[칸, 이름]] · shown(칸, 값) → 화면 글 · bad(칸, 적은 글, 등급의 끝, 그 줄의 값들) → { v 보낼 값(빈 글 = null) } 또는 { why } · percent(값들) → 백분율 글 · saved(값들) 적은 성적이 있는가
// 규칙: 서버 저장소 docs/결정/db/성적-등급은-시험과-입학-연도로.md
export const WHAT = [["score", "점수"], ["grade_rank", "등급"], ["rank", "등수"], ["takers", "응시 인원"], ["percent", "백분율"]];
export const shown = (c, v) => (v == null || v === "" ? "" : c === "score" ? String(+v) : c === "grade_rank" ? String(v).replace(/\D/g, "") : String(v));
export function bad(c, text, max, x = {}) {
  const t = String(text).trim(), n = Number(t.replace(/[,점등명]/g, "")); if (t === "") return { v: null }; if (c === "memo") return { v: t };
  if (c === "score") return Number.isFinite(n) && n >= 0 ? { v: n } : { why: "점수는 0 이상의 숫자로 적어 주세요" };
  if (c === "grade_rank") { const g = t.replace(/등급$/, "").trim(); return /^\d$/.test(g) && +g >= 1 && +g <= max ? { v: g + "등급" } : { why: "이 시험은 1~" + max + "등급입니다" }; }
  if (!Number.isInteger(n) || n < 1) return { why: (c === "rank" ? "등수는" : "응시 인원은") + " 1 이상의 숫자로 적어 주세요" };
  if (c === "rank" ? x.takers && n > x.takers : x.rank && n < x.rank) return { why: "등수가 응시 인원보다 큽니다" };
  return { v: n };
}
export const percent = (x) => (x && x.rank && x.takers ? String(Math.round((x.rank / x.takers) * 1000) / 10) + "%" : "");
export const saved = (x) => !!x && [x.score, x.grade_rank, x.rank].some((v) => v != null && v !== "");
