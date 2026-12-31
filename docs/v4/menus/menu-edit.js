// 메뉴 편집 창(대표 261230 "메뉴 편집 기능 다시") — 메뉴를 더하고 빼고, 더한 메뉴의 순서 · 아이콘 · 탭(데이터베이스 또는 대시보드)을 정한다. 기본 메뉴는 숨김만.
//   menuEdit(home, { call(창구 말) → Promise, notice(글), done() 바뀐 것이 있으면 닫힐 때 }) → 작은 창
//   칸 = 데이터베이스(기본 메뉴)마다 「칸」 단추 → 추가한 칸 목록: 이름 · 종류(글 · 긴 글 · 고르기 · 날짜 · 체크 · 숫자) · 삭제. 기존 칸은 삭제할 수 없음
//   더한 메뉴 = 탭마다 다른 메뉴(데이터베이스)를 그대로 엶 · 처음 레이아웃을 대시보드로 할 수 있음(그 뒤 꾸미기는 그 페이지의 보기 설정). 모든 페이지는 같은 틀로 그려짐(한 틀 원칙)
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 설계 264 · docs/결정/화면/메뉴-구성은-서버-메뉴-DB.md
import { css, esc, put, style } from "../core/dom.js?v=30a3596f";
import { ask } from "../core/ask.js?v=30a3596f";
import { icon } from "../icons/icon.js?v=30a3596f";
import { glyph } from "../icons/glyphs.mjs?v=30a3596f";
import { iconPop } from "../inputs/icon-board/draw.js?v=30a3596f";
import { subWin } from "../view/sub-win.js?v=30a3596f";
import { calViews, drawable, sheets, sums } from "./fields.mjs?v=30a3596f";

const editCss = css`
.me{box-sizing:border-box;width:var(--보조창-폭-기본);max-width:100%;padding:var(--간격-칸여백) var(--간격-묶음) var(--간격-묶음);display:flex;flex-direction:column;gap:var(--간격-붙임);min-height:0;flex:1 1 auto;overflow-y:auto}
.me-g{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-28);margin-top:var(--간격-칸여백);padding:0 var(--간격-기본);font-size:var(--글자꼴-세부설명-강조-크기);font-weight:var(--글자꼴-세부설명-강조-굵기);color:var(--회색-6)}
.me-g>b,.me-r>b{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.me-g>b{font-weight:inherit}
.me-r{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-36);padding:0 var(--간격-기본);border-radius:var(--모서리-4)}
.me-r:hover{background:var(--회색-2)}
.me-r>b{font-weight:var(--굵기-500)}
.me-r.tab{min-height:var(--크기-32);margin-left:var(--간격-틀);color:var(--회색-7)}
.me-r.tab>b{font-weight:inherit}
.me-r>small{flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--글자-12);color:var(--회색-6)}
.me-r.off>b,.me-r.off>svg{color:var(--회색-5)}
.me-r>em{flex:none;font-style:normal;font-size:var(--글자-12);color:var(--강조-진함);background:var(--강조-연함);border-radius:var(--모서리-4);padding:0 var(--간격-6)}
.me-b{flex:none;width:var(--크기-28);height:var(--크기-28);border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);display:flex;align-items:center;justify-content:center;cursor:pointer}
.me-b:hover{background:var(--회색-3);color:var(--회색-9)}
.me-b:disabled{opacity:.3;cursor:default}
.me-a{align-self:flex-start;height:var(--크기-28);padding:0 var(--간격-기본);border:0;border-radius:var(--모서리-4);background:transparent;color:var(--회색-6);display:flex;align-items:center;gap:var(--간격-붙임);font:inherit;font-size:var(--글자-13);cursor:pointer}
.me-a.in{margin-left:var(--간격-틀)}
.me-a:hover{background:var(--회색-2);color:var(--회색-9)}
.me-s{padding:0 var(--간격-기본);color:var(--회색-6);font-size:var(--글자-12);line-height:var(--글자꼴-세부설명-줄높이)}
`;
const DASH = "대시보드", DB = "데이터베이스", rid = () => Math.random().toString(36).slice(2, 8);
const btn = (k, ic, label, more) => '<button type="button" class="me-b" data-me="' + k + '"' + (more || "") + ' aria-label="' + label + '" data-tip="' + label + '">' + icon(ic, 16, 2) + "</button>";

export function menuEdit(home, o) {
  style(editCss); let tree = [], host = null, changed = false, busy = false, w = null, form = null, colsAt = "";
  const subs = () => tree.flatMap((g) => g.menus);
  const plain = (m) => !m.custom && (o.all || m.ready) && drawable(m) && !calViews(m).length && !sums(m) && !sheets(m, (k) => subs().find((x) => x.key === k));
  const dbs = () => tree.flatMap((g) => g.menus.filter(plain).map((m) => { const t = g.name + " › " + m.name; return { key: m.key, v: t, t, c: "없음" }; }));
  const dbName = (k) => (dbs().find((d) => d.key === k) || { t: "" }).t;
  const send = async (op) => { const r = await o.call(op).catch(() => null); if (!r || !r.ok) { o.notice((r && r.why) || "저장하지 못했습니다"); return false; } changed = true; return true; };
  async function load() { const r = await o.call({ op: "menuSpec" }).catch(() => null); if (!r || !r.ok) { o.notice((r && r.why) || "메뉴를 읽지 못했습니다"); return; } tree = r.menus.map((g) => Object.assign({}, g, { menus: (g.menus || []).filter((m) => o.all || m.ready || m.custom) })).filter((g) => g.menus.length || g.custom); draw(); }

  /* 목록: 큰 메뉴마다 아래 메뉴 줄 — 기본은 순서 · 숨김만, 추가한 것은 아이콘 · 이름 · 탭 · 삭제 */
  const tabRow = (m, t) => '<div class="me-r tab" data-t="' + esc(t.key) + '">' + icon(t.home === DASH ? "grid" : "table", 14, 2) + "<b>" + esc(t.name) + "</b><small>" + esc(dbName(t.open) + (t.home === DASH ? " · " + DASH : "")) + "</small>" + btn("tedit", "edit", "탭 수정") + btn("tdel", "trash", "탭 삭제", m.tabs.length > 1 ? "" : " disabled") + "</div>";
  const row = (g, m, i, n) => '<div data-m="' + esc(m.key) + '"><div class="me-r' + (m.hide ? " off" : "") + '">' + (m.custom ? btn("icon", m.icon || "doc", "아이콘 수정") : icon(m.icon || "doc", 16, 2)) + "<b>" + esc(m.name) + "</b>" + (m.custom ? "<em>추가</em>" : "") +
    btn("up", "chevup", "위로", i ? "" : " disabled") + btn("down", "down", "아래로", i < n - 1 ? "" : " disabled") + (m.custom ? btn("edit", "edit", "이름 수정") + btn("del", "trash", "메뉴 삭제") : (m.table && plain(m) ? btn("cols", "table", "칸 추가 · 삭제") : "") + btn("hide", m.hide ? "eyeoff" : "eye", m.hide ? "보이기" : "숨기기")) + "</div>" +
    (m.custom ? (m.tabs || []).map((t) => tabRow(m, t)).join("") + '<button type="button" class="me-a in" data-me="tadd">' + icon("plus", 14, 2) + "탭 추가</button>" : "") + "</div>";
  const list = () => '<div class="me-s">기본 메뉴는 숨기거나 순서만 바꿀 수 있습니다. 추가한 메뉴는 아이콘 · 이름 · 탭을 바꾸거나 삭제할 수 있고, 탭마다 데이터베이스나 대시보드를 고릅니다.</div>' +
    tree.map((g) => '<div data-g="' + esc(g.key) + '"><div class="me-g">' + (g.custom ? btn("gicon", g.icon || "layers", "아이콘 수정") : icon(g.icon || "layers", 14, 2)) + "<b>" + esc(g.name) + "</b>" + (g.custom ? btn("gedit", "edit", "이름 수정") + btn("gdel", "trash", "큰 메뉴 삭제") : "") + "</div>" +
      g.menus.map((m, i) => row(g, m, i, g.menus.length)).join("") + '<button type="button" class="me-a" data-me="add">' + icon("plus", 14, 2) + "메뉴 추가</button></div>").join("") +
    '<button type="button" class="me-a" data-me="gadd">' + icon("plus", 14, 2) + "큰 메뉴 추가</button>";
  /* 칸 목록: 그 데이터베이스에 추가한 칸 — 같은 데이터베이스를 보는 모든 메뉴에 같이 보임 */
  const KINDS = ["글", "긴글", "고르기", "날짜", "체크", "숫자"], KIND_SAY = { "긴글": "긴 글" }, kindSay = (k) => KIND_SAY[k] || k, KIND_OPTS = KINDS.map((k) => ({ v: kindSay(k), t: kindSay(k), c: "없음" })), kindOf = (t) => KINDS.find((k) => kindSay(k) === t) || "";
  const colsMenu = () => subs().find((m) => m.key === colsAt);
  const colList = () => { const m = colsMenu(), X = m.extra || []; return '<div class="me-g">' + btn("cback", "back", "메뉴 목록으로") + "<b>" + esc(m.name) + ' · 추가한 칸</b></div><div class="me-s">기존 칸은 삭제할 수 없고, 추가한 칸만 이름을 바꾸거나 삭제할 수 있습니다. 같은 데이터베이스를 보는 모든 메뉴와 탭에 같이 보입니다.</div>' +
    X.map((x) => '<div class="me-r" data-x="' + esc(x.key) + '">' + icon("tag", 16, 2) + "<b>" + esc(x.name) + "</b><small>" + esc(kindSay(x.input) + (x.opts && x.opts.length ? " · " + x.opts.join(", ") : "")) + "</small>" + btn("cedit", "edit", "칸 수정") + btn("cdel", "trash", "칸 삭제") + "</div>").join("") +
    '<button type="button" class="me-a" data-me="cadd">' + icon("plus", 14, 2) + "칸 추가</button>"; };
  function draw() { if (!host) return; const y = host.scrollTop; if (colsAt && !colsMenu()) colsAt = ""; put(host, colsAt ? colList() : list()); host.scrollTop = y; }

  /* 적는 창 = 작은 창의 정보 줄(공용 입력기) — 다 적고 맨 아래 단추를 누르면 저장하고 목록으로 */
  const LAY = [{ v: DB, t: DB, c: "없음" }, { v: DASH, t: DASH, c: "없음" }];
  const colRows = (f) => [{ key: "name", label: "칸 이름", input: "글", lead: true, req: true, max: 40 }].concat(f.key ? [] : [{ key: "input", label: "종류", input: "고르기", opts: KIND_OPTS, req: true }], [{ key: "list", label: "선택할 값", input: "글", when: true /* 종류가 선택일 때만(shows) */ }]);
  const rowsOf = (f) => f.col ? colRows(f) : [{ key: "name", label: f.tab ? "탭 이름" : f.top ? "큰 메뉴 이름" : "메뉴 이름", input: "글", lead: true, req: !f.tab, max: 40 }].concat(f.top || (f.key && !f.tab) ? [] : [{ key: "open", label: DB, input: "고르기", opts: dbs, req: true }, { key: "home", label: "레이아웃", input: "고르기", opts: LAY, req: true }]);
  function ask1(f, title) {
    form = f; if (w) { const x = w; w = null; x.close(); }
    const fw = subWin(home, { title, note: f.col ? "「선택」 칸은 값을 쉼표로 나눠 적습니다. 이 데이터베이스를 보는 모든 메뉴에 같이 보입니다" : f.top ? "" : f.key && !f.tab ? "" : "데이터베이스를 선택하고, 대시보드로 하면 그 페이지에서 카드를 더해 꾸밉니다", stay: true, rows: rowsOf(f), shows: (c) => c.key !== "list" || f.input === "고르기", value: (k) => (k === "open" ? dbName(f.open) : k === "input" ? kindSay(f.input) : f[k] || ""), notice: o.notice,
      save: (k, v) => { f[k] = k === "open" ? (dbs().find((d) => d.v === v) || { key: "" }).key : k === "input" ? kindOf(v) : String(v || ""); fw.refresh(); },
      done: { label: f.key ? "저장" : "추가", run: async () => { if (await commit(f)) fw.close(); } }, over: () => { form = null; open(); } }); fw.at(home);
  }
  async function commit(f) {
    if (f.col) { const name = String(f.name || "").trim(), L = [...new Set(String(f.list || "").split(",").map((t) => t.trim()).filter(Boolean))]; if (!name) return o.notice("칸 이름을 적어 주세요"), false; if (!f.input) return o.notice("칸 종류를 선택해 주세요"), false; if (f.input === "고르기" && !L.length) return o.notice("선택할 값을 쉼표로 나눠 적어 주세요"), false; if (busy) return false; busy = true; try { return await send(Object.assign({ op: "customField", table: f.table, name, input: f.input }, f.key ? { key: f.key } : {}, f.input === "고르기" ? { list: L } : {})); } finally { busy = false; } }
    const name = String(f.name || "").trim(); if (!f.tab && !name) return o.notice("이름을 적어 주세요"), false;
    if ((f.tab || !f.key) && !f.top && !f.open) return o.notice("보여 줄 데이터베이스를 선택해 주세요"), false;
    if (busy) return false; busy = true;
    try {
      const tabMine = () => ({ name: name && f.tab ? name : (f.tab ? name : "") || dbName(f.open).split(" › ").pop() || "탭", open: f.open, home: f.home === DASH ? DASH : null });
      if (f.tab) return await send({ op: "menuEdit", part: "tabs", menu: f.menu, key: f.key || "list:" + rid(), mine: tabMine() });
      let key = f.key; if (!key) { const all = new Set(tree.map((g) => g.key).concat(subs().map((m) => m.key))), base = f.top ? name : f.g + "/" + name; key = base; for (let n = 2; all.has(key); n++) key = base + " " + n; }
      if (!(await send({ op: "menuEdit", part: "menus", menu: key, mine: Object.assign({ name }, f.key ? {} : { icon: f.icon || null }, f.top ? {} : { group: f.g }) }))) return false;
      return f.key || f.top ? true : await send({ op: "menuEdit", part: "tabs", menu: key, key: "list:" + rid(), mine: Object.assign(tabMine(), { name: dbName(f.open).split(" › ").pop() || "탭" }) });
    } finally { busy = false; }
  }
  /* 순서 = 그 묶음의 줄 모두에 1부터 차례 번호(기본 메뉴는 순서만 얹힘) */
  async function move(L, i, d) { const A = L.slice(), [x] = A.splice(i, 1); A.splice(i + d, 0, x); if (busy) return; busy = true; try { let n = 0; for (const m of A) { n++; if (!(await send({ op: "menuEdit", part: "menus", menu: m.key, mine: { ord: n } }))) break; } await load(); } finally { busy = false; } }
  async function click(e) {
    const b = e.target.closest("[data-me]"); if (!b || b.disabled) return; const k = b.dataset.me, at = (q) => { const x = b.closest(q); return x ? x.dataset : {}; }, g = tree.find((x) => x.key === at("[data-g]").g), m = g && g.menus.find((x) => x.key === at("[data-m]").m), t = m && (m.tabs || []).find((x) => x.key === at("[data-t]").t);
    if (k === "add") return ask1({ g: g.key, key: "", name: "", icon: g.icon || "", open: "", home: DB }, "메뉴 추가");
    if (k === "gadd") return ask1({ top: true, key: "", name: "", icon: (tree[0] || {}).icon || "" }, "큰 메뉴 추가");
    if (k === "gedit") return ask1({ top: true, key: g.key, name: g.name }, "큰 메뉴 이름");
    if (k === "edit") return ask1({ g: g.key, key: m.key, name: m.name }, "메뉴 이름");
    if (k === "tadd") return ask1({ tab: true, menu: m.key, key: "", name: "", open: "", home: DB }, "탭 추가");
    if (k === "tedit") return ask1({ tab: true, menu: m.key, key: t.key, name: t.name, open: t.open || "", home: t.home === DASH ? DASH : DB }, "탭 수정");
    if (k === "icon" || k === "gicon") { const x = k === "icon" ? m : g; return iconPop(b, { v: "", none: "" }, async (name) => { const d = glyph(name); if (d && (await send({ op: "menuEdit", part: "menus", menu: x.key, mine: { icon: d } }))) await load(); }); }
    if (k === "cols") { colsAt = m.key; return draw(); }
    if (k === "cback") { colsAt = ""; return draw(); }
    if (k === "cadd" || k === "cedit" || k === "cdel") { const cm = colsMenu(), x = (cm.extra || []).find((q) => q.key === at("[data-x]").x);
      if (k === "cadd") return ask1({ col: true, table: cm.table, key: "", name: "", input: "글", list: "" }, "칸 추가");
      if (k === "cedit") return ask1({ col: true, table: cm.table, key: x.key, name: x.name, input: x.input, list: (x.opts || []).join(", ") }, "칸 수정");
      if (!(await ask({ title: "「" + x.name + "」 칸을 삭제할까요?", sub: "이 칸과 칸에 적어 둔 값이 더 보이지 않습니다. 기존 칸은 그대로입니다.", ok: "삭제" }))) return; if (await send({ op: "customFieldDrop", table: cm.table, key: x.key })) await load(); return; }
    if (k === "hide") { if (await send({ op: "menuEdit", part: "menus", menu: m.key, mine: { hide: m.hide ? null : true } })) await load(); return; }
    if (k === "up" || k === "down") return move(g.menus, g.menus.indexOf(m), k === "up" ? -1 : 1);
    if (k === "tdel") { if (!(await ask({ title: "「" + t.name + "」 탭을 삭제할까요?", sub: "탭만 삭제되고 데이터베이스의 자료는 그대로 남습니다.", ok: "삭제" }))) return; if (await send({ op: "menuDrop", part: "tabs", menu: m.key, key: t.key })) await load(); return; }
    if (k === "del" || k === "gdel") { const x = k === "del" ? m : g; if (!(await ask({ title: "「" + x.name + "」 메뉴를 삭제할까요?", sub: k === "gdel" ? "아래에 추가한 메뉴도 같이 삭제됩니다." : "메뉴만 삭제되고 데이터베이스의 자료는 그대로 남습니다.", ok: "삭제" }))) return; if (await send({ op: "menuDrop", part: "menus", menu: x.key })) await load(); }
  }
  const body = (el) => { host = document.createElement("div"); host.className = "me"; el.appendChild(host); host.addEventListener("click", click); put(host, '<div class="me-s">읽는 중</div>'); load(); return { editing: () => false, refresh() {}, focus() {}, destroy() { host = null; } }; };
  function open() { w = subWin(home, { title: "메뉴 편집", body, stay: true, notice: o.notice, over() { if (w && !form) { w = null; if (changed && o.done) o.done(); } } }); w.at(home); return w; }
  return open();
}
