// 설정 › 권한 — 직책(권한을 담는 틀)의 명세(server-list.js 와 같은 꼴). 줄 하나 = 직책 하나, 보조창 = 큰 메뉴마다 숨김 · 보기 · 수정 + 범위 · 가릴 정보.
//   roleList(m 메뉴 구성, { call 창구 }) → 명세. 줄 열쇠 = 'role:이름' · 맨 위 'switch' = 권한 사용(켜고 끄기, 대표원장)
//   저장하면 그 직책의 직원 모두에게 바로 적용된다. 막는 것은 서버이고 화면은 보여 주기만 함. 원장은 고정, 나머지는 추가 · 수정 · 삭제. 관마다 따로
// 정한 것: 서버 저장소 docs/결정/권한/직책은-권한을-담는-틀.md · 권한-라인은-큰-메뉴-열.md(대표 261231)
import { ask, askCss } from "../core/ask.js?v=5973c389";
import { css, on, style } from "../core/dom.js?v=5973c389";
import { josa } from "../core/josa.mjs?v=5973c389";
import { popMenu } from "../core/menu.js?v=5973c389";
import { infoModes } from "../info/modes.js?v=5973c389";
import { BRANCH } from "../server/branch.js?v=5973c389";
import { ROLE } from "../server/role.js?v=5973c389";
import { say } from "../server/rows.mjs?v=5973c389";
import { inputOf } from "../view/inputs.js?v=5973c389";
import { askForm } from "./form.js?v=5973c389";

const roleCss = css`
.rl-f{display:flex;flex-wrap:wrap;gap:var(--간격-기본);padding:var(--간격-묶음) 0}
`;
const opt = (v, t, c) => ({ v, t, c }), LEVEL = [opt("2", "수정", "초록"), opt("1", "보기", "파랑"), opt("0", "숨김", "회색")], WIDE = [opt("true", "관 전체", "파랑"), opt("false", "맡은 클래스", "주황")], SHOW = [opt("true", "보임", "파랑"), opt("false", "숨김", "회색")];
const NAMES = { 상담: "상담 내용" }, TONE = ["강조-연함", "강조-진함"], SWITCH = "switch", RO = "보조창에서 수정해 주세요";
const COLS = [["name", "직책", { lead: true, pinned: true }], ["staff", "직원"], ["edit", "수정하는 메뉴"], ["look", "보기만 하는 메뉴"], ["wide", "볼 수 있는 학생"]].map(([key, label, x]) => Object.assign({ key, label, input: "글", ro: RO }, x));
/* 서버의 값 묶음은 차례가 없으므로 왼쪽 메뉴의 차례로 */
const ORDER = ROLE.LINES.concat(["수강료", "연락처", "상담", "손익", "전송", "삭제", "결제취소"]), inOrder = (o) => Object.keys(o).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
const clone = (v) => JSON.parse(JSON.stringify(v)), field = (h, c, cb) => inputOf(c).open(h, c, cb);
export function roleList(m, { call }) {
  const M = new Map(), KEY = new Map() /* 이름 → 줄 열쇠: 이름을 수정해도 열린 보조창이 그 줄에 남게 */, keyOf = (n) => KEY.get(n) || "role:" + n, eyes = new Set(), branch = () => ((((window.hadaMe || {}).branches || [])[BRANCH.cur()]) || {}).id, send = (op) => Promise.resolve(call(Object.assign({ branch: branch() }, op))).catch(() => null).then((r) => (r && r.ok ? r : { ok: false, why: say(r ? r.why : "net") }));
  let on1 = false, can = false; const told = () => eyes.forEach((f) => { const L = [...M.keys()]; f(L, L); f(L); }), at = (row) => M.get(row) || { vals: { lines: {}, infos: {} }, staff: [] }, lines = (x, n) => inOrder(x.vals.lines).filter((k) => x.vals.lines[k] === n).join(", ");
  const text = (row, k) => { if (row === SWITCH) return { name: "권한 사용", staff: on1 ? "켜짐" : "꺼짐 · 모든 직원에게 모든 메뉴가 열려 있습니다" }[k] || ""; const x = at(row); return { name: x.name, staff: x.staff.join(", "), edit: x.fixed ? "모든 메뉴" : lines(x, 2), look: x.fixed ? "" : lines(x, 1), wide: x.vals.wide ? "관 전체" : "맡은 클래스" }[k] || ""; };
  async function load() { if (BRANCH.isAll()) return { ok: true, rows: [], cols: COLS }; const r = await send({ op: "roleList" }); if (!r.ok) return r; on1 = r.on; can = r.can; M.clear(); if ((window.hadaMe || {}).admin) M.set(SWITCH, null); r.rows.forEach((x) => M.set(keyOf(x.name), x)); return { ok: true, rows: [...M.keys()], cols: COLS }; }
  const again = () => load().then(told), btn = (k, t, ok) => '<button type="button" class="ak-b' + (ok ? " ok" : "") + '" data-rl="' + k + '">' + t + "</button>";
  /* 값 칸 열쇠 = 'lines|운영' · 'infos|수강료' · 'wide' · 'name' */
  const valueOf = (x, k) => { if (k === "name") return x.name; if (k === "staff") return x.staff.join(", "); if (k === "wide") return String(!!x.vals.wide); const [g, n] = k.split("|"); return String(x.vals[g][n]); };
  const groups = (x) => { const ro = x.fixed ? "원장은 모든 기능을 쓰는 직책입니다" : can ? "" : "직책은 원장만 수정할 수 있습니다", row = (key, label, opts) => ({ key, label, input: "고르기", req: true, opts, ro }), set = (g, opts) => inOrder(x.vals[g]).map((n) => row(g + "|" + n, NAMES[n] || n, opts));
    return [{ title: "", rows: [{ key: "name", label: "직책", input: "글", req: true, max: 20, ro }, { key: "staff", label: "직원", input: "글", ro: "직원 목록의 「직책」에서 정합니다" }] }, { title: "메뉴", rows: set("lines", LEVEL) }, { title: "범위", rows: [row("wide", "볼 수 있는 학생", WIDE)] }, { title: "보이는 정보", rows: set("infos", SHOW) }].map((g) => Object.assign({ subs: [] }, g)); };
  const panel = { key: "권한", title: "", draw(host, o) {
    style(askCss); style(roleCss); if (o.row === SWITCH) return power(host, o); let dead = false, I = null; const now = o.row; host.innerHTML = '<div></div><div class="rl-f"></div>'; const [box, foot] = host.children;
    async function keep(D) {   /* 바꾼 값을 한 번에 보냄 */
      const x = at(now), v = clone(x.vals), to = D.has("name") ? String(D.get("name") || "").trim() : x.name; for (const [k, t] of D) { if (k === "wide") v.wide = t === "true"; else if (k.includes("|")) { const [g, n] = k.split("|"); v[g][n] = g === "lines" ? Number(t) : t === "true"; } }
      return put(v, to, "저장했습니다" + (x.staff.length ? " · 직원 " + x.staff.length + "명에게 적용됩니다" : "")); }
    async function put(vals, to, done) { const x = at(now), r = await send({ op: "roleSave", name: x.name, to, vals }); o.notice(r.ok ? done : r.why); if (!r.ok) return; if (r.name !== x.name) { KEY.delete(x.name); KEY.set(r.name, now); } await again(); if (!dead) draw(); }
    function draw() { const x = at(now); if (I) I.destroy(); I = infoModes(box, { nar: true, notice: o.notice, input: field, groups: groups(x), sub: () => null, value: (k) => valueOf(at(now), k), save: (k, v) => keep(new Map([[k, v]])), saveAll: keep });
      foot.innerHTML = can && !x.fixed ? (x.first && JSON.stringify(x.first) !== JSON.stringify(x.vals) ? btn("first", "처음 값으로") : "") + btn("drop", "직책 삭제") : ""; }
    on(foot, "click", "data-rl", {
      first: async () => { const x = at(now); if (await ask({ title: "처음 값으로 되돌리기", sub: x.name + " 직책의 권한이 처음 값으로 돌아갑니다", ok: "되돌리기" })) put(x.first, x.name, "처음 값으로 되돌렸습니다"); },
      drop: (el) => { const x = at(now), L = [...M.values()].filter((y) => y && !y.fixed && y.name !== x.name); if (!x.staff.length) return remove(x, null, o.notice); if (!L.length) return o.notice("직원을 옮길 직책을 먼저 추가해 주세요"); popMenu({ label: "직원 " + x.staff.length + "명이 옮길 직책", from: el, items: L.map((y) => ({ k: y.name, label: y.name, sub: "직원 " + x.staff.length + "명 옮기기" })), pick: (k) => remove(x, k, o.notice) }); } });
    draw(); return { editing: () => !!I && I.editing(), destroy() { dead = true; if (I) I.destroy(); } };
  } };
  async function remove(x, move, notice) { if (!(await ask({ title: x.name + " 직책 삭제", sub: move ? "직원 " + x.staff.length + "명의 직책이 " + move + (/ㄹ$/.test(move.normalize("NFD").replace(/\u11af$/, "ㄹ")) ? "로" : josa(move, "으로", "로")) + " 바뀝니다" : "이 직책을 쓰는 직원이 없습니다", ok: "삭제" }))) return; const r = await send({ op: "roleDrop", name: x.name, move }); notice(r.ok ? "직책을 삭제했습니다" : r.why); if (r.ok) { KEY.delete(x.name); again(); } }
  function power(host, o) {
    host.innerHTML = '<div></div><div class="rl-f"></div>'; const [note, foot] = host.children; let busy = false; const draw = () => { note.textContent = on1 ? "직책마다 정한 권한이 적용되고 있습니다" : "꺼져 있어 모든 직원에게 모든 메뉴가 열려 있습니다"; foot.innerHTML = btn("turn", on1 ? "끄기" : "켜기", !on1); };
    on(foot, "click", "data-rl", { turn: async () => { if (busy || !(await ask({ title: on1 ? "권한 끄기" : "권한 켜기", sub: on1 ? "모든 직원에게 모든 메뉴가 열립니다" : "직원마다 직책에 정한 메뉴와 정보만 보입니다", ok: on1 ? "끄기" : "켜기" }))) return; busy = true; const r = await send({ op: "roleSwitch", on: !on1 }); busy = false; if (!r.ok) return o.notice(r.why); await again(); draw(); o.notice(on1 ? "권한을 켰습니다" : "권한을 껐습니다"); const me = await send({ op: "me" }); if (me.ok) ROLE.take(me); } });
    draw(); return { editing: () => false, destroy() {} };
  }
  /* 추가 = 있는 직책의 값을 가져와 시작 */
  const adder = { name: "직책 추가", why: () => (BRANCH.isAll() ? "관을 하나 선택해 주세요" : can ? "" : "직책은 원장만 추가할 수 있습니다"), open: (b) => { const L = [...M.values()].filter((x) => x && !x.fixed), F = [{ key: "to", name: "직책", kind: "글", input: "글", need: true, max: 20 }, { key: "from", name: "가져올 권한", kind: "선택", input: "고르기", need: true, opts: L.map((x) => x.name), start: { is: (L[0] || {}).name } }];
    return askForm({ rows: () => Promise.resolve([]), list: () => [], face: () => ({}) }, Object.assign({ fields: F, title: "직책 추가", label: "추가", of: () => "" }, b, { async run({ t }) { const r = await send({ op: "roleSave", to: String(t.to || "").trim(), vals: (L.find((x) => x.name === t.from) || L[0]).vals }); if (r.ok) { await again(); if (b.done) b.done("직책을 추가했습니다"); } return r; } })); } };
  const info = { groups: [{ title: "", cols: [], subs: [panel] }], hide: COLS.map((c) => c.key), acts: {} }, tone = m.tone || TONE;
  return {
    key: m.key, title: m.name, icon: m.icon, tone, noun: "직책", unit: "개", load, text, value: text, save: () => Promise.resolve({ ok: true }), views: ["표"], get bare() { return BRANCH.isAll(); }, get empty() { return BRANCH.isAll() ? "관을 하나 선택해 주세요" : m.empty; }, help: m.help, adder: ROLE.owner() ? adder : null /* 직책 추가는 원장만 */,
    watch: (f) => { eyes.add(f); return () => eyes.delete(f); }, tabs: [{ key: "list", label: m.name, icon: "table" }], rowTitle: (row) => text(row, "name"), rowSub: () => "", rowIcon: () => ({ icon: m.icon, tone }), expand: () => false, aside: info, item: Object.assign({ tabs: [] }, info),
  };
}
