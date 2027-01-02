// 근무 캘린더의 주간 「표」를 직원별로 볼 때 더하는 것 — 일정에 없는 직원의 줄과, 적힌 것이 없는 날의 정해 둔 근무 시각. 그리는 것은 cal/week-table.js.
//   CREW = 이 표의 줄이 사는 메뉴의 표 · STAFF = 같이 읽을 보기(기간 없이) · PLAN = 기간으로 읽을 보기(예정 근무 — 언제 나오고 빠지는지는 서버가 정함, 서버 저장소 _shared/roster.mjs)
//   rosterOf({ staff · plans(두 보기의 줄들) }) → { names [줄 이름 — 이름 차례], say { 이름: 흐린 글 }, plans [정해 둔 근무 일정] }
// 정한 것: 서버 저장소 docs/결정/화면/캘린더-보기-글자-한-벌.md · 캘린더-주간-타임라인과-표.md
import { dayOf } from "../core/span.mjs?v=4a5f2ed3";
import { plainText } from "../server/rows.mjs?v=4a5f2ed3";
import { minutes } from "./logic.mjs?v=4a5f2ed3";

export const CREW = "work_logs", STAFF = ["직원목록"], PLAN = "예정근무";
const at = (x, k) => plainText(x.cells[k]);
export function rosterOf(o) {
  const rows = o.staff.filter((x) => ["재직", "휴직"].includes(at(x, "재직상태"))).sort((a, b) => at(a, "이름").localeCompare(at(b, "이름"), "ko"));
  return { names: rows.map((x) => at(x, "이름")), say: Object.fromEntries(rows.map((x) => [at(x, "이름"), at(x, "재직상태") === "휴직" ? "휴직" : at(x, "역할")])),
    plans: o.plans.map((x) => { const d = dayOf(at(x, "날짜")), who = at(x, "직원"); return { id: x.row, src: { t: "staff_hours", id: x.row }, top: "근무", sub: "근무", title: who, more: "", from: d, to: d, s: minutes(at(x, "시작")), e: minutes(at(x, "끝")), plan: true, info: { 담당: who }, cell: () => "" }; }) };
}
