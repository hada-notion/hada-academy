// 표의 칸이 아니라 서버 동작으로 저장하는 칸 — 메뉴 구성의 항목에 save(동작 이름)가 있는 칸. 수강료의 수업 · 청구기간 · 확정
//   ROW_OPS[이름](줄 id "수강 id|달", 서버로 보낼 값, get(서버 칸 이름) 그 줄의 값) → 창구에 보낼 말(못 보내면 { why }) · SHAPES[종류] = 그 칸을 글로 적을 때의 바꾸기(server/rows.mjs 의 as · to)
//   저장한 줄은 server/rows.mjs 가 다시 읽음(같이 바뀌는 금액 칸들). 규칙: 서버 저장소 docs/화면-창구-연결.md(판 153 · 155 · 158)
const at = (id) => { const n = id.lastIndexOf("|"); return { enrollment: id.slice(0, n), month: id.slice(n + 1) }; };
export const ROW_OPS = {
  setBillLessons: (id, v) => Object.assign({ op: "setBillLessons", n: v == null ? null : v }, at(id)),   /* 비우면 자동 값 */
  setBillPeriod: (id, v) => Object.assign({ op: "setBillPeriod", from: v ? v[0] : null, to: v ? v[1] : null }, at(id)),   /* 비우면 자동 기간 */
  setHomeworkDue: (id, v) => (v ? { op: "setHomeworkDue", homework: id, day: v } : { why: "마감일을 비울 수는 없습니다" }),   /* 과제 한 건의 마감일 = 낸 학생 모두의 제출일(서버 설계 236) */
  copyRecord: (id, v) => (v ? { op: "copyRecord", id, to: v, move: true } : { why: "구분을 비울 수는 없습니다" }),   /* 학습기록의 구분을 고르면 그 구분의 기록으로 옮김(줄 오른쪽 클릭 메뉴의 「구분 바꾸기」와 같은 일 — 대표 261228) */
  setRecordBook: (id, v) => ({ op: "setRecordBook", id, book: v || null }),   /* 학습기록의 교재 칸: 고르면 교재 기록 · 비우면 주제 기록(교재 이름이 주제로) — 교재와 주제는 함께 있지 않음(서버 설계 252, 대표 261228) */
  confirmFees: (id, v) => ({ op: "confirmFees", on: v === "true", items: [at(id)] }),
};
/* 딸린 표에 한 줄로 저장하는 칸(항목의 rel) — 청구 메모: 있으면 고치고 없으면 만듦. 확정한 적 없는 줄에는 청구가 없어 적을 수 없음 */
export const REL_OPS = {
  bill_notes: (id, v, get) => (get("메모id") ? { op: "edits", items: [{ src: { t: "bill_notes", id: get("메모id"), c: "body" }, value: v, expect: get("메모") }] } : !get("청구id") ? { why: "확정한 뒤에 메모를 적을 수 있습니다" } : v == null ? { why: "" } : { op: "create", items: [{ t: "bill_notes", values: { bill_id: get("청구id"), body: v } }] }),
};
const p2 = (n) => String(n).padStart(2, "0"), DAYS = /(\d{4})\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/g;
export const SHAPES = {
  /* 수업량 "7/8회" — 적는 것은 앞의 숫자뿐 */
  "분량": { as: (t) => t, to: (t) => { const m = /^\s*(\d+)/.exec(String(t)); return m ? { v: +m[1] } : { why: "숫자로 적어 주세요" }; } },
  /* 기간 "2026.11.20 ~ 2026.12.20" — 날짜 둘 */
  "기간": { as: (t) => t, to: (t) => { const D = [...String(t).matchAll(DAYS)].map((m) => m[1] + "-" + p2(m[2]) + "-" + p2(m[3])); return D.length === 2 && D[0] <= D[1] ? { v: D } : { why: "2026.11.20 ~ 2026.12.20 처럼 날짜 둘을 적어 주세요" }; } },
};
