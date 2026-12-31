// 메뉴 구성 받는 곳 — 창구 op menuSpec 한 번으로 메뉴 · 탭 · 묶음 · 항목을 받아 둔다. 마지막에 받은 구성은 기기에 두고 먼저 쓴다(들어올 때 기다리지 않게).
//   menuSpec(call, disk, all) → { all 검토용인가, menus() 지금 쓰는 구성 — 보이는 것만 [{ key, name, icon, menus [하위] }], across() 전체 관일 때의 구성(같은 꼴 — 큰 메뉴 하나), at(key, off) → 하위 메뉴 또는 없음(off 가 true 면 아직 안 여는 메뉴도 — 개별 페이지의 켜 둔 탭), homeOf(보기) → 그 자료가 사는 메뉴 key, icon(key) → 그 메뉴의 아이콘(아직 안 여는 메뉴도 — 이어진 값의 표지), read() → Promise{ ok, why, fresh 쓰는 것과 다른 구성이 왔는가 }, take() 받아 둔 새 구성으로 바꿈 → 바뀐 메뉴 key 들 }
//     call = 창구 부르기 · disk = { getItem, setItem }(localStorage 꼴 — 없거나 막혀 있으면 기억하지 않음)
//   보이는 메뉴 = ready 이고 hide 가 아닌 것(all = ready 가 아닌 것도 — 만드는 동안의 기본). 하나도 없는 큰 메뉴는 뺌. 차례는 서버가 준 그대로
//   read 는 쓰는 구성이 없으면 바로 쓰고, 있으면 받아만 둔다 — 언제 바꿀지는 부르는 쪽이 정함(적는 중인 화면을 갈아엎지 않게)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 판 145 · 163(전체 관)
const KEY = "hada-v4-menu";
export const seen = (L) => (L || []).filter((x) => !x.hide);   /* hide = 안 보임 — 메뉴 · 탭 · 묶음 · 항목 모두 같은 뜻 */
export function menuSpec(call, disk, all, by) {
  const live = (menus) => seen(menus).map((g) => Object.assign({}, g, { menus: seen(g.menus).filter((m) => all || m.ready) })).filter((g) => g.menus.length);
  let raw = "", now = [], wide = [], next = "", icons = {}, raws = new Map();
  const use = (t) => { const { menus: L, across } = JSON.parse(t); if (!Array.isArray(L)) throw new Error("꼴"); now = live(L); wide = across ? [Object.assign({}, across, { menus: seen(across.menus) })] : []; raws = new Map(L.flatMap((g) => (g.menus || []).map((m) => [m.key, m]))); icons = Object.fromEntries(L.concat(wide).flatMap((g) => [[g.key, g.icon], [g.name, g.icon]] /* 큰 메뉴의 아이콘 — 경로의 첫 마디 */.concat((g.menus || []).map((m) => [m.key, m.icon]))).filter((x) => x[0])); raw = t; };
  const every = () => mineOf().concat(wideOf()), flat = () => new Map(every().flatMap((g) => g.menus.map((m) => [m.key, JSON.stringify(m)])));
  try { use(disk.getItem(KEY)); } catch (e) { raw = ""; now = wide = []; }
  /* by { sign() 지금 직책의 글, shape(큰 메뉴 key, 메뉴) → 메뉴 | null } = 직책대로 가름(숨김은 빠지고 보기는 잠김) — 관을 옮기거나 직책이 바뀌면 다시 */
  let mark = null, from = null, cut = [], cutW = [];
  const part = (L) => L.map((g) => Object.assign({}, g, { menus: g.menus.map((m) => by.shape(g.key, m)).filter(Boolean) })).filter((g) => g.menus.length), sift = () => { const s = by.sign(); if (mark !== s || from !== now) { mark = s; from = now; cut = s ? part(now) : now; cutW = s ? part(wide) : wide; } };
  const mineOf = () => { if (!by) return now; sift(); return cut; }, wideOf = () => { if (!by) return wide; sift(); return cutW; };
  return {
    all: !!all, menus: () => mineOf(), across: () => wideOf(), icon: (key) => icons[key] || "", at: (key, off) => every().flatMap((g) => g.menus).find((m) => m.key === key) || (off === true ? raws.get(key) : undefined),
    twinOf: (key) => now.flatMap((g) => g.menus).find((m) => m.weekly && m.weekly.twin === key),   /* 제목 스위치의 짝(weekly.twin)을 거꾸로 */
    homeOf: (view) => { const first = (L) => (L.filter((m) => m.view === view && !m.home /* home = 같은 자료를 여는 다른 메뉴 */).sort((a, b) => !!a.where - !!b.where)[0] || {}).key; return first(now.flatMap((g) => g.menus)) || first([...raws.values()]) || ""; },   /* 그 보기의 자료가 사는 메뉴 — 꺼 둔 메뉴라도(그 자료의 성격 face · logo 를 읽으려고) */
    /* cover = 이어진 값의 표지 그림 · 색을 주는 메뉴(명세가 실어 줌 — true 면 제 보기, 글이면 그 보기) */
    coverOf: (view) => (every().flatMap((g) => g.menus).concat([...raws.values()]).find((m) => m.cover && (m.cover === true ? m.view : m.cover) === view) || {}).key || "",
    coverView: (key) => { const m = every().flatMap((g) => g.menus).find((x) => x.key === key) || raws.get(key); return m && m.cover ? (m.cover === true ? m.view : m.cover) : ""; },
    whole: () => (every().flatMap((g) => g.menus).concat([...raws.values()]).find((m) => m.whole) || {}).key || "",   /* 모든 분류의 일정을 아는 메뉴 */
    async read() {
      const r = (await Promise.resolve(call({ op: "menuSpec" })).catch(() => null)) || { ok: false, why: "net" }; if (!r.ok || !Array.isArray(r.menus)) return { ok: false, why: r.why };
      const t = JSON.stringify({ menus: r.menus, across: r.across }); try { disk.setItem(KEY, t); } catch (e) { /* 기억 못 해도 지금은 씀 */ }
      if (!raw) use(t); else next = t === raw ? "" : t;
      return { ok: true, fresh: !!next };
    },
    take() { if (!next) return []; const was = flat(); use(next); next = ""; const is = flat(); return [...new Set([...was.keys(), ...is.keys()])].filter((k) => was.get(k) !== is.get(k)); },
  };
}
