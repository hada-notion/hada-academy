// 열 하나로 무엇을 할 수 있나 — 묶기 · 정렬에 쓸 성격(계산만). 메뉴의 목록(view/page.js)과 현황의 카드(view/cards.js)가 같은 것을 쓴다.
//   canGroup(열) → 묶을 수 있나 · sortInfo(열) → { num, date, opts }
const val = (x) => (typeof x === "function" ? x() : x);
/* 정렬 · 묶음에 쓸 열 성격: 숫자 칸 · 날짜 칸 · 선택 칸의 옵션 순번(옵션 한 곳이 원본 — 고정 첫 값 lead 는 맨 앞) */
const NUM = { "숫자": true, "금액": true, "단위": true };
const optVals = (c) => { const L = (val(c.opts) || []).map((x) => (x && typeof x === "object" ? x.v : x)), F = Array.isArray(c.lead) ? c.lead.map(String) : []; return F.concat(L.filter((x) => !F.includes(x))); };
export const canGroup = (c) => !c.extra && !c.btn /* 단추뿐인 속성 */ && (c.lead !== true || !!c.groups) && !["긴글", "파일", "사진", "편집기"].includes(c.input);   /* 묶을 수 있는 열 = 같은 값끼리 모을 수 있는 열 모두(대표 261222) — 글로 적는 제목 · 긴 글 · 파일은 뺌 */
export const sortInfo = (c) => ({ num: (c.input || "글") === "글" && !!NUM[c.kind], date: c.input === "날짜", opts: c.input === "고르기" && !c.kind ? optVals(c) : null });
