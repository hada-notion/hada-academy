// 추가한 칸(대표 261230 "모든 데이터베이스는 칸을 추가할 수 있게") — 학원이 데이터베이스에 더한 칸을 목록 명세에 얹는다. 표마다 한 벌이라 그 표를 보는 모든 메뉴 · 탭에서 같다.
//   withExtra(명세, m 메뉴 구성(table · extra [{ key, name, input, opts }]), call) → 같은 명세(load 의 열 · text · value · fixed · save · 보조창 묶음에 추가한 칸이 붙음). 추가한 칸이 없으면 그대로
//   값은 글로 저장(체크 = "true" | 빈 값) — 창구 customValues { table } → { values: { 줄 id: { 칸: 값 } } } · customValue { table, key, row, value }
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 설계 264
export const EXTRA_TITLE = "추가한 항목";
const SHAPE = { "숫자": { input: "글", kind: "숫자" }, "고르기": { input: "고르기" } };
export const extraCol = (x) => Object.assign({ key: x.key, label: x.name, custom: true }, SHAPE[x.input] || { input: x.input }, x.input === "고르기" ? { opts: (x.opts || []).map((t) => ({ v: t, t })) } : {});
export function withExtra(S, m, call) {
  const X = (m && m.table && m.extra) || []; if (!X.length || typeof S.load !== "function") return S;
  let V = {}; const by = new Map(X.map((x) => [x.key, x])), id = (row) => String(row).replace(/^srv:/, "");
  const get = (row, k) => { const v = (V[id(row)] || {})[k]; return by.get(k).input === "체크" ? v === "true" : v == null ? "" : v; };
  const was = { load: S.load, text: S.text, value: S.value, fixed: S.fixed, save: S.save };
  S.load = () => Promise.all([was.load(), Promise.resolve(call({ op: "customValues", table: m.table })).catch(() => null)]).then(([r, v]) => { if (!r || !r.ok) return r; if (v && v.ok) V = v.values || {}; return Object.assign({}, r, { cols: (r.cols || []).filter((c) => !by.has(c.key)).concat(X.map(extraCol)) }); });
  S.text = (row, k) => (by.has(k) ? String(get(row, k)) : was.text(row, k));
  S.value = (row, k) => (by.has(k) ? get(row, k) : was.value(row, k));
  if (was.fixed) S.fixed = (row, k) => (by.has(k) ? false : was.fixed(row, k));
  S.save = async (L, back) => {
    const mine = [], rest = []; L.forEach((x, i) => (by.has(x.col) ? mine : rest).push({ x, i })); if (!mine.length) return was.save(L, back);
    const lost = []; let why = "", net = false;
    for (const { x, i } of mine) {
      const old = (V[id(x.row)] || {})[x.col], v = x.v === true ? "true" : x.v === false || x.v == null ? "" : String(x.v); (V[id(x.row)] = V[id(x.row)] || {})[x.col] = v;
      const r = await Promise.resolve(call({ op: "customValue", table: m.table, key: x.col, row: id(x.row), value: v })).catch(() => ({ ok: false, why: "net" }));
      if (!r || !r.ok) { V[id(x.row)][x.col] = old; lost.push(i); why = (r && r.why) || why; net = net || (r && r.why === "net"); }
    }
    const r2 = rest.length ? await was.save(rest.map((q) => q.x), back) : { ok: true, lost: [] };
    (r2.lost || []).forEach((n) => lost.push(rest[n].i));
    return { ok: !lost.length && r2.ok !== false, why: why === "net" ? r2.why || "연결에 문제가 있습니다. 잠시 뒤 다시 시도해 주세요." : why || r2.why, net: net || !!r2.net, lost: lost.sort((a, b) => a - b) };
  };
  [S.aside, ...((S.item && S.item.tabs) || [])].forEach((A) => { if (A && Array.isArray(A.groups) && !A.groups.some((g) => g.custom)) A.groups.push({ title: EXTRA_TITLE, cols: X.map((x) => x.key), subs: [], custom: true }); });
  (S.cuts || []).forEach((c) => { if (Array.isArray(c.show)) c.show = c.show.filter((k) => !by.has(k)).concat(X.map((x) => x.key)); });   /* 탭마다 보일 열이 정해진 메뉴 — 추가한 칸은 모든 탭의 맨 뒤에 */
  return S;
}
