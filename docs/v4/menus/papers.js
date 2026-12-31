// 법정 서식으로 인쇄하는 탭 — PAPERS[보기 이름](h) → (줄들) → Promise{ sheets [{ name, html }], tall 세로, bare 머리글 없이 } 또는 { why 까닭 }
//   h = { id(줄, 열) 서버가 준 값, call 창구 }. 종이는 인쇄 부품(view/print.js)이 그린다 — 여기는 서식 한 장의 글만
//   영수증원부 = 학원법 시행규칙 [별지 제24호서식] 교습비등 영수증 원부 · 교습비등 영수증 한 쌍(A4 세로 한 장에 두 건 = 위아래 두 쌍 네 장, 자르는 선) — 대표 261230 "실제 법이 요구하는 것과 동일한 양식" · "도장이 필요한 곳에는 도장"
//   값은 서버가 결제 때 담아 둔 원부 줄 그대로(receiptPrint) · 도장 = 관 정보의 도장 그림(없으면 서식의 (서명 또는 인) 글만)
import { css, esc, style } from "../core/dom.js?v=cc51152d";
import { imageLine } from "../server/image-line.mjs?v=cc51152d";

const paperCss = css`
.lp-law{font-size:var(--글자-10);color:var(--회색-7)}
.lp-pair{display:flex;margin-top:4mm}
.lp-pair+.lp-pair{margin-top:4mm;padding-top:4mm;border-top:var(--선-점선)}
.lp-c{flex:1;min-width:0}
.lp-c+.lp-c{margin-left:5mm;padding-left:5mm;border-left:var(--선-점선)}
.lp-h{padding:2mm 0;border:var(--선-강조);text-align:center;font-size:var(--글자-18);font-weight:var(--굵기-700);letter-spacing:.1em}
.pr-p .lp-t{margin-top:3mm;table-layout:fixed;font-size:var(--글자-12)}
.pr-p .lp-t :is(th,td){height:9mm;padding:var(--간격-붙임) var(--간격-6);border:var(--선-강조);background:transparent;font-weight:var(--굵기-500);vertical-align:middle;white-space:normal}
.lp-t col{width:21%}
.lp-t col.lp-a{width:16%}
.pr-p .lp-t th,.pr-p .lp-t .m{text-align:center}
.pr-p .lp-t .k{height:6mm;text-align:center;font-size:var(--글자-11)}
.pr-p .lp-t .v{text-align:right}
.pr-p .lp-t b{margin-left:var(--간격-6);font-weight:var(--굵기-700)}
.pr-p .lp-t .f{height:auto;padding:3mm 2mm 2mm;vertical-align:top}
.lp-ok{text-align:center}
.lp-nt{margin-top:2mm;padding-left:1.2em;text-indent:-1.2em;font-size:var(--글자-10)}
.lp-d{margin:2mm 2mm 2mm;text-align:right;word-spacing:.5em}
.lp-w{display:flex;align-items:flex-end;justify-content:space-between;gap:2mm;min-height:14mm}
.lp-w>span:first-child{padding-left:3mm;line-height:1.7}
.lp-s{position:relative;flex:none;display:flex;align-items:flex-end;gap:2mm;white-space:nowrap}
.lp-s>i{font-style:normal;font-size:var(--글자-10);color:var(--회색-6)}
.lp-s>img{position:absolute;right:0;bottom:0;width:14mm;height:14mm;object-fit:contain;mix-blend-mode:multiply}
.lp-law+.lp-h{margin-top:5mm}
.lp-top{display:flex;gap:12mm;margin:8mm 0 3mm;font-size:var(--글자-13)}
.lp-top b{margin-left:var(--간격-6);font-weight:var(--굵기-700)}
.pr-p .lp-r{table-layout:fixed;font-size:var(--글자-12)}
.pr-p .lp-r :is(th,td){height:9mm;padding:var(--간격-붙임) var(--간격-6);border:var(--선-강조);background:transparent;text-align:center;vertical-align:middle;white-space:normal}
.pr-p .lp-r th{font-weight:var(--굵기-600)}
.lp-r col.n{width:11%}
.lp-r col.w{width:36%}
.lp-r col.p{width:15%}
.lp-r col.d{width:14%}
.lp-r col.t{width:34%}
.lp-r col.m{width:13%}
.pr-p .lp-r td.v{text-align:right}
.pr-p .lp-r tr.s td{font-weight:var(--굵기-700)}
.lp-size{margin-top:3mm;text-align:right;font-size:var(--글자-10);color:var(--회색-7)}
`;
const MAX = 100, SLOTS = 3, won = (n) => (n ? Number(n).toLocaleString("ko-KR") : ""), ymd = (d) => String(d || "").slice(0, 10).split("-").map(Number);
const dayText = (d) => { const [y, m, x] = ymd(d); return y ? y + "년 " + m + "월 " + x + "일" : "년 월 일"; }, monthText = (d) => { const [y, m] = ymd(d); return y ? y + "년 " + m + "월" : ""; };
/* 기타경비 세 칸: 종류마다 모음(서버가 채운 순서 그대로) · 관이 교재비를 기타경비에 넣기로 했으면 교재도 · 넷 이상이면 셋째 칸에 나머지를 모음 */
export function others(r, booksIn) {
  const M = new Map(); (r.parts || []).forEach((p) => { const k = p.cat === "기타경비" ? p.kind || "기타경비" : p.cat === "교재" && booksIn ? "교재비" : ""; if (k) M.set(k, (M.get(k) || 0) + (p.amount || 0)); });
  const L = [...M].filter(([, n]) => n); return L.length <= SLOTS ? L : L.slice(0, SLOTS - 1).concat([["그 밖", L.slice(SLOTS - 1).reduce((a, [, n]) => a + n, 0)]]);
}
const copy = (title, r, B, seal) => { const O = others(r, B.books_in_others), slot = (f) => Array.from({ length: SLOTS }, (x, i) => f(O[i] || ["", 0])).join(""), say = (k, v) => k + ":<b>" + esc(v == null ? "" : v) + "</b>";
  return '<div class="lp-c"><div class="lp-h">' + title + '</div><table class="lp-t"><colgroup><col class="lp-a"><col><col><col><col></colgroup><tbody>' +
    '<tr><td colspan="3">' + say("일련번호", r.no) + '</td><td colspan="2">' + say("연월(분기)", monthText(r.month)) + "</td></tr>" +
    '<tr><th rowspan="2">납부자</th><td colspan="2">' + say("등록(신고)번호", r.student_no) + '</td><td colspan="2">' + say("성명", r.student_name) + "</td></tr>" +
    '<tr><td colspan="2">' + say("생년월일", String(r.birth || "").slice(0, 10).replace(/-/g, ".")) + '</td><td colspan="2">' + say("교습과목", r.subject) + "</td></tr>" +
    '<tr><th rowspan="3">납부<br>명세</th><td rowspan="2" class="m">교습비</td><td colspan="3" class="m">기타경비</td></tr><tr>' + slot(([k]) => '<td class="k">' + esc(k) + "</td>") + "</tr>" +
    '<tr><td class="v">' + won(r.tuition) + "</td>" + slot(([, n]) => '<td class="v">' + won(n) + "</td>") + "</tr>" +
    '<tr><td colspan="5" class="f"><div class="lp-ok">위와 같이 영수하였음을 증명합니다.</div><div class="lp-nt">※ 본 서식 외 교육감이 지정한 영수증을 사용할 수 있습니다.</div><div class="lp-d">' + dayText(r.paid_on) + '</div>' +
    '<div class="lp-w"><span>학원설립ㆍ운영자, 교습자<br>또는 개인과외교습자</span><span class="lp-s"><b>' + esc(B.owner_name || "") + "</b><i>(서명 또는 인)</i>" + (seal ? '<img src="' + esc(seal) + '" alt="도장">' : "") + "</span></div></td></tr></tbody></table></div>"; };
/* 한 쪽 = 두 건(위아래 두 줄 × 원부 · 영수증 = 네 장, 대표 261230 "4장씩 인쇄되게") — L = [{ r 원부 줄, B 관, seal 도장 }] */
export const PER = 2, receiptSheet = (L) => '<div class="lp-law">■ 학원의 설립ㆍ운영 및 과외교습에 관한 법률 시행규칙 [별지 제24호서식]</div>' + L.map((x) => '<div class="lp-pair">' + copy("교습비등 영수증 원부", x.r, x.B, x.seal) + copy("교습비등 영수증", x.r, x.B, x.seal) + "</div>").join("") + '<div class="lp-size">210mm×297mm</div>';

/* 수강생 대장 한 장 = 반 하나: [별지 제25호서식] 반명 · 교습과목 + 등록번호 · 성명 · 주소 · 전화번호 · 입원 연월일 · 퇴원 연월일(A4 가로). 줄이 적으면 빈 줄로 채움 */
const FILL = 12, dot = (d) => String(d || "").slice(0, 10).replace(/-/g, ".");
export const registerSheet = (g) => { const R = g.rows || [], cell = (v) => "<td>" + esc(v == null ? "" : v) + "</td>", blank = Math.max(0, FILL - R.length);
  return '<div class="lp-law">■ 학원의 설립ㆍ운영 및 과외교습에 관한 법률 시행규칙 [별지 제25호서식]</div><div class="lp-h">수강생 대장</div><div class="lp-top"><span>반명:<b>' + esc(g.report_name || g.class_name || "") + "</b></span><span>교습과목:<b>" + esc(g.report_subject || "") + '</b></span></div>' +
    '<table class="lp-r"><colgroup><col class="n"><col class="n"><col class="w"><col class="p"><col class="n"><col class="n"></colgroup><thead><tr><th>등록번호</th><th>성명</th><th>주소</th><th>전화번호</th><th>입원 연월일</th><th>퇴원 연월일</th></tr></thead><tbody>' +
    R.map((r) => "<tr>" + cell(r.no) + cell(r.name) + cell(r.address) + cell(r.phone) + cell(dot(r.in)) + cell(dot(r.out)) + "</tr>").join("") + ("<tr>" + "<td></td>".repeat(6) + "</tr>").repeat(blank) + '</tbody></table><div class="lp-size">297mm×210mm</div>'; };
const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

/* 금전출납부 한 부 = 그 관의 올해 1월 1일 ~ 오늘: 날짜 · 내용 · 수입 · 지출 · 잔액 · 수단(수강료 결제 · 환불은 날짜 · 수단마다 한 줄, 그 밖 매출 · 지출은 줄마다) + 전기 이월 · 합계 */
export const cashSheet = (g, span) => { const n = (v) => (v == null ? "" : Number(v).toLocaleString("ko-KR")), S = g.sum || {};
  return '<div class="lp-h">금전출납부</div><div class="lp-top"><span>' + esc(String(g.head || "").replace(/^[^(]*\(|\)$/g, "")) + "</span><span>기간:<b>" + esc(span) + '</b></span></div><table class="lp-r"><colgroup><col class="d"><col class="t"><col class="m"><col class="m"><col class="m"><col class="m"></colgroup><thead><tr><th>날짜</th><th>내용</th><th>수입</th><th>지출</th><th>잔액</th><th>수단</th></tr></thead><tbody>' +
    (g.rows || []).map((r) => "<tr><td>" + dot(r.date) + "</td><td>" + esc(r.title || "") + '</td><td class="v">' + n(r.in) + '</td><td class="v">' + n(r.out) + '</td><td class="v">' + n(r.balance) + "</td><td>" + esc(r.method || "") + "</td></tr>").join("") +
    '<tr class="s"><td colspan="2">합계</td><td class="v">' + n(S.in) + '</td><td class="v">' + n(S.out) + '</td><td class="v">' + n(S.end) + "</td><td></td></tr></tbody></table>"; };
export const isCash = (m) => m.view === "장부" && m.name === "금전출납부", cashAsk = (branch) => { const now = new Date(); return { op: "legalDoc", doc: "cashbook", branch, from: now.getFullYear() + "-01-01", to: iso(now) }; };   /* 금전출납부 탭인가 · 서버에 묻는 말(목록 cash-list.js 와 인쇄가 같은 답) */
/* 그 탭의 서식: 보기 이름으로 찾되, 장부 보기는 법정서류의 금전출납부 탭에서만(재무의 장부 목록은 표 그대로 인쇄) */
export const paperOf = (m, h) => { const k = isCash(m) ? "금전출납부" : m.view === "장부" ? "" : m.view; return PAPERS[k] ? PAPERS[k](h) : null; };

export const PAPERS = {
  "금전출납부": (h) => async () => {
    style(paperCss); const Q = cashAsk(h.branch()), r = await Promise.resolve(h.call(Q)).catch(() => null);
    if (!r || !r.ok) return { why: (r && r.why) || "금전출납부를 읽지 못했습니다" };
    return { bare: true, sheets: (r.groups || []).map((g) => ({ name: "금전출납부", title: "", html: cashSheet(g, dot(Q.from) + " ~ " + dot(Q.to)) })) };
  },
  /* 화면에 보이는 반만 · 올해 1월 1일 ~ 오늘 사이에 다닌 수강생(서버 계산 legalDoc — 전화는 학생 번호가 비면 보호자 번호) */
  "수강생대장": (h) => async (rows) => {
    style(paperCss); const now = new Date(), r = await Promise.resolve(h.call({ op: "legalDoc", doc: "register", branch: h.branch(), from: now.getFullYear() + "-01-01", to: iso(now) })).catch(() => null);
    if (!r || !r.ok) return { why: (r && r.why) || "수강생 대장을 읽지 못했습니다" };
    const on = new Set(rows.map((x) => h.id(x, "클래스id")).filter(Boolean)), G = (r.groups || []).filter((g) => (g.rows || []).length && (!on.size || on.has(g.class)));
    return G.length ? { bare: true, sheets: G.map((g) => ({ name: g.report_name || g.class_name, title: "", html: registerSheet(g) })) } : { why: "인쇄할 수강생이 없습니다" };
  },
  "영수증원부": (h) => async (rows) => {
    style(paperCss); const ids = [...new Set(rows.map((r) => h.id(r, "결제id")).filter(Boolean))]; if (!ids.length) return { why: "인쇄할 영수증이 없습니다 · 영수증은 결제 줄마다 한 장입니다" };
    const R = [], B = new Map();
    for (let i = 0; i < ids.length; i += MAX) { const r = await Promise.resolve(h.call({ op: "receiptPrint", payments: ids.slice(i, i + MAX) })).catch(() => null); if (!r || !r.ok) return { why: (r && r.why) || "영수증을 읽지 못했습니다" }; R.push(...r.rows.filter((x) => x.no)); (r.branches || []).forEach((b) => B.set(b.id, b)); }
    if (!R.length) return { why: "인쇄할 영수증이 없습니다 · 영수증은 결제 줄마다 한 장입니다" };
    const seals = new Map(await Promise.all([...B.values()].map(async (b) => [b.id, b.seal ? ((await imageLine(h.call)({ t: "branches", id: b.id, col: "seal_file" })) || {}).url || "" : ""])));
    const pages = []; for (let i = 0; i < R.length; i += PER) pages.push(R.slice(i, i + PER));
    return { tall: true, bare: true, sheets: pages.map((P) => ({ name: P.map((r) => [r.no, r.student_name].filter(Boolean).join(" · ")).join(" / "), title: "", html: receiptSheet(P.map((r) => ({ r, B: B.get(r.branch_id) || {}, seal: seals.get(r.branch_id) }))) })) };
  },
};
