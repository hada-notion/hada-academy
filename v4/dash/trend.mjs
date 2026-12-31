// 변화 선의 셈 — 계산만. trend([{ g 과목, n 점수 글, t 시험 이름, d 날짜 글 }], apart 따로 그릴 낱말들) → [{ apart, xs [{ t 아래 글, tip }], L [{ name, n [수 또는 null] }] }]
//   적은 점수가 없는 시험은 빼고, 시험이 둘보다 적은 묶음은 그리지 않음(선이 되지 않음). 많으면 끝에서 여섯
const MOST = 6;
export function trend(R, apart = []) {
  const far = (t) => apart.some((w) => t.includes(w)), has = R.filter((r) => r.t && String(r.n ?? "").trim() !== "").map((r) => Object.assign({}, r, { n: Number(String(r.n).replace(/,/g, "")) }));
  return [false, true].map((on) => {
    const Q = has.filter((r) => far(r.t) === on), at = (r) => r.d + "|" + r.t, X = [...new Set(Q.map(at))].sort().slice(-MOST), G = [...new Set(Q.map((r) => r.g))].sort((a, b) => a.localeCompare(b, "ko")); if (X.length < 2) return null;
    return { apart: on, xs: X.map((k) => { const [d, t] = k.split("|"); return { t: t.replace(/ ?(모의|학력)?(고사|평가)$/, ""), tip: [d, t].filter(Boolean).join(" ") }; }), L: G.map((g) => ({ name: g || "과목 없음", n: X.map((k) => { const r = Q.find((q) => q.g === g && at(q) === k); return r ? r.n : null; }) })).filter((x) => x.n.some((n) => n != null)) };
  }).filter(Boolean);
}
