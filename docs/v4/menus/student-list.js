// 학생 목록 — 구성(메뉴 · 탭 · 묶음 · 항목)은 서버가 주고(server/menu-spec.mjs), 여기에는 이 메뉴만 가진 부품과 계산만 둔다: 학적 · 보호자 · 형제/자매 작은 창 · 맞추기 ⟳ · 추정 생년월일 · 학년 저장 값 · 붙여 넣기에서 볼 다른 이름.
//   studentParts(H) → server-list.js 의 own. H = { STU, option, picks, call, branch() 이 목록의 관 }
// 원본: tools/srv-stu.js(학생목록 조각 · 이름 칸 = '이름' · 문의일 = 이 기기 시각으로) · 붙여 넣기 이름 = tools/menus/students/stu-block.js SYN
import { cellText } from "../server/rows.mjs?v=c4bd0948";
import { ask } from "../core/ask.js?v=c4bd0948";
import { EST } from "../paste/own.mjs?v=c4bd0948";
import { bare, findStudents } from "../server/students.mjs?v=c4bd0948";
import "../server/hada-preview.js?v=c4bd0948";   /* 서버 설계에서 만든 계산(window.hadaPreview) — 서버 저장소 test/screen/hada-preview.js 를 그대로 가져옴. 손으로 고치지 않음 */
import { FIRST, firstContact } from "./first-contact.js?v=c4bd0948";
import { familySubs } from "./student-family.js?v=c4bd0948";
import { schoolSub } from "./student-school.js?v=c4bd0948";

const NAME = "이름", TEL = "학생번호", BIRTH = "생년월일", GRADE = "학년", SCHOOL = "학교", SCHOOLS = "학교목록", GRADES = "학년목록";
/* 학년 ↔ 학년 번호: 이름은 서버와 같은 계산에서. 저장은 늘 학년 기준 해(grade_from) 하나 — 생년월일은 안 건드림(대표 261223) */
const PV = window.hadaPreview, LAST = PV.rule.stages[PV.rule.stages.length - 1], GRADE_NO = new Map();
for (let n = PV.rule.pre.below; n <= LAST.off + LAST.span + 1; n++) GRADE_NO.set(PV.gradeLabel(n), n);
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });   /* 'YYYY-MM-DD' */
const gradeFrom = (t) => (GRADE_NO.has(t) ? { v: String(PV.pickGrade(GRADE_NO.get(t), today()).grade_from) } : { why: "선택할 수 없는 학년입니다" });
const gradeOpts = (L, face) => L.filter((x) => cellText(x.cells["사용"]) !== "false").sort((a, b) => Number(cellText(a.cells["순서"])) - Number(cellText(b.cells["순서"]))).map((x) => ({ x, t: cellText(x.cells["이름"]) })).filter(({ t }) => GRADE_NO.has(t)).map(({ x, t }) => Object.assign({ v: t, t }, face && { c: face(GRADES, x).c }));   /* 칩 색 = 학교 구분 색(대표 261229) — 다른 메뉴와 같은 길(face) */
/* 같은 학생인가: 이름 + 번호(있는 학생은 보호자 번호까지 봄) 또는 이름 + 생년월일(추정 생년월일은 견주지 않음) */
const digits = (t) => String(t || "").replace(/\D/g, "");
const sameKeys = (name, tels, birth) => { const n = bare(name); return !n ? [] : tels.map(digits).concat(birth || []).filter(Boolean).map((x) => n + "|" + x); };
/* 맞추기 ⟳ 물음 글 */
const SYNC_MAX = 200, LV = [undefined, "고등학교", "중학교", "초등학교"];   /* 물음 줄 차례: 생년월일(단계 없음) 먼저 */
const ym = (t) => (t ? t.slice(0, 7).replace("-", ".") : "모름"), span = (p) => (p ? ym(p[0]) + " ~ " + ym(p[1]) : "줄 없앰");
const moved = (x) => (x.col === "birth" ? BIRTH + " " + x.from.replace(/-/g, ".") + " → " + x.to.slice(0, 4) + EST : x.level + " " + span(x.from) + " → " + span(x.to));

const REL_TWO = ["어머니", "아버지"], FAMILY_MAX = 50;   /* 한 번에 보내는 학생 수 = 서버 saveContacts · familyUndo 의 한도 */
export function studentParts({ STU, option, picks, call, face, mine, goOf, home, branch }) {
  const bits = (L) => Array.from({ length: Math.ceil(L.length / FAMILY_MAX) }, (_, n) => L.slice(n * FAMILY_MAX, (n + 1) * FAMILY_MAX));
  /* 붙인 보호자 연락처를 보호자로(page.js 의 일): of = 줄 → 번호 · how = 물음의 답(true = 어머니 · alt = 아버지) */
  const guardians = (of, how) => { const relation = REL_TWO[how === "alt" ? 1 : 0]; return {
    icon: "users", done: relation + " 연락처를 넣었습니다", none: "이미 같은 번호입니다",
    async run(rows) {
      const items = [], same = new Set(); let n = 0;
      for (const L of bits(rows)) { const r = await STU.run((ids) => ({ op: "saveContacts", relation, items: ids.map((student, k) => ({ student, phone: of.get(L[k]) })) }), L); if (!r.ok) return n ? { ok: true, items, n, say: "못 넣은 것 " + (rows.length - n) + " · " + r.why } : r; items.push(...r.items); n += r.n; r.same.forEach((x) => same.add(x)); }
      return { ok: true, items, n, say: same.size ? "번호가 같은 학생이 있습니다: " + [...same].slice(0, 3).join(", ") + (same.size > 3 ? " 외 " + (same.size - 3) + "명" : "") + " · 형제라면 가족에서 이어 주세요" : "" };
    },
    async back(items, rows, undo) { for (const L of bits(undo ? items.slice().reverse() : items)) { const r = await STU.run(() => ({ op: "familyUndo", items: undo ? L : L.map((x) => ({ id: x.id, before: x.after, after: x.before })) }), rows); if (!r.ok) return r; } return { ok: true }; },
  }; };
  /* 붙여 넣을 때만 보는 값: names 머리글로 볼 다른 이름 · past 오늘 뒤 날짜는 틀린 값. also · alsoC = 추정 생년월일 표시 칸 */
  const cols = {
    [NAME]: { names: ["이름", "학생 이름", "학생명", "성명", "원생명"] },
    [BIRTH]: { names: ["생일", "출생일", "생년월"], past: true, also: "생년추정", alsoC: "birth_estimated" },
    "문의일": { names: ["문의일", "문의 날짜", "문의일자", "상담 신청일"] },
    [TEL]: { names: ["학생 전화", "학생 핸드폰", "학생 휴대폰", "휴대폰", "핸드폰"] },
    [SCHOOL]: { names: ["학교명", "재학 학교"] },
    [GRADE]: { opts: () => gradeOpts(picks[GRADES] || [], face), to: gradeFrom, id: null },
    "주소": { names: ["집 주소", "거주지"] },
    "문의경로": { names: ["유입 경로", "방문 경로", "알게 된 경로"] },
    "메모": { names: ["학부모 요청사항"] },
    /* 보호자 연락처 = 딸린 목록의 값이라 표에서 바로 고치지는 않고, 붙여 넣으면 누구의 번호인지 한 번 묻고 보호자로 들어감(엑셀 명단 옮기기) */
    "보호자번호": { names: ["보호자 번호", "보호자 전화", "학부모 연락처", "학부모 번호", "부모님 연락처"], side: { ask: (n) => ({ title: "보호자 연락처 " + n + "개를 누구의 번호로 넣을까요?", lines: ["이미 그 보호자가 있으면 번호만 바뀝니다"], alt: REL_TWO[1], ok: REL_TWO[0] }), job: guardians } },
  };
  const C = firstContact({ STU, option }), relation = C.relation; cols[FIRST] = C.col;
  const schools = () => (picks[SCHOOLS] || []).map((x) => ({ id: x.row, name: cellText(x.cells["이름"]), kind: cellText(x.cells["학교구분"]), on: cellText(x.cells["사용"]) !== "false", face: face(SCHOOLS, x) }));
  /* 추정 생년월일(서버 칸 생년추정 = "true"): 연도만 보인다(서버는 그 해 1월 1일로 둠). 고쳐서 보내는 중이면 추정이 아니다 */
  const est = (row, col) => (col === BIRTH && !STU.busy(row, col) && cellText(STU.cell(row, cols[BIRTH].also)) === "true" ? STU.val(row, col).slice(0, 4) : "");
  const have = () => STU.rows().flatMap((row) => sameKeys(STU.val(row, NAME), [STU.val(row, TEL), STU.val(row, "보호자번호들")], est(row, BIRTH) ? "" : STU.val(row, BIRTH)));
  /* 맞추기 ⟳(page.js 의 일): by 칸을 기준으로 나머지와 학적을 맞춤. 적어 둔 값이 바뀌면 서버가 묻고(need_over), 답을 over 로 붙여 다시 보냄. 약속 = 서버 저장소 docs/화면-창구-연결.md 판 132 */
  const fit = (by, col) => ({
    icon: "sync", done: "맞췄습니다", none: "이미 맞춰져 있습니다",
    async run(rows, how) {
      if (rows.length > SYNC_MAX) return { ok: false, why: "한 번에 " + SYNC_MAX + "명까지 맞출 수 있습니다 · 지금 선택한 학생 " + rows.length + "명" };
      const r = await STU.run((ids) => Object.assign({ op: "schoolSync", ids, by }, how ? { over: how === "alt" ? "all" : "school" } : {}), rows);
      if (r.need_over) {
        const birth = r.ask.some((a) => a.changes.some((x) => x.col === "birth"));
        return { ask: { title: "적어 둔 값이 바뀝니다", lines: r.ask.flatMap((a) => a.changes.slice().sort((x, y) => LV.indexOf(x.level) - LV.indexOf(y.level)).map((x) => (rows.length > 1 ? STU.val(STU.rowOf(a.id), NAME) + " · " : "") + moved(x))), alt: birth ? "생년월일도 수정" : "", ok: birth ? "학적만 맞추기" : "맞추기" } };
      }
      return r.ok ? { ok: true, items: r.items, n: r.items.length, say: r.skipped.length ? col + "이 빈 학생 " + r.skipped.length + "명은 그대로" : "" } : r;
    },
    /* 다시 하기 = 앞뒤를 바꿔 같은 말로 */
    back: (items, rows, undo) => STU.run(() => ({ op: "schoolSyncUndo", items: undo ? items : items.map((x) => ({ id: x.id, before: x.after, after: x.before })) }), rows),
  });
  const SCH = schoolSub({ call, STU, schools, toSchool: (id) => goOf(home(SCHOOLS), id) }), [KIN, SIB] = familySubs({ call, STU, ask, mine, rel: relation, grades: () => gradeOpts(picks[GRADES] || [], face) });
  return {
    cols, est, meta: { [SCHOOLS]: "학교구분" }, picks: [SCHOOLS, GRADES],
    base: () => ({ branch_id: branch() }),
    narrow: C.narrow,
    save: (list, back) => { const p = STU.save(list, back); C.saved(list, p); list.forEach((x) => { if (x.col === SCHOOL) SCH.school(x.row, x.v); }); return p; },   /* 학교를 고르면 열린 학적도 먼저 바뀜 */
    make: { keys: (v) => sameKeys(v[NAME], [v[TEL]], String(v[BIRTH] || "").includes(EST) ? "" : v[BIRTH]), have, find: (vs) => findStudents(call, vs.map((v) => ({ name: v[NAME], phones: [v[TEL]].filter(Boolean) }))) },
    jobs: [Object.assign({ label: "생년월일로 맞추기", some: (row) => !!STU.val(row, BIRTH) /* 생년월일이 하나라도 있을 때만 */ }, fit("birth", BIRTH))],
    subs: { "학적": SCH.D, "보호자": KIN, "형제자매": SIB },
    acts: { birth: (col) => Object.assign({ tip: "생년월일 기준으로 학년 · 학적 맞추기" }, fit("birth", col)), grade: (col) => Object.assign({ tip: "학년 기준으로 생년월일 · 학적 맞추기" }, fit("grade", col)) },
  };
}
