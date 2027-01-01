// 운영 › 법정서류 › 금전출납부의 목록 — 인쇄와 같은 서버 답(legalDoc cashbook)을 그대로 보임: 전기 이월 · 수강료 결제와 환불(날짜 · 수단마다 한 줄) · 그 밖 매출과 지출 · 잔액. 읽기만
//   cashList(m 메뉴 구성, { call 창구, branch() 지금 관 id, paper 인쇄 서식 }) → 명세(server-list.js 와 같은 꼴)
//   기간은 올해 1월 1일 ~ 오늘(papers.js cashAsk — 인쇄와 한 곳). 고치는 곳은 재무의 수강료 · 장부
import { BRANCH } from "../server/branch.js?v=dbd033a1";
import { say } from "../server/rows.mjs?v=dbd033a1";
import { cashAsk } from "./papers.js?v=dbd033a1";
const RO = "수강료 결제와 장부에서 저절로 모인 줄입니다 · 수정하려면 재무 메뉴로 가 주세요", TONE = ["강조-연함", "강조-진함"], WON = { kind: "금액" }, WAYS = [["현금", "초록"], ["계좌이체", "파랑"], ["카드", "보라"], ["기타", "회색"]];
const COLS = [["내용", "내용", "글", { lead: true, pinned: true }], ["날짜", "날짜", "날짜", { kind: "날짜" }], ["수입", "수입", "글", WON], ["지출", "지출", "글", WON], ["잔액", "잔액", "글", WON], ["수단", "수단", "고르기", { opts: WAYS.map(([v, c]) => ({ v, t: v, c })) }]];
export function cashList(m, { call, branch, paper }) {
  let M = new Map(); const tone = m.tone || TONE, money = (v) => (v ? String(v) : ""), text = (row, k) => (M.has(row) ? M.get(row)[k] : "");
  async function load() {
    M = new Map(); if (BRANCH.isAll()) return { ok: true, rows: [], cols: [] };
    const r = await Promise.resolve(call(cashAsk(branch()))).catch(() => null); if (!r || !r.ok) return { ok: false, why: say(r ? r.why : "net") };
    const L = (r.groups || []).flatMap((g) => g.rows || []); if (L.length > 1 || (L[0] || {}).balance) M = new Map(L.map((x, i) => ["cash:" + i, { 내용: x.title || "", 날짜: String(x.date || "").replace(/-/g, "."), 수입: money(x.in), 지출: money(x.out), 잔액: String(x.balance == null ? "" : x.balance), 수단: x.method || "" }]));   /* 이월 0 한 줄뿐이면 빈 장부 */
    return { ok: true, rows: [...M.keys()], cols: COLS.map(([key, label, input, x]) => Object.assign({ key, label, input, ro: RO }, x)) };
  }
  const info = { groups: [{ title: "", cols: COLS.slice(1).map((c) => c[0]), subs: [] }], hide: [], acts: {} };
  return { key: m.key, title: m.name, icon: m.icon, tone, noun: "금전출납 내역", unit: "건", load, text, value: text, save: () => Promise.resolve({ ok: true }), views: ["표"], help: m.help, empty: BRANCH.isAll() ? "관을 하나 선택해 주세요" : "", tabs: [{ key: "list", label: m.name, icon: "table" }], cuts: [], paper,
    rowTitle: (row) => text(row, "내용"), rowSub: (row) => text(row, "날짜"), rowIcon: () => ({ icon: m.icon, tone }), expand: () => false, aside: info, item: Object.assign({ tabs: [] }, info) };
}
