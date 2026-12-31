// 수강료 명세서의 셈 — 계산만(서버가 준 수강료 줄 → 위에서 아래로 더하면 청구 금액이 되는 줄들). 그리기 = fee-statement.js
//   feeLines(row) → { name 클래스, lines [{ t 이름, s 작은 글, n 금액 }], total 청구 금액, fixed 확정했는가, term 청구기간, due 청구일, pays [{ d 날짜, t 방법, n 금액 }], paid, left }
//   billsOf(rows, row) → 명세서에 함께 넣을 그 학생 · 그 달의 줄들(연 줄이 먼저) — 취소한 줄과 받을 것도 받은 것도 없는 줄은 뺌
// 정한 것: 서버 저장소 docs/결정/화면/수강료-명세서-탭.md · docs/결정/db/수강료-계산-순서.md
const OWN = ["교습비", "수강 조정", "등록 조정"], sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0), dot = (d) => String(d || "").slice(0, 10).replace(/-/g, ".");
export function feeLines(x) {
  const v = (k) => (x.cells[k] ? x.cells[k].v : null), L = x.lines || [], own = L.filter((l) => OWN.includes(l.src)), full = sum(own, (l) => l.full), fee = v("정가") == null ? sum(own.filter((l) => l.src === OWN[0]), (l) => l.full) : v("정가"), fix = full - fee, total = v("청구액") || 0;
  const F = (x.fixes || []).map((a) => ({ t: a.reason || a.item_name || "수강료 조정", s: "수강료 조정 · 매달", n: a.kind === "할인" ? -a.amount : a.amount })), same = F.length && sum(F, (a) => a.n) === fix;
  const day = sum(own, (l) => l.value) - full, u = v("수업단위") || "회", out = [{ t: "클래스 수강료", s: "", n: fee }].concat(same ? F : [{ t: "수강료 조정", s: "", n: fix }], [{ t: "일할계산", s: v("수업기준") != null && v("수업n") != null ? "수업 " + v("수업기준") + u + " 중 " + v("수업n") + u : "", n: day }],
    L.filter((l) => !OWN.includes(l.src)).map((l) => ({ t: l.what || "조정", s: l.src === "월 조정" ? "이번 달만" : "", n: l.value })));
  const rest = total - sum(out, (l) => l.n); if (rest) out.push({ t: "그 밖의 조정", s: "", n: rest });   /* 더해서 청구 금액이 안 되는 일은 없게 */
  const P = x.pays || [], off = new Set(P.map((y) => y.cancels).filter(Boolean)), pays = P.filter((y) => y.kind !== "취소" && !off.has(y.id)).map((y) => ({ d: dot(y.paid_on), t: [y.kind === "환불" ? "환불" : "", y.method].filter(Boolean).join(" · "), n: y.kind === "환불" ? -Math.abs(y.amount) : y.amount })), paid = v("결제액") || 0;
  return { name: v("클래스") || "", lines: out.filter((l, i) => !i || l.n), total, fixed: v("확정") === true, term: v("청구기간") || "", due: dot(v("청구끝")), pays, paid, left: total - paid };
}
export function billsOf(rows, row) {
  const v = (x, k) => (x.cells[k] ? x.cells[k].v : null), me = rows.find((x) => x.row === row); if (!me) return [];
  return [me].concat(rows.filter((x) => x !== me && v(x, "학생id") === v(me, "학생id") && v(x, "달") === v(me, "달") && v(x, "상태") !== "취소" && (v(x, "확정") === true || v(x, "청구액") || v(x, "결제액"))));
}
